import { useLocation } from "wouter";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";

const apps = [
  {
    key: "writing",
    title: "Writing Whiteboard",
    emoji: "✏️",
    description: "Have-a-Go prompts, Report & Explanation writing, Sentence Builder, Word Banks",
    gradient: "from-[#1E1B4B] to-[#3730A3]",
    shadow: "shadow-[0_6px_28px_rgba(30,27,75,0.4)]",
    path: "/writing",
  },
  {
    key: "flash",
    title: "Flash & Recall",
    emoji: "⭐",
    description: "Timed flashcards for P3 & P4 common words with sentences and scoring",
    gradient: "from-[#667eea] to-[#764ba2]",
    shadow: "shadow-[0_6px_28px_rgba(118,75,162,0.4)]",
    path: "/flash-recall",
  },
  {
    key: "spelling",
    title: "Spelling Wall",
    emoji: "📚",
    description: "Look & Learn, Dictation, Test, Build the Word, Spot the Mistake and more",
    gradient: "from-[#7C3AED] to-[#0F0A2E]",
    shadow: "shadow-[0_6px_28px_rgba(124,58,237,0.4)]",
    path: "/spelling-wall",
  },
  {
    key: "grammar",
    title: "Write on Track",
    emoji: "✍️",
    description: "18 interactive WoT lessons — tap to fix errors in I Do, We Do, You Do",
    gradient: "from-[#78350F] to-[#D97706]",
    shadow: "shadow-[0_6px_28px_rgba(217,119,6,0.4)]",
    path: "/grammar",
  },
  {
    key: "games",
    title: "P4 Games Hub",
    emoji: "🎮",
    description: "Wordle, Country Guesser, Sentence Fix, Factor Hunter, Inverse It and more",
    gradient: "from-[#0d1b2a] to-[#1b3a6b]",
    shadow: "shadow-[0_6px_28px_rgba(13,27,42,0.5)]",
    path: "/games",
  },
  {
    key: "numeracy",
    title: "Numeracy Toolkit",
    emoji: "🔢",
    description: "Daily Starter, Arrays, Fractions Lab, Colour-coded Clock, Calendar & Checks",
    gradient: "from-[#0f4c2a] to-[#16a34a]",
    shadow: "shadow-[0_6px_28px_rgba(22,163,74,0.4)]",
    path: "/numeracy",
  },
  {
    key: "oracy",
    title: "Speaking & Listening",
    emoji: "🗣",
    description: "Listening Ladder, Paraphrase Pass, Question Boss, Barrier Talk & Clarity",
    gradient: "from-[#1a0533] to-[#7c3aed]",
    shadow: "shadow-[0_6px_28px_rgba(124,58,237,0.4)]",
    path: "/oracy",
  },
  {
    key: "reading",
    title: "Comprehension Depth",
    emoji: "📖",
    description: "Fact/Inference Sort, Evidence Hunt, Sequence Surgery, Word Choice Zoom & more",
    gradient: "from-[#0c2a2a] to-[#0d9488]",
    shadow: "shadow-[0_6px_28px_rgba(13,148,136,0.4)]",
    path: "/reading",
  },
  {
    key: "classjobs",
    title: "Class Jobs",
    emoji: "📋",
    description: "Smart weekly job rotation — fair assignment, drag & drop, history & wall-print",
    gradient: "from-[#431407] to-[#c2410c]",
    shadow: "shadow-[0_6px_28px_rgba(194,65,12,0.4)]",
    path: "/class-jobs",
  },
  {
    key: "handwriting",
    title: "Handwriting Toolkit",
    emoji: "🖊️",
    description: "Nelson Pre-Lessons Book 3 with PDF viewer, overlay tools & cursive print",
    gradient: "from-[#0f172a] via-[#1e3a5f] to-[#0c4a6e]",
    shadow: "shadow-[0_6px_28px_rgba(15,23,42,0.5)]",
    path: "/handwriting",
    badge: "NEW",
  },
  {
    key: "expectations",
    title: "Class Expectations",
    emoji: "🏷️",
    description: "Sticker library, Teach Mode spotlight, Scenario Spinner, A3 poster print",
    gradient: "from-[#4a044e] to-[#9f1239]",
    shadow: "shadow-[0_6px_28px_rgba(159,18,57,0.4)]",
    path: "/expectations",
    badge: "NEW",
  },
  {
    key: "lineup",
    title: "Line-Up Shuffle",
    emoji: "🎯",
    description: "Best-effort alternation, Reveal Next, absent toggle, A3 poster & print strips",
    gradient: "from-[#312e81] to-[#7c3aed]",
    shadow: "shadow-[0_6px_28px_rgba(109,40,217,0.45)]",
    path: "/lineup",
    badge: "NEW",
  },
  {
    key: "literacy",
    title: "Literacy Check-In",
    emoji: "🔤",
    description: "Adaptive spelling & grammar · Scottish benchmarks · Intervention dashboard",
    gradient: "from-[#064e3b] to-[#059669]",
    shadow: "shadow-[0_6px_28px_rgba(5,150,105,0.4)]",
    path: "/literacy-dashboard",
    badge: "NEW",
  },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const cardVariant = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 340, damping: 28 } },
};

