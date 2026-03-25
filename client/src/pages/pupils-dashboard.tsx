import { useMemo, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpDown,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock3,
  LayoutGrid,
  MessageSquare,
  Search,
  Sparkles,
  StickyNote,
  UserRound,
  Users,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { GroupPlanGroupKey } from "@shared/schema";
import type { PupilSnapshotWindow, PupilsDashboardPupilTile, PupilsDashboardQcBand } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePupilsDashboard } from "@/hooks/use-pupils-dashboard";
import { EMOTIONS } from "@/modules/checkin/constants";
import { cn } from "@/lib/utils";

const OBS = { bg: "#FFF3E6", text: "#9A3412", border: "#FCD8A8", accent: "#F59E0B" } as const;
const QC = { bg: "#EEF4FF", text: "#1D4ED8", border: "#C7D6FF", accent: "#7C9CF5" } as const;
const CHK = { bg: "#FFEAF4", text: "#9D174D", border: "#FBCFE8", accent: "#F472B6" } as const;
const GG = { bg: "#E9FFF4", text: "#047857", border: "#A7F3D0", accent: "#34D399" } as const;
const ATTN = { bg: "#FFF1F2", text: "#9F1239", border: "#FECDD3", accent: "#FB7185" } as const;

const WINDOW_OPTS: { id: PupilSnapshotWindow; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "recent", label: "Recent" },
];

const GROUP_PILL: Record<GroupPlanGroupKey, { bg: string; text: string; label: string }> = {
  support: { bg: "#FFE4E6", text: "#BE123C", label: "Support" },
  core: { bg: "#E0E7FF", text: "#4338CA", label: "Core" },
  challenge: { bg: "#DCFCE7", text: "#047857", label: "Challenge" },
};

const QC_BAND_LABEL: Record<PupilsDashboardQcBand, string> = {
  secure: "Secure",
  nearlyThere: "Nearly there",
  needsSupport: "Needs support",
};

const QC_BAND_COLOR: Record<PupilsDashboardQcBand, string> = {
  secure: "#34D399",
  nearlyThere: "#FBBF24",
  needsSupport: "#FB7185",
};

const AVATARS = [
  { bg: "#FFE4D6", fg: "#9A3412", ring: "#FDBA74" },
  { bg: "#E0F2FE", fg: "#0C4A6E", ring: "#7DD3FC" },
  { bg: "#D1FAE5", fg: "#065F46", ring: "#6EE7B7" },
  { bg: "#EDE9FE", fg: "#5B21B6", ring: "#C4B5FD" },
  { bg: "#FEF3C7", fg: "#92400E", ring: "#FCD34D" },
  { bg: "#FCE7F3", fg: "#9D174D", ring: "#F9A8D4" },
] as const;

const TOOLTIP = {
  background: "rgba(255,255,255,0.96)",
  border: "1px solid rgba(148,163,184,0.18)",
  borderRadius: 12,
  color: "#334155",
  fontSize: 12,
};

type SortMode = "attention" | "recent" | "az";
type FilterChip = "needsSupport" | "noNotes" | "hasCheckin" | "supportGroup" | "challengeGroup";

