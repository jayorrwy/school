import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { api, pupilRowSchema, type PupilRow } from "@shared/routes";
import { z } from "zod";
import {
  ChevronLeft, Shuffle, Lock, Unlock, Undo2, Printer, Scissors,
  Users, Settings, X, ChevronRight, Eye, EyeOff, ArrowLeftRight,
  Download, Upload, RotateCcw, Check,
} from "lucide-react";
import {
  generateLineup, type Pupil, type LineupSettings, type Gender,
} from "@/modules/lineup/lineupAlgorithms";
import { useHubSettings } from "@/modules/hub-settings/context";

function lsGet<T>(key: string, fb: T): T {
  try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fb; } catch { return fb; }
}
function lsSet(key: string, val: unknown) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

const rosterSchema = z.array(pupilRowSchema);

function normalizeGender(g: string | null | undefined, fallback: Gender): Gender {
  if (g === "boy" || g === "girl" || g === "unspecified") return g;
  return fallback;
}

const LINEUP_THEMES: Record<string, { bg: string; card: string; accent: string; soft: string; text: string; row: string; rowBorder: string; badge: string; badgeText: string }> = {
  "Cotton Candy": {
    bg: "#fdf4ff", card: "#fae8ff", accent: "#a855f7", soft: "#f5d0fe",
    text: "#581c87", row: "#fdf2f8", rowBorder: "#f0abfc", badge: "#d946ef", badgeText: "#fff",
  },
  "Ocean Pastels": {
    bg: "#f0f9ff", card: "#e0f2fe", accent: "#0ea5e9", soft: "#bae6fd",
    text: "#0c4a6e", row: "#f0f9ff", rowBorder: "#7dd3fc", badge: "#0284c7", badgeText: "#fff",
  },
  "Sunny Pastels": {
    bg: "#fffbeb", card: "#fef9c3", accent: "#d97706", soft: "#fde68a",
    text: "#713f12", row: "#fefce8", rowBorder: "#fde047", badge: "#b45309", badgeText: "#fff",
  },
};

const DEFAULT_SETTINGS: LineupSettings = { mode: "alternating", startWith: "auto", unspecifiedHandling: "balance" };
type ViewMode = "reveal1" | "reveal5" | "full";

const dotPattern = (color: string) =>
  `url("data:image/svg+xml,%3Csvg width='20' height='20' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='10' cy='10' r='1.5' fill='${encodeURIComponent(color)}' opacity='0.4'/%3E%3C/svg%3E")`;

