import { pgTable, text, serial, integer, timestamp, uuid, boolean, jsonb } from "drizzle-orm/pg-core";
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

// ── Literacy Check-In ──────────────────────────────────────────────────────

export const literacyQuestions = pgTable("literacy_questions", {
  id:                   text("id").primaryKey(),
  packId:               text("pack_id").notNull(),
  stage:                text("stage"),
  area:                 text("area").notNull(),
  cfeCode:              text("cfe_code"),
  skillTag:             text("skill_tag").notNull(),
  impactLevel:          text("impact_level"),
  difficultyLevel:      text("difficulty_level").notNull(),
  type:                 text("type").notNull(),
  prompt:               text("prompt").notNull(),
  choices:              jsonb("choices").$type<string[]>(),
  answer:               text("answer").notNull(),
  acceptedAnswers:      jsonb("accepted_answers").$type<string[]>(),
  hint:                 text("hint"),
  misconceptionTag:     text("misconception_tag"),
  prerequisiteSkillTag: text("prerequisite_skill_tag"),
});

export type LiteracyQuestion = typeof literacyQuestions.$inferSelect;

export const literacySessions = pgTable("literacy_sessions", {
  id:             uuid("id").primaryKey().defaultRandom(),
  pupilId:        text("pupil_id").references(() => pupils.id),
  packId:         text("pack_id").notNull(),
  startedAt:      timestamp("started_at", { withTimezone: true }).defaultNow(),
  completedAt:    timestamp("completed_at", { withTimezone: true }),
  difficultyMode: text("difficulty_mode").notNull(),
  startingLevel:  text("starting_level"),
  totalQuestions: integer("total_questions"),
  correctCount:   integer("correct_count"),
  teacherNote:    text("teacher_note"),
});

export type LiteracySession = typeof literacySessions.$inferSelect;

export const literacyResponses = pgTable("literacy_responses", {
  id:              uuid("id").primaryKey().defaultRandom(),
  sessionId:       uuid("session_id").references(() => literacySessions.id),
  questionId:      text("question_id").references(() => literacyQuestions.id),
  pupilId:         text("pupil_id"),
  givenAnswer:     text("given_answer").notNull(),
  isCorrect:       boolean("is_correct").notNull(),
  confidence:      text("confidence"),
  timeMs:          integer("time_ms"),
  difficultyLevel: text("difficulty_level").notNull(),
  isProbe:         boolean("is_probe").default(false),
  answeredAt:      timestamp("answered_at", { withTimezone: true }).defaultNow(),
});

export type LiteracyResponse = typeof literacyResponses.$inferSelect;

// ── Maths Millionaire Scores ────────────────────────────────────────────────

export const mathsScores = pgTable("maths_scores", {
  id:         serial("id").primaryKey(),
  playerName: text("player_name").notNull(),
  result:     jsonb("result").$type<Record<string, unknown>>().notNull(),
  playedAt:   timestamp("played_at", { withTimezone: true }).defaultNow(),
});

export type MathsScore = typeof mathsScores.$inferSelect;

// ── Generic App Store (key-value, replaces localStorage for Class Jobs) ─────

export const appStore = pgTable("app_store", {
  key:       text("key").primaryKey(),
  value:     jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export type AppStoreEntry = typeof appStore.$inferSelect;

// ── Glasgow Subway Diorama Project ──────────────────────────────────────────

export interface SubwaySession1 {
  station:           string;
  wallColour:        string;
  wallColourName:    string;
  platformColour:    string;
  platformColourName: string;
  drawingDataUrl:    string;
  complete:          boolean;
  step:              number;
}

export interface SubwaySession2 {
  visited: boolean;
}

export interface SubwaySession3 {
  stars:    number;
  well:     string;
  tricky:   string;
  again:    string;
  learned:  string;
  complete: boolean;
  step:     number;
}

export const subwayProgress = pgTable("subway_progress", {
  pupilId:   text("pupil_id").primaryKey().references(() => pupils.id),
  stuck:     boolean("stuck").default(false),
  session1:  jsonb("session1").$type<SubwaySession1>(),
  session2:  jsonb("session2").$type<SubwaySession2>(),
  session3:  jsonb("session3").$type<SubwaySession3>(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export type SubwayProgress = typeof subwayProgress.$inferSelect;
