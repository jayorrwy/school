import {
  addDays,
  addWeeks,
  compareAsc,
  format,
  isValid,
  parse,
  parseISO,
  startOfWeek,
} from "date-fns";
import type { PupilRow } from "@shared/routes";
import type {
  ClassJobsAssignmentEvent,
  ClassJobsConfirmedAssignment,
  ClassJobsJobConfig,
  ClassJobsLegacyHistoryEntry,
  ClassJobsPupilPreference,
  ClassJobsUncoveredSlot,
  ClassJobsWeeklyRota,
} from "@shared/class-jobs";

export type ClassJobsRosterPupil = Pick<PupilRow, "id" | "firstName">;

const DAY_MS = 24 * 60 * 60 * 1000;

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function stableRandomScore(seed: string): number {
  return hashString(seed) / 0xffffffff;
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function weekStartIsoFromDate(input: Date | string): string {
  const date = typeof input === "string" ? parseISO(input) : input;
  const start = startOfWeek(date, { weekStartsOn: 1 });
  return format(start, "yyyy-MM-dd");
}

export function addWeeksIso(weekStartIso: string, weeks: number): string {
  return format(addWeeks(parseISO(weekStartIso), weeks), "yyyy-MM-dd");
}

export function formatWeekLabel(weekStartIso: string): string {
  const start = parseISO(weekStartIso);
  const end = addDays(start, 4);
  return `w/c ${format(start, "d MMM")} - ${format(end, "d MMM")}`;
}

export function isSameOrBefore(aIso: string, bIso: string): boolean {
  return compareAsc(parseISO(aIso), parseISO(bIso)) <= 0;
}

export function inferDateFromLegacyDdMm(dateText: string, reference = new Date()): Date | null {
  const match = /^(\d{1,2})\/(\d{1,2})$/.exec(dateText.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(day) || !Number.isInteger(month)) return null;
  let year = reference.getFullYear();
  let candidate = new Date(year, month - 1, day);
  if (!isValid(candidate)) return null;
  if (candidate.getTime() - reference.getTime() > 7 * DAY_MS) {
    candidate = new Date(year - 1, month - 1, day);
  }
  return candidate;
}

export function legacyDdMmToIso(dateText: string, reference = new Date()): string | null {
  const date = inferDateFromLegacyDdMm(dateText, reference);
  return date ? weekStartIsoFromDate(date) : null;
}

export function legacyDateToIso(dateText: string, reference = new Date()): string | null {
  const date = inferDateFromLegacyDdMm(dateText, reference);
  return date ? format(date, "yyyy-MM-dd") : null;
}

export function dateToDisplay(dateIso: string): string {
  const date = parseISO(dateIso);
  return isValid(date) ? format(date, "dd/MM/yyyy") : dateIso;
}

export function createDefaultEvents(weekStartIso: string): ClassJobsAssignmentEvent[] {
  return [
    {
      type: "generated",
      at: new Date().toISOString(),
      weekStartIso,
      actor: "algorithm",
      note: "Week generated",
    },
  ];
}

export function buildRotaAssignments(jobIds: string[]): Record<string, string[]> {
  return Object.fromEntries(jobIds.map((jobId) => [jobId, [] as string[]]));
}

export function buildAssignmentIndex(
  confirmedAssignments: ClassJobsConfirmedAssignment[],
): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const row of confirmedAssignments) {
    if (!out[row.pupilId]) out[row.pupilId] = {};
    out[row.pupilId][row.jobId] = (out[row.pupilId][row.jobId] ?? 0) + 1;
  }
  return out;
}

export function buildLastAssignedIndex(
  confirmedAssignments: ClassJobsConfirmedAssignment[],
): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  for (const row of confirmedAssignments) {
    if (!out[row.pupilId]) out[row.pupilId] = {};
    const prev = out[row.pupilId][row.jobId];
    if (!prev || compareAsc(parseISO(prev), parseISO(row.weekStartIso)) < 0) {
      out[row.pupilId][row.jobId] = row.weekStartIso;
    }
  }
  return out;
}

