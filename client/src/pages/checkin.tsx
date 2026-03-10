import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Sun, Droplets, Flame, AlertTriangle, Leaf, Wind, Gem, Heart, Moon, Star,
  ChevronLeft, LayoutDashboard, ArrowLeft, SkipForward,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import {
  EMOTIONS, HELP_OPTIONS, CONTEXT_OPTIONS, PERIODS, CONCERN_EMOTIONS,
  getPeriodKey, getLocalDateStr, getLocalTimeStr,
  CHECKIN_THEMES, loadSettings, markDone, isDone, addToQueue, getQueue, clearQueue,
  getDoneMap, clearDoneMap, countDoneForPeriod,
  type ThemeName, type CheckinSettings,
} from "@/modules/checkin/constants";
import type { Pupil } from "@shared/schema";

type Screen = "names" | "emotions" | "context" | "note" | "help" | "thankyou";

const ICON_MAP: Record<string, React.ReactNode> = {
  Sun:           <Sun size={36} />,
  Droplets:      <Droplets size={36} />,
  Flame:         <Flame size={36} />,
  AlertTriangle: <AlertTriangle size={36} />,
  Leaf:          <Leaf size={36} />,
  Wind:          <Wind size={36} />,
  Gem:           <Gem size={36} />,
  Heart:         <Heart size={36} />,
  Moon:          <Moon size={36} />,
  Star:          <Star size={36} />,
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

const NAME_EMOJIS = [
  "🦁","🐯","🦊","🐻","🐼","🐨","🐸","🦋",
  "🐬","🦄","🐙","🦉","🐧","🦜","🐺","🦝",
  "🐮","🦩","🐝","🦔","🐱","🦕","🐳","🦭",
  "🦤","🐦","🐊","🦀",
];

function EmotionCard({
  emotionKey, label, bgFrom, bgTo, border, icon, emoji,
  selected, onClick, reduceMotion,
}: {
  emotionKey: string; label: string; bgFrom: string; bgTo: string;
  border: string; icon: string; emoji: string;
  selected: boolean; onClick: () => void; reduceMotion: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <motion.button
      data-testid={`emotion-${emotionKey}`}
      onClick={onClick}
      whileTap={reduceMotion ? {} : { scale: 0.93 }}
      whileHover={reduceMotion ? {} : { scale: 1.05, y: -3 }}
      className="relative flex flex-col items-center justify-center rounded-2xl shadow-md transition-all duration-200 overflow-hidden select-none"
      style={{
        background: `linear-gradient(135deg, ${bgFrom}, ${bgTo})`,
        border: selected ? `3px solid ${border}` : "2px solid transparent",
        boxShadow: selected ? `0 0 0 3px ${border}44, 0 8px 24px ${border}33` : undefined,
        minHeight: 130,
      }}
    >
      {!imgFailed && (
        <img
          src={`/api/insideout/${emotionKey}`}
          alt={label}
          onError={() => setImgFailed(true)}
          onLoad={() => setImgLoaded(true)}
          className={`absolute inset-0 w-full h-full object-cover rounded-2xl transition-opacity duration-300 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div className={`flex flex-col items-center gap-1 px-2 py-3 ${imgLoaded && !imgFailed ? "opacity-0 pointer-events-none" : ""}`}>
        <div style={{ color: border }} className="mb-1">{ICON_MAP[icon]}</div>
        <span className="font-display text-sm font-bold text-center leading-tight" style={{ color: "#1e1b4b" }}>{label}</span>
        <span className="text-xl">{emoji}</span>
      </div>
      {selected && (
        <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: border }}>✓</div>
      )}
    </motion.button>
  );
}

function ProgressBar({ onDone, reduceMotion }: { onDone: () => void; reduceMotion: boolean }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const duration = 3000;
    let frame: number;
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
    <div className="w-48 h-2 rounded-full overflow-hidden bg-white/30">
      <div className="h-full rounded-full transition-none" style={{ width: `${progress * 100}%`, background: "rgba(255,255,255,0.8)" }} />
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

  const [settings, setSettings] = useState<CheckinSettings>(loadSettings);
  const theme = CHECKIN_THEMES[settings.theme];

  const [screen, setScreen] = useState<Screen>("names");
  const [selectedPupil, setSelectedPupil] = useState<Pupil | null>(null);
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);
  const [selectedContext, setSelectedContext] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [alreadyDone, setAlreadyDone] = useState(false);
  const [showRecheckPrompt, setShowRecheckPrompt] = useState(false);
  const currentPeriod = useRef(getPeriodKey());
  const noteRef = useRef<HTMLTextAreaElement>(null);

  const [doneCount, setDoneCount] = useState(() => countDoneForPeriod(getPeriodKey()));

  useEffect(() => { retryQueue(); }, []);

  useEffect(() => {
    if (screen === "note" && noteRef.current) {
      setTimeout(() => noteRef.current?.focus(), 100);
    }
  }, [screen]);

  const { data: pupils = [] } = useQuery<Pupil[]>({
    queryKey: ["/api/pupils"],
  });

  const checkinMutation = useMutation({
    mutationFn: async (payload: {
      pupilId: string; emotionKey: string; helpKey?: string;
      contextKey?: string; note?: string;
    }) => {
      const now = new Date();
      const body = {
        pupilId: payload.pupilId,
        dateLocal: getLocalDateStr(),
        timeLocal: getLocalTimeStr(),
        timestampUtc: now.toISOString(),
        periodKey: currentPeriod.current,
        emotionKey: payload.emotionKey,
        helpKey: payload.helpKey ?? null,
        contextKey: payload.contextKey ?? null,
        note: payload.note ?? null,
      };
      try {
        await apiRequest("POST", "/api/checkins", body);
      } catch {
        addToQueue({ ...body, timestampUtc: now.toISOString() });
      }
      markDone(payload.pupilId, currentPeriod.current);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/checkins"] }); },
  });

  const emotions = settings.showNostalgia ? EMOTIONS : EMOTIONS.filter((e) => e.key !== "nostalgia");

  function nextAfter(from: "emotions" | "context" | "note", emotionKey?: string): Screen | "submit" {
    const key = emotionKey ?? selectedEmotion;
    const isConcern = key ? CONCERN_EMOTIONS.has(key) : false;
    if (from === "emotions" && settings.showContext) return "context";
    if (from !== "note" && settings.showNote) return "note";
    if (settings.showHelp && isConcern) return "help";
    return "submit";
  }

  function handleNameTap(pupil: Pupil) {
    currentPeriod.current = getPeriodKey();
    const done = isDone(pupil.id, currentPeriod.current);
    setSelectedPupil(pupil);
    if (done) { setAlreadyDone(true); setShowRecheckPrompt(true); }
    else { setAlreadyDone(false); setScreen("emotions"); }
  }

  function handleEmotionSelect(emotionKey: string) {
    setSelectedEmotion(emotionKey);
    const next = nextAfter("emotions", emotionKey);
    if (next === "submit") submitCheckin(emotionKey, undefined);
    else setScreen(next);
  }

  function handleContextSelect(contextKey: string) {
    setSelectedContext(contextKey);
    const next = nextAfter("context");
    if (next === "submit") submitCheckin(selectedEmotion!, undefined, contextKey);
    else setScreen(next);
  }

  function handleSkipContext() {
    setSelectedContext(null);
    const next = nextAfter("context");
    if (next === "submit") submitCheckin(selectedEmotion!, undefined, undefined);
    else setScreen(next);
  }

  function handleNoteDone() {
    const isConcern = selectedEmotion ? CONCERN_EMOTIONS.has(selectedEmotion) : false;
    if (settings.showHelp && isConcern) setScreen("help");
    else submitCheckin(selectedEmotion!, undefined, selectedContext ?? undefined, note.trim() || undefined);
  }

  function handleSkipNote() {
    setNote("");
    const isConcern = selectedEmotion ? CONCERN_EMOTIONS.has(selectedEmotion) : false;
    if (settings.showHelp && isConcern) setScreen("help");
    else submitCheckin(selectedEmotion!, undefined, selectedContext ?? undefined, undefined);
  }

  function handleHelpSelect(helpKey: string) {
    submitCheckin(selectedEmotion!, helpKey, selectedContext ?? undefined, note.trim() || undefined);
  }

  function handleSkipHelp() {
    submitCheckin(selectedEmotion!, undefined, selectedContext ?? undefined, note.trim() || undefined);
  }

  function submitCheckin(emotionKey: string, helpKey?: string, contextKey?: string, noteVal?: string) {
    if (!selectedPupil) return;
    checkinMutation.mutate({ pupilId: selectedPupil.id, emotionKey, helpKey, contextKey, note: noteVal });
    setScreen("thankyou");
    setTimeout(() => setDoneCount(countDoneForPeriod(currentPeriod.current)), 300);
  }

  function resetToNames() {
    setScreen("names");
    setSelectedPupil(null);
    setSelectedEmotion(null);
    setSelectedContext(null);
    setNote("");
    setAlreadyDone(false);
    setShowRecheckPrompt(false);
    setDoneCount(countDoneForPeriod(currentPeriod.current));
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
    exit:    { opacity: 0, x: dir * -40 },
    transition: { duration: settings.reduceMotion ? 0 : 0.22 },
  });

  return (
    <main
      className="h-screen w-screen overflow-hidden flex flex-col select-none"
      style={{ background: theme.bg, fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif" }}
    >
      <AnimatePresence mode="wait">

        {/* ── NAMES ──────────────────────────────────────────────── */}
        {screen === "names" && (() => {
          const periodInfo = PERIODS.find((p) => p.key === currentPeriod.current);
          const totalPupils = pupils.length;
          const allDone = totalPupils > 0 && doneCount >= totalPupils;
          const pct = totalPupils > 0 ? Math.round((doneCount / totalPupils) * 100) : 0;

          return (
            <motion.div key="names" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(-1))}>
              <header className="shrink-0 flex items-center justify-between px-6 py-2.5" style={{ background: theme.soft }}>
                <button
                  data-testid="checkin-back-home"
                  onClick={() => setLocation("/")}
                  className="flex items-center gap-1 text-sm font-semibold opacity-50 hover:opacity-80 transition-opacity"
                  style={{ color: theme.text }}
                >
                  <ArrowLeft size={15} /> Home
                </button>
                <h1 className="text-2xl font-bold text-center" style={{ color: theme.text }}>
                  🧡 How are you feeling today?
                </h1>
                <button
                  data-testid="checkin-dashboard-btn"
                  onClick={() => setLocation("/checkin-dashboard")}
                  className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full opacity-40 hover:opacity-70 transition-opacity"
                  style={{ background: theme.card, color: theme.text }}
                >
                  <LayoutDashboard size={13} /> Dashboard
                </button>
              </header>

              {/* Participation strip */}
              {totalPupils > 0 && (
                <div data-testid="participation-strip" className="shrink-0 px-4 pt-2 pb-1 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs font-bold" style={{ color: theme.text }}>
                    <span className="opacity-60">
                      {periodInfo ? `${periodInfo.label} · ${periodInfo.time}` : "Check-in"}
                    </span>
                    <span data-testid="participation-count" style={{ color: theme.btn }}>
                      {doneCount} of {totalPupils} checked in
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: `${theme.btn}22` }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: theme.btn }}
                    />
                  </div>
                </div>
              )}

              {showRecheckPrompt && selectedPupil && (
                <div className="shrink-0 mx-4 mt-2 rounded-2xl px-4 py-2.5 flex items-center gap-3" style={{ background: theme.soft, border: `2px solid ${theme.accent}` }}>
                  <span className="text-lg">🌟</span>
                  <div className="flex-1">
                    <p className="font-bold text-sm" style={{ color: theme.text }}>{selectedPupil.firstName} has already checked in this period!</p>
                    {settings.allowRecheck && <p className="text-xs opacity-70" style={{ color: theme.text }}>Would you like to check in again?</p>}
                  </div>
                  {settings.allowRecheck && (
                    <button onClick={() => { setShowRecheckPrompt(false); setScreen("emotions"); }}
                      className="px-3 py-1.5 rounded-full text-sm font-bold text-white shrink-0"
                      style={{ background: theme.btn }}>Check again</button>
                  )}
                  <button onClick={resetToNames}
                    className="px-3 py-1.5 rounded-full text-sm font-semibold opacity-60 shrink-0"
                    style={{ background: theme.card, color: theme.text }}>Back</button>
                </div>
              )}

              {/* All done screen */}
              {allDone ? (
                <motion.div
                  key="alldone"
                  data-testid="all-done-screen"
                  initial={settings.reduceMotion ? {} : { opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex-1 flex flex-col items-center justify-center gap-5 px-8"
                >
                  <motion.div
                    initial={settings.reduceMotion ? {} : { scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 280, damping: 18, delay: 0.1 }}
                    className="text-8xl"
                  >🌟</motion.div>
                  <div className="text-center">
                    <h2 className="text-4xl font-bold mb-1" style={{ color: theme.text }}>All done!</h2>
                    <p className="text-lg opacity-60" style={{ color: theme.text }}>
                      Everyone in P4 has checked in this period.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {EMOTIONS.map((e) => {
                      const cnt = pupils.filter((p) => isDone(p.id, currentPeriod.current) && getDoneMap()[`${p.id}_${currentPeriod.current}`]).length;
                      return cnt > 0 ? null : null;
                    })}
                    <span className="px-4 py-2 rounded-full font-bold text-sm" style={{ background: theme.card, color: theme.text }}>
                      {totalPupils} pupils · {periodInfo?.label ?? "This period"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-3 w-full max-w-xs mt-2">
                    <button
                      data-testid="btn-go-dashboard"
                      onClick={() => setLocation("/checkin-dashboard")}
                      className="w-full py-3 rounded-2xl font-bold text-white text-base shadow-md transition-transform active:scale-95"
                      style={{ background: theme.btn }}
                    >
                      📊 View Dashboard →
                    </button>
                    <button
                      data-testid="btn-reset-period"
                      onClick={handleResetPeriod}
                      className="w-full py-3 rounded-2xl font-bold text-base border-2 transition-transform active:scale-95"
                      style={{ borderColor: theme.btn, color: theme.btn, background: "transparent" }}
                    >
                      🔄 Reset for next period
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="flex-1 overflow-hidden px-3 pt-2 pb-2">
                  <div
                    className="grid gap-2 h-full"
                    style={{ gridTemplateColumns: "repeat(4, 1fr)", gridTemplateRows: "repeat(7, 1fr)" }}
                  >
                    {pupils.map((pupil, index) => {
                      const done = isDone(pupil.id, currentPeriod.current);
                      const pal = NAME_PALETTES[index % NAME_PALETTES.length];
                      const emoji = NAME_EMOJIS[index % NAME_EMOJIS.length];
                      return (
                        <motion.button
                          key={pupil.id}
                          data-testid={`name-${pupil.id}`}
                          onClick={() => handleNameTap(pupil)}
                          whileTap={settings.reduceMotion ? {} : { scale: 0.94 }}
                          className="relative rounded-2xl flex flex-col items-center justify-center gap-0.5 font-bold transition-all duration-150 overflow-hidden"
                          style={{
                            background: done
                              ? "linear-gradient(135deg, #e5e7eb, #d1d5db)"
                              : `linear-gradient(135deg, ${pal.from}, ${pal.to})`,
                            color: done ? "#9ca3af" : pal.text,
                            border: `2px solid ${done ? "#d1d5db" : pal.to}`,
                            boxShadow: done ? "none" : `0 2px 8px ${pal.to}44`,
                            filter: done ? "grayscale(55%)" : "none",
                            opacity: done ? 0.65 : 1,
                          }}
                        >
                          <span className="text-2xl leading-none">{emoji}</span>
                          <span className="text-sm font-bold leading-tight px-1 text-center">{pupil.firstName}</span>
                          {done && (
                            <span className="absolute top-1 right-1.5 text-xs font-bold opacity-70">✓</span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          );
        })()}

        {/* ── EMOTIONS ───────────────────────────────────────────── */}
        {screen === "emotions" && selectedPupil && (
          <motion.div key="emotions" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <header className="shrink-0 flex items-center gap-3 px-6 py-3" style={{ background: theme.soft }}>
              <button data-testid="emotion-back" onClick={() => setScreen("names")}
                className="flex items-center gap-1 text-sm font-semibold opacity-60 hover:opacity-100"
                style={{ color: theme.text }}>
                <ChevronLeft size={18} /> Back
              </button>
              <h2 className="flex-1 text-center text-xl font-bold" style={{ color: theme.text }}>
                Hi {selectedPupil.firstName}! How are you feeling? 🌟
              </h2>
              <div className="w-14" />
            </header>
            <div className="flex-1 overflow-hidden p-4">
              <div className="grid gap-3 h-full"
                style={{ gridTemplateColumns: `repeat(5, 1fr)`, gridTemplateRows: `repeat(2, 1fr)` }}>
                {emotions.map((e) => (
                  <EmotionCard key={e.key} emotionKey={e.key} label={e.label}
                    bgFrom={e.bgFrom} bgTo={e.bgTo} border={e.border} icon={e.icon} emoji={e.emoji}
                    selected={selectedEmotion === e.key}
                    onClick={() => handleEmotionSelect(e.key)}
                    reduceMotion={settings.reduceMotion} />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── CONTEXT ────────────────────────────────────────────── */}
        {screen === "context" && selectedPupil && (
          <motion.div key="context" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <header className="shrink-0 flex items-center gap-3 px-6 py-3" style={{ background: theme.soft }}>
              <button data-testid="context-back" onClick={() => setScreen("emotions")}
                className="flex items-center gap-1 text-sm font-semibold opacity-60 hover:opacity-100"
                style={{ color: theme.text }}>
                <ChevronLeft size={18} /> Back
              </button>
              <h2 className="flex-1 text-center text-xl font-bold" style={{ color: theme.text }}>
                Where is this feeling coming from? 🤔
              </h2>
              <button data-testid="context-skip" onClick={handleSkipContext}
                className="flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-full opacity-60 hover:opacity-100"
                style={{ background: theme.card, color: theme.text }}>
                <SkipForward size={14} /> Skip
              </button>
            </header>
            <div className="flex-1 overflow-hidden p-5">
              <div className="grid grid-cols-2 gap-4 h-full" style={{ gridTemplateRows: "repeat(2, 1fr)" }}>
                {CONTEXT_OPTIONS.map((c) => (
                  <motion.button
                    key={c.key}
                    data-testid={`context-${c.key}`}
                    onClick={() => handleContextSelect(c.key)}
                    whileTap={settings.reduceMotion ? {} : { scale: 0.96 }}
                    whileHover={settings.reduceMotion ? {} : { scale: 1.02 }}
                    className="flex flex-col items-center justify-center gap-3 rounded-3xl shadow-md"
                    style={{
                      background: `linear-gradient(135deg, ${c.bgFrom}, ${c.bgTo})`,
                      border: `2px solid ${c.border}`,
                      boxShadow: `0 4px 16px ${c.border}33`,
                    }}
                  >
                    <span className="text-6xl">{c.emoji}</span>
                    <span className="font-bold text-xl" style={{ color: "#1e1b4b" }}>{c.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── NOTE ───────────────────────────────────────────────── */}
        {screen === "note" && selectedPupil && (
          <motion.div key="note" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <header className="shrink-0 flex items-center gap-3 px-6 py-3" style={{ background: theme.soft }}>
              <button data-testid="note-back" onClick={() => setScreen(settings.showContext ? "context" : "emotions")}
                className="flex items-center gap-1 text-sm font-semibold opacity-60 hover:opacity-100"
                style={{ color: theme.text }}>
                <ChevronLeft size={18} /> Back
              </button>
              <div className="flex-1 text-center">
                <h2 className="text-xl font-bold" style={{ color: theme.text }}>Want to tell us a little more? 😊</h2>
                <p className="text-sm opacity-60 mt-0.5" style={{ color: theme.text }}>Just a few words — completely optional</p>
              </div>
              <button data-testid="note-skip" onClick={handleSkipNote}
                className="flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-full opacity-60 hover:opacity-100"
                style={{ background: theme.card, color: theme.text }}>
                <SkipForward size={14} /> Skip
              </button>
            </header>
            <div className="flex-1 flex flex-col items-center justify-center px-8 gap-4">
              <div className="w-full max-w-2xl relative">
                <textarea
                  ref={noteRef}
                  data-testid="note-textarea"
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 150))}
                  placeholder="Type here... 😊"
                  rows={5}
                  className="w-full rounded-3xl p-5 text-lg resize-none outline-none shadow-md"
                  style={{ background: theme.card, color: theme.text, fontFamily: "inherit" }}
                />
                <span className="absolute bottom-3 right-4 text-xs font-semibold opacity-40" style={{ color: theme.text }}>
                  {note.length} / 150
                </span>
              </div>
              <div className="flex gap-4">
                <button data-testid="note-skip-btn" onClick={handleSkipNote}
                  className="px-8 py-3 rounded-2xl text-base font-bold border-2 transition-all active:scale-95"
                  style={{ borderColor: theme.btn, color: theme.btn, background: "transparent" }}>
                  Skip →
                </button>
                <button data-testid="note-done-btn" onClick={handleNoteDone}
                  className="px-8 py-3 rounded-2xl text-base font-bold text-white shadow-md transition-all active:scale-95"
                  style={{ background: theme.btn }}>
                  Done ✓
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── HELP ───────────────────────────────────────────────── */}
        {screen === "help" && selectedPupil && (
          <motion.div key="help" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <header className="shrink-0 flex items-center gap-3 px-6 py-3" style={{ background: theme.soft }}>
              <button data-testid="help-back"
                onClick={() => setScreen(settings.showNote ? "note" : settings.showContext ? "context" : "emotions")}
                className="flex items-center gap-1 text-sm font-semibold opacity-60 hover:opacity-100"
                style={{ color: theme.text }}>
                <ChevronLeft size={18} /> Back
              </button>
              <h2 className="flex-1 text-center text-xl font-bold" style={{ color: theme.text }}>
                What might help? 🌿
              </h2>
              <button data-testid="help-skip" onClick={handleSkipHelp}
                className="flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-full opacity-60 hover:opacity-100"
                style={{ background: theme.card, color: theme.text }}>
                <SkipForward size={14} /> Skip
              </button>
            </header>
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="grid grid-cols-5 gap-4 w-full max-w-3xl">
                {HELP_OPTIONS.map((h) => (
                  <motion.button key={h.key} data-testid={`help-${h.key}`}
                    onClick={() => handleHelpSelect(h.key)}
                    whileTap={settings.reduceMotion ? {} : { scale: 0.93 }}
                    whileHover={settings.reduceMotion ? {} : { scale: 1.05, y: -4 }}
                    className="flex flex-col items-center gap-2 p-4 rounded-2xl shadow-md font-bold transition-all"
                    style={{ background: theme.card, color: theme.text, minHeight: 120 }}>
                    <span className="text-4xl">{h.emoji}</span>
                    <span className="text-sm text-center leading-tight">{h.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── THANK YOU ──────────────────────────────────────────── */}
        {screen === "thankyou" && selectedPupil && (
          <motion.div
            key="thankyou"
            className="flex flex-col h-full items-center justify-center gap-6"
            {...fade}
            style={{ background: `linear-gradient(135deg, ${theme.soft}, ${theme.card})` }}
          >
            <motion.div
              initial={settings.reduceMotion ? {} : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="text-8xl"
            >✨</motion.div>
            <div className="text-center">
              <h2 className="text-4xl font-bold mb-2" style={{ color: theme.text }}>
                Thank you, {selectedPupil.firstName}! 🌟
              </h2>
              <p className="text-lg opacity-70" style={{ color: theme.text }}>Your check-in is saved.</p>
            </div>
            {selectedEmotion && (
              <div className="text-4xl">{EMOTIONS.find((e) => e.key === selectedEmotion)?.emoji}</div>
            )}
            <ProgressBar onDone={resetToNames} reduceMotion={settings.reduceMotion} />
            <button data-testid="thankyou-back" onClick={resetToNames}
              className="mt-2 px-6 py-2 rounded-full text-sm font-bold text-white shadow"
              style={{ background: theme.btn }}>
              Back to names
            </button>
          </motion.div>
        )}

      </AnimatePresence>
    </main>
  );
}
