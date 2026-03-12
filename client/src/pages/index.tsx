import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";

const cardVariant = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 340, damping: 28 } },
};

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.035 } },
};

interface AppCard {
  key: string;
  title: string;
  emoji: string;
  description: string;
  gradient: string;
  shadow: string;
  path: string;
  badge?: string;
}

const literacyApps: AppCard[] = [
  { key: "writing", title: "Writing Whiteboard", emoji: "✏️", description: "Have-a-Go prompts, Report & Explanation writing, Sentence Builder, Word Banks", gradient: "from-[#1E1B4B] to-[#3730A3]", shadow: "shadow-[0_4px_20px_rgba(30,27,75,0.4)]", path: "/writing" },
  { key: "flash", title: "Flash & Recall", emoji: "⭐", description: "Timed flashcards for P3 & P4 common words with sentences and scoring", gradient: "from-[#667eea] to-[#764ba2]", shadow: "shadow-[0_4px_20px_rgba(118,75,162,0.4)]", path: "/flash-recall" },
  { key: "spelling", title: "Spelling Wall", emoji: "📚", description: "Look & Learn, Dictation, Test, Build the Word, Spot the Mistake and more", gradient: "from-[#7C3AED] to-[#0F0A2E]", shadow: "shadow-[0_4px_20px_rgba(124,58,237,0.4)]", path: "/spelling-wall" },
  { key: "spelling-wheel", title: "Spelling Wheel", emoji: "🎡", description: "Wheel of Fortune · P4 word sets · Team mode · Clue ladder · BANKRUPT & FREE SPIN", gradient: "from-[#07001a] to-[#200048]", shadow: "shadow-[0_4px_20px_rgba(255,215,0,0.3)]", path: "/spelling-wheel", badge: "NEW" },
  { key: "grammar", title: "Write on Track", emoji: "✍️", description: "18 interactive WoT lessons — tap to fix errors in I Do, We Do, You Do", gradient: "from-[#78350F] to-[#D97706]", shadow: "shadow-[0_4px_20px_rgba(217,119,6,0.4)]", path: "/grammar" },
  { key: "reading", title: "Comprehension Depth", emoji: "📖", description: "Fact/Inference Sort, Evidence Hunt, Sequence Surgery, Word Choice Zoom & more", gradient: "from-[#0c2a2a] to-[#0d9488]", shadow: "shadow-[0_4px_20px_rgba(13,148,136,0.4)]", path: "/reading" },
];

const numeracyApps: AppCard[] = [
  { key: "numeracy", title: "Numeracy Toolkit", emoji: "🔢", description: "Daily Starter, Arrays, Fractions Lab, Colour-coded Clock, Calendar & Checks", gradient: "from-[#0f4c2a] to-[#16a34a]", shadow: "shadow-[0_4px_20px_rgba(22,163,74,0.4)]", path: "/numeracy" },
  { key: "games", title: "P4 Games Hub", emoji: "🎮", description: "Wordle, Country Guesser, Sentence Fix, Factor Hunter, Inverse It and more", gradient: "from-[#0d1b2a] to-[#1b3a6b]", shadow: "shadow-[0_4px_20px_rgba(13,27,42,0.5)]", path: "/games" },
  { key: "oracy", title: "Speaking & Listening", emoji: "🗣", description: "Listening Ladder, Paraphrase Pass, Question Boss, Barrier Talk & Clarity", gradient: "from-[#1a0533] to-[#7c3aed]", shadow: "shadow-[0_4px_20px_rgba(124,58,237,0.4)]", path: "/oracy" },
];

