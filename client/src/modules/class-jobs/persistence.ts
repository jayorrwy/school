import type { PupilRow } from "@shared/routes";
import {
  CLASS_JOBS_STORE_KEY,
  CLASS_JOBS_VERSION,
  classJobsLegacyDefaultsSchema,
  classJobsStateSchema,
  type ClassJobsConfirmedAssignment,
  type ClassJobsJobConfig,
  type ClassJobsLegacyDefaults,
  type ClassJobsLegacyHistoryEntry,
  type ClassJobsLegacyReviewItem,
  type ClassJobsStateV2,
  type ClassJobsWeeklyRota,
} from "@shared/class-jobs";
import { DEFAULT_CLASS_JOBS, LEGACY_SEED_HISTORY } from "./defaults";
import {
  addWeeksIso,
  buildRotaAssignments,
  generateWeeklyRota,
  legacyDdMmToIso,
  normalizeName,
  weekStartIsoFromDate,
} from "./planner";

export { CLASS_JOBS_STORE_KEY, CLASS_JOBS_VERSION };

type LegacySnapshot = Partial<ClassJobsLegacyDefaults> & Record<string, unknown>;

export function createEmptyClassJobsState(args: {
  selectedWeekIso?: string;
  jobs?: ClassJobsJobConfig[];
  preferenceMode?: "teacher" | "pupil";
  generatedWeeksToPreview?: number;
} = {}): ClassJobsStateV2 {
  return {
    version: CLASS_JOBS_VERSION,
    selectedWeekIso: args.selectedWeekIso ?? weekStartIsoFromDate(new Date()),
    generatedWeeksToPreview: args.generatedWeeksToPreview ?? 4,
    preferenceMode: args.preferenceMode ?? "teacher",
    jobs: args.jobs ?? DEFAULT_CLASS_JOBS,
    pupilPreferences: {},
    rotas: {},
    confirmedAssignments: [],
    auditLog: [],
    reviewQueue: [],
  };
}

function inferRosterMatches(roster: PupilRow[]): Map<string, PupilRow[]> {
  const out = new Map<string, PupilRow[]>();
  for (const pupil of roster) {
    const key = normalizeName(pupil.firstName);
    const existing = out.get(key) ?? [];
    existing.push(pupil);
    out.set(key, existing);
  }
  return out;
}

function resolveLegacyName(
  name: string,
  rosterIndex: Map<string, PupilRow[]>,
): { pupilId: string | null; review?: ClassJobsLegacyReviewItem } {
  const matches = rosterIndex.get(normalizeName(name)) ?? [];
  if (matches.length === 1) {
    return { pupilId: matches[0]!.id };
  }
  if (matches.length > 1) {
    return {
      pupilId: null,
      review: {
        name,
        reason: "Duplicate roster match",
        count: matches.length,
      },
    };
  }
  return {
    pupilId: null,
    review: {
      name,
      reason: "Not found in roster",
      count: 1,
    },
  };
}

function convertLegacyHistory(
  rows: ClassJobsLegacyHistoryEntry[],
  roster: PupilRow[],
  reference = new Date(),
): {
  confirmedAssignments: ClassJobsConfirmedAssignment[];
  reviewQueue: ClassJobsLegacyReviewItem[];
} {
  const rosterIndex = inferRosterMatches(roster);
  const confirmedAssignments: ClassJobsConfirmedAssignment[] = [];
  const reviewQueue: ClassJobsLegacyReviewItem[] = [];
  for (const row of rows) {
    const resolved = resolveLegacyName(row.pupil, rosterIndex);
    if (!resolved.pupilId) {
      if (resolved.review) reviewQueue.push({ ...resolved.review, sourceKey: row.date, count: 1 });
      continue;
    }
    const weekStartIso = legacyDdMmToIso(row.date, reference);
    if (!weekStartIso) {
      reviewQueue.push({
        name: row.pupil,
        reason: "Invalid legacy date",
        sourceKey: row.date,
        count: 1,
      });
      continue;
    }
    confirmedAssignments.push({
      weekStartIso,
      pupilId: resolved.pupilId,
      jobId: row.job,
      at: new Date().toISOString(),
      source: "confirmed",
    });
  }
  return { confirmedAssignments, reviewQueue };
}

