import { Router, type IRouter } from 'express';
import { db } from '@workspace/db';
import { sql } from 'drizzle-orm';

const router: IRouter = Router();

function requireAuth(req: any, res: any, next: any) {
  if (!(req.session as any).userId) return res.status(401).json({ error: 'Not authenticated.' });
  next();
}

// GET /api/friends — accepted friends
router.get('/friends', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const friends = await db.execute(sql`
    SELECT f.id AS friendship_id,
           CASE WHEN f.requester_id = ${userId} THEN u2.id ELSE u1.id END AS id,
           CASE WHEN f.requester_id = ${userId} THEN u2.email ELSE u1.email END AS email
    FROM friendships f
    JOIN users u1 ON u1.id = f.requester_id
    JOIN users u2 ON u2.id = f.recipient_id
    WHERE f.status = 'accepted'
      AND (f.requester_id = ${userId} OR f.recipient_id = ${userId})
    ORDER BY email ASC
  `);
  res.json(friends.rows);
});

// GET /api/friends/requests — pending requests sent TO me
router.get('/friends/requests', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const requests = await db.execute(sql`
    SELECT f.id AS friendship_id, u.id, u.email, f.created_at
    FROM friendships f
    JOIN users u ON u.id = f.requester_id
    WHERE f.recipient_id = ${userId} AND f.status = 'pending'
    ORDER BY f.created_at DESC
  `);
  res.json(requests.rows);
});

// POST /api/friends/request — send a request by email
router.post('/friends/request', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const { email } = req.body as { email?: string };
  if (!email?.trim()) return res.status(400).json({ error: 'Email is required.' });

  const target = await db.execute(sql`SELECT id, email FROM users WHERE email = ${email.trim().toLowerCase()}`);
  if (!target.rows.length) return res.status(404).json({ error: 'No user found with that email.' });

  const targetUser = target.rows[0] as any;
  if (targetUser.id === userId) return res.status(400).json({ error: 'You cannot friend yourself.' });

  // Check if already exists in either direction
  const existing = await db.execute(sql`
    SELECT id, status FROM friendships
    WHERE (requester_id = ${userId} AND recipient_id = ${targetUser.id})
       OR (requester_id = ${targetUser.id} AND recipient_id = ${userId})
  `);
  if (existing.rows.length) {
    const row = existing.rows[0] as any;
    if (row.status === 'accepted') return res.status(409).json({ error: 'Already friends.' });
    if (row.status === 'pending') return res.status(409).json({ error: 'Friend request already sent.' });
  }

  const id = crypto.randomUUID();
  await db.execute(sql`
    INSERT INTO friendships (id, requester_id, recipient_id, status, created_at)
    VALUES (${id}, ${userId}, ${targetUser.id}, 'pending', NOW())
  `);
  res.status(201).json({ ok: true, email: targetUser.email });
});

// POST /api/friends/:id/accept
router.post('/friends/:id/accept', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const row = await db.execute(sql`
    SELECT * FROM friendships WHERE id = ${req.params.id} AND recipient_id = ${userId} AND status = 'pending'
  `);
  if (!row.rows.length) return res.status(404).json({ error: 'Request not found.' });
  await db.execute(sql`UPDATE friendships SET status = 'accepted' WHERE id = ${req.params.id}`);
  res.json({ ok: true });
});

// POST /api/friends/:id/decline — decline or remove
router.post('/friends/:id/decline', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  await db.execute(sql`
    DELETE FROM friendships WHERE id = ${req.params.id}
      AND (requester_id = ${userId} OR recipient_id = ${userId})
  `);
  res.json({ ok: true });
});

export default router;
