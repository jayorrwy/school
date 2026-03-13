import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Pupil } from "@shared/schema";

// ── Constants ──────────────────────────────────────────────────────────────

const GLASGOW_STATIONS = [
  "Hillhead","Kelvinbridge","St George's Cross","Cowcaddens",
  "Buchanan Street","St Enoch","Bridge Street","West Street",
  "Shields Road","Kinning Park","Cessnock","Ibrox",
  "Govan","Partick","Kelvinhall",
];

const SUBWAY_COLOURS = [
  { name:"Cream",      hex:"#F5F0DC" }, { name:"Pale Blue",  hex:"#A8C8E0" },
  { name:"Terracotta", hex:"#C1663A" }, { name:"Mint Green", hex:"#7DC5A0" },
  { name:"Deep Red",   hex:"#8B1A1A" }, { name:"Mustard",    hex:"#D4A017" },
  { name:"Slate Grey", hex:"#6B7A8D" }, { name:"Warm White", hex:"#FAF7F0" },
  { name:"Navy",       hex:"#1B2A4A" }, { name:"Pale Yellow",hex:"#F5E6A0" },
  { name:"Brick Red",  hex:"#A0522D" }, { name:"Sky Blue",   hex:"#87CEEB" },
];

const SUBWAY_IMAGES = [
  { src:"/subway/platform-train.jpg",    label:"Platform — new train" },
  { src:"/subway/train-arriving.jpg",    label:"Train arriving" },
  { src:"/subway/new-train.jpg",         label:"New SPT train" },
  { src:"/subway/old-train.jpg",         label:"Old SPT train" },
  { src:"/subway/interior-new.jpg",      label:"New train inside" },
  { src:"/subway/interior-old.jpg",      label:"Old train inside" },
  { src:"/subway/mint-station.jpg",      label:"Station walls" },
  { src:"/subway/west-street.jpg",       label:"West Street" },
  { src:"/subway/subway-map.png",        label:"Route map" },
  { src:"/subway/interiors-compare.jpg", label:"Old vs new" },
];

const S1_STEPS = ["Choose your station","Choose wall colour","Choose platform colour","Look at reference photos","Sketch your design","Check your plan"];
const S3_STEPS = ["Rate your model","Write about your work","Finish up!"];

// ── Types ──────────────────────────────────────────────────────────────────

interface S1State { step:number; station:string; wallColour:string; wallColourName:string; platformColour:string; platformColourName:string; drawingDataUrl:string; complete:boolean; }
interface S2State { visited:boolean; }
interface S3State { step:number; stars:number; well:string; tricky:string; again:string; learned:string; complete:boolean; }
interface PupilState { name:string; stuck:boolean; s1:S1State; s2:S2State; s3:S3State; }

const defaultS1: S1State = { step:0, station:"", wallColour:"", wallColourName:"", platformColour:"", platformColourName:"", drawingDataUrl:"", complete:false };
const defaultS2: S2State = { visited:false };
const defaultS3: S3State = { step:0, stars:0, well:"", tricky:"", again:"", learned:"", complete:false };

type Screen = "welcome"|"home"|"s1"|"s2"|"s3";

// ── Animated Subway Train ──────────────────────────────────────────────────

function SubwayTrain({ y = 0, opacity = 1 }: { y?: number; opacity?: number }) {
  return (
    <motion.svg
      viewBox="0 0 200 60"
      className="w-48 h-14"
      style={{ opacity, filter: "drop-shadow(0 4px 12px rgba(244,121,32,0.4))" }}
      initial={{ x: "-110%" }}
      animate={{ x: "110vw" }}
      transition={{ duration: 9, repeat: Infinity, repeatDelay: 3, ease: "linear" }}
    >
      <rect x="4" y="10" width="192" height="42" rx="8" fill="#F47920" />
      <rect x="4" y="10" width="192" height="14" rx="4" fill="#FF9A45" />
      <rect x="10" y="14" width="22" height="8" rx="2" fill="#0a0e1a" opacity="0.7" />
      <rect x="38" y="14" width="22" height="8" rx="2" fill="#0a0e1a" opacity="0.7" />
      <rect x="66" y="14" width="22" height="8" rx="2" fill="#0a0e1a" opacity="0.7" />
      <rect x="94" y="14" width="22" height="8" rx="2" fill="#0a0e1a" opacity="0.7" />
      <rect x="122" y="14" width="22" height="8" rx="2" fill="#0a0e1a" opacity="0.7" />
      <rect x="150" y="14" width="22" height="8" rx="2" fill="#0a0e1a" opacity="0.7" />
      <rect x="10" y="26" width="36" height="22" rx="4" fill="#0a0e1a" opacity="0.5" />
      <rect x="54" y="26" width="94" height="22" rx="4" fill="#0a0e1a" opacity="0.3" />
      <rect x="156" y="26" width="32" height="22" rx="4" fill="#0a0e1a" opacity="0.5" />
      <circle cx="28" cy="55" r="6" fill="#1c2538" stroke="#F47920" strokeWidth="2" />
      <circle cx="80" cy="55" r="6" fill="#1c2538" stroke="#F47920" strokeWidth="2" />
      <circle cx="130" cy="55" r="6" fill="#1c2538" stroke="#F47920" strokeWidth="2" />
      <circle cx="172" cy="55" r="6" fill="#1c2538" stroke="#F47920" strokeWidth="2" />
    </motion.svg>
  );
}

// ── SPT Roundel ────────────────────────────────────────────────────────────

function Roundel({ size = 100, station = "SPT" }: { size?: number; station?: string }) {
  return (
    <motion.svg
      viewBox="0 0 100 100"
      width={size} height={size}
      animate={{ rotate: 360 }}
      transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
    >
      <circle cx="50" cy="50" r="48" fill="none" stroke="#F47920" strokeWidth="8" />
      <rect x="4" y="40" width="92" height="20" rx="0" fill="#F47920" />
      <rect x="4" y="40" width="92" height="20" rx="0" fill="#F47920" />
      <text x="50" y="55" textAnchor="middle" fontSize="11" fontWeight="bold" fontFamily="Fredoka One, sans-serif" fill="white">{station}</text>
    </motion.svg>
  );
}

// ── Track Lines ────────────────────────────────────────────────────────────

function TrackLines() {
  return (
    <div className="absolute bottom-0 left-0 right-0 overflow-hidden h-14 pointer-events-none">
      <div className="absolute bottom-6 left-0 right-0 h-0.5 bg-[#F47920]/30" />
      <div className="absolute bottom-4 left-0 right-0 h-0.5 bg-[#F47920]/15" />
      <SubwayTrain />
    </div>
  );
}

