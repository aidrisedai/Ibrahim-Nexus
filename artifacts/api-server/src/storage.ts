import { users } from '@workspace/db';
import { eq } from 'drizzle-orm';
import { db } from '@workspace/db';

export class Storage {
  async getUser(id: string) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(data: { id: string; email?: string }) {
    const [user] = await db
      .insert(users)
      .values(data)
      .onConflictDoUpdate({ target: users.id, set: { email: data.email } })
      .returning();
    return user;
  }
}

export const storage = new Storage();
