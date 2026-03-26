import { z } from "zod";

export const CLASS_JOBS_STORE_KEY = "p4a_class_jobs_v2";
export const CLASS_JOBS_VERSION = 2 as const;

export const classJobsPreferenceSourceSchema = z.enum(["teacher", "pupil"]);
export type ClassJobsPreferenceSource = z.infer<typeof classJobsPreferenceSourceSchema>;

export const classJobsAssignmentEventTypeSchema = z.enum([
  "assigned",
  "swapped",
  "confirmed",
  "auto-reassigned-for-absence",
  "generated",
]);
export type ClassJobsAssignmentEventType = z.infer<typeof classJobsAssignmentEventTypeSchema>;

export const classJobsWeeklyRotaStatusSchema = z.enum(["draft", "confirmed"]);
export type ClassJobsWeeklyRotaStatus = z.infer<typeof classJobsWeeklyRotaStatusSchema>;

export const classJobsJobConfigSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  slots: z.number().int().min(1).max(20),
  icon: z.string().min(1),
  color: z.string().min(1),
  teacherLocks: z.array(z.string().min(1)).default([]),
  hardRestrictions: z.array(z.string().min(1)).default([]),
});
export type ClassJobsJobConfig = z.infer<typeof classJobsJobConfigSchema>;

export const classJobsPupilPreferenceSchema = z.object({
  pupilId: z.string().min(1),
  preferredJobIds: z.array(z.string().min(1)).default([]),
  avoidJobIds: z.array(z.string().min(1)).default([]),
  submittedAt: z.string().min(1),
  source: classJobsPreferenceSourceSchema,
});
export type ClassJobsPupilPreference = z.infer<typeof classJobsPupilPreferenceSchema>;

export const classJobsAssignmentEventSchema = z.object({
  type: classJobsAssignmentEventTypeSchema,
  at: z.string().min(1),
  weekStartIso: z.string().min(1),
  pupilId: z.string().min(1).optional(),
  jobId: z.string().min(1).optional(),
  fromJobId: z.string().min(1).optional(),
  toJobId: z.string().min(1).optional(),
  actor: z.enum(["teacher", "pupil", "algorithm"]).default("algorithm"),
  note: z.string().nullable().optional(),
});
export type ClassJobsAssignmentEvent = z.infer<typeof classJobsAssignmentEventSchema>;

export const classJobsConfirmedAssignmentSchema = z.object({
  weekStartIso: z.string().min(1),
  pupilId: z.string().min(1),
  jobId: z.string().min(1),
  at: z.string().min(1),
  source: z.enum(["generated", "confirmed", "manual", "auto-reassigned-for-absence"]),
});
export type ClassJobsConfirmedAssignment = z.infer<typeof classJobsConfirmedAssignmentSchema>;

export const classJobsUncoveredSlotSchema = z.object({
  jobId: z.string().min(1),
  slotIndex: z.number().int().min(0),
  reason: z.string().min(1),
});
export type ClassJobsUncoveredSlot = z.infer<typeof classJobsUncoveredSlotSchema>;

export const classJobsWeeklyRotaSchema = z.object({
  weekStartIso: z.string().min(1),
  status: classJobsWeeklyRotaStatusSchema,
  assignments: z.record(z.string(), z.array(z.string())),
  manualOverrides: z.record(z.string(), z.array(z.string())).default({}),
  absentIds: z.array(z.string().min(1)).default([]),
  uncoveredSlots: z.array(classJobsUncoveredSlotSchema).default([]),
  generatedAt: z.string().min(1),
  confirmedAt: z.string().nullable().optional(),
  events: z.array(classJobsAssignmentEventSchema).default([]),
});
export type ClassJobsWeeklyRota = z.infer<typeof classJobsWeeklyRotaSchema>;

export const classJobsLegacyReviewItemSchema = z.object({
  name: z.string().min(1),
  reason: z.string().min(1),
  sourceKey: z.string().optional(),
  count: z.number().int().min(1).default(1),
});
export type ClassJobsLegacyReviewItem = z.infer<typeof classJobsLegacyReviewItemSchema>;

export const classJobsStateSchema = z.object({
  version: z.literal(CLASS_JOBS_VERSION),
  selectedWeekIso: z.string().min(1),
  generatedWeeksToPreview: z.number().int().min(1).max(6).default(4),
  preferenceMode: z.enum(["teacher", "pupil"]).default("teacher"),
  jobs: z.array(classJobsJobConfigSchema),
  pupilPreferences: z.record(z.string(), classJobsPupilPreferenceSchema).default({}),
  rotas: z.record(z.string(), classJobsWeeklyRotaSchema).default({}),
  confirmedAssignments: z.array(classJobsConfirmedAssignmentSchema).default([]),
  auditLog: z.array(classJobsAssignmentEventSchema).default([]),
  reviewQueue: z.array(classJobsLegacyReviewItemSchema).default([]),
});
export type ClassJobsStateV2 = z.infer<typeof classJobsStateSchema>;

export const classJobsLegacyHistoryEntrySchema = z.object({
  pupil: z.string().min(1),
  job: z.string().min(1),
  date: z.string().min(1),
});
export type ClassJobsLegacyHistoryEntry = z.infer<typeof classJobsLegacyHistoryEntrySchema>;

export const classJobsLegacyJobSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  slots: z.number().int().min(1),
  icon: z.string().min(1),
  color: z.string().min(1),
  locks: z.array(z.string().min(1)).default([]),
});
export type ClassJobsLegacyJob = z.infer<typeof classJobsLegacyJobSchema>;

export const classJobsLegacyRotaSchema = z.object({
  date: z.string().min(1),
  assignment: z.record(z.string(), z.array(z.string())),
  confirmed: z.boolean(),
});
export type ClassJobsLegacyRota = z.infer<typeof classJobsLegacyRotaSchema>;

export const classJobsLegacyDefaultsSchema = z.object({
  history: z.array(classJobsLegacyHistoryEntrySchema).default([]),
  rota: classJobsLegacyRotaSchema.nullable().optional(),
  jobs: z.array(classJobsLegacyJobSchema).default([]),
  absent: z.array(z.string().min(1)).default([]),
  pupils: z.array(z.string().min(1)).default([]),
  rotaDay: z.number().int().optional(),
});
export type ClassJobsLegacyDefaults = z.infer<typeof classJobsLegacyDefaultsSchema>;

