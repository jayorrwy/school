import { useState } from "react";
import { ArrowLeft, Book, Grid, Search, Brain, HelpCircle, CheckCircle2, ChevronRight, List } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";

const GROUPS = [
  { key:"ss", name:"Super Spellers", emoji:"⭐", gradient: "from-purple-600 to-fuchsia-500" },
  { key:"mm", name:"Masterminds",   emoji:"🧠", gradient: "from-blue-600 to-cyan-500" },
  { key:"gg", name:"Genius Gems",   emoji:"💎", gradient: "from-amber-600 to-yellow-500" },
];

const WEEKS = [
  { id:4, label:"Wk 4", pattern: "ti = /sh/" },
  { id:5, label:"Wk 5", pattern: "si = /sh//zh/" },
  { id:6, label:"Wk 6", pattern: "ei/eigh = /ai/" },
  { id:8, label:"Wk 8", pattern: "ture = /chə/" },
];

const MODES = [
  { id: "look", label: "👁️ Look & Learn", sub: "Mon · Tue" },
  { id: "dictation", label: "🎤 Dictation", sub: "Thursday" },
  { id: "test", label: "📋 Test", sub: "Friday" },
];

const SPELLING_DATA: Record<number, any> = {
  4: {
    ss: { words: ["patient","station","position","fraction","national"], dictation: "I was patient at the busy station." },
    mm: { words: ["nation","action","option","mention","section"], dictation: "The best option was to take action." },
    gg: { words: ["out","shout","cloud","down","town"], dictation: "A big cloud came down over the town." },
  }
};

export default function SpellingWall() {
  const [activeWeek, setActiveWeek] = useState(4);
  const [activeGroup, setActiveGroup] = useState('ss');
  const [activeMode, setActiveMode] = useState('look');
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  const weekData = SPELLING_DATA[activeWeek]?.[activeGroup] || { words: [], dictation: "" };
  const currentPattern = WEEKS.find(w => w.id === activeWeek)?.pattern;

  return (
    <main className="h-screen w-screen relative flex flex-col overflow-hidden bg-slate-50">
      <BackgroundBlobs />
      
      {/* Header */}
      <div className="flex items-center justify-between p-6 bg-white/80 backdrop-blur shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex items-center px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-full font-bold text-slate-700 transition-all">
            <ArrowLeft className="w-5 h-5 mr-2" /> Hub
          </Link>
          <h1 className="text-3xl font-bold text-slate-800 font-display">Spelling Wall</h1>
        </div>
        
        <div className="flex gap-2">
          {WEEKS.map(w => (
            <button
              key={w.id}
              onClick={() => { setActiveWeek(w.id); setRevealed({}); }}
              className={`px-6 py-2 rounded-xl font-bold transition-all ${activeWeek === w.id ? 'bg-slate-800 text-white' : 'bg-white text-slate-500 border border-slate-200'}`}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 p-6 relative z-10 flex gap-6 min-h-0">
        {/* Left: Groups & Modes */}
        <div className="w-80 flex flex-col gap-6 shrink-0">
          <div className="glass-panel p-6 rounded-[2rem] flex flex-col gap-3">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">Spelling Groups</h3>
            {GROUPS.map(g => (
              <button
                key={g.key}
                onClick={() => { setActiveGroup(g.key); setRevealed({}); }}
                className={`flex items-center gap-4 p-4 rounded-2xl font-bold transition-all border-4 ${
                  activeGroup === g.key ? `bg-gradient-to-br ${g.gradient} text-white border-transparent shadow-lg scale-105` : 'bg-white text-slate-600 border-slate-100 hover:border-slate-200'
                }`}
              >
                <span className="text-2xl">{g.emoji}</span>
                <span className="text-lg">{g.name}</span>
              </button>
            ))}
          </div>

          <div className="glass-panel p-6 rounded-[2rem] flex flex-col gap-3 flex-1 overflow-y-auto custom-scrollbar">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">Lesson Mode</h3>
            {MODES.map(m => (
              <button
                key={m.id}
                onClick={() => setActiveMode(m.id)}
                className={`flex flex-col gap-0.5 p-4 rounded-2xl font-bold transition-all border-2 text-left ${
                  activeMode === m.id ? 'bg-slate-100 border-slate-300 text-slate-800' : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="text-lg">{m.label}</span>
                <span className="text-xs uppercase opacity-60">{m.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Main Content */}
        <div className="flex-1 flex flex-col gap-6">
          <div className="glass-panel p-8 rounded-[2.5rem] bg-white shadow-xl flex-1 flex flex-col overflow-hidden relative">
            <div className={`absolute top-0 left-0 w-full h-4 bg-gradient-to-r ${GROUPS.find(g => g.key === activeGroup)?.gradient}`} />
            
            <div className="flex justify-between items-center mb-10 mt-2">
              <div>
                <h2 className="text-4xl font-display font-bold text-slate-800">{GROUPS.find(g => g.key === activeGroup)?.name}</h2>
                <p className="text-xl text-slate-500 font-medium">Focus Pattern: <span className="text-indigo-600 font-black">{currentPattern}</span></p>
              </div>
              <button 
                onClick={() => setRevealed(Object.fromEntries(weekData.words.map((_: any, i: number) => [i, true])))}
                className="px-8 py-3 bg-slate-800 text-white rounded-2xl font-bold text-xl hover:bg-slate-700 shadow-md transition-all active:scale-95"
              >
                Reveal All
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-4">
              <AnimatePresence mode="wait">
                {activeMode === 'look' && (
                  <motion.div 
                    key="look"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    {weekData.words.map((word: string, i: number) => (
                      <div key={i} className="flex items-center gap-6 group">
                        <span className="text-4xl text-slate-200 font-black min-w-[3.5rem] text-right group-hover:text-indigo-200 transition-colors">{i + 1}</span>
                        <div className="flex-1 flex items-center justify-between gap-6 bg-slate-50/50 p-5 rounded-[2rem] border-2 border-slate-100 hover:border-indigo-200 hover:bg-white transition-all shadow-sm">
                          <p className={`text-6xl font-display font-bold transition-all ${revealed[i] ? 'text-slate-800' : 'text-slate-100 select-none'}`}>
                            {word}
                          </p>
                          <button 
                            onClick={() => setRevealed(prev => ({ ...prev, [i]: !prev[i] }))}
                            className={`px-10 py-4 rounded-2xl font-bold text-2xl transition-all border-4 ${
                              revealed[i] ? 'bg-indigo-50 border-indigo-400 text-indigo-700' : 'bg-white border-dashed border-slate-200 text-slate-300 hover:border-indigo-400 hover:text-indigo-400'
                            }`}
                          >
                            {revealed[i] ? "Hide" : "Reveal"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}

                {activeMode === 'dictation' && (
                  <motion.div 
                    key="dictation"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="h-full flex flex-col items-center justify-center text-center p-12"
                  >
                    <div className="w-24 h-24 bg-amber-100 rounded-full flex items-center justify-center mb-8">
                      <Volume2 className="w-12 h-12 text-amber-600" />
                    </div>
                    <h3 className="text-3xl font-black text-slate-400 uppercase tracking-widest mb-6">Today's Dictation</h3>
                    <p className="text-5xl font-display font-bold text-slate-800 leading-tight max-w-4xl">
                      {weekData.dictation}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function Volume2(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}