// ── Confetti ───────────────────────────────────────────────────────────────

function Confetti() {
  const pieces = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    delay: Math.random() * 1.5,
    color: ["#F47920","#FFD700","#22c55e","#3b82f6","#ec4899","#a855f7"][i % 6],
    size: 8 + Math.random() * 8,
  }));
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map(p => (
        <motion.div
          key={p.id}
          className="absolute top-0 rounded-sm"
          style={{ left: p.left, width: p.size, height: p.size, background: p.color }}
          initial={{ y: -20, rotate: 0, opacity: 1 }}
          animate={{ y: "105vh", rotate: 720, opacity: [1,1,0] }}
          transition={{ delay: p.delay, duration: 2.5 + Math.random(), ease: "easeIn" }}
        />
      ))}
    </div>
  );
}

// ── Drawing Canvas ─────────────────────────────────────────────────────────

type DrawTool = "draw" | "erase" | "line" | "rect" | "oval" | "text";

const CANVAS_COLOURS = [
  { hex:"#F47920", label:"SPT Orange" },
  { hex:"#FFFFFF", label:"White" },
  { hex:"#F0EDD8", label:"Cream" },
  { hex:"#6EC4A7", label:"Mint" },
  { hex:"#C8C8C8", label:"Light grey" },
  { hex:"#888888", label:"Mid grey" },
  { hex:"#444444", label:"Dark grey" },
  { hex:"#000000", label:"Black" },
  { hex:"#CC3300", label:"Red" },
  { hex:"#FFD700", label:"Yellow" },
  { hex:"#2A6B7C", label:"Teal" },
  { hex:"#3D7AB5", label:"Blue" },
];

const TOOL_BTNS: { id: DrawTool; icon: string; label: string }[] = [
  { id:"draw",  icon:"✏️", label:"Pencil" },
  { id:"erase", icon:"🧹", label:"Erase" },
  { id:"line",  icon:"╱",  label:"Line" },
  { id:"rect",  icon:"▭",  label:"Rect" },
  { id:"oval",  icon:"⬭",  label:"Oval" },
  { id:"text",  icon:"T",  label:"Text" },
];

const W = 800, H = 480;

function initBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#FFF8EE";
  ctx.fillRect(0, 0, W, H);
  // dashed shoebox outline
  ctx.strokeStyle = "#F47920";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  const pad = 28;
  ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
  ctx.setLineDash([]);
  // platform floor strip
  ctx.fillStyle = "#E8DCBA";
  ctx.fillRect(pad, H - pad - 36, W - pad * 2, 36);
  ctx.fillStyle = "#B89A60";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("Platform floor", pad + 12, H - pad - 14);
  // hint label
  ctx.fillStyle = "#C4AE80";
  ctx.font = "12px sans-serif";
  ctx.fillText("← your shoebox scene →", W / 2 - 80, pad + 20);
}

