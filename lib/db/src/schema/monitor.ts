import { pgTable, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { users } from "./users";

export const discordMessages = pgTable("discord_messages", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  guildId: text("guild_id"),
  channelName: text("channel_name").notNull().default("general"),
  authorName: text("author_name").notNull(),
  authorDiscriminator: text("author_discriminator").notNull().default("0000"),
  content: text("content").notNull(),
  flagged: boolean("flagged").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const moderationLogs = pgTable("moderation_logs", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  guildId: text("guild_id"),
  offenderName: text("offender_name").notNull(),
  offenderDiscriminator: text("offender_discriminator").notNull().default("0000"),
  ruleTitle: text("rule_title").notNull(),
  messageContent: text("message_content").notNull(),
  actionTaken: text("action_taken").notNull(),
  channelName: text("channel_name").notNull().default("general"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export type DiscordMessage = typeof discordMessages.$inferSelect;
export type ModerationLog = typeof moderationLogs.$inferSelect;
