import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Home } from "lucide-react";

/* ─── THEME ─── */
const O = {
  bg: "#120825", surface: "#1e0d3a", border: "#3d1f6e",
  accent: "#a78bfa", accentDark: "#7c3aed",
  yellow: "#fde68a", green: "#4ade80", red: "#f87171",
  blue: "#60a5fa", orange: "#fb923c", pink: "#f472b6",
  muted: "#9d8ec5", text: "#ede9fe",
};
const FONT = "'Fredoka One', cursive";

/* ─── CONTENT ─── */
const ORACY_STEMS = {
  support: [
    "I noticed ___.",
    "I think ___ because ___.",
    "An example is ___.",
    "In my own words, that means ___.",
    "Can you explain ___?",
    "I would like to add ___.",
    "I agree with that idea because ___.",
    "One step is ___.",
  ],
  core: [
    "In my own words, you are saying ___.",
    "I agree with ___ because ___.",
    "I want to add ___ because ___.",
    "A good example is ___.",
    "A question I have is ___.",
    "That links to ___ because ___.",
    "First ___, then ___, finally ___.",
    "I'm not sure yet because ___.",
  ],
  challenge: [
    "I can summarise that in one sentence: ___.",
    "I'd like to challenge one part respectfully: ___.",
    "That connects to ___; the link is ___.",
    "A stronger example would be ___.",
    "If ___ happens, then ___ might happen because ___.",
    "The clearest instruction would be ___ because ___.",
    "One assumption here is ___; the evidence is ___.",
    "My conclusion is ___, therefore ___.",
  ],
};

const LISTENING_MOVES = [
  { id: "repeat_back", label: "Repeat Back", stem: "So you're saying… ___", color: "#7c3aed" },
  { id: "summarise", label: "Summarise", stem: "In short… ___", color: "#0284c7" },
  { id: "clarify", label: "Clarify", stem: "Do you mean… ___?", color: "#16a34a" },
  { id: "question", label: "Ask a Question", stem: "My question is… ___", color: "#d97706" },
  { id: "build_on", label: "Build On It", stem: "I'd like to add… ___", color: "#be185d" },
  { id: "example", label: "Give an Example", stem: "For example… ___", color: "#0d9488" },
  { id: "connect", label: "Connect Ideas", stem: "That links to… ___ because ___", color: "#7c3aed" },
  { id: "conclude", label: "Conclude", stem: "So we think… ___ because ___", color: "#1d4ed8" },
];

const PARAPHRASE_SENTENCES = [
  "The playground was noisy after lunch.",
  "I was relieved when the problem was solved.",
  "The character felt nervous but tried to look brave.",
  "The rain was heavy, so the path became muddy.",
  "The instructions were confusing, so we asked a question.",
  "The team worked together and finished on time.",
  "The clue helped us understand what happened next.",
  "The word 'stomped' shows the character was angry.",
  "The classroom felt calm during quiet reading.",
  "We should check evidence before we assume.",
];

const QUESTION_BOSS_SCENARIOS = [
  "A new pupil joins your class tomorrow. What questions could you ask to help them feel welcome?",
  "You find a lost jumper with no name. What questions help you solve it fairly?",
  "You are reading a story and the character makes a strange choice. What questions would you ask?",
  "A science experiment didn't work. What questions help you investigate?",
  "You see litter near the school gate. What questions could you ask to find a solution?",
  "You are learning a new topic. What questions help you learn deeply?",
  "A friend seems upset. What questions could you ask kindly?",
  "You watched a short video. What questions help you check if it is true?",
  "You are given a new classroom rule. What questions help you understand it?",
  "You have a timetable problem. What questions help you work out what to do next?",
];

const BARRIER_PROMPTS = [
  "Describe a rectangle above a circle, with a small triangle to the right of the circle.",
  "Describe a big square. Inside it, put a small circle in the top-left corner.",
  "Describe three stars in a row. Under the middle star, draw a heart.",
  "Describe a house: a square with a triangle roof and a door in the middle.",
  "Describe a playground scene with a slide on the left, two trees on the right, and a bench in the middle.",
  "Describe a beach: a sun in the top-right, waves at the bottom, and a boat in the middle.",
  "Describe a classroom: board at the front, two tables, and a reading corner with a rug.",
  "Describe a simple treasure map: an X, a path, a river, and a bridge.",
  "Describe a repeating pattern: circle, square, circle, square, then continue it.",
  "Describe a pattern using colours: red, blue, blue, red, blue, blue…",
];

