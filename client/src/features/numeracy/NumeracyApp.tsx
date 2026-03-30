import { useState } from "react";
import { Play, ChevronRight, Clock, BookMarked } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { NumeracyShell } from "./components/NumeracyShell";
import { ActivityFrame } from "./components/ActivityFrame";
import { ToolStudio } from "./components/ToolStudio";
import { DailyStarterModule } from "./renderers/DailyStarterRenderer";
import { QuickChecksModule } from "./renderers/QuickChecksRenderer";
import {
  ArraysModule,
  FractionsLabModule,
  TimeLabModule,
  CalendarModule,
} from "./renderers/LegacyModules";

import { defaultPacks } from "./packs/defaultPacks";
import type { ActivityBlock, Level, NumeracyView, Pack, RendererKey } from "./types";

// ---------------------------------------------------------------------------
// Renderer registry
// ---------------------------------------------------------------------------

function renderBlock(block: ActivityBlock, level: Level) {
  switch (block.renderer) {
    case "dailyStarter":
      return <DailyStarterModule level={level} />;
    case "arrayLab":
      return <ArraysModule level={level} />;
    case "fractionLab":
      return <FractionsLabModule level={level} />;
    case "timeLab":
      return <TimeLabModule level={level} />;
    case "calendarTimetable":
      return <CalendarModule level={level} />;
    case "quickCheck":
      return <QuickChecksModule level={level} defaultStrandId={block.taskRef} />;
    case "mentalMathsLink":
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center p-8 max-w-sm">
            <div className="text-7xl mb-4">🧠</div>
            <h3
              className="text-3xl font-black text-white mb-2"
              style={{ fontFamily: "var(--font-display)", textShadow: "0 0 30px rgba(255,255,255,0.2)" }}
            >
              Mental Maths Challenge
            </h3>
            <p className="text-white/50 mb-6">
              Opens as a separate full-screen experience with 5-day weekly grid and category selection.
            </p>
            <motion.button
              whileTap={{ scale: 0.96 }}
              whileHover={{ scale: 1.03 }}
              className="px-6 py-3 rounded-2xl text-sm font-black text-white bg-gradient-to-r from-rose-500 to-pink-600 shadow-lg shadow-rose-500/30"
              onClick={() => window.location.assign("/mental-maths")}
            >
              Open Mental Maths ↗
            </motion.button>
          </div>
        </div>
      );
    default:
      return (
        <div className="flex items-center justify-center h-full text-white/40 text-sm">
          Unknown renderer: {block.renderer}
        </div>
      );
  }
}

// ---------------------------------------------------------------------------
// CfE level gradient palette
// ---------------------------------------------------------------------------

const CFE_BADGE: Record<string, { gradient: string; glow: string }> = {
  early:   { gradient: "from-rose-500 to-pink-600",     glow: "rgba(244,63,94,0.35)" },
  first:   { gradient: "from-sky-500 to-cyan-500",      glow: "rgba(14,165,233,0.35)" },
  second:  { gradient: "from-violet-500 to-purple-600", glow: "rgba(139,92,246,0.35)" },
  mixed:   { gradient: "from-slate-400 to-slate-600",   glow: "rgba(100,116,139,0.2)" },
};
const CFE_LABEL: Record<string, string> = {
  early: "Early Level", first: "First Level", second: "Second Level", mixed: "Mixed",
};

// Card accent gradients cycling across packs
const PACK_GRADIENTS = [
  "from-indigo-500 to-violet-600",
  "from-sky-500 to-cyan-500",
  "from-emerald-500 to-teal-500",
  "from-amber-400 to-orange-500",
  "from-fuchsia-500 to-rose-500",
];
const PACK_GLOWS = [
  "rgba(99,102,241,0.4)",
  "rgba(14,165,233,0.4)",
  "rgba(16,185,129,0.4)",
  "rgba(245,158,11,0.4)",
  "rgba(217,70,239,0.4)",
];

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const fadeUp = {
  hidden: { opacity: 0, y: 22, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 280, damping: 22 } },
};

