import { Router, type IRouter } from 'express';
import { db } from '@workspace/db';
import { sql } from 'drizzle-orm';

const router: IRouter = Router();

router.get('/chat/rooms', async (req, res) => {
  const rooms = await db.execute(sql`SELECT * FROM chat_rooms ORDER BY created_at ASC`);
  res.json(rooms.rows);
});

router.post('/chat/rooms', async (req, res) => {
  const session = req.session as any;
  const { name } = req.body as { name?: string };
  if (!name?.trim()) return res.status(400).json({ error: 'Room name is required.' });

  const id = crypto.randomUUID();
  const result = await db.execute(sql`
    INSERT INTO chat_rooms (id, name, owner_id, created_at)
    VALUES (${id}, ${name.trim()}, ${session.userId ?? null}, NOW())
    RETURNING *
  `);
  res.status(201).json(result.rows[0]);
});

router.delete('/chat/rooms/:id', async (req, res) => {
  await db.execute(sql`DELETE FROM chat_rooms WHERE id = ${req.params.id}`);
  res.json({ ok: true });
});

router.get('/chat/rooms/:roomId/messages', async (req, res) => {
  const messages = await db.execute(sql`
    SELECT * FROM chat_messages
    WHERE room_id = ${req.params.roomId}
    ORDER BY created_at ASC
    LIMIT 200
  `);
  res.json(messages.rows);
});

export default router;
