import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Volume2,
  Wind,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { emitEconomyEvent } from "@/modules/economy/api";
import {
  CHECKIN_THEMES,
  CONTEXT_OPTIONS,
  CONCERN_EMOTIONS,
  EMOTIONS,
  HELP_OPTIONS,
  HIGH_CONCERN,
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
import type { Checkin, Pupil } from "@shared/schema";

type Screen = "names" | "emotions" | "intensity" | "context" | "note" | "help" | "breathing" | "thankyou";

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
  Volume2,
};

const NOTE_EMOJIS = ["😊", "😢", "😡", "😨", "😮", "😴", "🤔", "😍"];

// Name tile palettes match the Inside Out character colours — each tile is a memory orb
const NAME_PALETTES = [
  { from: "#fef08a", to: "#facc15", text: "#713f12" },  // Joy — golden yellow
  { from: "#bfdbfe", to: "#3b82f6", text: "#ffffff" },  // Sadness — true blue
  { from: "#fecaca", to: "#dc2626", text: "#ffffff" },  // Anger — brick red
  { from: "#e9d5ff", to: "#9333ea", text: "#ffffff" },  // Fear — vivid purple
  { from: "#bbf7d0", to: "#16a34a", text: "#ffffff" },  // Disgust — forest green
  { from: "#fed7aa", to: "#f97316", text: "#ffffff" },  // Anxiety — coral orange
  { from: "#99f6e4", to: "#0d9488", text: "#ffffff" },  // Envy — teal
  { from: "#fda4af", to: "#e11d48", text: "#ffffff" },  // Embarrassment — deep rose
  { from: "#bfdbfe", to: "#1e40af", text: "#ffffff" },  // Ennui — navy
  { from: "#fef08a", to: "#d97706", text: "#78350f" },  // Nostalgia — warm amber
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
  // breathing is an interstitial before thankyou — give it the same index as thankyou
  const s = screen === "breathing" ? "thankyou" : screen;
  const order: Screen[] = concern
    ? ["emotions", "intensity", "context", "note", "help", "thankyou"]
    : ["emotions", "intensity", "note", "thankyou"];
  return Math.max(0, order.indexOf(s));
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
        breathing: "Breathing exercise",
        thankyou: "Finished",
      }
    : {
        names: "Choose your name",
        emotions: "Choose your feeling",
        intensity: "How big it feels",
        context: "What it is linked to",
        note: isPositiveEmotion(emotionKey) ? "Share the good bit" : "Tell us a little more",
        help: "Pick what might help",
        breathing: "Breathing exercise",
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
  isHQTheme,
}: {
  screen: Screen;
  emotionKey: string | null;
  theme: (typeof CHECKIN_THEMES)[keyof typeof CHECKIN_THEMES];
  isHQTheme?: boolean;
}) {
  if (screen === "names" || screen === "thankyou") return null;
  const total = screenCount(emotionKey);
  const current = screenIndex(screen, emotionKey) + 1;
  return (
    <div className="px-6 pt-3">
      <div className="rounded-2xl px-4 py-3 shadow-sm" style={{ background: isHQTheme ? "rgba(147,51,234,0.22)" : theme.card, border: isHQTheme ? "1px solid rgba(147,51,234,0.35)" : undefined }}>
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
  audioEnabled,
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
  audioEnabled: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const Icon = iconFor(icon);

  function handleSpeak(e: React.MouseEvent) {
    e.stopPropagation();
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(`${childLabel}. ${helperText}`);
    utt.rate = 0.9;
    window.speechSynthesis.speak(utt);
  }

  return (
    <motion.div
      data-testid={`emotion-${emotionKey}`}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}
      whileTap={reduceMotion ? {} : { scale: 0.96 }}
      whileHover={reduceMotion ? {} : { scale: 1.02, y: -2, boxShadow: `0 0 0 6px ${border}33, 0 14px 32px ${border}30` }}
      className="relative overflow-hidden rounded-3xl p-4 text-left shadow-md cursor-pointer"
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
      {audioEnabled && "speechSynthesis" in window && (
        <button
          type="button"
          aria-label={`Listen to ${label}`}
          onClick={handleSpeak}
          className="absolute bottom-2 right-2 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full opacity-70 hover:opacity-100 transition-opacity"
          style={{ background: "rgba(255,255,255,0.65)", color: border }}
        >
          <Volume2 size={14} />
        </button>
      )}
    </motion.div>
  );
}

