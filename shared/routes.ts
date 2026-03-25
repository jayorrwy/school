import { z } from "zod";
import {
  insertQuickCheckSchema,
  insertScoreSchema,
  scores,
  quickCheckModeEnum,
  trafficLightColourEnum,
  judgementLevelEnum,
  bulkPupilsPasteInputSchema,
  createPupilInputSchema,
  patchPupilInputSchema,
  reorderPupilsInputSchema,
  insertObservationInputSchema,
  patchObservationInputSchema,
  createGroupPlanInputSchema,
  groupPlanGroupKeyEnum,
} from "./schema";

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

const pupilSummarySchema = z.object({ id: z.string(), firstName: z.string() });

/** Accepts legacy rows (null active/sortOrder) and coerces so class list always loads after DB push. */
export const pupilRowSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  active: z
    .union([z.boolean(), z.null(), z.undefined()])
    .transform((v) => (v === false ? false : true)),
  sortOrder: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((v) => {
      if (v == null || v === "") return 0;
      const n = typeof v === "string" ? Number(v) : v;
      return Number.isFinite(n) ? n : 0;
    }),
  gender: z.string().nullable().optional(),
  createdAt: z.union([z.string(), z.date()]).nullable().optional(),
  archivedAt: z.union([z.string(), z.date()]).nullable().optional(),
});

export const observationRowSchema = z.object({
  id: z.number(),
  pupilId: z.string().nullable(),
  area: z.string(),
  tag: z.string().nullable(),
  note: z.string(),
  sourceRoute: z.string().nullable(),
  /** Legacy rows may have null; coerce so snapshot API parse never drops the whole payload */
  followUp: z.preprocess((v) => (v == null ? false : Boolean(v)), z.boolean()),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]),
  pupilFirstName: z.string().nullable(),
});

export const groupPlanMemberRowSchema = z.object({
  id: z.number(),
  planGroupId: z.number(),
  pupilId: z.string(),
  sortOrder: z.number(),
  firstName: z.string(),
});

export const groupPlanGroupDetailSchema = z.object({
  id: z.number(),
  planId: z.number(),
  groupKey: groupPlanGroupKeyEnum,
  groupLabel: z.string(),
  activityText: z.string().nullable(),
  sortOrder: z.number(),
  members: z.array(groupPlanMemberRowSchema),
});

export const groupPlanDetailSchema = z.object({
  id: z.number(),
  title: z.string(),
  sourceQuickCheckId: z.number().nullable(),
  area: z.string().nullable(),
  note: z.string().nullable(),
  createdAt: z.union([z.string(), z.date()]),
  updatedAt: z.union([z.string(), z.date()]),
  groups: z.array(groupPlanGroupDetailSchema),
});

export const groupPlanListItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  area: z.string().nullable(),
  sourceQuickCheckId: z.number().nullable(),
  updatedAt: z.union([z.string(), z.date()]),
  memberCount: z.number(),
});

/** Query for GET /api/pupils/:id/snapshot */
export const pupilSnapshotWindowSchema = z.enum(["today", "week", "recent"]);

export const pupilSnapshotPupilSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Hub class / year group label (e.g. P5) */
  yearGroup: z.string().nullable().optional(),
  /** Academic session from hub (e.g. 2025/26) */
  academicYear: z.string().nullable().optional(),
});

