import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import { db } from '@workspace/db';
import { sql } from 'drizzle-orm';
import { logger } from './lib/logger';

const rooms = new Map<string, Set<WebSocket>>();

function broadcast(roomId: string, payload: object, exclude?: WebSocket) {
  const clients = rooms.get(roomId);
  if (!clients) return;
  const text = JSON.stringify(payload);
  for (const client of clients) {
    if (client !== exclude && client.readyState === WebSocket.OPEN) {
      client.send(text);
    }
  }
}

export function attachWebSocket(server: Server) {
  const wss = new WebSocketServer({ server, path: '/api/ws' });

  wss.on('connection', (ws) => {
    let currentRoom: string | null = null;

    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString());

        if (msg.type === 'join' && msg.roomId) {
          if (currentRoom) rooms.get(currentRoom)?.delete(ws);
          currentRoom = msg.roomId as string;
          if (!rooms.has(currentRoom)) rooms.set(currentRoom, new Set());
          rooms.get(currentRoom)!.add(ws);

        } else if (msg.type === 'message' && currentRoom && msg.content?.trim()) {
          const id = crypto.randomUUID();
          const createdAt = new Date().toISOString();

          await db.execute(sql`
            INSERT INTO chat_messages (id, room_id, user_id, user_email, content, created_at)
            VALUES (${id}, ${currentRoom}, ${msg.userId ?? null}, ${msg.userEmail ?? 'Guest'}, ${msg.content.trim()}, NOW())
          `);

          const outbound = {
            type: 'message',
            id,
            roomId: currentRoom,
            userId: msg.userId ?? null,
            userEmail: msg.userEmail ?? 'Guest',
            content: msg.content.trim(),
            createdAt,
          };

          ws.send(JSON.stringify(outbound));
          broadcast(currentRoom, outbound, ws);
        }
      } catch (err) {
        logger.error({ err }, 'WS message error');
      }
    });

    ws.on('close', () => {
      if (currentRoom) rooms.get(currentRoom)?.delete(ws);
    });
  });

  logger.info('WebSocket server attached at /api/ws');
}
