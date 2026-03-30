import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useSpring } from "framer-motion";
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
  TrendingUp,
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
  Line,
  LineChart,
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

type ChipPalette = { bg: string; text: string; border: string; accent: string };
const OBS: ChipPalette = { bg: "#FFF3E6", text: "#9A3412", border: "#FCD8A8", accent: "#F59E0B" };
const QC: ChipPalette = { bg: "#EEF4FF", text: "#1D4ED8", border: "#C7D6FF", accent: "#7C9CF5" };
const CHK: ChipPalette = { bg: "#FFEAF4", text: "#9D174D", border: "#FBCFE8", accent: "#F472B6" };
const GG: ChipPalette = { bg: "#E9FFF4", text: "#047857", border: "#A7F3D0", accent: "#34D399" };
const ATTN: ChipPalette = { bg: "#FFF1F2", text: "#9F1239", border: "#FECDD3", accent: "#FB7185" };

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
  const match = EMOTIONS.find((e) => e.key === key);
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
    .map((v) => new Date(v as string | Date).getTime());
  return times.length ? Math.max(...times) : 0;
}

function categorizeEmotion(category: string | null | undefined) {
  if (category === "positive") return "Positive";
  if (category === "concern") return "Concern";
  return "Flat";
}

function fmtWhen(value: string | Date | null | undefined) {
  if (!value) return "No recent update";
  try { return format(new Date(value), "EEE d MMM, HH:mm"); }
  catch { return "No recent update"; }
}

function fmtChartDate(value: string) {
  try { return format(new Date(value + (value.length <= 10 ? "T12:00:00" : "")), "d MMM"); }
  catch { return value; }
}

// ─── Animated count-up hook ────────────────────────────────────────────────

function useCountUp(target: number, reduceMotion: boolean): number {
  const spring = useSpring(0, { stiffness: 60, damping: 18, mass: 0.8 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (reduceMotion) { setDisplay(target); return; }
    spring.set(target);
  }, [target, reduceMotion, spring]);

  useMotionValueEvent(spring, "change", (latest) => {
    if (!reduceMotion) setDisplay(Math.round(latest));
  });

  return reduceMotion ? target : display;
}

// ─── Shared components ─────────────────────────────────────────────────────

function GlassTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ color: string; name: string; value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "rgba(255,255,255,0.94)", backdropFilter: "blur(12px)", borderRadius: 14, border: "1px solid rgba(148,163,184,0.15)", padding: "10px 14px", boxShadow: "0 8px 32px -8px rgba(15,23,42,0.14)" }}>
      {label && <p className="mb-1.5 text-[11px] font-semibold text-slate-500">{label}</p>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-[13px] font-semibold text-slate-800">{entry.name}: {entry.value}</span>
        </div>
      ))}
    </div>
  );
}

function AvatarRing({ name, size = "md", attentionScore, reduceMotion, colorOverride }: { name: string; size?: "sm" | "md" | "lg"; attentionScore: number; reduceMotion: boolean; colorOverride?: string }) {
  const dims = { sm: 44, md: 64, lg: 96 };
  const px = dims[size];
  const sw = size === "lg" ? 4 : 3;
  const r = px / 2 - sw / 2 - 2;
  const circumference = 2 * Math.PI * r;
  const fill = colorOverride ? 1 : Math.min(attentionScore / 8, 1);
  const targetOffset = circumference * (1 - fill);
  const ringColor = colorOverride ?? (attentionScore === 0 ? "#34D399" : attentionScore <= 3 ? "#FBBF24" : "#FB7185");
  const avatar = avatarStyle(name);
  const inset = sw + 3;
  const innerPx = px - inset * 2;
  const fz = size === "lg" ? 22 : size === "md" ? 14 : 10;

  return (
    <div className="relative shrink-0" style={{ width: px, height: px }}>
      <svg className="absolute inset-0" width={px} height={px}>
        <g transform={`rotate(-90, ${px / 2}, ${px / 2})`}>
          <circle cx={px / 2} cy={px / 2} r={r} fill="none" stroke="rgba(148,163,184,0.15)" strokeWidth={sw} />
          <motion.circle
            cx={px / 2} cy={px / 2} r={r}
            fill="none" stroke={ringColor} strokeWidth={sw} strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={reduceMotion ? { duration: 0 } : { duration: 1.2, ease: [0.34, 1.56, 0.64, 1], delay: 0.3 }}
          />
        </g>
      </svg>
      <div
        className="absolute flex items-center justify-center rounded-full font-black"
        style={{ top: inset, left: inset, width: innerPx, height: innerPx, background: `linear-gradient(145deg, ${avatar.bg} 0%, white 100%)`, color: avatar.fg, fontSize: fz, boxShadow: `0 0 0 2px ${avatar.ring}55` }}
      >
        {initials(name)}
      </div>
    </div>
  );
}

