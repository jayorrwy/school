import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Star, ChevronRight, RotateCcw, Trophy, Clock, Hand, Eye, EyeOff, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";
import { emitEconomyEvent } from "@/modules/economy/api";
import { useEconomy } from "@/modules/economy/context";

// ─── DATA ────────────────────────────────────────────────────────────────────
const P3_WORDS: { word: string; sentence: string }[] = [
  { word: "the",      sentence: "I put the book on my desk." },
  { word: "and",      sentence: "I packed my pencil and my ruler." },
  { word: "a",        sentence: "We saw a bird in a tree." },
  { word: "to",       sentence: "We walked to the hall quietly." },
  { word: "said",     sentence: "My mum said it was bedtime." },
  { word: "in",       sentence: "My lunch is in my bag." },
  { word: "he",       sentence: "He finished his work early." },
  { word: "I",        sentence: "I am proud of my writing." },
  { word: "of",       sentence: "A bowl of fruit was on the table." },
  { word: "it",       sentence: "It was my turn to answer." },
  { word: "was",      sentence: "It was cold at playtime." },
  { word: "you",      sentence: "You can try again if you need to." },
  { word: "they",     sentence: "They shared the crayons fairly." },
  { word: "on",       sentence: "My jotter is on the desk." },
  { word: "she",      sentence: "She read the story out loud." },
  { word: "is",       sentence: "The answer is twelve." },
  { word: "for",      sentence: "This pencil is for my homework." },
  { word: "at",       sentence: "Meet me at the door." },
  { word: "his",      sentence: "His coat was on the hook." },
  { word: "but",      sentence: "I wanted to run, but I had to walk." },
  { word: "that",     sentence: "I think that idea will work." },
  { word: "with",     sentence: "I wrote with a sharp pencil." },
  { word: "all",      sentence: "All the children listened carefully." },
  { word: "we",       sentence: "We worked as a team today." },
  { word: "can",      sentence: "I can use a capital letter." },
  { word: "are",      sentence: "We are ready to learn." },
  { word: "up",       sentence: "Please pick up your litter." },
  { word: "had",      sentence: "I had a banana at break." },
  { word: "my",       sentence: "My water bottle is full." },
  { word: "her",      sentence: "Her drawing was very neat." },
  { word: "what",     sentence: "What time is lunch?" },
  { word: "there",    sentence: "Put your bag over there." },
  { word: "out",      sentence: "We went out to the playground." },
  { word: "this",     sentence: "This question is tricky." },
  { word: "have",     sentence: "I have two pencils." },
  { word: "went",     sentence: "We went to the library." },
  { word: "be",       sentence: "Be kind to everyone." },
  { word: "like",     sentence: "I like learning about space." },
  { word: "some",     sentence: "Can I have some water, please?" },
  { word: "so",       sentence: "I was tired, so I sat down." },
  { word: "no",       sentence: "No shouting in the corridor." },
  { word: "then",     sentence: "First we planned, then we wrote." },
  { word: "were",     sentence: "We were early for assembly." },
  { word: "go",       sentence: "Go back to your seat." },
  { word: "little",   sentence: "We needed a little more time." },
  { word: "as",       sentence: "Use the ruler as a straight edge." },
  { word: "not",      sentence: "Do not forget your jacket." },
  { word: "one",      sentence: "One answer was different." },
  { word: "mum",      sentence: "Mum helped me practise my spellings." },
  { word: "them",     sentence: "Please give them the worksheets." },
  { word: "do",       sentence: "Do your best work today." },
  { word: "me",       sentence: "Can you help me, please?" },
  { word: "down",     sentence: "Sit down and listen." },
  { word: "dad",      sentence: "Dad walked me to school." },
  { word: "big",      sentence: "The big poster filled the wall." },
  { word: "when",     sentence: "When it rains, we stay inside." },
  { word: "it's",    sentence: "It's time to tidy up." },
  { word: "see",      sentence: "I can see the board clearly." },
  { word: "looked",   sentence: "We looked at the map of Glasgow." },
  { word: "very",     sentence: "The water was very cold." },
  { word: "look",     sentence: "Look at the heading first." },
  { word: "don't",   sentence: "Don't rush your writing." },
  { word: "come",     sentence: "Come back to your seat, please." },
  { word: "will",     sentence: "I will finish my sentence." },
  { word: "into",     sentence: "Put the sheet into your folder." },
  { word: "back",     sentence: "Push your chair back carefully." },
  { word: "from",     sentence: "I learned that fact from a book." },
  { word: "children", sentence: "The children wrote a report." },
  { word: "him",      sentence: "I gave him the note." },
  { word: "Mr",       sentence: "Mr Smith read us a story." },
  { word: "get",      sentence: "Get your jotter and pencil ready." },
  { word: "just",     sentence: "I just need one minute." },
  { word: "now",      sentence: "Now we can start the task." },
  { word: "came",     sentence: "The bus came early today." },
  { word: "oh",       sentence: "Oh no, I dropped my ruler!" },
  { word: "about",    sentence: "We learned about volcanoes." },
  { word: "got",      sentence: "I got full marks on the quiz." },
  { word: "their",    sentence: "Their coats were wet after the rain." },
  { word: "people",   sentence: "People use trains to travel." },
  { word: "your",     sentence: "Your answer is correct." },
  { word: "put",      sentence: "Put the date at the top." },
  { word: "could",    sentence: "I could try the challenge question." },
  { word: "house",    sentence: "The house on the corner is old." },
  { word: "old",      sentence: "The old bridge is still strong." },
  { word: "too",      sentence: "This bag is too heavy." },
  { word: "by",       sentence: "I sat by the window to read." },
  { word: "day",      sentence: "It was a bright day outside." },
  { word: "made",     sentence: "We made a class poster." },
  { word: "time",     sentence: "Time to pack up our things." },
  { word: "I'm",     sentence: "I'm ready to learn." },
  { word: "if",       sentence: "If you finish, read a book." },
  { word: "help",     sentence: "I asked for help with my spelling." },
  { word: "Mrs",      sentence: "Mrs Jones marked our jotters." },
  { word: "called",   sentence: "I called my mum after school." },
  { word: "here",     sentence: "Leave your bag here." },
  { word: "off",      sentence: "Take your coat off carefully." },
  { word: "asked",    sentence: "I asked a sensible question." },
  { word: "saw",      sentence: "I saw a robin in the garden." },
  { word: "make",     sentence: "Make your writing neat and clear." },
  { word: "an",       sentence: "I ate an apple at break." },
];

