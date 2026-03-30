import { useLocation } from "wouter";
import { Home } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Level, NumeracyView } from "../types";

interface NumeracyShellProps {
  view: NumeracyView;
  setView: (v: NumeracyView) => void;
  level: Level;
  setLevel: (l: Level) => void;
  activePackTitle?: string;
  activeTool?: string;
  children: React.ReactNode;
  showBlobs?: boolean;
}

const LEVEL_META: Record<Level, { label: string; gradient: string; glow: string }> = {
  support: {
    label: "Support",
    gradient: "from-amber-400 to-orange-500",
    glow: "shadow-amber-400/40",
  },
  core: {
    label: "Core",
    gradient: "from-indigo-500 to-violet-600",
    glow: "shadow-indigo-400/40",
  },
  challenge: {
    label: "Challenge",
    gradient: "from-fuchsia-500 to-rose-500",
    glow: "shadow-fuchsia-400/40",
  },
};

const VIEW_TABS: { id: NumeracyView; label: string; emoji: string }[] = [
  { id: "teach", label: "Teach Now", emoji: "🎯" },
  { id: "library", label: "My Packs", emoji: "📚" },
  { id: "tools", label: "Tools", emoji: "🔧" },
];

// Per-view background gradients
const VIEW_BG: Record<NumeracyView, string> = {
  teach:   "from-emerald-950 via-teal-900 to-cyan-900",
  library: "from-indigo-950 via-violet-900 to-purple-900",
  tools:   "from-slate-950 via-slate-900 to-zinc-900",
};

const BLOB_COLOURS: Record<NumeracyView, [string, string, string]> = {
  teach:   ["bg-emerald-500/20", "bg-teal-400/15", "bg-cyan-500/10"],
  library: ["bg-violet-500/20", "bg-fuchsia-400/15", "bg-indigo-500/10"],
  tools:   ["bg-slate-500/10", "bg-zinc-400/10", "bg-slate-600/10"],
};

export function NumeracyShell({
  view,
  setView,
  level,
  setLevel,
  activePackTitle,
  activeTool,
  children,
}: NumeracyShellProps) {
  const [, setLocation] = useLocation();
  const levelMeta = LEVEL_META[level];
  const blobs = BLOB_COLOURS[view];

  const subtitle =
    view === "teach" && activePackTitle
      ? activePackTitle
      : view === "tools" && activeTool
      ? activeTool
      : null;

  return (
    <div className={`fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-br ${VIEW_BG[view]} transition-all duration-700`}>

      {/* ── Animated background blobs ── */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className={`absolute top-[-15%] left-[-10%] w-[600px] h-[600px] rounded-full blur-3xl ${blobs[0]}`}
          animate={{ x: [0, 60, 0], y: [0, 40, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className={`absolute bottom-[-15%] right-[-10%] w-[700px] h-[700px] rounded-full blur-3xl ${blobs[1]}`}
          animate={{ x: [0, -50, 0], y: [0, -60, 0], scale: [1, 1.2, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut", delay: 3 }}
        />
        <motion.div
          className={`absolute top-[40%] left-[55%] w-[400px] h-[400px] rounded-full blur-3xl ${blobs[2]}`}
          animate={{ x: [0, -80, 0], y: [0, 70, 0], scale: [1, 1.3, 1] }}
          transition={{ duration: 26, repeat: Infinity, ease: "easeInOut", delay: 7 }}
        />
      </div>

      {/* ── Header ── */}
      <header className="relative z-20 flex items-center gap-3 px-5 py-3 flex-shrink-0"
        style={{ backdropFilter: "blur(16px)", background: "rgba(0,0,0,0.25)", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>

        {/* Hub back */}
        <button
          type="button"
          onClick={() => setLocation("/")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-all text-sm font-bold"
        >
          <Home size={14} />
          Hub
        </button>

        {/* Brand + breadcrumb */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span
            className="font-black text-xl text-white tracking-tight"
            style={{ fontFamily: "var(--font-display)", textShadow: "0 0 20px rgba(52,211,153,0.5)" }}
          >
            🔢 Numeracy
          </span>
          <AnimatePresence mode="wait">
            {subtitle && (
              <motion.span
                key={subtitle}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="text-white/50 text-sm font-semibold truncate hidden sm:block"
              >
                › {subtitle}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Nav tabs */}
        <nav className="flex gap-1 p-1 rounded-2xl" style={{ background: "rgba(255,255,255,0.08)" }}>
          {VIEW_TABS.map((tab) => (
            <motion.button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className="relative px-4 py-1.5 rounded-xl text-sm font-bold transition-colors z-10"
              style={{ color: view === tab.id ? "#fff" : "rgba(255,255,255,0.5)" }}
              whileTap={{ scale: 0.95 }}
            >
              {view === tab.id && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-xl bg-white/20"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10">{tab.emoji} {tab.label}</span>
            </motion.button>
          ))}
        </nav>

        {/* Tier selector */}
        <div className="flex gap-1.5 pl-3" style={{ borderLeft: "1px solid rgba(255,255,255,0.15)" }}>
          {(Object.keys(LEVEL_META) as Level[]).map((l) => {
            const meta = LEVEL_META[l];
            const isActive = level === l;
            return (
              <motion.button
                key={l}
                type="button"
                onClick={() => setLevel(l)}
                whileTap={{ scale: 0.92 }}
                className={[
                  "px-3 py-1 rounded-full text-xs font-black capitalize transition-all",
                  isActive
                    ? `bg-gradient-to-r ${meta.gradient} text-white shadow-lg ${meta.glow}`
                    : "text-white/50 hover:text-white/80 hover:bg-white/10",
                ].join(" ")}
                aria-pressed={isActive}
              >
                {meta.label}
              </motion.button>
            );
          })}
        </div>
      </header>

      {/* ── Content ── */}
      <div className="flex-1 min-h-0 overflow-hidden relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="h-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Level badge (used in ActivityFrame)
// ---------------------------------------------------------------------------

export function LevelBadge({ level }: { level: Level }) {
  const gradients: Record<Level, string> = {
    support: "from-amber-400 to-orange-500",
    core: "from-indigo-500 to-violet-600",
    challenge: "from-fuchsia-500 to-rose-500",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black text-white bg-gradient-to-r ${gradients[level]} capitalize shadow-sm`}
    >
      {level}
    </span>
  );
}
