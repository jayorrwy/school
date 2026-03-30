import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Home, ArrowLeft, BarChart2, Save, Check } from "lucide-react";
import { useCreateObservation } from "@/hooks/use-observations";

// ─── Types ────────────────────────────────────────────────────────────────────

type Mode = "traffic" | "thumbs" | "321" | "question";
type Screen = "setup" | "display" | "results";

interface ModeConfig {
  id: Mode;
  icon: string;
  label: string;
  desc: string;
  gradient: string;
  glow: string;
  hasInput: boolean;
}

// ─── Mode definitions ─────────────────────────────────────────────────────────

const MODES: ModeConfig[] = [
  {
    id: "traffic",
    icon: "🚦",
    label: "Traffic Light",
    desc: "Pupils show green, amber or red — teacher tallies each",
    gradient: "from-emerald-500 to-teal-500",
    glow: "rgba(16,185,129,0.4)",
    hasInput: false,
  },
  {
    id: "thumbs",
    icon: "👍",
    label: "Thumbs",
    desc: "Thumbs up, sideways or down — quick visual read",
    gradient: "from-sky-500 to-cyan-500",
    glow: "rgba(14,165,233,0.4)",
    hasInput: false,
  },
  {
    id: "321",
    icon: "📝",
    label: "3-2-1",
    desc: "3 things learned · 2 interesting · 1 question",
    gradient: "from-violet-500 to-purple-600",
    glow: "rgba(139,92,246,0.4)",
    hasInput: true,
  },
  {
    id: "question",
    icon: "❓",
    label: "Quick Question",
    desc: "Type a question — pupils respond and teacher tallies",
    gradient: "from-amber-400 to-orange-500",
    glow: "rgba(245,158,11,0.4)",
    hasInput: true,
  },
];

// ─── Tally configurations per mode ───────────────────────────────────────────

const TRAFFIC_BUCKETS = [
  { key: "green",  label: "Got it",    emoji: "🟢", gradient: "from-emerald-500 to-green-600",  glow: "rgba(16,185,129,0.5)",  text: "text-emerald-400" },
  { key: "amber",  label: "Nearly",    emoji: "🟡", gradient: "from-amber-400 to-yellow-500",   glow: "rgba(245,158,11,0.5)",  text: "text-amber-400" },
  { key: "red",    label: "Not yet",   emoji: "🔴", gradient: "from-rose-500 to-red-600",       glow: "rgba(244,63,94,0.5)",   text: "text-rose-400" },
];

const THUMBS_BUCKETS = [
  { key: "up",     label: "Got it",    emoji: "👍", gradient: "from-emerald-500 to-teal-500",   glow: "rgba(16,185,129,0.5)",  text: "text-emerald-400" },
  { key: "mid",    label: "Nearly",    emoji: "👊", gradient: "from-amber-400 to-orange-500",   glow: "rgba(245,158,11,0.5)",  text: "text-amber-400" },
  { key: "down",   label: "Not yet",   emoji: "👎", gradient: "from-rose-500 to-pink-600",      glow: "rgba(244,63,94,0.5)",   text: "text-rose-400" },
];

const QUESTION_BUCKETS = [
  { key: "yes",    label: "Yes",       emoji: "✅", gradient: "from-emerald-500 to-teal-500",   glow: "rgba(16,185,129,0.5)",  text: "text-emerald-400" },
  { key: "unsure", label: "Unsure",    emoji: "🤔", gradient: "from-amber-400 to-orange-500",   glow: "rgba(245,158,11,0.5)",  text: "text-amber-400" },
  { key: "no",     label: "No",        emoji: "❌", gradient: "from-rose-500 to-pink-600",      glow: "rgba(244,63,94,0.5)",   text: "text-rose-400" },
];

