import { useState, useEffect } from "react";
import { Link } from "wouter";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, ArrowLeft, Trophy, RotateCcw, Zap } from "lucide-react";
import confetti from "canvas-confetti";
import { generateQuestions, type Category, type Difficulty, type Question } from "@/lib/math-generator";
import { useCreateScore } from "@/hooks/use-scores";

const ALL_CATEGORIES: Category[] = [
  'Multiplication', 'Division', 'Inverse Operations', 
  'Fractions', 'Time', 'Quick Reasoning'
];

type GameState = 'setup' | 'grid' | 'playing' | 'summary';

const Q_COLORS = [
  { bg: "bg-rose-100",    num: "bg-rose-500",    ans: "bg-rose-400",    text: "text-rose-700"    },
  { bg: "bg-sky-100",     num: "bg-sky-500",     ans: "bg-sky-400",     text: "text-sky-700"     },
  { bg: "bg-amber-100",   num: "bg-amber-500",   ans: "bg-amber-400",   text: "text-amber-700"   },
  { bg: "bg-violet-100",  num: "bg-violet-500",  ans: "bg-violet-400",  text: "text-violet-700"  },
  { bg: "bg-emerald-100", num: "bg-emerald-500", ans: "bg-emerald-400", text: "text-emerald-700" },
  { bg: "bg-orange-100",  num: "bg-orange-500",  ans: "bg-orange-400",  text: "text-orange-700"  },
  { bg: "bg-fuchsia-100", num: "bg-fuchsia-500", ans: "bg-fuchsia-400", text: "text-fuchsia-700" },
  { bg: "bg-teal-100",    num: "bg-teal-500",    ans: "bg-teal-400",    text: "text-teal-700"    },
  { bg: "bg-lime-100",    num: "bg-lime-500",    ans: "bg-lime-400",    text: "text-lime-700"    },
  { bg: "bg-indigo-100",  num: "bg-indigo-500",  ans: "bg-indigo-400",  text: "text-indigo-700"  },
];