// ---------------------------------------------------------------------------
// Main app component
// ---------------------------------------------------------------------------

export default function NumeracyApp() {
  const [level, setLevel] = useState<Level>(
    () => (localStorage.getItem("num-level") as Level) || "core",
  );
  const [view, setView] = useState<NumeracyView>("teach");
  const [activePack, setActivePack] = useState<Pack | null>(defaultPacks[1]);
  const [activeSessionIdx, setActiveSessionIdx] = useState(0);
  const [activeBlockIdx, setActiveBlockIdx] = useState(0);
  const [activeTool, setActiveTool] = useState<RendererKey | null>(null);

  function setLevelAndSave(l: Level) {
    setLevel(l);
    localStorage.setItem("num-level", l);
  }

  function launchPack(pack: Pack) {
    setActivePack(pack);
    setActiveSessionIdx(0);
    setActiveBlockIdx(0);
    setView("teach");
  }

  function handleSelectTool(renderer: RendererKey) {
    setActiveTool(renderer);
    setView("tools");
  }

  const activeSession = activePack?.sessions[activeSessionIdx] ?? null;
  const activeBlock = activeSession?.blocks[activeBlockIdx] ?? null;
  const totalBlocks = activeSession?.blocks.length ?? 0;
  const sessionProgress = totalBlocks > 0 ? ((activeBlockIdx + 1) / totalBlocks) * 100 : 0;

  const shellSubtitle =
    view === "teach" && activePack ? activePack.title
    : view === "tools" && activeTool ? activeTool
    : undefined;

  // ── Teach Now view ────────────────────────────────────────────────────────

  function renderTeachView() {
    if (!activePack) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-6 p-8">
          <motion.div
            className="text-7xl"
            animate={{ rotate: [0, -8, 8, 0], scale: [1, 1.05, 1] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            🎯
          </motion.div>
          <div className="text-center max-w-md">
            <h2
              className="text-3xl font-black text-white mb-2"
              style={{ fontFamily: "var(--font-display)", textShadow: "0 0 30px rgba(255,255,255,0.15)" }}
            >
              No pack selected
            </h2>
            <p className="text-white/50 mb-6">
              Choose a pack from the library or jump straight into a tool.
            </p>
            <div className="flex gap-3 justify-center">
              <motion.button
                whileTap={{ scale: 0.96 }}
                whileHover={{ scale: 1.03 }}
                onClick={() => setView("library")}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl font-black text-sm text-white bg-gradient-to-r from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30"
              >
                📚 Browse Packs
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                whileHover={{ scale: 1.03 }}
                onClick={() => setView("tools")}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl font-black text-sm text-white/70 border border-white/15 hover:bg-white/10 transition-all"
              >
                🔧 Open Tools
              </motion.button>
            </div>
          </div>
        </div>
      );
    }

    if (!activeSession || !activeBlock) {
      return (
        <div className="flex items-center justify-center h-full text-white/40">
          Invalid session state
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full">
        {/* Pack / session bar */}
        <div
          className="flex items-center gap-3 px-4 py-2 flex-shrink-0"
          style={{
            background: "rgba(0,0,0,0.2)",
            backdropFilter: "blur(8px)",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <Select
            value={activePack.id}
            onValueChange={(id) => {
              const p = defaultPacks.find((pk) => pk.id === id);
              if (p) launchPack(p);
            }}
          >
            <SelectTrigger className="h-8 text-sm font-bold max-w-[220px] bg-white/10 border-white/15 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {defaultPacks.map((pk) => (
                <SelectItem key={pk.id} value={pk.id} className="text-sm">
                  {pk.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <ChevronRight size={14} className="text-white/30 flex-shrink-0" />

          {activePack.sessions.length > 1 ? (
            <Select
              value={String(activeSessionIdx)}
              onValueChange={(v) => {
                setActiveSessionIdx(Number(v));
                setActiveBlockIdx(0);
              }}
            >
              <SelectTrigger className="h-8 text-sm max-w-[200px] bg-white/10 border-white/15 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {activePack.sessions.map((s, i) => (
                  <SelectItem key={s.id} value={String(i)} className="text-sm">
                    {s.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <span className="text-sm text-white/70 font-bold truncate">{activeSession.title}</span>
          )}

          {activeSession.estimatedMinutes && (
            <span className="flex items-center gap-1 text-xs text-white/40 ml-auto flex-shrink-0">
              <Clock size={12} />
              {activeSession.estimatedMinutes} min
            </span>
          )}

          {/* Progress display */}
          <div className="flex items-center gap-2 ml-2 flex-shrink-0">
            <div className="w-20 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full"
                animate={{ width: `${sessionProgress}%` }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              />
            </div>
            <span className="text-xs text-white/40 font-bold">
              {activeBlockIdx + 1}/{totalBlocks}
            </span>
          </div>
        </div>

        {/* Block navigation pills */}
        <div
          className="flex items-center gap-1.5 px-4 py-2 overflow-x-auto flex-shrink-0"
          style={{ background: "rgba(0,0,0,0.15)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          {activeSession.blocks.map((block, i) => (
            <motion.button
              key={block.id}
              type="button"
              onClick={() => setActiveBlockIdx(i)}
              whileTap={{ scale: 0.93 }}
              className={[
                "flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-black transition-all",
                i === activeBlockIdx
                  ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30"
                  : i < activeBlockIdx
                  ? "bg-white/15 text-white/70"
                  : "bg-white/8 text-white/40 border border-white/10 hover:bg-white/15 hover:text-white/70",
              ].join(" ")}
            >
              {i + 1}. {block.title}
            </motion.button>
          ))}
        </div>

        {/* Activity content */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <ActivityFrame
            block={activeBlock}
            level={level}
            blockIndex={activeBlockIdx}
            totalBlocks={totalBlocks}
            onPrev={() => setActiveBlockIdx((i) => Math.max(0, i - 1))}
            onNext={() => setActiveBlockIdx((i) => Math.min(totalBlocks - 1, i + 1))}
            onBackToSession={() => setActiveBlockIdx(0)}
          >
            {renderBlock(activeBlock, level)}
          </ActivityFrame>
        </div>
      </div>
    );
  }

  // ── Library view ──────────────────────────────────────────────────────────

  function renderLibraryView() {
    return (
      <div className="flex flex-col h-full overflow-auto p-5 gap-5">
        <motion.div
          className="flex items-center gap-3 flex-shrink-0"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <h2
            className="text-2xl font-black text-white flex-1"
            style={{ fontFamily: "var(--font-display)", textShadow: "0 0 30px rgba(255,255,255,0.15)" }}
          >
            📚 My Packs
          </h2>
          <span className="text-sm text-white/40 font-bold">{defaultPacks.length} packs</span>
        </motion.div>

        <motion.div
          className="grid grid-cols-2 gap-4"
          variants={stagger}
          initial="hidden"
          animate="show"
        >
          {defaultPacks.map((pack, idx) => {
            const isActive = activePack?.id === pack.id;
            const totalMins = pack.sessions.reduce((sum, s) => sum + (s.estimatedMinutes ?? 0), 0);
            const blockCount = pack.sessions.reduce((sum, s) => sum + s.blocks.length, 0);
            const cfe = CFE_BADGE[pack.cfeLevel] ?? CFE_BADGE.mixed;
            const grad = PACK_GRADIENTS[idx % PACK_GRADIENTS.length];
            const glow = PACK_GLOWS[idx % PACK_GLOWS.length];
            return (
              <motion.div
                key={pack.id}
                variants={fadeUp}
                whileHover={{ y: -4 }}
                className="relative flex flex-col gap-3 rounded-2xl p-5 overflow-hidden cursor-pointer"
                style={{
                  background: isActive ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.07)",
                  border: isActive ? `1px solid rgba(255,255,255,0.3)` : "1px solid rgba(255,255,255,0.1)",
                  backdropFilter: "blur(8px)",
                  boxShadow: isActive ? `0 8px 32px ${glow}` : "none",
                }}
              >
                {/* Background gradient swatch */}
                <div className={`absolute top-0 right-0 w-36 h-36 rounded-bl-[70px] bg-gradient-to-br ${grad} opacity-20`} />

                {/* CfE badge + active */}
                <div className="flex items-center gap-2 relative z-10">
                  <span
                    className={`text-xs font-black px-2.5 py-0.5 rounded-full bg-gradient-to-r ${cfe.gradient} text-white shadow-sm`}
                    style={{ boxShadow: `0 3px 10px ${cfe.glow}` }}
                  >
                    {CFE_LABEL[pack.cfeLevel]}
                  </span>
                  {isActive && (
                    <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/20">
                      ▶ Active
                    </span>
                  )}
                  <span className="ml-auto text-xs text-white/40 font-bold">
                    {pack.sessions.length} session{pack.sessions.length !== 1 ? "s" : ""}
                  </span>
                </div>

                {/* Title */}
                <div className="relative z-10">
                  <h3
                    className="font-black text-white text-base mb-1 leading-snug"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {pack.title}
                  </h3>
                  <p className="text-xs text-white/50 leading-relaxed line-clamp-2">
                    {pack.description}
                  </p>
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 relative z-10">
                  {pack.topics.slice(0, 4).map((topic) => (
                    <span
                      key={topic}
                      className="text-xs font-bold px-2 py-0.5 rounded-full text-white/70 border border-white/15"
                      style={{ background: "rgba(255,255,255,0.08)" }}
                    >
                      {topic}
                    </span>
                  ))}
                </div>

                {/* Footer */}
                <div className="flex items-center gap-2 mt-auto pt-1 relative z-10">
                  <span className="flex items-center gap-1 text-xs text-white/40">
                    <Clock size={11} />
                    {totalMins > 0 ? `${totalMins} min` : "—"}
                  </span>
                  <span className="text-xs text-white/25">·</span>
                  <span className="text-xs text-white/40">{blockCount} activities</span>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    whileHover={{ scale: 1.04 }}
                    className={[
                      "ml-auto flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-black text-white",
                      `bg-gradient-to-r ${grad} shadow-lg`,
                    ].join(" ")}
                    style={{ boxShadow: `0 4px 16px ${glow}` }}
                    onClick={() => launchPack(pack)}
                  >
                    <Play size={11} />
                    {isActive ? "Resume" : "Launch"}
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Future placeholder */}
        <motion.div
          className="flex-shrink-0 rounded-2xl p-4 text-center"
          style={{ border: "1px dashed rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.03)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <BookMarked size={18} className="text-white/20 mx-auto mb-1" />
          <p className="text-xs text-white/30 font-bold">
            Custom and duplicated packs will appear here in a future update.
          </p>
        </motion.div>
      </div>
    );
  }

  // ── Tools view ────────────────────────────────────────────────────────────

  function renderToolsView() {
    if (activeTool) {
      const syntheticBlock: ActivityBlock = {
        id: "tool-direct",
        renderer: activeTool,
        title: activeTool,
        type: "explore",
      };
      return (
        <ActivityFrame
          block={syntheticBlock}
          level={level}
          blockIndex={0}
          totalBlocks={1}
          onPrev={() => {}}
          onNext={() => {}}
          onBackToSession={() => setActiveTool(null)}
        >
          {renderBlock(syntheticBlock, level)}
        </ActivityFrame>
      );
    }
    return <ToolStudio onSelectTool={handleSelectTool} />;
  }

  // ── Main render ───────────────────────────────────────────────────────────

  return (
    <NumeracyShell
      view={view}
      setView={(v) => {
        setView(v);
        if (v !== "tools") setActiveTool(null);
      }}
      level={level}
      setLevel={setLevelAndSave}
      activePackTitle={shellSubtitle}
      showBlobs={view !== "teach" || !activePack}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="h-full"
        >
          {view === "teach" && renderTeachView()}
          {view === "library" && renderLibraryView()}
          {view === "tools" && renderToolsView()}
        </motion.div>
      </AnimatePresence>
    </NumeracyShell>
  );
}
