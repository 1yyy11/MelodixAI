import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";
import { tracksTable } from "./tracks";

export const playsTable = pgTable("plays", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  trackId: text("track_id").notNull().references(() => tracksTable.id, { onDelete: "cascade" }),
  playedAt: timestamp("played_at").notNull().defaultNow(),
});

export type Play = typeof playsTable.$inferSelect;
