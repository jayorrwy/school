import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_CLASS_JOBS } from "../client/src/modules/class-jobs/defaults";
import {
  exportHistoryCsv,
  exportWeeklyAssignmentsCsv,
  generateFutureRotas,
  generateWeeklyRota,
  replaceAbsentPupil,
  weekStartIsoFromDate,
} from "../client/src/modules/class-jobs/planner";
import { loadStateFromStorage } from "../client/src/modules/class-jobs/persistence";
import type { PupilRow } from "@shared/routes";

const roster: PupilRow[] = [
  { id: "p1", firstName: "Ava", active: true, sortOrder: 10 },
  { id: "p2", firstName: "Ben", active: true, sortOrder: 20 },
  { id: "p3", firstName: "Cara", active: true, sortOrder: 30 },
];

const jobs = DEFAULT_CLASS_JOBS.slice(0, 2).map((job) => ({ ...job, slots: 1, teacherLocks: [], hardRestrictions: [] }));

test("migration preserves confirmed history and flags ambiguous legacy names", () => {
  const migrated = loadStateFromStorage({
    current: null,
    legacy: {
      history: [
        { pupil: "Ava", job: "ipad", date: "19/01" },
        { pupil: "Ben", job: "door", date: "19/01" },
        { pupil: "Not On Roster", job: "tidy", date: "19/01" },
      ],
      rota: null,
      jobs,
      absent: [],
      pupils: ["Ava", "Duplicate"],
      rotaDay: 1,
    },
    roster,
    today: new Date("2026-03-26T12:00:00.000Z"),
  });

  assert.equal(migrated.state.confirmedAssignments.length, 2);
  assert.ok(migrated.state.reviewQueue.some((item) => item.name === "Not On Roster"));
});

test("duplicate roster names are surfaced for review", () => {
  const duplicateRoster: PupilRow[] = [
    { id: "p1", firstName: "Ava", active: true, sortOrder: 10 },
    { id: "p2", firstName: "Ava", active: true, sortOrder: 20 },
  ];
  const migrated = loadStateFromStorage({
    current: null,
    legacy: {
      history: [{ pupil: "Ava", job: "ipad", date: "19/01" }],
      rota: null,
      jobs,
      absent: [],
      pupils: ["Ava"],
      rotaDay: 1,
    },
    roster: duplicateRoster,
    today: new Date("2026-03-26T12:00:00.000Z"),
  });

  assert.equal(migrated.state.confirmedAssignments.length, 0);
  assert.ok(migrated.state.reviewQueue.some((item) => item.reason === "Duplicate roster match"));
});

test("blocked jobs are never auto-assigned", () => {
  const weekStartIso = weekStartIsoFromDate(new Date("2026-03-23T12:00:00.000Z"));
  const rota = generateWeeklyRota({
    weekStartIso,
    roster,
    jobs: [{ ...jobs[0], hardRestrictions: ["p1", "p2"] }, jobs[1]],
    confirmedAssignments: [],
    preferenceByPupil: {},
    absentIds: [],
  });

  assert.ok(!(rota.assignments[jobs[0].id] ?? []).includes("p1"));
  assert.ok(!(rota.assignments[jobs[0].id] ?? []).includes("p2"));
});

test("preferences can sway a fair tie-break", () => {
  const weekStartIso = weekStartIsoFromDate(new Date("2026-03-23T12:00:00.000Z"));
  const rota = generateWeeklyRota({
    weekStartIso,
    roster,
    jobs: [jobs[0]],
    confirmedAssignments: [],
    preferenceByPupil: {
      p2: {
        pupilId: "p2",
        preferredJobIds: [jobs[0].id],
        avoidJobIds: [],
        submittedAt: new Date().toISOString(),
        source: "teacher",
      },
    },
    absentIds: [],
  });

  assert.deepEqual(rota.assignments[jobs[0].id], ["p2"]);
});

test("never-done pupils are chosen before repeats when possible", () => {
  const weekStartIso = weekStartIsoFromDate(new Date("2026-03-23T12:00:00.000Z"));
  const rota = generateWeeklyRota({
    weekStartIso,
    roster,
    jobs: [jobs[0]],
    confirmedAssignments: [
      { weekStartIso: "2026-03-09", pupilId: "p1", jobId: jobs[0].id, at: new Date().toISOString(), source: "confirmed" },
      { weekStartIso: "2026-03-02", pupilId: "p3", jobId: jobs[0].id, at: new Date().toISOString(), source: "confirmed" },
    ],
    preferenceByPupil: {},
    absentIds: [],
  });

  assert.deepEqual(rota.assignments[jobs[0].id], ["p2"]);
});

test("future weeks simulate history forward", () => {
  const startWeekIso = weekStartIsoFromDate(new Date("2026-03-23T12:00:00.000Z"));
  const future = generateFutureRotas({
    startWeekIso,
    weeksToGenerate: 2,
    roster: roster.slice(0, 2),
    jobs: [jobs[0]],
    confirmedAssignments: [],
    preferenceByPupil: {},
    existingRotas: {},
    absentByWeekIso: {},
  });

  const firstWeek = future[startWeekIso].assignments[jobs[0].id][0];
  const secondWeek = future["2026-03-30"].assignments[jobs[0].id][0];
  assert.notEqual(firstWeek, secondWeek);
});

test("absence replacements are logged and swapped in", () => {
  const weekStartIso = weekStartIsoFromDate(new Date("2026-03-23T12:00:00.000Z"));
  const rota = generateWeeklyRota({
    weekStartIso,
    roster,
    jobs: [jobs[0], jobs[1]],
    confirmedAssignments: [],
    preferenceByPupil: {},
    absentIds: [],
  });
  const assigned = rota.assignments[jobs[0].id][0];
  const updated = replaceAbsentPupil({
    rota,
    absentPupilId: assigned,
    roster,
    jobs: [jobs[0], jobs[1]],
    confirmedAssignments: [],
    preferenceByPupil: {},
  });

  assert.equal(updated.replacement?.jobId, jobs[0].id);
  assert.ok(updated.rota.events.some((event) => event.type === "auto-reassigned-for-absence"));
});

test("CSV export includes assignments and history", () => {
  const weekStartIso = weekStartIsoFromDate(new Date("2026-03-23T12:00:00.000Z"));
  const rota = generateWeeklyRota({
    weekStartIso,
    roster,
    jobs: [jobs[0]],
    confirmedAssignments: [],
    preferenceByPupil: {},
    absentIds: [],
  });
  const weekCsv = exportWeeklyAssignmentsCsv({
    weekStartIso,
    rota,
    roster,
    jobs: [jobs[0]],
  });
  const historyCsv = exportHistoryCsv({
    roster,
    jobs: [jobs[0]],
    confirmedAssignments: [
      { weekStartIso, pupilId: "p1", jobId: jobs[0].id, at: new Date().toISOString(), source: "confirmed" },
    ],
  });

  assert.match(weekCsv, /weekStartIso,jobId,jobLabel,slot,pupilId,pupilName,status/);
  assert.match(historyCsv, /weekStartIso,jobId,jobLabel,pupilId,pupilName,at,source/);
});