const classroomApps: AppCard[] = [
  { key: "classjobs", title: "Class Jobs", emoji: "📋", description: "Smart weekly job rotation — fair assignment, drag & drop, history & wall-print", gradient: "from-[#431407] to-[#c2410c]", shadow: "shadow-[0_4px_20px_rgba(194,65,12,0.4)]", path: "/class-jobs" },
  { key: "expectations", title: "Class Expectations", emoji: "🏷️", description: "Sticker library, Teach Mode spotlight, Scenario Spinner, A3 poster print", gradient: "from-[#4a044e] to-[#9f1239]", shadow: "shadow-[0_4px_20px_rgba(159,18,57,0.4)]", path: "/expectations", badge: "NEW" },
  { key: "lineup", title: "Line-Up Shuffle", emoji: "🎯", description: "Best-effort alternation, Reveal Next, absent toggle, A3 poster & print strips", gradient: "from-[#312e81] to-[#7c3aed]", shadow: "shadow-[0_4px_20px_rgba(109,40,217,0.45)]", path: "/lineup", badge: "NEW" },
  { key: "handwriting", title: "Handwriting Toolkit", emoji: "🖊️", description: "Nelson Pre-Lessons Book 3 with PDF viewer, overlay tools & cursive print", gradient: "from-[#0f172a] via-[#1e3a5f] to-[#0c4a6e]", shadow: "shadow-[0_4px_20px_rgba(15,23,42,0.5)]", path: "/handwriting", badge: "NEW" },
];

const dashboardApps: AppCard[] = [
  { key: "checkin-dash", title: "Check-In Dashboard", emoji: "💛", description: "Emotional check-in logs, period summaries, trends & CSV export", gradient: "from-[#431200] to-[#92400e]", shadow: "shadow-[0_4px_20px_rgba(249,115,22,0.3)]", path: "/checkin-dashboard" },
  { key: "literacy-dash", title: "Literacy Dashboard", emoji: "🔤", description: "Adaptive spelling & grammar benchmarks · Heatmap · Intervention planner", gradient: "from-[#064e3b] to-[#059669]", shadow: "shadow-[0_4px_20px_rgba(5,150,105,0.3)]", path: "/literacy-dashboard" },
  { key: "maths-dash", title: "Maths Millionaire", emoji: "⭐", description: "Times tables · Fractions · Calendar · Benchmark & intervention dashboard", gradient: "from-[#1a1000] to-[#4a2c00]", shadow: "shadow-[0_4px_20px_rgba(255,165,0,0.3)]", path: "/maths-millionaire", badge: "NEW" },
  { key: "subway-dash", title: "Subway Dashboard", emoji: "🚇", description: "Glasgow Subway Diorama · Lesson guide · Live pupil progress · CfE outcomes", gradient: "from-[#0a1020] to-[#1a2a4a]", shadow: "shadow-[0_4px_20px_rgba(244,121,32,0.35)]", path: "/subway-dashboard", badge: "NEW" },
];

function useUKTime() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const fmt = (opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", ...opts }).format(time);
  return {
    timeStr: fmt({ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
    dateStr: fmt({ weekday: "short", day: "numeric", month: "short" }),
    isoDate: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(time),
  };
}

function SectionHeader({ emoji, label }: { emoji: string; label: string }) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <div className="w-1 h-4 rounded-full bg-white/25 shrink-0" />
      <span className="text-base">{emoji}</span>
      <h3 className="font-display text-xs text-white/50 uppercase tracking-widest whitespace-nowrap">{label}</h3>
      <div className="flex-1 h-px bg-white/10" />
    </div>
  );
}

function ToolCard({ app, onClick }: { app: AppCard; onClick: () => void }) {
  return (
    <motion.div variants={cardVariant}>
      <button
        onClick={onClick}
        data-testid={`card-${app.key}`}
        className={`group relative w-full rounded-[20px] bg-gradient-to-br ${app.gradient} ${app.shadow} px-4 py-4 text-left transition-all duration-200 hover:scale-[1.03] hover:shadow-2xl overflow-hidden border border-white/10 flex items-start gap-3`}
      >
        <div className="absolute inset-0 bg-white/0 group-hover:bg-white/[0.04] transition-colors duration-200 rounded-[20px]" />
        <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />
        <div className="text-3xl shrink-0 group-hover:scale-110 transition-transform duration-200 mt-0.5">{app.emoji}</div>
        <div className="flex-1 min-w-0 relative z-10">
          <div className="flex items-center gap-1.5 mb-1">
            <h2 className="font-display text-[14px] text-white leading-tight drop-shadow-sm">{app.title}</h2>
            {app.badge && (
              <span className="text-[7px] font-display px-1.5 py-0.5 rounded-full bg-white/25 text-white shrink-0 leading-none">{app.badge}</span>
            )}
          </div>
          <p className="font-body text-[11px] text-white/70 font-semibold leading-snug line-clamp-2">{app.description}</p>
        </div>
        <ChevronRight size={13} className="shrink-0 text-white/35 group-hover:text-white/70 transition-colors mt-1" />
      </button>
    </motion.div>
  );
}

