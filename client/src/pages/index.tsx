import { useLocation } from "wouter";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";
import { motion } from "framer-motion";

const apps = [
  {
    key: "writing",
    title: "Writing Whiteboard",
    emoji: "✏️",
    description: "Have-a-Go prompts, Report & Explanation writing, Sentence Builder, Word Banks",
    gradient: "from-[#1E1B4B] to-[#3730A3]",
    shadow: "shadow-[0_8px_40px_rgba(30,27,75,0.4)]",
    path: "/writing",
  },
  {
    key: "flash",
    title: "Flash & Recall",
    emoji: "⭐",
    description: "Timed flashcards for P3 & P4 common words with sentences and scoring",
    gradient: "from-[#667eea] to-[#764ba2]",
    shadow: "shadow-[0_8px_40px_rgba(118,75,162,0.4)]",
    path: "/flash-recall",
  },
  {
    key: "spelling",
    title: "Spelling Wall",
    emoji: "📚",
    description: "Look & Learn, Dictation, Test, Build the Word, Spot the Mistake and more",
    gradient: "from-[#7C3AED] to-[#0F0A2E]",
    shadow: "shadow-[0_8px_40px_rgba(124,58,237,0.4)]",
    path: "/spelling-wall",
  },
  {
    key: "grammar",
    title: "Write on Track",
    emoji: "✍️",
    description: "18 interactive WoT lessons — tap to fix errors in I Do, We Do, You Do.",
    gradient: "from-[#78350F] to-[#D97706]",
    shadow: "shadow-[0_8px_40px_rgba(217,119,6,0.4)]",
    path: "/grammar",
  },
  {
    key: "games",
    title: "P4 Games",
    emoji: "🎮",
    description: "Wordle, Country Guesser, Sentence Fix, Factor Hunter, Inverse It and more.",
    gradient: "from-[#0d1b2a] to-[#1b3a6b]",
    shadow: "shadow-[0_8px_40px_rgba(13,27,42,0.5)]",
    path: "/games",
  },
  {
    key: "numeracy",
    title: "Numeracy Toolkit",
    emoji: "🔢",
    description: "Daily Starter, Arrays, Fractions Lab, Colour-coded Clock, Calendar & Quick Checks.",
    gradient: "from-[#0f4c2a] to-[#16a34a]",
    shadow: "shadow-[0_8px_40px_rgba(22,163,74,0.4)]",
    path: "/numeracy",
  },
  {
    key: "oracy",
    title: "Speaking & Listening",
    emoji: "🗣",
    description: "Listening Ladder, Paraphrase Pass, Question Boss, Barrier Talk & Clarity Challenge.",
    gradient: "from-[#1a0533] to-[#7c3aed]",
    shadow: "shadow-[0_8px_40px_rgba(124,58,237,0.4)]",
    path: "/oracy",
  },
  {
    key: "reading",
    title: "Comprehension Depth",
    emoji: "📖",
    description: "Fact/Inference/Opinion Sort, Evidence Hunt, Sequence Surgery, Word Choice Zoom & more.",
    gradient: "from-[#0c2a2a] to-[#0d9488]",
    shadow: "shadow-[0_8px_40px_rgba(13,148,136,0.4)]",
    path: "/reading",
  },
  {
    key: "classjobs",
    title: "Class Jobs",
    emoji: "📋",
    description: "Smart weekly job rotation — fair assignment, attendance, drag & drop, history & wall-print.",
    gradient: "from-[#431407] to-[#c2410c]",
    shadow: "shadow-[0_8px_40px_rgba(194,65,12,0.4)]",
    path: "/class-jobs",
  },
];

const featuredApp = {
  key: "handwriting",
  title: "Handwriting Toolkit",
  emoji: "🖊️",
  description: "Nelson Pre-Lessons (Book 3) with PDF viewer & interactive overlay · Type Your Own cursive preview · Printable A4 pupil sheets",
  gradient: "from-[#0f172a] via-[#1e3a5f] to-[#0c4a6e]",
  shadow: "shadow-[0_8px_40px_rgba(15,23,42,0.6)]",
  path: "/handwriting",
  badge: "NEW",
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.055 }
  }
};

const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 26 } }
};