function DrawingCanvas({ onSave }: { onSave: (dataUrl: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const snapshotRef = useRef<ImageData | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const drawing = useRef(false);

  const [tool, setTool] = useState<DrawTool>("draw");
  const [colour, setColour] = useState("#F47920");
  const [brushSize, setBrushSize] = useState(6);
  const [textInput, setTextInput] = useState<{ x: number; y: number; visible: boolean; val: string }>({ x: 0, y: 0, visible: false, val: "" });
  const [fontSize, setFontSize] = useState(22);

  // Initialise canvas once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    initBackground(ctx);
  }, []);

  const getPos = useCallback((e: MouseEvent | TouchEvent | React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const t = ("touches" in e && e.touches.length > 0) ? (e as any).touches[0] : e;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (t.clientX - rect.left) * scaleX,
      y: (t.clientY - rect.top) * scaleY,
      px: t.clientX - rect.left,
      py: t.clientY - rect.top,
    };
  }, []);

  const saveSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    snapshotRef.current = canvas.getContext("2d")!.getImageData(0, 0, W, H);
  }, []);

  const restoreSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !snapshotRef.current) return;
    canvas.getContext("2d")!.putImageData(snapshotRef.current, 0, 0);
  }, []);

  const drawShape = useCallback((ctx: CanvasRenderingContext2D, sx: number, sy: number, ex: number, ey: number) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    if (tool === "line") {
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    } else if (tool === "rect") {
      ctx.strokeRect(sx, sy, ex - sx, ey - sy);
    } else if (tool === "oval") {
      const rx = Math.abs(ex - sx) / 2;
      const ry = Math.abs(ey - sy) / 2;
      const cx = (sx + ex) / 2;
      const cy = (sy + ey) / 2;
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, [colour, brushSize, tool]);

  const stampText = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !textInput.val.trim()) return;
    const ctx = canvas.getContext("2d")!;
    ctx.font = `bold ${fontSize}px Fredoka One, Nunito, sans-serif`;
    ctx.fillStyle = colour;
    ctx.fillText(textInput.val, textInput.x, textInput.y);
    onSave(canvas.toDataURL());
    setTextInput(t => ({ ...t, visible: false, val: "" }));
  }, [textInput, colour, fontSize, onSave]);

  const handlePointerDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault();
    const pos = getPos(e as any, canvas);

    if (tool === "text") {
      setTextInput({ x: pos.x, y: pos.y, visible: true, val: "" });
      return;
    }

    drawing.current = true;
    startPosRef.current = { x: pos.x, y: pos.y };

    if (tool === "draw" || tool === "erase") {
      const ctx = canvas.getContext("2d")!;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    } else {
      saveSnapshot();
    }
  }, [tool, getPos, saveSnapshot]);

  const handlePointerMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas || !drawing.current) return;
    e.preventDefault();
    const pos = getPos(e as any, canvas);
    const ctx = canvas.getContext("2d")!;

    if (tool === "draw") {
      ctx.lineWidth = brushSize;
      ctx.lineCap = "round";
      ctx.strokeStyle = colour;
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    } else if (tool === "erase") {
      ctx.lineWidth = brushSize * 4;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#FFF8EE";
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    } else if (startPosRef.current && (tool === "line" || tool === "rect" || tool === "oval")) {
      restoreSnapshot();
      drawShape(ctx, startPosRef.current.x, startPosRef.current.y, pos.x, pos.y);
    }
  }, [tool, brushSize, colour, getPos, restoreSnapshot, drawShape]);

  const handlePointerUp = useCallback(() => {
    if (!drawing.current) return;
    drawing.current = false;
    startPosRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) onSave(canvas.toDataURL());
  }, [onSave]);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    initBackground(ctx);
    onSave(canvas.toDataURL());
  }, [onSave]);

  return (
    <div className="space-y-3">
      {/* Tool selector */}
      <div className="flex gap-1.5 flex-wrap">
        {TOOL_BTNS.map(t => (
          <button key={t.id} onClick={() => setTool(t.id)}
            className="flex-1 min-w-[44px] py-2.5 rounded-xl font-black text-sm transition-all flex flex-col items-center gap-0.5"
            style={{ background:tool===t.id ? "#F47920" : "#1c2538", color:tool===t.id ? "#fff" : "#8899bb", fontFamily:"'Fredoka One', cursive" }}>
            <span className="text-base leading-none">{t.icon}</span>
            <span className="text-[9px] font-bold uppercase tracking-wide leading-none">{t.label}</span>
          </button>
        ))}
        <button onClick={clearCanvas} className="flex-1 min-w-[44px] py-2.5 rounded-xl font-black text-sm bg-[#1c2538] text-[#8899bb] hover:bg-[#2a3550] transition-all flex flex-col items-center gap-0.5">
          <span className="text-base leading-none">🗑</span>
          <span className="text-[9px] font-bold uppercase tracking-wide leading-none">Clear</span>
        </button>
      </div>

      {/* Colour palette */}
      <div className="flex gap-2 flex-wrap items-center">
        <span className="text-[#8899bb] text-xs font-bold">Colour:</span>
        <div className="flex gap-1.5 flex-wrap">
          {CANVAS_COLOURS.map(c => (
            <button key={c.hex} onClick={() => setColour(c.hex)} title={c.label}
              className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
              style={{ background:c.hex, borderColor:colour===c.hex ? "#fff" : "transparent", transform:colour===c.hex ? "scale(1.3)" : "scale(1)", boxShadow:colour===c.hex ? "0 0 0 2px #F47920" : "none" }} />
          ))}
        </div>
      </div>

      {/* Brush size + font size */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-[#8899bb] text-xs font-bold w-16">{tool === "text" ? "Font:" : "Size:"}</span>
        {tool === "text" ? (
          <input type="range" min={14} max={60} value={fontSize} onChange={e => setFontSize(Number(e.target.value))} className="flex-1 accent-[#F47920]" />
        ) : (
          <input type="range" min={2} max={40} value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} className="flex-1 accent-[#F47920]" />
        )}
        <span className="text-[#F47920] font-black text-sm w-7 text-center">
          {tool === "text" ? fontSize : brushSize}
        </span>
      </div>

      {/* Canvas */}
      <div className="relative rounded-xl overflow-hidden border-2 border-[#2a3550]" style={{ background:"#141929" }}>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full block"
          style={{ touchAction:"none", cursor: tool === "text" ? "text" : tool === "erase" ? "cell" : "crosshair" }}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onMouseLeave={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
        />

        {/* Floating text input */}
        {textInput.visible && (
          <div
            className="absolute flex items-center"
            style={{
              left: `${(textInput.x / W) * 100}%`,
              top: `${(textInput.y / H) * 100}%`,
              transform: "translate(-4px, -80%)",
            }}
          >
            <input
              autoFocus
              value={textInput.val}
              onChange={e => setTextInput(t => ({ ...t, val: e.target.value }))}
              onKeyDown={e => { if (e.key === "Enter") stampText(); if (e.key === "Escape") setTextInput(t => ({ ...t, visible: false })); }}
              onBlur={stampText}
              className="outline-none border-b-2 border-dashed bg-transparent px-1"
              style={{ color: colour, fontFamily:"'Fredoka One', cursive", fontSize: `${Math.max(12, fontSize * 0.65)}px`, fontWeight:"bold", borderColor: colour, minWidth: 80 }}
              placeholder="Type here…"
            />
          </div>
        )}
      </div>

      {tool === "text" && (
        <p className="text-xs text-center" style={{ color:"#8899bb" }}>Tap on the canvas where you want to add text, then type and press Enter</p>
      )}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function SubwayPupil() {
  const queryClient = useQueryClient();
  const [screen, setScreen] = useState<Screen>("welcome");
  const [state, setState] = useState<PupilState>({
    name: "", stuck: false,
    s1: { ...defaultS1 },
    s2: { ...defaultS2 },
    s3: { ...defaultS3 },
  });
  const [imgZoom, setImgZoom] = useState<string|null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const { data: pupils = [] } = useQuery<Pupil[]>({ queryKey: ["/api/pupils"] });

  const saveToApi = useMutation({
    mutationFn: async (data: { stuck?: boolean; session1?: any; session2?: any; session3?: any }) => {
      if (!state.name) return;
      const pupil = pupils.find(p => p.firstName === state.name);
      if (!pupil) return;
      await apiRequest("PUT", `/api/subway/${pupil.id}`, data);
    },
  });

  const updateState = useCallback((updates: Partial<PupilState>, apiPayload?: any) => {
    setState(prev => {
      const next = { ...prev, ...updates };
      if (apiPayload !== undefined) {
        saveToApi.mutate(apiPayload);
      }
      return next;
    });
  }, [saveToApi]);

  const updateS1 = useCallback((s1Updates: Partial<typeof state.s1>, saveApi = true) => {
    setState(prev => {
      const next = { ...prev, s1: { ...prev.s1, ...s1Updates } };
      if (saveApi) {
        const pupil = pupils.find(p => p.firstName === prev.name);
        if (pupil) saveToApi.mutate({ session1: next.s1 });
      }
      return next;
    });
  }, [pupils, saveToApi]);

  const updateS3 = useCallback((s3Updates: Partial<typeof state.s3>, saveApi = true) => {
    setState(prev => {
      const next = { ...prev, s3: { ...prev.s3, ...s3Updates } };
      if (saveApi) {
        const pupil = pupils.find(p => p.firstName === prev.name);
        if (pupil) saveToApi.mutate({ session3: next.s3 });
      }
      return next;
    });
  }, [pupils, saveToApi]);

  const toggleStuck = useCallback(() => {
    const newStuck = !state.stuck;
    updateState({ stuck: newStuck }, { stuck: newStuck });
  }, [state.stuck, updateState]);

  const goHome = useCallback((name: string) => {
    setState({
      name,
      stuck: false,
      s1: { ...defaultS1 },
      s2: { ...defaultS2 },
      s3: { ...defaultS3 },
    });
    setScreen("home");
    const pupil = pupils.find(p => p.firstName === name);
    if (pupil) {
      fetch(`/api/subway/${pupil.id}`).then(r => r.json()).then(data => {
        if (!data.message) {
          setState(prev => {
            if (prev.name !== name) return prev;
            return {
              ...prev,
              stuck: data.stuck ?? false,
              s1: data.session1 ? { ...defaultS1, ...data.session1 } : { ...defaultS1 },
              s2: data.session2 ? { ...defaultS2, ...data.session2 } : { ...defaultS2 },
              s3: data.session3 ? { ...defaultS3, ...data.session3 } : { ...defaultS3 },
            };
          });
        }
      }).catch(() => {});
    }
  }, [pupils]);

  const s1Status = state.s1.complete ? "done" : state.s1.step > 0 ? "progress" : "not-started";
  const s2Status = state.s2.visited ? "done" : "not-started";
  const s3Status = state.s3.complete ? "done" : state.s3.step > 0 ? "progress" : "not-started";

  const statusBadge = (s: string) => ({
    "not-started": { bg: "#1c2538", color: "#8899bb", label: "Not Started" },
    "progress":    { bg: "#2a1f0a", color: "#F47920", label: "In Progress" },
    "done":        { bg: "#0a2010", color: "#22c55e", label: "Done ✓" },
  }[s] ?? { bg: "#1c2538", color: "#8899bb", label: "Not Started" });

  // ── WELCOME ────────────────────────────────────────────────────────────

  if (screen === "welcome") {
    return (
      <div className="fixed inset-0 overflow-hidden" style={{ background: "#0a0e1a", fontFamily: "'Nunito', sans-serif", color: "#f0f4ff" }}>
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pb-20">
          <motion.div className="text-center mb-8" initial={{ opacity:0, y:-30 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6 }}>
            <Roundel size={96} station="SPT 🚇" />
            <h1 className="mt-4 text-4xl font-black" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>Glasgow Subway<br/>Project</h1>
            <p className="text-[#8899bb] mt-1 text-sm font-semibold">P4 · Ashpark Primary School</p>
          </motion.div>

          <motion.div className="w-full max-w-sm" style={{ background:"#141929", borderRadius:20, padding:28 }} initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.2, duration:0.5 }}>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#8899bb] mb-3">Who are you?</label>
            <select
              data-testid="subway-name-select"
              onChange={e => { if (e.target.value) goHome(e.target.value); }}
              className="w-full rounded-xl px-4 py-4 text-lg font-bold appearance-none outline-none"
              style={{ background:"#1c2538", color:"#f0f4ff", border:"2px solid #1c2538" }}
            >
              <option value="">— Choose your name —</option>
              {pupils.map(p => <option key={p.id} value={p.firstName}>{p.firstName}</option>)}
            </select>
          </motion.div>
        </div>
        <TrackLines />
      </div>
    );
  }

  // ── HOME ───────────────────────────────────────────────────────────────

  if (screen === "home") {
    return (
      <div className="fixed inset-0 overflow-y-auto" style={{ background:"#0a0e1a", fontFamily:"'Nunito', sans-serif", color:"#f0f4ff" }}>
        {showConfetti && <Confetti />}

        {/* Header */}
        <div className="sticky top-0 z-20 px-5 py-4 flex items-center justify-between" style={{ background:"rgba(10,14,26,0.95)", backdropFilter:"blur(8px)" }}>
          <div>
            <div className="text-xs text-[#8899bb] font-bold uppercase tracking-widest">Hello,</div>
            <div className="text-xl font-black" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>{state.name}</div>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              data-testid="help-btn"
              onClick={toggleStuck}
              className="px-4 py-2 rounded-full font-bold text-sm"
              style={{ background: state.stuck ? "#ef4444" : "#1c2538", color: state.stuck ? "#fff" : "#8899bb" }}
              animate={state.stuck ? { scale: [1, 1.05, 1] } : {}}
              transition={{ duration: 1, repeat: Infinity }}
            >
              {state.stuck ? "✅ Help coming" : "🙋 Help"}
            </motion.button>
            <button onClick={() => setScreen("welcome")} className="px-3 py-2 rounded-full text-xs font-bold" style={{ background:"#1c2538", color:"#8899bb" }}>Not you?</button>
          </div>
        </div>

        <div className="px-5 pt-4 pb-24 max-w-lg mx-auto">
          <motion.h2 className="text-2xl font-black mb-6" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }} initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}>
            🚇 Your Project Sessions
          </motion.h2>

          <div className="flex flex-col gap-4">
            {[
              { n:1, emoji:"✏️", title:"Session 1 — Plan", desc:"Choose your station and design your scene", status:s1Status, bg:"#2a1f0a", action:() => setScreen("s1") },
              { n:2, emoji:"🎨", title:"Session 2 — Build & Paint", desc:"Paint your box and add details", status:s2Status, bg:"#0a1a2a", action:() => { updateState({ s2: { visited:true } }, { session2:{ visited:true } }); setScreen("s2"); } },
              { n:3, emoji:"⭐", title:"Session 3 — Reflect", desc:"Rate your model and write about your work", status:s3Status, bg:"#0a1a0a", action:() => setScreen("s3") },
            ].map((card, i) => {
              const badge = statusBadge(card.status);
              return (
                <motion.button
                  key={card.n}
                  data-testid={`session-card-${card.n}`}
                  onClick={card.action}
                  className="w-full text-left rounded-2xl p-5 flex items-center gap-4 border-2 transition-all"
                  style={{ background:"#141929", borderColor: badge.color }}
                  initial={{ opacity:0, y:20 }}
                  animate={{ opacity:1, y:0 }}
                  transition={{ delay: 0.1 * i, type:"spring", stiffness:200, damping:20 }}
                  whileHover={{ scale:1.02 }}
                  whileTap={{ scale:0.98 }}
                >
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0" style={{ background:card.bg }}>{card.emoji}</div>
                  <div className="flex-1">
                    <div className="font-black text-lg" style={{ fontFamily:"'Fredoka One', cursive" }}>{card.title}</div>
                    <div className="text-[#8899bb] text-sm mt-0.5">{card.desc}</div>
                  </div>
                  <div className="px-3 py-1.5 rounded-full text-xs font-black flex-shrink-0" style={{ background:badge.bg, color:badge.color }}>{badge.label}</div>
                </motion.button>
              );
            })}
          </div>
        </div>
        <TrackLines />
      </div>
    );
  }

  // ── SESSION 2 ──────────────────────────────────────────────────────────

  if (screen === "s2") {
    return (
      <div className="fixed inset-0 overflow-y-auto pb-8" style={{ background:"#0a0e1a", fontFamily:"'Nunito', sans-serif", color:"#f0f4ff" }}>
        <div className="sticky top-0 z-10 px-4 py-4 flex items-center gap-3" style={{ background:"rgba(10,14,26,0.95)", backdropFilter:"blur(8px)", borderBottom:"1px solid #1c2538" }}>
          <button onClick={() => setScreen("home")} className="w-9 h-9 rounded-xl flex items-center justify-center text-lg" style={{ background:"#1c2538", color:"#8899bb" }}>←</button>
          <div>
            <h2 className="font-black text-lg" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>Session 2 — Build & Paint</h2>
            <p className="text-xs text-[#8899bb]">Use these photos to guide your painting</p>
          </div>
        </div>
        <div className="px-4 py-5 max-w-lg mx-auto space-y-6">
          <div>
            <h3 className="font-black text-base mb-3" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>📸 Reference Photos</h3>
            <div className="grid grid-cols-2 gap-3">
              {SUBWAY_IMAGES.map(img => (
                <motion.button key={img.src} onClick={() => setImgZoom(img.src)} className="rounded-xl overflow-hidden border-2 border-[#1c2538] relative group" whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}>
                  <img src={img.src} alt={img.label} className="w-full h-28 object-cover transition-transform duration-500 group-hover:scale-110" />
                  <div className="absolute bottom-0 left-0 right-0 py-1.5 px-2 text-xs font-bold text-white text-center" style={{ background:"rgba(0,0,0,0.6)" }}>{img.label}</div>
                </motion.button>
              ))}
            </div>
          </div>

          {(state.s1.wallColour || state.s1.platformColour) && (
            <div>
              <h3 className="font-black text-base mb-3" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>🎨 Your Colour Choices</h3>
              <div className="flex gap-3 flex-wrap">
                {state.s1.wallColour && (
                  <div className="flex items-center gap-2 rounded-xl px-4 py-3" style={{ background:"#141929" }}>
                    <div className="w-8 h-8 rounded-lg border-2 border-white/20" style={{ background:state.s1.wallColour }} />
                    <div><div className="text-xs text-[#8899bb]">Wall colour</div><div className="font-bold">{state.s1.wallColourName}</div></div>
                  </div>
                )}
                {state.s1.platformColour && (
                  <div className="flex items-center gap-2 rounded-xl px-4 py-3" style={{ background:"#141929" }}>
                    <div className="w-8 h-8 rounded-lg border-2 border-white/20" style={{ background:state.s1.platformColour }} />
                    <div><div className="text-xs text-[#8899bb]">Platform colour</div><div className="font-bold">{state.s1.platformColourName}</div></div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <h3 className="font-black text-base mb-3" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>💡 Top Tips</h3>
            <div className="space-y-2">
              {[
                "Paint the big wall colour first and let it dry before adding details.",
                "Use a thin brush for lines and edges — thick brushes are for big areas.",
                "Mix a little white into your colour to make it lighter for highlights.",
                "Look at your Session 1 plan if you forget what colour you chose.",
                "Less paint on the brush is better — you can always add more.",
                "The real Glasgow Subway has orange and cream tiles — look at the photos!",
              ].map((tip, i) => (
                <motion.div key={i} className="flex gap-3 items-start rounded-xl p-3" style={{ background:"#141929" }} initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.05*i }}>
                  <span className="text-lg">💡</span>
                  <p className="text-sm text-[#c0ccdd] leading-relaxed">{tip}</p>
                </motion.div>
              ))}
            </div>
          </div>

          <motion.button
            onClick={() => { updateState({ s2:{ visited:true } }, { session2:{ visited:true } }); setScreen("home"); }}
            className="w-full py-4 rounded-2xl font-black text-xl text-white"
            style={{ background:"linear-gradient(135deg,#22c55e,#16a34a)", fontFamily:"'Fredoka One', cursive" }}
            whileHover={{ scale:1.02 }}
            whileTap={{ scale:0.98 }}
          >
            Mark as Done ✓
          </motion.button>
        </div>

        {/* Image lightbox */}
        <AnimatePresence>
          {imgZoom && (
            <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background:"rgba(0,0,0,0.92)" }} initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={() => setImgZoom(null)}>
              <motion.img src={imgZoom} alt="" className="max-w-full max-h-full rounded-2xl" initial={{ scale:0.8 }} animate={{ scale:1 }} exit={{ scale:0.8 }} onClick={e => e.stopPropagation()} />
              <button onClick={() => setImgZoom(null)} className="absolute top-4 right-4 w-10 h-10 rounded-full text-white font-bold text-xl flex items-center justify-center" style={{ background:"#1c2538" }}>✕</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ── SESSION 1 ──────────────────────────────────────────────────────────

  if (screen === "s1") {
    const step = state.s1.complete ? S1_STEPS.length : state.s1.step;

    const goS1Step = (nextStep: number) => updateS1({ step: nextStep });

    return (
      <div className="fixed inset-0 overflow-y-auto pb-8" style={{ background:"#0a0e1a", fontFamily:"'Nunito', sans-serif", color:"#f0f4ff" }}>
        <div className="sticky top-0 z-10 px-4 py-4" style={{ background:"rgba(10,14,26,0.95)", backdropFilter:"blur(8px)", borderBottom:"1px solid #1c2538" }}>
          <div className="flex items-center gap-3 mb-3">
            <button onClick={() => setScreen("home")} className="w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0" style={{ background:"#1c2538", color:"#8899bb" }}>←</button>
            <div className="flex-1">
              <h2 className="font-black text-lg" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>Session 1 — Plan</h2>
              {!state.s1.complete && <p className="text-xs text-[#8899bb]">Step {step + 1} of {S1_STEPS.length}</p>}
            </div>
          </div>
          <div className="flex gap-1.5">
            {S1_STEPS.map((_, i) => (
              <div key={i} className="flex-1 h-1.5 rounded-full transition-all duration-500"
                style={{ background: i < step ? "#22c55e" : i === step && !state.s1.complete ? "#F47920" : "#1c2538" }} />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {state.s1.complete ? (
            <motion.div key="complete" className="px-4 py-8 max-w-lg mx-auto" initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0 }}>
              <div className="rounded-2xl p-8 text-center border-2 border-[#22c55e]" style={{ background:"linear-gradient(135deg,#0a2010,#061208)" }}>
                <div className="text-6xl mb-4">✅</div>
                <h2 className="text-3xl font-black mb-2" style={{ fontFamily:"'Fredoka One', cursive", color:"#22c55e" }}>Plan Saved!</h2>
                <p className="text-[#8899bb] mb-6">Head to Session 2 when your teacher says it&apos;s time to build.</p>
                <button onClick={() => setScreen("home")} className="w-full py-4 rounded-2xl font-black text-xl text-white" style={{ background:"#22c55e", fontFamily:"'Fredoka One', cursive" }}>Back to Home</button>
              </div>
            </motion.div>
          ) : (
            <motion.div key={step} className="px-4 py-5 max-w-lg mx-auto" initial={{ opacity:0, x:40 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:-40 }} transition={{ type:"spring", stiffness:280, damping:28 }}>

              {/* Step 0: Station picker */}
              {step === 0 && (
                <div className="rounded-2xl p-5" style={{ background:"#141929" }}>
                  <div className="text-xs font-black text-[#F47920] uppercase tracking-widest mb-1">Step 1 of 6</div>
                  <h3 className="text-2xl font-black mb-2" style={{ fontFamily:"'Fredoka One', cursive" }}>Choose your station</h3>
                  <p className="text-[#8899bb] text-sm mb-4 leading-relaxed">Pick the Glasgow Subway station you want to design your scene for.</p>
                  <div className="grid grid-cols-2 gap-2">
                    {GLASGOW_STATIONS.map(s => (
                      <button key={s} onClick={() => updateS1({ station:s })}
                        className="rounded-xl py-3 px-3 font-bold text-sm text-left transition-all"
                        style={{ background: state.s1.station===s ? "#2a1f0a" : "#1c2538", color: state.s1.station===s ? "#F47920" : "#f0f4ff", border:`2px solid ${state.s1.station===s ? "#F47920" : "transparent"}` }}>
                        {s}
                      </button>
                    ))}
                  </div>
                  <button disabled={!state.s1.station} onClick={() => goS1Step(1)}
                    className="w-full mt-4 py-4 rounded-2xl font-black text-xl text-white transition-opacity disabled:opacity-30"
                    style={{ background:"#F47920", fontFamily:"'Fredoka One', cursive" }}>
                    Next →
                  </button>
                </div>
              )}

              {/* Step 1: Wall colour */}
              {step === 1 && (
                <div className="rounded-2xl p-5" style={{ background:"#141929" }}>
                  <div className="text-xs font-black text-[#F47920] uppercase tracking-widest mb-1">Step 2 of 6</div>
                  <h3 className="text-2xl font-black mb-2" style={{ fontFamily:"'Fredoka One', cursive" }}>Choose your wall colour</h3>
                  <p className="text-[#8899bb] text-sm mb-4">Pick the main colour for the walls of your station.</p>
                  <div className="grid grid-cols-3 gap-3">
                    {SUBWAY_COLOURS.map(c => (
                      <button key={c.hex} onClick={() => updateS1({ wallColour:c.hex, wallColourName:c.name })}
                        className="aspect-square rounded-2xl flex items-end justify-center pb-2 transition-all"
                        style={{ background:c.hex, border:`3px solid ${state.s1.wallColour===c.hex ? "#fff" : "transparent"}`, transform:state.s1.wallColour===c.hex ? "scale(1.08)" : "scale(1)" }}>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-lg" style={{ background:"rgba(0,0,0,0.45)", color:"#fff", textShadow:"0 1px 2px rgba(0,0,0,0.8)" }}>{c.name}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button onClick={() => goS1Step(0)} className="flex-1 py-3 rounded-2xl font-bold" style={{ background:"#1c2538", color:"#8899bb" }}>← Back</button>
                    <button disabled={!state.s1.wallColour} onClick={() => goS1Step(2)} className="flex-[3] py-4 rounded-2xl font-black text-xl text-white transition-opacity disabled:opacity-30" style={{ background:"#F47920", fontFamily:"'Fredoka One', cursive" }}>Next →</button>
                  </div>
                </div>
              )}

              {/* Step 2: Platform colour */}
              {step === 2 && (
                <div className="rounded-2xl p-5" style={{ background:"#141929" }}>
                  <div className="text-xs font-black text-[#F47920] uppercase tracking-widest mb-1">Step 3 of 6</div>
                  <h3 className="text-2xl font-black mb-2" style={{ fontFamily:"'Fredoka One', cursive" }}>Choose your platform colour</h3>
                  <p className="text-[#8899bb] text-sm mb-4">Pick the colour for the platform floor.</p>
                  <div className="grid grid-cols-3 gap-3">
                    {SUBWAY_COLOURS.map(c => (
                      <button key={c.hex} onClick={() => updateS1({ platformColour:c.hex, platformColourName:c.name })}
                        className="aspect-square rounded-2xl flex items-end justify-center pb-2 transition-all"
                        style={{ background:c.hex, border:`3px solid ${state.s1.platformColour===c.hex ? "#fff" : "transparent"}`, transform:state.s1.platformColour===c.hex ? "scale(1.08)" : "scale(1)" }}>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-lg" style={{ background:"rgba(0,0,0,0.45)", color:"#fff", textShadow:"0 1px 2px rgba(0,0,0,0.8)" }}>{c.name}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button onClick={() => goS1Step(1)} className="flex-1 py-3 rounded-2xl font-bold" style={{ background:"#1c2538", color:"#8899bb" }}>← Back</button>
                    <button disabled={!state.s1.platformColour} onClick={() => goS1Step(3)} className="flex-[3] py-4 rounded-2xl font-black text-xl text-white transition-opacity disabled:opacity-30" style={{ background:"#F47920", fontFamily:"'Fredoka One', cursive" }}>Next →</button>
                  </div>
                </div>
              )}

              {/* Step 3: Reference photos */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="rounded-2xl p-5" style={{ background:"#141929" }}>
                    <div className="text-xs font-black text-[#F47920] uppercase tracking-widest mb-1">Step 4 of 6</div>
                    <h3 className="text-2xl font-black mb-2" style={{ fontFamily:"'Fredoka One', cursive" }}>Look at these photos</h3>
                    <p className="text-[#8899bb] text-sm mb-4">These are real Glasgow Subway stations. Look carefully at the colours and details — you can use them in your design!</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {SUBWAY_IMAGES.map(img => (
                      <motion.button key={img.src} onClick={() => setImgZoom(img.src)} className="rounded-xl overflow-hidden border-2 border-[#1c2538] relative group" whileHover={{ scale:1.04 }} whileTap={{ scale:0.96 }}>
                        <img src={img.src} alt={img.label} className="w-full h-28 object-cover transition-transform duration-500 group-hover:scale-110" />
                        <div className="absolute bottom-0 left-0 right-0 py-1.5 px-2 text-xs font-bold text-white text-center" style={{ background:"rgba(0,0,0,0.65)" }}>{img.label}</div>
                        <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 flex items-center justify-center text-sm">🔍</div>
                      </motion.button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => goS1Step(2)} className="flex-1 py-3 rounded-2xl font-bold" style={{ background:"#1c2538", color:"#8899bb" }}>← Back</button>
                    <button onClick={() => goS1Step(4)} className="flex-[3] py-4 rounded-2xl font-black text-xl text-white" style={{ background:"#F47920", fontFamily:"'Fredoka One', cursive" }}>Next →</button>
                  </div>
                </div>
              )}

              {/* Step 4: Drawing canvas */}
              {step === 4 && (
                <div className="space-y-4">
                  <div className="rounded-2xl p-5" style={{ background:"#141929" }}>
                    <div className="text-xs font-black text-[#F47920] uppercase tracking-widest mb-1">Step 5 of 6</div>
                    <h3 className="text-2xl font-black mb-2" style={{ fontFamily:"'Fredoka One', cursive" }}>Sketch your design</h3>
                    <p className="text-[#8899bb] text-sm">Draw what your station box will look like inside. The dashed box is your shoebox!</p>
                  </div>
                  <DrawingCanvas onSave={dataUrl => updateS1({ drawingDataUrl:dataUrl }, false)} />
                  <div className="flex gap-2">
                    <button onClick={() => goS1Step(3)} className="flex-1 py-3 rounded-2xl font-bold" style={{ background:"#1c2538", color:"#8899bb" }}>← Back</button>
                    <button onClick={() => { updateS1({ step:5 }); goS1Step(5); }} className="flex-[3] py-4 rounded-2xl font-black text-xl text-white" style={{ background:"#F47920", fontFamily:"'Fredoka One', cursive" }}>Next →</button>
                  </div>
                </div>
              )}

              {/* Step 5: Summary */}
              {step === 5 && (
                <div className="rounded-2xl p-5" style={{ background:"#141929" }}>
                  <div className="text-xs font-black text-[#F47920] uppercase tracking-widest mb-1">Step 6 of 6</div>
                  <h3 className="text-2xl font-black mb-2" style={{ fontFamily:"'Fredoka One', cursive" }}>Check your plan</h3>
                  <p className="text-[#8899bb] text-sm mb-5">Here&apos;s everything you&apos;ve chosen. Happy with it?</p>
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-3 rounded-xl p-3" style={{ background:"#1c2538" }}>
                      <span className="text-2xl">📍</span>
                      <div><div className="text-xs text-[#8899bb]">Station</div><div className="font-bold">{state.s1.station || "Not chosen"}</div></div>
                    </div>
                    {state.s1.wallColour && (
                      <div className="flex items-center gap-3 rounded-xl p-3" style={{ background:"#1c2538" }}>
                        <div className="w-10 h-10 rounded-xl border-2 border-white/20" style={{ background:state.s1.wallColour }} />
                        <div><div className="text-xs text-[#8899bb]">Wall colour</div><div className="font-bold">{state.s1.wallColourName}</div></div>
                      </div>
                    )}
                    {state.s1.platformColour && (
                      <div className="flex items-center gap-3 rounded-xl p-3" style={{ background:"#1c2538" }}>
                        <div className="w-10 h-10 rounded-xl border-2 border-white/20" style={{ background:state.s1.platformColour }} />
                        <div><div className="text-xs text-[#8899bb]">Platform colour</div><div className="font-bold">{state.s1.platformColourName}</div></div>
                      </div>
                    )}
                    {state.s1.drawingDataUrl && (
                      <div className="rounded-xl overflow-hidden border-2 border-[#2a3550]">
                        <img src={state.s1.drawingDataUrl} alt="Your sketch" className="w-full" />
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => goS1Step(4)} className="flex-1 py-3 rounded-2xl font-bold" style={{ background:"#1c2538", color:"#8899bb" }}>← Back</button>
                    <button onClick={() => updateS1({ complete:true, step:S1_STEPS.length })} className="flex-[3] py-4 rounded-2xl font-black text-xl text-white" style={{ background:"linear-gradient(135deg,#22c55e,#16a34a)", fontFamily:"'Fredoka One', cursive" }}>Save Plan ✓</button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Image lightbox */}
        <AnimatePresence>
          {imgZoom && (
            <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background:"rgba(0,0,0,0.92)" }} initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={() => setImgZoom(null)}>
              <motion.img src={imgZoom} alt="" className="max-w-full max-h-full rounded-2xl" initial={{ scale:0.8 }} animate={{ scale:1 }} exit={{ scale:0.8 }} />
              <button onClick={() => setImgZoom(null)} className="absolute top-4 right-4 w-10 h-10 rounded-full text-white font-bold text-xl flex items-center justify-center" style={{ background:"#1c2538" }}>✕</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ── SESSION 3 ──────────────────────────────────────────────────────────

  if (screen === "s3") {
    const step = state.s3.step;

    const completeS3 = () => {
      updateS3({ complete:true, step:3 });
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 4000);
      setTimeout(() => setScreen("home"), 3500);
    };

    return (
      <div className="fixed inset-0 overflow-y-auto pb-8" style={{ background:"#0a0e1a", fontFamily:"'Nunito', sans-serif", color:"#f0f4ff" }}>
        {showConfetti && <Confetti />}
        <div className="sticky top-0 z-10 px-4 py-4" style={{ background:"rgba(10,14,26,0.95)", backdropFilter:"blur(8px)", borderBottom:"1px solid #1c2538" }}>
          <div className="flex items-center gap-3 mb-3">
            <button onClick={() => setScreen("home")} className="w-9 h-9 rounded-xl flex items-center justify-center text-lg" style={{ background:"#1c2538", color:"#8899bb" }}>←</button>
            <div className="flex-1">
              <h2 className="font-black text-lg" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>Session 3 — Reflect</h2>
              {!state.s3.complete && <p className="text-xs text-[#8899bb]">Step {step + 1} of {S3_STEPS.length}</p>}
            </div>
          </div>
          <div className="flex gap-1.5">
            {S3_STEPS.map((_, i) => (
              <div key={i} className="flex-1 h-1.5 rounded-full transition-all duration-500"
                style={{ background: i < step ? "#22c55e" : i === step && !state.s3.complete ? "#F47920" : "#1c2538" }} />
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {state.s3.complete ? (
            <motion.div key="done" className="px-4 py-8 max-w-lg mx-auto" initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }}>
              <div className="rounded-2xl p-8 text-center border-2 border-[#22c55e]" style={{ background:"linear-gradient(135deg,#0a2010,#061208)" }}>
                <div className="text-6xl mb-4">🎉</div>
                <h2 className="text-3xl font-black mb-2" style={{ fontFamily:"'Fredoka One', cursive", color:"#22c55e" }}>All Done!</h2>
                <p className="text-[#8899bb]">Amazing work on your Glasgow Subway model. Your teacher can see everything you wrote!</p>
                <button onClick={() => setScreen("home")} className="w-full mt-6 py-4 rounded-2xl font-black text-xl text-white" style={{ background:"#22c55e", fontFamily:"'Fredoka One', cursive" }}>Back to Home</button>
              </div>
            </motion.div>
          ) : (
            <motion.div key={step} className="px-4 py-5 max-w-lg mx-auto" initial={{ opacity:0, x:40 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:-40 }} transition={{ type:"spring", stiffness:280, damping:28 }}>

              {/* Step 0: Star rating */}
              {step === 0 && (
                <div className="rounded-2xl p-5" style={{ background:"#141929" }}>
                  <div className="text-xs font-black text-[#F47920] uppercase tracking-widest mb-1">Step 1 of 3</div>
                  <h3 className="text-2xl font-black mb-2" style={{ fontFamily:"'Fredoka One', cursive" }}>Rate your model</h3>
                  <p className="text-[#8899bb] text-sm mb-6">How happy are you with your finished diorama? Tap the stars!</p>
                  <div className="flex justify-center gap-6 mb-4">
                    {[1,2,3].map(i => (
                      <motion.button key={i} onClick={() => updateS3({ stars:i })}
                        className="text-5xl transition-all"
                        style={{ opacity: state.s3.stars >= i ? 1 : 0.25 }}
                        whileHover={{ scale:1.2 }} whileTap={{ scale:0.9 }}
                      >⭐</motion.button>
                    ))}
                  </div>
                  {state.s3.stars > 0 && (
                    <motion.p className="text-center font-black text-lg mb-4" style={{ color:"#F47920" }} initial={{ opacity:0, y:5 }} animate={{ opacity:1, y:0 }}>
                      {["","Not quite happy","Pretty happy","Very happy! 🎉"][state.s3.stars]}
                    </motion.p>
                  )}
                  <button disabled={!state.s3.stars} onClick={() => updateS3({ step:1 })} className="w-full py-4 rounded-2xl font-black text-xl text-white transition-opacity disabled:opacity-30" style={{ background:"#F47920", fontFamily:"'Fredoka One', cursive" }}>Next →</button>
                </div>
              )}

              {/* Step 1: First two sentences */}
              {step === 1 && (
                <div className="rounded-2xl p-5 space-y-5" style={{ background:"#141929" }}>
                  <div>
                    <div className="text-xs font-black text-[#F47920] uppercase tracking-widest mb-1">Step 2 of 3</div>
                    <h3 className="text-2xl font-black" style={{ fontFamily:"'Fredoka One', cursive" }}>Write about your work</h3>
                  </div>
                  {[
                    { key:"well", label:"Something that went well was…", placeholder:"e.g. I was good at painting the walls neatly" },
                    { key:"tricky", label:"I found it tricky when…", placeholder:"e.g. I found it tricky to cut the card straight" },
                  ].map(field => (
                    <div key={field.key}>
                      <label className="block font-black text-sm mb-2" style={{ color:"#F47920" }}>{field.label}</label>
                      <textarea
                        value={(state.s3 as any)[field.key]}
                        onChange={e => updateS3({ [field.key]: e.target.value } as any)}
                        placeholder={field.placeholder}
                        rows={3}
                        className="w-full rounded-xl px-4 py-3 text-sm outline-none resize-none leading-relaxed"
                        style={{ background:"#1c2538", color:"#f0f4ff", border:"2px solid #1c2538" }}
                        onFocus={e => (e.target.style.border = "2px solid #F47920")}
                        onBlur={e => (e.target.style.border = "2px solid #1c2538")}
                      />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <button onClick={() => updateS3({ step:0 })} className="flex-1 py-3 rounded-2xl font-bold" style={{ background:"#1c2538", color:"#8899bb" }}>← Back</button>
                    <button onClick={() => updateS3({ step:2 })} className="flex-[3] py-4 rounded-2xl font-black text-xl text-white" style={{ background:"#F47920", fontFamily:"'Fredoka One', cursive" }}>Next →</button>
                  </div>
                </div>
              )}

              {/* Step 2: Last two sentences + finish */}
              {step === 2 && (
                <div className="rounded-2xl p-5 space-y-5" style={{ background:"#141929" }}>
                  <div>
                    <div className="text-xs font-black text-[#F47920] uppercase tracking-widest mb-1">Step 3 of 3</div>
                    <h3 className="text-2xl font-black" style={{ fontFamily:"'Fredoka One', cursive" }}>Almost there!</h3>
                  </div>
                  {[
                    { key:"again", label:"If I did it again I would…", placeholder:"e.g. If I did it again I would add more detail to the signs" },
                    { key:"learned", label:"I learned that…", placeholder:"e.g. I learned that the Glasgow Subway opened in 1896" },
                  ].map(field => (
                    <div key={field.key}>
                      <label className="block font-black text-sm mb-2" style={{ color:"#F47920" }}>{field.label}</label>
                      <textarea
                        value={(state.s3 as any)[field.key]}
                        onChange={e => updateS3({ [field.key]: e.target.value } as any)}
                        placeholder={field.placeholder}
                        rows={3}
                        className="w-full rounded-xl px-4 py-3 text-sm outline-none resize-none leading-relaxed"
                        style={{ background:"#1c2538", color:"#f0f4ff", border:"2px solid #1c2538" }}
                        onFocus={e => (e.target.style.border = "2px solid #F47920")}
                        onBlur={e => (e.target.style.border = "2px solid #1c2538")}
                      />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <button onClick={() => updateS3({ step:1 })} className="flex-1 py-3 rounded-2xl font-bold" style={{ background:"#1c2538", color:"#8899bb" }}>← Back</button>
                    <motion.button onClick={completeS3} className="flex-[3] py-4 rounded-2xl font-black text-xl text-white" style={{ background:"linear-gradient(135deg,#22c55e,#16a34a)", fontFamily:"'Fredoka One', cursive" }} whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}>
                      I&apos;m Finished! 🎉
                    </motion.button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return null;
}
