import { Link, useLocation } from "wouter";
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
    description: "Skip counting, fractions, time, word problems",
    emoji: "🧠",
    gradient: "from-[#059669] to-[#10B981]",
    shadow: "shadow-[0_8px_40px_rgba(5,150,105,0.4)]",
    path: "/mental-maths",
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
    <main className="h-screen w-screen relative overflow-hidden flex flex-col">
      <BackgroundBlobs />
      
      {/* Hero Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#1E1B4B] to-[#3730A3] py-8 px-6 shadow-lg">
        <div className="relative z-10 max-w-5xl mx-auto text-center">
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

      {/* App Cards */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-6 py-4 flex flex-col justify-center">
        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {apps.map((app, index) => (
            <motion.div key={index} variants={item} className="h-full">
              <button 
                onClick={() => setLocation(app.path)}
                className={`h-full w-full text-left p-6 rounded-[2rem] bg-gradient-to-br ${app.gradient} ${app.shadow} transform transition-all duration-300 hover:scale-[1.03] hover:shadow-2xl group relative overflow-hidden`}
              >
                {/* Glow circles */}
                <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />
                <div className="absolute -bottom-4 -left-4 w-12 h-12 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors" />

                <div className="relative z-10">
                  <div className="text-5xl mb-4 group-hover:scale-110 transition-transform duration-300">
                    {app.emoji}
                  </div>
                  <h2 className="text-xl font-bold text-white mb-2 font-display drop-shadow-sm">{app.title}</h2>
                  <p className="text-white/80 text-sm font-medium leading-relaxed mb-4">{app.description}</p>
                  <div className="inline-flex items-center gap-2 bg-white/15 rounded-full px-4 py-2 font-display text-xs text-white group-hover:bg-white/25 transition-colors">
                    {app.path === "/mental-maths" ? "Open →" : "Coming Soon"}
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
          className="mt-12 flex flex-wrap justify-center gap-4"
        >
          {[
            { emoji: "📅", label: new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) },
            { emoji: "🖥️", label: "Whiteboard Optimised" },
            { emoji: "👆", label: "Touch Friendly" },
          ].map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-2 bg-white/50 backdrop-blur-sm border border-white/50 rounded-full px-5 py-2.5 font-body text-sm font-bold text-slate-700 shadow-sm"
            >
              <span>{item.emoji}</span> {item.label}
            </span>
          ))}
        </motion.div>
      </div>
    </main>
  );
}