function convertLegacyRosterNames(
  names: string[],
  roster: PupilRow[],
): { ids: string[]; reviewQueue: ClassJobsLegacyReviewItem[] } {
  const rosterIndex = inferRosterMatches(roster);
  const ids: string[] = [];
  const reviewQueue: ClassJobsLegacyReviewItem[] = [];
  for (const name of names) {
    const resolved = resolveLegacyName(name, rosterIndex);
    if (resolved.pupilId) {
      ids.push(resolved.pupilId);
    } else if (resolved.review) {
      reviewQueue.push({ ...resolved.review, count: 1 });
    }
  }
  return { ids, reviewQueue };
}

function buildCurrentWeekRota(
  args: {
    selectedWeekIso: string;
    jobs: ClassJobsJobConfig[];
    roster: PupilRow[];
    confirmedAssignments: ClassJobsConfirmedAssignment[];
    preferenceByPupil: Record<string, never>;
    absentIds: string[];
  },
  legacyRota: ClassJobsLegacyDefaults["rota"],
): ClassJobsWeeklyRota | null {
  if (!legacyRota) return null;
  const rosterIndex = inferRosterMatches(args.roster);
  const assignmentByJob: Record<string, string[]> = buildRotaAssignments(args.jobs.map((job) => job.id));
  const reviewQueue: ClassJobsLegacyReviewItem[] = [];
  for (const [jobId, pupilNames] of Object.entries(legacyRota.assignment)) {
    for (const pupilName of pupilNames) {
      const resolved = resolveLegacyName(pupilName, rosterIndex);
      if (resolved.pupilId) assignmentByJob[jobId] = [...(assignmentByJob[jobId] ?? []), resolved.pupilId];
      else if (resolved.review) reviewQueue.push({ ...resolved.review, sourceKey: jobId, count: 1 });
    }
  }
  return {
    weekStartIso: args.selectedWeekIso,
    status: legacyRota.confirmed ? "confirmed" : "draft",
    assignments: assignmentByJob,
    manualOverrides: {},
    absentIds: args.absentIds,
    uncoveredSlots: [],
    generatedAt: new Date().toISOString(),
    confirmedAt: legacyRota.confirmed ? new Date().toISOString() : null,
    events: [],
  };
}