export function buildTotalAssignmentIndex(
  confirmedAssignments: ClassJobsConfirmedAssignment[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const row of confirmedAssignments) {
    out[row.pupilId] = (out[row.pupilId] ?? 0) + 1;
  }
  return out;
}

export function buildPreferenceScore(
  preference: ClassJobsPupilPreference | undefined,
  jobId: string,
): number {
  if (!preference) return 0;
  if (preference.preferredJobIds.includes(jobId)) return -1;
  if (preference.avoidJobIds.includes(jobId)) return 1;
  return 0;
}

function candidateSortKey(args: {
  pupilId: string;
  job: ClassJobsJobConfig;
  weekStartIso: string;
  countsByPupilJob: Record<string, Record<string, number>>;
  lastAssignedByPupilJob: Record<string, Record<string, string>>;
  totalsByPupil: Record<string, number>;
  preferenceByPupil: Record<string, ClassJobsPupilPreference>;
}): [number, number, number, number, number, number] {
  const count = args.countsByPupilJob[args.pupilId]?.[args.job.id] ?? 0;
  const neverDoneFlag = count === 0 ? 0 : 1;
  const lastWeek = args.lastAssignedByPupilJob[args.pupilId]?.[args.job.id];
  const weeksSinceLast = lastWeek ? Math.max(0, Math.round((parseISO(args.weekStartIso).getTime() - parseISO(lastWeek).getTime()) / DAY_MS)) : Number.POSITIVE_INFINITY;
  const total = args.totalsByPupil[args.pupilId] ?? 0;
  const prefScore = buildPreferenceScore(args.preferenceByPupil[args.pupilId], args.job.id);
  const tie = stableRandomScore(`${args.weekStartIso}:${args.job.id}:${args.pupilId}`);
  return [neverDoneFlag, count, -weeksSinceLast, total, prefScore, tie];
}

