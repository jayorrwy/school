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
    key: "maths",
    title: "Mental Maths",
    emoji: "🧠",
    description: "Skip counting, fractions, time, word problems. 5-day teaching mode.",
    gradient: "from-[#059669] to-[#10B981]",
    shadow: "shadow-[0_8px_40px_rgba(5,150,105,0.4)]",
    path: "/mental-maths",
  },
  {
    key: "grammar",
    title: "Grammar Toolkit",
    emoji: "📝",
    description: "18 Write On Track lessons — LI, I Do, We Do, You Do. Capitals to Paragraphing.",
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
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07 }
  }
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 26 } }
};

export default function Index() {
  const [, setLocation] = useLocation();

  return (
    <main className="h-screen w-screen relative overflow-hidden flex flex-col bg-background">
      <BackgroundBlobs />

      {/* Hero Header — tighter at py-6 to leave room for 2 rows of cards */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#1E1B4B] to-[#3730A3] py-6 px-6 shadow-2xl shrink-0">
        <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl animate-pulse" />
        <div className="absolute -bottom-8 right-[10%] w-32 h-32 rounded-full bg-yellow-400/10 blur-2xl animate-pulse" style={{ animationDelay: "2s" }} />
        <div className="relative z-10 max-w-6xl mx-auto text-center">
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-4xl md:text-5xl text-white drop-shadow-lg mb-2"
          >
            🎓 P4 Teaching Hub
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="font-body text-lg md:text-xl text-blue-100 font-semibold"
          >
            Ashpark Primary School · Interactive Whiteboard Tools
          </motion.p>
        </div>
      </header>

      {/* App Cards — 2 cols on small, 4 on md, 7 on xl (whiteboard) */}
      <div className="flex-1 max-w-[1600px] mx-auto w-full px-5 py-4 flex flex-col justify-center overflow-hidden">
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4"
        >
          {apps.map((app) => (
            <motion.div key={app.key} variants={item} className="h-full">
              <button
                onClick={() => setLocation(app.path)}
                className={`group relative h-full w-full rounded-[2rem] bg-gradient-to-br ${app.gradient} ${app.shadow} p-5 text-left transition-all duration-300 hover:scale-[1.05] hover:shadow-2xl overflow-hidden border border-white/10`}
              >
                <div className="absolute -top-4 -right-4 w-18 h-18 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />
                <div className="absolute -bottom-3 -left-3 w-12 h-12 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />
                <div className="relative z-10 flex flex-col h-full">
                  <div className="text-5xl mb-4 group-hover:scale-110 transition-transform duration-300">
                    {app.emoji}
                  </div>
                  <h2 className="font-display text-xl text-white mb-2 drop-shadow-sm leading-tight">{app.title}</h2>
                  <p className="font-body text-xs text-white/80 font-semibold leading-relaxed mb-4 flex-1">
                    {app.description}
                  </p>
                  <div className="mt-auto inline-flex items-center gap-2 bg-white/15 rounded-full px-4 py-2 font-display text-xs text-white group-hover:bg-white/25 transition-colors w-fit">
                    Open →
                  </div>
                </div>
              </button>
            </motion.div>
          ))}
        </motion.div>

        {/* Quick info bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-5 flex flex-wrap justify-center gap-4"
        >
          {[
            { emoji: "📅", label: new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) },
            { emoji: "🖥️", label: "Whiteboard Optimised" },
            { emoji: "👆", label: "Touch Friendly" },
          ].map((it) => (
            <span
              key={it.label}
              className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-md border border-white/50 rounded-full px-5 py-2 font-body text-base font-bold text-slate-700 shadow-sm"
            >
              <span className="text-lg">{it.emoji}</span> {it.label}
            </span>
          ))}
        </motion.div>
      </div>
    </main>
  );
}