export default function Index() {
  const [, setLocation] = useLocation();

  return (
    <main className="h-screen w-screen relative overflow-hidden flex flex-col bg-background">
      <BackgroundBlobs />

      <header className="relative overflow-hidden bg-gradient-to-br from-[#1E1B4B] to-[#3730A3] py-2.5 px-6 shadow-2xl shrink-0">
        <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl animate-pulse" />
        <div className="absolute -bottom-8 right-[10%] w-32 h-32 rounded-full bg-yellow-400/10 blur-2xl animate-pulse" style={{ animationDelay: "2s" }} />
        <div className="relative z-10 max-w-6xl mx-auto text-center">
          <motion.h1
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-2xl md:text-3xl text-white drop-shadow-lg mb-0"
          >
            🎓 P4 Teaching Hub
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className="font-body text-sm text-blue-100 font-semibold"
          >
            Ashpark Primary School · Interactive Whiteboard Tools
          </motion.p>
        </div>
      </header>

      <div className="flex-1 max-w-[1600px] mx-auto w-full px-3 py-2 flex flex-col justify-center overflow-hidden gap-2">

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="shrink-0"
        >
          <div className="text-[9px] font-black text-white/35 uppercase tracking-widest mb-1.5 pl-0.5">
            📱 Pupil Kiosk
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              data-testid="card-checkin"
              onClick={() => setLocation("/checkin")}
              className="group w-full rounded-2xl bg-gradient-to-r from-[#f97316] via-[#e879f9] to-[#ec4899] shadow-[0_6px_28px_rgba(249,115,22,0.4)] px-5 py-3 text-left border border-white/15 flex items-center gap-4 transition-all duration-200 hover:scale-[1.015] hover:shadow-xl overflow-hidden relative"
            >
              <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10 group-hover:bg-white/15 transition-colors" />
              <div className="text-4xl shrink-0 group-hover:scale-110 transition-transform duration-200">💛</div>
              <div className="flex-1 min-w-0 relative z-10">
                <div className="flex items-center gap-2 mb-0.5">
                  <h2 className="font-display text-base text-white drop-shadow-sm">Emotional Check-In (Inside Out)</h2>
                  <span className="text-[8px] font-display px-1.5 py-0.5 rounded-full bg-white/25 text-white shrink-0 leading-none">NEW</span>
                </div>
                <p className="font-body text-xs text-white/75 font-semibold">
                  Pupils tap their name → choose how they feel → optional help request · Teacher dashboard with period summaries, trends & CSV export
                </p>
              </div>
              <ChevronRight size={18} className="shrink-0 text-white/50 group-hover:text-white/90 transition-colors" />
            </button>

            <button
              data-testid="card-literacy-kiosk"
              onClick={() => setLocation("/literacy")}
              className="group w-full rounded-2xl bg-gradient-to-r from-[#064e3b] via-[#047857] to-[#059669] shadow-[0_6px_28px_rgba(5,150,105,0.4)] px-5 py-3 text-left border border-white/15 flex items-center gap-4 transition-all duration-200 hover:scale-[1.015] hover:shadow-xl overflow-hidden relative"
            >
              <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10 group-hover:bg-white/15 transition-colors" />
              <div className="text-4xl shrink-0 group-hover:scale-110 transition-transform duration-200">📚</div>
              <div className="flex-1 min-w-0 relative z-10">
                <div className="flex items-center gap-2 mb-0.5">
                  <h2 className="font-display text-base text-white drop-shadow-sm">Literacy Check-In</h2>
                  <span className="text-[8px] font-display px-1.5 py-0.5 rounded-full bg-white/25 text-white shrink-0 leading-none">NEW</span>
                </div>
                <p className="font-body text-xs text-white/75 font-semibold">
                  Pupils tap their name → adaptive spelling & grammar test → benchmarks tracked · Teacher intervention dashboard with heatmap & profiles
                </p>
              </div>
              <ChevronRight size={18} className="shrink-0 text-white/50 group-hover:text-white/90 transition-colors" />
            </button>
          </div>
        </motion.div>

        <div className="shrink-0">
          <div className="text-[9px] font-black text-white/35 uppercase tracking-widest mb-1.5 pl-0.5">
            🖥️ Teacher Whiteboard Tools
          </div>
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-4 gap-2"
          >
            {apps.map((app) => (
              <motion.div key={app.key} variants={cardVariant}>
                <button
                  onClick={() => setLocation(app.path)}
                  data-testid={`card-${app.key}`}
                  className={`group relative w-full rounded-2xl bg-gradient-to-br ${app.gradient} ${app.shadow} px-3 py-2.5 text-left transition-all duration-200 hover:scale-[1.035] hover:shadow-2xl overflow-hidden border border-white/10 flex items-center gap-2.5`}
                >
                  <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />
                  <div className="text-2xl shrink-0 group-hover:scale-110 transition-transform duration-200">
                    {app.emoji}
                  </div>
                  <div className="flex-1 min-w-0 relative z-10">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <h2 className="font-display text-[12px] text-white leading-tight drop-shadow-sm">{app.title}</h2>
                      {"badge" in app && app.badge && (
                        <span className="text-[7px] font-display px-1 py-0.5 rounded-full bg-white/25 text-white shrink-0 leading-none">
                          {app.badge}
                        </span>
                      )}
                    </div>
                    <p className="font-body text-[9px] text-white/70 font-semibold leading-snug line-clamp-2">
                      {app.description}
                    </p>
                  </div>
                  <ChevronRight size={12} className="shrink-0 text-white/40 group-hover:text-white/70 transition-colors" />
                </button>
              </motion.div>
            ))}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="flex flex-wrap justify-center gap-2 shrink-0"
        >
          {[
            { emoji: "📅", label: new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) },
            { emoji: "🖥️", label: "Whiteboard Optimised" },
            { emoji: "👆", label: "Touch Friendly" },
          ].map((it) => (
            <span
              key={it.label}
              className="inline-flex items-center gap-1.5 bg-white/80 backdrop-blur-md border border-white/50 rounded-full px-3 py-1 font-body text-xs font-bold text-slate-700 shadow-sm"
            >
              <span className="text-sm">{it.emoji}</span> {it.label}
            </span>
          ))}
        </motion.div>
      </div>
    </main>
  );
}
