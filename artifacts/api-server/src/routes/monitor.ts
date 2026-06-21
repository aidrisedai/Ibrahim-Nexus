import { Router } from "express";
import { db, discordMessages, moderationLogs } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/monitor/messages", async (req, res) => {
  try {
    const sessionUserId: string | undefined = (req.session as any).userId;
    if (!sessionUserId) return res.status(401).json({ error: "Not authenticated." });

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