export default function Index() {
  const [, setLocation] = useLocation();

  return (
    <main className="h-screen w-screen relative overflow-hidden flex flex-col bg-background">
      <BackgroundBlobs />

      <header className="relative overflow-hidden bg-gradient-to-br from-[#1E1B4B] to-[#3730A3] py-3 px-6 shadow-2xl shrink-0">
        <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl animate-pulse" />
        <div className="absolute -bottom-8 right-[10%] w-32 h-32 rounded-full bg-yellow-400/10 blur-2xl animate-pulse" style={{ animationDelay: "2s" }} />
        <div className="relative z-10 max-w-6xl mx-auto text-center">
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-3xl md:text-4xl text-white drop-shadow-lg mb-0.5"
          >
            🎓 P4 Teaching Hub
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="font-body text-base md:text-lg text-blue-100 font-semibold"
          >
            Ashpark Primary School · Interactive Whiteboard Tools
          </motion.p>
        </div>
      </header>

      <div className="flex-1 max-w-[1600px] mx-auto w-full px-4 py-2 flex flex-col justify-center overflow-hidden gap-2.5">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-3 md:grid-cols-3 xl:grid-cols-3 gap-3"
        >
          {apps.map((app) => (
            <motion.div key={app.key} variants={item} className="h-full">
              <button
                onClick={() => setLocation(app.path)}
                data-testid={`card-${app.key}`}
                className={`group relative h-full w-full rounded-[1.25rem] bg-gradient-to-br ${app.gradient} ${app.shadow} p-3.5 text-left transition-all duration-300 hover:scale-[1.04] hover:shadow-2xl overflow-hidden border border-white/10`}
              >
                <div className="absolute -top-4 -right-4 w-18 h-18 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />
                <div className="absolute -bottom-3 -left-3 w-12 h-12 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />
                <div className="relative z-10 flex flex-col h-full">
                  <div className="text-4xl mb-2 group-hover:scale-110 transition-transform duration-300">
                    {app.emoji}
                  </div>
                  <h2 className="font-display text-lg text-white mb-0.5 drop-shadow-sm leading-tight">{app.title}</h2>
                  <p className="font-body text-[11px] text-white/80 font-semibold leading-relaxed mb-2 flex-1">
                    {app.description}
                  </p>
                  <div className="mt-auto inline-flex items-center gap-2 bg-white/15 rounded-full px-3 py-1 font-display text-xs text-white group-hover:bg-white/25 transition-colors w-fit">
                    Open →
                  </div>
                </div>
              </button>
            </motion.div>
          ))}
        </motion.div>

        {/* Featured card — Handwriting Toolkit */}
        <motion.div variants={item} initial="hidden" animate="show" transition={{ delay: 0.5 }}>
          <button
            onClick={() => setLocation(featuredApp.path)}
            data-testid={`card-${featuredApp.key}`}
            className={`group relative w-full rounded-[1.25rem] bg-gradient-to-br ${featuredApp.gradient} ${featuredApp.shadow} px-5 py-3 text-left transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl overflow-hidden border border-sky-400/20`}
          >
            <div className="absolute -top-6 right-[10%] w-32 h-32 rounded-full bg-sky-400/10 group-hover:bg-sky-400/20 blur-xl transition-colors" />
            <div className="absolute -bottom-4 left-[5%] w-20 h-20 rounded-full bg-blue-400/10 group-hover:bg-blue-400/15 blur-lg transition-colors" />
            <div className="relative z-10 flex items-center gap-5">
              <div className="text-4xl group-hover:scale-110 transition-transform duration-300 shrink-0">{featuredApp.emoji}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h2 className="font-display text-xl text-white drop-shadow-sm leading-tight">{featuredApp.title}</h2>
                  <span className="bg-sky-400 text-black font-display text-[10px] px-2 py-0.5 rounded-full shrink-0">{featuredApp.badge}</span>
                </div>
                <p className="font-body text-[11px] text-white/75 font-semibold leading-relaxed">
                  {featuredApp.description}
                </p>
              </div>
              <div className="shrink-0 inline-flex items-center gap-2 bg-sky-400/20 group-hover:bg-sky-400/35 rounded-full px-4 py-1.5 font-display text-sm text-sky-200 transition-colors">
                Open →
              </div>
            </div>
          </button>
        </motion.div>

        {/* Featured card — Class Expectations */}
        <motion.div variants={item} initial="hidden" animate="show" transition={{ delay: 0.58 }}>
          <button
            onClick={() => setLocation("/expectations")}
            data-testid="card-expectations"
            className="group relative w-full rounded-[1.25rem] px-5 py-3 text-left transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl overflow-hidden border-2"
            style={{
              background: "linear-gradient(135deg, #fdf2f8 0%, #f5f3ff 60%, #ede9fe 100%)",
              borderColor: "#f9a8d4",
              boxShadow: "0 8px 40px rgba(236,72,153,0.18)",
            }}
          >
            <div className="absolute -top-6 right-[10%] w-32 h-32 rounded-full opacity-30 blur-xl transition-opacity group-hover:opacity-50" style={{ background: "#ec4899" }} />
            <div className="absolute -bottom-4 left-[5%] w-20 h-20 rounded-full opacity-20 blur-lg transition-opacity group-hover:opacity-40" style={{ background: "#a78bfa" }} />
            <div className="relative z-10 flex items-center gap-5">
              <div className="text-4xl group-hover:scale-110 transition-transform duration-300 shrink-0">🏷️</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <h2 className="font-display text-xl leading-tight" style={{ color: "#831843" }}>Class Expectations</h2>
                  <span className="font-display text-[10px] px-2 py-0.5 rounded-full shrink-0 text-white" style={{ background: "#ec4899" }}>NEW</span>
                </div>
                <p className="font-body text-[11px] font-semibold leading-relaxed" style={{ color: "#9d174d" }}>
                  Library of 20+ expectations · Spotlight Teach Mode · Scenario Spinner · Ready Meter · Beautiful A3 poster print
                </p>
              </div>
              <div className="shrink-0 inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-display text-sm transition-colors" style={{ background: "#fce7f3", color: "#be185d" }}>
                Open →
              </div>
            </div>
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-2 flex flex-wrap justify-center gap-2"
        >
          {[
            { emoji: "📅", label: new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) },
            { emoji: "🖥️", label: "Whiteboard Optimised" },
            { emoji: "👆", label: "Touch Friendly" },
          ].map((it) => (
            <span
              key={it.label}
              className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-md border border-white/50 rounded-full px-3 py-1 font-body text-xs font-bold text-slate-700 shadow-sm"
            >
              <span className="text-sm">{it.emoji}</span> {it.label}
            </span>
          ))}
        </motion.div>
      </div>
    </main>
  );
}
