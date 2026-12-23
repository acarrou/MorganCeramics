import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { Details, Line, Profile, OrderState } from "../lib/shop";

export const pieces = sqliteTable("pieces", {
  id: text("id").primaryKey(),
  details: text("details", { mode: "json" }).$type<Details>().notNull(),
  stock: integer("stock").notNull(),
  published: integer("published", { mode: "boolean" }).notNull(),
  created: integer("created").notNull(),
  revision: integer("revision").notNull(),
});

export const requests = sqliteTable("requests", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  note: text("note").notNull(),
  lines: text("lines", { mode: "json" }).$type<Line[]>().notNull(),
  status: text("status").$type<OrderState>().notNull(),
  sample: integer("sample", { mode: "boolean" }).notNull(),
  created: integer("created").notNull(),
  acceptance: text("acceptance"),
});

export const studio = sqliteTable("studio", {
  id: text("id").primaryKey(),
  profile: text("profile", { mode: "json" }).$type<Profile>().notNull(),
});

// Private credentials live outside all public profile and catalog records.
export const studioKeys = sqliteTable("studio_keys", {
  userId: text("user_id").primaryKey(),
  salt: text("salt").notNull(),
  verifier: text("verifier").notNull(),
  unlockHash: text("unlock_hash"),
  expires: integer("expires").notNull().default(0),
  attempts: integer("attempts").notNull().default(0),
  windowEnd: integer("window_end").notNull().default(0),
});