function mergeUnique(base: string[], additions: string[]): string[] {
  const seen = new Set(base);
  const out = [...base];
  for (const id of additions) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

function allocateFixedAssignments(args: {
  job: ClassJobsJobConfig;
  rosterIds: string[];
  occupied: Set<string>;
  presentIds: Set<string>;
  fixedIds: string[];
  uncoveredSlots: ClassJobsUncoveredSlot[];
  reason: string;
}): string[] {
  const chosen: string[] = [];
  for (const pupilId of args.fixedIds) {
    if (!args.presentIds.has(pupilId) || args.occupied.has(pupilId) || chosen.length >= args.job.slots) {
      args.uncoveredSlots.push({
        jobId: args.job.id,
        slotIndex: chosen.length,
        reason: args.reason,
      });
      continue;
    }
    chosen.push(pupilId);
    args.occupied.add(pupilId);
  }
  return chosen;
}

export function generateWeeklyRota(args: {
  weekStartIso: string;
  roster: ClassJobsRosterPupil[];
  jobs: ClassJobsJobConfig[];
  confirmedAssignments: ClassJobsConfirmedAssignment[];
  preferenceByPupil: Record<string, ClassJobsPupilPreference>;
  existingRota?: ClassJobsWeeklyRota | null;
  absentIds?: string[];
  status?: "draft" | "confirmed";
}): ClassJobsWeeklyRota {
  const rosterIds = new Set(args.roster.map((p) => p.id));
  const presentIds = new Set(args.roster.map((p) => p.id).filter((id) => !(args.absentIds ?? []).includes(id)));
  const countsByPupilJob = buildAssignmentIndex(args.confirmedAssignments);
  const lastAssignedByPupilJob = buildLastAssignedIndex(args.confirmedAssignments);
  const totalsByPupil = buildTotalAssignmentIndex(args.confirmedAssignments);
  const manualOverrides = args.existingRota?.manualOverrides ?? {};
  const assignments = buildRotaAssignments(args.jobs.map((job) => job.id));
  const uncoveredSlots: ClassJobsUncoveredSlot[] = [];
  const occupied = new Set<string>();

  for (const job of args.jobs) {
    const manual = (manualOverrides[job.id] ?? []).filter((id) => rosterIds.has(id));
    const teacherLocks = job.teacherLocks.filter((id) => rosterIds.has(id));
    const hardRestrictions = new Set(job.hardRestrictions.filter((id) => rosterIds.has(id)));
    const fixed = mergeUnique(manual, teacherLocks).filter((id) => !hardRestrictions.has(id));
    assignments[job.id] = allocateFixedAssignments({
      job,
      rosterIds: Array.from(rosterIds),
      occupied,
      presentIds,
      fixedIds: fixed,
      uncoveredSlots,
      reason: "fixed assignment unavailable",
    });
  }

  for (const job of args.jobs) {
    const hardRestrictions = new Set(job.hardRestrictions.filter((id) => rosterIds.has(id)));
    while ((assignments[job.id]?.length ?? 0) < job.slots) {
      const eligible = args.roster
        .map((p) => p.id)
        .filter((id) => presentIds.has(id) && !occupied.has(id) && !hardRestrictions.has(id));
      if (eligible.length === 0) {
        uncoveredSlots.push({
          jobId: job.id,
          slotIndex: assignments[job.id].length,
          reason: "No eligible pupil available",
        });
        break;
      }

      const sorted = [...eligible].sort((a, b) => {
        const ka = candidateSortKey({
          pupilId: a,
          job,
          weekStartIso: args.weekStartIso,
          countsByPupilJob,
          lastAssignedByPupilJob,
          totalsByPupil,
          preferenceByPupil: args.preferenceByPupil,
        });
        const kb = candidateSortKey({
          pupilId: b,
          job,
          weekStartIso: args.weekStartIso,
          countsByPupilJob,
          lastAssignedByPupilJob,
          totalsByPupil,
          preferenceByPupil: args.preferenceByPupil,
        });
        for (let i = 0; i < ka.length; i++) {
          if (ka[i] !== kb[i]) return ka[i] - kb[i];
        }
        return 0;
      });

      const choice = sorted[0];
      if (!choice) {
        uncoveredSlots.push({
          jobId: job.id,
          slotIndex: assignments[job.id].length,
          reason: "No eligible pupil available",
        });
        break;
      }
      assignments[job.id].push(choice);
      occupied.add(choice);
    }
  }

  return {
    weekStartIso: args.weekStartIso,
    status: args.status ?? args.existingRota?.status ?? "draft",
    assignments,
    manualOverrides,
    absentIds: args.absentIds ?? args.existingRota?.absentIds ?? [],
    uncoveredSlots,
    generatedAt: new Date().toISOString(),
    confirmedAt: args.existingRota?.confirmedAt ?? null,
    events: [
      ...(args.existingRota?.events ?? []),
      {
        type: "generated",
        at: new Date().toISOString(),
        weekStartIso: args.weekStartIso,
        actor: "algorithm",
        note: "Week generated",
      },
    ],
  };
}

export function generateFutureRotas(args: {
  startWeekIso: string;
  weeksToGenerate: number;
  roster: ClassJobsRosterPupil[];
  jobs: ClassJobsJobConfig[];
  confirmedAssignments: ClassJobsConfirmedAssignment[];
  preferenceByPupil: Record<string, ClassJobsPupilPreference>;
  existingRotas: Record<string, ClassJobsWeeklyRota>;
  absentByWeekIso: Record<string, string[]>;
}): Record<string, ClassJobsWeeklyRota> {
  const out: Record<string, ClassJobsWeeklyRota> = {};
  let simulatedAssignments = [...args.confirmedAssignments];
  for (let i = 0; i < args.weeksToGenerate; i++) {
    const weekStartIso = addWeeksIso(args.startWeekIso, i);
    const existing = args.existingRotas[weekStartIso];
    if (existing?.status === "confirmed") {
      out[weekStartIso] = existing;
      simulatedAssignments.push(
        ...Object.entries(existing.assignments).flatMap(([jobId, pupilIds]) =>
          pupilIds.map((pupilId) => ({
            weekStartIso,
            pupilId,
            jobId,
            at: existing.confirmedAt ?? existing.generatedAt,
            source: "confirmed" as const,
          })),
        ),
      );
      continue;
    }
    const rota = generateWeeklyRota({
      weekStartIso,
      roster: args.roster,
      jobs: args.jobs,
      confirmedAssignments: simulatedAssignments,
      preferenceByPupil: args.preferenceByPupil,
      existingRota: existing ?? null,
      absentIds: args.absentByWeekIso[weekStartIso] ?? existing?.absentIds ?? [],
      status: existing?.status ?? "draft",
    });
    out[weekStartIso] = rota;
    simulatedAssignments.push(
      ...Object.entries(rota.assignments).flatMap(([jobId, pupilIds]) =>
        pupilIds.map((pupilId) => ({
          weekStartIso,
          pupilId,
          jobId,
          at: rota.generatedAt,
          source: "generated" as const,
        })),
      ),
    );
  }
  return out;
}

export function confirmRota(
  rota: ClassJobsWeeklyRota,
  at = new Date().toISOString(),
): ClassJobsWeeklyRota {
  return {
    ...rota,
    status: "confirmed",
    confirmedAt: at,
    events: [
      ...rota.events,
      {
        type: "confirmed",
        at,
        weekStartIso: rota.weekStartIso,
        actor: "teacher",
        note: "Rota confirmed",
      },
    ],
  };
}

export function reopenRota(rota: ClassJobsWeeklyRota): ClassJobsWeeklyRota {
  return {
    ...rota,
    status: "draft",
    confirmedAt: null,
    events: [
      ...rota.events,
      {
        type: "swapped",
        at: new Date().toISOString(),
        weekStartIso: rota.weekStartIso,
        actor: "teacher",
        note: "Rota reopened for editing",
      },
    ],
  };
}

export function movePupilBetweenJobs(args: {
  rota: ClassJobsWeeklyRota;
  fromJobId: string;
  toJobId: string;
  pupilId: string;
}): ClassJobsWeeklyRota {
  const nextAssignments = { ...args.rota.assignments };
  nextAssignments[args.fromJobId] = (nextAssignments[args.fromJobId] ?? []).filter((id) => id !== args.pupilId);
  nextAssignments[args.toJobId] = [...(nextAssignments[args.toJobId] ?? []), args.pupilId];
  return {
    ...args.rota,
    assignments: nextAssignments,
    manualOverrides: {
      ...args.rota.manualOverrides,
      [args.fromJobId]: nextAssignments[args.fromJobId] ?? [],
      [args.toJobId]: nextAssignments[args.toJobId] ?? [],
    },
    events: [
      ...args.rota.events,
      {
        type: "swapped",
        at: new Date().toISOString(),
        weekStartIso: args.rota.weekStartIso,
        pupilId: args.pupilId,
        fromJobId: args.fromJobId,
        toJobId: args.toJobId,
        actor: "teacher",
        note: "Manual swap",
      },
    ],
  };
}

export function replaceAbsentPupil(args: {
  rota: ClassJobsWeeklyRota;
  absentPupilId: string;
  roster: ClassJobsRosterPupil[];
  jobs: ClassJobsJobConfig[];
  confirmedAssignments: ClassJobsConfirmedAssignment[];
  preferenceByPupil: Record<string, ClassJobsPupilPreference>;
}): {
  rota: ClassJobsWeeklyRota;
  confirmedAssignments: ClassJobsConfirmedAssignment[];
  replacement: { pupilId: string; jobId: string } | null;
} {
  const rota = {
    ...args.rota,
    absentIds: mergeUnique(args.rota.absentIds, [args.absentPupilId]),
  };
  const nextAssignments = { ...rota.assignments };
  const currentJobId = Object.entries(nextAssignments).find(([, ids]) => ids.includes(args.absentPupilId))?.[0];
  if (!currentJobId) {
    return {
      rota: {
        ...rota,
        events: [
          ...rota.events,
          {
            type: "auto-reassigned-for-absence",
            at: new Date().toISOString(),
            weekStartIso: rota.weekStartIso,
            pupilId: args.absentPupilId,
            actor: "teacher",
            note: "Marked absent but not scheduled for this week",
          },
        ],
      },
      confirmedAssignments: args.confirmedAssignments,
      replacement: null,
    };
  }

  nextAssignments[currentJobId] = nextAssignments[currentJobId].filter((id) => id !== args.absentPupilId);
  const occupied = new Set(Object.values(nextAssignments).flat());
  const job = args.jobs.find((entry) => entry.id === currentJobId);
  const hardRestrictions = new Set(job?.hardRestrictions ?? []);
  const eligible = args.roster
    .map((p) => p.id)
    .filter((id) => !occupied.has(id) && !rota.absentIds.includes(id) && id !== args.absentPupilId && !hardRestrictions.has(id));

  const countsByPupilJob = buildAssignmentIndex(args.confirmedAssignments);
  const lastAssignedByPupilJob = buildLastAssignedIndex(args.confirmedAssignments);
  const totalsByPupil = buildTotalAssignmentIndex(args.confirmedAssignments);
  const sorted = [...eligible].sort((a, b) => {
    const ka = candidateSortKey({
      pupilId: a,
      job: job ?? { id: currentJobId, label: currentJobId, slots: 1, icon: "", color: "", teacherLocks: [], hardRestrictions: [] },
      weekStartIso: rota.weekStartIso,
      countsByPupilJob,
      lastAssignedByPupilJob,
      totalsByPupil,
      preferenceByPupil: args.preferenceByPupil,
    });
    const kb = candidateSortKey({
      pupilId: b,
      job: job ?? { id: currentJobId, label: currentJobId, slots: 1, icon: "", color: "", teacherLocks: [], hardRestrictions: [] },
      weekStartIso: rota.weekStartIso,
      countsByPupilJob,
      lastAssignedByPupilJob,
      totalsByPupil,
      preferenceByPupil: args.preferenceByPupil,
    });
    for (let i = 0; i < ka.length; i++) {
      if (ka[i] !== kb[i]) return ka[i] - kb[i];
    }
    return 0;
  });

  const replacementId = sorted[0] ?? null;
  if (replacementId) {
    nextAssignments[currentJobId].push(replacementId);
  } else {
    rota.uncoveredSlots = mergeUncoveredSlots(rota.uncoveredSlots, {
      jobId: currentJobId,
      slotIndex: nextAssignments[currentJobId].length,
      reason: "No eligible pupil available after absence",
    });
  }

  const nextConfirmedAssignments = args.confirmedAssignments.filter(
    (row) => !(row.weekStartIso === rota.weekStartIso && row.jobId === currentJobId && row.pupilId === args.absentPupilId),
  );
  if (replacementId) {
    nextConfirmedAssignments.push({
      weekStartIso: rota.weekStartIso,
      pupilId: replacementId,
      jobId: currentJobId,
      at: new Date().toISOString(),
      source: "auto-reassigned-for-absence",
    });
  }

  return {
    rota: {
      ...rota,
      assignments: nextAssignments,
      events: [
        ...rota.events,
        {
          type: "auto-reassigned-for-absence",
          at: new Date().toISOString(),
          weekStartIso: rota.weekStartIso,
          pupilId: args.absentPupilId,
          jobId: currentJobId,
          toJobId: replacementId ?? undefined,
          actor: "teacher",
          note: replacementId ? `Replaced with ${replacementId}` : "No replacement available",
        },
      ],
    },
    confirmedAssignments: nextConfirmedAssignments,
    replacement: replacementId ? { pupilId: replacementId, jobId: currentJobId } : null,
  };
}

function mergeUncoveredSlots(
  slots: ClassJobsUncoveredSlot[],
  item: ClassJobsUncoveredSlot,
): ClassJobsUncoveredSlot[] {
  return [...slots, item];
}

export function buildJobCounts(
  confirmedAssignments: ClassJobsConfirmedAssignment[],
): Record<string, Record<string, number>> {
  return buildAssignmentIndex(confirmedAssignments);
}

export function buildPupilCounts(
  roster: ClassJobsRosterPupil[],
  confirmedAssignments: ClassJobsConfirmedAssignment[],
): Record<string, number> {
  const totals = buildTotalAssignmentIndex(confirmedAssignments);
  return Object.fromEntries(roster.map((p) => [p.id, totals[p.id] ?? 0]));
}

export function buildLatestWeekByPupilJob(
  confirmedAssignments: ClassJobsConfirmedAssignment[],
): Record<string, Record<string, string>> {
  return buildLastAssignedIndex(confirmedAssignments);
}

export function buildCoverageGapByPupil(
  roster: ClassJobsRosterPupil[],
  jobs: ClassJobsJobConfig[],
  confirmedAssignments: ClassJobsConfirmedAssignment[],
): Record<string, number> {
  const totalSlotsPerWeek = jobs.reduce((sum, job) => sum + job.slots, 0);
  const weeks = Math.max(1, new Set(confirmedAssignments.map((row) => row.weekStartIso)).size);
  const expectedPerPupil = (totalSlotsPerWeek * weeks) / Math.max(roster.length, 1);
  const totals = buildTotalAssignmentIndex(confirmedAssignments);
  return Object.fromEntries(
    roster.map((p) => [p.id, Number((expectedPerPupil - (totals[p.id] ?? 0)).toFixed(2))]),
  );
}

export function summarizeJobFairness(args: {
  roster: ClassJobsRosterPupil[];
  jobs: ClassJobsJobConfig[];
  confirmedAssignments: ClassJobsConfirmedAssignment[];
}): Array<{
  jobId: string;
  jobLabel: string;
  min: number;
  max: number;
  mean: number;
  neverDone: string[];
}> {
  const counts = buildAssignmentIndex(args.confirmedAssignments);
  return args.jobs.map((job) => {
    const values = args.roster.map((p) => counts[p.id]?.[job.id] ?? 0);
    const min = values.length ? Math.min(...values) : 0;
    const max = values.length ? Math.max(...values) : 0;
    const mean = values.length ? Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2)) : 0;
    const neverDone = args.roster.filter((p) => (counts[p.id]?.[job.id] ?? 0) === 0).map((p) => p.firstName);
    return { jobId: job.id, jobLabel: job.label, min, max, mean, neverDone };
  });
}

