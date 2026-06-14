import { Router, type IRouter } from 'express';
import { db, rules, punishmentTiers } from '@workspace/db';
import { eq, and } from 'drizzle-orm';

const router: IRouter = Router();

function requireAuth(req: any, res: any, next: any) {
  if (!(req.session as any)?.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
}

router.get('/rules', requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as string;
  const rows = await db.select().from(rules).where(eq(rules.userId, userId));
  res.json(rows);
});

router.post('/rules', requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as string;
  const { title, description, guildId } = req.body as { title?: string; description?: string; guildId?: string };

  if (!title?.trim()) return res.status(400).json({ error: 'Title is required.' });
  if (!description?.trim()) return res.status(400).json({ error: 'Description is required.' });

  const existing = await db.select().from(rules).where(eq(rules.userId, userId));
  const ruleNumber = existing.length + 1;

  const [row] = await db.insert(rules).values({
    id: crypto.randomUUID(),
    userId,
    guildId: guildId ?? null,
    ruleNumber,
    title: title.trim(),
    description: description.trim(),
  }).returning();

  res.status(201).json(row);
});

router.put('/rules/:id', requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as string;
  const { id } = req.params;
  const { title, description } = req.body as { title?: string; description?: string };

  if (!title?.trim()) return res.status(400).json({ error: 'Title is required.' });
  if (!description?.trim()) return res.status(400).json({ error: 'Description is required.' });

  const [row] = await db.update(rules)
    .set({ title: title.trim(), description: description.trim() })
    .where(and(eq(rules.id, id), eq(rules.userId, userId)))
    .returning();

  if (!row) return res.status(404).json({ error: 'Rule not found.' });
  res.json(row);
});

router.delete('/rules/:id', requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as string;
  const { id } = req.params;

  await db.delete(rules).where(and(eq(rules.id, id), eq(rules.userId, userId)));
  res.json({ ok: true });
});

router.get('/punishment-tiers', requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as string;
  const rows = await db.select().from(punishmentTiers).where(eq(punishmentTiers.userId, userId));
  res.json(rows);
});

router.put('/punishment-tiers', requireAuth, async (req, res) => {
  const userId = (req.session as any).userId as string;
  const tiers = req.body as Array<{ offenseCount: number; action: string; durationMinutes?: number | null }>;

  if (!Array.isArray(tiers)) return res.status(400).json({ error: 'Expected array of tiers.' });

  await db.delete(punishmentTiers).where(eq(punishmentTiers.userId, userId));

  if (tiers.length > 0) {
    await db.insert(punishmentTiers).values(
      tiers.map(t => ({
        id: crypto.randomUUID(),
        userId,
        guildId: null,
        offenseCount: t.offenseCount,
        action: t.action,
        durationMinutes: t.durationMinutes ?? null,
      }))
    );
  }

  const rows = await db.select().from(punishmentTiers).where(eq(punishmentTiers.userId, userId));
  res.json(rows);
});

export default router;
