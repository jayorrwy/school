import { useState } from "react";
import { RefreshCw, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { genStarterQuestions, type StarterQuestion } from "../data/dailyStarterSets";
import type { Level } from "../types";

// One colour palette per question slot (cycles for any count)
const PALETTES = [
  { gradient: "from-rose-500 to-pink-600",     glow: "rgba(244,63,94,0.4)",   bg: "rgba(244,63,94,0.12)",   border: "rgba(244,63,94,0.5)" },
  { gradient: "from-sky-500 to-cyan-500",       glow: "rgba(14,165,233,0.4)",  bg: "rgba(14,165,233,0.12)",  border: "rgba(14,165,233,0.5)" },
  { gradient: "from-amber-400 to-orange-500",   glow: "rgba(245,158,11,0.4)",  bg: "rgba(245,158,11,0.12)",  border: "rgba(245,158,11,0.5)" },
  { gradient: "from-violet-500 to-purple-600",  glow: "rgba(139,92,246,0.4)",  bg: "rgba(139,92,246,0.12)",  border: "rgba(139,92,246,0.5)" },
  { gradient: "from-emerald-500 to-teal-500",   glow: "rgba(16,185,129,0.4)",  bg: "rgba(16,185,129,0.12)",  border: "rgba(16,185,129,0.5)" },
];

const TYPE_META: Record<StarterQuestion["type"], { emoji: string; label: string }> = {
  times:   { emoji: "✖️", label: "Times" },
  divide:  { emoji: "➗", label: "Divide" },
  array:   { emoji: "⬜", label: "Array" },
  inverse: { emoji: "🔄", label: "Inverse" },
  time:    { emoji: "⏰", label: "Time" },
};

interface Props { level: Level; }

export function DailyStarterModule({ level }: Props) {
  const [qs, setQs] = useState<StarterQuestion[]>(() => genStarterQuestions(level));
  const [revealed, setRevealed] = useState<boolean[]>([false, false, false, false, false]);

  function newSet() {
    setQs(genStarterQuestions(level));
    setRevealed([false, false, false, false, false]);
  }

  function revealAll() { setRevealed([true, true, true, true, true]); }
  function toggleReveal(i: number) { setRevealed((r) => r.map((v, j) => (j === i ? !v : v))); }

  return (
    <div className="flex flex-col h-full gap-3 p-4">
      {/* Controls */}
      <div className="flex gap-2 justify-end flex-shrink-0">
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={newSet}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold text-white/70 hover:text-white hover:bg-white/10 transition-all border border-white/15"
        >
          <RefreshCw size={13} />
          New Set
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={revealAll}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/30"
        >
          <Eye size={13} />
          Reveal All
        </motion.button>
      </div>

      {/* Question grid */}
      <div className="grid grid-cols-5 gap-3 flex-1 min-h-0">
        {qs.map((q, i) => {
          const pal = PALETTES[i % PALETTES.length];
          const meta = TYPE_META[q.type];
          const isRevealed = revealed[i];
          return (
            <motion.button
              key={i}
              type="button"
              onClick={() => toggleReveal(i)}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: i * 0.07, type: "spring", stiffness: 280, damping: 22 }}
              whileHover={{ y: -4, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="relative flex flex-col gap-2 rounded-2xl p-4 text-left cursor-pointer overflow-hidden focus-visible:outline-none"
              style={{
                background: "rgba(255,255,255,0.07)",
                border: `1px solid rgba(255,255,255,0.12)`,
                backdropFilter: "blur(8px)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.boxShadow = `0 10px 36px ${pal.glow}`;
                (e.currentTarget as HTMLElement).style.border = `1px solid rgba(255,255,255,0.22)`;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.boxShadow = "";
                (e.currentTarget as HTMLElement).style.border = `1px solid rgba(255,255,255,0.12)`;
              }}
            >
              {/* Corner accent */}
              <div className={`absolute top-0 right-0 w-20 h-20 rounded-bl-[50px] bg-gradient-to-br ${pal.gradient} opacity-20`} />

              {/* Header */}
              <div className="flex items-center gap-2 relative z-10">
                <span className="text-xl leading-none">{meta.emoji}</span>
                <span className={`text-xs font-black uppercase tracking-wide px-2 py-0.5 rounded-full bg-gradient-to-r ${pal.gradient} text-white`}>
                  Q{i + 1}
                </span>
              </div>

              {/* Question */}
              <p
                className="font-bold text-lg text-white flex-1 leading-snug m-0 relative z-10"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {q.question}
              </p>

              {/* Hint */}
              {q.hint && !isRevealed && (
                <p className="text-xs text-white/40 italic m-0 relative z-10">{q.hint}</p>
              )}

              {/* Answer reveal */}
              <AnimatePresence mode="wait">
                {isRevealed ? (
                  <motion.div
                    key="answer"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    className={`rounded-xl px-3 py-2 text-center relative z-10 bg-gradient-to-r ${pal.gradient}`}
                    style={{ boxShadow: `0 6px 20px ${pal.glow}` }}
                  >
                    <span
                      className="text-3xl font-black text-white"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {q.answer}
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="hidden"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="rounded-xl px-3 py-2 text-center border border-dashed border-white/20 bg-white/5 relative z-10"
                  >
                    <span className="text-xs text-white/35">Tap to reveal</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