const P4_WORDS: { word: string; sentence: string }[] = [
  { word: "accidentally", sentence: "I accidentally spilled my water." },
  { word: "actually",     sentence: "I actually finished my work early." },
  { word: "address",      sentence: "We wrote our address on the envelope." },
  { word: "answer",       sentence: "I checked my answer with the inverse." },
  { word: "appear",       sentence: "Dark clouds appear before rain." },
  { word: "arrive",       sentence: "We arrive at school on time." },
  { word: "believe",      sentence: "I believe I can improve with practice." },
  { word: "bicycle",      sentence: "I rode my bicycle in the park." },
  { word: "breath",       sentence: "Take a deep breath and count to five." },
  { word: "breathe",      sentence: "Breathe in slowly, then breathe out." },
  { word: "build",        sentence: "We can build a model bridge in class." },
  { word: "business",     sentence: "The café is a busy business." },
  { word: "calendar",     sentence: "I looked at the calendar for March." },
  { word: "caught",       sentence: "I caught the ball with two hands." },
  { word: "centre",       sentence: "The office is in the centre of the school." },
  { word: "century",      sentence: "The Glasgow Subway opened in the 19th century." },
  { word: "certain",      sentence: "I am certain my name is on my jotter." },
  { word: "circle",       sentence: "Draw a circle around the key word." },
  { word: "complete",     sentence: "Complete the task before you pack up." },
  { word: "consider",     sentence: "Consider both sides of the argument." },
  { word: "continue",     sentence: "Continue your writing on the next line." },
  { word: "decide",       sentence: "Decide which title fits best." },
  { word: "describe",     sentence: "Describe what you can see in the picture." },
  { word: "different",    sentence: "My idea is different from yours." },
  { word: "difficult",    sentence: "This problem is difficult, but I will try." },
  { word: "disappear",    sentence: "The sun can disappear behind clouds." },
  { word: "early",        sentence: "I woke up early on Monday." },
  { word: "earth",        sentence: "The Earth moves around the sun." },
  { word: "eighth",       sentence: "My birthday is on the eighth of May." },
  { word: "enough",       sentence: "I have enough time to finish." },
  { word: "exercise",     sentence: "We did exercise in PE." },
  { word: "experience",   sentence: "The museum trip was a great experience." },
  { word: "experiment",   sentence: "We did an experiment with seeds." },
  { word: "extreme",      sentence: "The wind was extreme on the coast." },
  { word: "famous",       sentence: "The Clyde is a famous river in Glasgow." },
  { word: "favourite",    sentence: "My favourite book makes me laugh." },
  { word: "February",     sentence: "February is a short month." },
  { word: "forwards",     sentence: "Step forwards one space." },
  { word: "fruit",        sentence: "I ate fruit at playtime." },
  { word: "grammar",      sentence: "Grammar helps our sentences make sense." },
  { word: "group",        sentence: "Work with your group quietly." },
  { word: "guard",        sentence: "A guard stood near the gate." },
  { word: "guide",        sentence: "Use the guide to find information." },
  { word: "heard",        sentence: "I heard a loud bang outside." },
  { word: "heart",        sentence: "My heart beat fast after skipping." },
  { word: "height",       sentence: "We measured the height of the plant." },
  { word: "history",      sentence: "We learned about Glasgow's history." },
  { word: "imagine",      sentence: "Imagine the scene in your mind." },
  { word: "increase",     sentence: "We can increase the number by ten." },
  { word: "important",    sentence: "It is important to be kind." },
  { word: "interest",     sentence: "I have an interest in space." },
  { word: "island",       sentence: "Arran is an island in Scotland." },
  { word: "knowledge",    sentence: "My knowledge grows each day." },
  { word: "learn",        sentence: "We learn new words every week." },
  { word: "length",       sentence: "Find the length of the table." },
  { word: "library",      sentence: "We borrowed books from the library." },
  { word: "material",     sentence: "This material feels soft and warm." },
  { word: "medicine",     sentence: "Only adults should give medicine." },
  { word: "mention",      sentence: "Please mention the title in your report." },
  { word: "minute",       sentence: "Wait one minute, please." },
  { word: "natural",      sentence: "Rain is a natural process." },
  { word: "naughty",      sentence: "It is naughty to push in line." },
  { word: "notice",       sentence: "Notice the capital letter at the start." },
  { word: "occasionally", sentence: "We occasionally have a quiz." },
  { word: "often",        sentence: "I often read before bed." },
  { word: "opposite",     sentence: "The opposite of hot is cold." },
  { word: "ordinary",     sentence: "It was an ordinary school day." },
  { word: "particular",   sentence: "This particular fact is important." },
  { word: "peculiar",     sentence: "That is a peculiar sound." },
  { word: "perhaps",      sentence: "Perhaps it will snow tomorrow." },
  { word: "popular",      sentence: "Football is popular at playtime." },
  { word: "position",     sentence: "Put the label in the correct position." },
  { word: "possession",   sentence: "Keep your possession safe in your bag." },
  { word: "possible",     sentence: "It is possible to improve with practice." },
  { word: "potatoes",     sentence: "We had potatoes with dinner." },
  { word: "pressure",     sentence: "Pressure can push air out of a balloon." },
  { word: "probably",     sentence: "It will probably rain later." },
  { word: "promise",      sentence: "I promise to try my best." },
  { word: "purpose",      sentence: "The purpose of a report is to inform." },
  { word: "quarter",      sentence: "A quarter past nine is 9:15." },
  { word: "question",     sentence: "Ask a question if you are stuck." },
  { word: "recent",       sentence: "Our recent lesson was about time." },
  { word: "regular",      sentence: "I do regular reading at home." },
  { word: "reign",        sentence: "A queen can reign for many years." },
  { word: "remember",     sentence: "Remember to put your name on." },
  { word: "sentence",     sentence: "Write a clear sentence with a full stop." },
  { word: "separate",     sentence: "Separate your ideas into paragraphs." },
  { word: "special",      sentence: "Today is a special day." },
  { word: "straight",     sentence: "Draw a straight line with a ruler." },
  { word: "strange",      sentence: "That is a strange shape." },
  { word: "strength",     sentence: "Skipping builds strength in your legs." },
  { word: "suppose",      sentence: "I suppose we can try again." },
  { word: "surprise",     sentence: "The birthday card was a surprise." },
  { word: "therefore",    sentence: "It was raining; therefore, we stayed inside." },
  { word: "although",     sentence: "Although it was cold, we played outside." },
  { word: "thought",      sentence: "I thought carefully before I answered." },
  { word: "through",      sentence: "We walked through the corridor quietly." },
  { word: "various",      sentence: "We used various colours in art." },
  { word: "weight",       sentence: "We checked the weight of the bag." },
  { word: "women",        sentence: "Women can be scientists and engineers." },
];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function fisherYates<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const USED_KEY = (level: string) => `p4a.flashrecall.used.${level}`;

