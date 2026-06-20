import { Router } from "express";
import { db, discordMessages, moderationLogs } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

const DEMO_NAMES = [
  ["CryptoKing", "4521"], ["xXDarkSlayer", "0912"], ["MoonWatcher", "3388"],
  ["GigaChad99", "1100"], ["SilentBlade", "7744"], ["NightOwl", "2255"],
  ["TurboFrog", "8831"], ["SpeedRacer", "6612"], ["CosmicDust", "4490"], ["Vortex", "3301"],
];
const DEMO_CHANNELS = ["general", "off-topic", "gaming", "memes", "introductions"];
const DEMO_MESSAGES = [
  "hey everyone whats good",
  "anyone up for ranked later?",
  "just hit diamond finally 🎉",
  "who wants to play minecraft tonight",
  "lmao this server is actually so funny",
  "new update dropped btw",
  "can someone help me with this build",
  "anyone seen the new movie yet?",
  "gg ez",
  "this lag is insane rn",
  "what time is the event?",
  "just joined, seems like a cool community",
  "ngl this is my fav server",
  "is the bot down or just me",
  "LETS GO boys we won",
];
const SPAM_MSGS = [
  "BUY CHEAP NITRO @ discord.gg/FREEGIFTS JOIN NOW FREE NITRO FREE NITRO",
  "CHECK THIS OUT: bit.ly/fr33n1tro CLICK FOR FREE NITRO",
  "n-word slur string here",
  "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "@everyone @here FREE ROBUX JOIN NOW bit.ly/r0bux",
  "BITCOIN INVESTMENT 10x returns guaranteed DM me",
];
const RULE_TITLES = ["No Spam", "No NSFW Content", "No Hate Speech", "No Self-Promotion", "Respect All Members", "No Excessive Caps"];
const ACTIONS = ["⚠️ Warned", "⏱️ Timed out (15 min)", "⏱️ Timed out (1 hr)", "👢 Kicked", "🔨 Banned"];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seedDemoData(userId: string, guildId: string) {
  const existingMessages = await db
    .select()
    .from(discordMessages)
    .where(eq(discordMessages.userId, userId))
    .limit(1);

  if (existingMessages.length > 0) return;

  const now = Date.now();
  const msgRows = Array.from({ length: 20 }, (_, i) => {
    const [name, disc] = randomFrom(DEMO_NAMES);
    const flagged = i < 3;
    return {
      id: randomUUID(),
      userId,
      guildId,
      channelName: randomFrom(DEMO_CHANNELS),
      authorName: name,
      authorDiscriminator: disc,
      content: flagged ? randomFrom(SPAM_MSGS) : randomFrom(DEMO_MESSAGES),
      flagged,
      createdAt: new Date(now - (20 - i) * 90_000),
    };
  });

  const logRows = Array.from({ length: 8 }, (_, i) => {
    const [name, disc] = randomFrom(DEMO_NAMES);
    const spamMsg = randomFrom(SPAM_MSGS);
    return {
      id: randomUUID(),
      userId,
      guildId,
      offenderName: name,
      offenderDiscriminator: disc,
      ruleTitle: randomFrom(RULE_TITLES),
      messageContent: spamMsg,
      actionTaken: randomFrom(ACTIONS),
      channelName: randomFrom(DEMO_CHANNELS),
      createdAt: new Date(now - (8 - i) * 300_000),
    };
  });

  await db.insert(discordMessages).values(msgRows);
  await db.insert(moderationLogs).values(logRows);
}

router.get("/monitor/messages", async (req, res) => {
  try {
    const sessionUserId: string | undefined = (req.session as any).userId;
    if (!sessionUserId) return res.status(401).json({ error: "Not authenticated." });

    const { guildId } = req.query as { guildId?: string };
    await seedDemoData(sessionUserId, guildId ?? "demo");

    const msgs = await db
      .select()
      .from(discordMessages)
      .where(eq(discordMessages.userId, sessionUserId))
      .orderBy(desc(discordMessages.createdAt))
      .limit(50);

    res.json(msgs);
  } catch (err: any) {
    res.status(500).json({ error: err?.message ?? "Failed to load messages." });
  }
});

router.get("/monitor/violations", async (req, res) => {
  try {
    const sessionUserId: string | undefined = (req.session as any).userId;
    if (!sessionUserId) return res.status(401).json({ error: "Not authenticated." });

    const { guildId } = req.query as { guildId?: string };
    await seedDemoData(sessionUserId, guildId ?? "demo");

    const logs = await db
      .select()
      .from(moderationLogs)
      .where(eq(moderationLogs.userId, sessionUserId))
      .orderBy(desc(moderationLogs.createdAt))
      .limit(50);

    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err?.message ?? "Failed to load violations." });
  }
});

export default router;
