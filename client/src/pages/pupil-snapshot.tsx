import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useParams, useSearch } from "wouter";
import { format } from "date-fns";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useSpring } from "framer-motion";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Clock3,
  MessageSquare,
  Sparkles,
  StickyNote,
  Users,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { GroupPlanGroupKey } from "@shared/schema";
import {
  pupilSnapshotWindowSchema,
  type ObservationRow,
  type PupilSnapshotCheckin,
  type PupilSnapshotGroupMembership,
  type PupilSnapshotQuickCheckAttempt,
  type PupilSnapshotWindow,
} from "@shared/routes";
import { Button } from "@/components/ui/button";
import { EMOTIONS } from "@/modules/checkin/constants";
import { usePupilSnapshot } from "@/hooks/use-pupil-snapshot";
import { cn } from "@/lib/utils";

type ChipPalette = { bg: string; text: string; border: string; accent: string };
const OBS: ChipPalette = { bg: "#FFF3E6", text: "#9A3412", border: "#FCD8A8", accent: "#F59E0B" };
const QC: ChipPalette = { bg: "#EEF4FF", text: "#1D4ED8", border: "#C7D6FF", accent: "#7C9CF5" };
const CHK: ChipPalette = { bg: "#FFEAF4", text: "#9D174D", border: "#FBCFE8", accent: "#F472B6" };
const GG: ChipPalette = { bg: "#E9FFF4", text: "#047857", border: "#A7F3D0", accent: "#34D399" };

const GROUP_PILL: Record<GroupPlanGroupKey, { bg: string; text: string; label: string }> = {
  support: { bg: "#FFE4E6", text: "#BE123C", label: "Support" },
  core: { bg: "#E0E7FF", text: "#4338CA", label: "Core" },
  challenge: { bg: "#DCFCE7", text: "#047857", label: "Challenge" },
};

const AVATARS = [
  { bg: "#FFE4D6", fg: "#9A3412", ring: "#FDBA74" },
  { bg: "#E0F2FE", fg: "#0C4A6E", ring: "#7DD3FC" },
  { bg: "#D1FAE5", fg: "#065F46", ring: "#6EE7B7" },
  { bg: "#EDE9FE", fg: "#5B21B6", ring: "#C4B5FD" },
  { bg: "#FEF3C7", fg: "#92400E", ring: "#FCD34D" },
  { bg: "#FCE7F3", fg: "#9D174D", ring: "#F9A8D4" },
] as const;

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
    helperText: match?.helperText ?? "A recent emotional check-in was logged.",
    category: match?.category ?? "flat",
    border: match?.border ?? CHK.accent,
    bgFrom: match?.bgFrom ?? "#FFEAF4",
    bgTo: match?.bgTo ?? "#FFD7EA",
  };
}

