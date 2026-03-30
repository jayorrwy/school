import { useState } from "react";
import { ChevronLeft, RefreshCw, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { quickCheckBank, type QuickItem } from "../data/quickCheckBank";
import type { Level } from "../types";

const STRAND_GRADIENTS = [
  "from-indigo-500 to-violet-600",
  "from-sky-500 to-cyan-500",
  "from-amber-400 to-orange-500",
  "from-emerald-500 to-teal-500",
  "from-rose-500 to-pink-600",
  "from-fuchsia-500 to-purple-600",
];
const STRAND_GLOWS = [
  "rgba(99,102,241,0.4)",
  "rgba(14,165,233,0.4)",
  "rgba(245,158,11,0.4)",
  "rgba(16,185,129,0.4)",
  "rgba(244,63,94,0.4)",
  "rgba(217,70,239,0.4)",
];

interface Props {
  level: Level;
  defaultStrandId?: string;
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 22 } },
};

export function QuickChecksModule({ level, defaultStrandId }: Props) {
  const initial = defaultStrandId
    ? quickCheckBank.findIndex((s) => s.id === defaultStrandId)
    : null;

  const [strandIdx, setStrandIdx] = useState<number | null>(
    initial !== null && initial >= 0 ? initial : null,
  );
  const [qs, setQs] = useState<QuickItem[]>([]);
  const [revealed, setRevealed] = useState<boolean[]>([]);

  function openStrand(i: number) {
    const strand = quickCheckBank[i];
    const newQs = strand.generateItems(level);
    setQs(newQs);
    setStrandIdx(i);
    setRevealed(new Array(newQs.length).fill(false));
  }

  function revealAll() { setRevealed((r) => r.map(() => true)); }
  function newSet() { if (strandIdx !== null) openStrand(strandIdx); }
  function toggleReveal(i: number) { setRevealed((r) => r.map((v, j) => (j === i ? !v : v))); }

  // ── Strand detail ─────────────────────────────────────────────────────────
  if (strandIdx !== null) {
    const strand = quickCheckBank[strandIdx];
    const grad = STRAND_GRADIENTS[strandIdx % STRAND_GRADIENTS.length];
    const glow = STRAND_GLOWS[strandIdx % STRAND_GLOWS.length];
    return (
      <div className="flex flex-col h-full gap-3 p-4">
        {/* Controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm font-bold text-white/60 hover:text-white hover:bg-white/10 border border-white/10 transition-all"
            onClick={() => setStrandIdx(null)}
          >
            <ChevronLeft size={14} />
            Strands
          </motion.button>

          <span
            className={`font-black text-xl flex-1 bg-gradient-to-r ${grad} bg-clip-text text-transparent`}
            style={{ fontFamily: "var(--font-display)" }}
          >
            {strand.icon} {strand.name}
          </span>

          <div className="flex gap-2 ml-auto">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={newSet}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold text-white/70 hover:text-white hover:bg-white/10 border border-white/15 transition-all"
            >
              <RefreshCw size={13} />
              New Set
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={revealAll}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-sm font-black text-white bg-gradient-to-r ${grad} shadow-lg`}
              style={{ boxShadow: `0 6px 20px ${glow}` }}
            >
              <Eye size={13} />
              Reveal All
            </motion.button>
          </div>
        </div>

        {/* Q grid */}
        <motion.div
          className="grid grid-cols-3 gap-3 flex-1 min-h-0"
          variants={container}
          initial="hidden"
          animate="show"
        >
          {qs.map((q, i) => (
            <motion.button
              key={i}
              variants={item}
              type="button"
              onClick={() => toggleReveal(i)}
              whileHover={{ y: -4, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="relative flex flex-col gap-2 rounded-2xl p-4 text-left cursor-pointer overflow-hidden focus-visible:outline-none"
              style={{
                background: "rgba(255,255,255,0.07)",
                border: "1px solid rgba(255,255,255,0.12)",
                backdropFilter: "blur(8px)",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = `0 10px 36px ${glow}`; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = ""; }}
            >
              <div className={`absolute top-0 right-0 w-20 h-20 rounded-bl-[50px] bg-gradient-to-br ${grad} opacity-20`} />
              <span className={`text-xs font-black uppercase tracking-wide bg-gradient-to-r ${grad} bg-clip-text text-transparent relative z-10`}>
                Q{i + 1}
              </span>
              <p
                className="font-bold text-xl text-white flex-1 m-0 leading-snug relative z-10"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {q.q}
              </p>
              <AnimatePresence mode="wait">
                {revealed[i] ? (
                  <motion.div
                    key="ans"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ type: "spring", stiffness: 400, damping: 20 }}
                    className={`rounded-xl px-3 py-2 text-center bg-gradient-to-r ${grad} relative z-10`}
                    style={{ boxShadow: `0 6px 20px ${glow}` }}
                  >
                    <span className="text-3xl font-black text-white" style={{ fontFamily: "var(--font-display)" }}>
                      {q.a}
                    </span>
                  </motion.div>
                ) : (
                  <motion.div
                    key="hide"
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
          ))}
        </motion.div>
      </div>
    );
  }

  // ── Strand picker ─────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full gap-4 p-4">
      <motion.p
        className="text-sm font-bold text-white/50 m-0 flex-shrink-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        Choose a strand to start a quick check:
      </motion.p>

      <motion.div
        className="grid grid-cols-3 gap-4 flex-1 min-h-0"
        variants={container}
        initial="hidden"
        animate="show"
      >
        {quickCheckBank.map((strand, i) => {
          const grad = STRAND_GRADIENTS[i % STRAND_GRADIENTS.length];
          const glow = STRAND_GLOWS[i % STRAND_GLOWS.length];
          return (
            <motion.button
              key={strand.id}
              variants={item}
              type="button"
              onClick={() => openStrand(i)}
              whileHover={{ y: -5, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="relative flex flex-col gap-3 rounded-2xl p-5 text-left cursor-pointer overflow-hidden focus-visible:outline-none"
              style={{
                background: "rgba(255,255,255,0.07)",
                border: "1px solid rgba(255,255,255,0.12)",
                backdropFilter: "blur(8px)",
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = `0 12px 40px ${glow}`; (e.currentTarget as HTMLElement).style.border = "1px solid rgba(255,255,255,0.25)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = ""; (e.currentTarget as HTMLElement).style.border = "1px solid rgba(255,255,255,0.12)"; }}
            >
              <div className={`absolute top-0 right-0 w-28 h-28 rounded-bl-[60px] bg-gradient-to-br ${grad} opacity-25`} />
              <div className="text-4xl leading-none relative z-10">{strand.icon}</div>
              <div
                className={`text-xl font-black bg-gradient-to-r ${grad} bg-clip-text text-transparent relative z-10`}
                style={{ fontFamily: "var(--font-display)" }}
              >
                {strand.name}
              </div>
              <div className="text-xs text-white/40 font-medium relative z-10">6 questions</div>
            </motion.button>
          );
        })}
      </motion.div>
    </div>
  );
}
