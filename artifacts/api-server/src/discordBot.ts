import { Client, GatewayIntentBits, Events, type Message } from "discord.js";
import { db, users, rules, punishmentTiers, discordMessages, moderationLogs } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import { logger } from "./lib/logger";

type RuleRow = { id: string; title: string; description: string };
type TierRow = { offenseCount: number; action: string; durationMinutes: number | null };

// ─── Violation detection ──────────────────────────────────

function isSpam(content: string): boolean {
  if (/(.)\1{7,}/.test(content)) return true;
  if (/@everyone|@here/.test(content)) return true;
  if ((content.match(/https?:\/\//g)?.length ?? 0) >= 3) return true;
  const letters = content.replace(/[^a-zA-Z]/g, "");
  if (letters.length >= 15 && (content.match(/[A-Z]/g)?.length ?? 0) / letters.length > 0.75) return true;
  return false;
}

function isPromotion(content: string): boolean {
  return /discord\.gg\/\S+/i.test(content) || /discord\.com\/invite\/\S+/i.test(content);
}

function isHateSpeech(content: string): boolean {
  const lower = content.toLowerCase();
  return ["kys", "kill yourself", "go die", "end your life"].some(p => lower.includes(p));
}

function isExcessiveCaps(content: string): boolean {
  const letters = content.replace(/[^a-zA-Z]/g, "");
  return letters.length >= 15 && (content.match(/[A-Z]/g)?.length ?? 0) / letters.length > 0.8;
}

function detectViolatedRule(content: string, ruleList: RuleRow[]): RuleRow | null {
  const lower = content.toLowerCase();

  for (const rule of ruleList) {
    const t = rule.title.toLowerCase();
    const d = rule.description.toLowerCase();

    if ((t.includes("spam") || d.includes("spam")) && isSpam(content)) return rule;
    if ((t.includes("promot") || t.includes("advertis") || t.includes("self") || d.includes("discord.gg")) && isPromotion(content)) return rule;
    if ((t.includes("hate") || t.includes("slur") || t.includes("harass")) && isHateSpeech(content)) return rule;
    if ((t.includes("caps") || d.includes("all caps") || d.includes("caps lock")) && isExcessiveCaps(content)) return rule;
    if ((t.includes("nsfw") || t.includes("explicit") || t.includes("adult")) && /\bnsfw\b|\bporn\b/.test(lower)) return rule;

    // Generic keyword extraction: look for "no X", "avoid X", "don't X" in description
    const kwMatches = [...d.matchAll(/\b(?:no |avoid |don'?t (?:use |post |send )?)(\w{4,})/g)];
    if (kwMatches.length > 0) {
      const keywords = kwMatches.map(m => m[1]);
      if (keywords.some(kw => lower.includes(kw))) return rule;
    }
  }

  return null;
}

// ─── Action helpers ───────────────────────────────────────

function actionLabel(tier: TierRow): string {
  const a = tier.action.toLowerCase();
  if (a === "timeout" && tier.durationMinutes) {
    const label = tier.durationMinutes < 60
      ? `${tier.durationMinutes} min`
      : `${tier.durationMinutes / 60} hr`;
    return `⏱️ Timed out (${label})`;
  }
  if (a === "timeout") return "⏱️ Timed out";
  if (a === "kick") return "👢 Kicked";
  if (a === "ban") return "🔨 Banned";
  return "⚠️ Warned";
}

async function applyPunishment(message: Message, tier: TierRow, rule: RuleRow): Promise<void> {
  const member = message.member;
  const reason = `Nexus: violated rule "${rule.title}"`;

  // Delete the offending message first
  try {
    if (message.deletable) await message.delete();
  } catch { /* no-op */ }

  if (!member) return;

  try {
    const a = tier.action.toLowerCase();
    if (a === "timeout" && tier.durationMinutes) {
      await member.timeout(tier.durationMinutes * 60 * 1000, reason);
    } else if (a === "kick") {
      await member.kick(reason);
    } else if (a === "ban") {
      await member.ban({ reason });
    } else {
      // warn: reply in channel
      try {
        await message.channel.send(
          `⚠️ <@${message.author.id}> — your message was removed for violating **"${rule.title}"**. Please review the server rules.`
        );
      } catch { /* no-op */ }
    }
  } catch (err) {
    logger.warn({ err }, "Could not apply punishment — check bot permissions");
  }
}

// ─── Bot startup ──────────────────────────────────────────

export async function startDiscordBot(): Promise<void> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) {
    logger.warn("DISCORD_BOT_TOKEN not set — Discord bot will not start. Add the secret to enable live monitoring.");
    return;
  }

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildModeration,
    ],
  });

  client.once(Events.ClientReady, (c) => {
    logger.info({ tag: c.user.tag, guilds: c.guilds.cache.size }, "Discord bot connected");
  });

  client.on(Events.MessageCreate, async (message) => {
    if (message.author.bot || !message.guildId) return;

    const guildId = message.guildId;

    try {
      // Find the Nexus user who owns this guild
      const [owner] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.connectedGuildId, guildId))
        .limit(1);

      if (!owner) return;

      const userId = owner.id;
      const content = message.content;
      const authorName = message.author.username;
      const authorDiscriminator = message.author.discriminator ?? "0";
      const channelName =
        message.channel.isTextBased() && "name" in message.channel
          ? (message.channel as { name: string }).name
          : "unknown";

      // Load the guild owner's rules
      const userRules = await db.select().from(rules).where(eq(rules.userId, userId));

      const violatedRule = detectViolatedRule(content, userRules);
      const flagged = violatedRule !== null;

      // Store every message
      await db.insert(discordMessages).values({
        id: randomUUID(),
        userId,
        guildId,
        channelName,
        authorName,
        authorDiscriminator,
        content,
        flagged,
        createdAt: new Date(),
      });

      if (!violatedRule) return;

      // Count prior violations for this offender in this guild
      const [countRow] = await db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(moderationLogs)
        .where(eq(moderationLogs.userId, userId));
      const offenseNumber = Number(countRow?.count ?? 0) + 1;

      // Pick punishment tier
      const userTiers = await db
        .select()
        .from(punishmentTiers)
        .where(eq(punishmentTiers.userId, userId));

      const sorted = [...userTiers].sort((a, b) => b.offenseCount - a.offenseCount);
      const tier: TierRow = sorted.find(t => offenseNumber >= t.offenseCount)
        ?? { offenseCount: 1, action: "warn", durationMinutes: null };

      const actionTaken = actionLabel(tier);

      // Log the violation
      await db.insert(moderationLogs).values({
        id: randomUUID(),
        userId,
        guildId,
        offenderName: authorName,
        offenderDiscriminator: authorDiscriminator,
        ruleTitle: violatedRule.title,
        messageContent: content,
        actionTaken,
        channelName,
        createdAt: new Date(),
      });

      // Enforce
      await applyPunishment(message, tier, violatedRule);

      logger.info({ authorName, rule: violatedRule.title, action: actionTaken }, "Violation actioned");
    } catch (err) {
      logger.error({ err, guildId }, "Error handling Discord message");
    }
  });

  client.on(Events.Error, (err) => {
    logger.error({ err }, "Discord client error");
  });

  try {
    await client.login(token);
  } catch (err) {
    logger.error({ err }, "Discord bot login failed — check DISCORD_BOT_TOKEN");
  }
}