function groupCheckinsByDay(checkins: PupilSnapshotCheckin[]) {
  const groups = new Map<string, PupilSnapshotCheckin[]>();
  for (const c of checkins) {
    const list = groups.get(c.dateLocal) ?? [];
    list.push(c);
    groups.set(c.dateLocal, list);
  }
  return Array.from(groups.entries())
    .map(([date, items]) => ({ date, items: items.slice().sort((a: PupilSnapshotCheckin, b: PupilSnapshotCheckin) => String(b.timestampUtc).localeCompare(String(a.timestampUtc))) }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

function checkinTrendData(checkins: PupilSnapshotCheckin[]) {
  const counts = new Map<string, number>();
  for (const c of checkins) counts.set(c.dateLocal, (counts.get(c.dateLocal) ?? 0) + 1);
  return Array.from(counts.entries()).map(([date, count]) => ({ date, count, label: formatDateShort(date) })).sort((a, b) => a.date.localeCompare(b.date));
}

function sourceHint(route: string | null | undefined) {
  if (!route) return null;
  const v = route.toLowerCase();
  if (v.includes("quick-check") || v.includes("quick_check")) return "From Quick Check";
  if (v.includes("reading")) return "From Reading";
  return null;
}

function formatWhen(value: string | Date) {
  try { return format(new Date(value), "EEE d MMM yyyy, HH:mm"); }
  catch { return ""; }
}

function formatDateShort(value: string | Date) {
  try { return format(new Date(value), "d MMM yyyy"); }
  catch { return ""; }
}

function relativeDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const diff = Date.now() - new Date(String(value)).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  try { return format(new Date(String(value)), "d MMM"); }
  catch { return ""; }
}

function quickCheckPresentation(attempt: PupilSnapshotQuickCheckAttempt) {
  if (attempt.mode === "traffic_light") {
    const colour = typeof attempt.responseJson?.colour === "string" ? attempt.responseJson.colour : "";
    if (colour === "green") return { primary: "I can do this", hint: "Traffic light", color: "#22C55E", trafficColour: "green" };
    if (colour === "amber") return { primary: "Nearly there", hint: "Traffic light", color: "#F59E0B", trafficColour: "amber" };
    if (colour === "red") return { primary: "I need help", hint: "Traffic light", color: "#EF4444", trafficColour: "red" };
  }
  if (attempt.mode === "quiz" && attempt.quizTotalQuestions != null && attempt.score != null) {
    return { primary: `${attempt.score} / ${attempt.quizTotalQuestions}`, hint: "Quiz", color: QC.accent, trafficColour: null };
  }
  if (attempt.judgement === "secure") return { primary: "Secure", hint: "Teacher judgement", color: "#22C55E", trafficColour: "green" };
  if (attempt.judgement === "developing") return { primary: "Developing", hint: "Teacher judgement", color: "#F59E0B", trafficColour: "amber" };
  if (attempt.judgement === "needs_support") return { primary: "Needs support", hint: "Teacher judgement", color: "#EF4444", trafficColour: "red" };
  return { primary: "Recorded", hint: attempt.mode === "quiz" ? "Quiz" : "Quick Check", color: QC.accent, trafficColour: null };
}

// ─── Timeline ─────────────────────────────────────────────────────────────

type TimelineEvent =
  | { type: "checkin"; data: PupilSnapshotCheckin; ts: number }
  | { type: "quickcheck"; data: PupilSnapshotQuickCheckAttempt; ts: number }
  | { type: "note"; data: ObservationRow; ts: number }
  | { type: "group"; data: PupilSnapshotGroupMembership; ts: number };

function buildTimeline(
  checkins: PupilSnapshotCheckin[],
  quickchecks: PupilSnapshotQuickCheckAttempt[],
  notes: ObservationRow[],
  groups: PupilSnapshotGroupMembership[],
): TimelineEvent[] {
  const events: TimelineEvent[] = [
    ...checkins.map((d): TimelineEvent => ({ type: "checkin", data: d, ts: new Date(String(d.timestampUtc)).getTime() })),
    ...quickchecks.map((d): TimelineEvent => ({ type: "quickcheck", data: d, ts: new Date(String(d.createdAt)).getTime() })),
    ...notes.map((d): TimelineEvent => ({ type: "note", data: d, ts: new Date(String(d.createdAt)).getTime() })),
    ...groups.map((d): TimelineEvent => ({ type: "group", data: d, ts: new Date(String(d.planUpdatedAt)).getTime() })),
  ];
  return events.sort((a, b) => b.ts - a.ts).slice(0, 20);
}

// ─── Animated count-up hook ────────────────────────────────────────────────

function useCountUp(target: number, reduceMotion: boolean): number {
  const spring = useSpring(0, { stiffness: 60, damping: 18, mass: 0.8 });
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (reduceMotion) { setDisplay(target); return; }
    spring.set(target);
  }, [target, reduceMotion, spring]);
  useMotionValueEvent(spring, "change", (latest) => { if (!reduceMotion) setDisplay(Math.round(latest)); });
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

function AvatarRing({ name, size = "md", attentionScore = 0, reduceMotion, colorOverride }: { name: string; size?: "sm" | "md" | "lg"; attentionScore?: number; reduceMotion: boolean; colorOverride?: string }) {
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

function Panel({ tone, className, style, children }: { tone: typeof OBS; className?: string; style?: React.CSSProperties; children: ReactNode }) {
  return (
    <div className={cn("rounded-[28px] border shadow-[0_24px_60px_-40px_rgba(15,23,42,0.24)]", className)} style={{ borderColor: tone.border, background: `linear-gradient(160deg, ${tone.bg} 0%, rgba(255,255,255,0.96) 100%)`, ...style }}>
      {children}
    </div>
  );
}

function PanelTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <div className="flex items-center gap-2 text-[16px] font-black tracking-[-0.03em] text-slate-900">{icon}{children}</div>;
}

function EmptyPanel({ message }: { message: string }) {
  return <div className="rounded-[22px] bg-white/80 px-4 py-6 text-sm text-slate-500">{message}</div>;
}

// ─── Stat pill with count-up ───────────────────────────────────────────────

function StatPill({ tone, label, value, icon, reduceMotion }: { tone: typeof OBS; label: string; value: number; icon: ReactNode; reduceMotion: boolean }) {
  const count = useCountUp(value, reduceMotion);
  return (
    <div className="inline-flex items-center gap-2 rounded-full px-4 py-2 ring-1 ring-white/80 shadow-sm" style={{ backgroundColor: tone.bg, color: tone.text }}>
      {icon}
      <span className="text-[22px] font-black leading-none tracking-[-0.04em] text-slate-900">{count}</span>
      <span className="text-xs font-semibold">{label}</span>
    </div>
  );
}

// ─── Page entry ───────────────────────────────────────────────────────────

export default function PupilSnapshotPage({ params: routeParams }: { params?: { id?: string } }) {
  const reduceMotion = useReducedMotion() ?? false;
  const hookParams = useParams();
  const pupilId =
    (typeof routeParams?.id === "string" && routeParams.id.length > 0 ? routeParams.id : undefined) ??
    (typeof hookParams.id === "string" && hookParams.id.length > 0 ? hookParams.id : undefined);
  const search = useSearch();
  const [window, setWindow] = useState<PupilSnapshotWindow>("week");

  useEffect(() => {
    const raw = search.startsWith("?") ? search.slice(1) : search;
    const value = new URLSearchParams(raw).get("window");
    const parsed = pupilSnapshotWindowSchema.safeParse(value);
    if (parsed.success) setWindow(parsed.data);
  }, [search]);

  const { data, isLoading, isError, error } = usePupilSnapshot(pupilId, window);

  const subtitle = useMemo(() => {
    if (!data) return "Pupil snapshot";
    const yearGroup = data.pupil.yearGroup?.trim();
    const academicYear = data.pupil.academicYear?.trim();
    return ["Pupil snapshot", yearGroup, academicYear].filter(Boolean).join(" - ");
  }, [data]);

  if (!pupilId) {
    return <div className="flex min-h-screen items-center justify-center bg-[#FFF8FB] text-slate-600">Missing pupil.</div>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF8FB] px-4">
        <div className="w-full max-w-3xl rounded-[32px] border border-white/80 bg-white/85 p-8 shadow-[0_30px_90px_-45px_rgba(244,114,182,0.35)]">
          <div className="flex items-center gap-6">
            <div className="h-24 w-24 animate-pulse rounded-full bg-gradient-to-br from-pink-100 via-amber-100 to-emerald-100" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-40 animate-pulse rounded-full bg-pink-100" />
              <div className="h-9 w-64 animate-pulse rounded-full bg-slate-100" />
              <div className="flex gap-2">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-8 w-20 animate-pulse rounded-full bg-slate-100" />)}
              </div>
            </div>
          </div>
          <p className="mt-6 text-sm font-medium text-slate-500">Loading pupil snapshot...</p>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF8FB] px-4 text-center">
        <div className="rounded-[28px] border border-white/80 bg-white/85 px-8 py-10 shadow-lg">
          <p className="text-lg font-semibold text-slate-800">
            {error instanceof Error && error.message === "Pupil not found" ? "We could not find that child on your register." : "Something went wrong loading this snapshot."}
          </p>
          <Button type="button" className="mt-4" asChild><Link href="/class-setup">Back to class</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <LoadedPupilSnapshot data={data} subtitle={subtitle} window={window} setWindow={setWindow} reduceMotion={reduceMotion} />
  );
}

