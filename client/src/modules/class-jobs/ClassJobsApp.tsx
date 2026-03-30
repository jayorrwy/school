import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { api, pupilRowSchema, type PupilRow } from "@shared/routes";
import { Calendar } from "@/components/ui/calendar";
import { useClassJobsSync } from "./useStore";
import { emitEconomyEvent } from "@/modules/economy/api";
import { useHubSettings } from "@/modules/hub-settings/context";
import {
  ArrowLeft,
  CalendarDays,
  BadgeCheck,
  BadgeDollarSign,
  Check,
  Coins,
  Download,
  Eye,
  History,
  Megaphone,
  ListChecks,
  Newspaper,
  PencilLine,
  Printer,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
  X,
} from "lucide-react";
import {
  buildCoverageGapByPupil,
  buildWeekPrintHtml,
  confirmRota,
  dateToDisplay,
  exportHistoryCsv,
  exportWeeklyAssignmentsCsv,
  formatWeekLabel,
  generateFutureRotas,
  generateWeeklyRota,
  movePupilBetweenJobs,
  reopenRota,
  replaceAbsentPupil,
  summarizeJobFairness,
  summarizePupilFairness,
  weekStartIsoFromDate,
} from "./planner";
import { DEFAULT_CLASS_JOBS, LEGACY_SEED_HISTORY } from "./defaults";
import {
  CLASS_JOBS_STORE_KEY,
  createEmptyClassJobsState,
  loadStateFromStorage,
  saveClassJobsState,
} from "./persistence";
import type { ClassJobsJobConfig, ClassJobsPupilPreference, ClassJobsStateV2, ClassJobsWeeklyRota } from "@shared/class-jobs";

type TabKey = "planner" | "stats" | "log" | "jobs" | "preferences" | "roster";

const rosterListSchema = pupilRowSchema.array();

const TABS: Array<{ id: TabKey; label: string; icon: React.ReactNode }> = [
  { id: "planner", label: "Planner", icon: <CalendarDays className="h-4 w-4" /> },
  { id: "stats", label: "Stats", icon: <Eye className="h-4 w-4" /> },
  { id: "log", label: "Log", icon: <History className="h-4 w-4" /> },
  { id: "jobs", label: "Jobs", icon: <ListChecks className="h-4 w-4" /> },
  { id: "preferences", label: "Prefs", icon: <PencilLine className="h-4 w-4" /> },
  { id: "roster", label: "Roster", icon: <Users className="h-4 w-4" /> },
];

const JOB_TONES: Record<
  string,
  {
    panel: string;
    ribbon: string;
    chip: string;
    accent: string;
    halo: string;
  }
> = {
  yellow: {
    panel: "from-amber-50 via-yellow-50 to-white",
    ribbon: "bg-amber-200 text-amber-950",
    chip: "bg-amber-100 text-amber-900 ring-amber-200",
    accent: "text-amber-700",
    halo: "shadow-amber-200/70",
  },
  green: {
    panel: "from-emerald-50 via-lime-50 to-white",
    ribbon: "bg-emerald-200 text-emerald-950",
    chip: "bg-emerald-100 text-emerald-900 ring-emerald-200",
    accent: "text-emerald-700",
    halo: "shadow-emerald-200/70",
  },
  red: {
    panel: "from-rose-50 via-rose-50 to-white",
    ribbon: "bg-rose-200 text-rose-950",
    chip: "bg-rose-100 text-rose-900 ring-rose-200",
    accent: "text-rose-700",
    halo: "shadow-rose-200/70",
  },
  blue: {
    panel: "from-sky-50 via-cyan-50 to-white",
    ribbon: "bg-sky-200 text-sky-950",
    chip: "bg-sky-100 text-sky-900 ring-sky-200",
    accent: "text-sky-700",
    halo: "shadow-sky-200/70",
  },
  purple: {
    panel: "from-violet-50 via-fuchsia-50 to-white",
    ribbon: "bg-violet-200 text-violet-950",
    chip: "bg-violet-100 text-violet-900 ring-violet-200",
    accent: "text-violet-700",
    halo: "shadow-violet-200/70",
  },
  orange: {
    panel: "from-orange-50 via-amber-50 to-white",
    ribbon: "bg-orange-200 text-orange-950",
    chip: "bg-orange-100 text-orange-900 ring-orange-200",
    accent: "text-orange-700",
    halo: "shadow-orange-200/70",
  },
  teal: {
    panel: "from-teal-50 via-cyan-50 to-white",
    ribbon: "bg-teal-200 text-teal-950",
    chip: "bg-teal-100 text-teal-900 ring-teal-200",
    accent: "text-teal-700",
    halo: "shadow-teal-200/70",
  },
  lime: {
    panel: "from-lime-50 via-emerald-50 to-white",
    ribbon: "bg-lime-200 text-lime-950",
    chip: "bg-lime-100 text-lime-900 ring-lime-200",
    accent: "text-lime-700",
    halo: "shadow-lime-200/70",
  },
};

function jobTone(color: string) {
  return JOB_TONES[color] ?? JOB_TONES.blue;
}

function estimateSalary(job: ClassJobsJobConfig): number {
  return 6 + job.slots * 3;
}

