import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Home, Pause, Play, RotateCcw, Settings } from "lucide-react";
import confetti from "canvas-confetti";

// ─── Constants ───────────────────────────────────────────────────────────────

const PRESETS = [
  { label: "2 min",  seconds: 120 },
  { label: "5 min",  seconds: 300 },
  { label: "10 min", seconds: 600 },
  { label: "15 min", seconds: 900 },
  { label: "20 min", seconds: 1200 },
];

const RING_R = 160;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_R;

// ─── Audio helper (Web Audio API — no external deps) ─────────────────────────

function playBeep(frequency = 880, duration = 0.3, type: OscillatorType = "sine") {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // AudioContext not available — silent fallback
  }
}

function playFinishSound() {
  // Three ascending tones
  playBeep(523, 0.25, "sine");
  setTimeout(() => playBeep(659, 0.25, "sine"), 250);
  setTimeout(() => playBeep(784, 0.5, "sine"), 500);
}

// ─── Ring colour based on progress ───────────────────────────────────────────

function getRingColour(fraction: number): { stroke: string; glow: string; bg: string } {
  if (fraction > 0.5)  return { stroke: "#10b981", glow: "rgba(16,185,129,0.5)",  bg: "rgba(16,185,129,0.08)"  };
  if (fraction > 0.2)  return { stroke: "#f59e0b", glow: "rgba(245,158,11,0.5)",  bg: "rgba(245,158,11,0.08)"  };
  return               { stroke: "#f43f5e", glow: "rgba(244,63,94,0.55)",  bg: "rgba(244,63,94,0.10)"  };
}

// ─── Format helper ────────────────────────────────────────────────────────────