function getBuckets(mode: Mode) {
  if (mode === "thumbs") return THUMBS_BUCKETS;
  if (mode === "question") return QUESTION_BUCKETS;
  return TRAFFIC_BUCKETS;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ExitTicket() {
  const [, setLocation] = useLocation();
  const createObservation = useCreateObservation();

  const [screen, setScreen] = useState<Screen>("setup");
  const [mode, setMode] = useState<Mode>("traffic");
  const [customText, setCustomText] = useState("");
  const [tallies, setTallies] = useState<Record<string, number>>({});
  const [saved, setSaved] = useState(false);

  const selectedMode = MODES.find((m) => m.id === mode)!;
  const buckets = getBuckets(mode);

  function startDisplay() {
    const initial: Record<string, number> = {};
    getBuckets(mode).forEach((b) => { initial[b.key] = 0; });
    setTallies(initial);
    setSaved(false);
    setScreen("display");
  }

  function increment(key: string) {
    setTallies((t) => ({ ...t, [key]: (t[key] ?? 0) + 1 }));
  }

  function decrement(key: string) {
    setTallies((t) => ({ ...t, [key]: Math.max(0, (t[key] ?? 0) - 1) }));
  }

  const totalResponses = Object.values(tallies).reduce((s, v) => s + v, 0);

  async function saveAsObservation() {
    const lines = buckets.map((b) => `${b.emoji} ${b.label}: ${tallies[b.key] ?? 0}`).join(" | ");
    const note = `Exit Ticket (${selectedMode.label})${customText ? ` — "${customText}"` : ""}: ${lines} [Total: ${totalResponses}]`;
    await createObservation.mutateAsync({
      note,
      area: "Assessment",
      tag: `exit-ticket:${mode}`,
      pupilId: null,
    });
    setSaved(true);
  }

  const slideVariants = {
    enter: (dir: number) => ({ x: dir * 60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: -dir * 60, opacity: 0 }),
  };

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{ background: "linear-gradient(135deg, #2d0036 0%, #581c87 45%, #3b0764 100%)" }}
    >
      {/* Animated blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-[-15%] left-[-8%] w-[600px] h-[600px] rounded-full blur-3xl"
          style={{ background: "rgba(168,85,247,0.2)" }}
          animate={{ x: [0, 60, 0], y: [0, 50, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-[-15%] right-[-8%] w-[700px] h-[700px] rounded-full blur-3xl"
          style={{ background: "rgba(236,72,153,0.18)" }}
          animate={{ x: [0, -60, 0], y: [0, -50, 0], scale: [1, 1.2, 1] }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut", delay: 5 }}
        />
        <motion.div
          className="absolute top-[40%] left-[50%] w-[400px] h-[400px] rounded-full blur-3xl"
          style={{ background: "rgba(139,92,246,0.15)" }}
          animate={{ x: [0, -70, 0], y: [0, 60, 0], scale: [1, 1.3, 1] }}
          transition={{ duration: 28, repeat: Infinity, ease: "easeInOut", delay: 10 }}
        />
      </div>

      {/* Header */}
      <header
        className="relative z-20 flex items-center gap-3 px-5 py-3 flex-shrink-0"
        style={{ backdropFilter: "blur(16px)", background: "rgba(0,0,0,0.25)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}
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
          style={{ fontFamily: "var(--font-display)", textShadow: "0 0 20px rgba(168,85,247,0.6)" }}
        >
          🎫 Exit Ticket
        </span>
        <div className="flex gap-2">
          {screen !== "setup" && (
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setScreen("setup")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white/60 hover:text-white border border-white/10 hover:bg-white/10 transition-all"
            >
              <ArrowLeft size={12} /> Setup
            </motion.button>
          )}
          {screen === "display" && totalResponses > 0 && (
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setScreen("results")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black text-white"
              style={{ background: "linear-gradient(135deg, #a855f7, #ec4899)" }}
            >
              <BarChart2 size={12} /> Results
            </motion.button>
          )}
        </div>
      </header>

      {/* Screens */}
      <div className="flex-1 relative z-10 overflow-hidden">
        <AnimatePresence mode="wait" custom={screen === "setup" ? -1 : 1}>

          {/* ── Setup ── */}
          {screen === "setup" && (
            <motion.div
              key="setup"
              custom={-1}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-8 gap-8 overflow-auto"
            >
              <div className="text-center">
                <h1
                  className="text-4xl font-black text-white mb-2"
                  style={{ fontFamily: "var(--font-display)", textShadow: "0 0 30px rgba(168,85,247,0.5)" }}
                >
                  Choose a mode
                </h1>
                <p className="text-white/40 text-sm">Select how pupils will respond</p>
              </div>

              {/* Mode grid */}
              <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
                {MODES.map((m) => (
                  <motion.button
                    key={m.id}
                    type="button"
                    whileHover={{ y: -4, scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setMode(m.id)}
                    className="relative flex flex-col gap-3 p-5 rounded-2xl text-left overflow-hidden"
                    style={{
                      background: mode === m.id ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.07)",
                      border: mode === m.id ? `2px solid rgba(255,255,255,0.3)` : "1px solid rgba(255,255,255,0.1)",
                      backdropFilter: "blur(8px)",
                      boxShadow: mode === m.id ? `0 8px 32px ${m.glow}` : "none",
                    }}
                  >
                    <div className={`absolute top-0 right-0 w-20 h-20 rounded-bl-[50px] bg-gradient-to-br ${m.gradient} opacity-25`} />
                    <span className="text-4xl relative z-10">{m.icon}</span>
                    <div className="relative z-10">
                      <div
                        className={`font-black text-lg mb-1 bg-gradient-to-r ${m.gradient} bg-clip-text text-transparent`}
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {m.label}
                      </div>
                      <div className="text-xs text-white/50">{m.desc}</div>
                    </div>
                    {mode === m.id && (
                      <motion.div
                        layoutId="mode-check"
                        className="absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center"
                        style={{ background: `linear-gradient(135deg, ${m.gradient.includes("emerald") ? "#10b981,#0891b2" : m.gradient.includes("sky") ? "#0ea5e9,#22d3ee" : m.gradient.includes("violet") ? "#8b5cf6,#a855f7" : "#f59e0b,#f97316"})` }}
                      >
                        <Check size={12} className="text-white" />
                      </motion.div>
                    )}
                  </motion.button>
                ))}
              </div>

              {/* Optional text input */}
              <AnimatePresence>
                {selectedMode.hasInput && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: 10, height: 0 }}
                    className="w-full max-w-2xl overflow-hidden"
                  >
                    <div
                      className="flex items-center gap-3 p-1 rounded-2xl"
                      style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.15)" }}
                    >
                      <input
                        type="text"
                        placeholder={
                          mode === "321"
                            ? "Optional: label for this 3-2-1 (e.g. Fractions lesson)"
                            : "Type your question here…"
                        }
                        value={customText}
                        onChange={(e) => setCustomText(e.target.value)}
                        className="flex-1 bg-transparent text-white placeholder-white/30 text-base font-bold px-4 py-2 outline-none"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Start button */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={startDisplay}
                className="px-10 py-4 rounded-2xl font-black text-xl text-white"
                style={{
                  background: `linear-gradient(135deg, #a855f7, #ec4899)`,
                  boxShadow: "0 8px 40px rgba(168,85,247,0.5)",
                }}
              >
                Display on Smartboard →
              </motion.button>
            </motion.div>
          )}

          {/* ── Display (projection mode) ── */}
          {screen === "display" && (
            <motion.div
              key="display"
              custom={1}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className="absolute inset-0 flex flex-col"
            >
              {/* Title area */}
              <div className="flex-shrink-0 text-center pt-6 pb-4 px-8">
                <div className="text-5xl mb-3">{selectedMode.icon}</div>
                <h2
                  className={`text-4xl font-black mb-2 bg-gradient-to-r ${selectedMode.gradient} bg-clip-text text-transparent`}
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {selectedMode.label}
                </h2>
                {customText && (
                  <p className="text-white/60 text-lg font-bold">"{customText}"</p>
                )}
                {mode === "321" && !customText && (
                  <div className="flex justify-center gap-8 mt-2">
                    {["3 things you learned", "2 that interested you", "1 question you have"].map((t, i) => (
                      <div key={i} className="text-center">
                        <div
                          className="text-5xl font-black text-white mb-1"
                          style={{ fontFamily: "var(--font-display)" }}
                        >
                          {3 - i}
                        </div>
                        <div className="text-sm text-white/50 max-w-[120px]">{t}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Tally buckets (for non-321 modes) */}
              {mode !== "321" && (
                <div className="flex-1 flex items-center justify-center gap-6 px-8 pb-6">
                  {buckets.map((bucket) => {
                    const count = tallies[bucket.key] ?? 0;
                    return (
                      <motion.div
                        key={bucket.key}
                        className="flex flex-col items-center gap-4"
                        style={{ flex: 1, maxWidth: 220 }}
                      >
                        {/* Tap target */}
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.04 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={() => increment(bucket.key)}
                          onContextMenu={(e) => { e.preventDefault(); decrement(bucket.key); }}
                          className="relative w-full aspect-square rounded-3xl flex flex-col items-center justify-center gap-3 overflow-hidden"
                          style={{
                            background: "rgba(255,255,255,0.08)",
                            border: "1px solid rgba(255,255,255,0.15)",
                            backdropFilter: "blur(8px)",
                          }}
                        >
                          <div className={`absolute inset-0 bg-gradient-to-br ${bucket.gradient} opacity-15`} />
                          <div className="text-6xl relative z-10 select-none">{bucket.emoji}</div>
                          <div className="text-white/60 text-sm font-bold relative z-10">{bucket.label}</div>
                          <div className="text-xs text-white/30 relative z-10">tap to add · right-click to undo</div>
                        </motion.button>

                        {/* Count badge */}
                        <motion.div
                          key={count}
                          initial={{ scale: 1.4 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 400, damping: 18 }}
                          className={`px-6 py-2 rounded-2xl font-black text-4xl text-white bg-gradient-to-r ${bucket.gradient}`}
                          style={{ boxShadow: `0 6px 24px ${bucket.glow}`, fontFamily: "var(--font-display)" }}
                        >
                          {count}
                        </motion.div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* 3-2-1 display */}
              {mode === "321" && (
                <div className="flex-1 flex items-center justify-center px-8 pb-6">
                  <div className="grid grid-cols-3 gap-6 w-full max-w-4xl">
                    {[
                      { n: "3", label: "Things you learned", gradient: "from-emerald-500 to-teal-500" },
                      { n: "2", label: "That interested you", gradient: "from-violet-500 to-purple-600" },
                      { n: "1", label: "Question you have", gradient: "from-rose-500 to-pink-600" },
                    ].map((item) => (
                      <motion.div
                        key={item.n}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ type: "spring", stiffness: 260, damping: 22 }}
                        className="relative flex flex-col items-center gap-4 p-8 rounded-3xl overflow-hidden"
                        style={{
                          background: "rgba(255,255,255,0.07)",
                          border: "1px solid rgba(255,255,255,0.12)",
                          backdropFilter: "blur(8px)",
                        }}
                      >
                        <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${item.gradient}`} />
                        <div
                          className={`text-8xl font-black bg-gradient-to-r ${item.gradient} bg-clip-text text-transparent`}
                          style={{ fontFamily: "var(--font-display)" }}
                        >
                          {item.n}
                        </div>
                        <div className="text-white/60 text-center font-bold text-lg">{item.label}</div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Total pill */}
              {mode !== "321" && totalResponses > 0 && (
                <div className="flex-shrink-0 text-center pb-4">
                  <span className="text-sm font-bold text-white/40">
                    {totalResponses} response{totalResponses !== 1 ? "s" : ""} recorded
                  </span>
                </div>
              )}
            </motion.div>
          )}

          {/* ── Results ── */}
          {screen === "results" && (
            <motion.div
              key="results"
              custom={1}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className="absolute inset-0 flex flex-col items-center justify-center p-8 gap-8 overflow-auto"
            >
              <div className="text-center">
                <h2
                  className="text-4xl font-black text-white mb-1"
                  style={{ fontFamily: "var(--font-display)", textShadow: "0 0 30px rgba(168,85,247,0.4)" }}
                >
                  Results
                </h2>
                <p className="text-white/40 text-sm">{selectedMode.label}{customText ? ` — "${customText}"` : ""}</p>
              </div>

              {/* Bar chart */}
              <div className="w-full max-w-lg flex flex-col gap-4">
                {buckets.map((bucket) => {
                  const count = tallies[bucket.key] ?? 0;
                  const pct = totalResponses > 0 ? (count / totalResponses) * 100 : 0;
                  return (
                    <div key={bucket.key} className="flex items-center gap-4">
                      <div className="w-8 text-xl text-center">{bucket.emoji}</div>
                      <div className="flex-1 flex flex-col gap-1">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-bold text-white/70">{bucket.label}</span>
                          <span className="text-sm font-black text-white">{count}</span>
                        </div>
                        <div
                          className="h-4 rounded-full overflow-hidden"
                          style={{ background: "rgba(255,255,255,0.08)" }}
                        >
                          <motion.div
                            className={`h-full rounded-full bg-gradient-to-r ${bucket.gradient}`}
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
                            style={{ boxShadow: `0 0 12px ${bucket.glow}` }}
                          />
                        </div>
                      </div>
                      <div className="w-12 text-right text-sm font-black text-white/50">
                        {Math.round(pct)}%
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-white/30 text-sm font-bold">
                {totalResponses} total response{totalResponses !== 1 ? "s" : ""}
              </div>

              {/* Save as observation */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={saveAsObservation}
                disabled={saved || createObservation.isPending}
                className="flex items-center gap-2 px-8 py-3 rounded-2xl font-black text-white disabled:opacity-60"
                style={{
                  background: saved
                    ? "linear-gradient(135deg, #10b981, #0891b2)"
                    : "linear-gradient(135deg, #a855f7, #ec4899)",
                  boxShadow: saved ? "0 6px 24px rgba(16,185,129,0.4)" : "0 6px 24px rgba(168,85,247,0.4)",
                }}
              >
                {saved ? (
                  <><Check size={16} /> Saved to Teacher Notes</>
                ) : createObservation.isPending ? (
                  "Saving…"
                ) : (
                  <><Save size={16} /> Save as Teacher Note</>
                )}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