const CLARITY_TASKS = [
  "Give clear instructions for: sharpening a pencil safely.",
  "Give clear instructions for: tidying your tray quickly.",
  "Give clear instructions for: logging into an iPad and opening one app.",
  "Give clear instructions for: lining up for PE without pushing.",
  "Give clear instructions for: borrowing a book and returning it.",
  "Give clear instructions for: solving a disagreement with words.",
  "Give clear instructions for: using a ruler properly.",
  "Give clear instructions for: washing hands correctly.",
  "Give clear instructions for: joining a group game politely.",
  "Give clear instructions for: asking for help at the right time.",
];

const SPATIAL_VOCAB = ["left", "right", "above", "below", "next to", "between", "behind", "in front"];

const ROLES = [
  { role: "Chair", job: "Keeps turns fair. Chooses next speaker. Reminds: 'One voice at a time.'" },
  { role: "Summariser", job: "After 2–3 speakers, says one-sentence summary." },
  { role: "Questioner", job: "Asks one helpful question each round (not a trick)." },
  { role: "Connector", job: "Connects two ideas: 'That links to…'" },
  { role: "Clarity Coach", job: "Checks if ideas are clear: 'Can you say that more clearly?'" },
  { role: "Kind Communicator", job: "Models respectful tone and language." },
];

const CLARITY_RUBRIC = [
  "Clear steps (order words used)",
  "Safety / kindness mention",
  "Logical order",
  "No missing details",
];

type OracyGame = "listening" | "paraphrase" | "questionboss" | "barrier" | "clarity";

type StemLevel = "support" | "core" | "challenge";

