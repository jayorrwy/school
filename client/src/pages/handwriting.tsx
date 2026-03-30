import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useLocation } from "wouter";
import * as pdfjs from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).href;

const NELSON_UNITS = [
  {
    num: 1, title: "Descenders", focus: "sp / spr / pri / pru",
    focusPage: 6, extraPage: 7,
    cue: "Tails down, then back up — keep it straight and calm.",
    words: ["spring", "sprout", "sprinkle", "space", "special", "spill"],
    sentence: "The special spring plants sprouted quickly.",
    spotA: "special spring sprout",
    spotANote: "(good spacing, tidy tails)",
    spotB: "spe cial spr ing spr out",
    spotBNote: "(letters split / messy joins)",
    spotCorrect: "A",
    quickCheck: "Which part goes below the line in p?",
    quickAnswer: "The tail (descender stroke).",
  },
  {
    num: 2, title: "Ascenders", focus: "al / all / at",
    focusPage: 8, extraPage: 9,
    cue: "Tall letters touch the top line — not too tall, not too short.",
    words: ["always", "almost", "already", "natural", "musical", "normal"],
    sentence: "I almost always use neat tall letters.",
    spotA: "always almost already",
    spotANote: "(tall letters same height)",
    spotB: "alwAys almoSt alreAdy",
    spotBNote: "(random capitals / uneven height)",
    spotCorrect: "A",
    quickCheck: "Point to the tallest part of l in 'all'.",
    quickAnswer: "The ascender — the stroke that reaches the top line.",
  },
  {
    num: 3, title: "Diagonal join → small letter", focus: "ci / cir / cer / cen",
    focusPage: 10, extraPage: 11,
    cue: "Diagonal in, then round — don't make a sharp corner.",
    words: ["city", "circus", "centre", "certain", "concern", "concert"],
    sentence: "The circus came to the city centre.",
    spotA: "city centre",
    spotANote: "(smooth joins)",
    spotB: "c i t y  c e n t r e",
    spotBNote: "(gaps / over-spacing)",
    spotCorrect: "A",
    quickCheck: "Does the join look like a smooth slide or a jagged zigzag?",
    quickAnswer: "A smooth slide!",
  },
  {
    num: 4, title: "Diagonal join → tall letter", focus: "mb / imb / umb / amb",
    focusPage: 12, extraPage: 13,
    cue: "Aim for halfway up the tall letter — not at the very bottom.",
    words: ["climb", "crumb", "lamb", "thumb", "comb", "amber"],
    sentence: "I can climb and still keep neat joins.",
    spotA: "climb thumb",
    spotANote: "(join hits halfway up b)",
    spotB: "c l i m b  t h u m b",
    spotBNote: "(breaks join / uneven)",
    spotCorrect: "A",
    quickCheck: "Where should the join meet the tall letter b?",
    quickAnswer: "Halfway up the tall letter.",
  },
  {
    num: 5, title: "Joining to / from l", focus: "ale / dle / ele / tle",
    focusPage: 14, extraPage: 15,
    cue: "Up tall for l, then out — don't wobble.",
    words: ["candle", "handle", "bottle", "little", "metal", "signal"],
    sentence: "The candle on the bottle looked little.",
    spotA: "candle bottle little",
    spotANote: "(l tall and straight)",
    spotB: "candLe bottLe LittLe",
    spotBNote: "(wrong capitals / l messy)",
    spotCorrect: "A",
    quickCheck: "What line should l touch at the top?",
    quickAnswer: "The top (ascender) line.",
  },
  {
    num: 6, title: "Joining to y", focus: "ly / lly / iky / iny",
    focusPage: 16, extraPage: 17,
    cue: "Down below the line for y, then back up gently.",
    words: ["windy", "sunny", "rainy", "foggy", "snowy", "stormy"],
    sentence: "It was windy and rainy on Sunday.",
    spotA: "sunny rainy windy",
    spotANote: "(neat y tails)",
    spotB: "sunny rain y wind y",
    spotBNote: "(tails messy / extra gaps)",
    spotCorrect: "A",
    quickCheck: "Does y go above or below the line?",
    quickAnswer: "Below the line — it's a descender!",
  },
  {
    num: 7, title: "Forming s correctly", focus: "es / ies / ses / eys",
    focusPage: 18, extraPage: 19,
    cue: "A smooth s — one curve, not two loops.",
    words: ["foxes", "ponies", "puppies", "monkeys", "donkeys", "walruses"],
    sentence: "The monkeys and ponies were funny at the zoo.",
    spotA: "foxes ponies",
    spotANote: "(clear s shapes)",
    spotB: "foxe8 poniE8",
    spotBNote: "(s looks like an 8 / odd capitals)",
    spotCorrect: "A",
    quickCheck: "What should s NOT look like?",
    quickAnswer: "An 8 — one curve, not two loops!",
  },
  {
    num: 8, title: "Joining from i", focus: "ie / in / il / ill",
    focusPage: 20, extraPage: 21,
    cue: "Dot the i after — keep dots like a straight row.",
    words: ["silly", "hilly", "thin", "thinner", "sunnier", "funnier"],
    sentence: "I feel funnier when the weather is sunnier.",
    spotA: "sunnier funnier",
    spotANote: "(dots lined up)",
    spotB: "sunniEr funniEr",
    spotBNote: "(random capitals / uneven)",
    spotCorrect: "A",
    quickCheck: "Where should the dot go (above which letter)?",
    quickAnswer: "Above the i — after you finish the word.",
  },
];

const PASSAGES = [
  { label: "Joins", text: "I walked to the park with my friend.\nWe played on the swings and slid down fast.\nThen we sat on a bench and shared a snack." },
  { label: "Ascenders", text: "The tall letters reach up neatly.\nThe letters with tails go down below the line.\nI keep my writing calm, even and clear." },
  { label: "Punctuation", text: 'Wow! What a windy day!\n"Where is my hat?" I asked.\nThen I laughed and ran home.' },
  { label: "Slant+Speed", text: "I slant my writing slightly to the right.\nI keep the joins the same.\nI write smoothly, without rushing." },
];

const HIGHLIGHT_TYPES = [
  { id: "ascenders", label: "Ascenders", color: "rgba(56,189,248,0.28)", style: { top: "4%", height: "22%" } },
  { id: "xheight",  label: "x-height",  color: "rgba(250,204,21,0.18)", style: { top: "26%", height: "38%" } },
  { id: "baseline", label: "Baseline",  color: "rgba(251,146,60,0.5)", style: { top: "64%", height: "2%" } },
  { id: "descenders", label: "Descenders", color: "rgba(248,113,113,0.25)", style: { top: "66%", height: "22%" } },
];

const INK_COLORS = [
  { hex: "#1a1a1a", label: "Black" },
  { hex: "#1a3fa0", label: "Fountain blue" },
  { hex: "#1565c0", label: "Royal blue" },
  { hex: "#c62828", label: "Red" },
  { hex: "#2e7d32", label: "Green" },
  { hex: "#6a1b9a", label: "Purple" },
  { hex: "#616161", label: "Pencil grey" },
  { hex: "#f0f0f0", label: "Chalk white" },
];

const WORD_HIGHLIGHT_BRUSHES = [
  { color: "#fde047", label: "Yellow", testId: "yellow" },
  { color: "#f9a8d4", label: "Pink", testId: "pink" },
  { color: "#86efac", label: "Mint", testId: "mint" },
  { color: "#93c5fd", label: "Blue", testId: "blue" },
];

const PAPER_MODES = [
  { id: "cream", label: "Cream", bg: "#f8f5f0", emoji: "📄" },
  { id: "white", label: "White", bg: "#ffffff", emoji: "⬜" },
  { id: "ruled", label: "Ruled", bg: "#dbeafe", emoji: "📋" },
  { id: "dark",  label: "Board", bg: "#1a2433", emoji: "🌑" },
] as const;

type PaperMode = typeof PAPER_MODES[number]["id"];

const TIMER_PRESETS_NELSON = [30, 60, 90];
const LESSON_TIMER_PRESETS = [5, 10, 15, 20];

function formatTime(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function svgArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const s = startAngle * Math.PI / 180;
  const e = endAngle * Math.PI / 180;
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
}