function Panel({ tone, className, children }: { tone: typeof OBS; className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-[28px] border shadow-[0_24px_60px_-40px_rgba(15,23,42,0.24)]", className)} style={{ borderColor: tone.border, background: `linear-gradient(160deg, ${tone.bg} 0%, rgba(255,255,255,0.96) 100%)` }}>
      {children}
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{children}</p>;
}

function Chip({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors", active ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-pink-100 hover:bg-pink-50")}>
      {icon}{label}
    </button>
  );
}

function PanelTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <div className="flex items-center gap-2 text-[16px] font-black tracking-[-0.03em] text-slate-900">{icon}{children}</div>;
}

function EmptyMini({ message }: { message: string }) {
  return <div className="rounded-2xl bg-white/70 px-4 py-5 text-sm text-slate-500">{message}</div>;
}

// ─── Animated stat card with sparkline ────────────────────────────────────

function AnimatedStatCard({ tone, label, value, hint, icon, sparkData }: { tone: typeof OBS; label: string; value: number; hint: string; icon: ReactNode; sparkData: Array<{ v: number }> }) {
  const reduceMotion = useReducedMotion() ?? false;
  const count = useCountUp(value, reduceMotion);
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="rounded-[28px] border p-4 shadow-[0_24px_60px_-40px_rgba(15,23,42,0.24)] transition-shadow duration-200 hover:shadow-[0_28px_60px_-20px_rgba(15,23,42,0.18)]"
      style={{ borderColor: tone.border, background: `linear-gradient(160deg, ${tone.bg} 0%, rgba(255,255,255,0.96) 100%)` }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: tone.text }}>{label}</p>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: tone.bg, color: tone.text, boxShadow: `0 0 0 6px ${tone.bg}, 0 0 14px ${tone.accent}44` }}>
          {icon}
        </span>
      </div>
      <p className="mt-2 text-[36px] font-black leading-none tracking-[-0.06em] text-slate-900">{count}</p>
      <p className="mt-2 text-xs text-slate-500">{hint}</p>
      {sparkData.length > 1 && (
        <div className="mt-3 -mx-1">
          <ResponsiveContainer width="100%" height={32}>
            <LineChart data={sparkData}>
              <Line type="monotone" dataKey="v" strokeWidth={2} stroke={tone.accent} dot={false} isAnimationActive={!reduceMotion} animationDuration={800} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
}

// ─── Card variants for stagger ────────────────────────────────────────────

const cardVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 280, damping: 28 } },
};

