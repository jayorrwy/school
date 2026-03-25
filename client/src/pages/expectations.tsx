import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ChevronLeft, Search, X, ChevronRight, ChevronLeft as ChevronLeftIcon,
  Eye, Volume2, XCircle, Printer, Shuffle, RotateCcw, Check
} from "lucide-react";
import {
  EXPECTATIONS, SCENARIOS, THEMES, CATEGORY_COLORS, CONFETTI_COLORS,
  type Category, type Expectation,
} from "@/data/expectations";
import { getStickerComponent, STICKERS } from "@/components/stickers";
import { useHubSettings } from "@/modules/hub-settings/context";

function lsGet<T>(key: string, fb: T): T {
  try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fb; } catch { return fb; }
}
function lsSet(key: string, val: unknown) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

const ALL_CATEGORIES: Category[] = ["Ready","Respectful","Safe","Learning","Friendships","Transitions","Digital"];
const THEME_NAMES = Object.keys(THEMES);
const NUM_BADGES = ["①","②","③"];

interface RevealState { cardId: string; tab: "looks" | "sounds" | "notyet" | null; }

export default function ClassExpectations() {
  const [, setLocation] = useLocation();
  const { schoolName, classYear } = useHubSettings();
  const [selectedIds, setSelectedIds]   = useState<string[]>(() => lsGet("exp_selected", []));
  const [mode, setMode]                 = useState<"today"|"week">(() => lsGet("exp_mode","today"));
  const [themeName, setThemeName]       = useState<string>(() => lsGet("exp_theme","Cotton Candy"));
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => lsGet("exp_reduce", false));
  const [teachMode, setTeachMode]       = useState(false);
  const [teachIdx, setTeachIdx]         = useState(0);
  const [reveal, setReveal]             = useState<RevealState>({ cardId: "", tab: null });
  const [scenarioOpen, setScenarioOpen] = useState(false);
  const [currentScenario, setCurrentScenario] = useState<typeof SCENARIOS[0] | null>(null);
  const [scenarioAnswer, setScenarioAnswer] = useState<string | null>(null);
  const [readyLevel, setReadyLevel]     = useState(0);
  const [catFilters, setCatFilters]     = useState<Category[]>([]);
  const [search, setSearch]             = useState("");
  const [orientation, setOrientation]   = useState<"portrait"|"landscape">("portrait");

  const theme = THEMES[themeName] ?? THEMES["Cotton Candy"];
  const confettiColors = CONFETTI_COLORS[themeName] ?? CONFETTI_COLORS["Cotton Candy"];
  const motionDuration = reduceMotion ? 0 : 0.25;

  useEffect(() => { lsSet("exp_selected", selectedIds); }, [selectedIds]);
  useEffect(() => { lsSet("exp_mode", mode); }, [mode]);
  useEffect(() => { lsSet("exp_theme", themeName); }, [themeName]);
  useEffect(() => { lsSet("exp_reduce", reduceMotion); }, [reduceMotion]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setTeachMode(false); }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const selectedExpectations = selectedIds
    .map(id => EXPECTATIONS.find(e => e.id === id)!)
    .filter(Boolean);

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  }

  function removeSelected(id: string) {
    setSelectedIds(prev => prev.filter(x => x !== id));
    setReveal(r => r.cardId === id ? { cardId: "", tab: null } : r);
  }

  function spinScenario() {
    const sc = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
    setCurrentScenario(sc);
    setScenarioAnswer(null);
  }

  function answerScenario(id: string) { setScenarioAnswer(id); }

  function handlePrint() {
    if (!reduceMotion) {
      confetti({ particleCount: 130, spread: 85, colors: confettiColors, ticks: 110, origin: { y: 0.55 } });
    }
    const exp = selectedExpectations;
    if (exp.length === 0) return;
    const w = window.open("", "_blank")!;
    const blockHtml = exp.map((e, i) => {
      const StickerComp = getStickerComponent(e.stickerId, e.tags);
      void StickerComp;
      const catColor = CATEGORY_COLORS[e.tags[0]];
      const looks = e.looksLike.slice(0, 3).map(l => `<li>${l}</li>`).join("");
      return `
        <div class="block" style="border-top:5px solid ${catColor.stroke}">
          <div class="num" style="background:${catColor.blob};color:${catColor.stroke};border:3px solid ${catColor.stroke}">${i+1}</div>
          <div class="content">
            <div class="title">${e.title}</div>
            <div class="stmt">${e.statement}</div>
            <div class="looks-title">How we show it…</div>
            <ul class="looks">${looks}</ul>
          </div>
        </div>`;
    }).join("");
    w.document.write(`<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;700;900&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0;}
@page{size:A3 portrait;margin:15mm;}
body{font-family:'Nunito',sans-serif;background:#fff;color:#1e293b;padding:10mm;}
h1{font-family:'Fredoka One',sans-serif;font-size:34pt;color:${theme.text};text-align:center;margin-bottom:4mm;}
.date{text-align:center;font-size:13pt;color:#64748b;margin-bottom:8mm;}
.blocks{display:flex;flex-direction:column;gap:8mm;flex:1;}
.block{border-radius:16px;border:2px solid #e2e8f0;padding:8mm 10mm;display:flex;gap:8mm;align-items:flex-start;position:relative;}
.num{font-family:'Fredoka One',sans-serif;font-size:28pt;width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:2mm;}
.content{flex:1;}
.title{font-family:'Fredoka One',sans-serif;font-size:24pt;margin-bottom:3mm;}
.stmt{font-size:17pt;font-weight:700;margin-bottom:4mm;color:#334155;}
.looks-title{font-size:11pt;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#94a3b8;margin-bottom:2mm;}
.looks{padding-left:5mm;font-size:14pt;line-height:1.8;}
.footer{margin-top:8mm;border-top:1px solid #e2e8f0;padding-top:4mm;text-align:center;font-size:11pt;color:#94a3b8;}
</style></head><body>
<h1>🏷️ ${classYear} Class Expectations</h1>
<div class="date">${mode === "today" ? "Today" : "This Week"} · ${new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
<div class="blocks">${blockHtml}</div>
<div class="footer">${schoolName} · ${classYear}</div>
</body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 700);
  }

  const filteredExpectations = EXPECTATIONS.filter(e => {
    const matchCat = catFilters.length === 0 || e.tags.some(t => catFilters.includes(t));
    const matchSearch = search === "" || e.title.toLowerCase().includes(search.toLowerCase()) || e.statement.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const readyEmojis = ["😴","😐","🙂","😄","🌟"];

  const dotPattern = `url("data:image/svg+xml,%3Csvg width='20' height='20' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='10' cy='10' r='1.5' fill='${encodeURIComponent(theme.border)}' opacity='0.5'/%3E%3C/svg%3E")`;

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col"
      style={{ fontFamily: "'Nunito', 'DM Sans', sans-serif", background: theme.bg, backgroundImage: dotPattern }}
    >
      {/* HEADER */}
      <header
        className="shrink-0 h-12 flex items-center px-3 gap-3 border-b shadow-sm"
        style={{ background: theme.card, borderColor: theme.border }}
      >
        <button
          onClick={() => setLocation("/")}
          data-testid="exp-back"
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold transition-colors hover:brightness-95"
          style={{ background: theme.soft, color: theme.text }}
        >
          <ChevronLeft size={16} /> Home
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xl">🏷️</span>
          <span className="font-black text-lg" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>Class Expectations</span>
        </div>

        <div className="flex gap-1 shrink-0 ml-1">
          {(["today","week"] as const).map(m => (
            <button
              key={m}
              data-testid={`exp-mode-${m}`}
              onClick={() => setMode(m)}
              className="px-3 py-1 rounded-xl text-sm font-bold transition-all capitalize"
              style={{ background: mode === m ? theme.accent : theme.soft, color: mode === m ? "#fff" : theme.text }}
            >
              {m === "today" ? "📅 Today" : "📆 This Week"}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        <span className="text-xs font-bold opacity-60" style={{ color: theme.text }}>
          {selectedIds.length}/3 selected
        </span>
      </header>

      {/* THREE-PANEL BODY */}
      <div className="flex-1 overflow-hidden flex">

        {/* ══ LEFT — LIBRARY PANEL ══ */}
        <div
          className="w-72 shrink-0 h-full flex flex-col border-r"
          style={{ background: theme.card, borderColor: theme.border }}
        >
          {/* Search */}
          <div className="px-3 pt-2.5 pb-2 shrink-0">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 opacity-40" style={{ color: theme.text }} />
              <input
                data-testid="exp-search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search expectations…"
                className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs font-semibold outline-none border-2 transition-colors"
                style={{ background: theme.bg, borderColor: theme.border, color: theme.text }}
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-80">
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Category filters */}
          <div className="px-3 pb-2 shrink-0 flex flex-wrap gap-1">
            {ALL_CATEGORIES.map(cat => {
              const col = CATEGORY_COLORS[cat];
              const active = catFilters.includes(cat);
              return (
                <button
                  key={cat}
                  data-testid={`exp-cat-${cat}`}
                  onClick={() => setCatFilters(prev => active ? prev.filter(c => c !== cat) : [...prev, cat])}
                  className="px-2 py-0.5 rounded-full text-[10px] font-black border-2 transition-all"
                  style={{
                    background: active ? col.border : "transparent",
                    borderColor: col.border,
                    color: active ? "#fff" : col.text,
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Cards list — only scrolling element in the app */}
          <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-2">
            {filteredExpectations.map(exp => {
              const StickerComp = getStickerComponent(exp.stickerId, exp.tags);
              const isSelected = selectedIds.includes(exp.id);
              const catColor = CATEGORY_COLORS[exp.tags[0]];
              const selIdx = selectedIds.indexOf(exp.id);
              return (
                <motion.button
                  key={exp.id}
                  data-testid={`exp-card-${exp.id}`}
                  whileTap={reduceMotion ? undefined : { scale: 1.03 }}
                  transition={{ duration: 0.12 }}
                  onClick={() => toggleSelect(exp.id)}
                  className="w-full text-left rounded-2xl p-2.5 border-2 transition-all relative overflow-hidden"
                  style={{
                    background: isSelected ? catColor.blob : theme.bg,
                    borderColor: isSelected ? catColor.stroke : theme.border,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <StickerComp size={40} />
                    <div className="flex-1 min-w-0">
                      <div className="font-black text-sm leading-tight truncate" style={{ color: theme.text, fontFamily: "'Fredoka One',sans-serif" }}>{exp.title}</div>
                      <div className="text-[10px] opacity-70 leading-tight mt-0.5 line-clamp-2" style={{ color: theme.text }}>{exp.statement}</div>
                    </div>
                    <div className="shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all"
                      style={{ background: isSelected ? catColor.stroke : "transparent", borderColor: catColor.stroke }}>
                      {isSelected && <span className="text-white text-xs font-black">{selIdx + 1}</span>}
                    </div>
                  </div>
                </motion.button>
              );
            })}
            {filteredExpectations.length === 0 && (
              <div className="text-center py-8 opacity-40 text-sm" style={{ color: theme.text }}>No expectations match your filter.</div>
            )}
          </div>
        </div>

        {/* ══ CENTRE — SELECTED PANEL ══ */}
        <div className="flex-1 h-full flex flex-col overflow-hidden px-3 py-2 gap-2">

          {/* Selected cards row */}
          <div className="shrink-0">
            <div className="flex items-center gap-2 mb-2">
              <span className="font-black text-sm" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>Selected Expectations</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: theme.accent, color: "#fff" }}>
                {selectedIds.length} / 3
              </span>
              {selectedIds.length > 0 && (
                <button onClick={() => { setSelectedIds([]); setReveal({ cardId:"", tab: null }); }} className="ml-auto text-xs opacity-50 hover:opacity-80 flex items-center gap-1" style={{ color: theme.text }}>
                  <RotateCcw size={12} /> Clear
                </button>
              )}
            </div>

            {selectedExpectations.length === 0 ? (
              <div
                className="rounded-2xl border-2 border-dashed flex flex-col items-center justify-center py-6 text-center"
                style={{ borderColor: theme.border, color: theme.text }}
              >
                <div className="text-3xl mb-1">🏷️</div>
                <div className="font-bold text-sm opacity-70">Select up to 3 expectations from the library</div>
                <div className="text-xs opacity-40 mt-1">Tap any card on the left to add it here</div>
              </div>
            ) : (
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${selectedExpectations.length}, 1fr)` }}>
                {selectedExpectations.map((exp, i) => {
                  const StickerComp = getStickerComponent(exp.stickerId, exp.tags);
                  const catColor = CATEGORY_COLORS[exp.tags[0]];
                  const isReveal = reveal.cardId === exp.id;
                  return (
                    <div
                      key={exp.id}
                      data-testid={`exp-selected-${i}`}
                      className="rounded-2xl border-2 p-3 relative"
                      style={{ background: catColor.blob, borderColor: catColor.stroke }}
                    >
                      <button
                        onClick={() => removeSelected(exp.id)}
                        data-testid={`exp-remove-${i}`}
                        className="absolute top-2 right-2 opacity-50 hover:opacity-90 transition-opacity"
                      >
                        <X size={14} color={catColor.stroke} />
                      </button>

                      <div className="flex items-center gap-2 mb-1.5">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-black shrink-0"
                          style={{ background: catColor.stroke, color: "#fff", fontFamily: "'Fredoka One',sans-serif" }}
                        >{i + 1}</div>
                        <StickerComp size={44} />
                        <div className="flex-1 min-w-0">
                          <div className="font-black text-base leading-tight" style={{ color: theme.text, fontFamily: "'Fredoka One',sans-serif" }}>{exp.title}</div>
                        </div>
                      </div>
                      <p className="text-xs font-bold mb-2 leading-snug opacity-80" style={{ color: theme.text }}>{exp.statement}</p>

                      <div className="flex gap-1">
                        {([
                          { key: "looks", label: "👀 Looks like", icon: Eye },
                          { key: "sounds", label: "👂 Sounds like", icon: Volume2 },
                          { key: "notyet", label: "🚫 Not yet", icon: XCircle },
                        ] as const).map(tab => (
                          <button
                            key={tab.key}
                            data-testid={`exp-tab-${exp.id}-${tab.key}`}
                            onClick={() => setReveal(prev =>
                              prev.cardId === exp.id && prev.tab === tab.key
                                ? { cardId: "", tab: null }
                                : { cardId: exp.id, tab: tab.key }
                            )}
                            className="flex-1 py-1 rounded-lg text-[10px] font-black border-2 transition-all"
                            style={{
                              background: isReveal && reveal.tab === tab.key ? catColor.stroke : "transparent",
                              borderColor: catColor.stroke,
                              color: isReveal && reveal.tab === tab.key ? "#fff" : catColor.stroke,
                            }}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Reveal panel */}
          <AnimatePresence>
            {reveal.tab && reveal.cardId && (() => {
              const exp = EXPECTATIONS.find(e => e.id === reveal.cardId)!;
              if (!exp) return null;
              const items = reveal.tab === "looks" ? exp.looksLike : reveal.tab === "sounds" ? exp.soundsLike : exp.notYet;
              const catColor = CATEGORY_COLORS[exp.tags[0]];
              const labels = { looks: "👀 Looks like", sounds: "👂 Sounds like", notyet: "🚫 Not yet" };
              return (
                <motion.div
                  key={`${reveal.cardId}-${reveal.tab}`}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: motionDuration, ease: "easeOut" }}
                  className="overflow-hidden shrink-0"
                >
                  <div className="rounded-2xl p-3 border-2" style={{ background: catColor.blob, borderColor: catColor.stroke }}>
                    <div className="font-black text-sm mb-2" style={{ fontFamily: "'Fredoka One',sans-serif", color: catColor.stroke }}>{labels[reveal.tab]}</div>
                    <div className="grid grid-cols-3 gap-2">
                      {items.map((item, i) => (
                        <div key={i} className="rounded-xl px-2 py-1.5 text-xs font-bold leading-snug" style={{ background: theme.card, color: theme.text, border: `1px solid ${catColor.stroke}33` }}>
                          <span className="mr-1" style={{ color: catColor.stroke }}>●</span>{item}
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </AnimatePresence>

          {/* Teach Mode + Scenario Spinner buttons */}
          <div className="shrink-0 flex gap-2">
            <motion.button
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              onClick={() => { setTeachMode(true); setTeachIdx(0); }}
              disabled={selectedIds.length === 0}
              data-testid="exp-teach-mode"
              className="flex-1 py-2 rounded-2xl font-black text-sm border-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ background: theme.accent, color: "#fff", borderColor: theme.accent }}
            >
              🎯 Teach Mode
            </motion.button>
            <motion.button
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              onClick={() => { setScenarioOpen(s => !s); if (!scenarioOpen) spinScenario(); }}
              data-testid="exp-scenario-toggle"
              className="flex-1 py-2 rounded-2xl font-black text-sm border-2 transition-all flex items-center justify-center gap-2"
              style={{ background: scenarioOpen ? theme.soft : theme.card, color: theme.text, borderColor: theme.border }}
            >
              <Shuffle size={15} /> Scenario Spinner
            </motion.button>
          </div>

          {/* Scenario Spinner */}
          <AnimatePresence>
            {scenarioOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: motionDuration }}
                className="overflow-hidden shrink-0"
              >
                <div className="rounded-2xl border-2 p-3" style={{ background: theme.card, borderColor: theme.border }}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-black text-sm" style={{ fontFamily:"'Fredoka One',sans-serif", color: theme.text }}>🎲 Which expectation helps here?</span>
                    <button onClick={spinScenario} className="ml-auto rounded-xl px-2 py-1 text-xs font-bold border-2 transition-colors flex items-center gap-1"
                      style={{ borderColor: theme.border, color: theme.text, background: theme.soft }}>
                      <Shuffle size={11} /> New
                    </button>
                  </div>
                  {currentScenario && (
                    <>
                      <AnimatePresence mode="wait">
                        <motion.p
                          key={currentScenario.id}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          transition={{ duration: motionDuration }}
                          className="text-sm font-bold mb-2 leading-snug rounded-xl px-3 py-2"
                          style={{ background: theme.soft, color: theme.text }}
                        >
                          {currentScenario.text}
                        </motion.p>
                      </AnimatePresence>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedExpectations.length > 0 ? selectedExpectations.map(exp => {
                          const isCorrect = currentScenario.helpedBy.includes(exp.id);
                          const answered = scenarioAnswer !== null;
                          const isThis = scenarioAnswer === exp.id;
                          const catColor = CATEGORY_COLORS[exp.tags[0]];
                          return (
                            <motion.button
                              key={exp.id}
                              animate={answered && isThis && !isCorrect
                                ? { x: [0,-6,6,-4,4,-2,0], transition: { duration: 0.4 } }
                                : {}}
                              onClick={() => answerScenario(exp.id)}
                              disabled={answered}
                              className="px-2.5 py-1 rounded-xl text-xs font-black border-2 transition-all"
                              style={{
                                background: !answered ? catColor.blob : isCorrect ? "#dcfce7" : isThis ? "#fee2e2" : catColor.blob,
                                borderColor: !answered ? catColor.stroke : isCorrect ? "#16a34a" : isThis ? "#dc2626" : catColor.stroke,
                                color: catColor.stroke,
                              }}
                            >
                              {answered && isCorrect && <Check size={11} className="inline mr-1 text-green-600" />}
                              {exp.title}
                            </motion.button>
                          );
                        }) : (
                          <span className="text-xs opacity-60 italic" style={{ color: theme.text }}>Select expectations first to play.</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Ready Meter */}
          <div className="mt-auto shrink-0 rounded-2xl border-2 p-2.5" style={{ background: theme.card, borderColor: theme.border }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-black text-xs" style={{ fontFamily:"'Fredoka One',sans-serif", color: theme.text }}>🌡️ Class Ready Check</span>
              {readyLevel > 0 && (
                <span className="text-xs font-black px-2 py-0.5 rounded-full" style={{ background: theme.accent, color: "#fff" }}>
                  Level {readyLevel}
                </span>
              )}
            </div>
            <div className="flex gap-1.5 mb-2">
              {readyEmojis.map((emoji, i) => (
                <motion.button
                  key={i}
                  data-testid={`exp-ready-${i+1}`}
                  whileTap={reduceMotion ? undefined : { scale: 1.2 }}
                  onClick={() => setReadyLevel(i + 1)}
                  className="flex-1 py-1.5 rounded-xl text-lg border-2 transition-all font-bold"
                  style={{
                    background: readyLevel === i + 1 ? theme.accent : theme.soft,
                    borderColor: readyLevel === i + 1 ? theme.accent : theme.border,
                  }}
                >
                  {emoji}
                </motion.button>
              ))}
            </div>
            <div className="h-3 rounded-full overflow-hidden" style={{ background: theme.soft }}>
              <motion.div
                className="h-full rounded-full"
                animate={{ width: readyLevel > 0 ? `${readyLevel * 20}%` : "0%" }}
                transition={{ duration: reduceMotion ? 0 : 0.5, ease: "easeOut" }}
                style={{ background: theme.accent }}
              />
            </div>
          </div>
        </div>

        {/* ══ RIGHT — POSTER PREVIEW PANEL ══ */}
        <div
          className="w-72 xl:w-80 shrink-0 h-full flex flex-col border-l p-3 gap-2"
          style={{ background: theme.card, borderColor: theme.border }}
        >
          <div className="font-black text-sm shrink-0" style={{ fontFamily:"'Fredoka One',sans-serif", color: theme.text }}>🖼️ Poster Preview</div>

          {/* A3 preview thumbnail */}
          <div className="shrink-0 flex justify-center">
            <div
              className="relative rounded-2xl border-2 overflow-hidden flex flex-col"
              style={{
                width: orientation === "portrait" ? 160 : 220,
                height: orientation === "portrait" ? 226 : 156,
                background: "#fff",
                borderColor: theme.border,
                boxShadow: `0 4px 20px ${theme.accent}30`,
              }}
            >
              <div className="px-2 py-1.5 shrink-0 text-center" style={{ background: theme.soft }}>
                <div className="font-black text-[8px] leading-tight" style={{ fontFamily:"'Fredoka One',sans-serif", color: theme.text }}>
                  🏷️ {classYear} Class Expectations
                </div>
                <div className="text-[6px] opacity-60" style={{ color: theme.text }}>{mode === "today" ? "Today" : "This Week"}</div>
              </div>
              <div className="flex-1 px-2 py-1 space-y-1.5 overflow-hidden">
                {selectedExpectations.length === 0 ? (
                  <div className="flex items-center justify-center h-full opacity-30">
                    <div className="text-center text-[8px]" style={{ color: theme.text }}>Select expectations<br/>to preview</div>
                  </div>
                ) : selectedExpectations.map((exp, i) => {
                  const StickerComp = getStickerComponent(exp.stickerId, exp.tags);
                  const catColor = CATEGORY_COLORS[exp.tags[0]];
                  return (
                    <div key={exp.id} className="flex items-center gap-1 rounded-lg p-1" style={{ background: catColor.blob, border: `1px solid ${catColor.stroke}40` }}>
                      <div className="w-4 h-4 rounded-full flex items-center justify-center text-[7px] font-black shrink-0" style={{ background: catColor.stroke, color: "#fff" }}>{i+1}</div>
                      <StickerComp size={18} />
                      <div className="flex-1 min-w-0">
                        <div className="font-black text-[7px] leading-tight truncate" style={{ color: theme.text, fontFamily:"'Fredoka One',sans-serif" }}>{exp.title}</div>
                        <div className="text-[6px] opacity-70 truncate leading-tight" style={{ color: theme.text }}>{exp.statement}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="px-2 py-1 shrink-0 text-center text-[6px] opacity-40 border-t" style={{ color: theme.text, borderColor: theme.border }}>
                {schoolName}
              </div>
            </div>
          </div>

          {/* Theme picker */}
          <div className="shrink-0">
            <div className="text-[10px] font-black opacity-60 mb-1.5" style={{ color: theme.text }}>THEME</div>
            <div className="flex gap-1.5 flex-wrap">
              {THEME_NAMES.map(tn => {
                const t = THEMES[tn];
                return (
                  <button
                    key={tn}
                    data-testid={`exp-theme-${tn.replace(/\s+/g,"-")}`}
                    onClick={() => setThemeName(tn)}
                    title={tn}
                    className="w-8 h-8 rounded-full border-4 transition-all hover:scale-110"
                    style={{
                      background: t.accent,
                      borderColor: themeName === tn ? t.text : "transparent",
                      boxShadow: themeName === tn ? `0 0 0 2px ${t.accent}` : "none",
                    }}
                  />
                );
              })}
            </div>
            <div className="text-[9px] font-bold opacity-50 mt-1" style={{ color: theme.text }}>{themeName}</div>
          </div>

          {/* Orientation toggle */}
          <div className="shrink-0 flex gap-1">
            {(["portrait","landscape"] as const).map(o => (
              <button
                key={o}
                data-testid={`exp-orient-${o}`}
                onClick={() => setOrientation(o)}
                className="flex-1 py-1 rounded-xl text-xs font-black border-2 transition-all capitalize"
                style={{ background: orientation === o ? theme.accent : theme.soft, color: orientation === o ? "#fff" : theme.text, borderColor: orientation === o ? theme.accent : theme.border }}
              >
                {o === "portrait" ? "📄 Portrait" : "📋 Landscape"}
              </button>
            ))}
          </div>

          {/* Reduce Motion toggle */}
          <div className="shrink-0 flex items-center justify-between rounded-xl px-3 py-2" style={{ background: theme.soft }}>
            <span className="text-xs font-bold" style={{ color: theme.text }}>⚡ Reduce Motion</span>
            <button
              data-testid="exp-reduce-motion"
              onClick={() => setReduceMotion(r => !r)}
              className="w-10 h-5 rounded-full border-2 relative transition-all"
              style={{ background: reduceMotion ? theme.accent : theme.border, borderColor: reduceMotion ? theme.accent : theme.border }}
            >
              <div
                className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all"
                style={{ left: reduceMotion ? "calc(100% - 18px)" : "2px" }}
              />
            </button>
          </div>

          <div className="flex-1" />

          {/* Print button */}
          <motion.button
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            onClick={handlePrint}
            disabled={selectedIds.length === 0}
            data-testid="exp-print"
            className="shrink-0 w-full py-3 rounded-2xl font-black text-base border-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
            style={{ background: theme.accent, color: "#fff", borderColor: theme.accent }}
          >
            <Printer size={18} /> Print A3 Poster
          </motion.button>
        </div>
      </div>

      {/* ══ TEACH MODE OVERLAY ══ */}
      <AnimatePresence>
        {teachMode && selectedExpectations.length > 0 && (() => {
          const exp = selectedExpectations[teachIdx % selectedExpectations.length];
          const StickerComp = getStickerComponent(exp.stickerId, exp.tags);
          const catColor = CATEGORY_COLORS[exp.tags[0]];
          return (
            <motion.div
              key="teach-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: motionDuration }}
              className="fixed inset-0 z-50 flex items-center justify-center"
              style={{ background: "rgba(0,0,0,0.82)" }}
            >
              <button
                onClick={() => setTeachMode(false)}
                data-testid="exp-teach-close"
                className="absolute top-4 right-4 text-white/60 hover:text-white/90 font-bold text-sm flex items-center gap-1 bg-white/10 rounded-xl px-3 py-1.5 transition-colors"
              >
                <X size={16} /> ESC to close
              </button>

              <AnimatePresence mode="wait">
                <motion.div
                  key={exp.id}
                  initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.85 }}
                  transition={{ duration: motionDuration, ease: "easeOut" }}
                  className="rounded-3xl border-4 p-10 flex flex-col items-center text-center max-w-lg w-full mx-4"
                  style={{
                    background: catColor.blob,
                    borderColor: catColor.stroke,
                    boxShadow: `0 0 60px ${catColor.stroke}80`,
                  }}
                >
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-2xl font-black mb-4"
                    style={{ background: catColor.stroke, color: "#fff", fontFamily:"'Fredoka One',sans-serif" }}>
                    {teachIdx + 1}
                  </div>
                  <StickerComp size={100} />
                  <h2 className="mt-4 text-4xl font-black leading-tight" style={{ fontFamily:"'Fredoka One',sans-serif", color: theme.text }}>
                    {exp.title}
                  </h2>
                  <p className="mt-3 text-xl font-bold opacity-80 max-w-sm" style={{ color: theme.text }}>
                    {exp.statement}
                  </p>

                  <div className="mt-6 grid grid-cols-3 gap-3 w-full">
                    {exp.looksLike.slice(0, 3).map((item, i) => (
                      <div key={i} className="rounded-2xl px-3 py-2 text-sm font-bold" style={{ background: "rgba(255,255,255,0.6)", color: catColor.stroke }}>
                        {item}
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-3 mt-8 items-center">
                    <button
                      onClick={() => setTeachIdx(idx => (idx - 1 + selectedExpectations.length) % selectedExpectations.length)}
                      disabled={selectedExpectations.length <= 1}
                      className="rounded-2xl px-5 py-2 font-black text-sm border-2 disabled:opacity-30 transition-colors"
                      style={{ borderColor: catColor.stroke, color: catColor.stroke, background: "rgba(255,255,255,0.5)" }}
                    >
                      <ChevronLeftIcon size={20} />
                    </button>
                    <span className="text-sm font-bold opacity-60" style={{ color: theme.text }}>
                      {teachIdx + 1} / {selectedExpectations.length}
                    </span>
                    <button
                      onClick={() => setTeachIdx(idx => (idx + 1) % selectedExpectations.length)}
                      disabled={selectedExpectations.length <= 1}
                      className="rounded-2xl px-5 py-2 font-black text-sm border-2 disabled:opacity-30 transition-colors"
                      style={{ borderColor: catColor.stroke, color: catColor.stroke, background: "rgba(255,255,255,0.5)" }}
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