export function summarizePupilFairness(args: {
  roster: ClassJobsRosterPupil[];
  jobs: ClassJobsJobConfig[];
  confirmedAssignments: ClassJobsConfirmedAssignment[];
}): Array<{ pupilId: string; firstName: string; total: number; coverageGap: number }> {
  const coverageGap = buildCoverageGapByPupil(args.roster, args.jobs, args.confirmedAssignments);
  const totals = buildTotalAssignmentIndex(args.confirmedAssignments);
  return args.roster.map((p) => ({
    pupilId: p.id,
    firstName: p.firstName,
    total: totals[p.id] ?? 0,
    coverageGap: coverageGap[p.id] ?? 0,
  }));
}

export function escapeCsvCell(value: unknown): string {
  const text = value == null ? "" : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function toCsv(rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0] ?? {});
  return [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => escapeCsvCell(row[header])).join(",")),
  ].join("\n");
}

export function exportWeeklyAssignmentsCsv(args: {
  weekStartIso: string;
  rota: ClassJobsWeeklyRota;
  roster: ClassJobsRosterPupil[];
  jobs: ClassJobsJobConfig[];
}): string {
  const rosterById = new Map(args.roster.map((p) => [p.id, p.firstName]));
  const jobById = new Map(args.jobs.map((job) => [job.id, job]));
  const rows = Object.entries(args.rota.assignments).flatMap(([jobId, pupilIds]) =>
    pupilIds.map((pupilId, index) => {
      const job = jobById.get(jobId);
      return {
        weekStartIso: args.weekStartIso,
        jobId,
        jobLabel: job?.label ?? jobId,
        slot: index + 1,
        pupilId,
        pupilName: rosterById.get(pupilId) ?? pupilId,
        status: args.rota.status,
      };
    }),
  );
  return toCsv(rows);
}