// ─── Main page ─────────────────────────────────────────────────────────────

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
    if (query) rows = rows.filter((p) => p.firstName.toLowerCase().includes(query));
    for (const chip of Array.from(chips)) {
      if (chip === "needsSupport") rows = rows.filter((p) => p.latestQuickCheck?.band === "needsSupport");
      if (chip === "noNotes") rows = rows.filter((p) => p.noteCount === 0);
      if (chip === "hasCheckin") rows = rows.filter((p) => p.latestCheckin != null);
      if (chip === "supportGroup") rows = rows.filter((p) => p.latestGroup?.groupKey === "support");
      if (chip === "challengeGroup") rows = rows.filter((p) => p.latestGroup?.groupKey === "challenge");
    }
    if (sort === "az") rows.sort((a, b) => a.firstName.localeCompare(b.firstName));
    else if (sort === "recent") rows.sort((a, b) => activityRecency(b) - activityRecency(a));
    else rows.sort((a, b) => pupilAttentionState(b).score - pupilAttentionState(a).score || activityRecency(b) - activityRecency(a));
    return rows;
  }, [chips, data?.pupils, search, sort]);

  const priorityPupils = useMemo(
    () => filteredPupils.map((p) => ({ pupil: p, attention: pupilAttentionState(p) })).filter((r) => r.attention.score > 0).slice(0, 5),
    [filteredPupils],
  );

  const quickCheckData = useMemo(() => (data?.charts.quickChecksOverTime ?? []).map((r) => ({ ...r, label: fmtChartDate(r.date) })), [data?.charts.quickChecksOverTime]);
  const checkinsData = useMemo(() => (data?.charts.checkinsByDay ?? []).map((r) => ({ ...r, label: fmtChartDate(r.date) })), [data?.charts.checkinsByDay]);
  const notesData = useMemo(() => (data?.charts.observationsByArea ?? []).slice(0, 5), [data?.charts.observationsByArea]);
  const groupsData = useMemo(() => (data?.charts.guidedGroupDistribution ?? []).filter((r) => r.count > 0), [data?.charts.guidedGroupDistribution]);
  const emotionMixData = useMemo(() => {
    const counts = { Positive: 0, Flat: 0, Concern: 0 };
    for (const p of data?.pupils ?? []) {
      const e = emotionMeta(p.latestCheckin?.emotionKey);
      counts[categorizeEmotion(e.category)] += 1;
    }
    return [
      { name: "Positive", value: counts.Positive, color: "#34D399" },
      { name: "Flat", value: counts.Flat, color: "#94A3B8" },
      { name: "Concern", value: counts.Concern, color: "#FB7185" },
    ].filter((r) => r.value > 0);
  }, [data?.pupils]);

  const checkinsSparkData = useMemo(() => checkinsData.map((d) => ({ v: d.count })), [checkinsData]);
  const notesSparkData = useMemo(() => notesData.map((d) => ({ v: d.count })), [notesData]);
  const groupsSparkData = useMemo(() => groupsData.map((d) => ({ v: d.count })), [groupsData]);
  const positiveCount = emotionMixData.find((e) => e.name === "Positive")?.value ?? 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FFF8FB]">
        <div className="mx-auto max-w-[1560px] px-4 py-8 sm:px-6 xl:px-8">
          <div className="rounded-[34px] border border-white/80 bg-white/85 p-7 shadow-[0_35px_90px_-48px_rgba(244,114,182,0.35)]">
            <div className="h-8 w-64 animate-pulse rounded-full bg-slate-100" />
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="rounded-[28px] border border-slate-100 bg-white/90 p-4">
                  <div className="h-3 w-20 animate-pulse rounded-full bg-slate-100" />
                  <div className="mt-4 h-9 w-12 animate-pulse rounded-lg bg-slate-100" />
                  <div className="mt-3 h-2.5 w-24 animate-pulse rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-[28px] border border-slate-100 bg-white/90 p-5">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 animate-pulse rounded-full bg-slate-100" />
                  <div className="space-y-2">
                    <div className="h-5 w-24 animate-pulse rounded-full bg-slate-100" />
                    <div className="h-4 w-32 animate-pulse rounded-full bg-slate-100" />
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {Array.from({ length: 3 }).map((_, j) => <div key={j} className="h-10 animate-pulse rounded-[18px] bg-slate-100" />)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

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
    setChips((prev) => { const next = new Set(prev); if (next.has(chip)) next.delete(chip); else next.add(chip); return next; });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFF8FB] text-slate-800">
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none" style={{ background: "radial-gradient(circle at 12% 10%, rgba(251,191,36,0.22), transparent 24%), radial-gradient(circle at 82% 8%, rgba(244,114,182,0.18), transparent 23%), radial-gradient(circle at 84% 88%, rgba(52,211,153,0.16), transparent 24%), linear-gradient(180deg, #FFF9FC 0%, #FFF8F1 45%, #F7FFFE 100%)" }} />
      <div className="relative mx-auto max-w-[1560px] px-4 py-8 sm:px-6 xl:px-8">

        {/* ── Header ── */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.28 }}
          className="rounded-[34px] border border-white/80 bg-white/85 p-5 shadow-[0_35px_90px_-48px_rgba(244,114,182,0.35)] backdrop-blur xl:p-7"
        >
          <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-[18px] text-white shadow-lg" style={{ background: "linear-gradient(145deg, #8B5CF6 0%, #F472B6 52%, #FBBF24 100%)" }}>
                    <LayoutGrid className="h-6 w-6" />
                  </div>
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

              {/* Animated stat cards */}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_repeat(4,minmax(0,0.8fr))]">
                <Panel tone={ATTN} className="p-5">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-500"><Zap className="h-3.5 w-3.5" />Today&apos;s focus</div>
                  <div className="mt-4 flex items-end gap-3">
                    <span className="text-[40px] font-black leading-none tracking-[-0.06em] text-slate-900">{data.pupils.filter((p) => pupilAttentionState(p).score > 0).length}</span>
                    <span className="pb-1 text-sm font-semibold text-slate-600">children need a closer look</span>
                  </div>
                </Panel>
                <AnimatedStatCard tone={CHK} label="Check-ins" value={data.summary.checkinsLoggedCount} hint="Logged this period" icon={<MessageSquare className="h-4 w-4" />} sparkData={checkinsSparkData} />
                <AnimatedStatCard tone={OBS} label="Notes" value={data.summary.pupilsWithNotesCount} hint="Children with notes" icon={<StickyNote className="h-4 w-4" />} sparkData={notesSparkData} />
                <AnimatedStatCard tone={GG} label="Support group" value={data.summary.pupilsInSupportGroupCount} hint="In guided groups" icon={<CheckCircle2 className="h-4 w-4" />} sparkData={groupsSparkData} />
                <AnimatedStatCard tone={QC} label="On register" value={data.summary.activePupilsCount} hint={`${data.summary.totalPupilLinkedNotes} linked notes`} icon={<Users className="h-4 w-4" />} sparkData={[]} />
              </div>
            </div>

            {/* Filters */}
            <Panel tone={CHK} className="p-4">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
                <div>
                  <Label>Period</Label>
                  <div className="relative mt-2 flex rounded-full bg-slate-100/80 p-1">
                    {WINDOW_OPTS.map((opt) => (
                      <button key={opt.id} type="button" onClick={() => setWindow(opt.id)} className="relative z-10 flex-1 px-3 py-2 text-sm font-semibold">
                        {window === opt.id && (
                          <motion.div layoutId="dash-window-pill" className="absolute inset-0 -z-10 rounded-full bg-slate-900" transition={{ type: "spring", stiffness: 350, damping: 30 }} />
                        )}
                        <span className={window === opt.id ? "text-white" : "text-slate-600"}>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>Search</Label>
                  <div className="relative mt-2">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by first name..." className="h-11 rounded-full border-pink-100 bg-white pl-10 text-slate-800 placeholder:text-slate-400 focus-visible:ring-pink-300" />
                  </div>
                </div>
                <div><Label>Filter</Label><div className="mt-2 flex flex-wrap gap-2"><Chip active={chips.has("needsSupport")} onClick={() => toggleChip("needsSupport")} label="Needs support" /><Chip active={chips.has("noNotes")} onClick={() => toggleChip("noNotes")} label="No recent notes" /><Chip active={chips.has("hasCheckin")} onClick={() => toggleChip("hasCheckin")} label="Has check-in" /><Chip active={chips.has("supportGroup")} onClick={() => toggleChip("supportGroup")} label="Support group" /><Chip active={chips.has("challengeGroup")} onClick={() => toggleChip("challengeGroup")} label="Challenge group" /></div></div>
                <div><Label>Sort</Label><div className="mt-2 flex flex-wrap gap-2"><Chip active={sort === "attention"} onClick={() => setSort("attention")} label="Needs attention" /><Chip active={sort === "recent"} onClick={() => setSort("recent")} label="Recent activity" /><Chip active={sort === "az"} onClick={() => setSort("az")} label="A-Z" icon={<ArrowUpDown className="h-3.5 w-3.5" />} /></div></div>
              </div>
            </Panel>
          </div>
        </motion.section>

        {/* ── Main content ── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={window}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]"
          >
            {/* Pupil grid */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[26px] font-black tracking-[-0.04em] text-slate-900">Your class</h2>
                  <p className="mt-1 text-sm text-slate-600">{filteredPupils.length} pupils shown. The most important updates stay visible first.</p>
                </div>
                <div className="rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-slate-600 ring-1 ring-white/70">{sort === "attention" ? "Sorted by attention" : sort === "recent" ? "Sorted by recent activity" : "Sorted A-Z"}</div>
              </div>
              {filteredPupils.length === 0 ? (
                <Panel tone={ATTN} className="p-12 text-center"><p className="text-lg font-semibold text-slate-800">No pupils match these filters yet.</p></Panel>
              ) : (
                <motion.div
                  className="grid auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5"
                  variants={reduceMotion ? {} : { show: { transition: { staggerChildren: 0.04 } } }}
                  initial="hidden"
                  animate="show"
                >
                  {filteredPupils.map((p) => <PupilCard key={p.id} pupil={p} snapshotWindow={window} reduceMotion={reduceMotion} />)}
                </motion.div>
              )}
            </section>

            {/* Sidebar */}
            <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">

              {/* Needs attention */}
              <Panel tone={ATTN} className="p-4">
                <PanelTitle icon={<Zap className="h-4 w-4" />}>Needs attention now</PanelTitle>
                <div className="mt-4 space-y-3">
                  {priorityPupils.length
                    ? priorityPupils.map(({ pupil, attention }, idx) => <PriorityRow key={pupil.id} pupil={pupil} attention={attention} window={window} index={idx} reduceMotion={reduceMotion} />)
                    : <EmptyMini message="Everything looks settled right now." />}
                </div>
              </Panel>

              {/* Check-in rhythm – upgraded */}
              <Panel tone={QC} className="p-4">
                <PanelTitle icon={<BarChart3 className="h-4 w-4" />}>Check-in rhythm</PanelTitle>
                <div className="mt-4">
                  {checkinsData.length ? (
                    <ResponsiveContainer width="100%" height={240}>
                      <AreaChart data={checkinsData} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                        <defs>
                          <linearGradient id="checkinFillDash" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#F472B6" stopOpacity={0.6} />
                            <stop offset="100%" stopColor="#F472B6" stopOpacity={0.04} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                        <XAxis dataKey="label" tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                        <YAxis tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} width={24} />
                        <Tooltip content={<GlassTooltip />} />
                        <Area type="monotone" dataKey="count" stroke="#F472B6" strokeWidth={2.5} fill="url(#checkinFillDash)" dot={false} activeDot={{ r: 5, fill: "#F472B6", stroke: "white", strokeWidth: 2 }} isAnimationActive={!reduceMotion} animationDuration={900} animationEasing="ease-out" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : <EmptyMini message="No check-ins yet." />}
                </div>
              </Panel>

              {/* Mood mix donut – upgraded with central text */}
              <Panel tone={CHK} className="p-4">
                <PanelTitle icon={<MessageSquare className="h-4 w-4" />}>Mood mix</PanelTitle>
                <div className="mt-4">
                  {emotionMixData.length ? (
                    <div className="relative">
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie data={emotionMixData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={58} outerRadius={84} paddingAngle={3} isAnimationActive={!reduceMotion} animationBegin={200} animationDuration={700}>
                            {emotionMixData.map((entry) => <Cell key={entry.name} fill={entry.color} stroke="white" strokeWidth={3} />)}
                          </Pie>
                          <Tooltip content={<GlassTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[26px] font-black leading-none text-slate-900">{positiveCount}</span>
                        <span className="mt-1 text-xs font-semibold text-slate-500">positive</span>
                      </div>
                    </div>
                  ) : <EmptyMini message="No recent check-in emotions yet." />}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {emotionMixData.map((row) => (
                    <div key={row.name} className="rounded-[14px] bg-white/70 p-2 text-center ring-1 ring-white/80">
                      <div className="mx-auto h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.color }} />
                      <p className="mt-1 text-[11px] font-bold text-slate-700">{row.value}</p>
                      <p className="text-[10px] text-slate-500">{row.name}</p>
                    </div>
                  ))}
                </div>
              </Panel>

              {/* Quick check trends – new stacked area chart */}
              <Panel tone={QC} className="p-4">
                <PanelTitle icon={<TrendingUp className="h-4 w-4" />}>Quick check trends</PanelTitle>
                <div className="mt-4">
                  {quickCheckData.length ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={quickCheckData} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                        <defs>
                          <linearGradient id="qcSecure" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#34D399" stopOpacity={0.7} /><stop offset="100%" stopColor="#34D399" stopOpacity={0.12} />
                          </linearGradient>
                          <linearGradient id="qcNearly" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#FBBF24" stopOpacity={0.65} /><stop offset="100%" stopColor="#FBBF24" stopOpacity={0.1} />
                          </linearGradient>
                          <linearGradient id="qcNeeds" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#FB7185" stopOpacity={0.65} /><stop offset="100%" stopColor="#FB7185" stopOpacity={0.1} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                        <XAxis dataKey="label" tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                        <YAxis tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} width={24} />
                        <Tooltip content={<GlassTooltip />} />
                        <Area type="monotone" dataKey="needsSupport" stackId="1" stroke="#FB7185" strokeWidth={1.5} fill="url(#qcNeeds)" dot={false} isAnimationActive={!reduceMotion} animationDuration={800} />
                        <Area type="monotone" dataKey="nearlyThere" stackId="1" stroke="#FBBF24" strokeWidth={1.5} fill="url(#qcNearly)" dot={false} isAnimationActive={!reduceMotion} animationDuration={900} />
                        <Area type="monotone" dataKey="secure" stackId="1" stroke="#34D399" strokeWidth={1.5} fill="url(#qcSecure)" dot={false} isAnimationActive={!reduceMotion} animationDuration={1000} />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : <EmptyMini message="No quick check data yet." />}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[{ key: "secure", color: "#34D399", label: "Secure" }, { key: "nearlyThere", color: "#FBBF24", label: "Nearly there" }, { key: "needsSupport", color: "#FB7185", label: "Needs support" }].map((b) => (
                    <span key={b.key} className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-white/70">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />{b.label}
                    </span>
                  ))}
                </div>
              </Panel>

              {/* Observation areas – upgraded bar chart */}
              <Panel tone={GG} className="p-4">
                <PanelTitle icon={<BookOpen className="h-4 w-4" />}>Observation areas</PanelTitle>
                <div className="mt-4">
                  {notesData.length ? (
                    <ResponsiveContainer width="100%" height={Math.max(90, notesData.length * 34)}>
                      <BarChart data={notesData} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
                        <defs>
                          <linearGradient id="obsBarGrad" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#F59E0B" stopOpacity={0.9} />
                            <stop offset="100%" stopColor="#FCD34D" stopOpacity={0.7} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                        <XAxis type="number" tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                        <YAxis type="category" dataKey="area" width={68} tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<GlassTooltip />} />
                        <Bar dataKey="count" fill="url(#obsBarGrad)" radius={[0, 8, 8, 0]} isAnimationActive={!reduceMotion} animationDuration={700} animationEasing="ease-out" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <EmptyMini message="No note data yet." />}
                </div>
                {groupsData.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">Group distribution</p>
                    <div className="flex gap-2">
                      {groupsData.map((entry) => {
                        const gp = GROUP_PILL[entry.groupKey as GroupPlanGroupKey];
                        if (!gp) return null;
                        return (
                          <div key={entry.groupKey} className="flex-1 rounded-[16px] p-3 text-center" style={{ backgroundColor: gp.bg }}>
                            <p className="text-[20px] font-black leading-none" style={{ color: gp.text }}>{entry.count}</p>
                            <p className="mt-1 text-[10px] font-semibold" style={{ color: gp.text }}>{gp.label}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </Panel>
            </aside>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Priority row ──────────────────────────────────────────────────────────

function PriorityRow({ pupil, attention, window, index, reduceMotion }: { pupil: PupilsDashboardPupilTile; attention: ReturnType<typeof pupilAttentionState>; window: PupilSnapshotWindow; index: number; reduceMotion: boolean }) {
  const href = `/pupils/${encodeURIComponent(pupil.id)}?window=${encodeURIComponent(window)}`;
  const avatar = avatarStyle(pupil.firstName);
  const isCritical = attention.score >= 7;
  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.06 }}>
      <Link href={href}>
        <a className="relative flex items-center gap-3 overflow-hidden rounded-[20px] border bg-white/92 p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-px hover:shadow-[0_12px_36px_-16px_rgba(15,23,42,0.18)]" style={{ borderColor: attention.tone.border }}>
          {isCritical ? (
            <motion.div className="absolute left-0 top-0 h-full w-[3px] rounded-l-[20px]" style={{ backgroundColor: attention.tone.accent }} animate={{ opacity: [1, 0.4, 1] }} transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }} />
          ) : (
            <div className="absolute left-0 top-0 h-full w-[3px] rounded-l-[20px]" style={{ backgroundColor: attention.tone.accent }} />
          )}
          <div className="ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold" style={{ backgroundColor: avatar.bg, color: avatar.fg, boxShadow: `0 0 0 2px ${avatar.ring}` }}>
            {initials(pupil.firstName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-bold text-slate-900">{pupil.firstName}</p>
              <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]" style={{ backgroundColor: attention.tone.bg, color: attention.tone.text }}>{attention.label}</span>
            </div>
            <p className="mt-0.5 truncate text-[12px] leading-relaxed text-slate-600">{attention.hint}</p>
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400">
              <Clock3 className="h-3 w-3" />{fmtWhen(pupil.latestCheckin?.at ?? pupil.latestQuickCheck?.at ?? pupil.lastNoteAt)}
            </div>
          </div>
        </a>
      </Link>
    </motion.div>
  );
}

// ─── Pupil card ────────────────────────────────────────────────────────────

function PupilCard({ pupil, snapshotWindow, reduceMotion }: { pupil: PupilsDashboardPupilTile; snapshotWindow: PupilSnapshotWindow; reduceMotion: boolean }) {
  const [, navigate] = useLocation();
  const attention = pupilAttentionState(pupil);
  const emotion = emotionMeta(pupil.latestCheckin?.emotionKey);
  const href = `/pupils/${encodeURIComponent(pupil.id)}?window=${encodeURIComponent(snapshotWindow)}`;

  return (
    <motion.article
      variants={reduceMotion ? {} : cardVariants}
      whileHover={{ y: -3, scale: 1.01 }}
      className="group flex h-full flex-col rounded-[28px] border border-white/80 p-5 shadow-[0_24px_60px_-42px_rgba(15,23,42,0.22)] transition-shadow duration-200 hover:shadow-[0_32px_80px_-30px_rgba(15,23,42,0.18)]"
      style={{ background: `linear-gradient(160deg, ${attention.tone.bg} 0%, rgba(255,255,255,0.98) 40%, rgba(255,255,255,0.94) 100%)` }}
    >
      {/* Status row */}
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em]" style={{ backgroundColor: attention.tone.bg, color: attention.tone.text }}>{attention.label}</span>
        {pupil.noteCount > 0 ? <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-pink-100">{pupil.noteCount} {pupil.noteCount === 1 ? "note" : "notes"}</span> : null}
      </div>

      {/* Avatar ring + name */}
      <div className="mt-4 flex gap-4">
        <AvatarRing name={pupil.firstName} size="md" attentionScore={attention.score} reduceMotion={reduceMotion} />
        <div className="min-w-0">
          <h3 className="truncate text-[19px] font-black tracking-[-0.04em] text-slate-900">{pupil.firstName}</h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{attention.hint}</p>
        </div>
      </div>

      {/* Emotion dot */}
      {pupil.latestCheckin && (
        <div className="mt-3 inline-flex items-center gap-2 rounded-[16px] bg-white/70 px-3 py-2">
          <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ backgroundColor: emotion.border }} />
          <span className="text-[12px] font-semibold text-slate-700">{emotion.label}</span>
          <span className="text-[11px] text-slate-500">– {emotion.childLabel}</span>
        </div>
      )}

      {/* Quick check badge */}
      <div className="mt-3">
        {pupil.latestQuickCheck ? (
          <div className="rounded-[18px] bg-white/88 px-3 py-2.5 ring-1 ring-white/80">
            <div className="flex gap-2">
              <span className="mt-0.5 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: QC_BAND_COLOR[pupil.latestQuickCheck.band] }} />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Quick Check</p>
                <p className="mt-0.5 text-[13px] font-bold text-slate-700">{QC_BAND_LABEL[pupil.latestQuickCheck.band]}</p>
                {pupil.latestQuickCheck.checkTitle && <p className="mt-0.5 truncate text-[11px] text-slate-500">{pupil.latestQuickCheck.checkTitle}</p>}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-[18px] bg-white/60 px-3 py-2.5">
            <p className="text-[11px] text-slate-400">No recent quick check</p>
          </div>
        )}
      </div>

      {/* Group badge */}
      {pupil.latestGroup && (
        <div className="mt-2">
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold" style={{ backgroundColor: GROUP_PILL[pupil.latestGroup.groupKey]?.bg, color: GROUP_PILL[pupil.latestGroup.groupKey]?.text }}>
            <Users className="h-3 w-3" />{GROUP_PILL[pupil.latestGroup.groupKey]?.label ?? pupil.latestGroup.groupLabel}
          </span>
        </div>
      )}

      {/* View snapshot – revealed on hover */}
      <div className="mt-auto pt-4">
        <a
          href={href}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white opacity-60 transition-opacity duration-200 hover:bg-slate-800 group-hover:opacity-100"
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            navigate(href);
          }}
        >
          <UserRound className="h-4 w-4" />Open snapshot
        </a>
      </div>
    </motion.article>
  );
}
