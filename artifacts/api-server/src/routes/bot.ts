import { Router } from "express";
import { db, users } from "@workspace/db";
import { eq } from "drizzle-orm";
import { startBotForUser, stopBotForUser, getBotStatus } from "../discordBot";

const router = Router();

function requireAuth(req: any, res: any, next: any) {
  if (!(req.session as any)?.userId) return res.status(401).json({ error: "Not authenticated" });
  next();
}

router.get("/bot/config", requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as string;
  const [user] = await db.select({ botToken: users.botToken }).from(users).where(eq(users.id, userId));
  const hasToken = !!user?.botToken;
  const status = getBotStatus(userId);
  res.json({ hasToken, status });
});

router.post("/bot/config", requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as string;
  const { token } = req.body as { token?: string };
  if (!token?.trim()) return res.status(400).json({ error: "Token is required." });

  await db.update(users).set({ botToken: token.trim() }).where(eq(users.id, userId));

  try {
    await startBotForUser(userId, token.trim());
    res.json({ ok: true, status: "connected" });
  } catch (err: any) {
    // Token saved but bot failed to connect — surface the error
    await db.update(users).set({ botToken: null }).where(eq(users.id, userId));
    res.status(400).json({ error: `Invalid token or missing intents: ${err?.message ?? "Login failed"}` });
  }
});

router.delete("/bot/config", requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as string;
  await db.update(users).set({ botToken: null }).where(eq(users.id, userId));
  stopBotForUser(userId);
  res.json({ ok: true });
});

export default router;