function makeTraceHandlers(
  traceRef: { current: HTMLCanvasElement | null },
  colorRef: { current: string },
  drawingRef: { current: boolean },
  lastPosRef: { current: { x: number; y: number } | null }
) {
  function getPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = traceRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }
  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    drawingRef.current = true;
    lastPosRef.current = getPos(e);
    (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const tc = traceRef.current;
    if (!tc) return;
    const ctx = tc.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e);
    ctx.beginPath();
    ctx.strokeStyle = colorRef.current ?? "#facc15";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    if (lastPosRef.current) {
      ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }
    lastPosRef.current = pos;
  }
  function onUp() { drawingRef.current = false; lastPosRef.current = null; }
  return { onDown, onMove, onUp };
}

export default function HandwritingToolkit() {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"nelson" | "type">("nelson");
  const [date, setDate] = useState(() => new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }));
  const [subject, setSubject] = useState("Handwriting");
  const [li, setLi] = useState("I can write letters neatly and join them correctly.");

  // ---- Nelson state ----
  const [unitIdx, setUnitIdx] = useState(0);
  const [pageType, setPageType] = useState<"focus" | "extra">("focus");
  const [overlayMode, setOverlayMode] = useState<null | "trace" | "highlight" | "reveal" | "spotit" | "animate">(null);
  const [highlights, setHighlights] = useState<Set<string>>(new Set());
  const [revealLine, setRevealLine] = useState(0);
  const [spotResult, setSpotResult] = useState<null | "A" | "B">(null);
  const [showQuickAnswer, setShowQuickAnswer] = useState(false);
  const [timerPreset, setTimerPreset] = useState(30);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerRemaining, setTimerRemaining] = useState(30);
  const [showTimer, setShowTimer] = useState(false);
  const [animatePulse, setAnimatePulse] = useState(false);

  // ---- Type Your Own state ----
  const [typeText, setTypeText] = useState(PASSAGES[0].text);
  const [typeFontSize, setTypeFontSize] = useState(32);
  const [typeFontWeight, setTypeFontWeight] = useState(300);
  const [typeLetterSpacing, setTypeLetterSpacing] = useState(0.05);
  const [typeLineSpacing, setTypeLineSpacing] = useState(2.0);
  const [typeSlant, setTypeSlant] = useState<"none" | "slight" | "strong">("none");
  const [typeGuides, setTypeGuides] = useState(true);
  const [typeReveal, setTypeReveal] = useState(false);
  const [typeRevealLine, setTypeRevealLine] = useState(0);
  const [typeRevealMode, setTypeRevealMode] = useState<"line" | "word">("line");
  const [typeRevealWordIdx, setTypeRevealWordIdx] = useState(0);
  const [typeTextColor, setTypeTextColor] = useState("#1a1a1a");
  const [typePaper, setTypePaper] = useState<PaperMode>("cream");
  const [autoColoredForBoard, setAutoColoredForBoard] = useState(false);
  const [highlightBrush, setHighlightBrush] = useState<string | null>("#fde047");
  const [highlightedWords, setHighlightedWords] = useState<Map<string, string>>(new Map());
  const [typePracticeLines, setTypePracticeLines] = useState<0 | 1 | 2 | 3>(1);
  const [typeTrace, setTypeTrace] = useState(false);
  const [typeTraceColor, setTypeTraceColor] = useState("#facc15");

  // ---- Lesson Timer state ----
  const [lessonTimerMins, setLessonTimerMins] = useState(10);
  const [lessonTimerSecInput, setLessonTimerSecInput] = useState(0);
  const [lessonTimerSecs, setLessonTimerSecs] = useState(600);
  const [lessonTimerTotal, setLessonTimerTotal] = useState(600);
  const [lessonTimerRunning, setLessonTimerRunning] = useState(false);
  const [lessonTimerVisible, setLessonTimerVisible] = useState(false);
  const [lessonTimerFinished, setLessonTimerFinished] = useState(false);

  // ---- Refs ----
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const traceCanvasRef = useRef<HTMLCanvasElement>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lessonTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const typeTraceRef = useRef<HTMLCanvasElement>(null);
  const typePreviewRef = useRef<HTMLDivElement>(null);
  const typeDrawingRef = useRef(false);
  const typeLastPosRef = useRef<{ x: number; y: number } | null>(null);
  const typeTraceColorRef = useRef(typeTraceColor);

  useEffect(() => { typeTraceColorRef.current = typeTraceColor; }, [typeTraceColor]);

  const unit = NELSON_UNITS[unitIdx];
  const currentPage = pageType === "focus" ? unit.focusPage : unit.extraPage;

  // ---- PDF load/render ----
  useEffect(() => {
    let cancelled = false;
    async function loadPdf() {
      if (!pdfDocRef.current) {
        try {
          const loadingTask = pdfjs.getDocument("/nelson-book3.pdf");
          const doc = await loadingTask.promise;
          if (!cancelled) pdfDocRef.current = doc;
        } catch (e) {
          console.error("PDF load error:", e);
        }
      }
      if (!pdfDocRef.current || cancelled) return;
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
          renderTaskRef.current = null;
        }
        const page = await pdfDocRef.current.getPage(currentPage);
        if (cancelled) return;
        const canvas = pdfCanvasRef.current;
        if (!canvas) return;
        const container = canvas.parentElement;
        if (!container) return;
        const containerW = container.clientWidth;
        const containerH = container.clientHeight - 56;
        const viewport = page.getViewport({ scale: 1 });
        const scaleW = containerW / viewport.width;
        const scaleH = containerH / viewport.height;
        const scale = Math.min(scaleW, scaleH, 2.0);
        const scaledVp = page.getViewport({ scale });
        canvas.width = scaledVp.width;
        canvas.height = scaledVp.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const task = page.render({ canvasContext: ctx, viewport: scaledVp, canvas });
        renderTaskRef.current = task;
        await task.promise;
        const tc = traceCanvasRef.current;
        if (tc) { tc.width = scaledVp.width; tc.height = scaledVp.height; }
      } catch (e: unknown) {
        if (e instanceof Error && e.message !== "Rendering cancelled") console.error("PDF render error:", e);
      }
    }
    if (mode === "nelson") loadPdf();
    return () => { cancelled = true; };
  }, [currentPage, mode]);

  // ---- Nelson timer ----
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setTimerRemaining(r => {
          if (r <= 1) { setTimerRunning(false); return 0; }
          return r - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [timerRunning]);

  // ---- Lesson timer countdown ----
  useEffect(() => {
    if (lessonTimerRunning) {
      lessonTimerRef.current = setInterval(() => {
        setLessonTimerSecs(r => {
          if (r <= 1) {
            setLessonTimerRunning(false);
            setLessonTimerFinished(true);
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    } else if (lessonTimerRef.current) {
      clearInterval(lessonTimerRef.current);
    }
    return () => { if (lessonTimerRef.current) clearInterval(lessonTimerRef.current); };
  }, [lessonTimerRunning]);

  // ---- Type trace canvas resize observer ----
  useEffect(() => {
    if (mode !== "type") return;
    const preview = typePreviewRef.current;
    if (!preview) return;
    const obs = new ResizeObserver(() => {
      const tc = typeTraceRef.current;
      if (tc) {
        tc.width = preview.clientWidth;
        tc.height = preview.clientHeight;
      }
    });
    obs.observe(preview);
    const tc = typeTraceRef.current;
    if (tc) {
      tc.width = preview.clientWidth;
      tc.height = preview.clientHeight;
    }
    return () => obs.disconnect();
  }, [mode]);

  // ---- Reveal word tokens ----
  // wordIdx here is the non-empty word counter (0-based) per line, matching localWordIdx in render
  const revealTokens = useMemo(() => {
    const tokens: { lineIdx: number; wordIdx: number; text: string }[] = [];
    typeText.split("\n").forEach((line, li) => {
      let wIdx = -1;
      line.split(" ").forEach((word) => {
        if (!word) return;
        wIdx++;
        tokens.push({ lineIdx: li, wordIdx: wIdx, text: word });
      });
    });
    return tokens;
  }, [typeText]);

  // Reset word reveal when text changes
  useEffect(() => {
    setTypeRevealWordIdx(0);
    setHighlightedWords(new Map());
  }, [typeText]);

  // Reset word reveal when reveal mode changes
  useEffect(() => {
    setTypeRevealWordIdx(0);
  }, [typeRevealMode]);

  // ---- Nelson handlers ----
  const clearTrace = useCallback(() => {
    const tc = traceCanvasRef.current;
    if (!tc) return;
    const ctx = tc.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, tc.width, tc.height);
  }, []);

  function getCanvasPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = traceCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }

  function onTraceDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (overlayMode !== "trace") return;
    drawingRef.current = true;
    lastPosRef.current = getCanvasPos(e);
    (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
  }

  function onTraceMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || overlayMode !== "trace") return;
    const tc = traceCanvasRef.current;
    if (!tc) return;
    const ctx = tc.getContext("2d");
    if (!ctx) return;
    const pos = getCanvasPos(e);
    ctx.beginPath();
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    if (lastPosRef.current) {
      ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }
    lastPosRef.current = pos;
  }

  function onTraceUp() { drawingRef.current = false; lastPosRef.current = null; }

  function toggleOverlay(m: typeof overlayMode) {
    setOverlayMode(prev => prev === m ? null : m);
    setSpotResult(null);
  }

  function toggleHighlight(id: string) {
    setHighlights(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function startTimer(preset: number) {
    setTimerPreset(preset);
    setTimerRemaining(preset);
    setTimerRunning(true);
    setShowTimer(true);
  }

  function switchUnit(idx: number) {
    setUnitIdx(idx);
    setPageType("focus");
    setOverlayMode(null);
    setSpotResult(null);
    setShowQuickAnswer(false);
    setRevealLine(0);
    clearTrace();
  }

  // ---- Type Your Own handlers ----
  const typeTraceHandlers = useMemo(() => makeTraceHandlers(
    typeTraceRef,
    typeTraceColorRef,
    typeDrawingRef,
    typeLastPosRef
  ), []);

  function clearTypeTrace() {
    const tc = typeTraceRef.current;
    if (!tc) return;
    const ctx = tc.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, tc.width, tc.height);
  }

  function toggleWordHighlight(lineIdx: number, wordIdx: number) {
    if (typeTrace) return;
    const key = `${lineIdx}-${wordIdx}`;
    setHighlightedWords(prev => {
      const next = new Map(prev);
      if (highlightBrush === null) {
        next.delete(key);
      } else {
        if (next.get(key) === highlightBrush) {
          next.delete(key);
        } else {
          next.set(key, highlightBrush);
        }
      }
      return next;
    });
  }

  function applyLessonTimer(totalSecs: number) {
    if (lessonTimerRef.current) clearInterval(lessonTimerRef.current);
    setLessonTimerRunning(false);
    setLessonTimerSecs(totalSecs);
    setLessonTimerTotal(totalSecs);
    setLessonTimerFinished(false);
  }

  function setPaper(p: PaperMode) {
    if (p === "dark" && typeTextColor === "#1a1a1a") {
      setTypeTextColor("#f0f0f0");
      setAutoColoredForBoard(true);
    } else if (p !== "dark" && autoColoredForBoard) {
      setTypeTextColor("#1a1a1a");
      setAutoColoredForBoard(false);
    }
    setTypePaper(p);
  }

  // ---- Guide background ----
  const typeLines = typeText.split("\n");
  const slantStyle = typeSlant === "slight" ? "skewX(-5deg)" : typeSlant === "strong" ? "skewX(-10deg)" : "none";
  const lineHeightPx = typeFontSize * typeLineSpacing;

  const paperBg = PAPER_MODES.find(p => p.id === typePaper)?.bg ?? "#f8f5f0";
  const isDark = typePaper === "dark";
  const isRuled = typePaper === "ruled";

  const guideTop = isDark ? "rgba(255,255,255,0.12)" : isRuled ? "rgba(30,100,220,0.25)" : "rgba(148,196,255,0.35)";
  const guideBase = isDark ? "rgba(255,255,255,0.22)" : isRuled ? "rgba(30,100,220,0.4)" : "rgba(100,160,255,0.5)";

  const guidesBg = typeGuides
    ? `repeating-linear-gradient(
        to bottom,
        transparent 0px,
        transparent ${lineHeightPx * 0.22}px,
        ${guideTop} ${lineHeightPx * 0.22}px,
        ${guideTop} ${lineHeightPx * 0.24}px,
        transparent ${lineHeightPx * 0.24}px,
        transparent ${lineHeightPx * 0.62}px,
        ${guideBase} ${lineHeightPx * 0.62}px,
        ${guideBase} ${lineHeightPx * 0.65}px,
        transparent ${lineHeightPx * 0.65}px,
        transparent ${lineHeightPx}px
      )`
    : "none";

  // ---- Lesson timer display values ----
  const lTimerPct = lessonTimerTotal > 0 ? lessonTimerSecs / lessonTimerTotal : 0;
  const lTimerCircumference = 2 * Math.PI * 46;
  const lTimerOffset = lTimerCircumference * (1 - lTimerPct);
  const lTimerColor = lTimerPct > 0.25 ? "#14b8a6" : lTimerPct > 0.1 ? "#f59e0b" : "#ef4444";

  // Nelson timer arc
  const timerPercent = timerPreset > 0 ? timerRemaining / timerPreset : 0;
  const timerEnd = -270 + timerPercent * 360;

  // ---- Word visibility logic (reveal mode) ----
  function wordVisible(lineIdx: number, wordIdx: number): boolean {
    if (!typeReveal) return true;
    if (typeRevealMode === "line") return lineIdx <= typeRevealLine;
    const currentToken = revealTokens[typeRevealWordIdx];
    if (!currentToken) return lineIdx === 0 && wordIdx === 0;
    if (lineIdx < currentToken.lineIdx) return true;
    if (lineIdx === currentToken.lineIdx) return wordIdx <= currentToken.wordIdx;
    return false;
  }

  // ---- Print functions ----
  function printNelson() {
    const w = window.open("", "_blank")!;
    w.document.write(`<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Playwrite+US+Modern:wght@100..400&family=Fredoka+One&display=swap" rel="stylesheet">
<style>
body{margin:0;padding:28mm 20mm;font-family:'Fredoka One',sans-serif;background:#fff;color:#111;}
h1{font-size:22pt;margin:0 0 4px;}h2{font-size:14pt;margin:0 0 12px;color:#555;}
.label{font-size:11pt;color:#777;margin-bottom:2px;}
.cursive{font-family:'Playwrite US Modern',cursive;font-weight:400;font-size:26pt;line-height:2.6;letter-spacing:0.04em;display:block;margin:8px 0;}
.words{font-family:'Playwrite US Modern',cursive;font-weight:400;font-size:22pt;margin:10px 0 4px;}
.lines{border-bottom:1px solid #aaa;height:48px;margin:8px 0;}
@media print{body{padding:15mm 18mm;}}
</style></head><body>
<h1>Handwriting Practice — Unit ${unit.num}: ${unit.title}</h1>
<h2>Date: ${date} &nbsp;|&nbsp; Subject: ${subject}</h2>
<p class="label">Learning Intention: ${li}</p>
<hr style="margin:10px 0">
<p class="label">Focus: ${unit.focus}</p>
<p class="label">Cue: "${unit.cue}"</p>
<p class="label">Word practice:</p>
<p class="words">${unit.words.join("&nbsp;&nbsp;&nbsp;")}</p>
${[0,1,2].map(() => '<div class="lines"></div>').join("")}
<p class="label">Sentence:</p>
<span class="cursive">${unit.sentence}</span>
${[0,1,2].map(() => '<div class="lines"></div>').join("")}
</body></html>`);
    w.document.close();
    setTimeout(() => { w.print(); }, 600);
  }

  function printTypeOwn() {
    const copyLineHeight = Math.max(typeFontSize * typeLineSpacing, 60);
    const printBg = isDark ? "#1a2433" : "#ffffff";
    const printTextColor = typeTextColor;

    const linesHtml = typeLines.map((line, li) => {
      const words = line.split(" ");
      const wordSpans = words.map((word, wi) => {
        if (!word) return `<span> </span>`;
        const key = `${li}-${wi}`;
        const hlColor = highlightedWords.get(key);
        const wordHtml = hlColor
          ? `<span style="background:${hlColor};border-radius:3px;padding:0 2px;">${word}</span>`
          : word;
        return wordHtml;
      }).join(" ");

      const practiceRows = Array.from({ length: typePracticeLines }, () =>
        `<div class="copy-row"></div>`
      ).join("");

      return `<div class="line-row"><span class="cursive-text">${wordSpans || "&nbsp;"}</span></div>${practiceRows}`;
    }).join("");

    const w = window.open("", "_blank")!;
    w.document.write(`<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Playwrite+US+Modern:wght@100..400&family=Fredoka+One&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;}
body{margin:0;padding:18mm 20mm;font-family:'Fredoka One',sans-serif;background:${printBg};color:${isDark ? printTextColor : "#111"};}
h1{font-size:18pt;margin:0 0 2px;}
.meta{font-size:10pt;color:${isDark ? "#aaa" : "#555"};margin-bottom:8px;}
.cursive-text{font-family:'Playwrite US Modern',cursive;font-weight:${typeFontWeight};font-size:${Math.max(typeFontSize * 0.75, 20)}pt;line-height:2.4;letter-spacing:${typeLetterSpacing}em;color:${printTextColor};}
.line-row{border-bottom:1.5px solid ${isDark ? "rgba(255,255,255,0.2)" : "#bbb"};padding:4px 0;margin:0;}
.copy-row{height:${copyLineHeight}px;border-bottom:1.5px solid ${isDark ? "rgba(255,255,255,0.1)" : "#bbb"};margin:0;}
@media print{body{padding:12mm 15mm;}}
</style></head><body>
<h1>Handwriting Practice</h1>
<div class="meta">Date: ${date} &nbsp;|&nbsp; ${subject} &nbsp;|&nbsp; ${li}</div>
${linesHtml}
</body></html>`);
    w.document.close();
    setTimeout(() => { w.print(); }, 600);
  }

  const totalRevealLines = HIGHLIGHT_TYPES.length;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0b1929] text-white" style={{ fontFamily: "'Fredoka One', sans-serif" }}>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playwrite+US+Modern:wght@100..400&display=swap');
        @media print { .no-print { display:none!important; } }
        input.field-edit { background:transparent; border:none; border-bottom:1px solid rgba(255,255,255,0.25); color:white; outline:none; width:100%; font-family:'Fredoka One',sans-serif; }
        input.field-edit:focus { border-bottom-color:#f59e0b; }
        .overlay-btn { display:flex; align-items:center; gap:5px; padding:6px 12px; border-radius:8px; font-size:13px; font-family:'Fredoka One',sans-serif; border:2px solid transparent; cursor:pointer; transition:all 0.15s; white-space:nowrap; }
        .overlay-btn.active { border-color:#f59e0b; background:#2a1f00; color:#f59e0b; }
        .overlay-btn:not(.active) { background:rgba(255,255,255,0.1); color:#e2e8f0; }
        .overlay-btn:hover:not(.active) { background:rgba(255,255,255,0.18); }
        .unit-pill { padding:5px 10px; border-radius:8px; font-size:15px; font-family:'Fredoka One',sans-serif; cursor:pointer; transition:all 0.15s; border:2px solid transparent; }
        .unit-pill.active { background:#f59e0b; color:#0b1929; border-color:#f59e0b; }
        .unit-pill:not(.active) { background:rgba(255,255,255,0.1); color:#cbd5e1; }
        .unit-pill:not(.active):hover { background:rgba(255,255,255,0.18); }
        .spot-btn { padding:10px 22px; border-radius:10px; font-size:16px; font-family:'Playwrite US Modern',cursive; font-weight:400; cursor:pointer; border:3px solid transparent; transition:all 0.15s; }
        .spot-correct { border-color:#22c55e!important; background:rgba(34,197,94,0.15)!important; }
        .spot-wrong { border-color:#ef4444!important; background:rgba(239,68,68,0.1)!important; opacity:0.6; }
        .cursive-word { font-family:'Playwrite US Modern',cursive; font-weight:400; font-style:normal; }
        .type-panel::-webkit-scrollbar { width:4px; }
        .type-panel::-webkit-scrollbar-track { background:transparent; }
        .type-panel::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.15); border-radius:4px; }
        .section-label { font-size:10px; font-weight:700; letter-spacing:0.12em; color:rgba(255,255,255,0.28); margin-bottom:6px; margin-top:2px; }
        .pill-btn { flex:1; padding:4px 0; border-radius:8px; font-size:11px; font-weight:600; transition:all 0.15s; border:none; cursor:pointer; font-family:'Fredoka One',sans-serif; }
        .pill-btn.active { background:#14b8a6; color:#000; }
        .pill-btn:not(.active) { background:rgba(255,255,255,0.1); color:rgba(255,255,255,0.6); }
        .pill-btn:not(.active):hover { background:rgba(255,255,255,0.18); }
        @keyframes lt-pulse { 0%,100%{opacity:1;} 50%{opacity:0.4;} }
        .lt-pulse { animation: lt-pulse 1s ease-in-out infinite; }
        input[type=number]::-webkit-inner-spin-button { opacity:0.5; }
      `}</style>

      {/* HEADER */}
      <header className="no-print shrink-0 bg-[#0f2235] border-b border-white/10 px-4 py-2 flex items-center gap-3">
        <button
          onClick={() => setLocation("/")}
          data-testid="hw-back"
          className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 rounded-lg px-3 py-1.5 text-sm transition-colors shrink-0"
        >
          ← Home
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xl">🖊️</span>
          <span className="text-white font-semibold text-lg leading-none">Handwriting Toolkit</span>
        </div>

        <div className="flex gap-1 shrink-0 ml-1">
          <button
            data-testid="hw-mode-nelson"
            onClick={() => setMode("nelson")}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${mode === "nelson" ? "bg-amber-500 text-black" : "bg-white/10 text-white/70 hover:bg-white/20"}`}
          >
            📖 Nelson
          </button>
          <button
            data-testid="hw-mode-type"
            onClick={() => setMode("type")}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${mode === "type" ? "bg-teal-500 text-black" : "bg-white/10 text-white/70 hover:bg-white/20"}`}
          >
            ✏️ Type Your Own
          </button>
        </div>

        <div className="flex-1 flex items-center gap-3 min-w-0 ml-2">
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-white/50 text-xs shrink-0">📅</span>
            <input data-testid="hw-date" className="field-edit text-xs" value={date} onChange={e => setDate(e.target.value)} style={{ minWidth: 80, maxWidth: 160 }} />
          </div>
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-white/50 text-xs shrink-0">📚</span>
            <input data-testid="hw-subject" className="field-edit text-xs" value={subject} onChange={e => setSubject(e.target.value)} style={{ minWidth: 60, maxWidth: 100 }} />
          </div>
          <div className="flex items-center gap-1 flex-1 min-w-0">
            <span className="text-white/50 text-xs shrink-0">🎯 LI:</span>
            <input data-testid="hw-li" className="field-edit text-xs" value={li} onChange={e => setLi(e.target.value)} />
          </div>
        </div>
      </header>

      {/* CONTENT */}
      <div className="flex-1 overflow-hidden flex">

        {/* =================== NELSON MODE =================== */}
        {mode === "nelson" && (
          <>
            {/* Left panel */}
            <div className="no-print w-72 xl:w-80 shrink-0 h-full flex flex-col p-3 gap-2 border-r border-white/10 bg-[#0f2235] overflow-hidden">
              <div className="shrink-0">
                <div className="text-xs text-white/40 mb-1">SELECT UNIT</div>
                <div className="flex flex-wrap gap-1">
                  {NELSON_UNITS.map((u, i) => (
                    <button key={u.num} data-testid={`hw-unit-${u.num}`} className={`unit-pill ${i === unitIdx ? "active" : ""}`} onClick={() => switchUnit(i)}>
                      {u.num}
                    </button>
                  ))}
                </div>
              </div>

              <div className="shrink-0 flex gap-1">
                <button
                  data-testid="hw-page-focus"
                  onClick={() => setPageType("focus")}
                  className={`flex-1 py-1.5 rounded-lg text-sm font-semibold transition-all ${pageType === "focus" ? "bg-amber-500 text-black" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
                >
                  Focus (p{unit.focusPage})
                </button>
                <button
                  data-testid="hw-page-extra"
                  onClick={() => setPageType("extra")}
                  className={`flex-1 py-1.5 rounded-lg text-sm font-semibold transition-all ${pageType === "extra" ? "bg-amber-500 text-black" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
                >
                  Extra (p{unit.extraPage})
                </button>
              </div>

              <div className="shrink-0 bg-amber-500/15 border border-amber-500/30 rounded-xl p-2.5">
                <div className="text-amber-400 text-base font-semibold">Unit {unit.num} — {unit.title}</div>
                <div className="text-amber-200/70 text-xs mt-0.5">Focus: {unit.focus}</div>
                <div className="text-white/80 text-xs mt-1.5 leading-snug italic">"{unit.cue}"</div>
              </div>

              <div className="shrink-0">
                <div className="text-xs text-white/40 mb-1">WORDS TO PRACTISE</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {unit.words.map(w => (
                    <span key={w} className="cursive-word text-xl text-amber-100">{w}</span>
                  ))}
                </div>
              </div>

              <div className="shrink-0 bg-white/5 rounded-xl p-2.5">
                <div className="text-xs text-white/40 mb-1">SENTENCE</div>
                <span className="cursive-word text-lg text-white/90 leading-relaxed">{unit.sentence}</span>
              </div>

              <div className="shrink-0">
                <div className="text-xs text-white/40 mb-1.5">🔍 SPOT THE MISTAKE — which is neater?</div>
                <div className="flex gap-2">
                  <button
                    data-testid="hw-spot-a"
                    className={`spot-btn flex-1 bg-white/10 text-white text-left leading-tight ${spotResult ? (unit.spotCorrect === "A" ? "spot-correct" : "spot-wrong") : ""}`}
                    onClick={() => setSpotResult("A")}
                  >
                    <span className="text-white/50 text-xs block mb-0.5">A</span>
                    <span className="cursive-word text-sm">{unit.spotA}</span>
                    {spotResult && <span className="block text-xs mt-0.5 text-white/60">{unit.spotANote} {unit.spotCorrect === "A" ? "✅" : "❌"}</span>}
                  </button>
                  <button
                    data-testid="hw-spot-b"
                    className={`spot-btn flex-1 bg-white/10 text-white text-left leading-tight ${spotResult ? (unit.spotCorrect === "B" ? "spot-correct" : "spot-wrong") : ""}`}
                    onClick={() => setSpotResult("B")}
                  >
                    <span className="text-white/50 text-xs block mb-0.5">B</span>
                    <span className="cursive-word text-sm">{unit.spotB}</span>
                    {spotResult && <span className="block text-xs mt-0.5 text-white/60">{unit.spotBNote} {unit.spotCorrect === "B" ? "✅" : "❌"}</span>}
                  </button>
                </div>
              </div>

              <div className="shrink-0 bg-white/5 rounded-xl p-2.5">
                <div className="text-xs text-white/40 mb-1">⚡ QUICK CHECK</div>
                <div className="text-white/90 text-sm leading-snug">{unit.quickCheck}</div>
                {showQuickAnswer
                  ? <div className="text-amber-300 text-sm mt-1.5 font-semibold">{unit.quickAnswer}</div>
                  : <button data-testid="hw-quick-reveal" className="mt-1.5 text-xs bg-white/10 hover:bg-white/20 px-3 py-1 rounded-lg transition-colors" onClick={() => setShowQuickAnswer(true)}>Reveal answer</button>
                }
              </div>
            </div>

            {/* Right panel — PDF + overlay */}
            <div className="flex-1 h-full flex flex-col relative overflow-hidden bg-[#07111c]">
              <div className="flex-1 relative overflow-hidden flex items-center justify-center" data-testid="hw-pdf-area">
                <canvas ref={pdfCanvasRef} className="max-w-full max-h-full object-contain" style={{ display: "block" }} />

                {overlayMode === "highlight" && HIGHLIGHT_TYPES.map(h => highlights.has(h.id) && (
                  <div
                    key={h.id}
                    className="absolute left-0 right-0 pointer-events-none"
                    style={{ ...h.style, background: h.color, position: "absolute" }}
                  />
                ))}

                {overlayMode === "reveal" && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute inset-0 bg-[#07111c]/90" />
                    <div
                      className="absolute left-0 right-0 bg-transparent"
                      style={{ top: `${revealLine * 12}%`, height: "13%" }}
                    />
                  </div>
                )}

                <canvas
                  ref={traceCanvasRef}
                  className="absolute inset-0"
                  style={{ pointerEvents: overlayMode === "trace" ? "auto" : "none", cursor: overlayMode === "trace" ? "crosshair" : "default", touchAction: "none" }}
                  onPointerDown={onTraceDown}
                  onPointerMove={onTraceMove}
                  onPointerUp={onTraceUp}
                  onPointerLeave={onTraceUp}
                  data-testid="hw-trace-canvas"
                />

                {overlayMode === "animate" && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="bg-black/70 rounded-2xl p-6 text-center max-w-xs">
                      <div className={`text-6xl mb-3 transition-transform duration-500 ${animatePulse ? "scale-125" : "scale-100"}`}>✍️</div>
                      <div className="text-white text-lg font-semibold leading-snug">Watch the stroke.</div>
                      <div className="text-amber-300 text-sm mt-1">Where does it START?</div>
                      <div className="text-amber-300 text-sm">Where does it EXIT?</div>
                      <button
                        className="mt-3 bg-amber-500 text-black px-4 py-1.5 rounded-lg text-sm font-semibold"
                        style={{ pointerEvents: "auto" }}
                        onClick={() => { setAnimatePulse(p => !p); }}
                      >Replay ▶</button>
                    </div>
                  </div>
                )}

                {overlayMode === "spotit" && (
                  <div className="absolute inset-0 bg-black/80 flex items-center justify-center" data-testid="hw-spotit-overlay">
                    <div className="w-full max-w-2xl p-6">
                      <div className="text-center text-white text-xl font-semibold mb-4">🔍 Which is neater?</div>
                      <div className="grid grid-cols-2 gap-4">
                        {(["A", "B"] as const).map(choice => (
                          <button
                            key={choice}
                            data-testid={`hw-spotit-${choice.toLowerCase()}`}
                            onClick={() => setSpotResult(choice)}
                            className={`rounded-2xl p-5 text-left border-4 transition-all ${spotResult
                              ? (unit.spotCorrect === choice ? "border-green-400 bg-green-900/30" : "border-red-400 bg-red-900/20 opacity-60")
                              : "border-white/20 bg-white/10 hover:bg-white/20"}`}
                          >
                            <div className="text-white/50 text-sm mb-2">{choice}</div>
                            <div className="cursive-word text-2xl text-white leading-relaxed">
                              {choice === "A" ? unit.spotA : unit.spotB}
                            </div>
                            <div className="text-white/60 text-sm mt-2">
                              {choice === "A" ? unit.spotANote : unit.spotBNote}
                            </div>
                            {spotResult && <div className="text-2xl mt-2">{unit.spotCorrect === choice ? "✅" : "❌"}</div>}
                          </button>
                        ))}
                      </div>
                      <div className="text-center mt-4">
                        <button onClick={() => setOverlayMode(null)} className="bg-white/20 hover:bg-white/30 px-6 py-2 rounded-xl text-white transition-colors">Close</button>
                      </div>
                    </div>
                  </div>
                )}

                {showTimer && (
                  <div className="absolute top-3 right-3 flex flex-col items-center" data-testid="hw-timer">
                    <svg width={90} height={90}>
                      <circle cx={45} cy={45} r={38} fill="rgba(0,0,0,0.6)" stroke="rgba(255,255,255,0.1)" strokeWidth={4} />
                      <path d={svgArc(45, 45, 33, -270, timerEnd)} fill="none" stroke={timerRemaining <= 5 ? "#ef4444" : "#f59e0b"} strokeWidth={7} strokeLinecap="round" />
                      <text x={45} y={50} textAnchor="middle" fill="white" fontSize={18} fontFamily="'Fredoka One',sans-serif">{formatTime(timerRemaining)}</text>
                    </svg>
                    <div className="flex gap-1 mt-1">
                      {TIMER_PRESETS_NELSON.map(p => (
                        <button key={p} onClick={() => startTimer(p)} className="bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded text-xs">{p}s</button>
                      ))}
                      <button onClick={() => { setTimerRunning(false); setShowTimer(false); }} className="bg-red-500/40 hover:bg-red-500/60 px-2 py-0.5 rounded text-xs">✕</button>
                    </div>
                  </div>
                )}
              </div>

              <div className="no-print shrink-0 bg-[#0f2235] border-t border-white/10 px-3 py-2 flex items-center gap-1.5 flex-wrap">
                <button data-testid="hw-overlay-animate" className={`overlay-btn ${overlayMode === "animate" ? "active" : ""}`} onClick={() => { toggleOverlay("animate"); setAnimatePulse(false); }}>🎬 Animate</button>
                <button data-testid="hw-overlay-trace" className={`overlay-btn ${overlayMode === "trace" ? "active" : ""}`} onClick={() => toggleOverlay("trace")}>✏️ Trace</button>
                {overlayMode === "trace" && <button onClick={clearTrace} className="overlay-btn text-red-300 border-red-400/40">🗑 Clear</button>}
                <button data-testid="hw-overlay-highlight" className={`overlay-btn ${overlayMode === "highlight" ? "active" : ""}`} onClick={() => toggleOverlay("highlight")}>🎨 Highlight</button>
                {overlayMode === "highlight" && HIGHLIGHT_TYPES.map(h => (
                  <button key={h.id} onClick={() => toggleHighlight(h.id)} className={`overlay-btn text-xs ${highlights.has(h.id) ? "active" : ""}`} style={{ borderColor: highlights.has(h.id) ? h.color : "transparent" }}>
                    {h.label}
                  </button>
                ))}
                <button data-testid="hw-overlay-reveal" className={`overlay-btn ${overlayMode === "reveal" ? "active" : ""}`} onClick={() => toggleOverlay("reveal")}>👁 Reveal</button>
                {overlayMode === "reveal" && (
                  <>
                    <button onClick={() => setRevealLine(r => Math.max(0, r - 1))} className="overlay-btn">▲</button>
                    <span className="text-white/60 text-xs">Line {revealLine + 1}</span>
                    <button onClick={() => setRevealLine(r => r + 1)} className="overlay-btn">▼</button>
                  </>
                )}
                <button data-testid="hw-overlay-spotit" className={`overlay-btn ${overlayMode === "spotit" ? "active" : ""}`} onClick={() => toggleOverlay("spotit")}>🔍 Spot-It</button>
                <button data-testid="hw-overlay-timer" className="overlay-btn" onClick={() => { startTimer(timerPreset); }}>⏱ {showTimer ? formatTime(timerRemaining) : "Timer"}</button>
                <div className="flex-1" />
                <button data-testid="hw-print-nelson" onClick={printNelson} className="overlay-btn bg-teal-700/50 hover:bg-teal-600/60 border-teal-400/40">🖨 Print</button>
              </div>
            </div>
          </>
        )}

        {/* =================== TYPE YOUR OWN MODE =================== */}
        {mode === "type" && (
          <>
            {/* Left panel — scrollable control dock */}
            <div className="type-panel no-print w-72 xl:w-80 shrink-0 h-full flex flex-col border-r border-white/10 bg-[#0f2235] overflow-y-auto">
              <div className="flex flex-col gap-3 p-3">

                {/* ── SECTION: TEXT ── */}
                <div>
                  <div className="section-label">TEXT</div>
                  <textarea
                    data-testid="hw-type-input"
                    value={typeText}
                    onChange={e => setTypeText(e.target.value)}
                    className="w-full h-24 bg-white/5 border border-white/15 rounded-xl p-2.5 text-white/90 text-sm resize-none outline-none focus:border-teal-400 transition-colors"
                    placeholder="Type your handwriting text here…"
                    style={{ fontFamily: "inherit" }}
                  />
                  <div className="text-[10px] text-white/30 mb-1 mt-1.5">QUICK-FILL</div>
                  <div className="flex flex-wrap gap-1">
                    {PASSAGES.map(p => (
                      <button key={p.label} data-testid={`hw-passage-${p.label}`} onClick={() => setTypeText(p.text)} className="bg-teal-700/40 hover:bg-teal-600/50 border border-teal-400/30 px-2 py-0.5 rounded-lg text-xs text-teal-200 transition-colors">
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <hr className="border-white/10" />

                {/* ── SECTION: DISPLAY ── */}
                <div>
                  <div className="section-label">DISPLAY</div>

                  {/* Ink colour */}
                  <div className="mb-2">
                    <div className="text-[10px] text-white/40 mb-1">Ink colour</div>
                    <div className="flex flex-wrap gap-1.5">
                      {INK_COLORS.map(c => (
                        <button
                          key={c.hex}
                          data-testid={`hw-ink-${c.hex.replace("#","")}`}
                          title={c.label}
                          onClick={() => { setTypeTextColor(c.hex); setAutoColoredForBoard(false); }}
                          style={{
                            width: 24, height: 24,
                            background: c.hex,
                            borderRadius: 5,
                            border: typeTextColor === c.hex ? "2px solid #f59e0b" : "2px solid rgba(255,255,255,0.15)",
                            cursor: "pointer",
                            flexShrink: 0,
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Paper */}
                  <div className="mb-2">
                    <div className="text-[10px] text-white/40 mb-1">Paper</div>
                    <div className="flex gap-1">
                      {PAPER_MODES.map(pm => (
                        <button
                          key={pm.id}
                          data-testid={`hw-paper-${pm.id}`}
                          onClick={() => setPaper(pm.id)}
                          title={pm.label}
                          className={`flex-1 py-1 rounded-lg text-xs font-semibold transition-all ${typePaper === pm.id ? "bg-teal-500 text-black" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
                        >
                          {pm.emoji}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Font size */}
                  <div className="mb-1.5">
                    <div className="flex justify-between text-[10px] text-white/40 mb-0.5"><span>Font size</span><span>{typeFontSize}px</span></div>
                    <input data-testid="hw-font-size" type="range" min={16} max={52} value={typeFontSize} onChange={e => setTypeFontSize(+e.target.value)} className="w-full accent-teal-400" />
                  </div>

                  {/* Font weight */}
                  <div className="mb-1.5">
                    <div className="text-[10px] text-white/40 mb-1">Weight</div>
                    <div className="flex gap-1">
                      {([["Thin", 100], ["Regular", 300], ["Bold", 400]] as const).map(([label, w]) => (
                        <button
                          key={w}
                          data-testid={`hw-weight-${label.toLowerCase()}`}
                          onClick={() => setTypeFontWeight(w)}
                          className={`pill-btn ${typeFontWeight === w ? "active" : ""}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Letter spacing */}
                  <div className="mb-1.5">
                    <div className="flex justify-between text-[10px] text-white/40 mb-0.5"><span>Letter spacing</span><span>{typeLetterSpacing.toFixed(2)}em</span></div>
                    <input data-testid="hw-letter-spacing" type="range" min={0} max={0.3} step={0.01} value={typeLetterSpacing} onChange={e => setTypeLetterSpacing(+e.target.value)} className="w-full accent-teal-400" />
                  </div>

                  {/* Line spacing */}
                  <div className="mb-1.5">
                    <div className="flex justify-between text-[10px] text-white/40 mb-0.5"><span>Line spacing</span><span>{typeLineSpacing.toFixed(1)}×</span></div>
                    <input data-testid="hw-line-spacing" type="range" min={1.4} max={3.0} step={0.1} value={typeLineSpacing} onChange={e => setTypeLineSpacing(+e.target.value)} className="w-full accent-teal-400" />
                  </div>

                  {/* Slant */}
                  <div className="mb-1.5">
                    <div className="text-[10px] text-white/40 mb-1">Slant</div>
                    <div className="flex gap-1">
                      {(["none", "slight", "strong"] as const).map(s => (
                        <button key={s} data-testid={`hw-slant-${s}`} onClick={() => setTypeSlant(s)} className={`pill-btn ${typeSlant === s ? "active" : ""}`}>
                          {s === "none" ? "None" : s === "slight" ? "Slight" : "Strong"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Guides toggle */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-white/40">Handwriting guides</span>
                    <button data-testid="hw-guides-toggle" onClick={() => setTypeGuides(g => !g)} className={`px-3 py-0.5 rounded-lg text-xs font-semibold transition-all ${typeGuides ? "bg-teal-500 text-black" : "bg-white/10 text-white/60"}`}>
                      {typeGuides ? "On" : "Off"}
                    </button>
                  </div>
                </div>

                <hr className="border-white/10" />

                {/* ── SECTION: WRITING AIDS ── */}
                <div>
                  <div className="section-label">WRITING AIDS</div>

                  {/* Copy lines */}
                  <div className="mb-3">
                    <div className="text-[10px] text-white/40 mb-1">Copy lines (per model line)</div>
                    <div className="flex gap-1">
                      {([0, 1, 2, 3] as const).map(n => (
                        <button
                          key={n}
                          data-testid={`hw-practice-${n}`}
                          onClick={() => setTypePracticeLines(n)}
                          className={`pill-btn ${typePracticeLines === n ? "active" : ""}`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Highlight words */}
                  <div>
                    <div className="text-[10px] text-white/40 mb-1">Highlight words</div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      {WORD_HIGHLIGHT_BRUSHES.map(b => (
                        <button
                          key={b.testId}
                          data-testid={`hw-hlbrush-${b.testId}`}
                          title={b.label}
                          onClick={() => setHighlightBrush(b.color)}
                          style={{
                            width: 24, height: 24,
                            background: b.color,
                            borderRadius: 5,
                            border: highlightBrush === b.color ? "2px solid #f59e0b" : "2px solid rgba(255,255,255,0.15)",
                            cursor: "pointer",
                            flexShrink: 0,
                          }}
                        />
                      ))}
                      <button
                        data-testid="hw-hlbrush-erase"
                        title="Erase"
                        onClick={() => setHighlightBrush(null)}
                        style={{
                          width: 24, height: 24,
                          borderRadius: 5,
                          border: highlightBrush === null ? "2px solid #f59e0b" : "2px solid rgba(255,255,255,0.2)",
                          cursor: "pointer",
                          background: "rgba(255,255,255,0.1)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 12, color: "rgba(255,255,255,0.6)",
                          flexShrink: 0,
                        }}
                      >✕</button>
                      <button
                        data-testid="hw-hlclear"
                        onClick={() => setHighlightedWords(new Map())}
                        className="ml-auto text-[10px] bg-red-900/40 hover:bg-red-800/50 text-red-300 px-2 py-0.5 rounded-lg transition-colors"
                      >
                        Clear all
                      </button>
                    </div>
                    <div className="text-[10px] text-white/25 leading-tight">Tap words in the preview to mark them. {typeTrace ? "(Trace mode — disable trace to highlight)" : ""}</div>
                  </div>
                </div>

                <hr className="border-white/10" />

                {/* ── SECTION: TEACHER TOOLS ── */}
                <div>
                  <div className="section-label">TEACHER TOOLS</div>

                  {/* Reveal */}
                  <div className="mb-3">
                    <div className="text-[10px] text-white/40 mb-1">Reveal mode</div>
                    <div className="flex gap-1.5 mb-1.5">
                      <button
                        data-testid="hw-reveal-toggle"
                        onClick={() => { setTypeReveal(r => !r); setTypeRevealLine(0); setTypeRevealWordIdx(0); }}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${typeReveal ? "bg-amber-500 text-black" : "bg-white/10 text-white/70 hover:bg-white/20"}`}
                      >
                        👁 {typeReveal ? "Reveal ON" : "Reveal OFF"}
                      </button>
                    </div>
                    {typeReveal && (
                      <div className="space-y-1.5">
                        <div className="flex gap-1">
                          <button
                            data-testid="hw-reveal-mode-line"
                            onClick={() => setTypeRevealMode("line")}
                            className={`pill-btn ${typeRevealMode === "line" ? "active" : ""}`}
                          >by Line</button>
                          <button
                            data-testid="hw-reveal-mode-word"
                            onClick={() => setTypeRevealMode("word")}
                            className={`pill-btn ${typeRevealMode === "word" ? "active" : ""}`}
                          >by Word</button>
                        </div>
                        <div className="flex gap-1 items-center justify-between">
                          <button
                            data-testid="hw-reveal-prev"
                            onClick={() => {
                              if (typeRevealMode === "line") setTypeRevealLine(l => Math.max(0, l - 1));
                              else setTypeRevealWordIdx(i => Math.max(0, i - 1));
                            }}
                            className="bg-white/10 hover:bg-white/20 w-8 h-8 rounded-lg text-sm flex items-center justify-center"
                          >◀</button>
                          <span className="text-xs text-white/60 text-center">
                            {typeRevealMode === "line"
                              ? `Line ${typeRevealLine + 1} / ${typeLines.length}`
                              : `Word ${typeRevealWordIdx + 1} / ${revealTokens.length}`
                            }
                          </span>
                          <button
                            data-testid="hw-reveal-next"
                            onClick={() => {
                              if (typeRevealMode === "line") setTypeRevealLine(l => Math.min(typeLines.length - 1, l + 1));
                              else setTypeRevealWordIdx(i => Math.min(revealTokens.length - 1, i + 1));
                            }}
                            className="bg-white/10 hover:bg-white/20 w-8 h-8 rounded-lg text-sm flex items-center justify-center"
                          >▶</button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Trace */}
                  <div className="mb-3">
                    <div className="text-[10px] text-white/40 mb-1">Trace overlay</div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <button
                        data-testid="hw-type-trace-toggle"
                        onClick={() => setTypeTrace(t => !t)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${typeTrace ? "bg-amber-500 text-black" : "bg-white/10 text-white/70 hover:bg-white/20"}`}
                      >
                        ✏️ {typeTrace ? "Tracing ON" : "Trace"}
                      </button>
                      {typeTrace && (
                        <button
                          data-testid="hw-type-trace-clear"
                          onClick={clearTypeTrace}
                          className="bg-red-900/40 hover:bg-red-800/50 text-red-300 px-2 py-1.5 rounded-lg text-xs"
                        >
                          🗑 Clear
                        </button>
                      )}
                    </div>
                    {typeTrace && (
                      <div className="flex gap-1.5">
                        {(["#facc15","#ef4444","#3b82f6","#ffffff"] as const).map((c, ci) => {
                          const names = ["yellow","red","blue","white"];
                          return (
                            <button
                              key={c}
                              data-testid={`hw-type-trace-${names[ci]}`}
                              onClick={() => setTypeTraceColor(c)}
                              style={{
                                width: 24, height: 24,
                                background: c,
                                borderRadius: 5,
                                border: typeTraceColor === c ? "2px solid #f59e0b" : "2px solid rgba(255,255,255,0.15)",
                                cursor: "pointer",
                              }}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Lesson Timer */}
                  <div>
                    <div className="text-[10px] text-white/40 mb-1.5">Lesson Timer</div>

                    {/* Quick presets */}
                    <div className="flex gap-1 mb-2">
                      {LESSON_TIMER_PRESETS.map(m => (
                        <button
                          key={m}
                          data-testid={`hw-timer-${m}`}
                          onClick={() => { setLessonTimerMins(m); setLessonTimerSecInput(0); applyLessonTimer(m * 60); }}
                          className={`pill-btn ${lessonTimerTotal === m * 60 && lessonTimerSecs === lessonTimerTotal ? "active" : ""}`}
                        >
                          {m}m
                        </button>
                      ))}
                    </div>

                    {/* Custom input */}
                    <div className="flex items-center gap-1 mb-2">
                      <input
                        data-testid="hw-timer-custom-min"
                        type="number"
                        min={0}
                        max={99}
                        value={lessonTimerMins}
                        onChange={e => setLessonTimerMins(Math.max(0, +e.target.value))}
                        className="w-12 bg-white/10 border border-white/20 rounded-lg text-white text-xs text-center py-1 outline-none focus:border-teal-400"
                      />
                      <span className="text-white/40 text-xs">min</span>
                      <input
                        data-testid="hw-timer-custom-sec"
                        type="number"
                        min={0}
                        max={59}
                        value={lessonTimerSecInput}
                        onChange={e => setLessonTimerSecInput(Math.min(59, Math.max(0, +e.target.value)))}
                        className="w-12 bg-white/10 border border-white/20 rounded-lg text-white text-xs text-center py-1 outline-none focus:border-teal-400"
                      />
                      <span className="text-white/40 text-xs">sec</span>
                      <button
                        data-testid="hw-timer-set"
                        onClick={() => applyLessonTimer(lessonTimerMins * 60 + lessonTimerSecInput)}
                        className="bg-teal-700/50 hover:bg-teal-600/60 text-teal-200 px-2 py-1 rounded-lg text-xs"
                      >Set</button>
                    </div>

                    {/* Timer readout */}
                    <div className={`text-center text-3xl font-mono mb-2 ${lessonTimerFinished ? "text-red-400 lt-pulse" : "text-teal-300"}`}>
                      {lessonTimerFinished ? "Time's up! ✋" : formatTime(lessonTimerSecs)}
                    </div>

                    {/* Controls */}
                    <div className="flex gap-1 mb-2">
                      <button
                        data-testid="hw-timer-start"
                        onClick={() => { setLessonTimerFinished(false); setLessonTimerRunning(true); }}
                        disabled={lessonTimerRunning || lessonTimerFinished}
                        className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        ▶ Start
                      </button>
                      <button
                        data-testid="hw-timer-pause"
                        onClick={() => setLessonTimerRunning(false)}
                        disabled={!lessonTimerRunning}
                        className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-amber-600/60 hover:bg-amber-500/70 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        ⏸ Pause
                      </button>
                      <button
                        data-testid="hw-timer-reset"
                        onClick={() => applyLessonTimer(lessonTimerTotal)}
                        className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white/70 transition-all"
                      >
                        ↺ Reset
                      </button>
                    </div>

                    <div className="flex gap-1 mb-2">
                      <button
                        data-testid="hw-timer-minus"
                        onClick={() => setLessonTimerSecs(s => Math.max(0, s - 60))}
                        className="flex-1 py-1 rounded-lg text-xs bg-white/10 hover:bg-white/20 text-white/60"
                      >−1 min</button>
                      <button
                        data-testid="hw-timer-plus"
                        onClick={() => { setLessonTimerSecs(s => s + 60); setLessonTimerTotal(t => t + 60); }}
                        className="flex-1 py-1 rounded-lg text-xs bg-white/10 hover:bg-white/20 text-white/60"
                      >+1 min</button>
                      <button
                        data-testid="hw-timer-show"
                        onClick={() => setLessonTimerVisible(v => !v)}
                        className={`flex-1 py-1 rounded-lg text-xs font-semibold transition-all ${lessonTimerVisible ? "bg-teal-500 text-black" : "bg-white/10 text-white/60"}`}
                      >
                        {lessonTimerVisible ? "👁 Shown" : "👁 Show"}
                      </button>
                    </div>
                  </div>
                </div>

                <hr className="border-white/10" />

                {/* ── SECTION: ACTIONS ── */}
                <div className="pb-2">
                  <div className="section-label">ACTIONS</div>
                  <button
                    data-testid="hw-print-type"
                    onClick={printTypeOwn}
                    className="w-full py-2 rounded-xl text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors"
                  >
                    🖨 Print for pupils
                  </button>
                </div>

              </div>
            </div>

            {/* Right panel — cursive preview */}
            <div
              ref={typePreviewRef}
              data-testid="hw-type-preview"
              className="flex-1 h-full overflow-y-auto relative"
              style={{ background: paperBg }}
            >
              {/* Content area with guides */}
              <div
                className="min-h-full p-5"
                style={{
                  backgroundImage: guidesBg,
                  backgroundSize: `100% ${lineHeightPx}px`,
                  backgroundAttachment: "local",
                }}
              >
                {typeLines.map((line, i) => {
                  const words = line.split(" ");

                  // Build word/space render
                  let wordIdx = -1;
                  const spans = words.map((word, wi) => {
                    if (!word) return <span key={`sp-${wi}`}> </span>;
                    wordIdx++;
                    const localWordIdx = wordIdx;
                    const key = `${i}-${localWordIdx}`;
                    const hlColor = highlightedWords.get(key);
                    const vis = wordVisible(i, localWordIdx);
                    return (
                      <span
                        key={key}
                        data-testid={`hw-word-${i}-${localWordIdx}`}
                        onClick={() => toggleWordHighlight(i, localWordIdx)}
                        style={{
                          background: hlColor ?? "transparent",
                          borderRadius: 3,
                          cursor: typeTrace ? "crosshair" : "pointer",
                          padding: "0 2px",
                          transition: "background 0.15s, opacity 0.2s",
                          opacity: vis ? 1 : 0,
                          display: "inline-block",
                        }}
                      >
                        {word}
                      </span>
                    );
                  });

                  // Interleave spaces
                  const rendered: React.ReactNode[] = [];
                  spans.forEach((span, si) => {
                    rendered.push(span);
                    if (si < spans.length - 1) rendered.push(<span key={`gap-${i}-${si}`}> </span>);
                  });

                  return (
                    <div key={i}>
                      <div
                        data-testid={`hw-preview-line-${i}`}
                        style={{
                          fontFamily: "'Playwrite US Modern', cursive",
                          fontWeight: typeFontWeight,
                          fontSize: typeFontSize,
                          letterSpacing: `${typeLetterSpacing}em`,
                          lineHeight: typeLineSpacing,
                          color: typeTextColor,
                          transform: slantStyle !== "none" ? slantStyle : undefined,
                          transformOrigin: "left center",
                          height: `${lineHeightPx}px`,
                          display: "flex",
                          alignItems: "flex-end",
                          paddingBottom: "6px",
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {line ? rendered : <span>&nbsp;</span>}
                      </div>

                      {/* Practice lines */}
                      {Array.from({ length: typePracticeLines }, (_, pi) => (
                        <div
                          key={`practice-${i}-${pi}`}
                          style={{
                            height: lineHeightPx,
                            borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"}`,
                            flexShrink: 0,
                          }}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>

              {/* Trace canvas overlay */}
              <canvas
                ref={typeTraceRef}
                className="absolute inset-0 w-full h-full"
                style={{
                  pointerEvents: typeTrace ? "auto" : "none",
                  cursor: typeTrace ? "crosshair" : "default",
                  zIndex: 15,
                  touchAction: "none",
                }}
                onPointerDown={typeTraceHandlers.onDown}
                onPointerMove={typeTraceHandlers.onMove}
                onPointerUp={typeTraceHandlers.onUp}
                onPointerLeave={typeTraceHandlers.onUp}
                data-testid="hw-type-trace-canvas"
              />

              {/* Lesson timer overlay widget */}
              {lessonTimerVisible && (
                <div
                  className="absolute top-4 right-4 z-20 flex flex-col items-center"
                  style={{
                    background: "rgba(0,0,0,0.75)",
                    backdropFilter: "blur(8px)",
                    borderRadius: 20,
                    padding: "16px 20px",
                    minWidth: 140,
                    boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                  }}
                >
                  {/* Close button */}
                  <button
                    onClick={() => setLessonTimerVisible(false)}
                    className="absolute top-2 right-2 text-white/40 hover:text-white/80 text-xs w-5 h-5 flex items-center justify-center rounded-full"
                  >✕</button>

                  {/* SVG ring */}
                  <svg width={120} height={120} style={{ overflow: "visible" }}>
                    <circle cx={60} cy={60} r={46} fill="rgba(0,0,0,0.3)" stroke="rgba(255,255,255,0.1)" strokeWidth={6} />
                    <circle
                      cx={60} cy={60} r={46}
                      fill="none"
                      stroke={lessonTimerFinished ? "#ef4444" : lTimerColor}
                      strokeWidth={8}
                      strokeLinecap="round"
                      strokeDasharray={lTimerCircumference}
                      strokeDashoffset={lessonTimerFinished ? 0 : lTimerOffset}
                      transform="rotate(-90 60 60)"
                      style={{ transition: "stroke-dashoffset 1s linear, stroke 0.5s" }}
                      className={lessonTimerFinished ? "lt-pulse" : ""}
                    />
                    {lessonTimerFinished ? (
                      <text x={60} y={66} textAnchor="middle" fill="#ef4444" fontSize={22} fontFamily="'Fredoka One',sans-serif">✋</text>
                    ) : (
                      <text x={60} y={68} textAnchor="middle" fill="white" fontSize={28} fontFamily="'Fredoka One',sans-serif" fontWeight="bold">{formatTime(lessonTimerSecs)}</text>
                    )}
                  </svg>

                  <div className="text-white/50 text-xs mt-1 text-center">
                    {lessonTimerFinished ? "Time's up!" : "Lesson Timer"}
                  </div>

                  {/* Quick controls on widget */}
                  <div className="flex gap-1 mt-2">
                    {!lessonTimerRunning && !lessonTimerFinished && (
                      <button
                        onClick={() => setLessonTimerRunning(true)}
                        className="bg-teal-600/80 hover:bg-teal-500 text-white px-3 py-1 rounded-lg text-xs"
                      >▶</button>
                    )}
                    {lessonTimerRunning && (
                      <button
                        onClick={() => setLessonTimerRunning(false)}
                        className="bg-amber-600/80 hover:bg-amber-500 text-white px-3 py-1 rounded-lg text-xs"
                      >⏸</button>
                    )}
                    <button
                      onClick={() => applyLessonTimer(lessonTimerTotal)}
                      className="bg-white/15 hover:bg-white/25 text-white px-2 py-1 rounded-lg text-xs"
                    >↺</button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
