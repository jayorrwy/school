import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest } from "@/lib/queryClient";
import { AdaptiveEngine } from "@/modules/literacy/adaptive";
import {
  PACK_DEFS, CONFIDENCE_OPTIONS, CHOICE_COLOURS,
  BADGE_DEFS, ENCOURAGE_MSGS, LEVEL_CONFIG, AREA_CONFIG, SKILL_TAG_LABELS,
} from "@/modules/literacy/constants";
import type { LiteracyQuestion, DifficultyLevel, DifficultyMode, ConfidenceLevel } from "@/modules/literacy/types";
import type { Pupil } from "@shared/schema";

// ── Pupil tile colours ─────────────────────────────────────────────────────
const TILE_GRADIENTS = [
  "from-violet-500 to-purple-700", "from-rose-400 to-pink-600",
  "from-sky-400 to-blue-600",      "from-emerald-400 to-green-600",
  "from-amber-400 to-orange-500",  "from-fuchsia-400 to-purple-600",
  "from-teal-400 to-cyan-600",     "from-red-400 to-rose-600",
];
const tileGradient = (id: string) => TILE_GRADIENTS[id.charCodeAt(0) % TILE_GRADIENTS.length];

type Screen = "names" | "pack" | "mode" | "test" | "results";

const RECENT_KEY = "literacy_recent";
const getRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; } };
const addRecent  = (id: string) => { const r = [id, ...getRecent().filter((x) => x !== id)].slice(0, 3); localStorage.setItem(RECENT_KEY, JSON.stringify(r)); };

type FeedbackState = { correct: boolean; correctAnswer: string; shown: boolean } | null;

