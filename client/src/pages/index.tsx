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
];

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export default function Index() {
  const [, setLocation] = useLocation();

  return (
    <main className="h-screen w-screen relative overflow-hidden flex flex-col bg-background">
      <BackgroundBlobs />
      
      {/* Hero Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#1E1B4B] to-[#3730A3] py-10 px-6 shadow-2xl shrink-0">
        {/* Decorative blobs */}
        <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-3xl animate-pulse" />
        <div className="absolute -bottom-8 right-[10%] w-32 h-32 rounded-full bg-yellow-400/10 blur-2xl animate-pulse" style={{ animationDelay: "2s" }} />

        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-5xl md:text-6xl text-white drop-shadow-lg mb-3"
          >
            🎓 P4 Teaching Hub
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="font-body text-xl md:text-2xl text-blue-100 font-semibold"
          >
            Ashpark Primary School · Interactive Whiteboard Tools
          </motion.p>
        </div>
      </header>

      {/* App Cards */}
      <div className="flex-1 max-w-[1400px] mx-auto w-full px-8 py-6 flex flex-col justify-center">
        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
        >
          {apps.map((app, i) => (
            <motion.div key={app.key} variants={item} className="h-full">
              <button 
                onClick={() => setLocation(app.path)}
                className={`group relative h-full w-full rounded-[2.5rem] bg-gradient-to-br ${app.gradient} ${app.shadow} p-8 text-left transition-all duration-300 hover:scale-[1.05] hover:shadow-2xl animate-fade-in overflow-hidden border border-white/10`}
              >
                {/* Glow circles */}
                <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />
                <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />

                <div className="relative z-10 flex flex-col h-full">
                  <div className="text-6xl mb-6 group-hover:scale-110 transition-transform duration-300">
                    {app.emoji}
                  </div>
                  <h2 className="font-display text-3xl text-white mb-3 drop-shadow-sm">{app.title}</h2>
                  <p className="font-body text-base text-white/80 font-semibold leading-relaxed mb-8 flex-1">
                    {app.description}
                  </p>

                  <div className="mt-auto inline-flex items-center gap-2 bg-white/15 rounded-full px-6 py-3 font-display text-sm text-white group-hover:bg-white/25 transition-colors w-fit">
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
          className="mt-12 flex flex-wrap justify-center gap-6"
        >
          {[
            { emoji: "📅", label: new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) },
            { emoji: "🖥️", label: "Whiteboard Optimised" },
            { emoji: "👆", label: "Touch Friendly" },
          ].map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-3 bg-white/80 backdrop-blur-md border border-white/50 rounded-full px-6 py-3 font-body text-lg font-bold text-slate-700 shadow-sm"
            >
              <span className="text-xl">{item.emoji}</span> {item.label}
            </span>
          ))}
        </motion.div>
      </div>
    </main>
  );
}