export function exportHistoryCsv(args: {
  roster: ClassJobsRosterPupil[];
  jobs: ClassJobsJobConfig[];
  confirmedAssignments: ClassJobsConfirmedAssignment[];
}): string {
  const rosterById = new Map(args.roster.map((p) => [p.id, p.firstName]));
  const jobById = new Map(args.jobs.map((job) => [job.id, job]));
  const rows = args.confirmedAssignments
    .slice()
    .sort((a, b) => compareAsc(parseISO(a.weekStartIso), parseISO(b.weekStartIso)))
    .map((row) => ({
      weekStartIso: row.weekStartIso,
      jobId: row.jobId,
      jobLabel: jobById.get(row.jobId)?.label ?? row.jobId,
      pupilId: row.pupilId,
      pupilName: rosterById.get(row.pupilId) ?? row.pupilId,
      at: row.at,
      source: row.source,
    }));
  return toCsv(rows);
}

export function buildWeekPrintHtml(args: {
  schoolName: string;
  classYear: string;
  weekStartIso: string;
  roster: ClassJobsRosterPupil[];
  jobs: ClassJobsJobConfig[];
  rota: ClassJobsWeeklyRota | null;
}): string {
  const rosterById = new Map(args.roster.map((p) => [p.id, p.firstName]));
  const weekLabel = formatWeekLabel(args.weekStartIso);
  const jobCards = args.jobs
    .map((job) => {
      const pupils = args.rota?.assignments[job.id] ?? [];
      const names = pupils.map((p) => rosterById.get(p) ?? p);
      return `<section style="border:2px solid #dbeafe;border-radius:18px;padding:18px;background:#fff;">
        <h3 style="margin:0 0 10px;font-size:18px;">${job.icon} ${job.label}</h3>
        <p style="margin:0;color:#475569;font-size:14px;">${names.length ? names.join(", ") : "No one assigned"}</p>
      </section>`;
    })
    .join("");
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${args.classYear} Class Jobs - ${weekLabel}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 32px; color: #111827; }
    .header { display:flex; justify-content:space-between; gap:24px; border-bottom:3px solid #0f172a; margin-bottom:24px; padding-bottom:16px; }
    .title { font-size: 34px; font-weight: 800; margin: 6px 0 0; }
    .week { color:#475569; font-weight:600; }
    .grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; }
    .footer { margin-top:24px; color:#64748b; font-size:12px; text-transform:uppercase; letter-spacing:0.08em; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.12em;color:#64748b;">${args.schoolName}</div>
      <div class="title">${args.classYear} Class Jobs</div>
      <div class="week">${weekLabel}</div>
    </div>
    <div style="text-align:right;color:#64748b;font-size:13px;">Printed ${format(new Date(), "d MMM yyyy")}</div>
  </div>
  <div class="grid">${jobCards}</div>
  <div class="footer">${args.schoolName} - ${args.classYear} - Generated by Class Jobs V2</div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
}

export function buildLegacyCounts(
  history: ClassJobsLegacyHistoryEntry[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const entry of history) {
    out[entry.pupil] = (out[entry.pupil] ?? 0) + 1;
  }
  return out;
}