export default function LiteracyCheckIn() {
  const [, setLocation] = useLocation();

  // ── Navigation state ───────────────────────────────────────────────────
  const [screen, setScreen]       = useState<Screen>("names");
  const [pupil,  setPupil]        = useState<Pupil | null>(null);
  const [packId, setPackId]       = useState("PACK1_SPELLING_GRAMMAR");
  const [mode,   setMode]         = useState<DifficultyMode | null>(null);
  const [fixedLevel, setFixedLevel] = useState<DifficultyLevel>("Core");

  // ── Name grid ──────────────────────────────────────────────────────────
  const [search, setSearch]       = useState("");
  const recent                    = getRecent();

  // ── Test runner ────────────────────────────────────────────────────────
  const engineRef                = useRef<AdaptiveEngine | null>(null);
  const sessionIdRef             = useRef<string | null>(null);
  const startTimeRef             = useRef<number>(0);
  const [currentQ, setCurrentQ]  = useState<LiteracyQuestion | null>(null);
  const [shortInput, setShortInput] = useState("");
  const [feedback, setFeedback]  = useState<FeedbackState>(null);
  const [pendingConf, setPendingConf] = useState(false);
  const [levelToast, setLevelToast] = useState<string | null>(null);
  const [hintShown,  setHintShown]  = useState(false);
  const [streak, setStreak]      = useState(0);
  const [stars,  setStars]       = useState(0);
  const inputRef                 = useRef<HTMLInputElement>(null);

  // ── Results ────────────────────────────────────────────────────────────
  const [resultData, setResultData] = useState<{
    correct: number; total: number; maxStreak: number; areaBreakdown: Record<string, { correct: number; total: number }>;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  // ── Questions query (fired when entering test) ─────────────────────────
  const questionsUrl = `/api/literacy/questions?packId=${packId}`;
  const { data: questionPool, refetch: fetchQuestions, isFetching: loadingQ } = useQuery<LiteracyQuestion[]>({
    queryKey: [questionsUrl],
    enabled: false,
  });

  // ── Create session ─────────────────────────────────────────────────────
  const createSessionMut = useMutation({
    mutationFn: async (data: { pupilId: string; packId: string; difficultyMode: string; startingLevel: string }) => {
      const res = await apiRequest("POST", "/api/literacy/sessions", data);
      return res.json() as Promise<{ id: string }>;
    },
  });

  // ── Pupils ─────────────────────────────────────────────────────────────
  const { data: pupils = [] } = useQuery<Pupil[]>({ queryKey: ["/api/pupils"] });

  // ── Start test: fetch questions → create session → init engine ─────────
  const startTest = useCallback(async () => {
    if (!pupil || !mode) return;
    const res = await fetchQuestions();
    const pool = res.data ?? [];
    if (!pool.length) return;

    const effectiveLevel = mode === "Fixed" ? fixedLevel : "Core";
    const session = await createSessionMut.mutateAsync({ pupilId: pupil.id, packId, difficultyMode: mode, startingLevel: effectiveLevel });
    sessionIdRef.current = session.id;

    const engine = new AdaptiveEngine(pool, mode, effectiveLevel);
    engineRef.current = engine;
    setStreak(0); setStars(0);
    const q = engine.nextQuestion();
    setCurrentQ(q);
    setShortInput(""); setFeedback(null); setPendingConf(false); setHintShown(false);
    startTimeRef.current = Date.now();
    setScreen("test");
  }, [pupil, mode, fixedLevel, packId, fetchQuestions, createSessionMut]);

  // ── Submit answer ──────────────────────────────────────────────────────
  const submitAnswer = useCallback((givenAnswer: string) => {
    if (!engineRef.current || !currentQ || feedback) return;
    const timeMs = Date.now() - startTimeRef.current;

    const accepted = [currentQ.answer, ...(currentQ.acceptedAnswers ?? [])].map((a) => a.toLowerCase().trim());
    const isCorrect = accepted.includes(givenAnswer.toLowerCase().trim());

    setFeedback({ correct: isCorrect, correctAnswer: currentQ.answer, shown: true });
    if (isCorrect) setStars((s) => s + 5);
    setPendingConf(true);
    startTimeRef.current = Date.now();

    // Pre-record, confidence will be committed in recordWithConfidence
    const q = currentQ;
    engineRef.current["_pendingAnswer"] = { q, givenAnswer, isCorrect, timeMs };
  }, [currentQ, feedback]);

  const recordWithConfidence = useCallback((conf: ConfidenceLevel) => {
    const engine = engineRef.current;
    if (!engine) return;
    const pending = (engine as any)["_pendingAnswer"] as { q: LiteracyQuestion; givenAnswer: string; isCorrect: boolean; timeMs: number };
    if (!pending) return;

    const { levelChange } = engine.recordAnswer(pending.q, pending.givenAnswer, pending.isCorrect, conf, pending.timeMs);
    setStreak(engine.getCurrentStreak());

    if (levelChange) {
      setLevelToast(levelChange);
      setTimeout(() => setLevelToast(null), 2500);
    }

    setPendingConf(false);
    delete (engine as any)["_pendingAnswer"];

    setTimeout(() => {
      setFeedback(null);
      setHintShown(false);
      setShortInput("");
      if (engine.isComplete()) {
        finishSession();
        return;
      }
      const next = engine.nextQuestion();
      setCurrentQ(next);
      startTimeRef.current = Date.now();
      if (!next) finishSession();
    }, 400);
  }, []);

  const finishSession = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const { correct, total } = engine.getScore();
    setResultData({ correct, total, maxStreak: engine.getMaxStreak(), areaBreakdown: engine.getAreaBreakdown() });
    setScreen("results");
  }, []);

  // ── Save results to DB ─────────────────────────────────────────────────
  const saveResults = useCallback(async () => {
    const engine = engineRef.current;
    const sid = sessionIdRef.current;
    if (!engine || !sid || !pupil) return;
    setSaving(true);
    try {
      const responses = engine.getResponses();
      const { correct, total } = engine.getScore();
      await apiRequest("PATCH", `/api/literacy/sessions/${sid}`, { totalQuestions: total, correctCount: correct });
      await apiRequest("POST", "/api/literacy/responses", {
        sessionId: sid, pupilId: pupil.id,
        responses: responses.map((r) => ({
          questionId: r.questionId, givenAnswer: r.givenAnswer, isCorrect: r.isCorrect,
          confidence: r.confidence, timeMs: r.timeMs, difficultyLevel: r.difficultyLevel, isProbe: r.isProbe,
        })),
      });
      addRecent(pupil.id);
    } finally {
      setSaving(false);
      resetAll();
    }
  }, [pupil]);

  const resetAll = () => {
    engineRef.current = null; sessionIdRef.current = null;
    setPupil(null); setMode(null); setCurrentQ(null); setFeedback(null);
    setResultData(null); setStreak(0); setStars(0); setSearch("");
    setScreen("names");
  };

  // ── Autofocus short-answer input ───────────────────────────────────────
  useEffect(() => {
    if (screen === "test" && currentQ?.type === "short" && !feedback) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [screen, currentQ, feedback]);

  // ── Keyboard (short answer) ───────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && shortInput.trim() && !feedback) submitAnswer(shortInput.trim());
  };

  // ── Filtered pupils ────────────────────────────────────────────────────
  const filtered = pupils.filter((p) => p.firstName.toLowerCase().includes(search.toLowerCase()));
  const recentPupils = recent.map((id) => pupils.find((p) => p.id === id)).filter(Boolean) as Pupil[];

  // ── Badges calc ────────────────────────────────────────────────────────
  const calcBadges = () => {
    if (!resultData) return [];
    const { correct, total, maxStreak, areaBreakdown } = resultData;
    const totalPct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const spellingData = areaBreakdown["Spelling-Phonics"] ?? { correct: 0, total: 0 };
    const grammarData  = areaBreakdown["Grammar-Punctuation"] ?? { correct: 0, total: 0 };
    const spellingPct  = spellingData.total > 0 ? Math.round((spellingData.correct / spellingData.total) * 100) : 0;
    const grammarPct   = grammarData.total  > 0 ? Math.round((grammarData.correct  / grammarData.total)  * 100) : 0;
    const sureCorrect  = engineRef.current?.getResponses().filter((r) => r.confidence === "sure" && r.isCorrect).length ?? 0;
    return BADGE_DEFS.filter((b) => b.check({ maxStreak, spellingPct, grammarPct, totalPct, total, sureCorrect }));
  };

  const progressPct = engineRef.current
    ? Math.round((engineRef.current.getTotalAnswered() / 20) * 100)
    : 0;
  const encourage = ENCOURAGE_MSGS[Math.floor(Math.random() * ENCOURAGE_MSGS.length)];

  // ─────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────
  return (
    <div className="h-screen w-screen overflow-hidden bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex flex-col font-body">
      <AnimatePresence mode="wait">

        {/* ── SCREEN 1: NAME GRID ─────────────────────────────────────── */}
        {screen === "names" && (
          <motion.div key="names" className="flex flex-col h-full"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.97 }}>

            <div className="shrink-0 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 px-5 py-3 flex items-center gap-3 shadow-xl">
              <span className="text-3xl">📚</span>
              <div className="flex-1">
                <h1 className="font-display text-2xl text-white drop-shadow">Literacy Check-In</h1>
                <p className="text-purple-100 text-sm font-semibold">Tap your name to start</p>
              </div>
              <button
                data-testid="btn-teacher-link"
                onClick={() => setLocation("/literacy-dashboard")}
                className="text-xs text-white/60 hover:text-white transition-colors px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20"
              >
                Teacher →
              </button>
            </div>

            <div className="shrink-0 px-4 pt-3 pb-1">
              <input
                type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="🔍 Search name..."
                data-testid="input-search"
                className="w-full rounded-xl bg-white/10 border border-white/20 px-4 py-2 text-white placeholder-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>

            {recentPupils.length > 0 && !search && (
              <div className="shrink-0 px-4 pt-1 pb-0">
                <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mb-1">Recent</p>
                <div className="flex gap-2">
                  {recentPupils.map((p) => (
                    <button key={p.id}
                      data-testid={`btn-recent-${p.id}`}
                      onClick={() => { setPupil(p); setScreen("pack"); }}
                      className={`rounded-xl bg-gradient-to-br ${tileGradient(p.id)} px-4 py-2 text-white text-sm font-display shadow-md hover:scale-105 transition-transform`}
                    >
                      {p.firstName}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex-1 overflow-hidden px-4 pt-2 pb-3">
              <div className="grid grid-cols-4 gap-2 h-full content-start">
                {filtered.map((p) => (
                  <button key={p.id}
                    data-testid={`btn-pupil-${p.id}`}
                    onClick={() => { setPupil(p); setScreen("pack"); }}
                    className={`rounded-2xl bg-gradient-to-br ${tileGradient(p.id)} flex items-center justify-center font-display text-white text-lg shadow-lg hover:scale-105 hover:shadow-xl transition-all duration-150 min-h-[64px]`}
                  >
                    {p.firstName}
                  </button>
                ))}
                {filtered.length === 0 && (
                  <div className="col-span-4 flex items-center justify-center text-white/40 text-sm py-8">
                    No names match "{search}"
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── SCREEN 2: PACK SELECTION ─────────────────────────────────── */}
        {screen === "pack" && (
          <motion.div key="pack" className="flex flex-col h-full"
            initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }}>

            <div className="shrink-0 bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-4 flex items-center gap-3">
              <button onClick={() => setScreen("names")} className="text-white/70 hover:text-white transition-colors" data-testid="btn-back-pack">
                ← Back
              </button>
              <div className="flex-1 text-center">
                <p className="text-white/70 text-sm">Signed in as</p>
                <h2 className="font-display text-xl text-white">{pupil?.firstName} 👋</h2>
              </div>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6">
              <h2 className="font-display text-3xl text-white drop-shadow">Which check-in? 📝</h2>
              <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
                {PACK_DEFS.map((pack) => (
                  <button key={pack.id}
                    data-testid={`btn-pack-${pack.id}`}
                    onClick={() => { if (!pack.active) return; setPackId(pack.id); setScreen("mode"); }}
                    disabled={!pack.active}
                    className={`relative rounded-3xl p-5 text-left border-2 transition-all duration-200 overflow-hidden
                      ${pack.active
                        ? `bg-gradient-to-br ${pack.gradient} border-white/20 shadow-xl hover:scale-105 hover:shadow-2xl cursor-pointer`
                        : "bg-white/5 border-white/10 opacity-50 cursor-not-allowed"
                      }`}
                  >
                    {!pack.active && (
                      <span className="absolute top-2 right-2 text-[9px] bg-white/20 text-white px-2 py-0.5 rounded-full font-bold">Coming soon</span>
                    )}
                    <div className="text-4xl mb-2">{pack.emoji}</div>
                    <h3 className="font-display text-white text-lg leading-tight">{pack.name}</h3>
                    <p className="text-white/70 text-xs mt-1">{pack.description}</p>
                    <p className="text-white/50 text-xs mt-2">⏱ {pack.time}</p>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ── SCREEN 3: DIFFICULTY MODE ─────────────────────────────────── */}
        {screen === "mode" && (
          <motion.div key="mode" className="flex flex-col h-full"
            initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }}>

            <div className="shrink-0 bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-4 flex items-center gap-3">
              <button onClick={() => setScreen("pack")} className="text-white/70 hover:text-white transition-colors" data-testid="btn-back-mode">
                ← Back
              </button>
              <h2 className="flex-1 text-center font-display text-xl text-white">{pupil?.firstName} · Spelling + Grammar</h2>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center px-6 gap-6">
              <h2 className="font-display text-3xl text-white drop-shadow text-center">How do you want to work today?</h2>

              <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
                <button
                  data-testid="btn-mode-adaptive"
                  onClick={() => setMode("Adaptive")}
                  className={`relative rounded-3xl p-6 text-left border-2 transition-all duration-200
                    ${mode === "Adaptive" ? "bg-green-600 border-green-400 scale-105 shadow-2xl" : "bg-white/10 border-white/20 hover:bg-white/15 hover:scale-102"}`}
                >
                  <div className="absolute top-3 right-3 bg-green-400 text-green-900 text-[9px] font-black px-2 py-0.5 rounded-full">RECOMMENDED</div>
                  <div className="text-4xl mb-2">🎯</div>
                  <h3 className="font-display text-white text-xl">Adaptive</h3>
                  <p className="text-white/70 text-sm mt-1">Starts at Core and adjusts to your answers</p>
                </button>

                <div className={`rounded-3xl p-6 text-left border-2 transition-all duration-200 cursor-pointer
                  ${mode === "Fixed" ? "bg-blue-600/50 border-blue-400" : "bg-white/10 border-white/20 hover:bg-white/15"}`}
                  onClick={() => setMode("Fixed")}
                  data-testid="btn-mode-fixed"
                >
                  <div className="text-4xl mb-2">🎚️</div>
                  <h3 className="font-display text-white text-xl">Choose your level</h3>
                  <p className="text-white/70 text-sm mt-1 mb-3">Pick where to start</p>
                  <div className="flex gap-2">
                    {(["Support", "Core", "Challenge"] as DifficultyLevel[]).map((lvl) => (
                      <button key={lvl}
                        data-testid={`btn-level-${lvl}`}
                        onClick={(e) => { e.stopPropagation(); setMode("Fixed"); setFixedLevel(lvl); }}
                        className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all
                          ${mode === "Fixed" && fixedLevel === lvl
                            ? "text-white shadow-lg scale-105"
                            : "bg-white/10 text-white/70 hover:bg-white/20"
                          }`}
                        style={mode === "Fixed" && fixedLevel === lvl ? { backgroundColor: LEVEL_CONFIG[lvl].colour } : {}}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                data-testid="btn-start"
                onClick={startTest}
                disabled={!mode || loadingQ}
                className="bg-gradient-to-r from-yellow-400 to-orange-500 text-slate-900 font-display text-xl px-10 py-4 rounded-2xl shadow-xl disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105 transition-transform"
              >
                {loadingQ ? "Loading questions..." : "Let's go! 🚀"}
              </button>
            </div>
          </motion.div>
        )}

        {/* ── SCREEN 4: TEST RUNNER ─────────────────────────────────────── */}
        {screen === "test" && currentQ && (
          <motion.div key="test" className="flex flex-col h-full"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>

            {/* Top bar */}
            <div className="shrink-0 bg-black/30 backdrop-blur-sm px-4 py-2 flex items-center gap-3">
              <button onClick={() => { if (confirm("Leave the test?")) resetAll(); }}
                className="text-white/50 hover:text-white text-sm transition-colors" data-testid="btn-quit">
                ✕
              </button>
              <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-orange-400 transition-all duration-500"
                  style={{ width: `${progressPct}%` }} />
              </div>
              <span className="text-white/70 text-xs font-bold tabular-nums">
                {engineRef.current?.getTotalAnswered() ?? 0}/20
              </span>
              <span className="text-orange-400 text-sm font-bold">🔥{streak}</span>
              <span className="text-yellow-400 text-sm font-bold">⭐{stars}</span>
            </div>

            {/* Skill banner */}
            <div className="shrink-0 px-4 py-1.5 flex items-center gap-2">
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">Round:</span>
              <span className="text-white/80 text-xs font-bold">{SKILL_TAG_LABELS[currentQ.skillTag] ?? currentQ.skillTag}</span>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold" style={{
                backgroundColor: AREA_CONFIG[currentQ.area]?.light ?? "#e5e7eb",
                color: AREA_CONFIG[currentQ.area]?.textDark ?? "#1f2937",
              }}>
                {AREA_CONFIG[currentQ.area]?.emoji} {currentQ.area}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold ml-auto"
                style={{ backgroundColor: LEVEL_CONFIG[currentQ.difficultyLevel]?.bg, color: LEVEL_CONFIG[currentQ.difficultyLevel]?.colour }}>
                {LEVEL_CONFIG[currentQ.difficultyLevel]?.emoji} {currentQ.difficultyLevel}
              </span>
            </div>

            {/* Prompt */}
            <div className="flex-1 flex flex-col px-6 pb-2 overflow-hidden min-h-0">
              <div className="flex-1 flex items-center justify-center">
                <p className="font-display text-white text-center text-2xl leading-snug drop-shadow max-w-2xl">
                  {currentQ.prompt}
                </p>
              </div>

              {/* MCQ choices */}
              {currentQ.type === "mcq" && currentQ.choices && !pendingConf && (
                <div className="shrink-0 grid grid-cols-2 gap-3 mb-2">
                  {currentQ.choices.slice(0, 4).map((choice, i) => (
                    <button key={i}
                      data-testid={`btn-choice-${i}`}
                      onClick={() => submitAnswer(choice)}
                      disabled={!!feedback}
                      className="rounded-2xl font-display text-lg py-5 px-4 text-center transition-all duration-150 hover:scale-105 hover:shadow-xl disabled:cursor-not-allowed"
                      style={{
                        backgroundColor: CHOICE_COLOURS[i].bg,
                        border: `2px solid ${CHOICE_COLOURS[i].border}`,
                        color: CHOICE_COLOURS[i].text,
                      }}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              )}

              {/* Short answer */}
              {currentQ.type === "short" && !pendingConf && (
                <div className="shrink-0 flex flex-col items-center gap-3 mb-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={shortInput}
                    onChange={(e) => setShortInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={!!feedback}
                    placeholder="Type your answer..."
                    data-testid="input-answer"
                    className="w-full max-w-md rounded-2xl border-2 border-white/30 bg-white/10 text-white placeholder-white/30 font-display text-xl text-center py-4 px-6 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
                  />
                  <button
                    data-testid="btn-check"
                    onClick={() => submitAnswer(shortInput.trim())}
                    disabled={!shortInput.trim() || !!feedback}
                    className="bg-gradient-to-r from-yellow-400 to-orange-400 text-slate-900 font-display text-lg px-8 py-3 rounded-2xl disabled:opacity-30 hover:scale-105 transition-transform shadow-lg"
                  >
                    Check ✓
                  </button>
                </div>
              )}

              {/* Confidence selector */}
              {pendingConf && (
                <div className="shrink-0 mb-2">
                  <p className="text-center text-white/70 text-sm font-bold mb-3">How sure were you?</p>
                  <div className="flex gap-3 justify-center">
                    {CONFIDENCE_OPTIONS.map((opt) => (
                      <button key={opt.key}
                        data-testid={`btn-conf-${opt.key}`}
                        onClick={() => recordWithConfidence(opt.key as ConfidenceLevel)}
                        className="flex-1 max-w-[140px] rounded-2xl py-4 flex flex-col items-center gap-1 font-bold text-sm border-2 border-white/20 transition-all hover:scale-105 hover:shadow-xl"
                        style={{ backgroundColor: opt.colour + "22", color: opt.colour }}
                      >
                        <span className="text-3xl">{opt.emoji}</span>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Hint */}
              {currentQ.hint && !feedback && !pendingConf && (
                <div className="shrink-0 flex justify-end">
                  <button
                    data-testid="btn-hint"
                    onClick={() => setHintShown(true)}
                    className="text-xs text-yellow-400/70 hover:text-yellow-400 transition-colors flex items-center gap-1"
                  >
                    💡 Hint
                  </button>
                </div>
              )}
              {hintShown && currentQ.hint && (
                <div className="shrink-0 bg-yellow-400/10 border border-yellow-400/30 rounded-xl px-4 py-2 text-yellow-200 text-sm text-center">
                  💡 {currentQ.hint}
                </div>
              )}
            </div>

            {/* Feedback overlay */}
            <AnimatePresence>
              {feedback && (
                <motion.div
                  key="feedback"
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="absolute bottom-0 left-0 right-0 rounded-t-3xl px-6 py-4 shadow-2xl"
                  style={{
                    backgroundColor: feedback.correct ? "#166534" : "#92400e",
                    borderTop: `3px solid ${feedback.correct ? "#4ade80" : "#fbbf24"}`,
                  }}
                >
                  <p className="font-display text-white text-xl text-center">
                    {feedback.correct ? "Correct! ✅" : `Not quite — the answer was: ${feedback.correctAnswer}`}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Level toast */}
            <AnimatePresence>
              {levelToast && (
                <motion.div
                  key="toast"
                  initial={{ y: -60, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -60, opacity: 0 }}
                  className="absolute top-16 left-1/2 -translate-x-1/2 bg-purple-600 text-white font-bold text-sm px-5 py-2.5 rounded-full shadow-xl z-50 whitespace-nowrap"
                >
                  {levelToast}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* ── SCREEN 5: RESULTS ─────────────────────────────────────────── */}
        {screen === "results" && resultData && (
          <motion.div key="results" className="flex flex-col h-full items-center justify-center px-6"
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>

            {/* Confetti */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {Array.from({ length: 30 }).map((_, i) => (
                <motion.div key={i}
                  className="absolute rounded-full"
                  style={{
                    width: 8, height: 8,
                    left: `${Math.random() * 100}%`,
                    backgroundColor: ["#fbbf24","#4ade80","#a78bfa","#f472b6","#38bdf8"][i % 5],
                  }}
                  initial={{ y: -20, opacity: 1 }}
                  animate={{ y: "110vh", opacity: 0, rotate: Math.random() * 360 }}
                  transition={{ duration: 2.5 + Math.random() * 2, delay: Math.random() * 0.8, ease: "linear" }}
                />
              ))}
            </div>

            <div className="relative z-10 flex flex-col items-center gap-5 max-w-lg w-full text-center">
              <h1 className="font-display text-5xl text-white drop-shadow-xl">🎉 Well done, {pupil?.firstName}!</h1>

              <div className="bg-white/10 backdrop-blur-sm rounded-3xl px-8 py-5 border border-white/20 w-full">
                <p className="font-display text-4xl text-yellow-400">
                  ⭐ {resultData.correct} / {resultData.total}
                </p>
                <p className="text-white/60 text-sm mt-1">questions correct</p>

                <div className="flex gap-3 justify-center mt-4">
                  {Object.entries(resultData.areaBreakdown).map(([area, d]) => (
                    <div key={area} className="rounded-xl px-3 py-2 text-sm font-bold"
                      style={{ backgroundColor: AREA_CONFIG[area]?.light ?? "#e5e7eb", color: AREA_CONFIG[area]?.textDark ?? "#111" }}>
                      {AREA_CONFIG[area]?.emoji} {area.split("-")[0]}: {d.correct}/{d.total}
                    </div>
                  ))}
                </div>
              </div>

              {/* Badges */}
              {calcBadges().length > 0 && (
                <div className="flex flex-wrap gap-2 justify-center">
                  {calcBadges().map((b) => (
                    <div key={b.key} className="flex items-center gap-2 bg-yellow-400/20 border border-yellow-400/40 rounded-full px-4 py-2">
                      <span className="text-xl">{b.emoji}</span>
                      <span className="font-bold text-yellow-300 text-sm">{b.label}</span>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-white/70 text-lg font-body italic">{encourage}</p>

              <button
                data-testid="btn-done"
                onClick={saveResults}
                disabled={saving}
                className="bg-gradient-to-r from-green-400 to-emerald-500 text-slate-900 font-display text-xl px-10 py-4 rounded-2xl shadow-xl hover:scale-105 transition-transform disabled:opacity-50"
              >
                {saving ? "Saving..." : "All done! 🎉"}
              </button>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
