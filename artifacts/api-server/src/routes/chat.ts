import { Router, type IRouter } from 'express';
import { db } from '@workspace/db';
import { sql } from 'drizzle-orm';

const router: IRouter = Router();

function requireAuth(req: any, res: any, next: any) {
  if (!(req.session as any).userId) return res.status(401).json({ error: 'Not authenticated.' });
  next();
}

// GET /api/chat/rooms — only rooms the user is a member of
router.get('/chat/rooms', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const rooms = await db.execute(sql`
    SELECT r.*, (r.owner_id = ${userId}) AS is_owner
    FROM chat_rooms r
    JOIN chat_room_members m ON m.room_id = r.id
    WHERE m.user_id = ${userId}
    ORDER BY r.created_at ASC
  `);
  res.json(rooms.rows);
});

// POST /api/chat/rooms — create room, add self as member
router.post('/chat/rooms', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const { name } = req.body as { name?: string };
  if (!name?.trim()) return res.status(400).json({ error: 'Room name is required.' });

  const id = crypto.randomUUID();
  const result = await db.execute(sql`
    INSERT INTO chat_rooms (id, name, owner_id, created_at)
    VALUES (${id}, ${name.trim()}, ${userId}, NOW())
    RETURNING *
  `);
  await db.execute(sql`
    INSERT INTO chat_room_members (room_id, user_id) VALUES (${id}, ${userId})
    ON CONFLICT DO NOTHING
  `);
  res.status(201).json({ ...result.rows[0], is_owner: true });
});

// DELETE /api/chat/rooms/:id — only owner
router.delete('/chat/rooms/:id', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const room = await db.execute(sql`SELECT owner_id FROM chat_rooms WHERE id = ${req.params.id}`);
  if (!room.rows[0]) return res.status(404).json({ error: 'Room not found.' });
  if ((room.rows[0] as any).owner_id !== userId) return res.status(403).json({ error: 'Only the owner can delete this room.' });
  await db.execute(sql`DELETE FROM chat_rooms WHERE id = ${req.params.id}`);
  res.json({ ok: true });
});

// GET /api/chat/rooms/:roomId/messages — only members
router.get('/chat/rooms/:roomId/messages', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const membership = await db.execute(sql`
    SELECT 1 FROM chat_room_members WHERE room_id = ${req.params.roomId} AND user_id = ${userId}
  `);
  if (!membership.rows.length) return res.status(403).json({ error: 'Not a member of this room.' });

  const messages = await db.execute(sql`
    SELECT * FROM chat_messages WHERE room_id = ${req.params.roomId}
    ORDER BY created_at ASC LIMIT 200
  `);
  res.json(messages.rows);
});

// GET /api/chat/rooms/:roomId/members — list members
router.get('/chat/rooms/:roomId/members', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const membership = await db.execute(sql`
    SELECT 1 FROM chat_room_members WHERE room_id = ${req.params.roomId} AND user_id = ${userId}
  `);
  if (!membership.rows.length) return res.status(403).json({ error: 'Not a member of this room.' });

  const members = await db.execute(sql`
    SELECT u.id, u.email FROM users u
    JOIN chat_room_members m ON m.user_id = u.id
    WHERE m.room_id = ${req.params.roomId}
  `);
  res.json(members.rows);
});

// POST /api/chat/rooms/:roomId/invite — owner invites a friend
router.post('/chat/rooms/:roomId/invite', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const { friendId } = req.body as { friendId?: string };
  if (!friendId) return res.status(400).json({ error: 'friendId is required.' });

  const room = await db.execute(sql`SELECT owner_id FROM chat_rooms WHERE id = ${req.params.roomId}`);
  if (!room.rows[0]) return res.status(404).json({ error: 'Room not found.' });
  if ((room.rows[0] as any).owner_id !== userId) return res.status(403).json({ error: 'Only the owner can invite.' });

  // Verify they are actually friends
  const friendship = await db.execute(sql`
    SELECT 1 FROM friendships
    WHERE status = 'accepted'
      AND ((requester_id = ${userId} AND recipient_id = ${friendId})
        OR (requester_id = ${friendId} AND recipient_id = ${userId}))
  `);
  if (!friendship.rows.length) return res.status(403).json({ error: 'You can only invite friends.' });

  await db.execute(sql`
    INSERT INTO chat_room_members (room_id, user_id) VALUES (${req.params.roomId}, ${friendId})
    ON CONFLICT DO NOTHING
  `);
  res.json({ ok: true });
});

// DELETE /api/chat/rooms/:roomId/members/:memberId — owner removes a member
router.delete('/chat/rooms/:roomId/members/:memberId', requireAuth, async (req, res) => {
  const { userId } = req.session as any;
  const room = await db.execute(sql`SELECT owner_id FROM chat_rooms WHERE id = ${req.params.roomId}`);
  if (!room.rows[0]) return res.status(404).json({ error: 'Room not found.' });
  if ((room.rows[0] as any).owner_id !== userId) return res.status(403).json({ error: 'Only the owner can remove members.' });
  if (req.params.memberId === userId) return res.status(400).json({ error: 'Cannot remove yourself.' });

  await db.execute(sql`
    DELETE FROM chat_room_members WHERE room_id = ${req.params.roomId} AND user_id = ${req.params.memberId}
  `);
  res.json({ ok: true });
});

export default router;