function avatarStyle(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i) * (i + 1)) % AVATARS.length;
  return AVATARS[hash] ?? AVATARS[0];
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0]!}${parts[1]![0]!}`.toUpperCase();
  return (parts[0] ?? "?").slice(0, 2).toUpperCase();
}

function emotionMeta(key: string | null | undefined) {
  const match = EMOTIONS.find((emotion) => emotion.key === key);
  return {
    label: match?.label ?? "Check-in",
    childLabel: match?.childLabel ?? "Feeling update",
    category: match?.category ?? "flat",
    border: match?.border ?? CHK.accent,
  };
}

function pupilAttentionState(pupil: PupilsDashboardPupilTile) {
  const emotion = emotionMeta(pupil.latestCheckin?.emotionKey);
  let score = 0;
  if (pupil.latestQuickCheck?.band === "needsSupport") score += 5;
  else if (pupil.latestQuickCheck?.band === "nearlyThere") score += 2;
  if (emotion.category === "concern") score += 3;
  if (emotion.category === "flat") score += 1;
  if (pupil.noteCount > 0) score += Math.min(pupil.noteCount, 3);
  if (pupil.latestGroup?.groupKey === "support") score += 2;
  if (pupil.latestQuickCheck?.band === "needsSupport") return { label: "Needs support", hint: pupil.latestQuickCheck.label, tone: ATTN, score };
  if (emotion.category === "concern") return { label: "Check in soon", hint: `${emotion.label} was the latest feeling shared.`, tone: CHK, score };
  if (pupil.noteCount > 0) return { label: "Notes to review", hint: `${pupil.noteCount} recent ${pupil.noteCount === 1 ? "note" : "notes"} logged.`, tone: OBS, score };
  if (pupil.latestGroup?.groupKey === "support") return { label: "Support group", hint: "Currently placed in a support group.", tone: GG, score };
  return { label: "Steady today", hint: "Nothing urgent is flagged right now.", tone: QC, score };
}

function activityRecency(pupil: PupilsDashboardPupilTile) {
  const times = [pupil.lastNoteAt, pupil.latestQuickCheck?.at, pupil.latestCheckin?.at, pupil.latestGroup?.planUpdatedAt]
    .filter(Boolean)
    .map((value) => new Date(value as string | Date).getTime());
  return times.length ? Math.max(...times) : 0;
}

function categorizeEmotion(category: string | null | undefined) {
  if (category === "positive") return "Positive";
  if (category === "concern") return "Concern";
  return "Flat";
}

function fmtWhen(value: string | Date | null | undefined) {
  if (!value) return "No recent update";
  try {
    return format(new Date(value), "EEE d MMM, HH:mm");
  } catch {
    return "No recent update";
  }
}

function fmtChartDate(value: string) {
  try {
    return format(new Date(value + (value.length <= 10 ? "T12:00:00" : "")), "d MMM");
  } catch {
    return value;
  }
}

export default function PupilsDashboardPage() {
  const reduceMotion = useReducedMotion() ?? false;
  const [window, setWindow] = useState<PupilSnapshotWindow>("week");
  const { data, isLoading, isError, refetch } = usePupilsDashboard(window);
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<Set<FilterChip>>(new Set());
  const [sort, setSort] = useState<SortMode>("attention");

  const filteredPupils = useMemo(() => {
    if (!data?.pupils) return [];
    let rows = [...data.pupils];
    const query = search.trim().toLowerCase();
    if (query) rows = rows.filter((pupil) => pupil.firstName.toLowerCase().includes(query));
    for (const chip of chips) {
      if (chip === "needsSupport") rows = rows.filter((pupil) => pupil.latestQuickCheck?.band === "needsSupport");
      if (chip === "noNotes") rows = rows.filter((pupil) => pupil.noteCount === 0);
      if (chip === "hasCheckin") rows = rows.filter((pupil) => pupil.latestCheckin != null);
      if (chip === "supportGroup") rows = rows.filter((pupil) => pupil.latestGroup?.groupKey === "support");
      if (chip === "challengeGroup") rows = rows.filter((pupil) => pupil.latestGroup?.groupKey === "challenge");
    }
    if (sort === "az") rows.sort((a, b) => a.firstName.localeCompare(b.firstName));
    else if (sort === "recent") rows.sort((a, b) => activityRecency(b) - activityRecency(a));
    else rows.sort((a, b) => pupilAttentionState(b).score - pupilAttentionState(a).score || activityRecency(b) - activityRecency(a));
    return rows;
  }, [chips, data?.pupils, search, sort]);

  const priorityPupils = useMemo(
    () => filteredPupils.map((pupil) => ({ pupil, attention: pupilAttentionState(pupil) })).filter((row) => row.attention.score > 0).slice(0, 5),
    [filteredPupils],
  );

  const quickCheckData = useMemo(() => (data?.charts.quickChecksOverTime ?? []).map((row) => ({ ...row, label: fmtChartDate(row.date) })), [data?.charts.quickChecksOverTime]);
  const checkinsData = useMemo(() => (data?.charts.checkinsByDay ?? []).map((row) => ({ ...row, label: fmtChartDate(row.date) })), [data?.charts.checkinsByDay]);
  const notesData = useMemo(() => (data?.charts.observationsByArea ?? []).slice(0, 4), [data?.charts.observationsByArea]);
  const groupsData = useMemo(() => (data?.charts.guidedGroupDistribution ?? []).filter((row) => row.count > 0), [data?.charts.guidedGroupDistribution]);
  const emotionMixData = useMemo(() => {
    const counts = { Positive: 0, Flat: 0, Concern: 0 };
    for (const pupil of data?.pupils ?? []) {
      const emotion = emotionMeta(pupil.latestCheckin?.emotionKey);
      counts[categorizeEmotion(emotion.category)] += 1;
    }
    return [
      { name: "Positive", value: counts.Positive, color: "#34D399" },
      { name: "Flat", value: counts.Flat, color: "#94A3B8" },
      { name: "Concern", value: counts.Concern, color: "#FB7185" },
    ].filter((row) => row.value > 0);
  }, [data?.pupils]);

  if (isLoading) return <div className="min-h-screen bg-[#FFF8FB]" />;
  if (isError || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF8FB] px-4 text-center">
        <div className="rounded-[28px] border border-white/80 bg-white/85 px-8 py-10 shadow-lg">
          <p className="text-lg font-semibold text-slate-800">We could not load the pupils dashboard.</p>
          <Button type="button" className="mt-4" onClick={() => void refetch()}>Try again</Button>
        </div>
      </div>
    );
  }

  const toggleChip = (chip: FilterChip) => {
    setChips((prev) => {
      const next = new Set(prev);
      if (next.has(chip)) next.delete(chip);
      else next.add(chip);
      return next;
    });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFF8FB] text-slate-800">
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none" style={{ background: "radial-gradient(circle at 12% 10%, rgba(251,191,36,0.22), transparent 24%), radial-gradient(circle at 82% 8%, rgba(244,114,182,0.18), transparent 23%), radial-gradient(circle at 84% 88%, rgba(52,211,153,0.16), transparent 24%), linear-gradient(180deg, #FFF9FC 0%, #FFF8F1 45%, #F7FFFE 100%)" }} />
      <div className="relative mx-auto max-w-[1560px] px-4 py-8 sm:px-6 xl:px-8">
        <motion.section initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.28 }} className="rounded-[34px] border border-white/80 bg-white/85 p-5 shadow-[0_35px_90px_-48px_rgba(244,114,182,0.35)] backdrop-blur xl:p-7">
          <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-[18px] text-white shadow-lg" style={{ background: "linear-gradient(145deg, #8B5CF6 0%, #F472B6 52%, #FBBF24 100%)" }}><LayoutGrid className="h-6 w-6" /></div>
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-pink-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-pink-600"><Sparkles className="h-3.5 w-3.5" />Class overview</div>
                    <h1 className="mt-3 text-[28px] font-black tracking-[-0.04em] text-slate-900 md:text-[34px]">Pupils dashboard</h1>
                    <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-600">A bright, teacher-first view of who needs you today, what each child has shared lately, and where to tap next.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" className="rounded-full border-pink-100 bg-white text-slate-700 hover:bg-pink-50" asChild><Link href="/class-setup">Open class setup</Link></Button>
                  <Button type="button" className="rounded-full bg-pink-500 text-white hover:bg-pink-400" asChild><Link href="/observations">Add observation</Link></Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_repeat(4,minmax(0,0.8fr))]">
                <Panel tone={ATTN} className="p-5">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-500"><Zap className="h-3.5 w-3.5" />Today&apos;s focus</div>
                  <div className="mt-4 flex items-end gap-3">
                    <span className="text-[40px] font-black leading-none tracking-[-0.06em] text-slate-900">{data.pupils.filter((pupil) => pupilAttentionState(pupil).score > 0).length}</span>
                    <span className="pb-1 text-sm font-semibold text-slate-600">children need a closer look</span>
                  </div>
                </Panel>
                <StatCard tone={CHK} label="Check-ins" value={data.summary.checkinsLoggedCount} hint="Logged this period" icon={<MessageSquare className="h-4 w-4" />} />
                <StatCard tone={OBS} label="Notes" value={data.summary.pupilsWithNotesCount} hint="Children with notes" icon={<StickyNote className="h-4 w-4" />} />
                <StatCard tone={GG} label="Support group" value={data.summary.pupilsInSupportGroupCount} hint="Guided groups" icon={<CheckCircle2 className="h-4 w-4" />} />
                <StatCard tone={QC} label="On register" value={data.summary.activePupilsCount} hint={`${data.summary.totalPupilLinkedNotes} linked notes`} icon={<Users className="h-4 w-4" />} />
              </div>
            </div>

            <Panel tone={CHK} className="p-4">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
                <div><Label>Period</Label><div className="mt-2 flex flex-wrap gap-2">{WINDOW_OPTS.map((opt) => <button key={opt.id} type="button" onClick={() => setWindow(opt.id)} className={cn("rounded-full px-4 py-2 text-sm font-semibold", window === opt.id ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-pink-100 hover:bg-pink-50")}>{opt.label}</button>)}</div></div>
                <div><Label>Search</Label><div className="relative mt-2"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by first name..." className="h-11 rounded-full border-pink-100 bg-white pl-10 text-slate-800 placeholder:text-slate-400 focus-visible:ring-pink-300" /></div></div>
                <div><Label>Filter</Label><div className="mt-2 flex flex-wrap gap-2"><Chip active={chips.has("needsSupport")} onClick={() => toggleChip("needsSupport")} label="Needs support" /><Chip active={chips.has("noNotes")} onClick={() => toggleChip("noNotes")} label="No recent notes" /><Chip active={chips.has("hasCheckin")} onClick={() => toggleChip("hasCheckin")} label="Has check-in" /><Chip active={chips.has("supportGroup")} onClick={() => toggleChip("supportGroup")} label="Support group" /><Chip active={chips.has("challengeGroup")} onClick={() => toggleChip("challengeGroup")} label="Challenge group" /></div></div>
                <div><Label>Sort</Label><div className="mt-2 flex flex-wrap gap-2"><Chip active={sort === "attention"} onClick={() => setSort("attention")} label="Needs attention" /><Chip active={sort === "recent"} onClick={() => setSort("recent")} label="Recent activity" /><Chip active={sort === "az"} onClick={() => setSort("az")} label="A-Z" icon={<ArrowUpDown className="h-3.5 w-3.5" />} /></div></div>
              </div>
            </Panel>
          </div>
        </motion.section>

        <AnimatePresence mode="wait">
          <motion.div key={window} initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={{ duration: reduceMotion ? 0 : 0.18 }} className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-[26px] font-black tracking-[-0.04em] text-slate-900">Your class</h2><p className="mt-1 text-sm text-slate-600">{filteredPupils.length} pupils shown. The most important updates stay visible first.</p></div>
                <div className="rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-slate-600 ring-1 ring-white/70">{sort === "attention" ? "Sorted by attention" : sort === "recent" ? "Sorted by recent activity" : "Sorted A-Z"}</div>
              </div>
              {filteredPupils.length === 0 ? <Panel tone={ATTN} className="p-12 text-center"><p className="text-lg font-semibold text-slate-800">No pupils match these filters yet.</p></Panel> : <div className="grid auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5">{filteredPupils.map((pupil) => <PupilCard key={pupil.id} pupil={pupil} snapshotWindow={window} />)}</div>}
            </section>

            <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
              <Panel tone={ATTN} className="p-4">
                <PanelTitle icon={<Zap className="h-4 w-4" />}>Needs attention now</PanelTitle>
                <div className="mt-4 space-y-3">{priorityPupils.length ? priorityPupils.map(({ pupil, attention }) => <PriorityRow key={pupil.id} pupil={pupil} attention={attention} window={window} />) : <p className="rounded-2xl bg-white/70 px-4 py-6 text-sm text-slate-500">Everything looks settled right now.</p>}</div>
              </Panel>
              <Panel tone={QC} className="p-4">
                <PanelTitle icon={<BarChart3 className="h-4 w-4" />}>Check-in rhythm</PanelTitle>
                <div className="mt-4">
                  {checkinsData.length ? (
                    <ResponsiveContainer width="100%" height={190}>
                      <AreaChart data={checkinsData}>
                        <defs>
                          <linearGradient id="checkinFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#F472B6" stopOpacity={0.55} />
                            <stop offset="95%" stopColor="#F472B6" stopOpacity={0.08} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="4 4" stroke="rgba(148,163,184,0.18)" vertical={false} />
                        <XAxis dataKey="label" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                        <Tooltip contentStyle={TOOLTIP} />
                        <Area type="monotone" dataKey="count" stroke={CHK.accent} strokeWidth={3} fill="url(#checkinFill)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyMini message="No check-ins yet." />
                  )}
                </div>
              </Panel>

              <Panel tone={CHK} className="p-4">
                <PanelTitle icon={<MessageSquare className="h-4 w-4" />}>Mood mix</PanelTitle>
                <div className="mt-4">
                  {emotionMixData.length ? (
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={emotionMixData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={38} outerRadius={60} paddingAngle={4}>
                          {emotionMixData.map((entry) => <Cell key={entry.name} fill={entry.color} stroke="white" strokeWidth={2} />)}
                        </Pie>
                        <Tooltip contentStyle={TOOLTIP} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyMini message="No recent check-in emotions yet." />
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {emotionMixData.map((row) => (
                    <span key={row.name} className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-white/70">
                      {row.name} {row.value}
                    </span>
                  ))}
                </div>
              </Panel>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
                <Panel tone={GG} className="p-4">
                  <PanelTitle icon={<BookOpen className="h-4 w-4" />}>Notes + groups</PanelTitle>
                  <div className="mt-4 grid gap-3">
                    {notesData.length ? (
                      <ResponsiveContainer width="100%" height={110}>
                        <BarChart data={notesData} layout="vertical">
                          <CartesianGrid strokeDasharray="4 4" stroke="rgba(148,163,184,0.14)" horizontal={false} />
                          <XAxis type="number" tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                          <YAxis type="category" dataKey="area" width={70} tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={TOOLTIP} />
                          <Bar dataKey="count" fill={OBS.accent} radius={[0, 6, 6, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <EmptyMini message="No note data yet." />
                    )}
                    {groupsData.length ? (
                      <ResponsiveContainer width="100%" height={130}>
                        <PieChart>
                          <Pie data={groupsData} dataKey="count" nameKey="groupKey" cx="50%" cy="50%" innerRadius={28} outerRadius={50}>
                            {groupsData.map((entry) => (
                              <Cell key={entry.groupKey} fill={entry.groupKey === "support" ? "#FB7185" : entry.groupKey === "core" ? "#818CF8" : "#34D399"} stroke="white" strokeWidth={2} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={TOOLTIP} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <EmptyMini message="No groups yet." />
                    )}
                  </div>
                </Panel>
              </div>
            </aside>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Panel({ tone, className, children }: { tone: typeof OBS; className?: string; children: ReactNode }) {
  return <div className={cn("rounded-[28px] border bg-white/88 shadow-[0_24px_60px_-40px_rgba(15,23,42,0.24)]", className)} style={{ borderColor: tone.border, background: `linear-gradient(160deg, ${tone.bg} 0%, rgba(255,255,255,0.96) 100%)` }}>{children}</div>;
}

function Label({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{children}</p>;
}

function Chip({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon?: ReactNode }) {
  return <button type="button" onClick={onClick} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold", active ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-pink-100 hover:bg-pink-50")}>{icon}{label}</button>;
}

function StatCard({ tone, label, value, hint, icon }: { tone: typeof OBS; label: string; value: number; hint: string; icon: ReactNode }) {
  return <Panel tone={tone} className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: tone.text }}>{label}</p><p className="mt-3 text-[30px] font-black leading-none tracking-[-0.05em] text-slate-900">{value}</p><p className="mt-2 text-xs text-slate-500">{hint}</p></div><span className="flex h-10 w-10 items-center justify-center rounded-2xl" style={{ backgroundColor: tone.bg, color: tone.text }}>{icon}</span></div></Panel>;
}

function PanelTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <div className="flex items-center gap-2 text-[16px] font-black tracking-[-0.03em] text-slate-900">{icon}{children}</div>;
}

function EmptyMini({ message }: { message: string }) {
  return <div className="rounded-2xl bg-white/70 px-4 py-5 text-sm text-slate-500">{message}</div>;
}

function PriorityRow({ pupil, attention, window }: { pupil: PupilsDashboardPupilTile; attention: ReturnType<typeof pupilAttentionState>; window: PupilSnapshotWindow }) {
  const href = `/pupils/${encodeURIComponent(pupil.id)}?window=${encodeURIComponent(window)}`;
  const avatar = avatarStyle(pupil.firstName);
  return (
    <Link href={href}>
      <a className="block rounded-[22px] border bg-white/92 p-3.5 shadow-sm" style={{ borderColor: attention.tone.border }}>
        <div className="flex gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold" style={{ backgroundColor: avatar.bg, color: avatar.fg, boxShadow: `0 0 0 2px ${avatar.ring}` }}>{initials(pupil.firstName)}</div>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="truncate text-sm font-bold text-slate-900">{pupil.firstName}</p><span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]" style={{ backgroundColor: attention.tone.bg, color: attention.tone.text }}>{attention.label}</span></div><p className="mt-1 text-[12px] leading-relaxed text-slate-600">{attention.hint}</p><div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500"><Clock3 className="h-3.5 w-3.5" />{fmtWhen(pupil.latestCheckin?.at ?? pupil.latestQuickCheck?.at ?? pupil.lastNoteAt)}</div></div>
        </div>
      </a>
    </Link>
  );
}

function PupilCard({ pupil, snapshotWindow }: { pupil: PupilsDashboardPupilTile; snapshotWindow: PupilSnapshotWindow }) {
  const [, navigate] = useLocation();
  const avatar = avatarStyle(pupil.firstName);
  const attention = pupilAttentionState(pupil);
  const emotion = emotionMeta(pupil.latestCheckin?.emotionKey);
  const href = `/pupils/${encodeURIComponent(pupil.id)}?window=${encodeURIComponent(snapshotWindow)}`;
  return (
    <motion.article whileHover={{ y: -3, scale: 1.01 }} className="flex h-full flex-col rounded-[28px] border border-white/80 bg-white/90 p-5 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.22)]" style={{ background: `linear-gradient(160deg, ${attention.tone.bg} 0%, rgba(255,255,255,0.98) 40%, rgba(255,255,255,0.94) 100%)` }}>
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em]" style={{ backgroundColor: attention.tone.bg, color: attention.tone.text }}>{attention.label}</span>
        {pupil.noteCount > 0 ? <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-pink-100">{pupil.noteCount} {pupil.noteCount === 1 ? "note" : "notes"}</span> : null}
      </div>
      <div className="mt-4 flex gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-[22px] text-lg font-black" style={{ background: `linear-gradient(145deg, ${avatar.bg} 0%, white 100%)`, color: avatar.fg, boxShadow: `0 0 0 3px ${avatar.ring}55` }}>{initials(pupil.firstName)}</div>
        <div className="min-w-0"><h3 className="truncate text-[19px] font-black tracking-[-0.04em] text-slate-900">{pupil.firstName}</h3><p className="mt-1 text-sm leading-relaxed text-slate-600">{attention.hint}</p><div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] text-slate-500 ring-1 ring-white/90"><Clock3 className="h-3.5 w-3.5" />{fmtWhen(pupil.latestCheckin?.at ?? pupil.latestQuickCheck?.at ?? pupil.lastNoteAt)}</div></div>
      </div>
      <div className="mt-5 grid gap-2">
        <CardRow label="Quick Check" value={pupil.latestQuickCheck ? QC_BAND_LABEL[pupil.latestQuickCheck.band] : "No recent result"} accent={pupil.latestQuickCheck ? QC_BAND_COLOR[pupil.latestQuickCheck.band] : QC.accent} />
        <CardRow label="Check-in" value={pupil.latestCheckin ? `${emotion.label} - ${emotion.childLabel}` : "No recent check-in"} accent={pupil.latestCheckin ? emotion.border : CHK.accent} />
        <CardRow label="Group" value={pupil.latestGroup ? GROUP_PILL[pupil.latestGroup.groupKey]?.label ?? pupil.latestGroup.groupLabel : "No current group"} accent={pupil.latestGroup ? GROUP_PILL[pupil.latestGroup.groupKey]?.text ?? GG.accent : GG.accent} />
      </div>
      <div className="mt-auto pt-5">
        <a href={href} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800" onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return; event.preventDefault(); navigate(href); }}>
          <UserRound className="h-4 w-4" />Open snapshot
        </a>
      </div>
    </motion.article>
  );
}

function CardRow({ label, value, accent }: { label: string; value: string; accent: string }) {
  return <div className="rounded-[18px] bg-white/88 px-3 py-2.5 ring-1 ring-white/80"><div className="flex gap-2"><span className="mt-1 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} /><div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</p><p className="mt-1 text-[13px] font-semibold leading-relaxed text-slate-700">{value}</p></div></div></div>;
}
