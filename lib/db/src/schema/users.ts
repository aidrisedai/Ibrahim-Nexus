import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  discordId: text("discord_id").unique(),
  discordAccessToken: text("discord_access_token"),
  discordRefreshToken: text("discord_refresh_token"),
  connectedGuildId: text("connected_guild_id"),
  connectedGuildName: text("connected_guild_name"),
  connectedGuildIcon: text("connected_guild_icon"),
  connectedGuildMemberCount: integer("connected_guild_member_count"),
  botToken: text("bot_token"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
