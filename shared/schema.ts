import { pgTable, text, serial, integer, timestamp, uuid, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const scores = pgTable("scores", {
  id: serial("id").primaryKey(),
  game: text("game").notNull(),
  playerName: text("player_name").notNull().default('Player'),
  score: integer("score").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  difficulty: text("difficulty").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertScoreSchema = createInsertSchema(scores).omit({ id: true, createdAt: true });
export type InsertScore = z.infer<typeof insertScoreSchema>;
export type Score = typeof scores.$inferSelect;

export const pupils = pgTable("pupils", {
  id:        text("id").primaryKey(),
  firstName: text("first_name").notNull(),
  active:    boolean("active").default(true),
});

export type Pupil = typeof pupils.$inferSelect;

export const checkins = pgTable("checkins", {
  id:           uuid("id").primaryKey().defaultRandom(),
  pupilId:      text("pupil_id").references(() => pupils.id),
  dateLocal:    text("date_local").notNull(),
  timeLocal:    text("time_local").notNull(),
  timestampUtc: timestamp("timestamp_utc", { withTimezone: true }).notNull(),
  periodKey:    text("period_key").notNull(),
  emotionKey:   text("emotion_key").notNull(),
  intensity:    integer("intensity"),
  helpKey:      text("help_key"),
  contextKey:   text("context_key"),
  note:         text("note"),
  teacherNote:  text("teacher_note"),
  reviewed:     boolean("reviewed").default(false),
  createdAt:    timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCheckinSchema = createInsertSchema(checkins).omit({ id: true, createdAt: true });
export type InsertCheckin = z.infer<typeof insertCheckinSchema>;
export type Checkin = typeof checkins.$inferSelect;

export const emotionImages = pgTable("emotion_images", {
  emotionKey: text("emotion_key").primaryKey(),
  imageData:  text("image_data").notNull(),
  mimeType:   text("mime_type").notNull().default("image/png"),
  sizeBytes:  integer("size_bytes"),
  updatedAt:  timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export type EmotionImage = typeof emotionImages.$inferSelect;
