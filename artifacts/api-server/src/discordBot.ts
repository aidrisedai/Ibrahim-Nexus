import { Client, GatewayIntentBits, Events, ActivityType, type Message } from "discord.js";
import { db, users, rules, punishmentTiers, discordMessages, moderationLogs } from "@workspace/db";
import { eq, sql, isNotNull } from "drizzle-orm";
import { randomUUID } from "crypto";
import { logger } from "./lib/logger";

type RuleRow = { id: string; title: string; description: string };
type TierRow = { offenseCount: number; action: string; durationMinutes: number | null };

// ─── Per-user bot client registry ────────────────────────

type BotStatus = "connected" | "connecting" | "disconnected" | "error";
const clients = new Map<string, { client: Client; status: BotStatus }>();

export function getBotStatus(userId: string): BotStatus {
  return clients.get(userId)?.status ?? "disconnected";
}

export function stopBotForUser(userId: string): void {
  const entry = clients.get(userId);
  if (entry) {
    entry.client.destroy();
    clients.delete(userId);
    logger.info({ userId }, "Discord bot stopped");
  }
}

export async function startBotForUser(userId: string, token: string): Promise<void> {
  // Tear down any existing client for this user first
  stopBotForUser(userId);

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildModeration,
    ],
  });

  clients.set(userId, { client, status: "connecting" });

  client.once(Events.ClientReady, (c) => {
    const entry = clients.get(userId);
    if (entry) entry.status = "connected";
    c.user.setPresence({
      status: "online",
      activities: [{ name: "your server", type: ActivityType.Watching }],
    });
    logger.info({ tag: c.user.tag, userId }, "Discord bot ready");
  });

  client.on(Events.MessageCreate, (msg) => handleMessage(msg, userId).catch(err => {
    logger.error({ err, userId }, "Error handling Discord message");
  }));

  client.on(Events.Error, (err) => {
    const entry = clients.get(userId);
    if (entry) entry.status = "error";
    logger.error({ err, userId }, "Discord client error");
  });

  // Throws if token is invalid — caller should catch
  await client.login(token);
}

// ─── Load all saved bot tokens on startup ────────────────

export async function startAllBots(): Promise<void> {
  const rows = await db
    .select({ id: users.id, botToken: users.botToken })
    .from(users)
    .where(isNotNull(users.botToken));

  for (const row of rows) {
    if (!row.botToken) continue;
    startBotForUser(row.id, row.botToken).catch(err => {
      logger.error({ err, userId: row.id }, "Failed to start saved bot");
    });
  }
  logger.info({ count: rows.length }, "Bot startup: loading saved tokens");
}

// ─── Violation detection ──────────────────────────────────

function isSpam(content: string): boolean {
  if (/(.)\1{7,}/.test(content)) return true;
  if (/@everyone|@here/.test(content)) return true;
  if ((content.match(/https?:\/\//g)?.length ?? 0) >= 3) return true;
  const letters = content.replace(/[^a-zA-Z]/g, "");
  return letters.length >= 15 && (content.match(/[A-Z]/g)?.length ?? 0) / letters.length > 0.75;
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

    const kwMatches = [...d.matchAll(/\b(?:no |avoid |don'?t (?:use |post |send )?)(\w{4,})/g)];
    if (kwMatches.some(m => lower.includes(m[1]))) return rule;
  }
  return null;
}

// ─── Action helpers ───────────────────────────────────────

function actionLabel(tier: TierRow): string {
  const a = tier.action.toLowerCase();
  if (a === "timeout" && tier.durationMinutes) {
    const label = tier.durationMinutes < 60 ? `${tier.durationMinutes} min` : `${tier.durationMinutes / 60} hr`;
    return `⏱️ Timed out (${label})`;
  }
  if (a === "timeout") return "⏱️ Timed out";
  if (a === "kick") return "👢 Kicked";
  if (a === "ban") return "🔨 Banned";
  return "⚠️ Warned";
}

async function applyPunishment(message: Message, tier: TierRow, rule: RuleRow): Promise<void> {
  try { if (message.deletable) await message.delete(); } catch { /* no-op */ }
  const member = message.member;
  if (!member) return;
  const reason = `Nexus: violated rule "${rule.title}"`;
  try {
    const a = tier.action.toLowerCase();
    if (a === "timeout" && tier.durationMinutes) {
      await member.timeout(tier.durationMinutes * 60 * 1000, reason);
    } else if (a === "kick") {
      await member.kick(reason);
    } else if (a === "ban") {
      await member.ban({ reason });
    } else {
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

// ─── Message handler ──────────────────────────────────────

async function handleMessage(message: Message, userId: string): Promise<void> {
  if (message.author.bot || !message.guildId) return;

  const guildId = message.guildId;
  const content = message.content;
  const authorName = message.author.username;
  const authorDiscriminator = message.author.discriminator ?? "0";
  const channelName =
    message.channel.isTextBased() && "name" in message.channel
      ? (message.channel as { name: string }).name
      : "unknown";

  const userRules = await db.select().from(rules).where(eq(rules.userId, userId));
  const violatedRule = detectViolatedRule(content, userRules);

  await db.insert(discordMessages).values({
    id: randomUUID(),
    userId,
    guildId,
    channelName,
    authorName,
    authorDiscriminator,
    content,
    flagged: violatedRule !== null,
    createdAt: new Date(),
  });

  if (!violatedRule) return;

  const [countRow] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(moderationLogs)
    .where(eq(moderationLogs.userId, userId));
  const offenseNumber = Number(countRow?.count ?? 0) + 1;

  const userTiers = await db.select().from(punishmentTiers).where(eq(punishmentTiers.userId, userId));
  const sorted = [...userTiers].sort((a, b) => b.offenseCount - a.offenseCount);
  const tier: TierRow = sorted.find(t => offenseNumber >= t.offenseCount)
    ?? { offenseCount: 1, action: "warn", durationMinutes: null };

  const actionTaken = actionLabel(tier);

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

  await applyPunishment(message, tier, violatedRule);
  logger.info({ authorName, rule: violatedRule.title, action: actionTaken }, "Violation actioned");
}