const snapshotResponseJson = z.preprocess((v) => {
  if (v != null && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
  return {};
}, z.record(z.string(), z.unknown()));

export const pupilSnapshotQuickCheckAttemptSchema = z.object({
  id: z.number(),
  quickCheckId: z.number(),
  title: z.string(),
  area: z.string(),
  mode: quickCheckModeEnum,
  createdAt: z.union([z.string(), z.date()]),
  responseJson: snapshotResponseJson,
  judgement: z.string().nullable(),
  score: z.number().nullable(),
  quizTotalQuestions: z.number().nullable(),
});

export const pupilSnapshotCheckinSchema = z.object({
  id: z.string(),
  dateLocal: z.string(),
  timeLocal: z.string(),
  timestampUtc: z.union([z.string(), z.date()]),
  emotionKey: z.string(),
  note: z.string().nullable(),
  teacherNote: z.string().nullable(),
});

export const pupilSnapshotGroupMembershipSchema = z.object({
  planId: z.number(),
  planTitle: z.string(),
  planUpdatedAt: z.union([z.string(), z.date()]),
  groupKey: groupPlanGroupKeyEnum,
  groupLabel: z.string(),
  activityText: z.string().nullable(),
});

export const pupilSnapshotResponseSchema = z.object({
  pupil: pupilSnapshotPupilSchema,
  recentObservations: z.array(observationRowSchema),
  recentQuickCheckAttempts: z.array(pupilSnapshotQuickCheckAttemptSchema),
  recentCheckins: z.array(pupilSnapshotCheckinSchema),
  recentGroupMemberships: z.array(pupilSnapshotGroupMembershipSchema),
});

/** Quick Check outcome band (aligned with quickCheckResults bands) */
export const pupilsDashboardQcBandSchema = z.enum(["secure", "nearlyThere", "needsSupport"]);

export const pupilsDashboardLatestQuickCheckSchema = z.object({
  label: z.string(),
  band: pupilsDashboardQcBandSchema,
  checkTitle: z.string(),
  at: z.union([z.string(), z.date()]),
});

export const pupilsDashboardLatestCheckinSchema = z.object({
  emotionKey: z.string(),
  at: z.union([z.string(), z.date()]),
});

export const pupilsDashboardLatestGroupSchema = z.object({
  groupKey: groupPlanGroupKeyEnum,
  groupLabel: z.string(),
  planTitle: z.string(),
  planUpdatedAt: z.union([z.string(), z.date()]),
});

export const pupilsDashboardPupilTileSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  noteCount: z.number(),
  lastNoteAt: z.union([z.string(), z.date()]).nullable(),
  latestQuickCheck: pupilsDashboardLatestQuickCheckSchema.nullable(),
  latestCheckin: pupilsDashboardLatestCheckinSchema.nullable(),
  latestGroup: pupilsDashboardLatestGroupSchema.nullable(),
});

export const pupilsDashboardSummarySchema = z.object({
  pupilsWithNotesCount: z.number(),
  pupilsNeedingSupportLatestQcCount: z.number(),
  checkinsLoggedCount: z.number(),
  pupilsInSupportGroupCount: z.number(),
  totalPupilLinkedNotes: z.number(),
  activePupilsCount: z.number(),
});

export const pupilsDashboardQcDayBucketSchema = z.object({
  date: z.string(),
  secure: z.number(),
  nearlyThere: z.number(),
  needsSupport: z.number(),
});

export const pupilsDashboardAreaCountSchema = z.object({
  area: z.string(),
  count: z.number(),
});

export const pupilsDashboardCheckinDaySchema = z.object({
  date: z.string(),
  count: z.number(),
});

export const pupilsDashboardGroupDistSchema = z.object({
  groupKey: groupPlanGroupKeyEnum,
  count: z.number(),
});

export const pupilsDashboardChartsSchema = z.object({
  quickChecksOverTime: z.array(pupilsDashboardQcDayBucketSchema),
  observationsByArea: z.array(pupilsDashboardAreaCountSchema),
  checkinsByDay: z.array(pupilsDashboardCheckinDaySchema),
  guidedGroupDistribution: z.array(pupilsDashboardGroupDistSchema),
});

export const pupilsDashboardResponseSchema = z.object({
  window: pupilSnapshotWindowSchema,
  summary: pupilsDashboardSummarySchema,
  pupils: z.array(pupilsDashboardPupilTileSchema),
  charts: pupilsDashboardChartsSchema,
});

const patchPupilRouteSchema = patchPupilInputSchema.extend({
  archived: z.boolean().optional(),
});

const quickCheckBandSchema = z.object({
  count: z.number(),
  pupils: z.array(pupilSummarySchema),
});

