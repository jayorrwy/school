import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  CloudRain,
  Flame,
  Gem,
  GlassWater,
  Heart,
  House,
  LayoutDashboard,
  Leaf,
  MessageCircleHeart,
  Moon,
  PauseCircle,
  School,
  Shapes,
  ShieldAlert,
  SkipForward,
  Star,
  Sun,
  Users,
  Wind,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import {
  CHECKIN_THEMES,
  CONTEXT_OPTIONS,
  CONCERN_EMOTIONS,
  EMOTIONS,
  HELP_OPTIONS,
  INTENSITY_OPTIONS,
  NOTE_STARTERS,
  POSITIVE_EMOTION_KEYS,
  POSITIVE_NOTE_STARTERS,
  addToQueue,
  clearDoneMap,
  clearQueue,
  countDoneForPeriod,
  getLocalDateStr,
  getLocalTimeStr,
  getPeriodKey,
  getQueue,
  isDone,
  loadSettings,
  markDone,
  type CheckinSettings,
} from "@/modules/checkin/constants";
import type { Pupil } from "@shared/schema";

type Screen = "names" | "emotions" | "intensity" | "context" | "note" | "help" | "thankyou";

const ICON_MAP: Record<string, LucideIcon> = {
  Sun,
  CloudRain,
  Flame,
  ShieldAlert,
  Leaf,
  Wind,
  Gem,
  Heart,
  Moon,
  Star,
  PauseCircle,
  MessageCircleHeart,
  Users,
  GlassWater,
  House,
  School,
  Shapes,
};

const NAME_PALETTES = [
  { from: "#fef9c3", to: "#fbbf24", text: "#713f12" },
  { from: "#dbeafe", to: "#93c5fd", text: "#1e3a5f" },
  { from: "#dcfce7", to: "#86efac", text: "#14532d" },
  { from: "#fce7f3", to: "#f9a8d4", text: "#831843" },
  { from: "#f3e8ff", to: "#c084fc", text: "#4a1d96" },
  { from: "#fee2e2", to: "#fca5a5", text: "#7f1d1d" },
  { from: "#d1fae5", to: "#6ee7b7", text: "#064e3b" },
  { from: "#fef3c7", to: "#fcd34d", text: "#78350f" },
  { from: "#e0e7ff", to: "#a5b4fc", text: "#312e81" },
  { from: "#fff1f2", to: "#fb7185", text: "#881337" },
  { from: "#ecfdf5", to: "#34d399", text: "#065f46" },
  { from: "#fdf4ff", to: "#e879f9", text: "#4a044e" },
  { from: "#fffbeb", to: "#fde68a", text: "#92400e" },
  { from: "#f0f9ff", to: "#38bdf8", text: "#0c4a6e" },
];

function iconFor(key: string): LucideIcon {
  return ICON_MAP[key] ?? Sun;
}

function emotionInfo(key: string | null) {
  return EMOTIONS.find((e) => e.key === key) ?? null;
}

function helpInfo(key: string | null) {
  return HELP_OPTIONS.find((h) => h.key === key) ?? null;
}

function isConcernEmotion(key: string | null): boolean {
  return !!key && CONCERN_EMOTIONS.has(key);
}

function isPositiveEmotion(key: string | null): boolean {
  return !!key && POSITIVE_EMOTION_KEYS.has(key);
}

function isFlatEmotion(key: string | null): boolean {
  return key === "ennui";
}

function screenIndex(screen: Screen, emotionKey: string | null): number {
  const concern = isConcernEmotion(emotionKey);
  const order: Screen[] = concern
    ? ["emotions", "intensity", "context", "note", "help", "thankyou"]
    : ["emotions", "intensity", "note", "thankyou"];
  return Math.max(0, order.indexOf(screen));
}

function screenCount(emotionKey: string | null): number {
  return isConcernEmotion(emotionKey) ? 6 : 4;
}

function progressLabel(screen: Screen, emotionKey: string | null): string {
  const concern = isConcernEmotion(emotionKey);
  const labels: Record<Screen, string> = concern
    ? {
        names: "Choose your name",
        emotions: "Choose your feeling",
        intensity: "How big it feels",
        context: "What it is linked to",
        note: "Tell us a little more",
        help: "Pick what might help",
        thankyou: "Finished",
      }
    : {
        names: "Choose your name",
        emotions: "Choose your feeling",
        intensity: "How big it feels",
        context: "What it is linked to",
        note: isPositiveEmotion(emotionKey) ? "Share the good bit" : "Tell us a little more",
        help: "Pick what might help",
        thankyou: "Finished",
      };
  return labels[screen];
}