// ─── Loaded snapshot ───────────────────────────────────────────────────────

function LoadedPupilSnapshot({
  data,
  subtitle,
  window,
  setWindow,
  reduceMotion,
}: {
  data: NonNullable<ReturnType<typeof usePupilSnapshot>["data"]>;
  subtitle: string;
  window: PupilSnapshotWindow;
  setWindow: (w: PupilSnapshotWindow) => void;
  reduceMotion: boolean;
}) {
  const latestCheckin = data.recentCheckins[0];
  const latestEmotion = emotionMeta(latestCheckin?.emotionKey);
  const latestQuickCheck = data.recentQuickCheckAttempts[0];
  const latestGroup = data.recentGroupMemberships[0];
  const quickCheckSummary = latestQuickCheck ? quickCheckPresentation(latestQuickCheck) : null;

  const checkinTrend = useMemo(() => checkinTrendData(data.recentCheckins), [data.recentCheckins]);
  const moodMix = useMemo(() => {
    const counts = { positive: 0, flat: 0, concern: 0 };
    for (const c of data.recentCheckins) {
      const e = emotionMeta(c.emotionKey);
      if (e.category === "positive") counts.positive += 1;
      else if (e.category === "concern") counts.concern += 1;
      else counts.flat += 1;
    }
    return [
      { name: "Positive", value: counts.positive, color: "#34D399" },
      { name: "Flat", value: counts.flat, color: "#94A3B8" },
      { name: "Concern", value: counts.concern, color: "#FB7185" },
    ].filter((i) => i.value > 0);
  }, [data.recentCheckins]);

  const moodJourneyData = useMemo(() =>
    data.recentCheckins
      .slice()
      .sort((a, b) => String(a.timestampUtc).localeCompare(String(b.timestampUtc)))
      .map((c) => {
        const e = emotionMeta(c.emotionKey);
        const score = e.category === "positive" ? 3 : e.category === "concern" ? 1 : 2;
        return { label: formatDateShort(c.dateLocal), score, emotion: e.label };
      }),
    [data.recentCheckins],
  );

  const radarData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const obs of data.recentObservations) counts.set(obs.area, (counts.get(obs.area) ?? 0) + 1);
    return Array.from(counts.entries()).map(([subject, count]) => ({ subject, count }));
  }, [data.recentObservations]);

  const timeline = useMemo(() => buildTimeline(data.recentCheckins, data.recentQuickCheckAttempts, data.recentObservations, data.recentGroupMemberships), [data.recentCheckins, data.recentQuickCheckAttempts, data.recentObservations, data.recentGroupMemberships]);

  const positiveCount = moodMix.find((m) => m.name === "Positive")?.value ?? 0;

  // Hero gradient from emotion
  const heroGradient = latestCheckin
    ? `linear-gradient(135deg, ${latestEmotion.bgFrom}CC 0%, ${latestEmotion.bgTo}88 40%, rgba(255,255,255,0.95) 100%)`
    : `linear-gradient(135deg, #FFEAF4CC 0%, #FFD7EA88 40%, rgba(255,255,255,0.95) 100%)`;

  const WINDOW_OPTS: { id: PupilSnapshotWindow; label: string }[] = [
    { id: "today", label: "Today" },
    { id: "week", label: "This week" },
    { id: "recent", label: "Recent" },
  ];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFF8FB] text-slate-800">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0" style={{ background: "radial-gradient(circle at 10% 10%, rgba(251,191,36,0.18), transparent 22%), radial-gradient(circle at 82% 10%, rgba(244,114,182,0.16), transparent 22%), radial-gradient(circle at 84% 88%, rgba(52,211,153,0.14), transparent 24%), linear-gradient(180deg, #FFF9FC 0%, #FFF8F1 45%, #F7FFFE 100%)" }} />
      <div className="relative mx-auto max-w-[1560px] px-4 py-8 sm:px-6 xl:px-8">

        {/* ── Hero panel ── */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.28 }}
          className="rounded-[34px] border border-white/80 p-5 shadow-[0_35px_90px_-48px_rgba(244,114,182,0.35)] backdrop-blur xl:p-7"
          style={{ background: heroGradient, borderColor: latestCheckin ? latestEmotion.border + "44" : "#FBCFE8" }}
        >
          <div className="grid gap-6 xl:grid-cols-[auto_1fr_auto]">
            {/* Avatar */}
            <div className="flex flex-col items-center gap-3">
              <AvatarRing
                name={data.pupil.name || "Pupil"}
                size="lg"
                attentionScore={0}
                reduceMotion={reduceMotion}
                colorOverride={latestCheckin ? latestEmotion.border : CHK.accent}
              />
              <div className="flex flex-col items-center gap-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-pink-600 backdrop-blur-sm">
                  <Sparkles className="h-3 w-3" />Pupil snapshot
                </div>
              </div>
            </div>

            {/* Name + info */}
            <div className="flex flex-col justify-center gap-4">
              <div>
                <h1 className="text-[36px] font-black tracking-[-0.05em] text-slate-900">{data.pupil.name}</h1>
                <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
              </div>

              {/* Check-in trend sparkline */}
              {checkinTrend.length > 1 && (
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold text-slate-500">Check-in trend</span>
                  <div className="w-[100px]">
                    <ResponsiveContainer width="100%" height={36}>
                      <LineChart data={checkinTrend}>
                        <Line type="monotone" dataKey="count" stroke={CHK.accent} strokeWidth={2} dot={false} isAnimationActive={!reduceMotion} animationDuration={600} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Stat pills */}
              <div className="flex flex-wrap gap-2">
                <StatPill tone={OBS} label="Notes" value={data.recentObservations.length} icon={<StickyNote className="h-3.5 w-3.5" />} reduceMotion={reduceMotion} />
                <StatPill tone={QC} label="Quick checks" value={data.recentQuickCheckAttempts.length} icon={<BarChart3 className="h-3.5 w-3.5" />} reduceMotion={reduceMotion} />
                <StatPill tone={CHK} label="Check-ins" value={data.recentCheckins.length} icon={<MessageSquare className="h-3.5 w-3.5" />} reduceMotion={reduceMotion} />
                <StatPill tone={GG} label="Groups" value={data.recentGroupMemberships.length} icon={<Users className="h-3.5 w-3.5" />} reduceMotion={reduceMotion} />
              </div>
            </div>

            {/* Actions + window control */}
            <div className="flex flex-col items-end gap-4 xl:justify-between">
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" className="rounded-full border-pink-100 bg-white/80 text-slate-700 backdrop-blur-sm hover:bg-pink-50" asChild><Link href="/class-setup">Back to class</Link></Button>
                <Button type="button" className="rounded-full bg-pink-500 text-white hover:bg-pink-400" asChild><Link href={`/observations?pupilId=${encodeURIComponent(data.pupil.id)}`}>Add observation</Link></Button>
              </div>
              {/* Animated segmented control */}
              <div>
                <p className="mb-2 text-right text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">View period</p>
                <div className="relative flex rounded-full bg-slate-100/80 p-1 backdrop-blur-sm">
                  {WINDOW_OPTS.map((opt) => (
                    <button key={opt.id} type="button" onClick={() => setWindow(opt.id)} className="relative z-10 px-4 py-2 text-sm font-semibold">
                      {window === opt.id && (
                        <motion.div layoutId="snap-window-pill" className="absolute inset-0 -z-10 rounded-full bg-slate-900" transition={{ type: "spring", stiffness: 350, damping: 30 }} />
                      )}
                      <span className={window === opt.id ? "text-white" : "text-slate-600"}>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Latest highlights row */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <GlanceTile tone={OBS} icon={<StickyNote className="h-4 w-4" />} title="Latest note" eyebrow={data.recentObservations[0] ? formatWhen(data.recentObservations[0].createdAt) : "No note yet"} main={data.recentObservations[0] ? data.recentObservations[0].area : "Nothing logged"} detail={data.recentObservations[0] ? data.recentObservations[0].note : "No observation note has been recorded in this window yet."} />
            <GlanceTile tone={QC} icon={<BarChart3 className="h-4 w-4" />} title="Latest quick check" eyebrow={latestQuickCheck ? formatWhen(latestQuickCheck.createdAt) : "No quick check yet"} main={quickCheckSummary ? quickCheckSummary.primary : "Nothing logged"} detail={latestQuickCheck ? latestQuickCheck.title : "No quick check attempt has been recorded in this window yet."} />
            <GlanceTile tone={CHK} icon={<MessageSquare className="h-4 w-4" />} title="Latest check-in" eyebrow={latestCheckin ? formatWhen(latestCheckin.timestampUtc) : "No check-in yet"} main={latestCheckin ? latestEmotion.label : "Nothing logged"} detail={latestCheckin ? `${latestEmotion.childLabel}. ${latestEmotion.helperText}` : "No emotional check-in has been recorded in this window yet."} />
            <GlanceTile tone={GG} icon={<Users className="h-4 w-4" />} title="Latest group" eyebrow={latestGroup ? formatDateShort(latestGroup.planUpdatedAt) : "No group yet"} main={latestGroup ? GROUP_PILL[latestGroup.groupKey]?.label ?? latestGroup.groupLabel : "Nothing logged"} detail={latestGroup ? latestGroup.planTitle : "No guided group placement has been recorded in this window yet."} />
          </div>
        </motion.section>

        {/* ── Activity + Charts row ── */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className="mt-6 grid gap-5 xl:grid-cols-[1.15fr_0.85fr]"
        >
          {/* Unified activity timeline */}
          <Panel tone={CHK} className="p-5">
            <PanelTitle icon={<Clock3 className="h-4 w-4" />}>Activity timeline</PanelTitle>
            <p className="mt-1 text-sm text-slate-600">All notes, check-ins, quick checks and group placements in one stream.</p>
            <div className="mt-5 max-h-[460px] overflow-y-auto pr-1">
              {timeline.length ? (
                <div className="space-y-0">
                  {timeline.map((event, idx) => (
                    <TimelineItem key={idx} event={event} index={idx} isLast={idx === timeline.length - 1} reduceMotion={reduceMotion} />
                  ))}
                </div>
              ) : (
                <EmptyPanel message="No activity recorded for this window yet." />
              )}
            </div>
          </Panel>

          {/* Charts sidebar */}
          <div className="grid gap-5">
            {/* Mood journey chart */}
            <Panel tone={QC} className="p-5">
              <PanelTitle icon={<BarChart3 className="h-4 w-4" />}>Mood journey</PanelTitle>
              <div className="mt-4">
                {moodJourneyData.length > 1 ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={moodJourneyData} margin={{ top: 5, right: 8, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#34D399" stopOpacity={0.55} />
                          <stop offset="50%" stopColor="#FBBF24" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="#FB7185" stopOpacity={0.08} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: "#94A3B8", fontSize: 9 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                      <YAxis domain={[0.5, 3.5]} ticks={[1, 2, 3]} tickFormatter={(v) => v === 3 ? "+" : v === 2 ? "~" : "–"} tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} width={20} />
                      <Tooltip content={<GlassTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#34D399"
                        strokeWidth={2.5}
                        fill="url(#moodGrad)"
                        dot={(props: { cx?: number; cy?: number; payload?: { score: number }; key?: string }) => {
                          const color = props.payload?.score === 3 ? "#34D399" : props.payload?.score === 2 ? "#FBBF24" : "#FB7185";
                          return <circle key={props.key} cx={props.cx} cy={props.cy} r={4} fill={color} stroke="white" strokeWidth={2} />;
                        }}
                        isAnimationActive={!reduceMotion}
                        animationDuration={900}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyPanel message="Not enough check-ins for a trend yet." />
                )}
              </div>
              <div className="mt-3 flex gap-3 text-[11px] text-slate-500">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#34D399]" />Positive</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#FBBF24]" />Flat</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#FB7185]" />Concern</span>
              </div>
            </Panel>

            {/* Mood mix donut */}
            <Panel tone={GG} className="p-5">
              <PanelTitle icon={<MessageSquare className="h-4 w-4" />}>Mood mix</PanelTitle>
              <div className="mt-4">
                {moodMix.length ? (
                  <div className="relative">
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={moodMix} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={76} paddingAngle={3} isAnimationActive={!reduceMotion} animationBegin={200} animationDuration={700}>
                          {moodMix.map((entry) => <Cell key={entry.name} fill={entry.color} stroke="white" strokeWidth={3} />)}
                        </Pie>
                        <Tooltip content={<GlassTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[24px] font-black leading-none text-slate-900">{positiveCount}</span>
                      <span className="mt-1 text-[10px] font-semibold text-slate-500">positive</span>
                    </div>
                  </div>
                ) : (
                  <EmptyPanel message="No check-in emotions yet." />
                )}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {moodMix.map((row) => (
                  <div key={row.name} className="rounded-[14px] bg-white/70 p-2 text-center ring-1 ring-white/80">
                    <div className="mx-auto h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.color }} />
                    <p className="mt-1 text-[11px] font-bold text-slate-700">{row.value}</p>
                    <p className="text-[10px] text-slate-500">{row.name}</p>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </motion.section>

        {/* ── Data sections grid ── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={window}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
            className="mt-6 grid gap-5 xl:grid-cols-2"
          >
            {/* Notes */}
            <SectionPanel tone={OBS} icon={<StickyNote className="h-4 w-4" />} title="Recent notes" count={data.recentObservations.length}>
              {data.recentObservations.length
                ? data.recentObservations.map((note) => <ObservationCard key={note.id} note={note} />)
                : <EmptyPanel message="No notes logged for this window yet." />}
            </SectionPanel>

            {/* Quick checks – upgraded */}
            <SectionPanel tone={QC} icon={<BarChart3 className="h-4 w-4" />} title="Quick checks" count={data.recentQuickCheckAttempts.length}>
              {data.recentQuickCheckAttempts.length
                ? data.recentQuickCheckAttempts.map((attempt) => <UpgradedQuickCheckCard key={attempt.id} attempt={attempt} reduceMotion={reduceMotion} />)
                : <EmptyPanel message="No quick checks recorded for this window yet." />}
            </SectionPanel>

            {/* Performance radar or check-ins */}
            {radarData.length >= 3 ? (
              <Panel tone={OBS} className="flex flex-col p-5">
                <div className="flex items-center justify-between gap-3">
                  <PanelTitle icon={<BookOpen className="h-4 w-4" />}>Observation areas</PanelTitle>
                  <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ backgroundColor: OBS.bg, color: OBS.text }}>{data.recentObservations.length}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Activity across subjects from observations recorded this period.</p>
                <div className="mt-4 flex-1">
                  <ResponsiveContainer width="100%" height={220}>
                    <RadarChart data={radarData} margin={{ top: 10, right: 30, left: 30, bottom: 10 }}>
                      <PolarGrid stroke="rgba(148,163,184,0.2)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: "#64748B" }} />
                      <Radar name="Activity" dataKey="count" stroke={OBS.accent} fill={OBS.accent} fillOpacity={0.28} strokeWidth={2} isAnimationActive={!reduceMotion} animationDuration={900} />
                      <Tooltip content={<GlassTooltip />} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            ) : (
              <SectionPanel tone={CHK} icon={<MessageSquare className="h-4 w-4" />} title="Check-ins" count={data.recentCheckins.length}>
                {data.recentCheckins.length
                  ? data.recentCheckins.map((c) => <CheckinCard key={c.id} checkin={c} />)
                  : <EmptyPanel message="No emotional check-ins recorded for this window yet." />}
              </SectionPanel>
            )}

            {/* Groups */}
            <SectionPanel tone={GG} icon={<Users className="h-4 w-4" />} title="Guided groups" count={data.recentGroupMemberships.length}>
              {data.recentGroupMemberships.length
                ? data.recentGroupMemberships.map((g) => <GroupCard key={`${g.planId}-${g.groupKey}`} group={g} />)
                : <EmptyPanel message="No guided group placement has been recorded for this window yet." />}
            </SectionPanel>
          </motion.div>
        </AnimatePresence>

        <div className="pt-6">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-pink-600 hover:underline"><ArrowLeft className="h-4 w-4" />Back to hub</Link>
        </div>
      </div>
    </div>
  );
}

// ─── Timeline item ─────────────────────────────────────────────────────────

function TimelineItem({ event, index, isLast, reduceMotion }: { event: TimelineEvent; index: number; isLast: boolean; reduceMotion: boolean }) {
  const [expanded, setExpanded] = useState(false);

  const typeConfig = {
    checkin: { icon: <MessageSquare className="h-4 w-4" />, bg: CHK.bg, color: CHK.text },
    quickcheck: { icon: <BarChart3 className="h-4 w-4" />, bg: QC.bg, color: QC.text },
    note: { icon: <StickyNote className="h-4 w-4" />, bg: OBS.bg, color: OBS.text },
    group: { icon: <Users className="h-4 w-4" />, bg: GG.bg, color: GG.text },
  }[event.type];

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className="relative flex gap-3 pb-4"
    >
      {!isLast && <div className="absolute left-[19px] top-10 bottom-0 w-px bg-slate-100" />}

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full z-10" style={{ backgroundColor: typeConfig.bg, color: typeConfig.color }}>
        {typeConfig.icon}
      </div>

      <div className="flex-1 min-w-0">
        {event.type === "checkin" && (() => {
          const e = emotionMeta(event.data.emotionKey);
          const note = event.data.note?.trim() || event.data.teacherNote?.trim();
          return (
            <div className="rounded-[18px] p-3" style={{ background: `linear-gradient(145deg, ${e.bgFrom} 0%, ${e.bgTo} 100%)` }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">{event.data.timeLocal}</span>
                <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">{e.label}</span>
              </div>
              <p className="mt-1 text-[13px] font-semibold text-slate-900">{e.childLabel}</p>
              {note && <p className="mt-1 text-xs text-slate-600">{note}</p>}
              <p className="mt-1 text-[10px] text-slate-400">{formatDateShort(event.data.dateLocal)}</p>
            </div>
          );
        })()}

        {event.type === "quickcheck" && (() => {
          const summary = quickCheckPresentation(event.data);
          return (
            <div className="rounded-[18px] bg-white/85 p-3 ring-1 ring-white/80">
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-white text-sm font-black" style={{ backgroundColor: summary.color, boxShadow: `0 0 0 3px ${summary.color}33` }}>
                  {summary.trafficColour === "green" ? "✓" : summary.trafficColour === "amber" ? "~" : summary.trafficColour === "red" ? "!" : "Q"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-slate-900">{summary.primary}</p>
                  <p className="text-xs text-slate-500">{event.data.title}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: QC.bg, color: QC.text }}>{event.data.area}</span>
                    <span className="text-[10px] text-slate-400">{relativeDate(event.data.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {event.type === "note" && (() => {
          return (
            <div className="rounded-[18px] bg-white/85 p-3 ring-1 ring-white/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: OBS.bg, color: OBS.text }}>{event.data.area}</span>
                <span className="text-[10px] text-slate-400">{relativeDate(event.data.createdAt)}</span>
              </div>
              <motion.p
                className={cn("mt-2 text-[13px] leading-relaxed text-slate-700", !expanded && "line-clamp-3")}
                layout
              >
                {event.data.note}
              </motion.p>
              {event.data.note.length > 120 && (
                <button type="button" onClick={() => setExpanded(!expanded)} className="mt-1 text-[11px] font-semibold text-pink-600 hover:underline">
                  {expanded ? "Show less" : "Show more"}
                </button>
              )}
            </div>
          );
        })()}

        {event.type === "group" && (() => {
          const gp = GROUP_PILL[event.data.groupKey];
          return (
            <div className="rounded-[18px] bg-white/85 p-3 ring-1 ring-white/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-slate-900">{event.data.planTitle}</span>
                {gp && <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ backgroundColor: gp.bg, color: gp.text }}>{gp.label}</span>}
              </div>
              {event.data.activityText?.trim() && <p className="mt-1 text-xs text-slate-600">{event.data.activityText.trim()}</p>}
              <p className="mt-1 text-[10px] text-slate-400">{formatDateShort(event.data.planUpdatedAt)}</p>
            </div>
          );
        })()}
      </div>
    </motion.div>
  );
}

// ─── Upgraded quick check card ─────────────────────────────────────────────

function UpgradedQuickCheckCard({ attempt, reduceMotion }: { attempt: PupilSnapshotQuickCheckAttempt; reduceMotion: boolean }) {
  const summary = quickCheckPresentation(attempt);
  const isQuiz = attempt.mode === "quiz" && attempt.quizTotalQuestions != null && attempt.score != null;
  const pct = isQuiz ? Math.round(((attempt.score ?? 0) / (attempt.quizTotalQuestions ?? 1)) * 100) : null;

  return (
    <div className="rounded-[22px] p-4" style={{ background: `linear-gradient(135deg, ${summary.color}18, rgba(255,255,255,0.9))` }}>
      <div className="flex items-start gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white text-xl font-black" style={{ backgroundColor: summary.color, boxShadow: `0 0 0 4px ${summary.color}33` }}>
          {summary.trafficColour === "green" ? "✓" : summary.trafficColour === "amber" ? "~" : summary.trafficColour === "red" ? "!" : "Q"}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[18px] font-black tracking-[-0.03em] text-slate-900">{summary.primary}</p>
          <p className="text-xs text-slate-500">{summary.hint}</p>
        </div>
      </div>

      {isQuiz && pct !== null && (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-slate-500">
            <span>Score</span>
            <span className="font-bold text-slate-800">{attempt.score}/{attempt.quizTotalQuestions}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/60">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: summary.color }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.8, delay: 0.2, ease: "easeOut" }}
            />
          </div>
          <p className="mt-1 text-right text-[11px] font-semibold text-slate-600">{pct}%</p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full px-3 py-1 text-[11px] font-semibold" style={{ backgroundColor: QC.bg, color: QC.text }}>{attempt.area}</span>
        <div>
          <p className="text-[12px] font-semibold text-slate-800">{attempt.title}</p>
          <p className="text-[10px] text-slate-400">{relativeDate(attempt.createdAt)}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Small components ──────────────────────────────────────────────────────

function GlanceTile({ tone, icon, title, eyebrow, main, detail }: { tone: typeof OBS; icon: ReactNode; title: string; eyebrow: string; main: string; detail: string }) {
  return (
    <Panel tone={tone} className="p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_32px_80px_-30px_rgba(15,23,42,0.18)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: tone.text }}>{title}</p>
          <p className="mt-2 text-xs text-slate-500">{eyebrow}</p>
        </div>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: tone.bg, color: tone.text }}>{icon}</span>
      </div>
      <p className="mt-4 text-[22px] font-black tracking-[-0.04em] text-slate-900">{main}</p>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{detail}</p>
    </Panel>
  );
}

function SectionPanel({ tone, icon, title, count, children }: { tone: typeof OBS; icon: ReactNode; title: string; count: number; children: ReactNode }) {
  return (
    <Panel tone={tone} className="flex min-h-[280px] flex-col p-4 xl:h-[320px]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[16px] font-black tracking-[-0.03em] text-slate-900">{icon}{title}</div>
        <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ backgroundColor: tone.bg, color: tone.text }}>{count}</span>
      </div>
      <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">{children}</div>
    </Panel>
  );
}

function ObservationCard({ note }: { note: ObservationRow }) {
  const hint = sourceHint(note.sourceRoute);
  return (
    <div className="rounded-[22px] bg-white/85 p-4 ring-1 ring-white/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-16px_rgba(15,23,42,0.12)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">{formatWhen(note.createdAt)}</p>
        <span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: OBS.bg, color: OBS.text }}>{note.area}</span>
      </div>
      <p className="mt-3 text-[14px] leading-relaxed text-slate-700">{note.note}</p>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function CheckinCard({ checkin }: { checkin: PupilSnapshotCheckin }) {
  const emotion = emotionMeta(checkin.emotionKey);
  const note = checkin.note?.trim() || checkin.teacherNote?.trim();
  return (
    <div className="rounded-[22px] bg-white/85 p-4 ring-1 ring-white/80">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] text-sm font-black" style={{ background: `linear-gradient(145deg, ${emotion.bgFrom} 0%, ${emotion.bgTo} 100%)`, color: emotion.border }}>{emotion.label.slice(0, 1)}</div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-500">{formatWhen(checkin.timestampUtc)}</p>
          <p className="mt-1 text-[15px] font-semibold text-slate-900">{emotion.label}</p>
          <p className="mt-1 text-[13px] text-slate-600">{emotion.childLabel}</p>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-500">{note || emotion.helperText}</p>
        </div>
      </div>
    </div>
  );
}

function GroupCard({ group }: { group: PupilSnapshotGroupMembership }) {
  const tone = GROUP_PILL[group.groupKey];
  return (
    <div className="rounded-[22px] bg-white/85 p-4 ring-1 ring-white/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-16px_rgba(15,23,42,0.12)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[15px] font-semibold text-slate-900">{group.planTitle}</p>
          <p className="mt-1 text-xs text-slate-500">{formatDateShort(group.planUpdatedAt)}</p>
        </div>
        {tone && <span className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ backgroundColor: tone.bg, color: tone.text }}>{tone.label}</span>}
      </div>
      {group.activityText?.trim() ? <p className="mt-3 text-[14px] leading-relaxed text-slate-700">{group.activityText.trim()}</p> : null}
    </div>
  );
}
