import { useState, useEffect } from "react";
import { ArrowLeft, Star, Volume2, ChevronRight, RotateCcw, Trophy, CheckCircle2, List } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";

const P4_WORDS = ["after","again","always","am","ask","another","any","away","baby","ball","best","black","blue","book","boy","bring","children","day","dinner","don't","door","each","egg","end","every","farm","fast","fell","find","five","fly","four","found","girl","gave","give","good","green","hand","head","help","home","house","how","jump","just","keep","know","last","left","live","long","many","never","next","once","open","own","play","put","read","room","round","saw","say","school","should","soon","stop","take","tell","than","these","thing"];
const P3_WORDS = ["about","an","back","because","been","before","go","going","her","here","into","like","little","look","made","make","me","more","much","some","their","them","then","there","up","want","went","were","what","where"];

const SENTENCES: Record<string, string[]> = {
  after: ["We played football **after** school.", "She felt better **after** a drink."],
  always: ["He **always** tries his best.", "The sun **always** rises in the east."],
  // ... would be expanded from full file
};

export default function FlashRecall() {
  const [mode, setMode] = useState<'setup' | 'playing' | 'summary'>('setup');
  const [level, setLevel] = useState<'P3' | 'P4'>('P4');
  const [count, setCount] = useState(10);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionWords, setSessionWords] = useState<string[]>([]);
  const [showSentence, setShowSentence] = useState(false);

  const startSession = () => {
    const list = level === 'P3' ? [...P3_WORDS] : [...P4_WORDS];
    const shuffled = list.sort(() => Math.random() - 0.5).slice(0, count);
    setSessionWords(shuffled);
    setCurrentIdx(0);
    setMode('playing');
  };

  return (
    <main className="h-screen w-screen relative flex flex-col overflow-hidden bg-slate-50">
      <BackgroundBlobs />
      
      <div className="flex items-center justify-between p-6 bg-white/80 backdrop-blur shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex items-center px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-full font-bold text-slate-700 transition-all">
            <ArrowLeft className="w-5 h-5 mr-2" /> Hub
          </Link>
          <h1 className="text-3xl font-bold text-slate-800 font-display">Flash & Recall</h1>
        </div>
      </div>

      <div className="flex-1 p-8 relative z-10 flex items-center justify-center min-h-0">
        <AnimatePresence mode="wait">
          {mode === 'setup' && (
            <motion.div 
              key="setup"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-panel p-12 rounded-[3rem] w-full max-w-3xl text-center shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-4 bg-indigo-500" />
              <Star className="w-16 h-16 text-indigo-500 mx-auto mb-6" />
              <h2 className="text-5xl font-bold font-display text-slate-800 mb-4">Choose Your Words</h2>
              <p className="text-xl text-slate-500 font-medium mb-12">Select your level and how many words to practice.</p>
              
              <div className="grid grid-cols-2 gap-8 mb-12">
                <button 
                  onClick={() => setLevel('P3')}
                  className={`p-8 rounded-3xl border-4 transition-all ${level === 'P3' ? 'border-indigo-500 bg-indigo-50 shadow-xl scale-105' : 'border-slate-100 bg-white hover:border-indigo-200'}`}
                >
                  <span className="text-4xl font-black text-slate-800 block mb-2">P3</span>
                  <span className="text-slate-500 font-bold uppercase tracking-widest">Common Words</span>
                </button>
                <button 
                  onClick={() => setLevel('P4')}
                  className={`p-8 rounded-3xl border-4 transition-all ${level === 'P4' ? 'border-indigo-500 bg-indigo-50 shadow-xl scale-105' : 'border-slate-100 bg-white hover:border-indigo-200'}`}
                >
                  <span className="text-4xl font-black text-slate-800 block mb-2">P4</span>
                  <span className="text-slate-500 font-bold uppercase tracking-widest">Common Words</span>
                </button>
              </div>

              <div className="flex items-center justify-center gap-4 mb-12">
                <span className="text-xl font-bold text-slate-500">Count:</span>
                {[5, 10, 20].map(n => (
                  <button 
                    key={n}
                    onClick={() => setCount(n)}
                    className={`w-16 h-16 rounded-2xl font-black text-2xl transition-all ${count === n ? 'bg-slate-800 text-white shadow-lg' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <button 
                onClick={startSession}
                className="w-full py-6 bg-indigo-600 text-white rounded-[2rem] font-bold text-3xl shadow-[0_8px_0_rgb(67,56,202)] hover:-translate-y-1 hover:shadow-[0_10px_0_rgb(67,56,202)] active:translate-y-2 active:shadow-none transition-all"
              >
                GO!
              </button>
            </motion.div>
          )}

          {mode === 'playing' && (
            <motion.div 
              key="playing"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-5xl h-full flex flex-col gap-6"
            >
              <div className="flex justify-between items-center bg-white/80 p-6 rounded-3xl shadow-sm border border-white/50 backdrop-blur">
                <div className="text-xl font-black text-slate-400 uppercase tracking-[0.2em]">Word {currentIdx + 1} of {sessionWords.length}</div>
                <div className="h-4 w-64 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <motion.div 
                    className="h-full bg-indigo-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${((currentIdx + 1) / sessionWords.length) * 100}%` }}
                  />
                </div>
              </div>

              <div className="flex-1 glass-panel rounded-[3rem] p-12 flex flex-col items-center justify-center text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-4 bg-indigo-500" />
                
                <AnimatePresence mode="wait">
                  {!showSentence ? (
                    <motion.h2 
                      key="word"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="text-[12rem] font-display font-bold text-slate-800 drop-shadow-sm"
                    >
                      {sessionWords[currentIdx]}
                    </motion.h2>
                  ) : (
                    <motion.div
                      key="sentence"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="max-w-4xl"
                    >
                      <p className="text-6xl font-display font-medium text-slate-700 leading-tight">
                        {SENTENCES[sessionWords[currentIdx]]?.[0] || `The ${sessionWords[currentIdx]} was very interesting.`}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-16 flex gap-6">
                  <button 
                    onClick={() => setShowSentence(!showSentence)}
                    className={`px-10 py-6 rounded-[2rem] font-bold text-2xl transition-all flex items-center gap-3 border-4 ${showSentence ? 'bg-indigo-600 text-white border-indigo-700 shadow-inner' : 'bg-white text-indigo-600 border-indigo-100 hover:bg-indigo-50 shadow-md'}`}
                  >
                    <Volume2 className="w-8 h-8" /> {showSentence ? "Hide Sentence" : "Show Sentence"}
                  </button>
                  
                  <button 
                    onClick={() => {
                      if (currentIdx < sessionWords.length - 1) {
                        setCurrentIdx(prev => prev + 1);
                        setShowSentence(false);
                      } else {
                        setMode('summary');
                      }
                    }}
                    className="px-12 py-6 bg-emerald-500 text-white rounded-[2rem] font-bold text-3xl shadow-[0_8px_0_rgb(5,150,105)] hover:-translate-y-1 hover:shadow-[0_10px_0_rgb(5,150,105)] active:translate-y-2 active:shadow-none transition-all flex items-center gap-4"
                  >
                    {currentIdx < sessionWords.length - 1 ? "Next Word" : "Finish"} <ChevronRight className="w-10 h-10" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {mode === 'summary' && (
            <motion.div 
              key="summary"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-panel p-16 rounded-[4rem] w-full max-w-2xl text-center shadow-2xl relative"
            >
              <div className="w-32 h-32 mx-auto bg-amber-400 rounded-full flex items-center justify-center shadow-xl mb-8">
                <Trophy className="w-16 h-16 text-white" />
              </div>
              <h2 className="text-6xl font-bold font-display text-slate-800 mb-4">Brilliant!</h2>
              <p className="text-2xl text-slate-500 font-medium mb-12">You've mastered {sessionWords.length} words today.</p>
              
              <div className="flex flex-col gap-4">
                <button 
                  onClick={() => setMode('setup')}
                  className="w-full py-6 bg-slate-800 text-white rounded-[2rem] font-bold text-2xl shadow-[0_6px_0_rgb(30,41,59)] hover:-translate-y-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-3"
                >
                  <RotateCcw className="w-8 h-8" /> Play Again
                </button>
                <Link href="/" className="w-full py-6 bg-white border-4 border-slate-100 text-slate-500 rounded-[2rem] font-bold text-2xl hover:bg-slate-50 transition-all text-center">
                  Back to Hub
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
