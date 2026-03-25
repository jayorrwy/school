import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useParams, useSearch } from "wouter";
import { format } from "date-fns";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BarChart3,
  Clock3,
  MessageSquare,
  Sparkles,
  StickyNote,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Cell,
  CartesianGrid,
  Pie,
  PieChart,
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

const OBS = { bg: "#FFF3E6", text: "#9A3412", border: "#FCD8A8", accent: "#F59E0B" } as const;
const QC = { bg: "#EEF4FF", text: "#1D4ED8", border: "#C7D6FF", accent: "#7C9CF5" } as const;
const CHK = { bg: "#FFEAF4", text: "#9D174D", border: "#FBCFE8", accent: "#F472B6" } as const;
const GG = { bg: "#E9FFF4", text: "#047857", border: "#A7F3D0", accent: "#34D399" } as const;
const TOOLTIP = {
  background: "rgba(255,255,255,0.96)",
  border: "1px solid rgba(148,163,184,0.18)",
  borderRadius: 12,
  color: "#334155",
  fontSize: 12,
};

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
  const match = EMOTIONS.find((emotion) => emotion.key === key);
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
  for (const checkin of checkins) {
    const day = checkin.dateLocal;
    const list = groups.get(day) ?? [];
    list.push(checkin);
    groups.set(day, list);
  }
  return [...groups.entries()]
    .map(([date, items]) => ({
      date,
      items: items.slice().sort((a, b) => String(b.timestampUtc).localeCompare(String(a.timestampUtc))),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

function checkinTrendData(checkins: PupilSnapshotCheckin[]) {
  const counts = new Map<string, number>();
  for (const checkin of checkins) {
    counts.set(checkin.dateLocal, (counts.get(checkin.dateLocal) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([date, count]) => ({ date, count, label: formatDateShort(date) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function sourceHint(route: string | null | undefined) {
  if (!route) return null;
  const value = route.toLowerCase();
  if (value.includes("quick-check") || value.includes("quick_check")) return "From Quick Check";
  if (value.includes("reading")) return "From Reading";
  return null;
}

function formatWhen(value: string | Date) {
  try {
    return format(new Date(value), "EEE d MMM yyyy, HH:mm");
  } catch {
    return "";
  }
}

function formatDateShort(value: string | Date) {
  try {
    return format(new Date(value), "d MMM yyyy");
  } catch {
    return "";
  }
}

function quickCheckPresentation(attempt: PupilSnapshotQuickCheckAttempt) {
  if (attempt.mode === "traffic_light") {
    const colour = typeof attempt.responseJson?.colour === "string" ? attempt.responseJson.colour : "";
    if (colour === "green") return { primary: "I can do this", hint: "Traffic light", color: "#22C55E" };
    if (colour === "amber") return { primary: "Nearly there", hint: "Traffic light", color: "#F59E0B" };
    if (colour === "red") return { primary: "I need help", hint: "Traffic light", color: "#EF4444" };
  }
  if (attempt.mode === "quiz" && attempt.quizTotalQuestions != null && attempt.score != null) {
    return { primary: `${attempt.score} / ${attempt.quizTotalQuestions}`, hint: "Quiz", color: QC.accent };
  }
  if (attempt.judgement === "secure") return { primary: "Secure", hint: "Teacher judgement", color: "#22C55E" };
  if (attempt.judgement === "developing") return { primary: "Developing", hint: "Teacher judgement", color: "#F59E0B" };
  if (attempt.judgement === "needs_support") return { primary: "Needs support", hint: "Teacher judgement", color: "#EF4444" };
  return { primary: "Recorded", hint: attempt.mode === "quiz" ? "Quiz" : "Quick Check", color: QC.accent };
}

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
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 animate-pulse rounded-[22px] bg-gradient-to-br from-pink-100 via-amber-100 to-emerald-100" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-40 rounded-full bg-pink-100" />
              <div className="h-7 w-64 rounded-full bg-slate-100" />
              <div className="h-4 w-80 rounded-full bg-slate-100" />
            </div>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="rounded-[24px] border border-pink-100 bg-pink-50/70 p-4">
                <div className="h-4 w-24 animate-pulse rounded-full bg-white/80" />
                <div className="mt-3 h-6 w-32 animate-pulse rounded-full bg-white/80" />
                <div className="mt-2 h-4 w-40 animate-pulse rounded-full bg-white/80" />
              </div>
            ))}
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
    <LoadedPupilSnapshot
      data={data}
      subtitle={subtitle}
      window={window}
      setWindow={setWindow}
      reduceMotion={reduceMotion}
    />
  );
}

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
  setWindow: (window: PupilSnapshotWindow) => void;
  reduceMotion: boolean;
}) {
  const avatar = avatarStyle(data.pupil.name || "Pupil");
  const latestNote = data.recentObservations[0];
  const latestQuickCheck = data.recentQuickCheckAttempts[0];
  const latestCheckin = data.recentCheckins[0];
  const latestGroup = data.recentGroupMemberships[0];
  const latestEmotion = emotionMeta(latestCheckin?.emotionKey);
  const quickCheckSummary = latestQuickCheck ? quickCheckPresentation(latestQuickCheck) : null;
  const checkinDays = useMemo(() => groupCheckinsByDay(data.recentCheckins), [data.recentCheckins]);
  const checkinTrend = useMemo(() => checkinTrendData(data.recentCheckins), [data.recentCheckins]);
  const moodMix = useMemo(() => {
    const counts = { positive: 0, flat: 0, concern: 0 };
    for (const checkin of data.recentCheckins) {
      const emotion = emotionMeta(checkin.emotionKey);
      if (emotion.category === "positive") counts.positive += 1;
      else if (emotion.category === "concern") counts.concern += 1;
      else counts.flat += 1;
    }
    return [
      { name: "Positive", value: counts.positive, color: "#34D399" },
      { name: "Flat", value: counts.flat, color: "#94A3B8" },
      { name: "Concern", value: counts.concern, color: "#FB7185" },
    ].filter((item) => item.value > 0);
  }, [data.recentCheckins]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFF8FB] text-slate-800">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0" style={{ background: "radial-gradient(circle at 10% 10%, rgba(251,191,36,0.18), transparent 22%), radial-gradient(circle at 82% 10%, rgba(244,114,182,0.16), transparent 22%), radial-gradient(circle at 84% 88%, rgba(52,211,153,0.14), transparent 24%), linear-gradient(180deg, #FFF9FC 0%, #FFF8F1 45%, #F7FFFE 100%)" }} />
      <div className="relative mx-auto max-w-[1560px] px-4 py-8 sm:px-6 xl:px-8">
        <motion.section initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.28 }} className="rounded-[34px] border border-white/80 bg-white/85 p-5 shadow-[0_35px_90px_-48px_rgba(244,114,182,0.35)] backdrop-blur xl:p-7">
          <div className="grid gap-6 xl:grid-cols-[0.95fr_1.25fr]">
            <Panel tone={CHK} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-4">
                  <div className="flex h-20 w-20 items-center justify-center rounded-[26px] text-[24px] font-black" style={{ background: `linear-gradient(145deg, ${avatar.bg} 0%, white 100%)`, color: avatar.fg, boxShadow: `0 0 0 4px ${avatar.ring}55` }}>{initials(data.pupil.name)}</div>
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-pink-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-pink-600"><Sparkles className="h-3.5 w-3.5" />Pupil snapshot</div>
                    <h1 className="mt-3 text-[30px] font-black tracking-[-0.04em] text-slate-900">{data.pupil.name}</h1>
                    <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <MiniCount tone={OBS} label="Notes" value={data.recentObservations.length} />
                <MiniCount tone={QC} label="Quick checks" value={data.recentQuickCheckAttempts.length} />
                <MiniCount tone={CHK} label="Check-ins" value={data.recentCheckins.length} />
                <MiniCount tone={GG} label="Groups" value={data.recentGroupMemberships.length} />
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Button type="button" variant="outline" className="rounded-full border-pink-100 bg-white text-slate-700 hover:bg-pink-50" asChild><Link href="/class-setup">Back to class</Link></Button>
                <Button type="button" className="rounded-full bg-pink-500 text-white hover:bg-pink-400" asChild><Link href={`/observations?pupilId=${encodeURIComponent(data.pupil.id)}`}>Add observation</Link></Button>
              </div>

              <div className="mt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">View</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    { id: "today" as const, label: "Today" },
                    { id: "week" as const, label: "This week" },
                    { id: "recent" as const, label: "Recent" },
                  ].map((option) => (
                    <button key={option.id} type="button" onClick={() => setWindow(option.id)} className={cn("rounded-full px-4 py-2 text-sm font-semibold", window === option.id ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-pink-100 hover:bg-pink-50")}>
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </Panel>

            <div className="grid gap-4 sm:grid-cols-2">
              <GlanceTile tone={OBS} icon={<StickyNote className="h-4 w-4" />} title="Latest note" eyebrow={latestNote ? formatWhen(latestNote.createdAt) : "No note yet"} main={latestNote ? latestNote.area : "Nothing logged"} detail={latestNote ? latestNote.note : "No observation note has been recorded in this window yet."} />
              <GlanceTile tone={QC} icon={<BarChart3 className="h-4 w-4" />} title="Latest quick check" eyebrow={latestQuickCheck ? formatWhen(latestQuickCheck.createdAt) : "No quick check yet"} main={quickCheckSummary ? quickCheckSummary.primary : "Nothing logged"} detail={latestQuickCheck ? latestQuickCheck.title : "No quick check attempt has been recorded in this window yet."} />
              <GlanceTile tone={CHK} icon={<MessageSquare className="h-4 w-4" />} title="Latest check-in" eyebrow={latestCheckin ? formatWhen(latestCheckin.timestampUtc) : "No check-in yet"} main={latestCheckin ? latestEmotion.label : "Nothing logged"} detail={latestCheckin ? `${latestEmotion.childLabel}. ${latestEmotion.helperText}` : "No emotional check-in has been recorded in this window yet."} />
              <GlanceTile tone={GG} icon={<Users className="h-4 w-4" />} title="Latest group" eyebrow={latestGroup ? formatDateShort(latestGroup.planUpdatedAt) : "No group yet"} main={latestGroup ? GROUP_PILL[latestGroup.groupKey]?.label ?? latestGroup.groupLabel : "Nothing logged"} detail={latestGroup ? latestGroup.planTitle : "No guided group placement has been recorded in this window yet."} />
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className="mt-6 grid gap-5 xl:grid-cols-[1.15fr_0.85fr]"
        >
          <Panel tone={CHK} className="p-5">
            <PanelTitle icon={<Clock3 className="h-4 w-4" />}>Check-in timeline</PanelTitle>
            <p className="mt-1 text-sm text-slate-600">
              Up to four check-ins a day stay easy to scan when they are grouped by day.
            </p>
            <div className="mt-4 max-h-[370px] space-y-4 overflow-y-auto pr-1">
              {checkinDays.length ? (
                checkinDays.map((day) => (
                  <div key={day.date} className="rounded-[24px] bg-white/85 p-4 ring-1 ring-white/80">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-black tracking-[-0.02em] text-slate-900">{formatDateShort(day.date)}</p>
                      <span className="rounded-full bg-pink-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-pink-600">
                        {day.items.length} {day.items.length === 1 ? "check-in" : "check-ins"}
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {day.items.map((checkin, index) => {
                        const emotion = emotionMeta(checkin.emotionKey);
                        const note = checkin.note?.trim() || checkin.teacherNote?.trim() || emotion.helperText;
                        const lead = index === 0;
                        return (
                          <div
                            key={checkin.id}
                            className={cn(
                              "rounded-[20px] p-3 ring-1 ring-white/80",
                              lead ? "sm:col-span-2" : "",
                            )}
                            style={{
                              background: `linear-gradient(145deg, ${emotion.bgFrom} 0%, ${emotion.bgTo} 100%)`,
                            }}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] text-xs font-black"
                                style={{ backgroundColor: "rgba(255,255,255,0.7)", color: emotion.border }}
                              >
                                {emotion.label.slice(0, 1)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs font-semibold text-slate-600">{checkin.timeLocal}</p>
                                  <span className="rounded-full bg-white/75 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                                    {emotion.label}
                                  </span>
                                </div>
                                <p className="mt-1 text-[14px] font-semibold text-slate-900">{emotion.childLabel}</p>
                                <p className="mt-1 text-sm leading-relaxed text-slate-700">{note}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyPanel message="No check-ins recorded for this window yet." />
              )}
            </div>
          </Panel>

          <div className="grid gap-5">
            <Panel tone={QC} className="p-5">
              <PanelTitle icon={<BarChart3 className="h-4 w-4" />}>Check-in rhythm</PanelTitle>
              <div className="mt-4">
                {checkinTrend.length ? (
                  <ResponsiveContainer width="100%" height={190}>
                    <AreaChart data={checkinTrend}>
                      <defs>
                        <linearGradient id="checkinTrendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={CHK.accent} stopOpacity={0.55} />
                          <stop offset="95%" stopColor={CHK.accent} stopOpacity={0.08} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke="rgba(148,163,184,0.18)" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip contentStyle={TOOLTIP} />
                      <Area type="monotone" dataKey="count" stroke={CHK.accent} strokeWidth={3} fill="url(#checkinTrendFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyPanel message="No check-in trend data yet." />
                )}
              </div>
            </Panel>

            <Panel tone={GG} className="p-5">
              <PanelTitle icon={<MessageSquare className="h-4 w-4" />}>Mood mix</PanelTitle>
              <div className="mt-4">
                {moodMix.length ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={moodMix} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={64} paddingAngle={4}>
                        {moodMix.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} stroke="white" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyPanel message="No check-in emotions yet." />
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {moodMix.map((entry) => (
                  <span key={entry.name} className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-white/70">
                    {entry.name} {entry.value}
                  </span>
                ))}
              </div>
            </Panel>
          </div>
        </motion.section>

        <AnimatePresence mode="wait">
          <motion.div key={window} initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={{ duration: reduceMotion ? 0 : 0.18 }} className="mt-6 grid gap-5 xl:grid-cols-2">
            <SectionPanel tone={OBS} icon={<StickyNote className="h-4 w-4" />} title="Recent notes" count={data.recentObservations.length}>
              {data.recentObservations.length ? data.recentObservations.map((note) => <ObservationCard key={note.id} note={note} />) : <EmptyPanel message="No notes logged for this window yet." />}
            </SectionPanel>
            <SectionPanel tone={QC} icon={<BarChart3 className="h-4 w-4" />} title="Quick checks" count={data.recentQuickCheckAttempts.length}>
              {data.recentQuickCheckAttempts.length ? data.recentQuickCheckAttempts.map((attempt) => <QuickCheckCard key={attempt.id} attempt={attempt} />) : <EmptyPanel message="No quick checks recorded for this window yet." />}
            </SectionPanel>
            <SectionPanel tone={CHK} icon={<MessageSquare className="h-4 w-4" />} title="Check-ins" count={data.recentCheckins.length}>
              {data.recentCheckins.length ? data.recentCheckins.map((checkin) => <CheckinCard key={checkin.id} checkin={checkin} />) : <EmptyPanel message="No emotional check-ins recorded for this window yet." />}
            </SectionPanel>
            <SectionPanel tone={GG} icon={<Users className="h-4 w-4" />} title="Guided groups" count={data.recentGroupMemberships.length}>
              {data.recentGroupMemberships.length ? data.recentGroupMemberships.map((group) => <GroupCard key={`${group.planId}-${group.groupKey}`} group={group} />) : <EmptyPanel message="No guided group placement has been recorded for this window yet." />}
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

function Panel({ tone, className, children }: { tone: typeof OBS; className?: string; children: ReactNode }) {
  return <div className={cn("rounded-[28px] border bg-white/88 shadow-[0_24px_60px_-40px_rgba(15,23,42,0.24)]", className)} style={{ borderColor: tone.border, background: `linear-gradient(160deg, ${tone.bg} 0%, rgba(255,255,255,0.96) 100%)` }}>{children}</div>;
}

function MiniCount({ tone, label, value }: { tone: typeof OBS; label: string; value: number }) {
  return <div className="rounded-[22px] bg-white/85 p-3 ring-1 ring-white/80"><p className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: tone.text }}>{label}</p><p className="mt-2 text-[26px] font-black leading-none tracking-[-0.05em] text-slate-900">{value}</p></div>;
}

function GlanceTile({ tone, icon, title, eyebrow, main, detail }: { tone: typeof OBS; icon: ReactNode; title: string; eyebrow: string; main: string; detail: string }) {
  return <Panel tone={tone} className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: tone.text }}>{title}</p><p className="mt-2 text-xs text-slate-500">{eyebrow}</p></div><span className="flex h-10 w-10 items-center justify-center rounded-2xl" style={{ backgroundColor: tone.bg, color: tone.text }}>{icon}</span></div><p className="mt-4 text-[22px] font-black tracking-[-0.04em] text-slate-900">{main}</p><p className="mt-2 text-sm leading-relaxed text-slate-600">{detail}</p></Panel>;
}

function PanelTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <div className="flex items-center gap-2 text-[16px] font-black tracking-[-0.03em] text-slate-900">{icon}{children}</div>;
}

function SectionPanel({ tone, icon, title, count, children }: { tone: typeof OBS; icon: ReactNode; title: string; count: number; children: ReactNode }) {
  return (
    <Panel tone={tone} className="flex min-h-[280px] flex-col p-4 xl:h-[320px]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[16px] font-black tracking-[-0.03em] text-slate-900">{icon}{title}</div>
        <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ backgroundColor: tone.bg, color: tone.text }}>{count}</span>
      </div>
      <div className="mt-4 flex-1 overflow-y-auto pr-1 space-y-3">{children}</div>
    </Panel>
  );
}

function EmptyPanel({ message }: { message: string }) {
  return <div className="rounded-[22px] bg-white/80 px-4 py-6 text-sm text-slate-500">{message}</div>;
}

function ObservationCard({ note }: { note: ObservationRow }) {
  const hint = sourceHint(note.sourceRoute);
  return <div className="rounded-[22px] bg-white/85 p-4 ring-1 ring-white/80"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-slate-500">{formatWhen(note.createdAt)}</p><span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: OBS.bg, color: OBS.text }}>{note.area}</span></div><p className="mt-3 text-[14px] leading-relaxed text-slate-700">{note.note}</p>{hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}</div>;
}

function QuickCheckCard({ attempt }: { attempt: PupilSnapshotQuickCheckAttempt }) {
  const summary = quickCheckPresentation(attempt);
  return <div className="rounded-[22px] bg-white/85 p-4 ring-1 ring-white/80"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[15px] font-semibold text-slate-900">{attempt.title}</p><p className="mt-1 text-xs text-slate-500">{formatWhen(attempt.createdAt)}</p></div><span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: QC.bg, color: QC.text }}>{attempt.area}</span></div><p className="mt-3 text-[20px] font-black tracking-[-0.04em]" style={{ color: summary.color }}>{summary.primary}</p><p className="mt-1 text-xs text-slate-500">{summary.hint}</p></div>;
}

function CheckinCard({ checkin }: { checkin: PupilSnapshotCheckin }) {
  const emotion = emotionMeta(checkin.emotionKey);
  const note = checkin.note?.trim() || checkin.teacherNote?.trim();
  return <div className="rounded-[22px] bg-white/85 p-4 ring-1 ring-white/80"><div className="flex items-start gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] text-sm font-black" style={{ background: `linear-gradient(145deg, ${emotion.bgFrom} 0%, ${emotion.bgTo} 100%)`, color: emotion.border }}>{emotion.label.slice(0, 1)}</div><div className="min-w-0 flex-1"><p className="text-xs text-slate-500">{formatWhen(checkin.timestampUtc)}</p><p className="mt-1 text-[15px] font-semibold text-slate-900">{emotion.label}</p><p className="mt-1 text-[13px] text-slate-600">{emotion.childLabel}</p><p className="mt-2 text-[13px] leading-relaxed text-slate-500">{note || emotion.helperText}</p></div></div></div>;
}

function GroupCard({ group }: { group: PupilSnapshotGroupMembership }) {
  const tone = GROUP_PILL[group.groupKey];
  return <div className="rounded-[22px] bg-white/85 p-4 ring-1 ring-white/80"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-[15px] font-semibold text-slate-900">{group.planTitle}</p><p className="mt-1 text-xs text-slate-500">{formatDateShort(group.planUpdatedAt)}</p></div><span className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ backgroundColor: tone.bg, color: tone.text }}>{tone.label}</span></div>{group.activityText?.trim() ? <p className="mt-3 text-[14px] leading-relaxed text-slate-700">{group.activityText.trim()}</p> : null}</div>;
}
