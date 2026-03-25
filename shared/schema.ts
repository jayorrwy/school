import { pgTable, text, serial, integer, timestamp, uuid, boolean, jsonb, uniqueIndex, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const scores = pgTable("scores", {
  id: serial("id").primaryKey(),
  game: text("game").notNull(),
  playerName: text("player_name").notNull().default("Player"),
  score: integer("score").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  difficulty: text("difficulty").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertScoreSchema = createInsertSchema(scores).omit({ id: true, createdAt: true });
export type InsertScore = z.infer<typeof insertScoreSchema>;
export type Score = typeof scores.$inferSelect;

/** Lineup / reports: optional; null treated as unspecified in client helpers */
export const pupilGenderEnum = z.enum(["boy", "girl", "unspecified"]);
export type PupilGender = z.infer<typeof pupilGenderEnum>;

export const pupils = pgTable("pupils", {
  id: text("id").primaryKey(),
  firstName: text("first_name").notNull(),
  /** false when archived; archived pupils stay in DB for historical notes and check-ins */
  active: boolean("active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  gender: text("gender"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
});

export type Pupil = typeof pupils.$inferSelect;

export const observations = pgTable("observations", {
  id: serial("id").primaryKey(),
  pupilId: text("pupil_id").references(() => pupils.id, { onDelete: "set null" }),
  area: text("area").notNull(),
  tag: text("tag"),
  note: text("note").notNull(),
  sourceRoute: text("source_route"),
  followUp: boolean("follow_up").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export type Observation = typeof observations.$inferSelect;

export const insertObservationInputSchema = z.object({
  /** Omit or null for a whole-class note */
  pupilId: z.string().min(1).optional().nullable(),
  area: z.string().min(1, "Choose an area of learning"),
  tag: z.string().max(120).nullable().optional(),
  note: z.string().min(1, "Jot down your observation"),
  sourceRoute: z.string().max(200).nullable().optional(),
  followUp: z.boolean().optional(),
});

export const patchObservationInputSchema = z.object({
  pupilId: z.string().min(1).optional().nullable(),
  area: z.string().min(1).optional(),
  tag: z.string().max(120).nullable().optional(),
  note: z.string().min(1).optional(),
  sourceRoute: z.string().max(200).nullable().optional(),
  followUp: z.boolean().optional(),
});

export type InsertObservationInput = z.infer<typeof insertObservationInputSchema>;
export type PatchObservationInput = z.infer<typeof patchObservationInputSchema>;

export const createPupilInputSchema = z.object({
  firstName: z.string().min(1, "Add a first name").max(80),
  gender: pupilGenderEnum.nullable().optional(),
});

export const patchPupilInputSchema = z.object({
  firstName: z.string().min(1).max(80).optional(),
  gender: pupilGenderEnum.nullable().optional(),
  sortOrder: z.number().int().optional(),
});

export const reorderPupilsInputSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export const bulkPupilsPasteInputSchema = z.object({
  lines: z.string().min(1),
  /** If true, skip lines that match an existing active first name (case-insensitive) */
  skipDuplicates: z.boolean().optional(),
});

export const checkins = pgTable("checkins", {
  id: uuid("id").primaryKey().defaultRandom(),
  pupilId: text("pupil_id").references(() => pupils.id),
  dateLocal: text("date_local").notNull(),
  timeLocal: text("time_local").notNull(),
  timestampUtc: timestamp("timestamp_utc", { withTimezone: true }).notNull(),
  periodKey: text("period_key").notNull(),
  emotionKey: text("emotion_key").notNull(),
  intensity: integer("intensity"),
  helpKey: text("help_key"),
  contextKey: text("context_key"),
  note: text("note"),
  teacherNote: text("teacher_note"),
  reviewed: boolean("reviewed").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertCheckinSchema = createInsertSchema(checkins).omit({ id: true, createdAt: true });
export type InsertCheckin = z.infer<typeof insertCheckinSchema>;
export type Checkin = typeof checkins.$inferSelect;

export const emotionImages = pgTable("emotion_images", {
  emotionKey: text("emotion_key").primaryKey(),
  imageData: text("image_data").notNull(),
  mimeType: text("mime_type").notNull().default("image/png"),
  sizeBytes: integer("size_bytes"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export type EmotionImage = typeof emotionImages.$inferSelect;

export const appStore = pgTable("app_store", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export type AppStoreEntry = typeof appStore.$inferSelect;

/* ─── Quick Check / exit tickets ─────────────────────────────────────────── */

export const quickCheckModeEnum = z.enum(["traffic_light", "quiz", "teacher_judgement"]);
export type QuickCheckMode = z.infer<typeof quickCheckModeEnum>;

export const deliveryModeEnum = z.enum(["teacher_led", "pupil_device"]);
export type DeliveryMode = z.infer<typeof deliveryModeEnum>;

const quizQuestionSchema = z.object({
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(4),
  correctIndex: z.number().int().min(0),
});

export const quickCheckConfigTrafficLightSchema = z.object({
  deliveryMode: deliveryModeEnum,
  instructions: z.string().optional(),
});

export const quickCheckConfigQuizSchema = z.object({
  deliveryMode: deliveryModeEnum,
  instructions: z.string().optional(),
  questions: z.array(quizQuestionSchema).min(1).max(4).superRefine((questions, ctx) => {
    questions.forEach((q, i) => {
      if (q.correctIndex >= q.options.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Question ${i + 1}: correct answer index is out of range`,
          path: [i, "correctIndex"],
        });
      }
    });
  }),
});

export const quickCheckConfigTeacherJudgementSchema = z.object({
  instructions: z.string().optional(),
});

export type QuickCheckConfigTrafficLight = z.infer<typeof quickCheckConfigTrafficLightSchema>;
export type QuickCheckConfigQuiz = z.infer<typeof quickCheckConfigQuizSchema>;
export type QuickCheckConfigTeacherJudgement = z.infer<typeof quickCheckConfigTeacherJudgementSchema>;

export function parseQuickCheckConfig(mode: "traffic_light", raw: unknown): QuickCheckConfigTrafficLight;
export function parseQuickCheckConfig(mode: "quiz", raw: unknown): QuickCheckConfigQuiz;
export function parseQuickCheckConfig(mode: "teacher_judgement", raw: unknown): QuickCheckConfigTeacherJudgement;
export function parseQuickCheckConfig(mode: QuickCheckMode, raw: unknown): QuickCheckConfigTrafficLight | QuickCheckConfigQuiz | QuickCheckConfigTeacherJudgement {
  if (mode === "traffic_light") return quickCheckConfigTrafficLightSchema.parse(raw);
  if (mode === "quiz") return quickCheckConfigQuizSchema.parse(raw);
  return quickCheckConfigTeacherJudgementSchema.parse(raw);
}

/** Use when `mode` is a variable (not a literal) so overload resolution applies. */
export function validateQuickCheckConfigForMode(mode: QuickCheckMode, raw: unknown): void {
  switch (mode) {
    case "traffic_light":
      quickCheckConfigTrafficLightSchema.parse(raw);
      return;
    case "quiz":
      quickCheckConfigQuizSchema.parse(raw);
      return;
    case "teacher_judgement":
      quickCheckConfigTeacherJudgementSchema.parse(raw);
      return;
  }
}

export const quickChecks = pgTable("quick_checks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  area: text("area").notNull(),
  mode: text("mode").notNull(),
  configJson: jsonb("config_json").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const quickCheckAttempts = pgTable(
  "quick_check_attempts",
  {
    id: serial("id").primaryKey(),
    quickCheckId: integer("quick_check_id")
      .notNull()
      .references(() => quickChecks.id, { onDelete: "cascade" }),
    pupilId: text("pupil_id").references(() => pupils.id, { onDelete: "set null" }),
    responseJson: jsonb("response_json").$type<Record<string, unknown>>().notNull(),
    judgement: text("judgement"),
    score: integer("score"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [uniqueIndex("quick_check_attempts_qc_pupil_uidx").on(t.quickCheckId, t.pupilId)],
);

export type QuickCheck = typeof quickChecks.$inferSelect;
export type QuickCheckAttempt = typeof quickCheckAttempts.$inferSelect;

export const insertQuickCheckSchema = z.object({
  title: z.string().min(1, "Add a title"),
  area: z.string().min(1, "Choose or enter a curriculum area"),
  mode: quickCheckModeEnum,
  configJson: z.unknown(),
});

export type InsertQuickCheckInput = z.infer<typeof insertQuickCheckSchema>;

export const judgementLevelEnum = z.enum(["secure", "developing", "needs_support"]);
export type JudgementLevel = z.infer<typeof judgementLevelEnum>;

export const trafficLightColourEnum = z.enum(["green", "amber", "red"]);

/* ─── Guided group plans (Support / Core / Challenge) ───────────────────── */

export const groupPlanGroupKeyEnum = z.enum(["support", "core", "challenge"]);
export type GroupPlanGroupKey = z.infer<typeof groupPlanGroupKeyEnum>;

export const groupPlans = pgTable("group_plans", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  sourceQuickCheckId: integer("source_quick_check_id").references(() => quickChecks.id, { onDelete: "set null" }),
  area: text("area"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const groupPlanGroups = pgTable(
  "group_plan_groups",
  {
    id: serial("id").primaryKey(),
    planId: integer("plan_id")
      .notNull()
      .references(() => groupPlans.id, { onDelete: "cascade" }),
    groupKey: text("group_key").notNull(),
    groupLabel: text("group_label").notNull(),
    activityText: text("activity_text"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    uniqueIndex("group_plan_groups_plan_key_uidx").on(t.planId, t.groupKey),
    index("group_plan_groups_plan_idx").on(t.planId),
  ],
);

export const groupPlanMembers = pgTable(
  "group_plan_members",
  {
    id: serial("id").primaryKey(),
    planGroupId: integer("plan_group_id")
      .notNull()
      .references(() => groupPlanGroups.id, { onDelete: "cascade" }),
    pupilId: text("pupil_id")
      .notNull()
      .references(() => pupils.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("group_plan_members_group_idx").on(t.planGroupId)],
);

export type GroupPlan = typeof groupPlans.$inferSelect;
export type GroupPlanGroup = typeof groupPlanGroups.$inferSelect;
export type GroupPlanMember = typeof groupPlanMembers.$inferSelect;

export const groupPlanMemberInputSchema = z.object({
  pupilId: z.string().min(1),
  sortOrder: z.number().int().min(0),
});

export const groupPlanGroupInputSchema = z.object({
  groupKey: groupPlanGroupKeyEnum,
  groupLabel: z.string().min(1).max(80).optional(),
  activityText: z.string().max(4000).nullable().optional(),
  sortOrder: z.number().int().min(0).max(10),
  members: z.array(groupPlanMemberInputSchema),
});

const groupKeysRequired: GroupPlanGroupKey[] = ["support", "core", "challenge"];

export const createGroupPlanInputSchema = z
  .object({
    title: z.string().min(1, "Add a title").max(200),
    sourceQuickCheckId: z.number().int().positive().nullable().optional(),
    area: z.string().max(200).nullable().optional(),
    note: z.string().max(4000).nullable().optional(),
    groups: z.array(groupPlanGroupInputSchema).length(3),
  })
  .superRefine((data, ctx) => {
    const keys = new Set(data.groups.map((g) => g.groupKey));
    for (const key of groupKeysRequired) {
      if (!keys.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Each plan needs Support, Core and Challenge — missing “${key}”.`,
          path: ["groups"],
        });
      }
    }
    const seen = new Set<string>();
    for (const g of data.groups) {
      if (seen.has(g.groupKey)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Duplicate group key.",
          path: ["groups"],
        });
        break;
      }
      seen.add(g.groupKey);
    }
  });

export const patchGroupPlanInputSchema = createGroupPlanInputSchema;

export type CreateGroupPlanInput = z.infer<typeof createGroupPlanInputSchema>;
export type PatchGroupPlanInput = z.infer<typeof patchGroupPlanInputSchema>;
