import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Sun, Droplets, Flame, AlertTriangle, Leaf, Wind, Gem, Heart, Moon, Star,
  ChevronLeft, ChevronRight, LayoutDashboard, ArrowLeft, SkipForward,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import {
  EMOTIONS, HELP_OPTIONS, PERIODS, getPeriodKey, getLocalDateStr, getLocalTimeStr,
  CHECKIN_THEMES, loadSettings, markDone, isDone, addToQueue, getQueue, clearQueue,
  type ThemeName, type CheckinSettings,
} from "@/modules/checkin/constants";
import type { Pupil } from "@shared/schema";

type Screen = "names" | "emotions" | "help" | "thankyou";

const PAGE_SIZE = 14;

const ICON_MAP: Record<string, React.ReactNode> = {
  Sun:           <Sun size={40} />,
  Droplets:      <Droplets size={40} />,
  Flame:         <Flame size={40} />,
  AlertTriangle: <AlertTriangle size={40} />,
  Leaf:          <Leaf size={40} />,
  Wind:          <Wind size={40} />,
  Gem:           <Gem size={40} />,
  Heart:         <Heart size={40} />,
  Moon:          <Moon size={40} />,
  Star:          <Star size={40} />,
};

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
        minHeight: 140,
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
      if (p < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        onDone();
      }
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [onDone]);

  if (reduceMotion) return null;

  return (
    <div className="w-48 h-2 rounded-full overflow-hidden bg-white/30">
      <div
        className="h-full rounded-full transition-none"
        style={{ width: `${progress * 100}%`, background: "rgba(255,255,255,0.8)" }}
      />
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
  const [page, setPage] = useState(0);
  const [selectedPupil, setSelectedPupil] = useState<Pupil | null>(null);
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);
  const [alreadyDone, setAlreadyDone] = useState(false);
  const [showRecheckPrompt, setShowRecheckPrompt] = useState(false);
  const currentPeriod = useRef(getPeriodKey());

  useEffect(() => {
    retryQueue();
  }, []);

  const { data: pupils = [] } = useQuery<Pupil[]>({
    queryKey: ["/api/pupils"],
  });

  const checkinMutation = useMutation({
    mutationFn: async (payload: {
      pupilId: string; emotionKey: string; helpKey?: string;
    }) => {
      const now = new Date();
      const body = {
        pupilId: payload.pupilId,
        dateLocal: getLocalDateStr(),
        timeLocal: getLocalTimeStr(),
        timestampUtc: now.toISOString(),
        periodKey: currentPeriod.current,
        emotionKey: payload.emotionKey,
        helpKey: payload.helpKey,
      };
      try {
        await apiRequest("POST", "/api/checkins", { ...body, helpKey: body.helpKey ?? null });
      } catch {
        addToQueue(body);
      }
      markDone(payload.pupilId, currentPeriod.current);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/checkins"] });
    },
  });

  const emotions = settings.showNostalgia ? EMOTIONS : EMOTIONS.filter((e) => e.key !== "nostalgia");

  function handleNameTap(pupil: Pupil) {
    currentPeriod.current = getPeriodKey();
    const done = isDone(pupil.id, currentPeriod.current);
    setSelectedPupil(pupil);
    if (done) {
      setAlreadyDone(true);
      setShowRecheckPrompt(true);
    } else {
      setAlreadyDone(false);
      setScreen("emotions");
    }
  }

  function handleEmotionSelect(emotionKey: string) {
    setSelectedEmotion(emotionKey);
    if (settings.showHelp) {
      setScreen("help");
    } else {
      submitCheckin(emotionKey, undefined);
    }
  }

  function handleHelpSelect(helpKey: string) {
    if (selectedEmotion) submitCheckin(selectedEmotion, helpKey);
  }

  function handleSkipHelp() {
    if (selectedEmotion) submitCheckin(selectedEmotion, undefined);
  }

  function submitCheckin(emotionKey: string, helpKey?: string) {
    if (!selectedPupil) return;
    checkinMutation.mutate({ pupilId: selectedPupil.id, emotionKey, helpKey });
    setScreen("thankyou");
  }

  function resetToNames() {
    setScreen("names");
    setSelectedPupil(null);
    setSelectedEmotion(null);
    setAlreadyDone(false);
    setShowRecheckPrompt(false);
  }

  const paged = pupils.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(pupils.length / PAGE_SIZE);

  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2 } };
  const slide = (dir: number) => ({
    initial: { opacity: 0, x: dir * 40 },
    animate: { opacity: 1, x: 0 },
    exit:    { opacity: 0, x: dir * -40 },
    transition: { duration: settings.reduceMotion ? 0 : 0.25 },
  });

  return (
    <main
      className="h-screen w-screen overflow-hidden flex flex-col select-none"
      style={{ background: theme.bg, fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif" }}
    >
      <AnimatePresence mode="wait">

        {screen === "names" && (
          <motion.div key="names" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <header className="shrink-0 flex items-center justify-between px-6 py-3" style={{ background: theme.soft }}>
              <button
                data-testid="checkin-back-home"
                onClick={() => setLocation("/")}
                className="flex items-center gap-1 text-sm font-semibold opacity-60 hover:opacity-100 transition-opacity"
                style={{ color: theme.text }}
              >
                <ArrowLeft size={16} /> Home
              </button>
              <h1 className="text-2xl md:text-3xl font-bold text-center" style={{ color: theme.text }}>
                🧡 How are you feeling today?
              </h1>
              <button
                data-testid="checkin-dashboard-btn"
                onClick={() => setLocation("/checkin-dashboard")}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full opacity-50 hover:opacity-80 transition-opacity"
                style={{ background: theme.card, color: theme.text }}
              >
                <LayoutDashboard size={14} /> Dashboard
              </button>
            </header>

            {showRecheckPrompt && selectedPupil && (
              <div className="shrink-0 mx-6 mt-3 rounded-2xl px-5 py-3 flex items-center gap-4" style={{ background: theme.soft, border: `2px solid ${theme.accent}` }}>
                <span className="text-xl">🌟</span>
                <div className="flex-1">
                  <p className="font-bold" style={{ color: theme.text }}>
                    {selectedPupil.firstName} has already checked in this period!
                  </p>
                  {settings.allowRecheck && (
                    <p className="text-sm opacity-70" style={{ color: theme.text }}>Would you like to check in again?</p>
                  )}
                </div>
                {settings.allowRecheck && (
                  <button
                    onClick={() => { setShowRecheckPrompt(false); setScreen("emotions"); }}
                    className="px-3 py-1.5 rounded-full text-sm font-bold text-white"
                    style={{ background: theme.btn }}
                  >
                    Check again
                  </button>
                )}
                <button
                  onClick={resetToNames}
                  className="px-3 py-1.5 rounded-full text-sm font-semibold opacity-60"
                  style={{ background: theme.card, color: theme.text }}
                >
                  Back
                </button>
              </div>
            )}

            <div className="flex-1 overflow-hidden px-4 pt-3 pb-2">
              <div className="grid grid-cols-2 gap-2.5 h-full content-start" style={{ gridTemplateRows: "repeat(7, 1fr)" }}>
                {paged.map((pupil) => {
                  const done = isDone(pupil.id, currentPeriod.current);
                  return (
                    <motion.button
                      key={pupil.id}
                      data-testid={`name-${pupil.id}`}
                      onClick={() => handleNameTap(pupil)}
                      whileTap={settings.reduceMotion ? {} : { scale: 0.96 }}
                      className="relative rounded-2xl shadow-sm flex items-center justify-center font-bold transition-all duration-150"
                      style={{
                        background: done ? `${theme.card}99` : theme.card,
                        color: done ? `${theme.text}66` : theme.text,
                        border: `2px solid ${done ? theme.soft : theme.soft}`,
                        fontSize: "1.3rem",
                        opacity: done ? 0.7 : 1,
                      }}
                    >
                      {pupil.firstName}
                      {done && (
                        <span className="absolute top-1.5 right-2 text-xs opacity-60">✓</span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <footer className="shrink-0 flex items-center justify-center gap-4 py-2" style={{ background: theme.soft }}>
              <button
                data-testid="checkin-prev-page"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="p-2 rounded-full disabled:opacity-30 transition-opacity"
                style={{ background: theme.card, color: theme.text }}
              >
                <ChevronLeft size={22} />
              </button>
              <span className="font-bold text-sm" style={{ color: theme.text }}>
                Page {page + 1} / {totalPages}
              </span>
              <button
                data-testid="checkin-next-page"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="p-2 rounded-full disabled:opacity-30 transition-opacity"
                style={{ background: theme.card, color: theme.text }}
              >
                <ChevronRight size={22} />
              </button>
            </footer>
          </motion.div>
        )}

        {screen === "emotions" && selectedPupil && (
          <motion.div key="emotions" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <header className="shrink-0 flex items-center gap-3 px-6 py-3" style={{ background: theme.soft }}>
              <button
                data-testid="emotion-back"
                onClick={() => setScreen("names")}
                className="flex items-center gap-1 text-sm font-semibold opacity-60 hover:opacity-100"
                style={{ color: theme.text }}
              >
                <ChevronLeft size={18} /> Back
              </button>
              <h2 className="flex-1 text-center text-xl md:text-2xl font-bold" style={{ color: theme.text }}>
                Hi {selectedPupil.firstName}! How are you feeling? 🌟
              </h2>
              <div className="w-14" />
            </header>
            <div className="flex-1 overflow-hidden p-4">
              <div
                className="grid gap-3 h-full"
                style={{ gridTemplateColumns: `repeat(${emotions.length === 10 ? 5 : 5}, 1fr)`, gridTemplateRows: `repeat(2, 1fr)` }}
              >
                {emotions.map((e) => (
                  <EmotionCard
                    key={e.key}
                    emotionKey={e.key}
                    label={e.label}
                    bgFrom={e.bgFrom}
                    bgTo={e.bgTo}
                    border={e.border}
                    icon={e.icon}
                    emoji={e.emoji}
                    selected={selectedEmotion === e.key}
                    onClick={() => handleEmotionSelect(e.key)}
                    reduceMotion={settings.reduceMotion}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {screen === "help" && selectedPupil && (
          <motion.div key="help" className="flex flex-col h-full" {...(settings.reduceMotion ? fade : slide(1))}>
            <header className="shrink-0 flex items-center gap-3 px-6 py-3" style={{ background: theme.soft }}>
              <button
                data-testid="help-back"
                onClick={() => setScreen("emotions")}
                className="flex items-center gap-1 text-sm font-semibold opacity-60 hover:opacity-100"
                style={{ color: theme.text }}
              >
                <ChevronLeft size={18} /> Back
              </button>
              <h2 className="flex-1 text-center text-xl md:text-2xl font-bold" style={{ color: theme.text }}>
                What might help? 🌿
              </h2>
              <button
                data-testid="help-skip"
                onClick={handleSkipHelp}
                className="flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-full opacity-60 hover:opacity-100"
                style={{ background: theme.card, color: theme.text }}
              >
                <SkipForward size={14} /> Skip
              </button>
            </header>
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="grid grid-cols-5 gap-4 w-full max-w-3xl">
                {HELP_OPTIONS.map((h) => (
                  <motion.button
                    key={h.key}
                    data-testid={`help-${h.key}`}
                    onClick={() => handleHelpSelect(h.key)}
                    whileTap={settings.reduceMotion ? {} : { scale: 0.93 }}
                    whileHover={settings.reduceMotion ? {} : { scale: 1.05, y: -4 }}
                    className="flex flex-col items-center gap-2 p-4 rounded-2xl shadow-md font-bold transition-all"
                    style={{ background: theme.card, color: theme.text, minHeight: 120 }}
                  >
                    <span className="text-4xl">{h.emoji}</span>
                    <span className="text-sm text-center leading-tight">{h.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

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
            >
              ✨
            </motion.div>
            <div className="text-center">
              <h2 className="text-4xl font-bold mb-2" style={{ color: theme.text }}>
                Thank you, {selectedPupil.firstName}! 🌟
              </h2>
              <p className="text-lg opacity-70" style={{ color: theme.text }}>
                Your check-in is saved.
              </p>
            </div>
            {selectedEmotion && (
              <div className="text-4xl">
                {EMOTIONS.find((e) => e.key === selectedEmotion)?.emoji}
              </div>
            )}
            <ProgressBar onDone={resetToNames} reduceMotion={settings.reduceMotion} />
            <button
              data-testid="thankyou-back"
              onClick={resetToNames}
              className="mt-2 px-6 py-2 rounded-full text-sm font-bold text-white shadow"
              style={{ background: theme.btn }}
            >
              Back to names
            </button>
          </motion.div>
        )}

      </AnimatePresence>
    </main>
  );
}
