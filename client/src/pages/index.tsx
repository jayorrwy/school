import { Link } from "wouter";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";
import { motion } from "framer-motion";

const apps = [
  {
    title: "Writing Whiteboard",
    description: "Have-a-Go prompts, Report & Explanation writing, Sentence Builder, Word Banks",
    emoji: "✏️",
    gradient: "from-[#1E1B4B] to-[#3730A3]",
    shadow: "shadow-[0_8px_40px_rgba(30,27,75,0.4)]",
    path: "/writing",
    disabled: true,
  },
  {
    title: "Flash & Recall",
    description: "Timed flashcards for P3 & P4 common words with sentences and scoring",
    emoji: "⭐",
    gradient: "from-[#667eea] to-[#764ba2]",
    shadow: "shadow-[0_8px_40px_rgba(118,75,162,0.4)]",
    path: "/flash-recall",
    disabled: true,
  },
  {
    title: "Spelling Wall",
    description: "Look & Learn, Dictation, Test, Build the Word, Spot the Mistake and more",
    emoji: "📚",
    gradient: "from-[#7C3AED] to-[#0F0A2E]",
    shadow: "shadow-[0_8px_40px_rgba(124,58,237,0.4)]",
    path: "/spelling-wall",
    disabled: true,
  },
  {
    title: "Mental Maths",
    description: "Skip counting, fractions, time, word problems",
    emoji: "🧠",
    gradient: "from-[#059669] to-[#10B981]",
    shadow: "shadow-[0_8px_40px_rgba(5,150,105,0.4)]",
    path: "/mental-maths",
    disabled: false,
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
  return (
    <main className="min-h-screen relative px-4 py-12 sm:px-6 lg:px-8">
      <BackgroundBlobs />
      
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16 pt-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", bounce: 0.5 }}
            className="inline-block mb-4 p-4 rounded-full bg-white shadow-xl shadow-primary/10"
          >
            <span className="text-5xl block">🏫</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-6xl font-bold text-slate-800 mb-6 font-display"
          >
            P4 Teaching Hub
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-slate-600 max-w-2xl mx-auto font-medium"
          >
            Select an activity below to start learning and playing!
          </motion.p>
        </div>

        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
        >
          {apps.map((app, index) => (
            <motion.div key={index} variants={item} className="h-full">
              {app.disabled ? (
                <div className="h-full block p-8 rounded-[2rem] bg-white/50 backdrop-blur-sm border-2 border-dashed border-slate-200 opacity-60 cursor-not-allowed">
                  <div className="flex items-start gap-6">
                    <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center text-4xl shrink-0 grayscale">
                      {app.emoji}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-700 mb-2 font-display">{app.title}</h2>
                      <p className="text-slate-500 font-medium">{app.description}</p>
                      <span className="inline-block mt-4 px-3 py-1 bg-slate-100 text-slate-500 text-sm font-bold rounded-full uppercase tracking-wider">
                        Coming Soon
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <Link 
                  href={app.path}
                  className={`h-full block p-8 rounded-[2rem] bg-gradient-to-br ${app.gradient} ${app.shadow} transform transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl group`}
                >
                  <div className="flex items-start gap-6">
                    <div className="w-20 h-20 rounded-2xl bg-white/20 flex items-center justify-center text-4xl shrink-0 group-hover:scale-110 transition-transform duration-300 backdrop-blur-md border border-white/20 shadow-inner">
                      {app.emoji}
                    </div>
                    <div className="text-white">
                      <h2 className="text-2xl font-bold mb-2 font-display drop-shadow-sm">{app.title}</h2>
                      <p className="text-white/90 font-medium leading-relaxed">{app.description}</p>
                      <div className="mt-6 flex items-center text-white/90 font-bold text-sm uppercase tracking-wider">
                        Play Now 
                        <svg className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </Link>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </main>
  );
}