/* ─── SHARED STEM PANEL ─── */
function StemPanel({ level, setLevel }: { level: StemLevel; setLevel: (l: StemLevel) => void }) {
  const stems = ORACY_STEMS[level];
  const idx = Math.floor(Math.random() * stems.length);
  const [shown] = useState(() => {
    const s = ORACY_STEMS[level];
    const start = Math.floor(Math.random() * (s.length - 3));
    return [start, start + 1, start + 2];
  });
  const display = ORACY_STEMS[level];
  const three = display.slice(0, 3);

  const cols: Record<StemLevel, string> = { support: O.green, core: O.accent, challenge: O.orange };

  return (
    <div style={{ borderTop: `2px solid ${O.border}`, paddingTop: 10, flexShrink: 0 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        {(["support", "core", "challenge"] as StemLevel[]).map(l => (
          <button key={l} data-testid={`tab-stems-${l}`} onClick={() => setLevel(l)}
            style={{ flex: 1, padding: "6px 0", borderRadius: 50, border: `2px solid ${level === l ? cols[l] : O.border}`, background: level === l ? cols[l] : "transparent", color: level === l ? "#000" : O.muted, fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
            {l === "support" ? "⭐ Support" : l === "core" ? "🌟 Core" : "💫 Challenge"}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {display.slice(0, 3).map((s, i) => (
          <div key={i} style={{ flex: 1, background: O.surface, border: `1px solid ${O.border}`, borderRadius: 12, padding: "8px 10px", fontFamily: FONT, fontSize: ".85rem", color: O.text, lineHeight: 1.4 }}>
            {s}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════
   A1 — LISTENING LADDER LIVE
══════════════════════════ */
function ListeningLadder() {
  const [activeMove, setActiveMove] = useState<typeof LISTENING_MOVES[0] | null>(null);
  const [usedMoves, setUsedMoves] = useState<Set<string>>(new Set());
  const [stemLevel, setStemLevel] = useState<StemLevel>("core");
  const [thinkRunning, setThinkRunning] = useState(false);
  const [thinkSecs, setThinkSecs] = useState(30);
  const thinkRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startStop() {
    if (thinkRunning) {
      clearInterval(thinkRef.current!);
      setThinkRunning(false);
    } else {
      setThinkSecs(30);
      setThinkRunning(true);
      thinkRef.current = setInterval(() => {
        setThinkSecs(s => {
          if (s <= 1) { clearInterval(thinkRef.current!); setThinkRunning(false); return 0; }
          return s - 1;
        });
      }, 1000);
    }
  }

  function reset() {
    setActiveMove(null);
    setUsedMoves(new Set());
    clearInterval(thinkRef.current!);
    setThinkRunning(false);
    setThinkSecs(30);
  }

  function pickRandom() {
    const m = LISTENING_MOVES[Math.floor(Math.random() * LISTENING_MOVES.length)];
    setActiveMove(m);
    setUsedMoves(prev => new Set(Array.from(prev).concat(m.id)));
  }

  function selectMove(m: typeof LISTENING_MOVES[0]) {
    setActiveMove(m);
    setUsedMoves(prev => new Set(Array.from(prev).concat(m.id)));
  }

  useEffect(() => () => { clearInterval(thinkRef.current!); }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {LISTENING_MOVES.map(m => (
          <button key={m.id} data-testid={`btn-move-${m.id}`} onClick={() => selectMove(m)}
            style={{ padding: "12px 8px", borderRadius: 16, border: `2px solid ${activeMove?.id === m.id ? O.yellow : m.color}`, background: activeMove?.id === m.id ? m.color : O.surface, color: "#fff", fontFamily: FONT, fontSize: "1rem", cursor: "pointer", position: "relative", transition: "all .2s" }}>
            {m.label}
            {usedMoves.has(m.id) && <span style={{ position: "absolute", top: 4, right: 6, background: O.yellow, color: "#000", borderRadius: 50, width: 18, height: 18, fontSize: ".7rem", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT }}>✓</span>}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeMove && (
          <motion.div key={activeMove.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            style={{ background: activeMove.color, borderRadius: 16, padding: "16px 20px", textAlign: "center" }}>
            <div style={{ fontFamily: FONT, fontSize: "1.1rem", color: "rgba(255,255,255,0.8)", marginBottom: 6 }}>{activeMove.label}</div>
            <div style={{ fontFamily: FONT, fontSize: "1.8rem", color: "#fff", lineHeight: 1.3 }}>{activeMove.stem}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
        <button data-testid="btn-reset-round" onClick={reset}
          style={{ padding: "8px 16px", borderRadius: 50, border: `2px solid ${O.border}`, background: "transparent", color: O.muted, fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          🔄 Reset Round
        </button>
        <button data-testid="btn-random-move" onClick={pickRandom}
          style={{ padding: "8px 16px", borderRadius: 50, border: `2px solid ${O.accent}`, background: O.accentDark, color: "#fff", fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          🎲 Random Move
        </button>
        <button data-testid="btn-think-ll" onClick={startStop}
          style={{ padding: "8px 16px", borderRadius: 50, border: `2px solid ${thinkRunning ? O.red : O.blue}`, background: thinkRunning ? "#7f1d1d" : "#1e3a5f", color: "#fff", fontFamily: FONT, fontSize: ".9rem", cursor: "pointer", minWidth: 120 }}>
          {thinkRunning ? (
            <span style={{ color: thinkSecs < 10 ? O.red : "#fff", fontFamily: FONT, fontSize: "1.2rem" }}>⏱ {thinkSecs}s</span>
          ) : "⏱ Think Time"}
        </button>
        <span style={{ fontFamily: FONT, fontSize: ".85rem", color: O.muted, marginLeft: "auto" }}>
          {usedMoves.size} / {LISTENING_MOVES.length} moves used
        </span>
      </div>

      <div style={{ flex: 1 }} />
      <StemPanel level={stemLevel} setLevel={setStemLevel} />
    </div>
  );
}

/* ═══════════════════════
   A2 — PARAPHRASE PASS
══════════════════════════ */
function ParaphrasePass() {
  const [idx, setIdx] = useState(0);
  const [paraphrase, setParaphrase] = useState("");
  const [addon, setAddon] = useState("");
  const [stemLevel, setStemLevel] = useState<StemLevel>("core");

  function reset() { setParaphrase(""); setAddon(""); }
  function next() { setIdx(i => (i + 1) % PARAPHRASE_SENTENCES.length); reset(); }
  function prev() { setIdx(i => (i - 1 + PARAPHRASE_SENTENCES.length) % PARAPHRASE_SENTENCES.length); reset(); }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <button data-testid="btn-prev-para" onClick={prev}
          style={{ padding: "6px 14px", borderRadius: 50, border: `2px solid ${O.border}`, background: "transparent", color: O.muted, fontFamily: FONT, cursor: "pointer" }}>
          ← Previous
        </button>
        <span style={{ fontFamily: FONT, fontSize: ".9rem", color: O.muted }}>{idx + 1} / {PARAPHRASE_SENTENCES.length}</span>
        <button data-testid="btn-next-para" onClick={next}
          style={{ padding: "6px 14px", borderRadius: 50, border: `2px solid ${O.accent}`, background: O.accentDark, color: "#fff", fontFamily: FONT, cursor: "pointer" }}>
          Next →
        </button>
        <button data-testid="btn-reset-para" onClick={reset}
          style={{ padding: "6px 14px", borderRadius: 50, border: `2px solid ${O.border}`, background: "transparent", color: O.muted, fontFamily: FONT, cursor: "pointer", marginLeft: "auto" }}>
          🔄 Reset
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={idx} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
          style={{ background: "#2d1a00", border: `2px solid ${O.yellow}`, borderRadius: 18, padding: "20px 24px", flexShrink: 0 }}>
          <div style={{ fontFamily: FONT, fontSize: ".9rem", color: O.yellow, marginBottom: 6 }}>ORIGINAL SENTENCE</div>
          <div style={{ fontFamily: FONT, fontSize: "1.9rem", color: "#fff", lineHeight: 1.3 }}>{PARAPHRASE_SENTENCES[idx]}</div>
        </motion.div>
      </AnimatePresence>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, flex: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontFamily: FONT, fontSize: "1rem", color: O.green }}>Class Paraphrase:</div>
          <textarea data-testid="textarea-paraphrase" value={paraphrase} onChange={e => setParaphrase(e.target.value)}
            placeholder="In my own words…"
            style={{ flex: 1, background: O.surface, border: `2px solid ${O.border}`, borderRadius: 14, padding: 14, fontFamily: FONT, fontSize: "1.2rem", color: O.text, resize: "none", outline: "none" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontFamily: FONT, fontSize: "1rem", color: O.blue }}>Add-on detail:</div>
          <textarea data-testid="textarea-addon" value={addon} onChange={e => setAddon(e.target.value)}
            placeholder="I'd also like to add…"
            style={{ flex: 1, background: O.surface, border: `2px solid ${O.border}`, borderRadius: 14, padding: 14, fontFamily: FONT, fontSize: "1.2rem", color: O.text, resize: "none", outline: "none" }} />
        </div>
      </div>

      <StemPanel level={stemLevel} setLevel={setStemLevel} />
    </div>
  );
}

/* ═══════════════════════
   A3 — QUESTION BOSS
══════════════════════════ */
type Question = { type: string; text: string; top: boolean };

function QuestionBoss() {
  const [idx, setIdx] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [stemLevel, setStemLevel] = useState<StemLevel>("core");

  const QTYPES = [
    { key: "who", label: "Who / What / Where", color: O.blue, testid: "btn-qtype-who" },
    { key: "how", label: "How / Why", color: O.green, testid: "btn-qtype-how" },
    { key: "whatif", label: "What if?", color: O.orange, testid: "btn-qtype-whatif" },
    { key: "proof", label: "How do you know?", color: O.pink, testid: "btn-qtype-proof" },
  ];

  function addQuestion(type: string) {
    if (questions.length >= 4) return;
    setQuestions(prev => [...prev, { type, text: "", top: false }]);
  }

  function setTop(i: number) {
    setQuestions(prev => prev.map((q, qi) => ({ ...q, top: qi === i })));
  }

  function updateText(i: number, text: string) {
    setQuestions(prev => prev.map((q, qi) => qi === i ? { ...q, text } : q));
  }

  function nextScenario() {
    setIdx(i => (i + 1) % QUESTION_BOSS_SCENARIOS.length);
    setQuestions([]);
  }

  const typeColor = (t: string) => QTYPES.find(q => q.key === t)?.color ?? O.accent;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}>
      <div style={{ background: O.surface, border: `2px solid ${O.accent}`, borderRadius: 18, padding: "14px 18px", flexShrink: 0 }}>
        <div style={{ fontFamily: FONT, fontSize: ".85rem", color: O.muted, marginBottom: 4 }}>SCENARIO {idx + 1}/{QUESTION_BOSS_SCENARIOS.length}</div>
        <div style={{ fontFamily: FONT, fontSize: "1.4rem", color: O.text, lineHeight: 1.35 }}>{QUESTION_BOSS_SCENARIOS[idx]}</div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", flexShrink: 0 }}>
        {QTYPES.map(qt => (
          <button key={qt.key} data-testid={qt.testid} onClick={() => addQuestion(qt.key)}
            disabled={questions.length >= 4}
            style={{ padding: "8px 14px", borderRadius: 50, border: `2px solid ${qt.color}`, background: O.surface, color: qt.color, fontFamily: FONT, fontSize: ".9rem", cursor: questions.length >= 4 ? "not-allowed" : "pointer", opacity: questions.length >= 4 ? 0.5 : 1 }}>
            + {qt.label}
          </button>
        ))}
        <button data-testid="btn-next-scenario" onClick={nextScenario}
          style={{ padding: "8px 14px", borderRadius: 50, border: `2px solid ${O.accent}`, background: O.accentDark, color: "#fff", fontFamily: FONT, fontSize: ".9rem", cursor: "pointer", marginLeft: "auto" }}>
          Next Scenario →
        </button>
        <button data-testid="btn-clear-board" onClick={() => setQuestions([])}
          style={{ padding: "8px 14px", borderRadius: 50, border: `2px solid ${O.border}`, background: "transparent", color: O.muted, fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          Clear Board
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
        <AnimatePresence>
          {questions.map((q, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
              style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ background: typeColor(q.type), color: "#fff", borderRadius: 50, padding: "2px 10px", fontFamily: FONT, fontSize: ".8rem", flexShrink: 0 }}>
                {QTYPES.find(qt => qt.key === q.type)?.label}
              </span>
              <input value={q.text} onChange={e => updateText(i, e.target.value)}
                placeholder="Type the question here…"
                style={{ flex: 1, background: q.top ? "#2d1a00" : O.surface, border: `2px solid ${q.top ? O.yellow : O.border}`, borderRadius: 12, padding: "8px 12px", fontFamily: FONT, fontSize: "1.1rem", color: O.text, outline: "none" }} />
              <button onClick={() => setTop(i)}
                style={{ padding: "6px 10px", borderRadius: 50, border: `2px solid ${q.top ? O.yellow : O.border}`, background: q.top ? "#2d1a00" : "transparent", color: q.top ? O.yellow : O.muted, fontFamily: FONT, fontSize: ".85rem", cursor: "pointer", flexShrink: 0 }}>
                ⭐ Top
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
        {questions.length === 0 && (
          <div style={{ fontFamily: FONT, fontSize: "1.1rem", color: O.muted, textAlign: "center", marginTop: 20 }}>
            Tap a question type above to add pupils' questions to the board
          </div>
        )}
      </div>

      <StemPanel level={stemLevel} setLevel={setStemLevel} />
    </div>
  );
}

/* ═══════════════════════
   A4 — BARRIER TALK
══════════════════════════ */
function BarrierTalk() {
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [timerSecs, setTimerSecs] = useState(5);
  const [countdown, setCountdown] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [stemLevel, setStemLevel] = useState<StemLevel>("support");

  function startReveal() {
    setRevealed(true);
    setCountdown(timerSecs);
    timerRef.current = setInterval(() => {
      setCountdown(c => {
        if (c === null || c <= 1) {
          clearInterval(timerRef.current!);
          setRevealed(false);
          return null;
        }
        return c - 1;
      });
    }, 1000);
  }

  function toggleReveal() {
    if (revealed) {
      clearInterval(timerRef.current!);
      setRevealed(false);
      setCountdown(null);
    } else {
      startReveal();
    }
  }

  function nextPrompt() {
    clearInterval(timerRef.current!);
    setIdx(i => (i + 1) % BARRIER_PROMPTS.length);
    setRevealed(false);
    setCountdown(null);
  }

  useEffect(() => () => clearInterval(timerRef.current!), []);

  const VOCAB_COLORS = [O.accent, O.blue, O.green, O.orange, O.pink, "#f59e0b", O.red, "#14b8a6"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
        <span style={{ fontFamily: FONT, fontSize: ".9rem", color: O.muted }}>{idx + 1} / {BARRIER_PROMPTS.length}</span>
        <div style={{ display: "flex", gap: 6, marginLeft: 8 }}>
          {[3, 5, 10].map(t => (
            <button key={t} data-testid={`btn-timer-${t}`} onClick={() => setTimerSecs(t)}
              style={{ padding: "4px 12px", borderRadius: 50, border: `2px solid ${timerSecs === t ? O.accent : O.border}`, background: timerSecs === t ? O.accentDark : "transparent", color: timerSecs === t ? "#fff" : O.muted, fontFamily: FONT, fontSize: ".85rem", cursor: "pointer" }}>
              {t}s
            </button>
          ))}
        </div>
        <button data-testid="btn-reveal-barrier" onClick={toggleReveal}
          style={{ padding: "8px 18px", borderRadius: 50, border: `2px solid ${revealed ? O.green : O.accent}`, background: revealed ? "#14532d" : O.accentDark, color: "#fff", fontFamily: FONT, fontSize: ".95rem", cursor: "pointer", marginLeft: "auto" }}>
          {revealed ? (countdown !== null ? `👁 Hiding in ${countdown}s` : "👁 Hide Prompt") : "👁 Reveal Prompt"}
        </button>
        <button data-testid="btn-next-barrier" onClick={nextPrompt}
          style={{ padding: "8px 16px", borderRadius: 50, border: `2px solid ${O.border}`, background: "transparent", color: O.muted, fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          Next →
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <AnimatePresence mode="wait">
          {revealed ? (
            <motion.div key="prompt" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              style={{ background: O.surface, border: `3px solid ${O.accent}`, borderRadius: 24, padding: "32px 40px", maxWidth: 700, textAlign: "center" }}>
              <div style={{ fontFamily: FONT, fontSize: "2rem", color: O.text, lineHeight: 1.4 }}>
                {BARRIER_PROMPTS[idx]}
              </div>
            </motion.div>
          ) : (
            <motion.div key="hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ background: O.surface, border: `3px dashed ${O.border}`, borderRadius: 24, padding: "40px 60px", textAlign: "center" }}>
              <div style={{ fontFamily: FONT, fontSize: "1.5rem", color: O.muted }}>Prompt hidden — tap Reveal to show</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", flexShrink: 0 }}>
        {SPATIAL_VOCAB.map((w, i) => (
          <span key={w} style={{ background: VOCAB_COLORS[i % VOCAB_COLORS.length], color: "#fff", borderRadius: 50, padding: "6px 16px", fontFamily: FONT, fontSize: "1rem", fontWeight: 900 }}>
            {w}
          </span>
        ))}
      </div>

      <StemPanel level={stemLevel} setLevel={setStemLevel} />
    </div>
  );
}

/* ═══════════════════════
   A5 — CLARITY CHALLENGE
══════════════════════════ */
function ClarityChallenge() {
  const [taskIdx, setTaskIdx] = useState(0);
  const [stars, setStars] = useState([0, 0, 0, 0]);
  const [stemLevel, setStemLevel] = useState<StemLevel>("core");

  const total = stars.reduce((a, b) => a + b, 0);
  const maxScore = 12;
  const pct = (total / maxScore) * 100;
  const scoreLabel = total <= 3 ? "Poor" : total <= 6 ? "Developing" : total <= 9 ? "Clear" : "Excellent!";
  const scoreColor = total <= 3 ? O.red : total <= 6 ? O.orange : total <= 9 ? O.blue : O.green;

  function setStar(ci: number, val: number) {
    setStars(prev => prev.map((s, i) => i === ci ? val : s));
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
        <span style={{ fontFamily: FONT, fontSize: ".9rem", color: O.muted }}>Task {taskIdx + 1}/{CLARITY_TASKS.length}</span>
        <button data-testid="btn-next-task-cc" onClick={() => { setTaskIdx(i => (i + 1) % CLARITY_TASKS.length); setStars([0, 0, 0, 0]); }}
          style={{ padding: "6px 16px", borderRadius: 50, border: `2px solid ${O.accent}`, background: O.accentDark, color: "#fff", fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          Next Task →
        </button>
        <button data-testid="btn-reset-rubric" onClick={() => setStars([0, 0, 0, 0])}
          style={{ padding: "6px 14px", borderRadius: 50, border: `2px solid ${O.border}`, background: "transparent", color: O.muted, fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          🔄 Reset
        </button>
      </div>

      <div style={{ background: O.surface, border: `2px solid ${O.accent}`, borderRadius: 18, padding: "14px 18px", flexShrink: 0 }}>
        <div style={{ fontFamily: FONT, fontSize: "1.5rem", color: O.text, lineHeight: 1.35 }}>{CLARITY_TASKS[taskIdx]}</div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
        {CLARITY_RUBRIC.map((crit, ci) => (
          <div key={ci} style={{ display: "flex", alignItems: "center", gap: 12, background: O.surface, borderRadius: 14, padding: "10px 14px" }}>
            <div style={{ fontFamily: FONT, fontSize: "1rem", color: O.text, flex: 1 }}>{crit}</div>
            <div style={{ display: "flex", gap: 6 }}>
              {[0, 1, 2, 3].map(s => (
                <button key={s} data-testid={`btn-rubric-${ci}-${s}`} onClick={() => setStar(ci, s)}
                  style={{ width: 36, height: 36, borderRadius: 50, border: `2px solid ${stars[ci] >= s && s > 0 ? O.yellow : O.border}`, background: stars[ci] >= s && s > 0 ? "#2d1a00" : "transparent", color: stars[ci] >= s && s > 0 ? O.yellow : O.muted, fontFamily: FONT, fontSize: "1.1rem", cursor: "pointer" }}>
                  {s === 0 ? "✕" : "★"}
                </button>
              ))}
            </div>
            <span style={{ fontFamily: FONT, fontSize: "1rem", color: O.yellow, minWidth: 20, textAlign: "center" }}>{stars[ci]}</span>
          </div>
        ))}
      </div>

      <div style={{ flexShrink: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <span style={{ fontFamily: FONT, fontSize: "1rem", color: O.muted }}>Clarity Score: {total} / {maxScore}</span>
          <motion.span key={scoreLabel} initial={{ scale: 0.8 }} animate={{ scale: 1 }}
            style={{ fontFamily: FONT, fontSize: "1.2rem", color: scoreColor }}>{scoreLabel}</motion.span>
        </div>
        <div style={{ background: O.surface, borderRadius: 50, height: 16, overflow: "hidden" }}>
          <motion.div animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 200 }}
            style={{ height: "100%", background: scoreColor, borderRadius: 50 }} />
        </div>
      </div>

      <StemPanel level={stemLevel} setLevel={setStemLevel} />
    </div>
  );
}

/* ═══════════════════════════
   MAIN ORACY HUB
═══════════════════════════ */
const GAMES = [
  { id: "listening" as OracyGame, emoji: "👂", title: "Listening Ladder Live", desc: "Move buttons, stems, think timer — whole-class active listening", color: "#7c3aed" },
  { id: "paraphrase" as OracyGame, emoji: "🔁", title: "Paraphrase Pass", desc: "Show a sentence — class paraphrases and adds detail", color: "#0284c7" },
  { id: "questionboss" as OracyGame, emoji: "❓", title: "Question Boss", desc: "Pupils generate great questions for a scenario", color: "#d97706" },
  { id: "barrier" as OracyGame, emoji: "🗺", title: "Barrier Talk", desc: "Timed describe-and-draw prompts with spatial vocab strip", color: "#16a34a" },
  { id: "clarity" as OracyGame, emoji: "📋", title: "Clarity Challenge", desc: "Rate instructions on a live rubric meter", color: "#be185d" },
];

export default function OracyHub() {
  const [, setLocation] = useLocation();
  const [activeGame, setActiveGame] = useState<OracyGame | null>(null);

  const current = GAMES.find(g => g.id === activeGame);

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", background: O.bg, color: O.text, fontFamily: "Nunito,sans-serif", display: "flex", flexDirection: "column" }}>
      <header style={{ background: O.surface, borderBottom: `2px solid ${O.border}`, padding: "10px 20px", display: "flex", alignItems: "center", gap: 16, flexShrink: 0 }}>
        <button onClick={() => activeGame ? setActiveGame(null) : setLocation("/")} data-testid="btn-back-oracy"
          style={{ background: "none", border: "none", color: O.text, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
          <Home size={22} />
        </button>
        <h1 style={{ fontFamily: FONT, fontSize: "1.8rem", color: O.accent, margin: 0 }}>
          {activeGame ? `🗣 ${current?.title}` : "🗣 Speaking & Listening"}
        </h1>
        {activeGame && (
          <button onClick={() => setActiveGame(null)}
            style={{ marginLeft: "auto", padding: "6px 16px", borderRadius: 50, border: `2px solid ${O.border}`, background: "transparent", color: O.muted, fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
            ← All Games
          </button>
        )}
      </header>

      <main style={{ flex: 1, minHeight: 0, padding: 20, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {!activeGame ? (
          <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center" }}>
            <div style={{ fontFamily: FONT, fontSize: "1.1rem", color: O.muted, textAlign: "center", marginBottom: 20 }}>
              Choose a speaking & listening activity
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16, maxWidth: 1200, margin: "0 auto", width: "100%" }}>
              {GAMES.map(g => (
                <button key={g.id} onClick={() => setActiveGame(g.id)} data-testid={`btn-game-${g.id}`}
                  style={{ background: O.surface, border: `2px solid ${O.border}`, borderRadius: 20, padding: "24px 16px", cursor: "pointer", transition: "all .2s", display: "flex", flexDirection: "column", alignItems: "center", gap: 12, minHeight: 160 }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = g.color; (e.currentTarget as HTMLElement).style.transform = "translateY(-4px)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = O.border; (e.currentTarget as HTMLElement).style.transform = "translateY(0)"; }}>
                  <span style={{ fontSize: "3rem" }}>{g.emoji}</span>
                  <span style={{ fontFamily: FONT, fontSize: "1.1rem", color: "#fff", textAlign: "center", lineHeight: 1.2 }}>{g.title}</span>
                  <span style={{ fontFamily: "Nunito,sans-serif", fontSize: ".8rem", color: O.muted, textAlign: "center" }}>{g.desc}</span>
                </button>
              ))}
            </div>
            <div style={{ marginTop: 24, display: "flex", justifyContent: "center" }}>
              <div style={{ background: O.surface, border: `1px solid ${O.border}`, borderRadius: 16, padding: "12px 20px" }}>
                <div style={{ fontFamily: FONT, fontSize: "1rem", color: O.accent, marginBottom: 8 }}>Classroom Roles</div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {ROLES.map(r => (
                    <span key={r.role} style={{ background: O.bg, border: `1px solid ${O.border}`, borderRadius: 50, padding: "4px 12px", fontFamily: FONT, fontSize: ".8rem", color: O.text }} title={r.job}>
                      {r.role}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            {activeGame === "listening" && <ListeningLadder />}
            {activeGame === "paraphrase" && <ParaphrasePass />}
            {activeGame === "questionboss" && <QuestionBoss />}
            {activeGame === "barrier" && <BarrierTalk />}
            {activeGame === "clarity" && <ClarityChallenge />}
          </div>
        )}
      </main>
    </div>
  );
}