function jobStory(job: ClassJobsJobConfig): string {
  const stories: Record<string, string> = {
    ipad: "Keep the newsroom devices charged, ready, and rolled out with style.",
    door: "Welcome the class like a cheerful front-desk editor opening the day.",
    tidy: "Sweep the scene clean so every headline can shine on a tidy page.",
    lunchbox: "Track lunch gear with the precision of a busy circulation desk.",
    resource: "Deliver books and tools like a speedy editorial runner.",
    line: "Lead the class from one story to the next with confidence.",
    whiteboard: "Keep the headline board crisp, clear, and camera-ready.",
    lunch_order: "Collect the day’s orders like a bustling classified columnist.",
  };
  return stories[job.id] ?? `A helpful role for the ${job.label.toLowerCase()} team.`;
}

function formatPupilName(roster: PupilRow[], pupilId: string): string {
  return roster.find((pupil) => pupil.id === pupilId)?.firstName ?? pupilId;
}

function readLegacySnapshot(): Record<string, unknown> {
  const read = (key: string, fallback: unknown) => {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  };
  return {
    history: read("p4a_history_v4", LEGACY_SEED_HISTORY),
    rota: read("p4a_rota_v4", null),
    jobs: read("p4a_jobs_v4", DEFAULT_CLASS_JOBS),
    absent: read("p4a_absent_v4", []),
    pupils: read("p4a_pupils_v4", []),
    rotaDay: read("p4a_rotaday_v4", 1),
  };
}