export const quickCheckResultsResponseSchema = z.object({
  quickCheckId: z.number(),
  mode: quickCheckModeEnum,
  title: z.string(),
  area: z.string(),
  attemptCount: z.number(),
  /** ISO timestamp of the most recent attempt, for classroom recency cues */
  lastResponseAt: z.string().nullable().optional(),
  bands: z.object({
    secure: quickCheckBandSchema,
    nearlyThere: quickCheckBandSchema,
    needsSupport: quickCheckBandSchema,
  }),
});

export const api = {
  pupilsDashboard: {
    get: {
      method: "GET" as const,
      path: "/api/pupils-dashboard" as const,
      responses: {
        200: pupilsDashboardResponseSchema,
      },
    },
  },
  scores: {
    list: {
      method: "GET" as const,
      path: "/api/scores" as const,
      responses: {
        200: z.array(z.custom<typeof scores.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/scores" as const,
      input: insertScoreSchema,
      responses: {
        201: z.custom<typeof scores.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  quickChecks: {
    list: {
      method: "GET" as const,
      path: "/api/quick-checks" as const,
      responses: {
        200: z.array(
          z.object({
            id: z.number(),
            title: z.string(),
            area: z.string(),
            mode: quickCheckModeEnum,
            createdAt: z.union([z.string(), z.date()]).nullable().optional(),
            lastAttemptAt: z.union([z.string(), z.date()]).nullable().optional(),
          }),
        ),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/quick-checks" as const,
      input: insertQuickCheckSchema,
      responses: {
        201: z.object({
          id: z.number(),
          title: z.string(),
          area: z.string(),
          mode: z.string(),
          configJson: z.unknown(),
          createdAt: z.union([z.string(), z.date()]).nullable().optional(),
        }),
        400: errorSchemas.validation,
      },
    },
    detail: {
      method: "GET" as const,
      path: "/api/quick-checks/:id" as const,
      responses: {
        200: z.object({
          id: z.number(),
          title: z.string(),
          area: z.string(),
          mode: quickCheckModeEnum,
          configJson: z.unknown(),
          createdAt: z.union([z.string(), z.date()]).nullable().optional(),
        }),
        404: errorSchemas.internal,
      },
    },
    attempts: {
      method: "POST" as const,
      path: "/api/quick-checks/:id/attempts" as const,
      responses: {
        201: z.object({
          id: z.number(),
          quickCheckId: z.number(),
          pupilId: z.string().nullable(),
          responseJson: z.record(z.string(), z.unknown()),
          judgement: z.string().nullable(),
          score: z.number().nullable(),
          createdAt: z.union([z.string(), z.date()]).nullable().optional(),
        }),
        400: errorSchemas.validation,
        404: errorSchemas.internal,
      },
    },
    results: {
      method: "GET" as const,
      path: "/api/quick-checks/:id/results" as const,
      responses: {
        200: quickCheckResultsResponseSchema,
        404: errorSchemas.internal,
      },
    },
  },
  pupils: {
    list: {
      method: "GET" as const,
      path: "/api/pupils" as const,
      responses: {
        200: z.array(pupilRowSchema),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/pupils" as const,
      input: createPupilInputSchema,
      responses: {
        201: pupilRowSchema,
        400: errorSchemas.validation,
      },
    },
    patch: {
      method: "PATCH" as const,
      path: "/api/pupils/:id" as const,
      input: patchPupilRouteSchema,
      responses: {
        200: pupilRowSchema,
        400: errorSchemas.validation,
        404: errorSchemas.internal,
      },
    },
    bulkPaste: {
      method: "POST" as const,
      path: "/api/pupils/bulk-paste" as const,
      input: bulkPupilsPasteInputSchema,
      responses: {
        201: z.object({
          added: z.array(pupilRowSchema),
          skipped: z.number(),
        }),
        400: errorSchemas.validation,
      },
    },
    reorder: {
      method: "POST" as const,
      path: "/api/pupils/reorder" as const,
      input: reorderPupilsInputSchema,
      responses: {
        204: z.void(),
        400: errorSchemas.validation,
      },
    },
    snapshot: {
      method: "GET" as const,
      path: "/api/pupils/:id/snapshot" as const,
      responses: {
        200: pupilSnapshotResponseSchema,
        404: errorSchemas.internal,
      },
    },
  },
  observations: {
    list: {
      method: "GET" as const,
      path: "/api/observations" as const,
      responses: {
        200: z.array(observationRowSchema),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/observations" as const,
      input: insertObservationInputSchema,
      responses: {
        201: observationRowSchema,
        400: errorSchemas.validation,
      },
    },
    patch: {
      method: "PATCH" as const,
      path: "/api/observations/:id" as const,
      input: patchObservationInputSchema,
      responses: {
        200: observationRowSchema,
        400: errorSchemas.validation,
        404: errorSchemas.internal,
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/observations/:id" as const,
      responses: {
        204: z.void(),
        404: errorSchemas.internal,
      },
    },
  },
  groupPlans: {
    list: {
      method: "GET" as const,
      path: "/api/group-plans" as const,
      responses: {
        200: z.array(groupPlanListItemSchema),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/group-plans" as const,
      input: createGroupPlanInputSchema,
      responses: {
        201: groupPlanDetailSchema,
        400: errorSchemas.validation,
      },
    },
    detail: {
      method: "GET" as const,
      path: "/api/group-plans/:id" as const,
      responses: {
        200: groupPlanDetailSchema,
        404: errorSchemas.internal,
      },
    },
    patch: {
      method: "PATCH" as const,
      path: "/api/group-plans/:id" as const,
      input: createGroupPlanInputSchema,
      responses: {
        200: groupPlanDetailSchema,
        400: errorSchemas.validation,
        404: errorSchemas.internal,
      },
    },
  },
};

/** POST /api/quick-checks/:id/attempts — validated per mode in the handler */
export const quickCheckAttemptTrafficBodySchema = z.object({
  pupilId: z.string().min(1),
  response: z.object({ colour: trafficLightColourEnum }),
});

export const quickCheckAttemptQuizBodySchema = z.object({
  pupilId: z.string().min(1),
  response: z.object({
    selectedIndices: z.array(z.number().int().min(0)),
  }),
});

export const quickCheckAttemptTeacherBodySchema = z.object({
  pupilId: z.string().min(1),
  judgement: judgementLevelEnum,
});

export type QuickCheckResultsResponse = z.infer<typeof quickCheckResultsResponseSchema>;

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

export type ScoreInput = z.infer<typeof api.scores.create.input>;
export type ScoreResponse = z.infer<typeof api.scores.create.responses[201]>;
export type ScoresListResponse = z.infer<typeof api.scores.list.responses[200]>;
export type QuickCheckCreateInput = z.infer<typeof api.quickChecks.create.input>;
export type QuickCheckListItem = z.infer<typeof api.quickChecks.list.responses[200]>[number];
export type QuickCheckDetail = z.infer<typeof api.quickChecks.detail.responses[200]>;
export type PupilRow = z.infer<typeof pupilRowSchema>;
export type ObservationRow = z.infer<typeof observationRowSchema>;
export type GroupPlanDetail = z.infer<typeof groupPlanDetailSchema>;
export type GroupPlanListItem = z.infer<typeof groupPlanListItemSchema>;
export type GroupPlanGroupDetail = z.infer<typeof groupPlanGroupDetailSchema>;
export type GroupPlanMemberRow = z.infer<typeof groupPlanMemberRowSchema>;
export type CreateGroupPlanBody = z.infer<typeof createGroupPlanInputSchema>;
export type PupilSnapshotWindow = z.infer<typeof pupilSnapshotWindowSchema>;
export type PupilSnapshotResponse = z.infer<typeof pupilSnapshotResponseSchema>;
export type PupilSnapshotQuickCheckAttempt = z.infer<typeof pupilSnapshotQuickCheckAttemptSchema>;
export type PupilSnapshotCheckin = z.infer<typeof pupilSnapshotCheckinSchema>;
export type PupilSnapshotGroupMembership = z.infer<typeof pupilSnapshotGroupMembershipSchema>;
export type PupilsDashboardResponse = z.infer<typeof pupilsDashboardResponseSchema>;
export type PupilsDashboardPupilTile = z.infer<typeof pupilsDashboardPupilTileSchema>;
export type PupilsDashboardQcBand = z.infer<typeof pupilsDashboardQcBandSchema>;