function sentenceStartersFor(emotionKey: string | null) {
  return isPositiveEmotion(emotionKey) ? POSITIVE_NOTE_STARTERS : NOTE_STARTERS;
}

function thankYouCopy(emotionKey: string | null, helpKey: string | null) {
  if (isPositiveEmotion(emotionKey)) {
    return {
      title: "Lovely to hear.",
      subtitle: "Thanks for sharing something good with us today.",
      footer: "Have a bright, happy day.",
      helpEcho: null,
    };
  }
  if (isConcernEmotion(emotionKey)) {
    const help = helpInfo(helpKey);
    return {
      title: "Thank you for telling us.",
      subtitle: "An adult will check in if needed.",
      footer: "Take a slow breath. You have done the right thing by sharing.",
      helpEcho: help ? `You chose: ${help.label}.` : null,
    };
  }
  return {
    title: "Thanks for checking in.",
    subtitle: "That helps us understand how today feels for you.",
    footer: "A fresh start can happen at any point in the day.",
    helpEcho: null,
  };
}

function appendStarter(current: string, starter: string) {
  if (!current.trim()) return `${starter} `;
  if (current.includes(starter)) return current;
  return `${current.trimEnd()} ${starter} `;
}

function ProgressBar({ onDone, reduceMotion }: { onDone: () => void; reduceMotion: boolean }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const duration = 3200;
    let frame = 0;
    function tick() {
      const elapsed = Date.now() - start;
      const p = Math.min(elapsed / duration, 1);
      setProgress(p);
      if (p < 1) frame = requestAnimationFrame(tick);
      else onDone();
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [onDone]);
  if (reduceMotion) return null;
  return (
    <div className="w-52 h-2 rounded-full overflow-hidden bg-white/30">
      <div className="h-full rounded-full" style={{ width: `${progress * 100}%`, background: "rgba(255,255,255,0.85)" }} />
    </div>
  );
}

