import { Router, type IRouter } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '@workspace/db';
import { users } from '@workspace/db';
import { eq } from 'drizzle-orm';

const router: IRouter = Router();

router.post('/auth/signup', async (req, res) => {
  const { email, password, name } = req.body as { email?: string; password?: string; name?: string };

  if (!email?.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  const existing = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
  if (existing.length > 0) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const id = crypto.randomUUID();

  const [user] = await db.insert(users).values({
    id,
    email: email.trim().toLowerCase(),
    passwordHash,
  }).returning();

  (req.session as any).userId = user.id;
  (req.session as any).email = user.email;

  res.status(201).json({ id: user.id, email: user.email });
});

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email?.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const [user] = await db.select().from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1);
  if (!user || !user.passwordHash) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  (req.session as any).userId = user.id;
  (req.session as any).email = user.email;

  res.json({ id: user.id, email: user.email });
});

router.post('/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

router.get('/auth/me', (req, res) => {
  const session = req.session as any;
  if (!session.userId) return res.status(401).json({ error: 'Not authenticated.' });
  res.json({ id: session.userId, email: session.email });
});

export default router;