export function loadClassJobsState(args: {
  storedState: unknown;
  legacy: LegacySnapshot;
  roster: PupilRow[];
  today?: Date;
}): { state: ClassJobsStateV2; migrated: boolean } {
  const parsedState = classJobsStateSchema.safeParse(args.storedState);
  if (parsedState.success) {
    return { state: parsedState.data, migrated: false };
  }

  const legacyParsed = classJobsLegacyDefaultsSchema.safeParse(args.legacy);
  const legacy = legacyParsed.success ? legacyParsed.data : { history: [], jobs: [], absent: [], pupils: [], rota: null, rotaDay: undefined };
  const reviewQueue: ClassJobsLegacyReviewItem[] = [];
  const weekStartIso = weekStartIsoFromDate(args.today ?? new Date());

  const jobs = legacy.jobs.length
    ? legacy.jobs.map((job) => ({
        id: job.id,
        label: job.label,
        slots: job.slots,
        icon: job.icon,
        color: job.color,
        teacherLocks: job.locks,
        hardRestrictions: [],
      }))
    : DEFAULT_CLASS_JOBS;

  const historySource = legacy.history.length > 0 ? legacy.history : LEGACY_SEED_HISTORY;
  const convertedHistory = convertLegacyHistory(historySource, args.roster, args.today ?? new Date());
  reviewQueue.push(...convertedHistory.reviewQueue);

  const absentResolved = convertLegacyRosterNames(legacy.absent ?? [], args.roster);
  reviewQueue.push(...absentResolved.reviewQueue);

  const legacyPupilsResolved = convertLegacyRosterNames(legacy.pupils ?? [], args.roster);
  reviewQueue.push(...legacyPupilsResolved.reviewQueue);

  const currentRota = buildCurrentWeekRota(
    {
      selectedWeekIso: weekStartIso,
      jobs,
      roster: args.roster,
      confirmedAssignments: convertedHistory.confirmedAssignments,
      preferenceByPupil: {},
      absentIds: absentResolved.ids,
    },
    legacy.rota,
  );

  const state: ClassJobsStateV2 = {
    version: CLASS_JOBS_VERSION,
    selectedWeekIso: currentRota?.weekStartIso ?? weekStartIso,
    generatedWeeksToPreview: 4,
    preferenceMode: "teacher",
    jobs,
    pupilPreferences: {},
    rotas: currentRota ? { [currentRota.weekStartIso]: currentRota } : {},
    confirmedAssignments: convertedHistory.confirmedAssignments,
    auditLog: currentRota
      ? [
          {
            type: "generated",
            at: new Date().toISOString(),
            weekStartIso: currentRota.weekStartIso,
            actor: "algorithm",
            note: "Migrated from legacy state",
          },
        ]
      : [],
    reviewQueue,
  };

  return { state, migrated: true };
}

export function loadStateFromStorage(args: {
  current: unknown;
  legacy: LegacySnapshot;
  roster: PupilRow[];
  today?: Date;
}): { state: ClassJobsStateV2; migrated: boolean } {
  const existing = classJobsStateSchema.safeParse(args.current);
  if (existing.success) return { state: existing.data, migrated: false };
  return loadClassJobsState({
    storedState: args.current,
    legacy: args.legacy,
    roster: args.roster,
    today: args.today,
  });
}

export function saveClassJobsState(state: ClassJobsStateV2): string {
  return JSON.stringify(state);
}

export function buildPreviewRotas(args: {
  state: ClassJobsStateV2;
  roster: PupilRow[];
  absentByWeekIso: Record<string, string[]>;
  startWeekIso?: string;
  weeksToGenerate?: number;
}): ClassJobsStateV2 {
  const startWeekIso = args.startWeekIso ?? args.state.selectedWeekIso;
  const weeksToGenerate = Math.min(Math.max(args.weeksToGenerate ?? args.state.generatedWeeksToPreview, 1), 6);
  const nextRotas: Record<string, ClassJobsWeeklyRota> = { ...args.state.rotas };
  let confirmedAssignments = [...args.state.confirmedAssignments];
  for (let i = 0; i < weeksToGenerate; i++) {
    const weekStartIso = addWeeksIso(startWeekIso, i);
    const existing = nextRotas[weekStartIso];
    if (existing?.status === "confirmed") {
      continue;
    }
    const rota = generateWeeklyRota({
      weekStartIso,
      roster: args.roster.map((p) => ({ id: p.id, firstName: p.firstName })),
      jobs: args.state.jobs,
      confirmedAssignments,
      preferenceByPupil: args.state.pupilPreferences,
      existingRota: existing ?? null,
      absentIds: args.absentByWeekIso[weekStartIso] ?? existing?.absentIds ?? [],
      status: existing?.status ?? "draft",
    });
    nextRotas[weekStartIso] = rota;
    confirmedAssignments = [
      ...confirmedAssignments,
      ...Object.entries(rota.assignments).flatMap(([jobId, pupilIds]) =>
        pupilIds.map((pupilId) => ({
          weekStartIso,
          pupilId,
          jobId,
          at: rota.generatedAt,
          source: "generated" as const,
        })),
      ),
    ];
  }

  return {
    ...args.state,
    rotas: nextRotas,
    confirmedAssignments,
  };
}