function writeStore(next: ClassJobsStateV2) {
  try {
    localStorage.setItem(CLASS_JOBS_STORE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  fetch(`/api/store/${encodeURIComponent(CLASS_JOBS_STORE_KEY)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value: next }),
  }).catch(() => {});
}

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function Panel(props: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section
      className={`paper-card relative overflow-hidden rounded-[2rem] border border-[#dcc7b2] bg-[linear-gradient(180deg,rgba(255,255,255,0.95),rgba(255,250,241,0.92))] shadow-[0_22px_55px_rgba(94,65,25,0.08)] backdrop-blur ${props.className ?? ""}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.9),transparent_40%),linear-gradient(135deg,rgba(255,255,255,0.42),transparent_35%,rgba(245,230,208,0.32))] opacity-90" />
      <div className="relative border-b border-dashed border-[#e4d2bf] px-5 py-4">
        <h2 className="font-[family:var(--font-class-jobs-display)] text-xl font-bold tracking-tight text-slate-900">{props.title}</h2>
        {props.subtitle && <p className="mt-1 text-sm leading-6 text-slate-600">{props.subtitle}</p>}
      </div>
      <div className="relative p-5">{props.children}</div>
    </section>
  );
}

function PreferenceEditor(props: {
  pupilId: string;
  state: ClassJobsStateV2;
  onSave: (pref: ClassJobsPupilPreference) => void;
  large?: boolean;
}) {
  const existing = props.state.pupilPreferences[props.pupilId];
  const [preferred, setPreferred] = useState<string[]>(existing?.preferredJobIds ?? []);
  const [avoid, setAvoid] = useState<string[]>(existing?.avoidJobIds ?? []);

  useEffect(() => {
    setPreferred(existing?.preferredJobIds ?? []);
    setAvoid(existing?.avoidJobIds ?? []);
  }, [props.pupilId]);

  function toggle(list: string[], setList: (items: string[]) => void, id: string) {
    const next = list.includes(id) ? list.filter((value) => value !== id) : [...list, id];
    setList(next);
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-500">Preferred jobs</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {props.state.jobs.map((job) => (
            <button
              key={job.id}
              onClick={() => toggle(preferred, setPreferred, job.id)}
              className={`rounded-full border px-3 py-2 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                preferred.includes(job.id)
                  ? "border-emerald-300 bg-emerald-100 text-emerald-900"
                  : "border-[#e4d2bf] bg-white/85 text-slate-700"
              } ${props.large ? "px-4 py-3 text-base" : ""}`}
            >
              {job.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-500">Avoid jobs</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {props.state.jobs.map((job) => (
            <button
              key={job.id}
              onClick={() => toggle(avoid, setAvoid, job.id)}
              className={`rounded-full border px-3 py-2 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                avoid.includes(job.id)
                  ? "border-rose-300 bg-rose-100 text-rose-900"
                  : "border-[#e4d2bf] bg-white/85 text-slate-700"
              } ${props.large ? "px-4 py-3 text-base" : ""}`}
            >
              {job.label}
            </button>
          ))}
        </div>
      </div>
      <button
        onClick={() =>
          props.onSave({
            pupilId: props.pupilId,
            preferredJobIds: preferred,
            avoidJobIds: avoid,
            submittedAt: new Date().toISOString(),
            source: props.large ? "pupil" : "teacher",
          })
        }
        className="inline-flex items-center justify-center rounded-full bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(15,118,110,0.35)] transition hover:-translate-y-0.5 hover:bg-teal-800"
      >
        Save
      </button>
    </div>
  );
}

export default function ClassJobsApp() {
  const { ready } = useClassJobsSync();
  const [, setLocation] = useLocation();
  const { schoolName, classYear } = useHubSettings();
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<TabKey>("planner");
  const [state, setState] = useState<ClassJobsStateV2 | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [selectedPupilId, setSelectedPupilId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [pupilInput, setPupilInput] = useState("");
  const [newJobLabel, setNewJobLabel] = useState("");
  const [newJobIcon, setNewJobIcon] = useState("⭐");
  const [newJobColor, setNewJobColor] = useState("blue");
  const [selectedPupilMode, setSelectedPupilMode] = useState<string | null>(null);

  const { data: roster = [], refetch: refetchRoster } = useQuery({
    queryKey: [api.pupils.list.path, "active"],
    queryFn: async () => {
      const res = await fetch(api.pupils.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load roster");
      return rosterListSchema.parse(await res.json());
    },
  });

  useEffect(() => {
    if (!ready || roster.length === 0 || hydrated) return;
    const current = (() => {
      try {
        const raw = localStorage.getItem(CLASS_JOBS_STORE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    })();
    const migrated = loadStateFromStorage({
      current,
      legacy: readLegacySnapshot(),
      roster,
      today: new Date(),
    });
    setState(migrated.state);
    writeStore(migrated.state);
    setHydrated(true);
  }, [ready, roster, hydrated]);

  useEffect(() => {
    if (!state || !hydrated) return;
    writeStore(state);
  }, [state, hydrated]);

  const selectedRota = state?.rotas[state.selectedWeekIso] ?? null;
  const currentWeekLabel = state ? formatWeekLabel(state.selectedWeekIso) : "";
  const fairness = useMemo(
    () => summarizeJobFairness({ roster, jobs: state?.jobs ?? [], confirmedAssignments: state?.confirmedAssignments ?? [] }),
    [roster, state?.jobs, state?.confirmedAssignments],
  );
  const pupilFairness = useMemo(
    () => summarizePupilFairness({ roster, jobs: state?.jobs ?? [], confirmedAssignments: state?.confirmedAssignments ?? [] }),
    [roster, state?.jobs, state?.confirmedAssignments],
  );
  const coverageGap = useMemo(
    () => buildCoverageGapByPupil(roster, state?.jobs ?? [], state?.confirmedAssignments ?? []),
    [roster, state?.jobs, state?.confirmedAssignments],
  );
  const leaderboard = useMemo(() => {
    const salaryByJob = Object.fromEntries((state?.jobs ?? []).map((job) => [job.id, estimateSalary(job)]));
    const totals: Record<string, number> = {};
    for (const row of state?.confirmedAssignments ?? []) {
      totals[row.pupilId] = (totals[row.pupilId] ?? 0) + (salaryByJob[row.jobId] ?? 0);
    }
    return roster
      .map((pupil) => ({
        ...pupil,
        points: totals[pupil.id] ?? 0,
        assignments: state?.confirmedAssignments.filter((row) => row.pupilId === pupil.id).length ?? 0,
      }))
      .sort((a, b) => b.points - a.points || a.firstName.localeCompare(b.firstName))
      .slice(0, 5);
  }, [roster, state?.jobs, state?.confirmedAssignments]);
  const featuredJob = useMemo(() => {
    const fairnessRows = fairness
      .map((row) => ({ ...row, neverDoneCount: row.neverDone.length }))
      .sort((a, b) => b.neverDoneCount - a.neverDoneCount || a.min - b.min);
    const candidate = fairnessRows[0];
    const job = state?.jobs.find((entry) => entry.id === candidate?.jobId) ?? state?.jobs[0];
    if (!job) return null;
    return {
      job,
      salary: estimateSalary(job),
      story: jobStory(job),
      neverDone: candidate?.neverDone ?? [],
    };
  }, [fairness, state?.jobs]);
  const filledSlots = useMemo(() => {
    const rota = selectedRota;
    if (!rota) return 0;
    return Object.values(rota.assignments).reduce((count, pupilIds) => count + pupilIds.length, 0);
  }, [selectedRota]);
  const totalSlots = useMemo(() => state?.jobs.reduce((count, job) => count + job.slots, 0) ?? 0, [state?.jobs]);
  const fillProgress = totalSlots === 0 ? 0 : Math.min(1, filledSlots / totalSlots);
  const selectedRotaStatus = selectedRota?.status ?? "draft";
  const issueWeeks = Object.keys(state?.rotas ?? {}).sort();
  const recentEvents = state?.auditLog.slice().reverse().slice(0, 4) ?? [];
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (nodes.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.visible = "true";
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -8% 0px" },
    );
    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, [tab, state?.selectedWeekIso, state?.jobs.length, selectedRota?.status]);
  function mutate(next: ClassJobsStateV2) {
    setState(next);
  }

  function ensureState(): ClassJobsStateV2 {
    if (state) return state;
    const fresh = createEmptyClassJobsState();
    setState(fresh);
    return fresh;
  }

  function selectedDate() {
    return state ? new Date(state.selectedWeekIso) : undefined;
  }

  function updateSelectedWeek(weekIso: string) {
    setState((prev) => (prev ? { ...prev, selectedWeekIso: weekIso } : prev));
  }

  function persistRota(weekIso: string, rota: ClassJobsWeeklyRota) {
    setState((prev) => (prev ? { ...prev, rotas: { ...prev.rotas, [weekIso]: rota } } : prev));
  }

  function addHistoryEntries(next: ClassJobsStateV2, weekIso: string, rota: ClassJobsWeeklyRota) {
    return [
      ...next.confirmedAssignments.filter((row) => row.weekStartIso !== weekIso),
      ...Object.entries(rota.assignments).flatMap(([jobId, pupilIds]) =>
        pupilIds.map((pupilId) => ({
          weekStartIso: weekIso,
          pupilId,
          jobId,
          at: rota.confirmedAt ?? rota.generatedAt,
          source: "confirmed" as const,
        })),
      ),
    ];
  }

  function generateWeeks() {
    const current = ensureState();
    const next = generateFutureRotas({
      startWeekIso: current.selectedWeekIso,
      weeksToGenerate: current.generatedWeeksToPreview,
      roster,
      jobs: current.jobs,
      confirmedAssignments: current.confirmedAssignments,
      preferenceByPupil: current.pupilPreferences,
      existingRotas: current.rotas,
      absentByWeekIso: Object.fromEntries(Object.entries(current.rotas).map(([weekIso, rota]) => [weekIso, rota.absentIds])),
    });
    mutate({ ...current, rotas: next });
  }

  function confirmSelectedWeek() {
    const current = ensureState();
    const rota = current.rotas[current.selectedWeekIso] ?? generateWeeklyRota({
      weekStartIso: current.selectedWeekIso,
      roster,
      jobs: current.jobs,
      confirmedAssignments: current.confirmedAssignments,
      preferenceByPupil: current.pupilPreferences,
      absentIds: [],
      status: "draft",
    });
    const confirmed = confirmRota(rota);
    mutate({
      ...current,
      rotas: { ...current.rotas, [current.selectedWeekIso]: confirmed },
      confirmedAssignments: addHistoryEntries(current, current.selectedWeekIso, confirmed),
      auditLog: [...current.auditLog, confirmed.events.at(-1)!],
    });
    void Promise.all(
      Object.entries(confirmed.assignments).map(([jobId, pupilIds]) => {
        if (pupilIds.length === 0) return Promise.resolve();
        const job = current.jobs.find((entry) => entry.id === jobId);
        if (!job) return Promise.resolve();
        return emitEconomyEvent({
          toolKey: "class-jobs",
          eventType: "job_completed",
          pupilIds,
          amount: estimateSalary(job),
          attemptId: `class-jobs:${current.selectedWeekIso}:${jobId}`,
          meta: {
            weekStartIso: current.selectedWeekIso,
            jobId,
            jobLabel: job.label,
            jobSlots: job.slots,
          },
        });
      }),
    ).catch(() => {});
  }

  function reopenSelectedWeek() {
    const current = ensureState();
    const rota = current.rotas[current.selectedWeekIso];
    if (!rota) return;
    mutate({ ...current, rotas: { ...current.rotas, [current.selectedWeekIso]: reopenRota(rota) } });
  }

  function toggleAbsence(pupilId: string) {
    const current = ensureState();
    const rota = current.rotas[current.selectedWeekIso];
    if (!rota) {
      persistRota(current.selectedWeekIso, {
        weekStartIso: current.selectedWeekIso,
        status: "draft",
        assignments: Object.fromEntries(current.jobs.map((job) => [job.id, [] as string[]])),
        manualOverrides: {},
        absentIds: [pupilId],
        uncoveredSlots: [],
        generatedAt: new Date().toISOString(),
        confirmedAt: null,
        events: [],
      });
      return;
    }
    if (rota.absentIds.includes(pupilId)) {
      persistRota(current.selectedWeekIso, { ...rota, absentIds: rota.absentIds.filter((id) => id !== pupilId) });
      return;
    }
    const updated = replaceAbsentPupil({
      rota,
      absentPupilId: pupilId,
      roster,
      jobs: current.jobs,
      confirmedAssignments: current.confirmedAssignments,
      preferenceByPupil: current.pupilPreferences,
    });
    mutate({
      ...current,
      rotas: { ...current.rotas, [current.selectedWeekIso]: updated.rota },
      confirmedAssignments: updated.confirmedAssignments,
      auditLog: [...current.auditLog, updated.rota.events.at(-1)!],
    });
  }

  function movePupil(pupilId: string, fromJobId: string, toJobId: string) {
    const current = ensureState();
    const rota = current.rotas[current.selectedWeekIso];
    if (!rota || rota.status === "confirmed") return;
    const updated = movePupilBetweenJobs({ rota, fromJobId, toJobId, pupilId });
    mutate({
      ...current,
      rotas: { ...current.rotas, [current.selectedWeekIso]: updated },
      auditLog: [...current.auditLog, updated.events.at(-1)!],
    });
    setSelectedJobId(null);
  }

  async function addPupil() {
    const firstName = pupilInput.trim();
    if (!firstName) return;
    const res = await fetch(api.pupils.create.path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, gender: null }),
    });
    if (res.ok) {
      setPupilInput("");
      await refetchRoster();
    }
  }

  async function archivePupil(pupilId: string) {
    const res = await fetch(`/api/pupils/${encodeURIComponent(pupilId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived: true }),
    });
    if (res.ok) await refetchRoster();
  }

  function savePreference(next: ClassJobsPupilPreference) {
    const current = ensureState();
    mutate({ ...current, pupilPreferences: { ...current.pupilPreferences, [next.pupilId]: next } });
  }

  function updateJob(jobId: string, patch: Partial<ClassJobsJobConfig>) {
    const current = ensureState();
    mutate({
      ...current,
      jobs: current.jobs.map((job) => (job.id === jobId ? { ...job, ...patch } : job)),
    });
  }

  function addJob() {
    const current = ensureState();
    if (!newJobLabel.trim()) return;
    mutate({
      ...current,
      jobs: [
        ...current.jobs,
        {
          id: `job_${Date.now()}`,
          label: newJobLabel.trim(),
          slots: 1,
          icon: newJobIcon,
          color: newJobColor,
          teacherLocks: [],
          hardRestrictions: [],
        },
      ],
    });
    setNewJobLabel("");
  }

  function removeJob(jobId: string) {
    const current = ensureState();
    mutate({
      ...current,
      jobs: current.jobs.filter((job) => job.id !== jobId),
      rotas: Object.fromEntries(
        Object.entries(current.rotas).map(([weekIso, rota]) => [
          weekIso,
          {
            ...rota,
            assignments: Object.fromEntries(Object.entries(rota.assignments).filter(([id]) => id !== jobId)),
            manualOverrides: Object.fromEntries(Object.entries(rota.manualOverrides).filter(([id]) => id !== jobId)),
          },
        ]),
      ),
    });
  }

  function toggleRestriction(jobId: string, pupilId: string, key: "teacherLocks" | "hardRestrictions") {
    const current = ensureState();
    const job = current.jobs.find((entry) => entry.id === jobId);
    if (!job) return;
    const next = new Set(job[key]);
    next.has(pupilId) ? next.delete(pupilId) : next.add(pupilId);
    updateJob(jobId, { [key]: Array.from(next) } as Partial<ClassJobsJobConfig>);
  }

  function exportWeekCsv() {
    const current = ensureState();
    const rota = current.rotas[current.selectedWeekIso];
    if (!rota) return;
    downloadText(
      `class-jobs-${current.selectedWeekIso}.csv`,
      exportWeeklyAssignmentsCsv({ weekStartIso: current.selectedWeekIso, rota, roster, jobs: current.jobs }),
    );
  }

  function exportHistory() {
    const current = ensureState();
    downloadText(
      "class-jobs-history.csv",
      exportHistoryCsv({ roster, jobs: current.jobs, confirmedAssignments: current.confirmedAssignments }),
    );
  }

  function printWeek() {
    const current = ensureState();
    const html = buildWeekPrintHtml({
      schoolName,
      classYear,
      weekStartIso: current.selectedWeekIso,
      roster,
      jobs: current.jobs,
      rota: current.rotas[current.selectedWeekIso] ?? null,
    });
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(html);
    win.document.close();
  }

  if (!hydrated || !state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        <div className="rounded-3xl border border-white/10 bg-white/5 px-6 py-5 text-sm text-white/70">
          Loading Class Jobs...
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="class-jobs-shell min-h-screen text-slate-900">
      <header className="sticky top-0 z-30 border-b border-[#dcc7b2]/70 bg-[rgba(255,250,242,0.88)] px-4 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-xs font-black uppercase tracking-[0.32em] text-slate-500">{schoolName}</div>
            <h1 className="mt-1 font-[family:var(--font-class-jobs-display)] text-2xl font-black text-slate-950 md:text-3xl">{classYear} Class Jobs Gazette</h1>
            <p className="text-sm text-slate-600">{currentWeekLabel}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setLocation("/")} className="inline-flex items-center gap-2 rounded-full border border-[#dcc7b2] bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-white/90">
              <ArrowLeft className="mr-2 inline-block h-4 w-4" />
              Hub
            </button>
            {TABS.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold shadow-sm transition hover:-translate-y-0.5 ${
                  tab === item.id
                    ? "border-teal-700 bg-teal-700 text-white shadow-[0_12px_25px_rgba(15,118,110,0.28)]"
                    : "border-[#dcc7b2] bg-white text-slate-700"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-4">
        <section
          data-reveal
          className="relative overflow-hidden rounded-[2.25rem] border border-[#dcc7b2] bg-[linear-gradient(180deg,rgba(255,255,255,0.95),rgba(255,248,238,0.9))] p-6 shadow-[0_24px_70px_rgba(92,64,28,0.12)]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.92),transparent_36%),linear-gradient(135deg,rgba(255,213,197,0.2),transparent_28%,rgba(208,235,249,0.18))]" />
          <div className="relative grid gap-6 lg:grid-cols-[1.35fr_0.95fr]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#dcc7b2] bg-[#fff7ea] px-4 py-1 text-[11px] font-black uppercase tracking-[0.28em] text-slate-700">
                  Ash Park Gazette
                </span>
                <span className="rounded-full bg-[#dff1e3] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-900">
                  Weekly issue
                </span>
                <span className="rounded-full bg-[#d0ebf9] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-sky-900">
                  {currentWeekLabel}
                </span>
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.34em] text-slate-500">Classroom classifieds</p>
                <h2 className="mt-3 max-w-2xl font-[family:var(--font-class-jobs-display)] text-4xl leading-[0.95] text-slate-950 sm:text-5xl">
                  A pastel newsroom for fair jobs, bright rewards, and weekly role-play.
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-7 text-slate-700">
                  The planner stays fast and practical for teachers, while the interface feels like a collectible newspaper page children want to revisit.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-[1.5rem] border border-[#e1d2be] bg-white/80 p-4">
                  <div className="text-[11px] font-black uppercase tracking-[0.24em] text-slate-500">Roster</div>
                  <div className="mt-2 text-3xl font-black">{roster.length}</div>
                </div>
                <div className="rounded-[1.5rem] border border-[#e1d2be] bg-white/80 p-4">
                  <div className="text-[11px] font-black uppercase tracking-[0.24em] text-slate-500">Coverage</div>
                  <div className="mt-2 text-3xl font-black">{Math.round(fillProgress * 100)}%</div>
                </div>
                <div className="rounded-[1.5rem] border border-[#e1d2be] bg-white/80 p-4">
                  <div className="text-[11px] font-black uppercase tracking-[0.24em] text-slate-500">Archive</div>
                  <div className="mt-2 text-3xl font-black">{state.confirmedAssignments.length}</div>
                </div>
              </div>
            </div>
            <aside className="relative overflow-hidden rounded-[1.75rem] border border-[#dcc7b2] bg-white/80 p-5 shadow-[0_18px_40px_rgba(92,64,28,0.08)]">
              <div className="absolute right-4 top-4 rounded-full bg-amber-200 px-3 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-amber-950">
                Featured
              </div>
              {featuredJob ? (
                <div className="mt-6">
                  <div className="flex items-start gap-4">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br ${jobTone(featuredJob.job.color).panel} text-3xl`}>
                      {featuredJob.job.icon}
                    </div>
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-500">Job of the week</p>
                      <h3 className="mt-2 font-[family:var(--font-class-jobs-display)] text-2xl text-slate-950">{featuredJob.job.label}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-700">{featuredJob.story}</p>
                    </div>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-[#fff8ec] p-4">
                      <div className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-500">Salary</div>
                      <div className="mt-1 text-2xl font-black">{featuredJob.salary} coins</div>
                    </div>
                    <div className="rounded-2xl bg-[#eef8f3] p-4">
                      <div className="text-[11px] font-black uppercase tracking-[0.22em] text-slate-500">Never done</div>
                      <div className="mt-1 text-2xl font-black">{featuredJob.neverDone.length}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-10 text-sm text-slate-600">Generate the first rota to create the featured story.</p>
              )}
            </aside>
          </div>
        </section>
      </div>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        {tab === "planner" && (
          <>
            <div className="space-y-6">
              <Panel title="Calendar" subtitle="Select the week to work on.">
                <Calendar
                  mode="single"
                  selected={selectedDate()}
                  onSelect={(date) => {
                    if (!date) return;
                    updateSelectedWeek(weekStartIsoFromDate(date));
                  }}
                />
              </Panel>

              <Panel title="Weeks" subtitle="Generated and confirmed rotas.">
                <div className="space-y-2">
                  {Object.keys(state.rotas)
                    .sort()
                    .map((weekIso) => (
                      <button
                        key={weekIso}
                        onClick={() => updateSelectedWeek(weekIso)}
                        className={`w-full rounded-2xl border px-4 py-3 text-left text-sm ${
                          state.selectedWeekIso === weekIso ? "border-sky-400 bg-sky-50" : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <strong>{formatWeekLabel(weekIso)}</strong>
                          <span className="text-xs uppercase tracking-[0.2em] text-slate-500">{state.rotas[weekIso].status}</span>
                        </div>
                      </button>
                    ))}
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <select
                    value={state.generatedWeeksToPreview}
                    onChange={(e) => mutate({ ...state, generatedWeeksToPreview: Number(e.target.value) })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  <button onClick={generateWeeks} className="ml-auto rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white">
                    Generate
                  </button>
                </div>
              </Panel>
            </div>

            <div className="space-y-6">
              <Panel title={`Selected week: ${currentWeekLabel}`} subtitle="Generate, confirm, print, and edit.">
                <div className="flex flex-wrap gap-2">
                  <button onClick={generateWeeks} className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 shadow-sm transition hover:-translate-y-0.5">
                    <RefreshCw className="h-4 w-4" />
                    Generate
                  </button>
                  {selectedRota?.status === "confirmed" ? (
                    <button onClick={reopenSelectedWeek} className="rounded-full border border-[#dcc7b2] bg-white/85 px-4 py-2 text-sm font-semibold text-slate-700">
                      Reopen
                    </button>
                  ) : (
                    <button onClick={confirmSelectedWeek} className="inline-flex items-center gap-2 rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(15,118,110,0.28)]">
                      <Check className="h-4 w-4" />
                      Confirm
                    </button>
                  )}
                  <button onClick={printWeek} className="rounded-full border border-[#dcc7b2] bg-white/85 px-4 py-2 text-sm font-semibold text-slate-700">
                    <Printer className="mr-2 inline-block h-4 w-4" />
                    Print
                  </button>
                  <button onClick={exportWeekCsv} className="rounded-full border border-[#dcc7b2] bg-white/85 px-4 py-2 text-sm font-semibold text-slate-700">
                    <Download className="mr-2 inline-block h-4 w-4" />
                    CSV
                  </button>
                  <button onClick={exportHistory} className="rounded-full border border-[#dcc7b2] bg-white/85 px-4 py-2 text-sm font-semibold text-slate-700">
                    <History className="mr-2 inline-block h-4 w-4" />
                    History CSV
                  </button>
                </div>

                <div className="mt-6 grid gap-4 xl:grid-cols-2">
                  {state.jobs.map((job) => {
                    const assigned = selectedRota?.assignments[job.id] ?? [];
                    const neverDone = fairness.find((item) => item.jobId === job.id)?.neverDone ?? [];
                    const gaps = selectedRota?.uncoveredSlots.filter((slot) => slot.jobId === job.id) ?? [];
                    const tone = jobTone(job.color);
                    return (
                      <article key={job.id} className={`rounded-[1.75rem] border border-[#ddc9b5] bg-gradient-to-br ${tone.panel} p-4 shadow-[0_18px_40px_rgba(92,64,28,0.08)]`}>
                        <div className="mb-3 flex items-center justify-between">
                          <div>
                            <h3 className="font-[family:var(--font-class-jobs-display)] text-xl text-slate-950">
                              {job.icon} {job.label}
                            </h3>
                            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{job.slots} slots</p>
                          </div>
                          {gaps.length > 0 && (
                            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-amber-900">
                              {gaps.length} gap
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {assigned.length === 0 && <span className="text-sm text-slate-400">Unassigned</span>}
                          {assigned.map((pupilId) => (
                            <button
                              key={`${job.id}:${pupilId}`}
                              onClick={() => {
                                setSelectedPupilId(pupilId);
                                setSelectedJobId(job.id);
                              }}
                              className="rounded-full border border-white/70 bg-white/90 px-3 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                            >
                              {formatPupilName(roster, pupilId)}
                            </button>
                          ))}
                        </div>
                        {neverDone.length > 0 && <p className="mt-3 text-xs text-slate-600">Never done: {neverDone.map((id) => formatPupilName(roster, id)).join(", ")}</p>}
                      </article>
                    );
                  })}
                </div>

                <div className="mt-6 rounded-[1.75rem] border border-[#ddc9b5] bg-white/80 p-4">
                  <h3 className="text-sm font-black uppercase tracking-[0.22em] text-slate-500">Attendance</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {roster.map((pupil) => {
                      const isAbsent = selectedRota?.absentIds.includes(pupil.id) ?? false;
                      return (
                        <button
                          key={pupil.id}
                          onClick={() => toggleAbsence(pupil.id)}
                          className={`rounded-full border px-3 py-2 text-sm font-semibold transition hover:-translate-y-0.5 ${
                            isAbsent ? "border-rose-300 bg-rose-100 text-rose-900" : "border-[#dcc7b2] bg-white/90 text-slate-700"
                          }`}
                        >
                          {pupil.firstName}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6 rounded-[1.75rem] border border-[#ddc9b5] bg-white/80 p-4">
                  <h3 className="text-sm font-black uppercase tracking-[0.22em] text-slate-500">Free this week</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {roster
                      .filter((pupil) => !(selectedRota ? Object.values(selectedRota.assignments).flat().includes(pupil.id) : false))
                      .map((pupil) => (
                        <span key={pupil.id} className="rounded-full bg-[#eef8f3] px-3 py-2 text-sm font-semibold text-emerald-900 ring-1 ring-emerald-100">
                          {pupil.firstName}
                        </span>
                      ))}
                  </div>
                </div>

                {selectedPupilId && selectedJobId && selectedRota?.status !== "confirmed" && (
                  <div className="mt-6 rounded-[1.75rem] border border-dashed border-[#ddc9b5] bg-[#fff8ec] p-4">
                    <p className="text-sm text-slate-700">
                      Move <strong>{formatPupilName(roster, selectedPupilId)}</strong>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {state.jobs.map((job) => (
                        <button
                          key={job.id}
                          onClick={() => movePupil(selectedPupilId, selectedJobId, job.id)}
                          className="rounded-full border border-[#dcc7b2] bg-white px-3 py-2 text-sm font-semibold text-slate-700"
                        >
                          {job.label}
                        </button>
                      ))}
                      <button onClick={() => setSelectedJobId(null)} className="rounded-full bg-slate-900 px-3 py-2 text-sm font-semibold text-white">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </Panel>
            </div>
          </>
        )}

        {tab === "stats" && (
          <div className="lg:col-span-2 space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
              <Panel title="Pupils" subtitle="Active roster">
                <div className="text-3xl font-black">{roster.length}</div>
              </Panel>
              <Panel title="Assignments" subtitle="Confirmed history">
                <div className="text-3xl font-black">{state.confirmedAssignments.length}</div>
              </Panel>
              <Panel title="Review queue" subtitle="Legacy names to resolve">
                <div className="text-3xl font-black">{state.reviewQueue.length}</div>
              </Panel>
              <Panel title="Avg gap" subtitle="Coverage balance">
                <div className="text-3xl font-black">
                  {roster.length > 0 ? (Object.values(coverageGap).reduce((a, b) => a + b, 0) / roster.length).toFixed(2) : "0"}
                </div>
              </Panel>
            </div>
            <Panel title="Job fairness" subtitle="Pupils who have never done a job are highlighted.">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-4">Job</th>
                      <th className="py-2 pr-4">Min</th>
                      <th className="py-2 pr-4">Max</th>
                      <th className="py-2 pr-4">Mean</th>
                      <th className="py-2 pr-4">Never done</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fairness.map((row) => (
                      <tr key={row.jobId} className="border-b border-slate-100">
                        <td className="py-3 pr-4 font-semibold">{row.jobLabel}</td>
                        <td className="py-3 pr-4">{row.min}</td>
                        <td className="py-3 pr-4">{row.max}</td>
                        <td className="py-3 pr-4">{row.mean}</td>
                        <td className="py-3 pr-4 text-slate-500">{row.neverDone.join(", ") || "None"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            <Panel title="Coverage gaps" subtitle="Negative values mean a pupil is ahead of the curve.">
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {pupilFairness.map((row) => (
                  <div key={row.pupilId} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <strong>{row.firstName}</strong>
                    <div className="mt-2 text-sm text-slate-600">Total: {row.total}</div>
                    <div className="text-sm text-slate-600">Gap: {row.coverageGap}</div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        )}

        {tab === "log" && (
          <div className="lg:col-span-2">
            <Panel title="Audit log" subtitle="Confirmed, moved, and absence-driven changes.">
              <div className="space-y-3">
                {state.auditLog.slice().reverse().map((event, index) => (
                  <div key={`${event.at}:${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-center justify-between text-sm">
                      <strong className="capitalize">{event.type.replace(/-/g, " ")}</strong>
                      <span className="text-slate-500">{dateToDisplay(event.weekStartIso)}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{event.note ?? "Recorded change"}</p>
                  </div>
                ))}
                {state.auditLog.length === 0 && <p className="text-sm text-slate-500">No audit events yet.</p>}
              </div>
            </Panel>
          </div>
        )}

        {tab === "jobs" && (
          <div className="lg:col-span-2 space-y-6">
            <Panel title="Add job" subtitle="Create another role.">
              <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
                <input value={newJobLabel} onChange={(e) => setNewJobLabel(e.target.value)} placeholder="Job label" className="rounded-xl border border-slate-200 px-3 py-2" />
                <input value={newJobIcon} onChange={(e) => setNewJobIcon(e.target.value)} className="w-24 rounded-xl border border-slate-200 px-3 py-2" />
                <input value={newJobColor} onChange={(e) => setNewJobColor(e.target.value)} className="w-28 rounded-xl border border-slate-200 px-3 py-2" />
                <button onClick={addJob} className="rounded-xl bg-slate-950 px-4 py-2 font-semibold text-white">Add</button>
              </div>
            </Panel>
            <div className="grid gap-4 xl:grid-cols-2">
              {state.jobs.map((job) => (
                <Panel key={job.id} title={job.label} subtitle={`${job.slots} slots`}>
                  <div className="space-y-3">
                    <div className="grid gap-3 md:grid-cols-3">
                      <label className="text-sm">
                        Label
                        <input value={job.label} onChange={(e) => updateJob(job.id, { label: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />
                      </label>
                      <label className="text-sm">
                        Slots
                        <input type="number" min={1} value={job.slots} onChange={(e) => updateJob(job.id, { slots: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />
                      </label>
                      <label className="text-sm">
                        Icon
                        <input value={job.icon} onChange={(e) => updateJob(job.id, { icon: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />
                      </label>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Teacher locks</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {roster.map((pupil) => (
                          <button key={pupil.id} onClick={() => toggleRestriction(job.id, pupil.id, "teacherLocks")} className={`rounded-full border px-3 py-2 text-sm ${job.teacherLocks.includes(pupil.id) ? "border-slate-950 bg-slate-950 text-white" : "border-slate-200 bg-white"}`}>
                            {pupil.firstName}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Hard restrictions</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {roster.map((pupil) => (
                          <button key={pupil.id} onClick={() => toggleRestriction(job.id, pupil.id, "hardRestrictions")} className={`rounded-full border px-3 py-2 text-sm ${job.hardRestrictions.includes(pupil.id) ? "border-red-500 bg-red-50 text-red-700" : "border-slate-200 bg-white"}`}>
                            {pupil.firstName}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button onClick={() => removeJob(job.id)} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700">
                      Remove job
                    </button>
                  </div>
                </Panel>
              ))}
            </div>
          </div>
        )}

        {tab === "preferences" && (
          <div className="lg:col-span-2 space-y-6">
            <Panel title="Preference mode" subtitle="Teachers manage the roster by default, pupils can submit on iPads too.">
              <div className="flex flex-wrap gap-2">
                <button onClick={() => mutate({ ...state, preferenceMode: "teacher" })} className={`rounded-full px-4 py-2 text-sm font-semibold ${state.preferenceMode === "teacher" ? "bg-slate-950 text-white" : "border border-slate-200 bg-white"}`}>Teacher</button>
                <button onClick={() => mutate({ ...state, preferenceMode: "pupil" })} className={`rounded-full px-4 py-2 text-sm font-semibold ${state.preferenceMode === "pupil" ? "bg-slate-950 text-white" : "border border-slate-200 bg-white"}`}>Pupil iPad</button>
              </div>
            </Panel>
            <Panel title={state.preferenceMode === "teacher" ? "Teacher preferences" : "Pupil iPad preferences"} subtitle="Choose a pupil and tap jobs to mark preferred / avoided roles.">
              <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
                <div className="space-y-2">
                  {roster.map((pupil) => (
                    <button key={pupil.id} onClick={() => { setSelectedPupilId(pupil.id); setSelectedPupilMode(pupil.id); }} className={`w-full rounded-2xl border px-4 py-3 text-left text-sm font-semibold ${selectedPupilId === pupil.id || selectedPupilMode === pupil.id ? "border-sky-400 bg-sky-50" : "border-slate-200 bg-white"}`}>
                      {pupil.firstName}
                    </button>
                  ))}
                </div>
                <div>
                  {(state.preferenceMode === "teacher" ? selectedPupilId : selectedPupilMode) ? (
                    <PreferenceEditor
                      pupilId={state.preferenceMode === "teacher" ? (selectedPupilId as string) : (selectedPupilMode as string)}
                      state={state}
                      onSave={savePreference}
                      large={state.preferenceMode === "pupil"}
                    />
                  ) : (
                    <p className="text-sm text-slate-500">Select a pupil to edit their preferences.</p>
                  )}
                </div>
              </div>
            </Panel>
          </div>
        )}

        {tab === "roster" && (
          <div className="lg:col-span-2 space-y-6">
            <Panel title="Add pupil" subtitle="Uses the existing /api/pupils route.">
              <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                <input value={pupilInput} onChange={(e) => setPupilInput(e.target.value)} placeholder="Pupil first name" className="rounded-xl border border-slate-200 px-3 py-2" />
                <button onClick={addPupil} className="rounded-xl bg-slate-950 px-4 py-2 font-semibold text-white">Add pupil</button>
              </div>
            </Panel>
            <Panel title="Active roster" subtitle="Archived pupils stay in the database.">
              <div className="flex flex-wrap gap-2">
                {roster.map((pupil) => (
                  <div key={pupil.id} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2">
                    <span className="text-sm font-semibold">{pupil.firstName}</span>
                    <button onClick={() => archivePupil(pupil.id)} className="text-slate-400 hover:text-red-600">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        )}
      </main>
    </div>
  );
}