function getUsedWords(level: string): string[] {
  try {
    const raw = localStorage.getItem(USED_KEY(level));
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveUsedWords(level: string, words: string[]): void {
  localStorage.setItem(USED_KEY(level), JSON.stringify(words));
}

function clearUsedWords(level: string): void {
  localStorage.removeItem(USED_KEY(level));
}

// ─── PASTEL PALETTE ──────────────────────────────────────────────────────────
const CARD_PALETTE = [
  { card: "bg-rose-100",    accent: "bg-rose-500",    text: "text-rose-700",    highlight: "text-rose-500",    border: "border-rose-300" },
  { card: "bg-sky-100",     accent: "bg-sky-500",     text: "text-sky-700",     highlight: "text-sky-500",     border: "border-sky-300" },
  { card: "bg-amber-100",   accent: "bg-amber-500",   text: "text-amber-700",   highlight: "text-amber-500",   border: "border-amber-300" },
  { card: "bg-violet-100",  accent: "bg-violet-500",  text: "text-violet-700",  highlight: "text-violet-500",  border: "border-violet-300" },
  { card: "bg-emerald-100", accent: "bg-emerald-500", text: "text-emerald-700", highlight: "text-emerald-500", border: "border-emerald-300" },
  { card: "bg-orange-100",  accent: "bg-orange-500",  text: "text-orange-700",  highlight: "text-orange-500",  border: "border-orange-300" },
  { card: "bg-fuchsia-100", accent: "bg-fuchsia-500", text: "text-fuchsia-700", highlight: "text-fuchsia-500", border: "border-fuchsia-300" },
  { card: "bg-teal-100",    accent: "bg-teal-500",    text: "text-teal-700",    highlight: "text-teal-500",    border: "border-teal-300" },
  { card: "bg-lime-100",    accent: "bg-lime-500",    text: "text-lime-700",    highlight: "text-lime-500",    border: "border-lime-300" },
  { card: "bg-indigo-100",  accent: "bg-indigo-500",  text: "text-indigo-700",  highlight: "text-indigo-500",  border: "border-indigo-300" },
];

// ─── COUNTDOWN CIRCLE ────────────────────────────────────────────────────────
function CountdownCircle({ duration, onComplete, color }: {
  duration: number;
  onComplete: () => void;
  color: string;
}) {
  const [remaining, setRemaining] = useState(duration);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    setRemaining(duration);
    doneRef.current = false;
  }, [duration]);

  useEffect(() => {
    if (remaining === 0 && !doneRef.current) {
      doneRef.current = true;
      onComplete();
    }
  }, [remaining, onComplete]);

  useEffect(() => {
    doneRef.current = false;
    intervalRef.current = setInterval(() => {
      setRemaining(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(intervalRef.current!);
  }, [duration]);

  const r = 54;
  const circumference = 2 * Math.PI * r;
  const progress = remaining / duration;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center">
      <svg width="140" height="140" viewBox="0 0 120 120" className="-rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="60" cy="60" r={r}
          fill="none"
          stroke="currentColor"
          className={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: "stroke-dashoffset 1s linear" }}
        />
      </svg>
      <div className="relative -top-[88px] text-4xl font-black font-display text-slate-700 w-full text-center leading-none h-0">
        {remaining}
      </div>
    </div>
  );
}

// ─── HIGHLIGHTED SENTENCE ────────────────────────────────────────────────────
function HighlightedSentence({ sentence, word, highlightClass }: {
  sentence: string;
  word: string;
  highlightClass: string;
}) {
  const regex = new RegExp(`(${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i');
  const parts = sentence.split(regex);
  return (
    <span style={{ fontFamily: "'Nunito', sans-serif" }}>
      {parts.map((part, i) =>
        regex.test(part)
          ? <span key={i} className={`${highlightClass} font-black underline decoration-4 underline-offset-4`}>{part}</span>
          : <span key={i}>{part}</span>
      )}
    </span>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
type Mode = 'setup' | 'playing' | 'summary';
type Phase = 'word' | 'pause';

type Pupil = { id: string; firstName: string; active: boolean };

function usePupils() {
  return useQuery<Pupil[]>({
    queryKey: ["/api/pupils"],
    queryFn: () => fetch("/api/pupils", { credentials: "include" }).then((r) => r.json()),
  });
}

export default function FlashRecall() {
  const [mode, setMode] = useState<Mode>('setup');
  const [level, setLevel] = useState<'P3' | 'P4'>('P4');
  const [count, setCount] = useState(10);
  const [timerMode, setTimerMode] = useState<'hold' | 2 | 3 | 5 | 10>('hold');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionWords, setSessionWords] = useState<{ word: string; sentence: string }[]>([]);
  const [showSentence, setShowSentence] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [phase, setPhase] = useState<Phase>('word');
  const [revealDuringPause, setRevealDuringPause] = useState(false);
  const [usedCount, setUsedCount] = useState(0);
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [rewardSent, setRewardSent] = useState(false);

  const { config: econConfig, manualQuickAwardEnabled } = useEconomy();
  const { data: pupils = [] } = usePupils();
  const activePupils = pupils.filter((p) => p.active);
  const flashRule = econConfig.integrations.tools["flash-recall"];
  const flashEconomyEnabled = econConfig.enabled && !!flashRule?.enabled && flashRule.mode !== "off";
  const canManualReward = econConfig.enabled && manualQuickAwardEnabled;

  const wordList = level === 'P3' ? P3_WORDS : P4_WORDS;
  const palette = CARD_PALETTE[currentIdx % CARD_PALETTE.length];

  useEffect(() => {
    setUsedCount(getUsedWords(level).length);
  }, [level, mode]);

  const startSession = (wordsToUse?: { word: string; sentence: string }[]) => {
    let selected: { word: string; sentence: string }[];
    if (wordsToUse) {
      selected = fisherYates(wordsToUse);
    } else {
      const used = getUsedWords(level);
      const unused = wordList.filter(w => !used.includes(w.word));
      const pool = unused.length >= count ? unused : wordList;
      if (unused.length < count) clearUsedWords(level);
      const shuffled = fisherYates(pool);
      selected = shuffled.slice(0, Math.min(count, shuffled.length));
      const newUsed = [...(unused.length >= count ? used : []), ...selected.map(w => w.word)];
      saveUsedWords(level, newUsed);
      setUsedCount(newUsed.length);
    }
    setSessionId(crypto.randomUUID());
    setRewardSent(false);
    setSessionWords(selected);
    setCurrentIdx(0);
    setShowSentence(false);
    setPhase('word');
    setRevealDuringPause(false);
    setTimerKey(k => k + 1);
    setMode('playing');
  };

  const enterPause = useCallback(() => {
    setPhase('pause');
    setRevealDuringPause(false);
    setShowSentence(false);
  }, []);

  const advance = useCallback(() => {
    if (currentIdx < sessionWords.length - 1) {
      setCurrentIdx(prev => prev + 1);
      setShowSentence(false);
      setPhase('word');
      setRevealDuringPause(false);
      setTimerKey(k => k + 1);
    } else {
      setMode('summary');
    }
  }, [currentIdx, sessionWords.length]);

  const currentEntry = sessionWords[currentIdx];
  const isLastWord = currentIdx === sessionWords.length - 1;

  useEffect(() => {
    if (mode !== "summary" || rewardSent || !flashEconomyEnabled || flashRule?.mode !== "auto_award") return;
    if (sessionWords.length === 0 || activePupils.length === 0) return;
    void emitEconomyEvent({
      toolKey: "flash-recall",
      eventType: "session_completed",
      pupilIds: activePupils.map((p) => p.id),
      amount: 1,
      attemptId: `flash-recall:${level}:${sessionId}`,
      meta: {
        sessionId,
        level,
        wordCount: sessionWords.length,
      },
    }).then(() => setRewardSent(true)).catch(() => {});
  }, [mode, rewardSent, flashEconomyEnabled, flashRule?.mode, sessionWords.length, activePupils, level, sessionId]);

  return (
    <main className="h-screen w-screen relative flex flex-col overflow-hidden bg-slate-50">
      <BackgroundBlobs />
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap');`}</style>

      {/* Header */}
      <div className="flex items-center justify-between p-5 bg-white/80 backdrop-blur shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex items-center px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-full font-bold text-slate-700 transition-all">
            <ArrowLeft className="w-5 h-5 mr-2" /> Hub
          </Link>
          <h1 className="text-3xl font-bold font-display text-slate-800">Flash & Recall</h1>
        </div>
        {mode === 'playing' && (
          <div className="flex items-center gap-3">
            <div className="h-3 w-56 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
              <motion.div className="h-full bg-indigo-500" animate={{ width: `${((currentIdx + 1) / sessionWords.length) * 100}%` }} />
            </div>
            <span className="text-base font-black text-slate-400 uppercase tracking-widest">
              {currentIdx + 1} / {sessionWords.length}
            </span>
            {flashEconomyEnabled ? (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border-2 bg-amber-100 text-amber-900 border-amber-300">
                \uD83E\uDE99 Rewards {flashRule?.mode === "auto_award" ? "Auto" : "Teacher"}
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold border-2 bg-slate-100 text-slate-400 border-slate-200">
                \uD83E\uDE99 Rewards off
              </span>
            )}
            {canManualReward && flashEconomyEnabled && flashRule?.mode === "teacher_confirm" && (
              <button
                title={rewardSent ? "Reward already sent for this session" : `Reward the class with ${econConfig.currency.symbol}`}
                onClick={() => {
                  if (rewardSent) return;
                  void emitEconomyEvent({
                    toolKey: "flash-recall",
                    eventType: "session_completed",
                    pupilIds: activePupils.map((p) => p.id),
                    amount: 1,
                    attemptId: `flash-recall:${level}:${sessionId}`,
                    meta: {
                      sessionId,
                      level,
                      wordCount: sessionWords.length,
                    },
                  }).then(() => setRewardSent(true)).catch(() => {});
                }}
                disabled={rewardSent}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-bold transition-all border-2 ${rewardSent ? "bg-green-100 text-green-700 border-green-300" : "bg-indigo-500 text-white border-indigo-600 hover:bg-indigo-600"}`}>
                {rewardSent ? "\u2713 Rewarded" : `+1 ${econConfig.currency.symbol}`}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 p-6 relative z-10 flex items-center justify-center min-h-0">
        <AnimatePresence mode="wait">

          {/* ── SETUP ── */}
          {mode === 'setup' && (
            <motion.div key="setup" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="glass-panel p-12 rounded-[3rem] w-full max-w-3xl text-center shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-5 bg-indigo-500" />
              <Star className="w-14 h-14 text-indigo-500 mx-auto mb-5" />
              <h2 className="text-5xl font-bold font-display text-slate-800 mb-2">Flash & Recall</h2>
              <p className="text-xl text-slate-500 font-semibold mb-10">Choose your level, count and timer mode.</p>

              {/* Level */}
              <div className="flex gap-4 justify-center mb-8">
                {(['P3', 'P4'] as const).map(l => {
                  const usedForLevel = l === level ? usedCount : getUsedWords(l).length;
                  const total = l === 'P3' ? P3_WORDS.length : P4_WORDS.length;
                  return (
                    <button key={l} onClick={() => setLevel(l)}
                      className={`flex-1 max-w-[200px] p-7 rounded-3xl border-4 transition-all ${level === l ? 'border-indigo-500 bg-indigo-50 shadow-xl scale-105' : 'border-slate-100 bg-white hover:border-indigo-200'}`}>
                      <span className="text-4xl font-black text-slate-800 block mb-1">{l}</span>
                      <span className="text-slate-500 font-bold uppercase tracking-widest text-sm">Common Words</span>
                      <span className="text-slate-400 font-semibold block mt-1 text-sm">{total} words</span>
                      {usedForLevel > 0 && (
                        <span className="text-xs font-bold text-indigo-400 block mt-1">{usedForLevel}/{total} used</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Count */}
              <div className="flex items-center justify-center gap-3 mb-8">
                <span className="text-lg font-bold text-slate-500 mr-2">How many?</span>
                {[5, 10, 15, 20].map(n => (
                  <button key={n} onClick={() => setCount(n)}
                    className={`w-14 h-14 rounded-2xl font-black text-2xl transition-all ${count === n ? 'bg-slate-800 text-white shadow-lg' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>
                    {n}
                  </button>
                ))}
              </div>

              {/* Timer */}
              <div className="flex items-center justify-center gap-3 mb-10">
                <span className="text-lg font-bold text-slate-500 mr-2 flex items-center gap-2"><Clock className="w-5 h-5" /> Timer:</span>
                <button onClick={() => setTimerMode('hold')}
                  className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-bold transition-all border-2 ${timerMode === 'hold' ? 'bg-slate-800 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}>
                  <Hand className="w-4 h-4" /> Hold
                </button>
                {([2, 3, 5, 10] as const).map(s => (
                  <button key={s} onClick={() => setTimerMode(s)}
                    className={`px-5 py-3 rounded-2xl font-bold transition-all border-2 ${timerMode === s ? 'bg-slate-800 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}>
                    {s}s
                  </button>
                ))}
              </div>

              <button onClick={() => startSession()}
                className="w-full py-6 bg-indigo-600 text-white rounded-[2rem] font-bold text-3xl shadow-[0_8px_0_rgb(67,56,202)] hover:-translate-y-1 hover:shadow-[0_10px_0_rgb(67,56,202)] active:translate-y-2 active:shadow-none transition-all font-display">
                GO!
              </button>

              {/* Reset pool link */}
              {usedCount > 0 && (
                <button onClick={() => { clearUsedWords(level); setUsedCount(0); }}
                  className="mt-4 text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 mx-auto transition-colors">
                  <RefreshCw className="w-3 h-3" /> Reset {level} word pool
                </button>
              )}
            </motion.div>
          )}

          {/* ── PLAYING ── */}
          {mode === 'playing' && currentEntry && (
            <AnimatePresence mode="wait">
              <motion.div key={currentIdx} initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.05, y: -20 }} transition={{ duration: 0.25 }}
                className={`w-full max-w-5xl h-full flex flex-col rounded-[3rem] shadow-2xl overflow-hidden ${palette.card} relative`}>

                {/* Accent strip */}
                <div className={`${palette.accent} h-6 w-full shrink-0`} />

                {/* Main area */}
                <div className="flex-1 flex flex-col items-center justify-center px-16 py-6 text-center min-h-0">
                  <AnimatePresence mode="wait">

                    {/* PHASE: word */}
                    {phase === 'word' && !showSentence && (
                      <motion.div key="word" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                        className="flex flex-col items-center gap-4">
                        <span className={`text-[clamp(5rem,18vw,14rem)] leading-none font-display font-bold ${palette.text} drop-shadow-sm select-none`}>
                          {currentEntry.word}
                        </span>
                        {timerMode !== 'hold' && (
                          <CountdownCircle
                            key={timerKey}
                            duration={timerMode}
                            onComplete={enterPause}
                            color={palette.text}
                          />
                        )}
                      </motion.div>
                    )}

                    {/* PHASE: pause (after countdown) */}
                    {phase === 'pause' && !showSentence && (
                      <motion.div key="pause" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                        className="flex flex-col items-center gap-6">
                        <span className="text-8xl select-none">✋</span>
                        <p className={`text-4xl font-black ${palette.text}`} style={{ fontFamily: "'Nunito', sans-serif" }}>
                          Ask a pupil to spell it!
                        </p>
                        {revealDuringPause && (
                          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                            className={`text-[clamp(3rem,10vw,8rem)] leading-none font-display font-bold ${palette.text} opacity-70 select-none`}>
                            {currentEntry.word}
                          </motion.div>
                        )}
                        <button onClick={() => setRevealDuringPause(r => !r)}
                          className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-lg bg-white/60 hover:bg-white/80 transition-all ${palette.text}`}>
                          {revealDuringPause ? <><EyeOff className="w-5 h-5" /> Hide word</> : <><Eye className="w-5 h-5" /> Reveal word</>}
                        </button>
                      </motion.div>
                    )}

                    {/* SENTENCE view (works in both phases) */}
                    {showSentence && (
                      <motion.div key="sentence" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                        className="max-w-4xl">
                        <p className={`text-5xl leading-relaxed font-semibold ${palette.text}`}
                          style={{ fontFamily: "'Nunito', sans-serif" }}>
                          <HighlightedSentence
                            sentence={currentEntry.sentence}
                            word={currentEntry.word}
                            highlightClass={palette.highlight}
                          />
                        </p>
                      </motion.div>
                    )}

                  </AnimatePresence>
                </div>

                {/* Controls */}
                <div className="bg-black/10 px-10 py-6 flex items-center justify-between shrink-0">
                  <button onClick={() => setShowSentence(s => !s)}
                    className="px-8 py-4 bg-white/70 hover:bg-white rounded-2xl font-bold text-xl transition-all shadow-sm text-slate-700">
                    {showSentence ? "Hide sentence" : "Show sentence"}
                  </button>
                  <div className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white/70">
                    {currentIdx + 1} of {sessionWords.length}
                  </div>
                  <button onClick={advance}
                    className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-bold text-xl shadow-[0_6px_0_rgba(0,0,0,0.3)] hover:-translate-y-1 hover:shadow-[0_8px_0_rgba(0,0,0,0.3)] active:translate-y-1 active:shadow-none transition-all flex items-center gap-3 font-display">
                    {isLastWord ? "Finish" : "Next Word"} <ChevronRight className="w-7 h-7" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          )}

          {/* ── SUMMARY ── */}
          {mode === 'summary' && (
            <motion.div key="summary" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="glass-panel rounded-[3rem] w-full max-w-5xl shadow-2xl relative overflow-hidden flex flex-col max-h-full">
              <div className="absolute top-0 left-0 w-full h-5 bg-indigo-500" />

              {/* Summary header */}
              <div className="px-12 pt-12 pb-6 text-center shrink-0">
                <Trophy className="w-16 h-16 text-amber-500 mx-auto mb-4" />
                <h2 className="text-5xl font-bold font-display text-slate-800 mb-2">Session Complete!</h2>
                <p className="text-xl text-slate-500 font-semibold">{sessionWords.length} word{sessionWords.length !== 1 ? 's' : ''} practised</p>
              </div>

              {/* Word grid */}
              <div className="flex-1 overflow-y-auto px-10 pb-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {sessionWords.map((entry, i) => {
                    const p = CARD_PALETTE[i % CARD_PALETTE.length];
                    return (
                      <div key={entry.word}
                        className={`${p.card} rounded-2xl p-4 border-2 ${p.border} flex flex-col gap-1.5`}>
                        <span className={`text-2xl font-black font-display ${p.text}`}>{entry.word}</span>
                        <span className="text-xs text-slate-500 leading-snug italic">{entry.sentence}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {flashEconomyEnabled && (
                <div className="px-10 pb-2">
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50/80 px-4 py-3 text-sm font-bold text-indigo-900">
                    {rewardSent
                      ? "Class reward logged for this session."
                      : flashRule?.mode === "auto_award"
                        ? "This session will reward the whole class automatically."
                        : "Teacher confirmation is available from this screen."}
                  </div>
                </div>
              )}

              {/* Summary actions */}
              <div className="px-10 py-6 flex gap-4 shrink-0 border-t border-slate-100">
                <button onClick={() => startSession(sessionWords)}
                  className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2">
                  <RotateCcw className="w-5 h-5" /> Play Again
                </button>
                {canManualReward && flashEconomyEnabled && flashRule?.mode === "teacher_confirm" && !rewardSent && (
                  <button
                    onClick={() => {
                      void emitEconomyEvent({
                        toolKey: "flash-recall",
                        eventType: "session_completed",
                        pupilIds: activePupils.map((p) => p.id),
                        amount: 1,
                        attemptId: `flash-recall:${level}:${sessionId}`,
                        meta: {
                          sessionId,
                          level,
                          wordCount: sessionWords.length,
                        },
                      }).then(() => setRewardSent(true)).catch(() => {});
                    }}
                    className="flex-1 py-4 bg-amber-400 hover:bg-amber-300 text-amber-950 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2">
                    \uD83E\uDE99 Reward class +1 {econConfig.currency.symbol}
                  </button>
                )}
                <button onClick={() => setMode('setup')}
                  className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg shadow-[0_6px_0_rgb(67,56,202)] hover:-translate-y-1 hover:shadow-[0_8px_0_rgb(67,56,202)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2 font-display">
                  <Star className="w-5 h-5" /> New Session
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </main>
  );
}