// ────────── Breathing Exercise ──────────
type BreathPhase = "inhale" | "hold" | "exhale" | "rest";
const BREATH_PHASES: { phase: BreathPhase; label: string; duration: number }[] = [
  { phase: "inhale", label: "Breathe in...", duration: 4000 },
  { phase: "hold", label: "Hold...", duration: 2000 },
  { phase: "exhale", label: "Breathe out...", duration: 6000 },
  { phase: "rest", label: "Rest...", duration: 1500 },
];

function BreathingExercise({
  onDone,
  onSkip,
  theme,
  reduceMotion,
}: {
  onDone: () => void;
  onSkip: () => void;
  theme: (typeof CHECKIN_THEMES)[keyof typeof CHECKIN_THEMES];
  reduceMotion: boolean;
}) {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [cycle, setCycle] = useState(0);
  const totalCycles = 2;

  useEffect(() => {
    if (reduceMotion) {
      const total = BREATH_PHASES.reduce((s, p) => s + p.duration, 0) * totalCycles;
      const t = window.setTimeout(onDone, total);
      return () => clearTimeout(t);
    }
    const p = BREATH_PHASES[phaseIdx];
    const t = window.setTimeout(() => {
      const nextIdx = (phaseIdx + 1) % BREATH_PHASES.length;
      if (nextIdx === 0) {
        const nextCycle = cycle + 1;
        if (nextCycle >= totalCycles) { onDone(); return; }
        setCycle(nextCycle);
      }
      setPhaseIdx(nextIdx);
    }, p.duration);
    return () => clearTimeout(t);
  }, [phaseIdx, cycle, onDone, reduceMotion]);

  const phase = BREATH_PHASES[phaseIdx];
  const isExpanding = phase.phase === "inhale";
  const circleScale = phase.phase === "inhale" ? 1.6 : phase.phase === "hold" ? 1.6 : 1;

  return (
    <div className="flex flex-col h-full items-center justify-center gap-8 px-8" style={{ background: `linear-gradient(135deg, ${theme.soft}, ${theme.card})` }}>
      <div className="text-center">
        <h2 className="text-3xl font-bold" style={{ color: theme.text }}>Breathing Exercise</h2>
        <p className="text-base opacity-70 mt-2" style={{ color: theme.text }}>Follow the circle. Breathe with it.</p>
      </div>
      <div className="relative flex items-center justify-center" style={{ width: 260, height: 260 }}>
        {/* Outer ring */}
        <motion.div
          className="absolute rounded-full"
          animate={{ scale: circleScale }}
          transition={{ duration: reduceMotion ? 0 : phase.duration / 1000, ease: isExpanding ? "easeIn" : "easeOut" }}
          style={{ width: 140, height: 140, background: `${theme.btn}22`, border: `3px solid ${theme.btn}55` }}
        />
        {/* Inner filled circle */}
        <motion.div
          className="rounded-full flex items-center justify-center"
          animate={{ scale: circleScale }}
          transition={{ duration: reduceMotion ? 0 : phase.duration / 1000, ease: isExpanding ? "easeIn" : "easeOut" }}
          style={{ width: 100, height: 100, background: theme.btn }}
        >
          <Wind size={32} color="#fff" />
        </motion.div>
      </div>
      <div className="text-center">
        <motion.p
          key={phase.phase}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-2xl font-bold"
          style={{ color: theme.text }}
        >
          {phase.label}
        </motion.p>
        <p className="text-sm opacity-60 mt-2" style={{ color: theme.text }}>Cycle {cycle + 1} of {totalCycles}</p>
      </div>
      <button onClick={onSkip} className="px-6 py-2 rounded-full text-sm font-bold border-2" style={{ borderColor: theme.btn, color: theme.btn, background: "transparent" }}>
        Skip
      </button>
    </div>
  );
}

// ────────── Thank You Animations ──────────
function ConfettiBurst({ reduceMotion }: { reduceMotion: boolean }) {
  if (reduceMotion) return null;
  const pieces = Array.from({ length: 16 }, (_, i) => ({
    id: i,
    color: ["#fbbf24", "#f472b6", "#60a5fa", "#34d399", "#a78bfa", "#fb923c"][i % 6],
    left: `${5 + (i / 16) * 90}%`,
    animDelay: `${(i * 0.08).toFixed(2)}s`,
    size: 8 + (i % 3) * 4,
    rotation: (i * 23) % 360,
  }));
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute top-0 rounded-sm"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            background: p.color,
            transform: `rotate(${p.rotation}deg)`,
            animation: `confettiFall 2.4s ease-in forwards`,
            animationDelay: p.animDelay,
          }}
        />
      ))}
    </div>
  );
}

