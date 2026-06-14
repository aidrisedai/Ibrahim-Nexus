import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";
import { users } from "./users";

export const rules = pgTable("rules", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  guildId: text("guild_id"),
  ruleNumber: integer("rule_number").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const punishmentTiers = pgTable("punishment_tiers", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  guildId: text("guild_id"),
  offenseCount: integer("offense_count").notNull(),
  action: text("action").notNull(),
  durationMinutes: integer("duration_minutes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Rule = typeof rules.$inferSelect;
export type InsertRule = typeof rules.$inferInsert;
export type PunishmentTier = typeof punishmentTiers.$inferSelect;
export type InsertPunishmentTier = typeof punishmentTiers.$inferInsert;