export default function MentalMaths() {
  const [gameState, setGameState] = useState<GameState>('setup');
  
  // Setup State
  const [selectedCategories, setSelectedCategories] = useState<Category[]>(ALL_CATEGORIES.slice(0, 2));
  const [difficulty, setDifficulty] = useState<Difficulty>('core');
  
  // Grid State
  const [days, setDays] = useState<Question[][]>([]);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});
  
  // Playing State (for legacy single game if needed, but we'll focus on the grid)
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  
  const createScoreMutation = useCreateScore();

  const toggleCategory = (cat: Category) => {
    if (selectedCategories.includes(cat)) {
      if (selectedCategories.length > 1) {
        setSelectedCategories(prev => prev.filter(c => c !== cat));
      }
    } else {
      setSelectedCategories(prev => [...prev, cat]);
    }
  };

  const generateWeeklyGrid = () => {
    const weeklyDays = Array.from({ length: 5 }, () => 
      generateQuestions(selectedCategories, difficulty, 10)
    );
    setDays(weeklyDays);
    setRevealedAnswers({});
    setGameState('grid');
  };

  const toggleReveal = (dayIndex: number, qIndex: number) => {
    const key = `${dayIndex}-${qIndex}`;
    setRevealedAnswers(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const revealAllForDay = (dayIndex: number) => {
    const newReveals = { ...revealedAnswers };
    for (let i = 0; i < 10; i++) {
      newReveals[`${dayIndex}-${i}`] = true;
    }
    setRevealedAnswers(newReveals);
  };

  const handleAnswer = (answer: string) => {
    if (feedback !== null) return; // Prevent double clicking
    
    const currentQ = questions[currentIndex];
    // Remove whitespace and ignore case for robust checking
    const isCorrect = answer.replace(/\s+/g, '').toLowerCase() === currentQ.answer.replace(/\s+/g, '').toLowerCase();
    
    setFeedback(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) setScore(prev => prev + 1);

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setInputValue("");
        setFeedback(null);
      } else {
        endGame(score + (isCorrect ? 1 : 0));
      }
    }, 1500);
  };

  const endGame = (finalScore: number) => {
    setGameState('summary');
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#059669', '#10B981', '#FCD34D', '#8B5CF6']
    });

    createScoreMutation.mutate({
      game: 'mental-maths',
      playerName: 'Player', // Could be added as an input in setup
      score: finalScore,
      totalQuestions: questions.length,
      difficulty
    });
  };

  const handleNumpad = (num: string) => {
    if (feedback) return;
    if (num === 'DEL') {
      setInputValue(prev => prev.slice(0, -1));
    } else {
      setInputValue(prev => prev + num);
    }
  };

  return (
    <main className="h-screen w-screen relative flex items-center justify-center p-4 overflow-hidden bg-slate-50">
      <BackgroundBlobs />
      
      <div className="absolute top-6 left-6 z-10">
        <Link href="/" className="inline-flex items-center px-4 py-2 bg-white/50 hover:bg-white rounded-full font-bold text-slate-700 shadow-sm backdrop-blur transition-all hover:scale-105">
          <ArrowLeft className="w-5 h-5 mr-2" /> Hub
        </Link>
      </div>

      <AnimatePresence mode="wait">
        {/* SETUP SCREEN */}
        {gameState === 'setup' && (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-2xl glass-panel rounded-[2rem] p-8 md:p-12 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-emerald-500 to-teal-400" />
            
            <div className="text-center mb-10">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-100 text-emerald-600 rounded-3xl text-4xl mb-4 shadow-inner">
                🧠
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-slate-800 font-display">Mental Maths</h1>
              <p className="text-slate-500 font-medium mt-2 text-lg">Sharpen your mind with quick fire questions!</p>
            </div>

            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center uppercase tracking-wider">
                  <Zap className="w-5 h-5 mr-2 text-amber-500" /> Choose Topics
                </h3>
                <div className="flex flex-wrap gap-3">
                  {ALL_CATEGORIES.map(cat => {
                    const isSelected = selectedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        onClick={() => toggleCategory(cat)}
                        className={`px-5 py-3 rounded-xl font-bold transition-all duration-200 border-2 ${
                          isSelected 
                            ? 'bg-emerald-500 border-emerald-600 text-white shadow-[0_4px_0_rgb(5,150,105)] translate-y-0' 
                            : 'bg-white border-slate-200 text-slate-600 shadow-[0_4px_0_rgb(226,232,240)] hover:bg-slate-50 hover:-translate-y-1 hover:shadow-[0_6px_0_rgb(226,232,240)]'
                        } active:shadow-none active:translate-y-1`}
                      >
                        {cat}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-700 mb-4 uppercase tracking-wider">Select Level</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(['support', 'core', 'challenge'] as Difficulty[]).map(level => {
                    const isSelected = difficulty === level;
                    const colors = {
                      support: 'from-blue-400 to-blue-500 shadow-blue-500/20',
                      core: 'from-emerald-400 to-emerald-500 shadow-emerald-500/20',
                      challenge: 'from-violet-400 to-violet-500 shadow-violet-500/20'
                    };
                    return (
                      <button
                        key={level}
                        onClick={() => setDifficulty(level)}
                        className={`relative p-4 rounded-2xl border-2 transition-all font-bold ${
                          isSelected 
                            ? `border-transparent bg-gradient-to-br ${colors[level]} text-white shadow-lg -translate-y-1` 
                            : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        <div className="capitalize text-lg">{level}</div>
                        {isSelected && (
                          <div className="absolute top-2 right-2">
                            <Check className="w-5 h-5" />
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="pt-6 text-center">
                <button
                  onClick={generateWeeklyGrid}
                  className="px-10 py-5 bg-emerald-600 text-white rounded-2xl font-display font-bold text-2xl shadow-[0_8px_0_rgb(5,150,105)] hover:bg-emerald-500 hover:-translate-y-1 hover:shadow-[0_10px_0_rgb(5,150,105)] active:translate-y-2 active:shadow-[0_0px_0_rgb(5,150,105)] transition-all duration-200"
                >
                  GENERATE 5 DAYS
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* GRID VIEW */}
        {gameState === 'grid' && (
          <motion.div
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full max-w-6xl h-full flex flex-col pt-16 pb-4"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 bg-white/90 p-5 rounded-3xl shadow-sm border border-white/50 backdrop-blur-md shrink-0">
              <div>
                <h2 className="text-3xl font-bold text-slate-800 font-display">Mental Maths: Day {activeDayIndex + 1}</h2>
                <p className="text-slate-500 font-medium">10 questions • Level: <span className="capitalize text-emerald-600 font-bold">{difficulty}</span></p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setGameState('setup')}
                  className="px-5 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all text-sm border border-slate-200"
                >
                  Change Setup
                </button>
                <button 
                  onClick={generateWeeklyGrid}
                  className="px-5 py-2.5 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-all text-sm shadow-md"
                >
                  New Week
                </button>
              </div>
            </div>

            {/* Day Selector Tabs */}
            <div className="flex flex-wrap gap-2 mb-4 shrink-0">
              {[0, 1, 2, 3, 4].map((idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveDayIndex(idx)}
                  className={`px-8 py-3 rounded-2xl font-bold transition-all text-lg ${
                    activeDayIndex === idx
                      ? 'bg-emerald-600 text-white shadow-lg scale-105 z-10'
                      : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-200'
                  }`}
                >
                  Day {idx + 1}
                </button>
              ))}
            </div>

            <div className="bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-slate-100 flex-1 min-h-0 mb-4">
              <div className="bg-slate-50/80 p-5 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 shrink-0">
                <h3 className="font-bold text-2xl text-slate-700 font-display">Today's Activity</h3>
                <div className="flex gap-3">
                  <button 
                    onClick={() => revealAllForDay(activeDayIndex)}
                    className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 shadow-md transition-all active:scale-95"
                  >
                    Reveal All
                  </button>
                  <button 
                    onClick={() => {
                      const newQuestions = [...days];
                      newQuestions[activeDayIndex] = generateQuestions(selectedCategories, difficulty, 10);
                      setDays(newQuestions);
                      const newReveals = { ...revealedAnswers };
                      for (let i = 0; i < 10; i++) {
                        delete newReveals[`${activeDayIndex}-${i}`];
                      }
                      setRevealedAnswers(newReveals);
                    }}
                    className="px-6 py-2.5 bg-white text-emerald-600 border-2 border-emerald-100 rounded-xl font-bold text-sm hover:bg-emerald-50 shadow-sm transition-all active:scale-95"
                  >
                    Shuffle
                  </button>
                </div>
              </div>
              <div className="p-4 flex-1 min-h-0 grid grid-cols-2 gap-2 content-start">
                {days[activeDayIndex]?.map((q, qIndex) => {
                  const revealed = revealedAnswers[`${activeDayIndex}-${qIndex}`];
                  const col = Q_COLORS[qIndex % Q_COLORS.length];
                  return (
                    <motion.div
                      key={q.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: qIndex * 0.025 }}
                      className={`flex items-center gap-3 ${col.bg} rounded-2xl px-4 py-3 shadow-sm`}
                    >
                      <span className={`${col.num} text-white font-black font-display text-lg w-8 h-8 rounded-full flex items-center justify-center shrink-0`}>
                        {qIndex + 1}
                      </span>
                      <p className="text-2xl font-bold font-display text-slate-800 flex-1 leading-tight">{q.text}</p>
                      <button
                        onClick={() => toggleReveal(activeDayIndex, qIndex)}
                        className={`shrink-0 min-w-[110px] px-4 py-2.5 rounded-xl font-black font-display text-2xl transition-all text-center ${
                          revealed
                            ? `${col.ans} text-white shadow-inner`
                            : `bg-white/60 ${col.text} border-2 border-white/80 hover:bg-white`
                        }`}
                      >
                        {revealed ? q.answer : '?'}
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* LEGACY PLAYING SCREEN (Keep if needed or remove if strictly grid-only) */}
        {gameState === 'playing' && questions.length > 0 && (
          <motion.div
            key="playing"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-3xl flex flex-col h-[90vh] sm:h-auto"
          >
            {/* Header / Progress */}
            <div className="flex items-center justify-between bg-white/80 backdrop-blur-md rounded-2xl p-4 mb-6 shadow-sm border border-white/50">
              <div className="font-bold text-slate-500 uppercase tracking-wide">
                Question {currentIndex + 1} of {questions.length}
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span className="font-bold text-xl text-slate-700">{score}</span>
              </div>
            </div>

            <div className="w-full bg-white/40 h-3 rounded-full mb-8 overflow-hidden">
              <motion.div 
                className="h-full bg-emerald-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${((currentIndex) / questions.length) * 100}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>

            {/* Question Card */}
            <div className="flex-1 bg-white rounded-[2rem] shadow-xl p-8 md:p-12 flex flex-col items-center justify-center relative overflow-hidden">
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={currentIndex}
                  initial={{ x: 50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -50, opacity: 0 }}
                  className="w-full text-center"
                >
                  <span className="inline-block px-4 py-1.5 bg-slate-100 text-slate-500 rounded-full text-sm font-bold uppercase mb-6">
                    {questions[currentIndex].category}
                  </span>
                  
                  <h2 className="text-4xl md:text-6xl font-display font-bold text-slate-800 mb-10 leading-tight">
                    {questions[currentIndex].text}
                  </h2>

                  {/* MCQ Options */}
                  {questions[currentIndex].type === 'mcq' && questions[currentIndex].options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto w-full">
                      {questions[currentIndex].options.map((opt, i) => (
                        <button
                          key={i}
                          onClick={() => handleAnswer(opt)}
                          disabled={feedback !== null}
                          className={`p-6 rounded-2xl font-bold text-2xl transition-all ${
                            feedback && opt === questions[currentIndex].answer 
                              ? 'bg-emerald-500 text-white shadow-[0_4px_0_rgb(5,150,105)]' 
                              : feedback && inputValue === opt && opt !== questions[currentIndex].answer
                                ? 'bg-red-500 text-white shadow-[0_4px_0_rgb(220,38,38)]'
                                : 'bg-slate-50 border-2 border-slate-200 text-slate-700 hover:border-emerald-500 hover:bg-emerald-50 active:translate-y-1 active:shadow-none'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Text / Numpad Input */}
                  {questions[currentIndex].type === 'text' && (
                    <div className="max-w-md mx-auto w-full">
                      <div className={`text-4xl md:text-5xl font-display font-bold p-6 rounded-2xl mb-8 border-4 transition-colors ${
                        feedback === 'correct' ? 'bg-emerald-50 border-emerald-500 text-emerald-600' :
                        feedback === 'incorrect' ? 'bg-red-50 border-red-500 text-red-600' :
                        'bg-slate-50 border-slate-200 text-slate-800'
                      }`}>
                        {inputValue || <span className="text-slate-300">?</span>}
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0, '.', 'DEL'].map((btn) => (
                          <button
                            key={btn}
                            onClick={() => handleNumpad(btn.toString())}
                            disabled={feedback !== null}
                            className="bg-white border-2 border-slate-200 text-slate-700 p-4 rounded-xl font-bold text-2xl shadow-[0_4px_0_rgb(226,232,240)] hover:-translate-y-1 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
                          >
                            {btn}
                          </button>
                        ))}
                      </div>
                      
                      <button
                        onClick={() => handleAnswer(inputValue)}
                        disabled={!inputValue || feedback !== null}
                        className="w-full mt-4 bg-emerald-500 text-white font-bold text-xl py-4 rounded-xl shadow-[0_4px_0_rgb(5,150,105)] hover:bg-emerald-400 hover:-translate-y-1 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
                      >
                        SUBMIT
                      </button>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Feedback Overlay */}
              <AnimatePresence>
                {feedback && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.5, y: -50 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none bg-white/40 backdrop-blur-sm"
                  >
                    <div className={`p-8 rounded-full shadow-2xl ${
                      feedback === 'correct' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
                    }`}>
                      {feedback === 'correct' ? <Check className="w-24 h-24" /> : <X className="w-24 h-24" />}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* SUMMARY SCREEN */}
        {gameState === 'summary' && (
          <motion.div
            key="summary"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg glass-panel rounded-[2.5rem] p-10 text-center relative"
          >
            <div className="w-32 h-32 mx-auto bg-gradient-to-br from-amber-300 to-amber-500 rounded-full flex items-center justify-center shadow-xl shadow-amber-500/40 mb-8 border-4 border-white">
              <Trophy className="w-16 h-16 text-white" />
            </div>
            
            <h2 className="text-4xl font-display font-bold text-slate-800 mb-2">
              Game Complete!
            </h2>
            <p className="text-slate-500 font-medium text-lg mb-8">
              {score === questions.length ? "Perfect score! Incredible work!" : "Great effort! Keep practicing!"}
            </p>

            <div className="bg-slate-50 rounded-2xl p-6 mb-8 border-2 border-slate-100">
              <div className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Final Score</div>
              <div className="text-6xl font-display font-black text-emerald-500">
                {score}<span className="text-4xl text-slate-300">/{questions.length}</span>
              </div>
            </div>

            <div className="space-y-4">
              <button
                onClick={() => setGameState('setup')}
                className="w-full bg-slate-800 text-white px-8 py-5 rounded-xl font-bold text-xl shadow-[0_6px_0_rgb(30,41,59)] hover:-translate-y-1 hover:bg-slate-700 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center"
              >
                <RotateCcw className="w-6 h-6 mr-3" /> Play Again
              </button>
              
              <Link
                href="/"
                className="block w-full bg-white text-slate-600 border-2 border-slate-200 px-8 py-5 rounded-xl font-bold text-xl shadow-[0_4px_0_rgb(226,232,240)] hover:-translate-y-1 hover:bg-slate-50 active:translate-y-1 active:shadow-none transition-all"
              >
                Back to Hub
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