function fmt(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

type TimerState = "setup" | "running" | "paused" | "finished";

// ─── Component ────────────────────────────────────────────────────────────────

export default function LessonTimer() {
  const [, setLocation] = useLocation();

  const [timerState, setTimerState] = useState<TimerState>("setup");
  const [totalSeconds, setTotalSeconds] = useState(300);
  const [remaining, setRemaining] = useState(300);
  const [customMinutes, setCustomMinutes] = useState("");

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finishedRef = useRef(false);

  const fraction = totalSeconds > 0 ? remaining / totalSeconds : 0;
  const colour = getRingColour(fraction);
  const dashOffset = RING_CIRCUMFERENCE * (1 - fraction);
  const isLow = fraction <= 0.2 && timerState === "running";
  const isFinished = timerState === "finished";

  // Clear interval on unmount
  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  const tick = useCallback(() => {
    setRemaining((r) => {
      if (r <= 1) {
        if (!finishedRef.current) {
          finishedRef.current = true;
          clearInterval(intervalRef.current!);
          setTimerState("finished");
          playFinishSound();
          confetti({ particleCount: 160, spread: 100, origin: { y: 0.55 }, colors: ["#10b981","#f59e0b","#6366f1","#ec4899","#3b82f6"] });
        }
        return 0;
      }
      // Tick beep at 10s warning
      if (r === 11) playBeep(660, 0.1, "square");
      return r - 1;
    });
  }, []);

  function start(seconds: number) {
    finishedRef.current = false;
    setTotalSeconds(seconds);
    setRemaining(seconds);
    setTimerState("running");
    intervalRef.current = setInterval(tick, 1000);
  }

  function handlePreset(seconds: number) {
    if (intervalRef.current) clearInterval(intervalRef.current);
    start(seconds);
  }

  function handleCustomStart() {
    const mins = parseFloat(customMinutes);
    if (!mins || mins <= 0) return;
    handlePreset(Math.round(mins * 60));
  }

  function pause() {
    clearInterval(intervalRef.current!);
    setTimerState("paused");
  }

  function resume() {
    setTimerState("running");
    intervalRef.current = setInterval(tick, 1000);
  }

  function reset() {
    clearInterval(intervalRef.current!);
    finishedRef.current = false;
    setTimerState("setup");
    setRemaining(totalSeconds);
  }

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{ background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #1e3a5f 100%)" }}
    >
      {/* Animated blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full blur-3xl"
          style={{ background: "rgba(99,102,241,0.25)" }}
          animate={{ x: [0, 60, 0], y: [0, 40, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-[-15%] right-[-10%] w-[700px] h-[700px] rounded-full blur-3xl"
          style={{ background: isLow ? "rgba(244,63,94,0.2)" : "rgba(79,70,229,0.2)" }}
          animate={{ x: [0, -50, 0], y: [0, -60, 0], scale: [1, 1.2, 1] }}
          transition={{ duration: 24, repeat: Infinity, ease: "easeInOut", delay: 4 }}
        />
        <motion.div
          className="absolute top-[40%] right-[30%] w-[400px] h-[400px] rounded-full blur-3xl"
          style={{ background: isLow ? "rgba(245,158,11,0.15)" : "rgba(139,92,246,0.15)" }}
          animate={{ x: [0, -80, 0], y: [0, 70, 0], scale: [1, 1.3, 1] }}
          transition={{ duration: 28, repeat: Infinity, ease: "easeInOut", delay: 8 }}
        />
      </div>

      {/* Header */}
      <header
        className="relative z-20 flex items-center gap-3 px-5 py-3 flex-shrink-0"
        style={{ backdropFilter: "blur(16px)", background: "rgba(0,0,0,0.2)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}
      >
        <button
          type="button"
          onClick={() => setLocation("/")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-all text-sm font-bold"
        >
          <Home size={14} /> Hub
        </button>
        <span
          className="font-black text-xl text-white flex-1"
          style={{ fontFamily: "var(--font-display)", textShadow: "0 0 20px rgba(139,92,246,0.6)" }}
        >
          ⏱ Lesson Timer
        </span>
        {timerState !== "setup" && (
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 border border-white/10 transition-all text-sm font-bold"
          >
            <Settings size={13} /> New Timer
          </button>
        )}
      </header>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center relative z-10 p-6 gap-8">
        <AnimatePresence mode="wait">

          {/* ── Setup screen ── */}
          {timerState === "setup" && (
            <motion.div
              key="setup"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="flex flex-col items-center gap-8 w-full max-w-lg"
            >
              <div className="text-center">
                <h1
                  className="text-4xl font-black text-white mb-2"
                  style={{ fontFamily: "var(--font-display)", textShadow: "0 0 30px rgba(139,92,246,0.5)" }}
                >
                  Set a timer
                </h1>
                <p className="text-white/50 text-sm">Pick a preset or enter a custom duration</p>
              </div>

              {/* Preset pills */}
              <div className="flex flex-wrap gap-3 justify-center">
                {PRESETS.map((p) => (
                  <motion.button
                    key={p.label}
                    type="button"
                    whileHover={{ scale: 1.06, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handlePreset(p.seconds)}
                    className="px-6 py-3 rounded-2xl font-black text-lg text-white"
                    style={{
                      background: "rgba(255,255,255,0.1)",
                      border: "1px solid rgba(255,255,255,0.2)",
                      backdropFilter: "blur(8px)",
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = "0 8px 32px rgba(139,92,246,0.4)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = ""; }}
                  >
                    {p.label}
                  </motion.button>
                ))}
              </div>

              {/* Custom input */}
              <div
                className="flex items-center gap-3 p-1 rounded-2xl w-full"
                style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}
              >
                <input
                  type="number"
                  min="1"
                  max="120"
                  placeholder="Custom minutes…"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCustomStart()}
                  className="flex-1 bg-transparent text-white placeholder-white/30 text-lg font-bold px-4 outline-none"
                />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={handleCustomStart}
                  className="px-5 py-2.5 rounded-xl font-black text-sm text-white"
                  style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}
                >
                  Start →
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* ── Timer ring (running / paused / finished) ── */}
          {(timerState === "running" || timerState === "paused" || timerState === "finished") && (
            <motion.div
              key="timer"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="flex flex-col items-center gap-8"
            >
              {/* SVG ring */}
              <div className="relative" style={{ width: 380, height: 380 }}>
                {/* Ambient glow */}
                <motion.div
                  className="absolute inset-0 rounded-full"
                  animate={isLow ? { opacity: [0.4, 0.9, 0.4] } : isFinished ? { opacity: [0.6, 1, 0.6] } : { opacity: 0.3 }}
                  transition={isLow ? { duration: 1, repeat: Infinity } : { duration: 2, repeat: Infinity }}
                  style={{
                    background: `radial-gradient(circle, ${colour.bg} 0%, transparent 70%)`,
                    boxShadow: `0 0 80px 20px ${colour.glow}`,
                  }}
                />

                <svg width="380" height="380" viewBox="0 0 380 380" className="absolute inset-0 rotate-[-90deg]">
                  {/* Track */}
                  <circle
                    cx="190" cy="190" r={RING_R}
                    fill="none"
                    stroke="rgba(255,255,255,0.07)"
                    strokeWidth="18"
                  />
                  {/* Progress arc */}
                  <motion.circle
                    cx="190" cy="190" r={RING_R}
                    fill="none"
                    stroke={colour.stroke}
                    strokeWidth="18"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    animate={{ strokeDashoffset: dashOffset, stroke: colour.stroke }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    style={{ filter: `drop-shadow(0 0 12px ${colour.glow})` }}
                  />
                </svg>

                {/* Centre content */}
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                  <AnimatePresence mode="wait">
                    {isFinished ? (
                      <motion.div
                        key="done"
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 300, damping: 18 }}
                        className="text-center"
                      >
                        <div className="text-6xl mb-2">🎉</div>
                        <div
                          className="text-3xl font-black text-white"
                          style={{ fontFamily: "var(--font-display)", textShadow: `0 0 20px ${colour.glow}` }}
                        >
                          Time's Up!
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="count"
                        className="text-center"
                      >
                        <div
                          className="text-7xl font-black tabular-nums"
                          style={{
                            color: colour.stroke,
                            fontFamily: "var(--font-display)",
                            textShadow: `0 0 30px ${colour.glow}`,
                          }}
                        >
                          {fmt(remaining)}
                        </div>
                        {/* Pause/resume button inside ring */}
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.93 }}
                          onClick={timerState === "running" ? pause : resume}
                          className="mt-3 w-12 h-12 rounded-full flex items-center justify-center"
                          style={{
                            background: "rgba(255,255,255,0.12)",
                            border: "1px solid rgba(255,255,255,0.2)",
                            backdropFilter: "blur(8px)",
                          }}
                        >
                          {timerState === "running"
                            ? <Pause size={20} className="text-white" />
                            : <Play size={20} className="text-white ml-0.5" />
                          }
                        </motion.button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Bottom controls */}
              <div className="flex gap-4">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={reset}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-white/70 hover:text-white border border-white/15 hover:bg-white/10 transition-all"
                >
                  <RotateCcw size={16} /> Reset
                </motion.button>

                {/* Preset quick-change pills */}
                <div className="flex gap-2">
                  {PRESETS.map((p) => (
                    <motion.button
                      key={p.label}
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      onClick={() => handlePreset(p.seconds)}
                      className="px-3 py-2 rounded-xl text-xs font-black text-white/60 hover:text-white hover:bg-white/10 transition-all border border-white/10"
                    >
                      {p.label}
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