export default function Index() {
  const [, setLocation] = useLocation();
  const { timeStr, dateStr, isoDate } = useUKTime();
  const [gccEvent, setGccEvent] = useState<{ label: string; badge: string; type: string } | null>(null);

  useEffect(() => {
    fetch("/data/glasgowSchoolHolidays.json")
      .then(r => r.json())
      .then(d => {
        const today = isoDate;
        const ev = (d.events || []).find((e: any) => today >= e.dateStart && today <= e.dateEnd);
        if (ev) setGccEvent(ev);
      })
      .catch(() => {});
  }, [isoDate]);

  return (
    <main className="h-screen w-screen relative flex flex-col bg-background overflow-hidden">
      <BackgroundBlobs />

      {/* ── HEADER ──────────────────────────────────────────────── */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#1E1B4B] to-[#3730A3] py-2.5 px-5 shadow-2xl shrink-0">
        <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl animate-pulse" />
        <div className="absolute -bottom-8 right-[10%] w-32 h-32 rounded-full bg-yellow-400/10 blur-2xl animate-pulse" style={{ animationDelay: "2s" }} />
        <div className="absolute top-0 right-0 w-48 h-full bg-gradient-to-l from-indigo-900/30 to-transparent" />

        <div className="relative z-10 max-w-6xl mx-auto flex items-center gap-4">
          <div className="flex-1 text-center">
            <motion.h1 initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} className="font-display text-2xl md:text-3xl text-white drop-shadow-lg mb-0">
              🎓 P4 Teaching Hub
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="font-body text-sm text-blue-100 font-semibold">
              Ashpark Primary School · Interactive Whiteboard Tools
            </motion.p>
          </div>

          {/* Live clock + Morning Meeting button */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="shrink-0 flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-2">
              <div className="text-right">
                <div className="font-display text-xl text-white tabular-nums leading-none">{timeStr}</div>
                <div className="font-body text-[11px] text-blue-200 font-semibold">{dateStr}</div>
              </div>
              <button
                data-testid="btn-morning-meeting-hero"
                onClick={() => setLocation("/morning-meeting")}
                className="group flex items-center gap-2 px-3 py-2 rounded-xl bg-sky-500/25 border border-sky-400/40 hover:bg-sky-500/40 hover:scale-[1.04] transition-all duration-200 shadow-[0_0_16px_rgba(56,189,248,0.3)]"
                style={{ animation: "mmHeroGlow 3s ease-in-out infinite" }}
              >
                <span className="text-2xl group-hover:scale-110 transition-transform duration-200">🌅</span>
                <div className="text-left">
                  <div className="font-display text-[13px] text-white leading-tight">Morning Meeting</div>
                  <div className="font-body text-[9px] text-sky-200 font-semibold">Walk-in · Class board</div>
                </div>
              </button>
            </div>
            {gccEvent && (
              <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-display ${gccEvent.type === "holiday" ? "bg-red-500/20 border-red-400/40 text-red-200" : gccEvent.type === "inservice" ? "bg-blue-500/20 border-blue-400/40 text-blue-200" : "bg-amber-500/20 border-amber-400/40 text-amber-200"}`}>
                <span>{gccEvent.badge}</span>
                <span>{gccEvent.label}</span>
              </div>
            )}
          </motion.div>
        </div>
        <style>{`@keyframes mmHeroGlow { 0%,100%{ box-shadow:0 0 16px rgba(56,189,248,0.3); } 50%{ box-shadow:0 0 28px rgba(56,189,248,0.6); } }`}</style>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-5 py-5 space-y-6">

          {/* ── PUPIL KIOSK (now 4 cards, 2×2) ─────────────────── */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <div className="text-[9px] font-black text-white/35 uppercase tracking-widest mb-2 pl-0.5">📱 Pupil Kiosk</div>
            <div className="grid grid-cols-6 gap-2">{/* 6 kiosk cards */}

              {/* Morning Meeting */}
              <button
                data-testid="card-morning-meeting"
                onClick={() => setLocation("/morning-meeting")}
                className="group rounded-[20px] bg-gradient-to-br from-[#0c4a6e] to-[#0ea5e9] shadow-[0_6px_28px_rgba(14,165,233,0.4)] px-4 py-5 text-left border border-white/15 flex flex-col items-center gap-2 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl overflow-hidden relative"
              >
                <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-white/10 group-hover:bg-white/15 transition-colors" />
                <div className="text-4xl group-hover:scale-110 transition-transform duration-200">🌅</div>
                <div className="text-center relative z-10">
                  <div className="font-display text-[15px] text-white drop-shadow-sm leading-tight">Morning Meeting</div>
                  <div className="font-body text-[10px] text-white/65 font-semibold mt-0.5">Walk-in · Class board</div>
                </div>
                <span className="text-[8px] font-display px-1.5 py-0.5 rounded-full bg-sky-400/25 text-sky-200 leading-none">NEW</span>
              </button>

              {/* Check-In */}
              <button
                data-testid="card-checkin"
                onClick={() => setLocation("/checkin")}
                className="group rounded-[20px] bg-gradient-to-br from-[#f97316] via-[#e879f9] to-[#ec4899] shadow-[0_6px_28px_rgba(249,115,22,0.4)] px-4 py-5 text-left border border-white/15 flex flex-col items-center gap-2 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl overflow-hidden relative"
              >
                <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-white/10 group-hover:bg-white/15 transition-colors" />
                <div className="text-4xl group-hover:scale-110 transition-transform duration-200">💛</div>
                <div className="text-center relative z-10">
                  <div className="font-display text-[15px] text-white drop-shadow-sm leading-tight">Emotional Check-In</div>
                  <div className="font-body text-[10px] text-white/65 font-semibold mt-0.5">Inside Out · Pupil kiosk</div>
                </div>
              </button>

              {/* Literacy Check-In */}
              <button
                data-testid="card-literacy-kiosk"
                onClick={() => setLocation("/literacy")}
                className="group rounded-[20px] bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#059669] shadow-[0_6px_28px_rgba(5,150,105,0.4)] px-4 py-5 text-left border border-white/15 flex flex-col items-center gap-2 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl overflow-hidden relative"
              >
                <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-white/10 group-hover:bg-white/15 transition-colors" />
                <div className="text-4xl group-hover:scale-110 transition-transform duration-200">🔤</div>
                <div className="text-center relative z-10">
                  <div className="font-display text-[15px] text-white drop-shadow-sm leading-tight">Literacy Check-In</div>
                  <div className="font-body text-[10px] text-white/65 font-semibold mt-0.5">Spelling & Grammar · Pupil kiosk</div>
                </div>
              </button>

              {/* Maths Millionaire */}
              <button
                data-testid="card-maths-kiosk"
                onClick={() => setLocation("/maths-millionaire")}
                className="group rounded-[20px] bg-gradient-to-br from-[#1a0e00] via-[#3d2200] to-[#1a0e00] shadow-[0_6px_28px_rgba(255,165,0,0.3)] px-4 py-5 text-left border border-[rgba(255,215,0,0.3)] flex flex-col items-center gap-2 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl overflow-hidden relative"
              >
                <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-yellow-400/5 group-hover:bg-yellow-400/10 transition-colors" />
                <div className="text-4xl group-hover:scale-110 transition-transform duration-200">⭐</div>
                <div className="text-center relative z-10">
                  <div className="font-display text-[15px] text-white drop-shadow-sm leading-tight">Maths Millionaire</div>
                  <div className="font-body text-[10px] text-white/65 font-semibold mt-0.5">Times tables · Fractions · Pupil kiosk</div>
                </div>
                <span className="text-[8px] font-display px-1.5 py-0.5 rounded-full bg-yellow-400/20 text-yellow-300 leading-none">NEW</span>
              </button>

              {/* Spelling Wheel */}
              <button
                data-testid="card-spelling-wheel"
                onClick={() => setLocation("/spelling-wheel")}
                className="group rounded-[20px] px-4 py-5 text-left flex flex-col items-center gap-2 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl overflow-hidden relative"
                style={{ background:"linear-gradient(135deg,#07001a 0%,#1a003a 50%,#07001a 100%)", border:"2px solid rgba(255,215,0,0.4)", boxShadow:"0 6px 28px rgba(255,215,0,0.22)" }}
              >
                <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full" style={{ background:"rgba(255,215,0,0.06)" }} />
                <div className="text-4xl group-hover:scale-110 transition-transform duration-200" style={{ filter:"drop-shadow(0 0 8px rgba(255,215,0,0.6))" }}>🎡</div>
                <div className="text-center relative z-10">
                  <div className="font-display text-[15px] text-white drop-shadow-sm leading-tight">Spelling Wheel</div>
                  <div className="font-body text-[10px] font-semibold mt-0.5" style={{ color:"rgba(255,215,0,0.7)" }}>Wheel of Fortune · P4</div>
                </div>
                <span className="text-[8px] font-display px-1.5 py-0.5 rounded-full leading-none" style={{ background:"rgba(255,215,0,0.18)", color:"#FFD700" }}>NEW</span>
              </button>

              {/* Glasgow Subway */}
              <button
                data-testid="card-subway"
                onClick={() => setLocation("/subway")}
                className="group rounded-[20px] px-4 py-5 text-left flex flex-col items-center gap-2 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl overflow-hidden relative"
                style={{ background:"linear-gradient(135deg,#0a0e1a 0%,#1a2a4a 50%,#0f1828 100%)", border:"2px solid rgba(244,121,32,0.45)", boxShadow:"0 6px 28px rgba(244,121,32,0.28)" }}
              >
                <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full" style={{ background:"rgba(244,121,32,0.08)" }} />
                <div className="text-4xl group-hover:scale-110 transition-transform duration-200" style={{ filter:"drop-shadow(0 0 8px rgba(244,121,32,0.55))" }}>🚇</div>
                <div className="text-center relative z-10">
                  <div className="font-display text-[15px] text-white drop-shadow-sm leading-tight">Glasgow Subway</div>
                  <div className="font-body text-[10px] font-semibold mt-0.5" style={{ color:"rgba(244,121,32,0.75)" }}>Diorama project · P4</div>
                </div>
                <span className="text-[8px] font-display px-1.5 py-0.5 rounded-full leading-none" style={{ background:"rgba(244,121,32,0.18)", color:"#F47920" }}>NEW</span>
              </button>
            </div>
          </motion.div>

          {/* ── LITERACY ──────────────────────────────────────── */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <SectionHeader emoji="📝" label="Literacy & Language" />
            <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-4 gap-2.5">
              {literacyApps.map((app) => <ToolCard key={app.key} app={app} onClick={() => setLocation(app.path)} />)}
            </motion.div>
          </motion.div>

          {/* ── NUMERACY ──────────────────────────────────────── */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <SectionHeader emoji="🔢" label="Numeracy & Games" />
            <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-4 gap-2.5">
              {numeracyApps.map((app) => <ToolCard key={app.key} app={app} onClick={() => setLocation(app.path)} />)}
            </motion.div>
          </motion.div>

          {/* ── CLASSROOM ─────────────────────────────────────── */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <SectionHeader emoji="🏫" label="Classroom" />
            <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-4 gap-2.5">
              {classroomApps.map((app) => <ToolCard key={app.key} app={app} onClick={() => setLocation(app.path)} />)}
            </motion.div>
          </motion.div>

          {/* ── DASHBOARDS ────────────────────────────────────── */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <SectionHeader emoji="📊" label="Dashboards" />
            <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-4 gap-2.5">
              {dashboardApps.map((app) => <ToolCard key={app.key} app={app} onClick={() => setLocation(app.path)} />)}
            </motion.div>
          </motion.div>

        </div>
      </div>
    </main>
  );
}