function CalmRipples({ border, reduceMotion }: { border: string; reduceMotion: boolean }) {
  if (reduceMotion) return null;
  return (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="absolute rounded-full"
          style={{
            width: 80 + i * 80,
            height: 80 + i * 80,
            border: `2px solid ${border}`,
            opacity: 0,
            animation: `calmRipple 3s ease-out infinite`,
            animationDelay: `${i * 0.9}s`,
          }}
        />
      ))}
    </div>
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

  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    retryQueue().then(() => setOfflineCount(getQueue().length));
    // Retry on tab focus
    function onVisible() {
      if (document.visibilityState === "visible") {
        retryQueue().then(() => setOfflineCount(getQueue().length));
      }
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  useEffect(() => {
    if (screen === "note" && noteRef.current) {
      window.setTimeout(() => noteRef.current?.focus(), 90);
    }
    setAnnouncement(progressLabel(screen, selectedEmotion));
  }, [screen, selectedEmotion]);

  const { data: pupils = [] } = useQuery<Pupil[]>({ queryKey: ["/api/pupils"] });

  // Fetch today's check-ins so done tiles show the emotion that was reported
  const { data: todayCheckins = [] } = useQuery<Checkin[]>({
    queryKey: ["/api/checkins", { date: getLocalDateStr() }],
    queryFn: () => fetch(`/api/checkins?date=${getLocalDateStr()}`).then((r) => r.json()),
    enabled: doneCount > 0,
    staleTime: 30_000,
  });

  // Map pupilId → most recent emotionKey for today
  const emotionByPupil = useMemo<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const c of todayCheckins) {
      if (c.pupilId) map[c.pupilId] = c.emotionKey;
    }
    return map;
  }, [todayCheckins]);

  const [offlineCount, setOfflineCount] = useState(() => getQueue().length);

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
      void emitEconomyEvent({
        toolKey: "checkin",
        eventType: "session_completed",
        pupilId: payload.pupilId,
        amount: 1,
        attemptId: `checkin:${payload.pupilId}:${body.dateLocal}:${body.periodKey}`,
        meta: {
          dateLocal: body.dateLocal,
          periodKey: body.periodKey,
          emotionKey: payload.emotionKey,
          intensity: payload.intensity,
          contextKey: payload.contextKey ?? null,
          helpKey: payload.helpKey ?? null,
        },
      }).catch(() => {});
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
    window.setTimeout(() => {
      setDoneCount(countDoneForPeriod(currentPeriod.current));
      setOfflineCount(getQueue().length);
    }, 300);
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
    if (helpKey === "breathing") {
      // Store the help key and show the breathing interstitial before submitting
      setSelectedHelp("breathing");
      setScreen("breathing");
    } else {
      submitCheckin(helpKey, selectedContext ?? undefined, note.trim() || undefined);
    }
  }

  const handleBreathingDone = useCallback(() => {
    submitCheckin("breathing", selectedContext ?? undefined, note.trim() || undefined);
  }, [selectedContext, note, selectedPupil, selectedEmotion, selectedIntensity]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const isHQTheme = settings.theme === "Inside Out HQ";

  return (
    <main className="checkin-root h-screen w-screen overflow-hidden flex flex-col select-none" style={{ background: theme.bg, fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif" }}>
      {/* HQ arch backdrop — renders when Inside Out HQ theme is active */}
      {isHQTheme && (
        <div className="hq-arch-backdrop" aria-hidden="true">
          <div className="hq-mindworld-sky" />
          <div className="hq-arch hq-arch--left" />
          <div className="hq-arch hq-arch--center" />
          <div className="hq-arch hq-arch--right" />
          <div className="hq-console-glow" />
          <div className="hq-floor" />
        </div>
      )}
      {/* Screen reader announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</div>
      {/* Offline badge */}
      {offlineCount > 0 && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-full text-xs font-bold text-white shadow-md" style={{ background: "#d97706" }}>
          {offlineCount} check-in{offlineCount !== 1 ? "s" : ""} waiting to sync
        </div>
      )}
      <AnimatePresence mode="wait">
        {screen === "names" && (() => {
          const totalPupils = pupils.length;
          const allDone = totalPupils > 0 && doneCount >= totalPupils;
          const pct = totalPupils > 0 ? Math.round((doneCount / totalPupils) * 100) : 0;

          return (
            <motion.div key="names" className="flex flex-col h-full relative" style={{ zIndex: 2 }} {...(settings.reduceMotion ? fade : slide(-1))}>
              {/* Memory orb particles — glowing emotion-coloured spheres drifting through HQ */}
              {!settings.reduceMotion && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 1 }} aria-hidden="true">
                  {[
                    { size: 26, top: "8%",  left: "6%",  delay: "0s"   },
                    { size: 18, top: "18%", left: "88%", delay: "0.7s"  },
                    { size: 32, top: "48%", left: "5%",  delay: "1.3s"  },
                    { size: 15, top: "72%", left: "85%", delay: "0.4s"  },
                    { size: 24, top: "35%", left: "92%", delay: "2.0s"  },
                    { size: 20, top: "62%", left: "4%",  delay: "1.0s"  },
                    { size: 12, top: "12%", left: "52%", delay: "1.6s"  },
                    { size: 30, top: "80%", left: "48%", delay: "0.5s"  },
                  ].map((p, i) => {
                    const orbColor = EMOTIONS[i % EMOTIONS.length].bgTo;
                    return (
                      <div
                        key={i}
                        className="absolute rounded-full"
                        style={{
                          width: p.size,
                          height: p.size,
                          top: p.top,
                          left: p.left,
                          background: `radial-gradient(circle at 38% 32%, rgba(255,255,255,0.55) 0%, transparent 55%), ${orbColor}`,
                          boxShadow: `0 0 ${Math.round(p.size * 1.2)}px ${Math.round(p.size * 0.4)}px ${orbColor}40`,
                          animation: `checkinFloat ${3 + (i % 3)}s ease-in-out ${p.delay} infinite alternate, checkinOrbPulse ${2 + (i % 2)}s ease-in-out ${p.delay} infinite alternate`,
                        }}
                      />
                    );
                  })}
                </div>
              )}
              <header className="shrink-0 flex items-center justify-between px-6 py-3" style={{ background: theme.soft }}>
                <button data-testid="checkin-back-home" onClick={() => setLocation("/")} className="flex items-center gap-1 text-sm font-semibold opacity-70 hover:opacity-100" style={{ color: theme.text }}>
                  <ArrowLeft size={15} /> Home
                </button>
                <div className="text-center">
                  <h1 className="text-2xl font-bold" style={{ color: theme.text }}>Emotional Check-In</h1>
                  <p className="text-xs opacity-70 mt-0.5" style={{ color: theme.text }}>{isHQTheme ? "Step up to the console. Which feeling is in charge today?" : "Choose your name, then tell us how today feels."}</p>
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
                    <p className="text-2xl font-bold" style={{ color: theme.text }}>{isHQTheme ? "Tap your memory orb to begin." : "Tap your name to start."}</p>
                    <p className="text-sm opacity-70 mt-1" style={{ color: theme.text }}>{isHQTheme ? "Every feeling matters in Headquarters." : "Be honest. There are no right or wrong feelings."}</p>
                  </div>
                  <div className="grid gap-2 h-[calc(100%-6rem)]" style={{ gridTemplateColumns: "repeat(4, 1fr)", gridTemplateRows: "repeat(7, 1fr)" }}>
                    {pupils.map((pupil, index) => {
                      const done = isDone(pupil.id, currentPeriod.current);
                      const pal = NAME_PALETTES[index % NAME_PALETTES.length];
                      const doneEmotionKey = done ? emotionByPupil[pupil.id] : undefined;
                      const doneEmotion = doneEmotionKey ? EMOTIONS.find((e) => e.key === doneEmotionKey) : undefined;
                      const isHighConcern = doneEmotionKey ? HIGH_CONCERN.has(doneEmotionKey) : false;
                      return (
                        <motion.button
                          key={pupil.id}
                          data-testid={`name-${pupil.id}`}
                          onClick={() => handleNameTap(pupil)}
                          whileTap={settings.reduceMotion ? {} : { scale: 0.96 }}
                          whileHover={settings.reduceMotion || done ? {} : {
                            scale: 1.05,
                            boxShadow: `0 6px 22px ${pal.to}88, 0 0 32px 8px ${pal.to}44`,
                          }}
                          className="relative rounded-3xl flex flex-col items-center justify-center gap-1 font-bold transition-all duration-150 overflow-hidden"
                          style={{
                            background: done
                              ? doneEmotion
                                ? `linear-gradient(135deg, ${doneEmotion.bgFrom}99, ${doneEmotion.bgTo}88)`
                                : "linear-gradient(135deg, #e5e7eb, #d1d5db)"
                              : `linear-gradient(135deg, ${pal.from}, ${pal.to})`,
                            color: done ? (doneEmotion ? doneEmotion.border : "#6b7280") : pal.text,
                            border: done
                              ? `2px solid ${doneEmotion ? doneEmotion.border + "88" : "#d1d5db"}`
                              : `2px solid ${pal.to}`,
                            boxShadow: done
                              ? isHighConcern && !settings.reduceMotion
                                ? `0 0 0 3px #ef444488, 0 4px 12px #ef444433`
                                : "none"
                              : `0 4px 14px ${pal.to}55, 0 0 18px 2px ${pal.to}28`,
                            filter: done ? "saturate(0.65) brightness(1.02)" : "none",
                            opacity: done ? 0.8 : 1,
                          }}
                          animate={isHighConcern && !settings.reduceMotion ? { boxShadow: [`0 0 0 2px #ef444455`, `0 0 0 5px #ef444488`, `0 0 0 2px #ef444455`] } : {}}
                          transition={isHighConcern && !settings.reduceMotion ? { duration: 2, repeat: Infinity } : {}}
                        >
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-white/55 text-sm">{pupil.firstName.charAt(0)}</span>
                          <span className="text-sm font-bold leading-tight px-1 text-center">{pupil.firstName}</span>
                          {done ? (
                            <span className="absolute top-1.5 right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-base leading-none">
                              {doneEmotion ? doneEmotion.emoji : <Check size={14} />}
                            </span>
                          ) : null}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          );
        })()}

        {screen !== "names" ? <ScreenProgress screen={screen} emotionKey={selectedEmotion} theme={theme} isHQTheme={isHQTheme} /> : null}

        {screen === "emotions" && selectedPupil ? (
          <motion.div key="emotions" className="flex flex-col h-full" style={{ position: "relative", zIndex: 2 }} {...(settings.reduceMotion ? fade : slide(1))}>
            <StageHeader title={`Hi ${selectedPupil.firstName}. How are you feeling today?`} subtitle={isHQTheme ? "Which emotion is taking the controls right now?" : "You can be honest here. We use this to understand how to help."} onBack={resetToNames} backTestId="emotion-back" theme={theme} />
            <div className="px-6 pt-4">
              <div className="rounded-2xl px-4 py-3 shadow-sm" style={{ background: isHQTheme ? "rgba(147,51,234,0.22)" : theme.card, border: isHQTheme ? "1px solid rgba(147,51,234,0.35)" : undefined }}>
                <p className="text-sm font-semibold" style={{ color: theme.text }}>Pick the feeling that fits best right now.</p>
              </div>
            </div>
            <div className="flex-1 overflow-hidden p-4">
              <div className="grid gap-3 h-full" style={{ gridTemplateColumns: "repeat(5, 1fr)", gridTemplateRows: "repeat(2, 1fr)" }}>
                {emotions.map((e) => (
                  <EmotionCard key={e.key} emotionKey={e.key} label={e.label} childLabel={e.childLabel} helperText={e.helperText} bgFrom={e.bgFrom} bgTo={e.bgTo} border={e.border} icon={e.icon} selected={selectedEmotion === e.key} onClick={() => handleEmotionSelect(e.key)} reduceMotion={settings.reduceMotion} audioEnabled={settings.audioEnabled} />
                ))}
              </div>
            </div>
          </motion.div>
        ) : null}

        {screen === "intensity" && selectedPupil && selectedEmotionInfo ? (
          <motion.div key="intensity" className="flex flex-col h-full" style={{ position: "relative", zIndex: 2 }} {...(settings.reduceMotion ? fade : slide(1))}>
            <StageHeader
              title="How big is this feeling today?"
              subtitle={selectedEmotionConcern ? "This helps us understand how strong it feels." : "This helps us understand how strongly you feel it."}
              onBack={() => setScreen("emotions")}
              backTestId="intensity-back"
              theme={theme}
            />
            <div className="flex-1 px-6 py-5 flex flex-col gap-5">
              <div className="rounded-[28px] p-5 shadow-sm" style={{
                background: isHQTheme ? `linear-gradient(135deg, ${selectedEmotionInfo.bgFrom}99, ${selectedEmotionInfo.border}66)` : theme.card,
                border: isHQTheme ? `1.5px solid ${selectedEmotionInfo.border}bb` : undefined,
              }}>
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
                  const circleSize = 32 + option.value * 20; // 52, 72, 92
                  const emotionBorder = selectedEmotionInfo?.border ?? theme.btn;
                  const emotionBgFrom = selectedEmotionInfo?.bgFrom ?? theme.card;
                  return (
                    <motion.button
                      key={option.value}
                      data-testid={`intensity-${option.value}`}
                      onClick={() => handleIntensitySelect(option.value)}
                      whileTap={settings.reduceMotion ? {} : { scale: 0.95 }}
                      whileHover={settings.reduceMotion ? {} : { scale: 1.02, y: -2 }}
                      className="rounded-[30px] p-6 flex flex-col items-center gap-3 shadow-md text-center"
                      style={{
                        background: isHQTheme ? `linear-gradient(160deg, ${emotionBgFrom}99, ${emotionBorder}66)` : theme.card,
                        border: isHQTheme ? `2px solid ${emotionBorder}bb` : `2px solid ${theme.soft}`,
                        boxShadow: isHQTheme ? `0 0 32px ${emotionBorder}66, inset 0 1px 0 rgba(255,255,255,0.12)` : undefined,
                      }}
                    >
                      <motion.div
                        className="rounded-full flex items-center justify-center shrink-0"
                        animate={option.value === 3 && !settings.reduceMotion ? { scale: [1, 1.08, 1], boxShadow: [`0 0 0 0px ${emotionBorder}44`, `0 0 0 8px ${emotionBorder}22`, `0 0 0 0px ${emotionBorder}44`] } : {}}
                        transition={option.value === 3 ? { duration: 1.8, repeat: Infinity } : {}}
                        style={{
                          width: circleSize,
                          height: circleSize,
                          background: `radial-gradient(circle, ${emotionBgFrom}, ${emotionBorder}99)`,
                        }}
                      />
                      <div>
                        <p className="text-xs uppercase tracking-wide opacity-60" style={{ color: theme.text }}>Level {option.value}</p>
                        <p className="text-2xl font-bold mt-1" style={{ color: theme.text }}>{label}</p>
                        <p className="text-xs mt-1.5 opacity-70" style={{ color: theme.text }}>{option.helperText}</p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : null}

        {screen === "context" && selectedPupil && selectedEmotion ? (
          <motion.div key="context" className="flex flex-col h-full" style={{ position: "relative", zIndex: 2 }} {...(settings.reduceMotion ? fade : slide(1))}>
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
          <motion.div key="note" className="flex flex-col h-full" style={{ position: "relative", zIndex: 2 }} {...(settings.reduceMotion ? fade : slide(1))}>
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
              <div className="w-full max-w-4xl rounded-[28px] p-4 shadow-sm" style={{ background: isHQTheme ? "rgba(147,51,234,0.22)" : theme.card, border: isHQTheme ? "1px solid rgba(147,51,234,0.35)" : undefined }}>
                <p className="text-sm font-bold mb-3" style={{ color: theme.text }}>Quick sentence starters</p>
                <div className="flex flex-wrap gap-2">
                  {sentenceStartersFor(selectedEmotion).map((starter) => (
                    <button key={starter} type="button" onClick={() => setNote((prev) => appendStarter(prev, starter).slice(0, 280))} className="px-3 py-2 rounded-full text-sm font-semibold" style={{ background: theme.soft, color: theme.text }}>
                      {starter}
                    </button>
                  ))}
                  {NOTE_EMOJIS.map((emoji) => (
                    <button key={emoji} type="button" onClick={() => setNote((prev) => (prev + emoji).slice(0, 280))} className="px-2.5 py-2 rounded-full text-lg" style={{ background: theme.soft }}>
                      {emoji}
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
                  onChange={(e) => setNote(e.target.value.slice(0, 280))}
                  placeholder={selectedEmotionPositive ? "You could write about something lovely, exciting, or special..." : "You could write a few words if you want to..."}
                  rows={6}
                  className="w-full rounded-[30px] p-6 text-lg resize-none outline-none shadow-md"
                  style={{ background: isHQTheme ? "rgba(147,51,234,0.22)" : theme.card, border: isHQTheme ? "1.5px solid rgba(147,51,234,0.45)" : undefined, color: theme.text, fontFamily: "inherit" }}
                />
                <span className="absolute bottom-4 right-5 text-xs font-semibold opacity-45" style={{ color: theme.text }}>{note.length} / 280</span>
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
          <motion.div key="help" className="flex flex-col h-full" style={{ position: "relative", zIndex: 2 }} {...(settings.reduceMotion ? fade : slide(1))}>
            <StageHeader title="What might help right now?" subtitle="Pick one if it would help. You can also skip." onBack={() => setScreen("note")} backTestId="help-back" skipAction={() => submitCheckin(undefined, selectedContext ?? undefined, note.trim() || undefined)} skipTestId="help-skip" theme={theme} />
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="grid grid-cols-5 gap-4 w-full max-w-5xl">
                {HELP_OPTIONS.map((h) => {
                  const Icon = iconFor(h.icon);
                  return (
                    <motion.button key={h.key} data-testid={`help-${h.key}`} onClick={() => handleHelpSelect(h.key)} whileTap={settings.reduceMotion ? {} : { scale: 0.96 }} whileHover={settings.reduceMotion ? {} : { scale: 1.02, y: -2 }} className="flex flex-col items-center gap-3 p-5 rounded-[28px] shadow-md font-bold transition-all text-center" style={{ background: isHQTheme ? "rgba(147,51,234,0.18)" : theme.card, border: isHQTheme ? "1.5px solid rgba(147,51,234,0.45)" : undefined, boxShadow: isHQTheme ? "0 0 18px rgba(147,51,234,0.22)" : undefined, color: theme.text, minHeight: 156 }}>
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

        {screen === "breathing" && selectedPupil ? (
          <motion.div key="breathing" className="h-full" style={{ position: "relative", zIndex: 2 }} {...fade}>
            <BreathingExercise
              onDone={handleBreathingDone}
              onSkip={handleBreathingDone}
              theme={theme}
              reduceMotion={settings.reduceMotion}
            />
          </motion.div>
        ) : null}

        {screen === "thankyou" && selectedPupil ? (
          <motion.div key="thankyou" className="relative flex flex-col h-full items-center justify-center gap-6 px-8 overflow-hidden" {...fade} style={{ position: "relative", zIndex: 2, background: isHQTheme ? "transparent" : `linear-gradient(135deg, ${theme.soft}, ${theme.card})` }}>
            {/* Emotion-aware background animation */}
            {selectedEmotionPositive
              ? <ConfettiBurst reduceMotion={settings.reduceMotion} />
              : selectedEmotionConcern
              ? <CalmRipples border={selectedEmotionInfo?.border ?? theme.btn} reduceMotion={settings.reduceMotion} />
              : null}
            <div className="relative z-10 inline-flex h-24 w-24 items-center justify-center rounded-[30px] text-white shadow-xl" style={{ background: theme.btn }}>
              <Check size={46} />
            </div>
            <div className="relative z-10 text-center max-w-2xl">
              <h2 className="text-4xl font-bold mb-2" style={{ color: theme.text }}>{thankYou.title}</h2>
              <p className="text-lg opacity-80" style={{ color: theme.text }}>{thankYou.subtitle}</p>
              {thankYou.helpEcho ? <p className="text-sm mt-3 font-semibold" style={{ color: theme.text }}>{thankYou.helpEcho}</p> : null}
              <p className="text-sm mt-3 opacity-70" style={{ color: theme.text }}>{thankYou.footer}</p>
            </div>
            {selectedEmotionInfo ? (
              <div className="relative z-10 inline-flex items-center gap-3 rounded-full px-5 py-3 shadow-sm" style={{ background: isHQTheme ? "rgba(147,51,234,0.28)" : theme.card, border: isHQTheme ? "1.5px solid rgba(147,51,234,0.5)" : undefined, color: theme.text }}>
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
            <div className="relative z-10 flex flex-col items-center gap-2">
              <ProgressBar onDone={resetToNames} reduceMotion={settings.reduceMotion} />
              <button data-testid="thankyou-back" onClick={resetToNames} className="mt-2 px-6 py-2 rounded-full text-sm font-bold text-white shadow" style={{ background: theme.btn }}>
                Back to names
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
