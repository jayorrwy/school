import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { LevelBadge } from "./NumeracyShell";
import type { ActivityBlock, BlockType, Level } from "../types";

interface ActivityFrameProps {
  block: ActivityBlock;
  level: Level;
  blockIndex: number;
  totalBlocks: number;
  onPrev: () => void;
  onNext: () => void;
  onBackToSession: () => void;
  children: React.ReactNode;
}

const BLOCK_TYPE_META: Record<BlockType, { label: string; gradient: string; glow: string }> = {
  explore:   { label: "Explore",   gradient: "from-sky-500 to-cyan-500",        glow: "rgba(14,165,233,0.3)" },
  explain:   { label: "Explain",   gradient: "from-indigo-500 to-violet-600",   glow: "rgba(99,102,241,0.3)" },
  practice:  { label: "Practice",  gradient: "from-emerald-500 to-teal-500",    glow: "rgba(16,185,129,0.3)" },
  apply:     { label: "Apply",     gradient: "from-amber-400 to-orange-500",    glow: "rgba(245,158,11,0.3)" },
  check:     { label: "Check",     gradient: "from-rose-500 to-pink-600",       glow: "rgba(244,63,94,0.3)" },
  intervene: { label: "Intervene", gradient: "from-orange-400 to-red-500",      glow: "rgba(249,115,22,0.3)" },
};

export function ActivityFrame({
  block,
  level,
  blockIndex,
  totalBlocks,
  onPrev,
  onNext,
  onBackToSession,
  children,
}: ActivityFrameProps) {
  const meta = BLOCK_TYPE_META[block.type] ?? BLOCK_TYPE_META.explore;
  const progress = totalBlocks > 1 ? ((blockIndex + 1) / totalBlocks) * 100 : 100;

  return (
    <div className="flex flex-col h-full">
      {/* Title strip — glass over the dark shell */}
      <div
        className="flex items-center gap-3 px-4 py-2.5 flex-shrink-0"
        style={{
          background: "rgba(0,0,0,0.3)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        {/* Back */}
        <button
          type="button"
          onClick={onBackToSession}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-white/60 hover:text-white hover:bg-white/10 border border-white/10 transition-all"
        >
          <ChevronLeft size={13} />
          Session
        </button>

        {/* Block type badge + title */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span
            className={`text-xs font-black px-2.5 py-0.5 rounded-full bg-gradient-to-r ${meta.gradient} text-white shadow-sm`}
            style={{ boxShadow: `0 3px 12px ${meta.glow}` }}
          >
            {meta.label}
          </span>
          <span
            className="font-bold text-white text-sm truncate"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {block.title}
          </span>
        </div>

        <LevelBadge level={level} />

        {/* Counter */}
        <span className="text-xs text-white/40 font-bold flex-shrink-0">
          {blockIndex + 1}/{totalBlocks}
        </span>

        {/* Prev / Next */}
        <div className="flex gap-1">
          <button
            type="button"
            onClick={onPrev}
            disabled={blockIndex === 0}
            aria-label="Previous block"
            className="w-8 h-8 rounded-xl flex items-center justify-center border border-white/15 text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={blockIndex === totalBlocks - 1}
            aria-label="Next block"
            className="w-8 h-8 rounded-xl flex items-center justify-center border border-white/15 text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {/* Animated progress bar */}
      <div className="h-0.5 flex-shrink-0 relative bg-white/10">
        <motion.div
          className={`absolute inset-y-0 left-0 bg-gradient-to-r ${meta.gradient}`}
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          style={{ boxShadow: `0 0 10px ${meta.glow}` }}
        />
      </div>

      {/* Teacher notes */}
      {block.teacherNotes && (
        <div
          className="px-4 py-1.5 text-xs font-medium flex-shrink-0"
          style={{
            background: "rgba(245,158,11,0.15)",
            borderBottom: "1px solid rgba(245,158,11,0.25)",
            color: "rgba(253,230,138,1)",
          }}
        >
          💡 {block.teacherNotes}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {children}
      </div>
    </div>
  );
}