export default function LineUpShuffle() {
  const [, setLocation] = useLocation();
  const { schoolName, classYear } = useHubSettings();
  const [pupils, setPupils]         = useState<Pupil[]>(() => lsGet("p4a.lineup.pupils", []));
  const [order, setOrder]           = useState<string[]>(() => lsGet("p4a.lineup.order", []));
  const [history, setHistory]       = useState<string[][]>(() => lsGet("p4a.lineup.history", []));
  const [revealedCount, setRevealed]= useState(0);
  const [locked, setLocked]         = useState(() => lsGet("p4a.lineup.locked", false));
  const [settings, setSettings]     = useState<LineupSettings>(() => lsGet("p4a.lineup.settings", DEFAULT_SETTINGS));
  const [view, setView]             = useState<ViewMode>(() => lsGet("p4a.lineup.view", "reveal1"));
  const [themeName, setThemeName]   = useState<string>(() => lsGet("p4a.lineup.theme", "Cotton Candy"));
  const [reduceMotion, setReduceMotion] = useState(() => lsGet("p4a.lineup.reduce", false));
  const [showClassList, setShowClassList] = useState(false);
  const [showSettings, setShowSettings]   = useState(false);
  const [swapMode, setSwapMode]     = useState(false);
  const [swapA, setSwapA]           = useState<string | null>(null);
  const [undoStack, setUndoStack]   = useState<string[][]>([]);
  const [paused, setPaused]         = useState(false);
  const [showGenderDots, setShowGenderDots] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  const theme = LINEUP_THEMES[themeName] ?? LINEUP_THEMES["Cotton Candy"];
  const md = reduceMotion ? 0 : 0.25;

  const { data: rosterRows } = useQuery({
    queryKey: [api.pupils.list.path, "active"],
    queryFn: async (): Promise<PupilRow[]> => {
      const res = await fetch(api.pupils.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load class list");
      return rosterSchema.parse(await res.json());
    },
  });

  useEffect(() => {
    if (!rosterRows?.length) return;
    setPupils((prev) => {
      const prevById = new Map(prev.map((p) => [p.id, p]));
      return rosterRows.map((row) => {
        const old = prevById.get(row.id);
        return {
          id: row.id,
          firstName: row.firstName,
          gender: normalizeGender(row.gender ?? null, old?.gender ?? "unspecified"),
          absent: old?.absent ?? false,
        };
      });
    });
  }, [rosterRows]);

  useEffect(() => { lsSet("p4a.lineup.pupils", pupils); }, [pupils]);
  useEffect(() => { lsSet("p4a.lineup.order", order); }, [order]);
  useEffect(() => { lsSet("p4a.lineup.history", history); }, [history]);
  useEffect(() => { lsSet("p4a.lineup.locked", locked); }, [locked]);
  useEffect(() => { lsSet("p4a.lineup.settings", settings); }, [settings]);
  useEffect(() => { lsSet("p4a.lineup.view", view); }, [view]);
  useEffect(() => { lsSet("p4a.lineup.theme", themeName); }, [themeName]);
  useEffect(() => { lsSet("p4a.lineup.reduce", reduceMotion); }, [reduceMotion]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (showSettings && settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setShowSettings(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [showSettings]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setSwapMode(false); setSwapA(null); setShowSettings(false); setShowClassList(false); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pupilMap = Object.fromEntries(pupils.map(p => [p.id, p]));

  function doShuffle() {
    if (locked) return;
    setUndoStack(prev => [order, ...prev].slice(0, 10));
    const newOrder = generateLineup(pupils, settings, history);
    setOrder(newOrder);
    setHistory(prev => [newOrder, ...prev].slice(0, 10));
    setRevealed(0);
    setPaused(false);
    setSwapMode(false);
    setSwapA(null);
  }

  function doUndo() {
    if (locked || undoStack.length === 0) return;
    const [prev, ...rest] = undoStack;
    setUndoStack(rest);
    setOrder(prev);
    setRevealed(0);
  }

  function handleRowClick(id: string) {
    if (swapMode) {
      if (swapA === null) { setSwapA(id); return; }
      if (swapA === id) { setSwapA(null); return; }
      setOrder(prev => {
        const a = [...prev];
        const i1 = a.indexOf(swapA!);
        const i2 = a.indexOf(id);
        if (i1 !== -1 && i2 !== -1) { [a[i1], a[i2]] = [a[i2], a[i1]]; }
        return a;
      });
      setSwapMode(false);
      setSwapA(null);
      return;
    }
    setPupils(prev => prev.map(p => p.id === id ? { ...p, absent: !p.absent } : p));
  }

  function revealNext(n = 1) {
    setRevealed(prev => Math.min(prev + n, order.length));
  }

  const nextPupil = order[revealedCount] ? pupilMap[order[revealedCount]] : null;
  const alreadyRevealed = order.slice(0, revealedCount).map(id => pupilMap[id]).filter(Boolean);
  const allDone = revealedCount >= order.length && order.length > 0;

  function buildPosterHtml() {
    const t = theme;
    const rows = order.map((id, i) => {
      const p = pupilMap[id];
      if (!p) return "";
      const dot = showGenderDots && p.gender !== "unspecified"
        ? `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${p.gender === "boy" ? "#93c5fd" : "#f9a8d4"};margin-right:4px;vertical-align:middle;"></span>`
        : "";
      return `<div class="row" style="background:${t.row};border:1.5px solid ${t.rowBorder};">
        <div class="badge" style="background:${t.badge};color:${t.badgeText};">${i + 1}</div>
        ${dot}<div class="name">${p.firstName}</div>
      </div>`;
    });
    const half = Math.ceil(rows.length / 2);
    const col1 = rows.slice(0, half).join("");
    const col2 = rows.slice(half).join("");
    const date = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return `<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;700;900&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0;}
@page{size:A3 portrait;margin:12mm;}
body{font-family:'Nunito',sans-serif;background:#fff;color:#1e293b;padding:8mm;}
.banner{background:${t.accent};border-radius:14px;padding:12px 20px;margin-bottom:6mm;text-align:center;}
.banner h1{font-family:'Fredoka One',sans-serif;font-size:30pt;color:#fff;margin-bottom:2px;}
.banner .sub{font-size:11pt;color:rgba(255,255,255,0.85);font-weight:700;}
.date{text-align:center;font-size:12pt;color:#64748b;margin-bottom:6mm;font-weight:700;}
.cols{display:flex;gap:8mm;flex:1;}
.col{flex:1;display:flex;flex-direction:column;gap:3mm;}
.row{display:flex;align-items:center;gap:10px;border-radius:10px;padding:7px 10px;}
.badge{font-family:'Fredoka One',sans-serif;font-size:16pt;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.name{font-family:'Fredoka One',sans-serif;font-size:18pt;}
.footer{margin-top:6mm;border-top:1.5px solid #e2e8f0;padding-top:4mm;text-align:center;font-size:10pt;color:#94a3b8;font-weight:700;}
.reminder{background:${t.soft};border-radius:10px;padding:8px 14px;text-align:center;font-size:11pt;color:${t.text};font-weight:700;margin-bottom:4mm;}
</style></head><body>
<div class="banner"><h1>🎯 ${classYear} Line-Up Order</h1><div class="sub">Best-effort order · ${settings.mode === "alternating" ? "Alternating mode" : "Random mode"}</div></div>
<div class="date">${date}</div>
<div class="reminder">Walk · Quiet voices · Hands by sides · Eyes forward</div>
<div class="cols"><div class="col">${col1}</div><div class="col">${col2}</div></div>
<div class="footer">${schoolName} · ${classYear} · Printed ${new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}</div>
</body></html>`;
  }

  function buildStripsHtml() {
    const t = theme;
    const strips = order.map((id, i) => {
      const p = pupilMap[id];
      if (!p) return "";
      return `<div class="strip" style="background:${t.row};border:2px solid ${t.rowBorder};">
        <div class="badge" style="background:${t.badge};color:${t.badgeText};">${i + 1}</div>
        <div class="name">${p.firstName}</div>
      </div>`;
    }).join("");
    return `<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Fredoka+One&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0;}
@page{size:A4 landscape;margin:8mm;}
body{font-family:'Nunito',sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:6mm;padding:6mm;}
.strip{border-radius:12px;padding:10px 14px;display:flex;align-items:center;gap:10px;position:relative;}
.strip::after{content:'';position:absolute;bottom:-3mm;left:0;right:0;border-bottom:1.5px dashed #cbd5e1;}
.badge{font-family:'Fredoka One',sans-serif;font-size:22pt;width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
.name{font-family:'Fredoka One',sans-serif;font-size:20pt;}
</style></head><body>${strips}</body></html>`;
  }

  function doPrintA3() {
    if (order.length === 0) return;
    const w = window.open("", "_blank")!;
    w.document.write(buildPosterHtml());
    w.document.close();
    setTimeout(() => w.print(), 600);
  }

  function doPrintStrips() {
    if (order.length === 0) return;
    const w = window.open("", "_blank")!;
    w.document.write(buildStripsHtml());
    w.document.close();
    setTimeout(() => w.print(), 600);
  }

  const allPupilsSorted = [
    ...order.map(id => ({ id, pos: order.indexOf(id) + 1 })),
    ...pupils.filter(p => p.absent && !order.includes(p.id)).map(p => ({ id: p.id, pos: -1 })),
    ...pupils.filter(p => !p.absent && !order.includes(p.id)).map(p => ({ id: p.id, pos: -1 })),
  ];
  const half = Math.ceil(allPupilsSorted.length / 2);
  const leftCol = allPupilsSorted.slice(0, half);
  const rightCol = allPupilsSorted.slice(half);

  function PupilRow({ id, pos }: { id: string; pos: number }) {
    const p = pupilMap[id];
    if (!p) return null;
    const isAbsent = p.absent;
    const isRevealed = pos > 0 && pos <= revealedCount;
    const isSwapSelected = swapA === id;
    const isNextUp = pos > 0 && pos === revealedCount + 1;
    return (
      <motion.div
        layout={!reduceMotion}
        whileTap={reduceMotion ? undefined : { scale: 0.97 }}
        onClick={() => handleRowClick(id)}
        data-testid={`lineup-row-${id}`}
        className="flex items-center gap-2 rounded-xl px-2.5 py-2 border-2 cursor-pointer transition-all select-none"
        style={{
          background: isSwapSelected ? theme.accent : isAbsent ? "#f8fafc" : isNextUp ? theme.card : theme.row,
          borderColor: isSwapSelected ? theme.accent : isAbsent ? "#e2e8f0" : isNextUp ? theme.accent : theme.rowBorder,
          opacity: isAbsent ? 0.45 : 1,
          outline: swapMode && !isAbsent ? `2px dashed ${theme.accent}` : undefined,
        }}
        animate={isSwapSelected ? { scale: 1.03 } : { scale: 1 }}
        transition={{ duration: md }}
      >
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[11px] font-black"
          style={{
            background: isAbsent ? "#e2e8f0" : theme.badge,
            color: isAbsent ? "#94a3b8" : theme.badgeText,
            fontFamily: "'Fredoka One',sans-serif",
          }}
        >
          {isAbsent ? "–" : pos > 0 ? pos : "?"}
        </div>
        <span className="font-black text-sm truncate flex-1" style={{ fontFamily: "'Fredoka One',sans-serif", color: isAbsent ? "#94a3b8" : theme.text }}>
          {p.firstName}
        </span>
        {isAbsent && <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-500 shrink-0">ABSENT</span>}
        {isRevealed && !isAbsent && <Check size={12} className="shrink-0" style={{ color: theme.accent }} />}
      </motion.div>
    );
  }

  function ClassListModal() {
    const [local, setLocal] = useState<Pupil[]>(pupils.map(p => ({ ...p })));
    const [importText, setImportText] = useState("");
    const [importError, setImportError] = useState("");

    function saveAndClose() { setPupils(local); setShowClassList(false); }
    function resetSeed() {
      if (!rosterRows?.length) return;
      setLocal(
        rosterRows.map((row) => ({
          id: row.id,
          firstName: row.firstName,
          gender: normalizeGender(row.gender ?? null, "unspecified"),
          absent: false,
        })),
      );
    }

    function exportJSON() {
      const blob = new Blob([JSON.stringify(local, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "p4a-classlist.json"; a.click();
      URL.revokeObjectURL(url);
    }

    function doImport() {
      try {
        const parsed = JSON.parse(importText) as Pupil[];
        if (!Array.isArray(parsed)) throw new Error("Must be an array");
        parsed.forEach(p => { if (!p.id || !p.firstName) throw new Error("Missing fields"); });
        setLocal(parsed.map(p => ({ ...p, gender: (p.gender as Gender) || "unspecified", absent: p.absent ?? false })));
        setImportText(""); setImportError("");
      } catch (e) { setImportError("Invalid JSON — " + (e as Error).message); }
    }

    return (
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: md }}
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ background: "rgba(0,0,0,0.6)" }}
        onClick={(e) => { if (e.target === e.currentTarget) setShowClassList(false); }}
      >
        <motion.div
          initial={{ scale: reduceMotion ? 1 : 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: reduceMotion ? 1 : 0.9, opacity: 0 }}
          transition={{ duration: md }}
          className="bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          style={{ width: 720, maxHeight: "90vh" }}
        >
          <div className="flex items-center gap-3 px-6 py-4 border-b" style={{ background: theme.card, borderColor: theme.rowBorder }}>
            <Users size={20} style={{ color: theme.accent }} />
            <span className="font-black text-lg" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>Class List Manager</span>
            <div className="flex gap-2 ml-auto">
              <button
                type="button"
                onClick={resetSeed}
                disabled={!rosterRows?.length}
                className="flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl border-2 transition-colors disabled:opacity-40"
                style={{ borderColor: theme.rowBorder, color: theme.text }}
              >
                <RotateCcw size={12} /> Reset to class list
              </button>
              <button onClick={exportJSON} className="flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl border-2 transition-colors" style={{ borderColor: theme.rowBorder, color: theme.text }}><Download size={12} /> Export</button>
              <button onClick={saveAndClose} className="text-xs font-black px-3 py-1.5 rounded-xl text-white" style={{ background: theme.accent }}><Check size={12} className="inline mr-1" />Save</button>
              <button onClick={() => setShowClassList(false)} className="p-1.5 rounded-xl hover:bg-slate-100"><X size={16} /></button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-2 gap-2 mb-4">
              {local.map(p => (
                <div key={p.id} className="flex items-center gap-2 rounded-xl border-2 px-3 py-2" style={{ borderColor: theme.rowBorder, background: theme.row }}>
                  <span className="font-black text-sm flex-1" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>{p.firstName}</span>
                  <select
                    value={p.gender}
                    onChange={e => setLocal(prev => prev.map(x => x.id === p.id ? { ...x, gender: e.target.value as Gender } : x))}
                    className="text-xs font-bold rounded-lg px-2 py-1 border-2 outline-none"
                    style={{ borderColor: theme.rowBorder, background: theme.soft, color: theme.text }}
                  >
                    <option value="unspecified">Unspecified</option>
                    <option value="boy">Boy</option>
                    <option value="girl">Girl</option>
                  </select>
                  <button
                    onClick={() => setLocal(prev => prev.map(x => x.id === p.id ? { ...x, absent: !x.absent } : x))}
                    className="text-[10px] font-black px-2 py-1 rounded-lg border-2 transition-all"
                    style={{
                      background: p.absent ? "#fee2e2" : theme.soft,
                      borderColor: p.absent ? "#f87171" : theme.rowBorder,
                      color: p.absent ? "#991b1b" : theme.text,
                    }}
                  >
                    {p.absent ? "ABSENT" : "Present"}
                  </button>
                </div>
              ))}
            </div>

            <div className="border-t pt-4" style={{ borderColor: theme.rowBorder }}>
              <div className="text-xs font-black mb-2 opacity-60" style={{ color: theme.text }}>IMPORT JSON (paste below)</div>
              <textarea
                value={importText}
                onChange={e => setImportText(e.target.value)}
                className="w-full h-24 text-xs rounded-xl border-2 p-2 font-mono outline-none resize-none"
                style={{ borderColor: theme.rowBorder, background: theme.bg ?? "#fff" }}
                placeholder='[{"id":"p01","firstName":"...","gender":"unspecified"}]'
              />
              {importError && <div className="text-xs text-red-500 font-bold mt-1">{importError}</div>}
              <button onClick={doImport} className="mt-2 text-xs font-black px-3 py-1.5 rounded-xl flex items-center gap-1" style={{ background: theme.soft, color: theme.text }}>
                <Upload size={12} /> Import
              </button>
            </div>
          </div>

          <div className="px-6 py-3 border-t text-xs opacity-50 font-bold text-center" style={{ borderColor: theme.rowBorder, color: theme.text }}>
            Changes save to this browser only · Gender is never guessed from names
          </div>
        </motion.div>
      </motion.div>
    );
  }

  function SettingsPopover() {
    const sBtn = (label: string, active: boolean, onClick: () => void) => (
      <button onClick={onClick} className="px-2.5 py-1 rounded-lg text-xs font-black border-2 transition-all" style={{ background: active ? theme.accent : theme.soft, color: active ? "#fff" : theme.text, borderColor: active ? theme.accent : theme.rowBorder }}>
        {label}
      </button>
    );
    return (
      <motion.div
        ref={settingsRef}
        initial={{ opacity: 0, y: -6, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -6, scale: 0.97 }}
        transition={{ duration: md }}
        className="absolute top-full right-0 mt-1.5 z-50 rounded-2xl border-2 shadow-2xl p-4 flex flex-col gap-3 min-w-[320px]"
        style={{ background: theme.card, borderColor: theme.rowBorder }}
      >
        <div>
          <div className="text-[10px] font-black opacity-50 mb-1.5" style={{ color: theme.text }}>MODE</div>
          <div className="flex gap-1.5">
            {sBtn("🔀 Alternating", settings.mode === "alternating", () => setSettings(s => ({ ...s, mode: "alternating" })))}
            {sBtn("🎲 Random", settings.mode === "random", () => setSettings(s => ({ ...s, mode: "random" })))}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-black opacity-50 mb-1.5" style={{ color: theme.text }}>START WITH</div>
          <div className="flex gap-1.5">
            {sBtn("Auto", settings.startWith === "auto", () => setSettings(s => ({ ...s, startWith: "auto" })))}
            {sBtn("Boy first", settings.startWith === "boy", () => setSettings(s => ({ ...s, startWith: "boy" })))}
            {sBtn("Girl first", settings.startWith === "girl", () => setSettings(s => ({ ...s, startWith: "girl" })))}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-black opacity-50 mb-1.5" style={{ color: theme.text }}>UNSPECIFIED</div>
          <div className="flex gap-1.5">
            {sBtn("Balance", settings.unspecifiedHandling === "balance", () => setSettings(s => ({ ...s, unspecifiedHandling: "balance" })))}
            {sBtn("At end", settings.unspecifiedHandling === "end", () => setSettings(s => ({ ...s, unspecifiedHandling: "end" })))}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-black opacity-50 mb-1.5" style={{ color: theme.text }}>VIEW MODE</div>
          <div className="flex gap-1.5">
            {sBtn("Reveal 1", view === "reveal1", () => setView("reveal1"))}
            {sBtn("Reveal 5", view === "reveal5", () => setView("reveal5"))}
            {sBtn("Full list", view === "full", () => setView("full"))}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-black opacity-50 mb-1.5" style={{ color: theme.text }}>THEME</div>
          <div className="flex gap-2">
            {Object.entries(LINEUP_THEMES).map(([name, t]) => (
              <button key={name} title={name} onClick={() => setThemeName(name)}
                className="w-8 h-8 rounded-full border-4 transition-all hover:scale-110"
                style={{ background: t.accent, borderColor: themeName === name ? t.text : "transparent", boxShadow: themeName === name ? `0 0 0 2px ${t.accent}` : "none" }} />
            ))}
          </div>
          <div className="text-[9px] opacity-40 mt-1 font-bold" style={{ color: theme.text }}>{themeName}</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold" style={{ color: theme.text }}>⚡ Reduce Motion</span>
          <button onClick={() => setReduceMotion(r => !r)}
            className="ml-auto w-10 h-5 rounded-full border-2 relative transition-all"
            style={{ background: reduceMotion ? theme.accent : theme.rowBorder, borderColor: reduceMotion ? theme.accent : theme.rowBorder }}>
            <div className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all" style={{ left: reduceMotion ? "calc(100% - 18px)" : "2px" }} />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold" style={{ color: theme.text }}>Show gender dots on print</span>
          <button onClick={() => setShowGenderDots(r => !r)}
            className="ml-auto w-10 h-5 rounded-full border-2 relative transition-all"
            style={{ background: showGenderDots ? theme.accent : theme.rowBorder, borderColor: showGenderDots ? theme.accent : theme.rowBorder }}>
            <div className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all" style={{ left: showGenderDots ? "calc(100% - 18px)" : "2px" }} />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col" style={{ background: theme.bg, backgroundImage: dotPattern(theme.rowBorder), fontFamily: "'Nunito', sans-serif" }}>

      {/* HEADER */}
      <header className="shrink-0 h-12 flex items-center px-3 gap-2 border-b shadow-sm relative" style={{ background: theme.card, borderColor: theme.rowBorder }}>
        <button onClick={() => setLocation("/")} data-testid="lineup-back"
          className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black transition-colors shrink-0"
          style={{ background: theme.soft, color: theme.text }}>
          <ChevronLeft size={14} /> Home
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-lg">🎯</span>
          <span className="font-black text-base" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>Line-Up Shuffle</span>
        </div>

        <div className="w-px h-6 mx-1 opacity-30" style={{ background: theme.text }} />

        {/* Main actions */}
        {[
          { label: "Shuffle", icon: Shuffle, testid: "lineup-shuffle", action: doShuffle, disabled: locked, title: "Generate new lineup" },
          { label: "Re-shuffle", icon: Shuffle, testid: "lineup-reshuffle", action: doShuffle, disabled: locked, title: "Generate again" },
        ].map(btn => (
          <motion.button key={btn.testid} whileTap={reduceMotion ? undefined : { scale: 0.93 }}
            onClick={btn.action} disabled={btn.disabled} data-testid={btn.testid} title={btn.title}
            className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black border-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: theme.accent, color: "#fff", borderColor: theme.accent }}>
            <btn.icon size={13} /> {btn.label}
          </motion.button>
        ))}

        <button onClick={() => setLocked(l => !l)} data-testid="lineup-lock"
          className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black border-2 transition-all"
          style={{ background: locked ? "#fef2f2" : theme.soft, color: locked ? "#991b1b" : theme.text, borderColor: locked ? "#fca5a5" : theme.rowBorder }}
          title={locked ? "Unlock" : "Lock"}>
          {locked ? <Lock size={13} /> : <Unlock size={13} />}
          {locked ? "Locked" : "Lock"}
        </button>

        <button onClick={doUndo} disabled={undoStack.length === 0 || locked} data-testid="lineup-undo"
          className="flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-black border-2 transition-all disabled:opacity-30"
          style={{ background: theme.soft, color: theme.text, borderColor: theme.rowBorder }}>
          <Undo2 size={13} /> Undo
        </button>

        <div className="flex-1" />

        {/* Right cluster */}
        <button onClick={() => setSwapMode(s => !s)} data-testid="lineup-swap"
          className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black border-2 transition-all"
          style={{ background: swapMode ? theme.accent : theme.soft, color: swapMode ? "#fff" : theme.text, borderColor: swapMode ? theme.accent : theme.rowBorder }}>
          <ArrowLeftRight size={13} /> Swap
        </button>

        <button onClick={() => setShowClassList(true)} data-testid="lineup-classlist"
          className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black border-2 transition-all"
          style={{ background: theme.soft, color: theme.text, borderColor: theme.rowBorder }}>
          <Users size={13} /> Class List
        </button>

        <div className="relative">
          <button onClick={() => setShowSettings(s => !s)} data-testid="lineup-settings"
            className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black border-2 transition-all"
            style={{ background: showSettings ? theme.accent : theme.soft, color: showSettings ? "#fff" : theme.text, borderColor: showSettings ? theme.accent : theme.rowBorder }}>
            <Settings size={13} /> Settings
          </button>
          <AnimatePresence>
            {showSettings && <SettingsPopover />}
          </AnimatePresence>
        </div>

        <button onClick={doPrintA3} disabled={order.length === 0} data-testid="lineup-print-a3"
          className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black border-2 transition-all disabled:opacity-40"
          style={{ background: theme.soft, color: theme.text, borderColor: theme.rowBorder }}>
          <Printer size={13} /> A3
        </button>

        <button onClick={doPrintStrips} disabled={order.length === 0} data-testid="lineup-print-strips"
          className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-black border-2 transition-all disabled:opacity-40"
          style={{ background: theme.soft, color: theme.text, borderColor: theme.rowBorder }}>
          <Scissors size={13} /> Strips
        </button>
      </header>

      {/* BODY */}
      <div className="flex-1 overflow-hidden flex">

        {/* ══ LEFT: REVEAL PANEL ══ */}
        <div className="w-[380px] shrink-0 h-full flex flex-col border-r p-3 gap-2" style={{ background: theme.card, borderColor: theme.rowBorder }}>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-black text-sm" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>
              {view === "full" ? "📋 Full View" : "👁️ Reveal Panel"}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: theme.accent, color: "#fff" }}>
              {revealedCount}/{order.length}
            </span>
            {view !== "full" && (
              <button onClick={() => setPaused(p => !p)} className="ml-auto p-1.5 rounded-lg transition-colors" style={{ background: theme.soft, color: theme.text }}>
                {paused ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
            )}
          </div>

          {order.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-50 gap-3">
              <div className="text-5xl">🎯</div>
              <div className="font-bold text-sm" style={{ color: theme.text }}>Press Shuffle to generate a line-up</div>
            </div>
          ) : allDone && view !== "full" ? (
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: md }}
              className="flex-1 flex flex-col items-center justify-center text-center gap-3">
              <div className="text-5xl">🎉</div>
              <div className="font-black text-xl" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.accent }}>All lined up!</div>
              <div className="text-sm font-bold opacity-60" style={{ color: theme.text }}>{order.length} pupils</div>
              <button onClick={() => setRevealed(0)}
                className="mt-2 px-4 py-2 rounded-xl text-sm font-black border-2"
                style={{ background: theme.soft, color: theme.text, borderColor: theme.rowBorder }}>
                ↩ Reset reveal
              </button>
            </motion.div>
          ) : view === "full" ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2">
              <div className="text-4xl">📋</div>
              <div className="font-black text-lg" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>Showing full list →</div>
              <div className="text-xs opacity-60 font-bold" style={{ color: theme.text }}>All pupils visible in the right panel</div>
            </div>
          ) : (
            <>
              {/* NEXT card */}
              {nextPupil && !paused && (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={nextPupil.id}
                    initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.85, y: reduceMotion ? 0 : 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.85, y: reduceMotion ? 0 : -10 }}
                    transition={{ duration: md, ease: "easeOut" }}
                    className="rounded-3xl border-4 p-6 text-center shrink-0"
                    style={{ background: theme.bg ?? "#fff", borderColor: theme.accent, boxShadow: `0 8px 32px ${theme.accent}40` }}
                  >
                    <div className="text-xs font-black opacity-60 mb-1 tracking-widest" style={{ color: theme.text }}>NEXT UP</div>
                    <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-black mx-auto mb-2"
                      style={{ background: theme.accent, color: "#fff", fontFamily: "'Fredoka One',sans-serif" }}>
                      {revealedCount + 1}
                    </div>
                    <div className="font-black leading-none" style={{ fontFamily: "'Fredoka One',sans-serif", fontSize: "3rem", color: theme.text }}>
                      {nextPupil.firstName}
                    </div>
                  </motion.div>
                </AnimatePresence>
              )}
              {paused && (
                <div className="rounded-3xl border-4 border-dashed p-6 text-center shrink-0 opacity-30" style={{ borderColor: theme.rowBorder }}>
                  <div className="text-4xl">⏸️</div>
                  <div className="font-bold text-sm mt-2" style={{ color: theme.text }}>List hidden</div>
                </div>
              )}

              {/* Reveal 5 mode: show next 5 */}
              {view === "reveal5" && !paused && order.slice(revealedCount, revealedCount + 5).filter(id => pupilMap[id]).length > 1 && (
                <div className="flex flex-col gap-1 shrink-0">
                  {order.slice(revealedCount + 1, revealedCount + 5).map((id, i) => {
                    const p = pupilMap[id]; if (!p) return null;
                    return (
                      <div key={id} className="rounded-xl px-3 py-1.5 flex items-center gap-2 opacity-70" style={{ background: theme.soft }}>
                        <span className="text-xs font-black w-5 h-5 rounded-full flex items-center justify-center" style={{ background: theme.accent, color: "#fff" }}>{revealedCount + i + 2}</span>
                        <span className="text-sm font-black" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>{p.firstName}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Reveal button */}
              <motion.button
                whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                onClick={() => revealNext(view === "reveal5" ? 5 : 1)}
                disabled={allDone}
                data-testid="lineup-reveal-next"
                className="shrink-0 w-full py-3 rounded-2xl font-black text-base border-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                style={{ background: theme.accent, color: "#fff", borderColor: theme.accent }}>
                <ChevronRight size={18} /> {view === "reveal5" ? "Reveal 5" : "Reveal Next"}
              </motion.button>

              {/* Already lined up */}
              {alreadyRevealed.length > 0 && !paused && (
                <div className="flex-1 overflow-hidden flex flex-col min-h-0">
                  <div className="text-[10px] font-black opacity-50 mb-1.5 shrink-0" style={{ color: theme.text }}>ALREADY IN LINE</div>
                  <div className="flex-1 overflow-y-auto space-y-1">
                    {alreadyRevealed.map((p, i) => (
                      <div key={p.id} className="flex items-center gap-2 rounded-lg px-2 py-1" style={{ background: theme.soft }}>
                        <span className="text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ background: theme.rowBorder, color: theme.text }}>{i + 1}</span>
                        <span className="text-sm font-black" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>{p.firstName}</span>
                        <Check size={11} className="ml-auto shrink-0" style={{ color: theme.accent }} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ══ RIGHT: FULL LIST PANEL ══ */}
        <div className="flex-1 h-full flex flex-col overflow-hidden p-3 gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-black text-sm" style={{ fontFamily: "'Fredoka One',sans-serif", color: theme.text }}>👥 Class Order</span>
            <span className="text-xs opacity-60 font-bold" style={{ color: theme.text }}>
              {pupils.filter(p => !p.absent).length} present · {pupils.filter(p => p.absent).length} absent
            </span>
            {swapMode && (
              <span className="text-xs font-black px-2 py-0.5 rounded-full ml-2" style={{ background: theme.accent, color: "#fff" }}>
                {swapA ? "Now click the second pupil" : "Click a pupil to swap"}
              </span>
            )}
            {swapMode && (
              <button onClick={() => { setSwapMode(false); setSwapA(null); }} className="ml-auto text-xs font-black px-2 py-0.5 rounded-lg" style={{ background: "#fee2e2", color: "#991b1b" }}>
                <X size={11} className="inline" /> Cancel
              </button>
            )}
          </div>

          {order.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center opacity-40 gap-3 text-center">
              <div className="text-5xl">📋</div>
              <div className="font-bold" style={{ color: theme.text }}>Press Shuffle to generate a line-up</div>
              <div className="text-xs font-bold opacity-60" style={{ color: theme.text }}>Tap any row to mark as absent</div>
            </div>
          ) : (
            <div className="flex-1 overflow-hidden flex gap-3 min-h-0">
              {[leftCol, rightCol].map((col, ci) => (
                <div key={ci} className="flex-1 flex flex-col gap-1.5 overflow-hidden">
                  {col.map(({ id, pos }) => <PupilRow key={id} id={id} pos={pos} />)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CLASS LIST MODAL */}
      <AnimatePresence>
        {showClassList && <ClassListModal />}
      </AnimatePresence>
    </div>
  );
}
