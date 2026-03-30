import { useLocation } from "wouter";
import { motion } from "framer-motion";
import type { RendererKey } from "../types";

interface ToolEntry {
  renderer: RendererKey | "mentalMathsLink";
  label: string;
  icon: string;
  desc: string;
  gradient: string;
  glow: string;
  external?: boolean;
}

const TOOLS: ToolEntry[] = [
  {
    renderer: "dailyStarter",
    label: "Daily Starter",
    icon: "⭐",
    desc: "5 starter questions across all strands",
    gradient: "from-indigo-500 via-violet-500 to-purple-600",
    glow: "rgba(99,102,241,0.35)",
  },
  {
    renderer: "arrayLab",
    label: "Arrays + Inverse",
    icon: "⬜",
    desc: "Build arrays, explore multiplication and division",
    gradient: "from-sky-500 via-cyan-500 to-teal-500",
    glow: "rgba(14,165,233,0.35)",
  },
  {
    renderer: "fractionLab",
    label: "Fractions Lab",
    icon: "🍕",
    desc: "Fraction Wall, Pizzas and Fractions of a Quantity",
    gradient: "from-emerald-500 via-green-500 to-lime-500",
    glow: "rgba(16,185,129,0.35)",
  },
  {
    renderer: "timeLab",
    label: "Time Lab",
    icon: "🕐",
    desc: "Colour-coded clock, random times and pupil tasks",
    gradient: "from-amber-500 via-orange-500 to-red-500",
    glow: "rgba(245,158,11,0.35)",
  },
  {
    renderer: "calendarTimetable",
    label: "Calendar & Timetable",
    icon: "📅",
    desc: "Read calendars and timetables with guided questions",
    gradient: "from-violet-500 via-fuchsia-500 to-pink-500",
    glow: "rgba(139,92,246,0.35)",
  },
  {
    renderer: "quickCheck",
    label: "Quick Checks",
    icon: "✅",
    desc: "Mini assessments across 6 maths strands",
    gradient: "from-teal-500 via-emerald-500 to-green-600",
    glow: "rgba(20,184,166,0.35)",
  },
  {
    renderer: "mentalMathsLink",
    label: "Mental Maths",
    icon: "🧠",
    desc: "Skip counting, tables, fractions & time. 5-day weekly mode.",
    gradient: "from-rose-500 via-pink-500 to-fuchsia-600",
    glow: "rgba(244,63,94,0.35)",
    external: true,
  },
];

interface ToolStudioProps {
  onSelectTool: (renderer: RendererKey) => void;
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 20, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 22 } },
};

export function ToolStudio({ onSelectTool }: ToolStudioProps) {
  const [, setLocation] = useLocation();

  function handleClick(tool: ToolEntry) {
    if (tool.external) { setLocation("/mental-maths"); return; }
    if (tool.renderer !== "mentalMathsLink") onSelectTool(tool.renderer as RendererKey);
  }

  return (
    <div className="flex flex-col h-full overflow-auto p-6 gap-5">
      {/* Heading */}
      <motion.div
        className="flex-shrink-0"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h2
          className="text-2xl font-black text-white tracking-tight mb-1"
          style={{ fontFamily: "var(--font-display)", textShadow: "0 0 30px rgba(255,255,255,0.2)" }}
        >
          🔧 Tools
        </h2>
        <p className="text-sm text-white/50">
          Jump straight into any tool. For structured teaching, use a pack from{" "}
          <span className="text-white/70 font-bold">My Packs</span>.
        </p>
      </motion.div>

      {/* Grid */}
      <motion.div
        className="grid grid-cols-3 gap-4"
        variants={container}
        initial="hidden"
        animate="show"
      >
        {TOOLS.map((tool) => (
          <motion.button
            key={tool.renderer}
            variants={item}
            type="button"
            onClick={() => handleClick(tool)}
            whileHover={{ y: -5, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="relative flex flex-col gap-3 rounded-2xl p-5 text-left cursor-pointer overflow-hidden min-h-[160px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            style={{
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.12)",
              backdropFilter: "blur(8px)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.boxShadow = `0 12px 40px ${tool.glow}`;
              (e.currentTarget as HTMLElement).style.border = `1px solid rgba(255,255,255,0.25)`;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.boxShadow = "";
              (e.currentTarget as HTMLElement).style.border = `1px solid rgba(255,255,255,0.12)`;
            }}
          >
            {/* Gradient background swatch */}
            <div
              className={`absolute top-0 right-0 w-28 h-28 rounded-bl-[60px] bg-gradient-to-br ${tool.gradient} opacity-25`}
            />

            <span className="text-5xl leading-none relative z-10">{tool.icon}</span>
            <span
              className={`text-base font-black leading-snug relative z-10 bg-gradient-to-r ${tool.gradient} bg-clip-text text-transparent`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              {tool.label}
            </span>
            <span className="text-xs text-white/60 font-medium leading-snug flex-1 relative z-10">
              {tool.desc}
            </span>
            {tool.external && (
              <span className="text-xs font-black text-white/40 relative z-10">Opens separately ↗</span>
            )}
          </motion.button>
        ))}
      </motion.div>
    </div>
  );
}
