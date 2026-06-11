import { Router, type IRouter } from 'express';
import { db } from '@workspace/db';
import { users } from '@workspace/db';
import { eq } from 'drizzle-orm';
import { logger } from '../lib/logger';

const router: IRouter = Router();

const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID ?? '';
const DISCORD_CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET ?? '';

const ADMIN_PERMISSION = BigInt(0x8);

function getRedirectUri(): string {
  const domain = (process.env.REPLIT_DOMAINS ?? '').split(',')[0];
  return domain
    ? `https://${domain}/api/auth/discord/callback`
    : `http://localhost:${process.env.PORT}/api/auth/discord/callback`;
}

function requireAuth(req: any, res: any, next: any) {
  if (!(req.session as any).userId) return res.status(401).json({ error: 'Not authenticated.' });
  next();
}

interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  approximate_member_count?: number;
  permissions: string;
}

async function fetchUserGuilds(accessToken: string): Promise<DiscordGuild[] | null> {
  const res = await fetch('https://discord.com/api/users/@me/guilds?with_counts=true', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  return res.json() as Promise<DiscordGuild[]>;
}

function isAdmin(guild: DiscordGuild): boolean {
  return (BigInt(guild.permissions) & ADMIN_PERMISSION) === ADMIN_PERMISSION;
}

router.get('/auth/discord', (req, res) => {
  if (!DISCORD_CLIENT_ID) {
    return res.status(503).json({ error: 'Discord OAuth is not configured. Set DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET.' });
  }

  const state = crypto.randomUUID();
  (req.session as any).discordOAuthState = state;

  const params = new URLSearchParams({
    client_id: DISCORD_CLIENT_ID,
    redirect_uri: getRedirectUri(),
    response_type: 'code',
    scope: 'identify guilds',
    state,
  });
  res.redirect(`https://discord.com/api/oauth2/authorize?${params.toString()}`);
});

router.get('/auth/discord/callback', async (req, res) => {
  const { code, error, state } = req.query as { code?: string; error?: string; state?: string };

  if (error || !code) {
    return res.redirect('/?discord_error=access_denied');
  }

  const session = req.session as any;
  const expectedState = session.discordOAuthState;
  delete session.discordOAuthState;

  if (!state || !expectedState || state !== expectedState) {
    logger.warn({ state, expectedState }, 'Discord OAuth state mismatch — possible CSRF');
    return res.redirect('/?discord_error=state_mismatch');
  }

  if (!DISCORD_CLIENT_ID || !DISCORD_CLIENT_SECRET) {
    return res.redirect('/?discord_error=not_configured');
  }

  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: getRedirectUri(),
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      logger.error({ status: tokenRes.status, body: errText }, 'Discord token exchange failed');
      return res.redirect('/?discord_error=token_exchange_failed');
    }

    const tokenData = await tokenRes.json() as { access_token: string; refresh_token: string; token_type: string };
    const { access_token, refresh_token } = tokenData;

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!userRes.ok) {
      logger.error({ status: userRes.status }, 'Discord user fetch failed');
      return res.redirect('/?discord_error=user_fetch_failed');
    }
    const discordUser = await userRes.json() as { id: string; username: string; email?: string };

    const userId: string | undefined = session.userId;

    if (userId) {
      await db.update(users)
        .set({ discordId: discordUser.id, discordAccessToken: access_token, discordRefreshToken: refresh_token })
        .where(eq(users.id, userId));
    } else {
      const existing = await db.select().from(users).where(eq(users.discordId, discordUser.id)).limit(1);
      if (existing.length > 0) {
        const u = existing[0];
        await db.update(users)
          .set({ discordAccessToken: access_token, discordRefreshToken: refresh_token })
          .where(eq(users.id, u.id));
        session.userId = u.id;
        session.email = u.email;
      } else {
        const newId = crypto.randomUUID();
        const [newUser] = await db.insert(users).values({
          id: newId,
          discordId: discordUser.id,
          discordAccessToken: access_token,
          discordRefreshToken: refresh_token,
        }).returning();
        session.userId = newUser.id;
        session.email = newUser.email;
      }
    }

    res.redirect('/discord/guilds');
  } catch (err) {
    logger.error({ err }, 'Discord OAuth callback error');
    res.redirect('/?discord_error=server_error');
  }
});

router.get('/discord/guilds', requireAuth, async (req, res) => {
  const session = req.session as any;
  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user?.discordAccessToken) {
    return res.status(400).json({ error: 'No Discord account linked. Connect Discord first.' });
  }

  const guilds = await fetchUserGuilds(user.discordAccessToken);
  if (!guilds) {
    return res.status(401).json({ error: 'Discord token expired. Please reconnect Discord.' });
  }

  const adminGuilds = guilds.filter(isAdmin);
  res.json({ guilds: adminGuilds });
});

router.post('/discord/guild', requireAuth, async (req, res) => {
  const session = req.session as any;
  const { guildId } = req.body as { guildId?: string };

  if (!guildId) {
    return res.status(400).json({ error: 'guildId is required.' });
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user?.discordAccessToken) {
    return res.status(400).json({ error: 'No Discord account linked. Connect Discord first.' });
  }

  const guilds = await fetchUserGuilds(user.discordAccessToken);
  if (!guilds) {
    return res.status(401).json({ error: 'Discord token expired. Please reconnect Discord.' });
  }

  const guild = guilds.find(g => g.id === guildId && isAdmin(g));
  if (!guild) {
    return res.status(403).json({ error: 'Server not found or you do not have admin permission.' });
  }

  await db.update(users)
    .set({
      connectedGuildId: guild.id,
      connectedGuildName: guild.name,
      connectedGuildIcon: guild.icon,
      connectedGuildMemberCount: guild.approximate_member_count ?? null,
    })
    .where(eq(users.id, session.userId));

  res.json({ ok: true, guildId: guild.id, guildName: guild.name });
});

router.get('/discord/connected', requireAuth, async (req, res) => {
  const session = req.session as any;
  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  if (!user.connectedGuildId) {
    return res.json({ connected: false });
  }

  res.json({
    connected: true,
    guildId: user.connectedGuildId,
    guildName: user.connectedGuildName,
    guildIcon: user.connectedGuildIcon,
    memberCount: user.connectedGuildMemberCount,
  });
});

export default router;