function ScreenProgress({
  screen,
  emotionKey,
  theme,
}: {
  screen: Screen;
  emotionKey: string | null;
  theme: (typeof CHECKIN_THEMES)[keyof typeof CHECKIN_THEMES];
}) {
  if (screen === "names" || screen === "thankyou") return null;
  const total = screenCount(emotionKey);
  const current = screenIndex(screen, emotionKey) + 1;
  return (
    <div className="px-6 pt-3">
      <div className="rounded-2xl px-4 py-3 shadow-sm" style={{ background: theme.card }}>
        <div className="flex items-center justify-between gap-3 text-xs font-bold" style={{ color: theme.text }}>
          <span>{progressLabel(screen, emotionKey)}</span>
          <span className="opacity-60">Step {current} of {total}</span>
        </div>
        <div className="mt-2 h-2 rounded-full overflow-hidden" style={{ background: `${theme.btn}22` }}>
          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${(current / total) * 100}%`, background: theme.btn }} />
        </div>
      </div>
    </div>
  );
}

function StageHeader({
  title,
  subtitle,
  onBack,
  backTestId,
  skipAction,
  skipLabel = "Skip",
  skipTestId,
  theme,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  backTestId: string;
  skipAction?: () => void;
  skipLabel?: string;
  skipTestId?: string;
  theme: (typeof CHECKIN_THEMES)[keyof typeof CHECKIN_THEMES];
}) {
  return (
    <header className="shrink-0 flex items-center gap-3 px-6 py-3" style={{ background: theme.soft }}>
      <button data-testid={backTestId} onClick={onBack} className="flex items-center gap-1 text-sm font-semibold opacity-70 hover:opacity-100" style={{ color: theme.text }}>
        <ChevronLeft size={18} /> Back
      </button>
      <div className="flex-1 text-center">
        <h2 className="text-xl font-bold" style={{ color: theme.text }}>{title}</h2>
        {subtitle ? <p className="text-sm mt-0.5 opacity-70" style={{ color: theme.text }}>{subtitle}</p> : null}
      </div>
      {skipAction ? (
        <button data-testid={skipTestId} onClick={skipAction} className="flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-full opacity-80 hover:opacity-100" style={{ background: theme.card, color: theme.text }}>
          <SkipForward size={14} /> {skipLabel}
        </button>
      ) : (
        <div className="w-16" />
      )}
    </header>
  );
}

function EmotionCard({
  emotionKey,
  label,
  childLabel,
  helperText,
  bgFrom,
  bgTo,
  border,
  icon,
  selected,
  onClick,
  reduceMotion,
}: {
  emotionKey: string;
  label: string;
  childLabel: string;
  helperText: string;
  bgFrom: string;
  bgTo: string;
  border: string;
  icon: string;
  selected: boolean;
  onClick: () => void;
  reduceMotion: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const Icon = iconFor(icon);
  return (
    <motion.button
      data-testid={`emotion-${emotionKey}`}
      onClick={onClick}
      whileTap={reduceMotion ? {} : { scale: 0.96 }}
      whileHover={reduceMotion ? {} : { scale: 1.02, y: -2 }}
      className="relative overflow-hidden rounded-3xl p-4 text-left shadow-md"
      style={{
        minHeight: 156,
        background: `linear-gradient(135deg, ${bgFrom}, ${bgTo})`,
        border: selected ? `3px solid ${border}` : "2px solid transparent",
        boxShadow: selected ? `0 0 0 3px ${border}33, 0 12px 28px ${border}25` : `0 10px 24px ${border}22`,
      }}
    >
      {!imgFailed && (
        <img
          src={`/api/insideout/${emotionKey}`}
          alt={label}
          onError={() => setImgFailed(true)}
          onLoad={() => setImgLoaded(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div className={`relative z-10 flex h-full flex-col justify-between rounded-[20px] p-3 ${imgLoaded && !imgFailed ? "bg-black/25 text-white backdrop-blur-[1px]" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: imgLoaded && !imgFailed ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.72)", color: imgLoaded && !imgFailed ? "#fff" : border }}>
            <Icon size={26} />
          </span>
          {selected ? <span className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white" style={{ background: border }}><Check size={16} /></span> : null}
        </div>
        <div>
          <p className="text-lg font-bold leading-tight">{label}</p>
          <p className="mt-1 text-sm font-semibold opacity-85">{childLabel}</p>
          <p className="mt-2 text-xs leading-relaxed opacity-80">{helperText}</p>
        </div>
      </div>
    </motion.button>
  );
}

async function retryQueue() {
  const q = getQueue();
  if (q.length === 0) return;
  const remaining: typeof q = [];
  for (const item of q) {
    try {
      await apiRequest("POST", "/api/checkins", {
        pupilId: item.pupilId,
        dateLocal: item.dateLocal,
        timeLocal: item.timeLocal,
        timestampUtc: new Date(item.timestampUtc),
        periodKey: item.periodKey,
        emotionKey: item.emotionKey,
        intensity: item.intensity ?? null,
        helpKey: item.helpKey ?? null,
        contextKey: item.contextKey ?? null,
        note: item.note ?? null,
      });
    } catch {
      remaining.push(item);
    }
  }
  if (remaining.length === 0) clearQueue();
  else localStorage.setItem("p4a.checkin.queue", JSON.stringify(remaining));
}

export default function CheckIn() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [settings] = useState<CheckinSettings>(loadSettings);
  const theme = CHECKIN_THEMES[settings.theme];

  const [screen, setScreen] = useState<Screen>("names");
  const [selectedPupil, setSelectedPupil] = useState<Pupil | null>(null);
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);
  const [selectedIntensity, setSelectedIntensity] = useState<number | null>(null);
  const [selectedContext, setSelectedContext] = useState<string | null>(null);
  const [selectedHelp, setSelectedHelp] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [showRecheckPrompt, setShowRecheckPrompt] = useState(false);
  const currentPeriod = useRef(getPeriodKey());
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [doneCount, setDoneCount] = useState(() => countDoneForPeriod(getPeriodKey()));

  useEffect(() => { retryQueue(); }, []);
  useEffect(() => {
    if (screen === "note" && noteRef.current) {
      window.setTimeout(() => noteRef.current?.focus(), 90);
    }
  }, [screen]);

  const { data: pupils = [] } = useQuery<Pupil[]>({ queryKey: ["/api/pupils"] });

  const selectedEmotionInfo = useMemo(() => emotionInfo(selectedEmotion), [selectedEmotion]);
  const selectedEmotionConcern = isConcernEmotion(selectedEmotion);
  const selectedEmotionPositive = isPositiveEmotion(selectedEmotion);

  const checkinMutation = useMutation({
    mutationFn: async (payload: {
      pupilId: string;
      emotionKey: string;
      intensity: number;
      helpKey?: string;
      contextKey?: string;
      note?: string;
    }) => {
      const now = new Date();
      const body = {
        pupilId: payload.pupilId,
        dateLocal: getLocalDateStr(),
        timeLocal: getLocalTimeStr(),
        timestampUtc: now.toISOString(),
        periodKey: currentPeriod.current,
        emotionKey: payload.emotionKey,
        intensity: payload.intensity,
        helpKey: payload.helpKey ?? null,
        contextKey: payload.contextKey ?? null,
        note: payload.note ?? null,
      };
      try {
        await apiRequest("POST", "/api/checkins", body);
      } catch {
        addToQueue({
          ...body,
          helpKey: payload.helpKey ?? undefined,
          contextKey: payload.contextKey ?? undefined,
          note: payload.note ?? undefined,
        });
      }
      markDone(payload.pupilId, currentPeriod.current);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/checkins"] });
      qc.invalidateQueries({ queryKey: ["/api/checkins/range"] });
      qc.invalidateQueries({ queryKey: ["/api/checkins/summary"] });
    },
  });

  const emotions = settings.showNostalgia ? EMOTIONS : EMOTIONS.filter((e) => e.key !== "nostalgia");

  function nextAfterIntensity(emotionKey: string): Screen | "submit" {
    if (CONCERN_EMOTIONS.has(emotionKey)) {
      if (settings.showContext) return "context";
      if (settings.showNote) return "note";
      if (settings.showHelp) return "help";
      return "submit";
    }
    if (settings.showNote) return "note";
    return "submit";
  }

  function nextAfterContext(emotionKey: string): Screen | "submit" {
    if (settings.showNote) return "note";
    if (CONCERN_EMOTIONS.has(emotionKey) && settings.showHelp) return "help";
    return "submit";
  }

  function nextAfterNote(emotionKey: string): Screen | "submit" {
    if (CONCERN_EMOTIONS.has(emotionKey) && settings.showHelp) return "help";
    return "submit";
  }

  function submitCheckin(helpKey?: string, contextKey?: string, noteValue?: string) {
    if (!selectedPupil || !selectedEmotion || !selectedIntensity) return;
    checkinMutation.mutate({
      pupilId: selectedPupil.id,
      emotionKey: selectedEmotion,
      intensity: selectedIntensity,
      helpKey,
      contextKey,
      note: noteValue,
    });
    setSelectedHelp(helpKey ?? null);
    setScreen("thankyou");
    window.setTimeout(() => setDoneCount(countDoneForPeriod(currentPeriod.current)), 300);
  }

  function resetToNames() {
    setScreen("names");
    setSelectedPupil(null);
    setSelectedEmotion(null);
    setSelectedIntensity(null);
    setSelectedContext(null);
    setSelectedHelp(null);
    setNote("");
    setShowRecheckPrompt(false);
    setDoneCount(countDoneForPeriod(currentPeriod.current));
  }

  function handleNameTap(pupil: Pupil) {
    currentPeriod.current = getPeriodKey();
    setSelectedPupil(pupil);
    if (isDone(pupil.id, currentPeriod.current)) {
      setShowRecheckPrompt(true);
      return;
    }
    setShowRecheckPrompt(false);
    setScreen("emotions");
  }

  function handleEmotionSelect(emotionKey: string) {
    setSelectedEmotion(emotionKey);
    setSelectedIntensity(null);
    setSelectedContext(null);
    setSelectedHelp(null);
    setNote("");
    setScreen("intensity");
  }

  function handleIntensitySelect(value: number) {
    setSelectedIntensity(value);
    if (!selectedEmotion) return;
    const next = nextAfterIntensity(selectedEmotion);
    if (next === "submit") submitCheckin(undefined, undefined, undefined);
    else setScreen(next);
  }

  function handleContextSelect(contextKey: string) {
    setSelectedContext(contextKey);
    if (!selectedEmotion) return;
    const next = nextAfterContext(selectedEmotion);
    if (next === "submit") submitCheckin(undefined, contextKey, undefined);
    else setScreen(next);
  }

  function handleSkipContext() {
    setSelectedContext(null);
    if (!selectedEmotion) return;
    const next = nextAfterContext(selectedEmotion);
    if (next === "submit") submitCheckin(undefined, undefined, undefined);
    else setScreen(next);
  }

  function handleNoteDone() {
    if (!selectedEmotion) return;
    const next = nextAfterNote(selectedEmotion);
    if (next === "submit") submitCheckin(undefined, selectedContext ?? undefined, note.trim() || undefined);
    else setScreen(next);
  }

  function handleSkipNote() {
    setNote("");
    if (!selectedEmotion) return;
    const next = nextAfterNote(selectedEmotion);
    if (next === "submit") submitCheckin(undefined, selectedContext ?? undefined, undefined);
    else setScreen(next);
  }

  function handleHelpSelect(helpKey: string) {
    submitCheckin(helpKey, selectedContext ?? undefined, note.trim() || undefined);
  }

  function handleResetPeriod() {
    clearDoneMap();
    setDoneCount(0);
    setShowRecheckPrompt(false);
  }

  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2 } };
  const slide = (dir: number) => ({
    initial: { opacity: 0, x: dir * 40 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: dir * -40 },
    transition: { duration: settings.reduceMotion ? 0 : 0.22 },
  });

  const thankYou = thankYouCopy(selectedEmotion, selectedHelp);

  return (
    <main className="h-screen w-screen overflow-hidden flex flex-col select-none" style={{ background: theme.bg, fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif" }}>
      <AnimatePresence mode="wait">
        {screen === "names" && (() => {
          const totalPupils = pupils.length;
          const allDone = totalPupils > 0 && doneCount >= totalPupils;
          const pct = totalPupils > 0 ? Math.round((doneCount / totalPupils) * 100) : 0;

          return (
            <motion.div key="names" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(-1))}>
              <header className="shrink-0 flex items-center justify-between px-6 py-3" style={{ background: theme.soft }}>
                <button data-testid="checkin-back-home" onClick={() => setLocation("/")} className="flex items-center gap-1 text-sm font-semibold opacity-70 hover:opacity-100" style={{ color: theme.text }}>
                  <ArrowLeft size={15} /> Home
                </button>
                <div className="text-center">
                  <h1 className="text-2xl font-bold" style={{ color: theme.text }}>Emotional Check-In</h1>
                  <p className="text-xs opacity-70 mt-0.5" style={{ color: theme.text }}>Choose your name, then tell us how today feels.</p>
                </div>
                <button data-testid="checkin-dashboard-btn" onClick={() => setLocation("/checkin-dashboard")} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full opacity-85 hover:opacity-100 transition-opacity" style={{ background: theme.card, color: theme.text }}>
                  <LayoutDashboard size={13} /> Dashboard
                </button>
              </header>

              {totalPupils > 0 && (
                <div data-testid="participation-strip" className="shrink-0 px-4 pt-3 pb-1 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs font-bold" style={{ color: theme.text }}>
                    <span className="opacity-60">{getPeriodKey()}</span>
                    <span data-testid="participation-count" style={{ color: theme.btn }}>{doneCount} of {totalPupils} checked in</span>
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: `${theme.btn}22` }}>
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: theme.btn }} />
                  </div>
                </div>
              )}

              {showRecheckPrompt && selectedPupil && (
                <div className="shrink-0 mx-4 mt-3 rounded-3xl px-4 py-3 flex items-center gap-3" style={{ background: theme.card, border: `2px solid ${theme.accent}` }}>
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white" style={{ background: theme.btn }}>
                    <Check size={22} />
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-sm" style={{ color: theme.text }}>{selectedPupil.firstName} has already checked in this period.</p>
                    <p className="text-xs opacity-70 mt-1" style={{ color: theme.text }}>
                      {settings.allowRecheck ? "You can check in again if feelings have changed." : "That keeps one check-in per period unless you turn recheck on."}
                    </p>
                  </div>
                  {settings.allowRecheck ? (
                    <button onClick={() => { setShowRecheckPrompt(false); setScreen("emotions"); }} className="px-3 py-2 rounded-full text-sm font-bold text-white shrink-0" style={{ background: theme.btn }}>
                      Check again
                    </button>
                  ) : null}
                  <button onClick={resetToNames} className="px-3 py-2 rounded-full text-sm font-semibold shrink-0" style={{ background: theme.soft, color: theme.text }}>
                    Back
                  </button>
                </div>
              )}

              {allDone ? (
                <motion.div key="alldone" data-testid="all-done-screen" initial={settings.reduceMotion ? {} : { opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col items-center justify-center gap-5 px-8">
                  <div className="inline-flex h-24 w-24 items-center justify-center rounded-[30px] text-white shadow-xl" style={{ background: theme.btn }}>
                    <Check size={48} />
                  </div>
                  <div className="text-center">
                    <h2 className="text-4xl font-bold mb-1" style={{ color: theme.text }}>All done.</h2>
                    <p className="text-lg opacity-70" style={{ color: theme.text }}>Everyone has checked in for this part of the day.</p>
                  </div>
                  <div className="flex flex-col gap-3 w-full max-w-xs mt-2">
                    <button data-testid="btn-go-dashboard" onClick={() => setLocation("/checkin-dashboard")} className="w-full py-3 rounded-2xl font-bold text-white text-base shadow-md transition-transform active:scale-95" style={{ background: theme.btn }}>
                      View dashboard
                    </button>
                    <button data-testid="btn-reset-period" onClick={handleResetPeriod} className="w-full py-3 rounded-2xl font-bold text-base border-2 transition-transform active:scale-95" style={{ borderColor: theme.btn, color: theme.btn, background: "transparent" }}>
                      Reset for next period
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="flex-1 overflow-hidden px-3 pt-3 pb-3">
                  <div className="rounded-[28px] px-5 py-4 mb-3 shadow-sm" style={{ background: theme.card }}>
                    <p className="text-2xl font-bold" style={{ color: theme.text }}>Tap your name to start.</p>
                    <p className="text-sm opacity-70 mt-1" style={{ color: theme.text }}>Be honest. There are no right or wrong feelings.</p>
                  </div>
                  <div className="grid gap-2 h-[calc(100%-6rem)]" style={{ gridTemplateColumns: "repeat(4, 1fr)", gridTemplateRows: "repeat(7, 1fr)" }}>
                    {pupils.map((pupil, index) => {
                      const done = isDone(pupil.id, currentPeriod.current);
                      const pal = NAME_PALETTES[index % NAME_PALETTES.length];
                      return (
                        <motion.button
                          key={pupil.id}
                          data-testid={`name-${pupil.id}`}
                          onClick={() => handleNameTap(pupil)}
                          whileTap={settings.reduceMotion ? {} : { scale: 0.96 }}
                          className="relative rounded-3xl flex flex-col items-center justify-center gap-1 font-bold transition-all duration-150 overflow-hidden"
                          style={{
                            background: done ? "linear-gradient(135deg, #e5e7eb, #d1d5db)" : `linear-gradient(135deg, ${pal.from}, ${pal.to})`,
                            color: done ? "#6b7280" : pal.text,
                            border: `2px solid ${done ? "#d1d5db" : pal.to}`,
                            boxShadow: done ? "none" : `0 4px 12px ${pal.to}33`,
                            filter: done ? "grayscale(45%)" : "none",
                            opacity: done ? 0.72 : 1,
                          }}
                        >
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-white/55 text-sm">{pupil.firstName.charAt(0)}</span>
                          <span className="text-sm font-bold leading-tight px-1 text-center">{pupil.firstName}</span>
                          {done ? <span className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/70"><Check size={14} /></span> : null}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          );
        })()}

        {screen !== "names" ? <ScreenProgress screen={screen} emotionKey={selectedEmotion} theme={theme} /> : null}

        {screen === "emotions" && selectedPupil ? (
          <motion.div key="emotions" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <StageHeader title={`Hi ${selectedPupil.firstName}. How are you feeling today?`} subtitle="You can be honest here. We use this to understand how to help." onBack={resetToNames} backTestId="emotion-back" theme={theme} />
            <div className="px-6 pt-4">
              <div className="rounded-2xl px-4 py-3 shadow-sm" style={{ background: theme.card }}>
                <p className="text-sm font-semibold" style={{ color: theme.text }}>Pick the feeling that fits best right now.</p>
              </div>
            </div>
            <div className="flex-1 overflow-hidden p-4">
              <div className="grid gap-3 h-full" style={{ gridTemplateColumns: "repeat(5, 1fr)", gridTemplateRows: "repeat(2, 1fr)" }}>
                {emotions.map((e) => (
                  <EmotionCard key={e.key} emotionKey={e.key} label={e.label} childLabel={e.childLabel} helperText={e.helperText} bgFrom={e.bgFrom} bgTo={e.bgTo} border={e.border} icon={e.icon} selected={selectedEmotion === e.key} onClick={() => handleEmotionSelect(e.key)} reduceMotion={settings.reduceMotion} />
                ))}
              </div>
            </div>
          </motion.div>
        ) : null}

        {screen === "intensity" && selectedPupil && selectedEmotionInfo ? (
          <motion.div key="intensity" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <StageHeader
              title="How big is this feeling today?"
              subtitle={selectedEmotionConcern ? "This helps us understand how strong it feels." : "This helps us understand how strongly you feel it."}
              onBack={() => setScreen("emotions")}
              backTestId="intensity-back"
              theme={theme}
            />
            <div className="flex-1 px-6 py-5 flex flex-col gap-5">
              <div className="rounded-[28px] p-5 shadow-sm" style={{ background: theme.card }}>
                <p className="text-sm uppercase tracking-wide opacity-60" style={{ color: theme.text }}>Chosen feeling</p>
                <div className="mt-2 flex items-center gap-4">
                  <span className="inline-flex h-16 w-16 items-center justify-center rounded-3xl" style={{ background: selectedEmotionInfo.bgFrom, color: selectedEmotionInfo.border }}>
                    {(() => {
                      const Icon = iconFor(selectedEmotionInfo.icon);
                      return <Icon size={30} />;
                    })()}
                  </span>
                  <div>
                    <p className="text-2xl font-bold" style={{ color: theme.text }}>{selectedEmotionInfo.label}</p>
                    <p className="text-sm opacity-75" style={{ color: theme.text }}>{selectedEmotionInfo.childLabel}</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {INTENSITY_OPTIONS.map((option) => {
                  const label = selectedEmotionPositive ? option.positiveLabel : option.label;
                  return (
                    <button key={option.value} data-testid={`intensity-${option.value}`} onClick={() => handleIntensitySelect(option.value)} className="rounded-[30px] p-6 text-left shadow-md transition-transform active:scale-95" style={{ background: theme.card, border: `2px solid ${theme.soft}` }}>
                      <p className="text-xs uppercase tracking-wide opacity-60" style={{ color: theme.text }}>Level {option.value}</p>
                      <p className="text-3xl font-bold mt-2" style={{ color: theme.text }}>{label}</p>
                      <p className="text-sm mt-2 opacity-70" style={{ color: theme.text }}>{option.helperText}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : null}

        {screen === "context" && selectedPupil && selectedEmotion ? (
          <motion.div key="context" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <StageHeader title="What is this feeling linked to?" subtitle="Pick the one that fits best, or skip if you are not sure." onBack={() => setScreen("intensity")} backTestId="context-back" skipAction={handleSkipContext} skipTestId="context-skip" theme={theme} />
            <div className="flex-1 overflow-hidden p-5">
              <div className="grid grid-cols-2 gap-4 h-full" style={{ gridTemplateRows: "repeat(2, 1fr)" }}>
                {CONTEXT_OPTIONS.map((c) => {
                  const Icon = iconFor(c.icon);
                  return (
                    <motion.button key={c.key} data-testid={`context-${c.key}`} onClick={() => handleContextSelect(c.key)} whileTap={settings.reduceMotion ? {} : { scale: 0.97 }} whileHover={settings.reduceMotion ? {} : { scale: 1.01 }} className="flex flex-col items-start justify-between gap-3 rounded-[28px] p-6 shadow-md text-left" style={{ background: `linear-gradient(135deg, ${c.bgFrom}, ${c.bgTo})`, border: `2px solid ${c.border}` }}>
                      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/60" style={{ color: c.border }}>
                        <Icon size={28} />
                      </span>
                      <div>
                        <p className="font-bold text-xl" style={{ color: "#1e1b4b" }}>{c.label}</p>
                        <p className="text-sm mt-1 opacity-80" style={{ color: "#1e1b4b" }}>{c.helperText}</p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : null}

        {screen === "note" && selectedPupil && selectedEmotionInfo ? (
          <motion.div key="note" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <StageHeader
              title={selectedEmotionPositive ? "Want to share the good bit?" : isFlatEmotion(selectedEmotion) ? "Want to tell us a little more?" : "Want to tell us a little more?"}
              subtitle={selectedEmotionPositive ? "This is optional. A few words is plenty." : "This is optional. You do not need to type much."}
              onBack={() => setScreen(selectedEmotionConcern ? (settings.showContext ? "context" : "intensity") : "intensity")}
              backTestId="note-back"
              skipAction={handleSkipNote}
              skipTestId="note-skip"
              theme={theme}
            />
            <div className="flex-1 flex flex-col items-center px-8 py-5 gap-4">
              <div className="w-full max-w-4xl rounded-[28px] p-4 shadow-sm" style={{ background: theme.card }}>
                <p className="text-sm font-bold mb-3" style={{ color: theme.text }}>Quick sentence starters</p>
                <div className="flex flex-wrap gap-2">
                  {sentenceStartersFor(selectedEmotion).map((starter) => (
                    <button key={starter} type="button" onClick={() => setNote((prev) => appendStarter(prev, starter).slice(0, 150))} className="px-3 py-2 rounded-full text-sm font-semibold" style={{ background: theme.soft, color: theme.text }}>
                      {starter}
                    </button>
                  ))}
                </div>
                {selectedEmotionConcern ? (
                  <>
                    <p className="text-sm font-bold mt-4 mb-2" style={{ color: theme.text }}>Quick context buttons</p>
                    <div className="flex flex-wrap gap-2">
                      {CONTEXT_OPTIONS.map((context) => (
                        <button
                          key={context.key}
                          type="button"
                          onClick={() => setSelectedContext(context.key)}
                          className="px-3 py-2 rounded-full text-sm font-semibold border-2"
                          style={{
                            background: selectedContext === context.key ? context.bgTo : theme.bg,
                            borderColor: selectedContext === context.key ? context.border : theme.soft,
                            color: theme.text,
                          }}
                        >
                          {context.label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
              <div className="w-full max-w-4xl relative">
                <textarea
                  ref={noteRef}
                  data-testid="note-textarea"
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 150))}
                  placeholder={selectedEmotionPositive ? "You could write about something lovely, exciting, or special..." : "You could write a few words if you want to..."}
                  rows={6}
                  className="w-full rounded-[30px] p-6 text-lg resize-none outline-none shadow-md"
                  style={{ background: theme.card, color: theme.text, fontFamily: "inherit" }}
                />
                <span className="absolute bottom-4 right-5 text-xs font-semibold opacity-45" style={{ color: theme.text }}>{note.length} / 150</span>
              </div>
              <div className="flex gap-4">
                <button data-testid="note-skip-btn" onClick={handleSkipNote} className="px-8 py-3 rounded-2xl text-base font-bold border-2 transition-all active:scale-95" style={{ borderColor: theme.btn, color: theme.btn, background: "transparent" }}>
                  Skip
                </button>
                <button data-testid="note-done-btn" onClick={handleNoteDone} className="px-8 py-3 rounded-2xl text-base font-bold text-white shadow-md transition-all active:scale-95" style={{ background: theme.btn }}>
                  Continue
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}

        {screen === "help" && selectedPupil && selectedEmotion ? (
          <motion.div key="help" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <StageHeader title="What might help right now?" subtitle="Pick one if it would help. You can also skip." onBack={() => setScreen("note")} backTestId="help-back" skipAction={() => submitCheckin(undefined, selectedContext ?? undefined, note.trim() || undefined)} skipTestId="help-skip" theme={theme} />
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="grid grid-cols-5 gap-4 w-full max-w-5xl">
                {HELP_OPTIONS.map((h) => {
                  const Icon = iconFor(h.icon);
                  return (
                    <motion.button key={h.key} data-testid={`help-${h.key}`} onClick={() => handleHelpSelect(h.key)} whileTap={settings.reduceMotion ? {} : { scale: 0.96 }} whileHover={settings.reduceMotion ? {} : { scale: 1.02, y: -2 }} className="flex flex-col items-center gap-3 p-5 rounded-[28px] shadow-md font-bold transition-all text-center" style={{ background: theme.card, color: theme.text, minHeight: 156 }}>
                      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl text-white" style={{ background: theme.btn }}>
                        <Icon size={28} />
                      </span>
                      <span className="text-base leading-tight">{h.label}</span>
                      <span className="text-xs opacity-70 leading-relaxed">{h.helperText}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : null}

        {screen === "thankyou" && selectedPupil ? (
          <motion.div key="thankyou" className="flex flex-col h-full items-center justify-center gap-6 px-8" {...fade} style={{ background: `linear-gradient(135deg, ${theme.soft}, ${theme.card})` }}>
            <div className="inline-flex h-24 w-24 items-center justify-center rounded-[30px] text-white shadow-xl" style={{ background: theme.btn }}>
              <Check size={46} />
            </div>
            <div className="text-center max-w-2xl">
              <h2 className="text-4xl font-bold mb-2" style={{ color: theme.text }}>{thankYou.title}</h2>
              <p className="text-lg opacity-80" style={{ color: theme.text }}>{thankYou.subtitle}</p>
              {thankYou.helpEcho ? <p className="text-sm mt-3 font-semibold" style={{ color: theme.text }}>{thankYou.helpEcho}</p> : null}
              <p className="text-sm mt-3 opacity-70" style={{ color: theme.text }}>{thankYou.footer}</p>
            </div>
            {selectedEmotionInfo ? (
              <div className="inline-flex items-center gap-3 rounded-full px-5 py-3 shadow-sm" style={{ background: theme.card, color: theme.text }}>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl" style={{ background: selectedEmotionInfo.bgFrom, color: selectedEmotionInfo.border }}>
                  {(() => {
                    const Icon = iconFor(selectedEmotionInfo.icon);
                    return <Icon size={22} />;
                  })()}
                </span>
                <div className="text-left">
                  <p className="font-bold">{selectedEmotionInfo.label}</p>
                  {selectedIntensity ? <p className="text-xs opacity-70">Intensity: {INTENSITY_OPTIONS.find((option) => option.value === selectedIntensity)?.label ?? selectedIntensity}</p> : null}
                </div>
              </div>
            ) : null}
            <ProgressBar onDone={resetToNames} reduceMotion={settings.reduceMotion} />
            <button data-testid="thankyou-back" onClick={resetToNames} className="mt-2 px-6 py-2 rounded-full text-sm font-bold text-white shadow" style={{ background: theme.btn }}>
              Back to names
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
