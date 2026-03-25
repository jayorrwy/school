import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, pupilRowSchema } from "@shared/routes";
import { z } from "zod";
import { useClassJobsSync } from "@/modules/class-jobs/useStore";
import { useHubSettings } from "@/modules/hub-settings/context";
import { useLocation } from "wouter";
import { ChevronLeft, Printer, Users, BarChart2, Clock, Settings, Maximize2, Plus, Minus, X, Check, RefreshCw, ListOrdered, Trash2, Lock, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

// ─── DATA ─────────────────────────────────────────────────────────────────────
const rosterListSchema = z.array(pupilRowSchema);

const DEFAULT_JOBS = [
  { id:"ipad",        label:"iPad Collection",    slots:4, icon:"📱", color:"yellow", locks:[] },
  { id:"door",        label:"Door Holder",         slots:2, icon:"🚪", color:"green",  locks:[] },
  { id:"tidy",        label:"Tidy Up Team",        slots:2, icon:"🧹", color:"red",    locks:[] },
  { id:"lunchbox",    label:"Lunchbox Monitor",    slots:3, icon:"🍱", color:"blue",   locks:[] },
  { id:"resource",    label:"Resource Monitor",    slots:2, icon:"📦", color:"purple", locks:[] },
  { id:"line",        label:"Line Leader",         slots:1, icon:"🚶", color:"orange", locks:[] },
  { id:"whiteboard",  label:"Whiteboard Monitor",  slots:2, icon:"✏️", color:"teal",  locks:[] },
  { id:"lunch_order", label:"Lunch Order Monitor", slots:1, icon:"📋", color:"lime",   locks:[] },
];

const SEED_HISTORY = [
  {pupil:"Radin",job:"ipad",date:"19/01"},{pupil:"Rocco",job:"ipad",date:"19/01"},{pupil:"Liana",job:"ipad",date:"19/01"},
  {pupil:"Leo",job:"ipad",date:"19/01"},{pupil:"Michael",job:"ipad",date:"12/01"},{pupil:"Jessica",job:"ipad",date:"12/01"},
  {pupil:"Jayden",job:"ipad",date:"12/01"},{pupil:"Aurora",job:"ipad",date:"12/01"},{pupil:"Emeli",job:"ipad",date:"28/01"},
  {pupil:"Marley",job:"ipad",date:"28/01"},{pupil:"Olivia",job:"ipad",date:"28/01"},{pupil:"Ryan",job:"ipad",date:"28/01"},
  {pupil:"Joey",job:"ipad",date:"02/02"},{pupil:"Libby",job:"ipad",date:"02/02"},{pupil:"Mia",job:"ipad",date:"02/02"},
  {pupil:"Minneigh",job:"ipad",date:"02/02"},{pupil:"Harper",job:"ipad",date:"09/02"},
  {pupil:"Radin",job:"door",date:"02/02"},{pupil:"Liana",job:"door",date:"28/01"},{pupil:"Michael",job:"door",date:"19/01"},
  {pupil:"Jessica",job:"door",date:"02/02"},{pupil:"Harper",job:"door",date:"12/01"},{pupil:"Aurora",job:"door",date:"28/01"},
  {pupil:"Aizah",job:"door",date:"19/01"},{pupil:"Cila",job:"door",date:"12/01"},
  {pupil:"Emeli",job:"tidy",date:"12/01"},{pupil:"Abbie",job:"tidy",date:"19/01"},{pupil:"Mia",job:"tidy",date:"19/01"},
  {pupil:"Minneigh",job:"tidy",date:"12/01"},
  {pupil:"Rocco",job:"lunchbox",date:"02/02"},{pupil:"Michael",job:"lunchbox",date:"28/01"},{pupil:"Jessica",job:"lunchbox",date:"19/01"},
  {pupil:"Leo",job:"lunchbox",date:"12/01"},{pupil:"Jayden",job:"lunchbox",date:"28/01"},{pupil:"Mark",job:"lunchbox",date:"02/02"},
  {pupil:"Muhannad",job:"lunchbox",date:"19/01"},{pupil:"Jay",job:"lunchbox",date:"19/01"},{pupil:"Abbie",job:"lunchbox",date:"02/02"},
  {pupil:"Ryan",job:"lunchbox",date:"12/01"},{pupil:"Zayan",job:"lunchbox",date:"12/01"},{pupil:"Mia",job:"lunchbox",date:"28/01"},
  {pupil:"Radin",job:"resource",date:"12/01"},{pupil:"Libby",job:"resource",date:"28/01"},{pupil:"Leo",job:"resource",date:"02/02"},
  {pupil:"Emeli",job:"resource",date:"19/01"},{pupil:"Olivia",job:"resource",date:"19/01"},{pupil:"Harper",job:"resource",date:"02/02"},
  {pupil:"Minneigh",job:"resource",date:"28/01"},{pupil:"Erin",job:"resource",date:"12/01"},
  {pupil:"Joey",job:"line",date:"28/01"},{pupil:"Mark",job:"line",date:"19/01"},{pupil:"Jay",job:"line",date:"12/01"},
  {pupil:"Zayan",job:"line",date:"02/02"},
  {pupil:"Marley",job:"whiteboard",date:"02/02"},{pupil:"Liana",job:"whiteboard",date:"02/02"},{pupil:"Mehmet",job:"whiteboard",date:"12/01"},
  {pupil:"Libby",job:"whiteboard",date:"12/01"},{pupil:"Leo",job:"whiteboard",date:"28/01"},{pupil:"Abbie",job:"whiteboard",date:"28/01"},
  {pupil:"Erin",job:"whiteboard",date:"19/01"},{pupil:"Zayan",job:"whiteboard",date:"19/01"},
  {pupil:"Joey",job:"lunch_order",date:"12/01"},{pupil:"Mark",job:"lunch_order",date:"28/01"},{pupil:"Erin",job:"lunch_order",date:"02/02"},
  {pupil:"Harper",job:"lunch_order",date:"19/01"},
];

const JOB_PALETTE: Record<string, { bg: string; border: string; pill: string; text: string; light: string }> = {
  yellow:{ bg:"#fff8ec", border:"#f5c842", pill:"#d4a800", text:"#7a5c00", light:"#fef9e7" },
  green: { bg:"#f0fdf4", border:"#86efac", pill:"#16a34a", text:"#14532d", light:"#dcfce7" },
  red:   { bg:"#fef2f2", border:"#fca5a5", pill:"#dc2626", text:"#7f1d1d", light:"#fee2e2" },
  blue:  { bg:"#f0f9ff", border:"#7dd3fc", pill:"#0284c7", text:"#0c4a6e", light:"#dbeafe" },
  purple:{ bg:"#fdf4ff", border:"#d8b4fe", pill:"#9333ea", text:"#4a044e", light:"#f3e8ff" },
  orange:{ bg:"#fff7ed", border:"#fdba74", pill:"#ea580c", text:"#7c2d12", light:"#ffedd5" },
  teal:  { bg:"#f0fdfa", border:"#5eead4", pill:"#0d9488", text:"#134e4a", light:"#ccfbf1" },
  lime:  { bg:"#f7fee7", border:"#bef264", pill:"#65a30d", text:"#365314", light:"#ecfccb" },
  pink:  { bg:"#fdf2f8", border:"#f0abfc", pill:"#c026d3", text:"#4a044e", light:"#fae8ff" },
  slate: { bg:"#f8fafc", border:"#94a3b8", pill:"#475569", text:"#0f172a", light:"#f1f5f9" },
};

const COLOR_OPTIONS = Object.keys(JOB_PALETTE);
const JOB_ICONS = ["📱","🚪","🧹","🍱","📦","🚶","✏️","📋","⭐","🎒","📚","🖊️","🗑️","💧","🌱","🎨","🔑","📢","🧴","🪴"];

const LS = {
  history: "p4a_history_v4",
  rota:    "p4a_rota_v4",
  jobs:    "p4a_jobs_v4",
  absent:  "p4a_absent_v4",
  pupils:  "p4a_pupils_v4",
  rotaDay: "p4a_rotaday_v4",
};

// ─── TYPES ────────────────────────────────────────────────────────────────────
type Job = { id: string; label: string; slots: number; icon: string; color: string; locks: string[] };
type HistoryEntry = { pupil: string; job: string; date: string };
type Rota = { date: string; assignment: Record<string, string[]>; confirmed: boolean };
type View = "week" | "stats" | "log" | "pupils";

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function lsGet<T>(key: string, fb: T): T {
  try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fb; } catch { return fb; }
}
function lsSet(key: string, val: unknown) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  fetch(`/api/store/${encodeURIComponent(key)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value: val }),
  }).catch(() => {});
}
function todayStr() {
  const d = new Date();
  return String(d.getDate()).padStart(2,"0") + "/" + String(d.getMonth()+1).padStart(2,"0");
}
function getWeekLabel() {
  const d = new Date(), mon = new Date(d);
  mon.setDate(d.getDate() - ((d.getDay()+6)%7));
  const fri = new Date(mon); fri.setDate(mon.getDate()+4);
  const fmt = (x: Date) => x.getDate() + " " + x.toLocaleString("en-GB",{month:"short"});
  return "w/c " + fmt(mon) + " – " + fri.getDate() + " " + fri.toLocaleString("en-GB",{month:"short"});
}
function dateToNum(s: string) { if(!s)return 0; const [d,m]=s.split("/").map(Number); return m*100+d; }
function getCounts(hist: HistoryEntry[], jobs: Job[], pupils: string[]) {
  const c: Record<string,Record<string,number>> = {};
  pupils.forEach(p => { c[p]={}; jobs.forEach(j => { c[p][j.id]=0; }); });
  hist.forEach(({pupil,job}) => { if(c[pupil]&&c[pupil][job]!==undefined) c[pupil][job]++; });
  return c;
}
function getLastDone(hist: HistoryEntry[], jobs: Job[], pupils: string[]) {
  const l: Record<string,Record<string,number>> = {};
  pupils.forEach(p => { l[p]={}; jobs.forEach(j => { l[p][j.id]=0; }); });
  hist.forEach(({pupil,job,date}) => {
    if(l[pupil]&&l[pupil][job]!==undefined) { const n=dateToNum(date); if(n>l[pupil][job]) l[pupil][job]=n; }
  });
  return l;
}
function isOverdue(rotaDay: number, rota: Rota | null) {
  if(rotaDay===-1) return false;
  const today = new Date(), todayDay = today.getDay();
  const mon = new Date(today); mon.setDate(today.getDate()-((today.getDay()+6)%7));
  const targetDate = new Date(mon); targetDate.setDate(mon.getDate()+((rotaDay+6)%7));
  if(today < targetDate) return false;
  if(!rota) return true;
  const [rd,rm] = rota.date.split("/").map(Number);
  const rotaDate = new Date(today.getFullYear(),rm-1,rd);
  return rotaDate < targetDate;
}
function getFairnessLevel(job: Job, counts: Record<string,Record<string,number>>, pupils: string[]): "green"|"amber"|"red" {
  const vals = pupils.map(p => counts[p]?.[job.id] || 0);
  const mean = vals.reduce((s,n)=>s+n,0)/Math.max(vals.length,1);
  const stdDev = Math.sqrt(vals.reduce((s,n)=>s+Math.pow(n-mean,2),0)/Math.max(vals.length,1));
  if(stdDev < 0.6) return "green";
  if(stdDev < 1.5) return "amber";
  return "red";
}

// ─── MODAL SHELL ──────────────────────────────────────────────────────────────
function Modal({ onClose, children, wide }: { onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/55 z-[100] flex items-center justify-center p-5"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 16 }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className={`bg-white rounded-3xl shadow-2xl overflow-y-auto max-h-[90vh] w-full ${wide ? "max-w-2xl" : "max-w-lg"}`}
        style={{ padding: "28px" }}
      >
        {children}
      </motion.div>
    </div>
  );
}

// ─── ATTENDANCE MODAL ─────────────────────────────────────────────────────────
function AttendanceModal({ pupils, absent, setAbsent, onClose }: {
  pupils: string[]; absent: string[]; setAbsent: (fn: (prev: string[]) => string[]) => void; onClose: () => void;
}) {
  return (
    <Modal onClose={onClose}>
      <div className="flex justify-between items-center mb-4">
        <h2 className="font-display text-2xl text-slate-800">✅ Attendance</h2>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">✕</button>
      </div>
      <p className="text-sm text-slate-500 mb-4">Tap a pupil to mark them <strong>absent</strong> — they won't be assigned a job.</p>
      <div className="flex flex-wrap gap-2">
        {pupils.map(p => {
          const isAbsent = absent.includes(p);
          return (
            <button
              key={p}
              onClick={() => setAbsent(prev => isAbsent ? prev.filter(x=>x!==p) : [...prev,p])}
              className={`px-4 py-2 rounded-full border-2 font-bold text-sm transition-all ${isAbsent ? "border-red-400 bg-red-50 text-red-600 line-through" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"}`}
            >
              {p}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-slate-500">
        {absent.length === 0 ? "All pupils present." : <><strong className="text-red-600">{absent.length} absent:</strong> {absent.join(", ")}</>}
      </p>
      <button onClick={onClose} className="mt-5 w-full py-3 rounded-xl bg-slate-800 text-white font-display text-lg hover:bg-slate-700 transition">Done</button>
    </Modal>
  );
}

// ─── MANAGE JOBS MODAL ────────────────────────────────────────────────────────
function ManageJobsModal({ jobs, setJobs, pupils, onClose }: {
  jobs: Job[]; setJobs: (jobs: Job[]) => void; pupils: string[]; onClose: () => void;
}) {
  const [newLabel, setNewLabel] = useState("");
  const [newIcon, setNewIcon] = useState("⭐");
  const [newColor, setNewColor] = useState("blue");
  const [newSlots, setNewSlots] = useState(1);
  const [lockJobId, setLockJobId] = useState<string|null>(null);
  const [err, setErr] = useState("");

  function save(updated: Job[]) { setJobs(updated); lsSet(LS.jobs, updated); }
  function addJob() {
    if(!newLabel.trim()) { setErr("Enter a job name."); return; }
    save([...jobs, { id:"job_"+Date.now(), label:newLabel.trim(), slots:newSlots, icon:newIcon, color:newColor, locks:[] }]);
    setNewLabel(""); setNewIcon("⭐"); setNewColor("blue"); setNewSlots(1); setErr("");
  }
  function removeJob(id: string) { save(jobs.filter(j=>j.id!==id)); }
  function updateSlots(id: string, delta: number) {
    save(jobs.map(j => j.id===id ? {...j, slots:Math.max(1,j.slots+delta)} : j));
  }
  function toggleLock(jobId: string, pupil: string) {
    save(jobs.map(j => j.id===jobId ? {...j, locks:j.locks.includes(pupil)?j.locks.filter(p=>p!==pupil):[...j.locks,pupil]} : j));
  }

  const lockJob = lockJobId ? jobs.find(j=>j.id===lockJobId) : null;

  return (
    <Modal onClose={onClose} wide>
      <div className="flex justify-between items-center mb-5">
        <h2 className="font-display text-2xl text-slate-800">⚙️ Manage Jobs</h2>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">✕</button>
      </div>

      {lockJob && (
        <div className="mb-5 p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl">
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-slate-700">🔒 Lock pupils to: {lockJob.label}</span>
            <button onClick={()=>setLockJobId(null)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">✕</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {pupils.map(p => {
              const c = JOB_PALETTE[lockJob.color]||JOB_PALETTE.blue;
              const locked = lockJob.locks.includes(p);
              return (
                <button key={p} onClick={()=>toggleLock(lockJob.id,p)}
                  className="px-3 py-1.5 rounded-full font-bold text-sm border-2 transition"
                  style={locked ? { background:c.pill, color:"#fff", borderColor:c.pill } : { background:"#fff", color:c.text, borderColor:c.border }}
                >
                  {locked && "🔒 "}{p}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-400">{lockJob.locks.length} locked to this job</p>
        </div>
      )}

      <div className="flex flex-col gap-2 mb-5">
        {jobs.map(j => {
          const c = JOB_PALETTE[j.color]||JOB_PALETTE.blue;
          return (
            <div key={j.id} className="flex items-center gap-3 p-3 rounded-xl border-2 transition" style={{ background:c.bg, borderColor:c.border }}>
              <span className="text-2xl">{j.icon}</span>
              <span className="flex-1 font-bold text-sm" style={{ color:c.text }}>{j.label}</span>
              {j.locks.length>0 && <span className="text-xs bg-white/70 px-2 py-0.5 rounded-full font-bold" style={{ color:c.text }}>🔒{j.locks.length}</span>}
              <div className="flex items-center gap-1">
                <button onClick={()=>updateSlots(j.id,-1)} className="w-7 h-7 rounded-lg bg-white/60 hover:bg-white flex items-center justify-center font-bold text-slate-600"><Minus className="w-3 h-3"/></button>
                <span className="w-6 text-center font-black text-sm" style={{color:c.text}}>{j.slots}</span>
                <button onClick={()=>updateSlots(j.id,+1)} className="w-7 h-7 rounded-lg bg-white/60 hover:bg-white flex items-center justify-center font-bold text-slate-600"><Plus className="w-3 h-3"/></button>
              </div>
              <button onClick={()=>setLockJobId(lockJobId===j.id?null:j.id)} className="p-1.5 rounded-lg hover:bg-white/60 transition text-slate-500"><Lock className="w-4 h-4"/></button>
              <button onClick={()=>removeJob(j.id)} className="p-1.5 rounded-lg hover:bg-red-100 transition text-red-400"><Trash2 className="w-4 h-4"/></button>
            </div>
          );
        })}
      </div>

      <div className="border-t border-slate-100 pt-4">
        <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3">Add new job</p>
        {err && <p className="text-sm text-red-500 mb-2">{err}</p>}
        <div className="flex gap-2 mb-3">
          <input
            value={newLabel} onChange={e=>setNewLabel(e.target.value)}
            placeholder="Job name..."
            className="flex-1 px-4 py-2 rounded-xl border-2 border-slate-200 font-bold text-sm text-slate-700 focus:outline-none focus:border-amber-400"
          />
          <select value={newIcon} onChange={e=>setNewIcon(e.target.value)} className="w-16 px-2 py-2 rounded-xl border-2 border-slate-200 text-xl text-center focus:outline-none focus:border-amber-400">
            {JOB_ICONS.map(ic => <option key={ic} value={ic}>{ic}</option>)}
          </select>
          <select value={newColor} onChange={e=>setNewColor(e.target.value)} className="px-3 py-2 rounded-xl border-2 border-slate-200 text-sm font-bold focus:outline-none focus:border-amber-400">
            {COLOR_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="flex items-center gap-1 bg-slate-100 rounded-xl px-2">
            <button onClick={()=>setNewSlots(s=>Math.max(1,s-1))} className="p-1 text-slate-500"><Minus className="w-3 h-3"/></button>
            <span className="w-5 text-center font-black text-sm">{newSlots}</span>
            <button onClick={()=>setNewSlots(s=>s+1)} className="p-1 text-slate-500"><Plus className="w-3 h-3"/></button>
          </div>
        </div>
        <button onClick={addJob} className="w-full py-3 rounded-xl bg-slate-800 text-white font-display text-lg hover:bg-slate-700 transition flex items-center justify-center gap-2">
          <Plus className="w-5 h-5"/> Add Job
        </button>
      </div>
    </Modal>
  );
}

// ─── PUPIL STATS MODAL ────────────────────────────────────────────────────────
function PupilStatsModal({ pupil, history, jobs, onClose }: {
  pupil: string; history: HistoryEntry[]; jobs: Job[]; onClose: () => void;
}) {
  const myHistory = [...history].filter(e=>e.pupil===pupil).reverse();
  const counts: Record<string,number> = {}; jobs.forEach(j=>counts[j.id]=0);
  myHistory.forEach(e=>{ if(counts[e.job]!==undefined) counts[e.job]++; });
  const maxCount = Math.max(1,...Object.values(counts));
  return (
    <Modal onClose={onClose} wide>
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="font-display text-2xl text-slate-800">{pupil}</h2>
          <p className="text-sm text-slate-500">{myHistory.length} total assignments</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">✕</button>
      </div>
      <div className="flex flex-col gap-3 mb-5">
        {jobs.map(j => {
          const c = JOB_PALETTE[j.color]||JOB_PALETTE.blue;
          const n = counts[j.id];
          const pct = Math.round((n/maxCount)*100);
          return (
            <div key={j.id}>
              <div className="flex items-center gap-3 mb-1">
                <span className="text-lg w-7">{j.icon}</span>
                <span className="flex-1 text-sm font-bold text-slate-700">{j.label}</span>
                <span className="text-sm font-black" style={{color:c.text}}>{n}×</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <motion.div initial={{width:0}} animate={{width:pct+"%"}} transition={{duration:0.5,ease:"easeOut"}}
                  className="h-full rounded-full" style={{background:c.pill}} />
              </div>
            </div>
          );
        })}
      </div>
      {myHistory.length > 0 && (
        <div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3">Recent history</p>
          <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
            {myHistory.slice(0,10).map((e,i) => {
              const job = jobs.find(j=>j.id===e.job); const c = JOB_PALETTE[job?.color||"blue"]||JOB_PALETTE.blue;
              return (
                <div key={i} className="flex items-center gap-3 p-2 rounded-xl" style={{background:c.bg, border:`1px solid ${c.border}`}}>
                  <span className="text-lg">{job?.icon||"?"}</span>
                  <span className="flex-1 text-sm font-bold" style={{color:c.text}}>{job?.label||e.job}</span>
                  <span className="text-xs text-slate-400">{e.date}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Modal>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function ClassJobs() {
  const { ready } = useClassJobsSync();
  const [, setLocation] = useLocation();
  const { schoolName, classYear } = useHubSettings();
  const mainRef = useRef<HTMLDivElement>(null);

  // ── State ──────────────────────────────────────────────────────────────────
  const [history, setHistory] = useState<HistoryEntry[]>(() => lsGet(LS.history, SEED_HISTORY));
  const [rota, setRota] = useState<Rota|null>(() => lsGet(LS.rota, null));
  const [jobs, setJobs] = useState<Job[]>(() => lsGet(LS.jobs, DEFAULT_JOBS));
  const [pupils, setPupils] = useState<string[]>(() => lsGet(LS.pupils, []));

  const { data: rosterFromApi } = useQuery({
    queryKey: [api.pupils.list.path, "active"],
    queryFn: async () => {
      const res = await fetch(api.pupils.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load class list");
      return rosterListSchema.parse(await res.json());
    },
  });

  useEffect(() => {
    if (rosterFromApi?.length) {
      setPupils(rosterFromApi.map((p) => p.firstName));
    }
  }, [rosterFromApi]);
  const [absent, setAbsent] = useState<string[]>(() => lsGet(LS.absent, []));
  const [rotaDay, setRotaDay] = useState<number>(() => lsGet(LS.rotaDay, 1));
  const [view, setView] = useState<View>("week");
  const [animKey, setAnimKey] = useState(0);
  const [flash, setFlash] = useState<{msg:string;type:string}|null>(null);
  const [dragging, setDragging] = useState<{pupil:string;fromJob:string}|null>(null);
  const [dragOver, setDragOver] = useState<string|null>(null);
  const [statsPupil, setStatsPupil] = useState<string|null>(null);
  const [showAttendance, setShowAttendance] = useState(false);
  const [showManageJobs, setShowManageJobs] = useState(false);
  const [confirmReset, setConfirmReset] = useState<"seed"|"blank"|null>(null);
  const [swapTarget, setSwapTarget] = useState<{pupil:string;jobId:string}|null>(null);
  const [newPupil, setNewPupil] = useState("");
  const [logMode, setLogMode] = useState<"date"|"pupil">("date");

  const overdue = isOverdue(rotaDay, rota);
  const counts = useMemo(() => getCounts(history, jobs, pupils), [history, jobs, pupils]);

  // ── Persist ────────────────────────────────────────────────────────────────
  useEffect(() => { lsSet(LS.absent, absent); }, [absent]);
  useEffect(() => { lsSet(LS.pupils, pupils); }, [pupils]);

  // ── Helpers ────────────────────────────────────────────────────────────────
  function showFlash(msg: string, type="info") { setFlash({msg,type}); setTimeout(()=>setFlash(null),3000); }
  function toggleFS() { if(!document.fullscreenElement) mainRef.current?.requestFullscreen?.(); else document.exitFullscreen?.(); }

  // ── Assign ─────────────────────────────────────────────────────────────────
  function assignJobs() {
    const present = pupils.filter(p=>!absent.includes(p));
    const c = getCounts(history, jobs, present);
    const ld = getLastDone(history, jobs, present);
    const totals: Record<string,number> = {}; present.forEach(p=>totals[p]=0);
    history.forEach(({pupil})=>{ if(totals[pupil]!==undefined) totals[pupil]++; });
    const assignment: Record<string,string[]> = {}; const assigned = new Set<string>();
    jobs.forEach(job => {
      const locks = (job.locks||[]).filter(p=>present.includes(p)&&!assigned.has(p));
      assignment[job.id]=[...locks]; locks.forEach(p=>assigned.add(p));
    });
    jobs.forEach(job => {
      const needed = job.slots - assignment[job.id].length; if(needed<=0)return;
      const eligible = present.filter(p=>!assigned.has(p));
      const sorted = [...eligible].sort((a,b)=>{
        const d=c[a][job.id]-c[b][job.id]; if(d!==0)return d;
        const lr=ld[a][job.id]-ld[b][job.id]; if(lr!==0)return lr;
        const td=totals[a]-totals[b]; if(td!==0)return td;
        return Math.random()-0.5;
      });
      const picks = sorted.slice(0,needed);
      assignment[job.id]=[...assignment[job.id],...picks]; picks.forEach(p=>assigned.add(p));
    });
    const newRota: Rota = {date:todayStr(),assignment,confirmed:false};
    setRota(newRota); lsSet(LS.rota,newRota);
    setAnimKey(k=>k+1); setView("week");
  }

  function confirmRota() {
    if(!rota)return;
    const entries: HistoryEntry[] = [];
    jobs.forEach(job=>(rota.assignment[job.id]||[]).forEach(pupil=>entries.push({pupil,job:job.id,date:rota.date})));
    const newH=[...history,...entries]; setHistory(newH); lsSet(LS.history,newH);
    const confirmed={...rota,confirmed:true}; setRota(confirmed); lsSet(LS.rota,confirmed);
    confetti({ particleCount:140, spread:80, origin:{y:0.5}, colors:["#f5c842","#16a34a","#0284c7","#9333ea","#ea580c"] });
    showFlash("Rota confirmed and saved! 🎉","success");
  }
  function discardRota() { setRota(null); lsSet(LS.rota,null); showFlash("Rota discarded."); }

  // ── Drag & Drop ────────────────────────────────────────────────────────────
  function onDragStart(pupil: string, fromJob: string) { setDragging({pupil,fromJob}); }
  function onDragOver(e: React.DragEvent, jobId: string) { e.preventDefault(); setDragOver(jobId); }
  function onDrop(e: React.DragEvent, toJob: string) {
    e.preventDefault();
    if(!dragging||!rota||rota.confirmed)return;
    const {pupil,fromJob}=dragging;
    if(fromJob===toJob){setDragging(null);setDragOver(null);return;}
    const a={...rota.assignment};
    a[fromJob]=(a[fromJob]||[]).filter(p=>p!==pupil);
    a[toJob]=[...(a[toJob]||[]),pupil];
    const updated={...rota,assignment:a}; setRota(updated); lsSet(LS.rota,updated);
    setDragging(null); setDragOver(null);
  }

  // ── Click-to-swap ──────────────────────────────────────────────────────────
  function swapPupil(oldPupil: string, fromJob: string, newPupil: string) {
    if(!rota||rota.confirmed)return;
    const a={...rota.assignment};
    a[fromJob]=(a[fromJob]||[]).map(p=>p===oldPupil?newPupil:p);
    const updated={...rota,assignment:a}; setRota(updated); lsSet(LS.rota,updated);
    setSwapTarget(null);
  }

  // ── Pupils ─────────────────────────────────────────────────────────────────
  function addPupil() {
    const n=newPupil.trim(); if(!n||pupils.includes(n))return;
    const u=[...pupils,n]; setPupils(u); setNewPupil("");
  }
  function removePupil(p: string) { setPupils(pupils.filter(x=>x!==p)); }

  // ── Reset ──────────────────────────────────────────────────────────────────
  function doReset(type: "seed"|"blank") {
    if(type==="seed"){setHistory(SEED_HISTORY);lsSet(LS.history,SEED_HISTORY);}
    else{setHistory([]);lsSet(LS.history,[]);}
    setRota(null); lsSet(LS.rota,null);
    setConfirmReset(null); showFlash(type==="seed"?"Reset to original data.":"Full reset complete.");
  }

  // ── Print ──────────────────────────────────────────────────────────────────
  function handlePrint() {
    if(!rota)return;
    const weekLabel=getWeekLabel();
    const PRINT_PAL: Record<string,{card:string;pill:string;border:string;accent:string}> = {
      yellow:{ card:"#fef9c3", pill:"#fde68a", border:"#facc15", accent:"#854d0e" },
      green: { card:"#dcfce7", pill:"#bbf7d0", border:"#4ade80", accent:"#14532d" },
      red:   { card:"#fee2e2", pill:"#fecaca", border:"#f87171", accent:"#7f1d1d" },
      blue:  { card:"#dbeafe", pill:"#bfdbfe", border:"#60a5fa", accent:"#1e3a5f" },
      purple:{ card:"#f3e8ff", pill:"#e9d5ff", border:"#c084fc", accent:"#4a044e" },
      orange:{ card:"#ffedd5", pill:"#fed7aa", border:"#fb923c", accent:"#7c2d12" },
      teal:  { card:"#ccfbf1", pill:"#99f6e4", border:"#2dd4bf", accent:"#134e4a" },
      lime:  { card:"#ecfccb", pill:"#d9f99d", border:"#a3e635", accent:"#365314" },
      pink:  { card:"#fce7f3", pill:"#fbcfe8", border:"#f472b6", accent:"#831843" },
      slate: { card:"#e2e8f0", pill:"#cbd5e1", border:"#94a3b8", accent:"#0f172a" },
    };
    const absentHtml=absent.length?`<p style="color:#dc2626;font-size:14px;margin:6px 0 0"><b>Absent:</b> ${absent.join(", ")}</p>`:"";
    const cards=jobs.map(job=>{
      const p2=PRINT_PAL[job.color]||PRINT_PAL.blue;
      const ps=(rota.assignment[job.id]||[]);
      const pills=ps.map(p=>`<span style="display:inline-block;padding:10px 28px;background:${p2.pill};color:#111827;border:2px solid ${p2.border};border-radius:40px;font-size:22px;font-weight:900;margin:5px;letter-spacing:0.01em;">${p}</span>`).join("");
      const empty=ps.length===0?`<span style="color:#64748b;font-size:15px;font-style:italic;">No one assigned</span>`:"";
      return `<div style="background:${p2.card};border:3px solid ${p2.border};border-radius:20px;padding:22px 24px;break-inside:avoid;">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;padding-bottom:12px;border-bottom:2px solid ${p2.border};">
          <span style="font-size:36px;background:#fff;padding:10px 14px;border-radius:14px;line-height:1;box-shadow:0 2px 8px rgba(0,0,0,0.1);">${job.icon}</span>
          <div>
            <div style="font-size:20px;font-weight:900;color:${p2.accent};letter-spacing:-0.01em;">${job.label}</div>
            <div style="font-size:12px;font-weight:700;color:${p2.accent};opacity:0.65;margin-top:2px;">${job.slots} ${job.slots===1?"person needed":"people needed"}</div>
          </div>
        </div>
        <div>${pills||empty}</div>
      </div>`;
    }).join("");
    const assigned=new Set(Object.values(rota.assignment).flat());
    const free=pupils.filter(p=>!assigned.has(p)&&!absent.includes(p));
    const freeHtml=free.length?`<div style="margin-top:22px;padding:16px 20px;background:#f8fafc;border:2px solid #e2e8f0;border-radius:14px;"><b style="font-size:13px;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;">Free this week:</b><span style="font-size:15px;color:#475569;margin-left:10px;">${free.join(", ")}</span></div>`:"";
    const html=`<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${classYear} Class Jobs – ${weekLabel}</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:"Segoe UI",system-ui,sans-serif;background:#fff;padding:36px;}
.header{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:28px;padding-bottom:20px;border-bottom:4px solid #1c1917;}
.school{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#78716c;margin-bottom:5px;}
.title{font-size:38px;font-weight:900;color:#1c1917;letter-spacing:-0.02em;line-height:1;}
.week{font-size:15px;color:#78716c;font-weight:600;margin-top:6px;}
.right{text-align:right;font-size:13px;color:#a8a29e;}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:18px;}
.footer{margin-top:24px;text-align:center;font-size:11px;color:#a8a29e;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;border-top:1px solid #e7e5e4;padding-top:16px;}
@media print{body{padding:20px;}@page{margin:1.5cm;}}</style>
</head><body>
<div class="header">
  <div>
    <div class="school">🎓 ${schoolName}</div>
    <div class="title">${classYear} Class Jobs</div>
    <div class="week">📅 ${weekLabel}</div>
    ${absentHtml}
  </div>
  <div class="right">Printed: ${new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"})}</div>
</div>
<div class="grid">${cards}</div>
${freeHtml}
<div class="footer">${schoolName} · ${classYear} · ${new Date().getFullYear()} · Generated by ${classYear} Teaching Hub</div>
<script>window.onload=function(){window.print();}<\/script>
</body></html>`;
    const win=window.open("","_blank"); if(win){win.document.write(html);win.document.close();}
  }

  // ── Log helpers ────────────────────────────────────────────────────────────
  const histByDate = useMemo(() => {
    const m: Record<string,HistoryEntry[]> = {};
    [...history].reverse().forEach(e=>{if(!m[e.date])m[e.date]=[];m[e.date].push(e);});
    return m;
  }, [history]);
  const histByPupil = useMemo(() => {
    const m: Record<string,HistoryEntry[]> = {};
    pupils.forEach(p=>{m[p]=[];});
    [...history].reverse().forEach(e=>{if(m[e.pupil])m[e.pupil].push(e);});
    return m;
  }, [history, pupils]);

  // ── Unassigned (for click-to-swap dropdown) ────────────────────────────────
  const unassigned = useMemo(() => {
    if(!rota) return [];
    const assigned = new Set(Object.values(rota.assignment).flat());
    return pupils.filter(p=>!absent.includes(p)&&!assigned.has(p));
  }, [rota, pupils, absent]);

  const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50" data-testid="class-jobs-loading">
        <div className="text-slate-400 text-lg font-medium">Loading class data…</div>
      </div>
    );
  }

  return (
    <div ref={mainRef} className="fixed inset-0 flex flex-col overflow-hidden bg-slate-50" data-testid="class-jobs-page">

      {/* ── Header ── */}
      <header className="shrink-0 flex items-center gap-3 px-5 py-3 shadow-lg relative" style={{background:"linear-gradient(135deg,#0d1b2a 0%,#1a3660 100%)"}}>
        <button data-testid="button-back-hub" onClick={()=>setLocation("/")}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition">
          <ChevronLeft className="w-4 h-4"/>Hub
        </button>
        <div className="flex items-center gap-2">
          <span className="text-2xl">📋</span>
          <h1 className="font-display text-xl text-white">{classYear} Class Jobs</h1>
          <span className="text-white/40 mx-1">·</span>
          <span className="text-sm text-white/70 font-semibold">{getWeekLabel()}</span>
          {overdue && (
            <motion.span animate={{opacity:[1,0.4,1]}} transition={{repeat:Infinity,duration:1.2}}
              className="ml-2 text-xs font-black px-3 py-1 rounded-full bg-red-500 text-white">
              ⚠ Rota overdue
            </motion.span>
          )}
        </div>

        {/* View tabs */}
        <div className="flex gap-1 ml-auto">
          {([["week","📋","Week"],["stats","📊","Stats"],["log","🕐","Log"],["pupils","👤","Pupils"]] as const).map(([id,icon,label])=>(
            <button key={id} data-testid={`tab-${id}`} onClick={()=>setView(id as View)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-display text-sm transition ${view===id?"bg-white text-slate-800 shadow":"bg-white/15 text-white hover:bg-white/25"}`}>
              {icon} {label}
            </button>
          ))}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 ml-3">
          {rota?.confirmed && (
            <button onClick={handlePrint} data-testid="button-print" className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition">
              <Printer className="w-4 h-4"/>Print
            </button>
          )}
          <button onClick={()=>setShowAttendance(true)} data-testid="button-attendance" className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition">
            <Users className="w-4 h-4"/>
            {absent.length>0&&<span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-black">{absent.length}</span>}
            Attendance
          </button>
          <button onClick={()=>setShowManageJobs(true)} data-testid="button-manage-jobs" className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition">
            <Settings className="w-4 h-4"/>Jobs
          </button>
          <button onClick={toggleFS} className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition"><Maximize2 className="w-4 h-4"/></button>
        </div>
      </header>

      {/* ── Flash toast ── */}
      <AnimatePresence>
        {flash && (
          <motion.div initial={{opacity:0,y:-20}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-20}}
            className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-2xl shadow-xl font-bold text-sm ${flash.type==="success"?"bg-emerald-500 text-white":"bg-slate-800 text-white"}`}>
            {flash.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modals ── */}
      <AnimatePresence>
        {showAttendance && <AttendanceModal pupils={pupils} absent={absent} setAbsent={setAbsent} onClose={()=>setShowAttendance(false)}/>}
        {showManageJobs && <ManageJobsModal jobs={jobs} setJobs={j=>{setJobs(j);lsSet(LS.jobs,j);}} pupils={pupils} onClose={()=>setShowManageJobs(false)}/>}
        {statsPupil && <PupilStatsModal pupil={statsPupil} history={history} jobs={jobs} onClose={()=>setStatsPupil(null)}/>}
        {confirmReset && (
          <Modal onClose={()=>setConfirmReset(null)}>
            <h2 className="font-display text-2xl text-slate-800 mb-3">{confirmReset==="blank"?"⚠️ Full reset":"Reset to seed data"}</h2>
            <p className="text-slate-500 mb-5">{confirmReset==="blank"?"This will wipe ALL history permanently.":`Reset history to the original ${classYear} seed data.`}</p>
            <div className="flex gap-3">
              <button onClick={()=>setConfirmReset(null)} className="flex-1 py-3 rounded-xl bg-slate-100 text-slate-600 font-bold">Cancel</button>
              <button onClick={()=>doReset(confirmReset)} className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold">Confirm</button>
            </div>
          </Modal>
        )}
        {swapTarget && (
          <Modal onClose={()=>setSwapTarget(null)}>
            <h2 className="font-display text-xl text-slate-800 mb-1">Swap <span className="text-amber-600">{swapTarget.pupil}</span></h2>
            <p className="text-sm text-slate-500 mb-4">Choose who to swap them with (from unassigned pupils):</p>
            {unassigned.length===0 ? <p className="text-slate-400 italic text-sm">No unassigned pupils available.</p> : (
              <div className="flex flex-wrap gap-2">
                {unassigned.map(p=>(
                  <button key={p} onClick={()=>swapPupil(swapTarget.pupil,swapTarget.jobId,p)}
                    className="px-4 py-2 rounded-full bg-amber-100 text-amber-800 border-2 border-amber-300 font-bold text-sm hover:bg-amber-200 transition">
                    {p}
                  </button>
                ))}
              </div>
            )}
          </Modal>
        )}
      </AnimatePresence>

      {/* ── Main content ── */}
      <main className="flex-1 min-h-0 overflow-y-auto p-5">

        {/* ══ WEEK VIEW ══ */}
        {view==="week" && (
          <div className="h-full flex flex-col gap-4">

            {/* No rota */}
            {!rota && (
              <motion.div initial={{opacity:0,scale:0.95}} animate={{opacity:1,scale:1}}
                className="flex-1 flex flex-col items-center justify-center gap-5 text-center">
                <span className="text-8xl">📋</span>
                <h2 className="font-display text-3xl text-slate-600">No jobs assigned yet</h2>
                <p className="text-slate-400 font-body text-lg max-w-sm">
                  {absent.length>0?`${absent.length} pupil${absent.length>1?"s":""} marked absent. `:""}
                  Ready to assign {pupils.length-absent.length} pupils across {jobs.length} jobs.
                </p>
                <button data-testid="button-generate" onClick={assignJobs}
                  className="flex items-center gap-3 px-10 py-5 rounded-3xl bg-gradient-to-r from-amber-500 to-amber-600 text-white font-display text-2xl shadow-xl hover:opacity-90 transition animate-pulse">
                  ✨ Generate This Week's Jobs
                </button>
              </motion.div>
            )}

            {/* Rota exists */}
            {rota && (
              <>
                {/* Draft/confirmed banner */}
                <div className={`shrink-0 flex items-center gap-4 px-5 py-3 rounded-2xl ${rota.confirmed?"bg-emerald-50 border-2 border-emerald-300":"bg-amber-50 border-2 border-amber-300"}`}>
                  {rota.confirmed ? (
                    <>
                      <span className="flex items-center gap-2 font-display text-lg text-emerald-700"><Check className="w-5 h-5"/>Rota confirmed for {rota.date}</span>
                      <span className="text-emerald-500 font-body text-sm">Saved to history ✓</span>
                      <button onClick={assignJobs} data-testid="button-generate"
                        className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-emerald-300 text-emerald-700 font-bold text-sm hover:bg-emerald-50 transition">
                        <RefreshCw className="w-4 h-4"/>New rota
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="font-display text-lg text-amber-700">📝 Draft rota — {rota.date}</span>
                      <span className="text-amber-500 font-body text-sm">Drag pills to swap · tap pill to swap with unassigned</span>
                      <div className="ml-auto flex gap-2">
                        <button onClick={discardRota} data-testid="button-discard"
                          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-red-200 text-red-500 font-bold text-sm hover:bg-red-50 transition">
                          <X className="w-4 h-4"/>Discard
                        </button>
                        <button onClick={confirmRota} data-testid="button-confirm"
                          className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-500 text-white font-display text-base shadow hover:bg-emerald-600 transition">
                          <Check className="w-4 h-4"/>Confirm ✓
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Job cards grid */}
                <motion.div
                  key={animKey}
                  className="grid gap-4"
                  style={{gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))"}}
                >
                  {jobs.map((job,idx) => {
                    const c = JOB_PALETTE[job.color]||JOB_PALETTE.blue;
                    const assigned = rota.assignment[job.id]||[];
                    const fairness = getFairnessLevel(job, counts, pupils);
                    const fairColor = fairness==="green"?"#16a34a":fairness==="amber"?"#d97706":"#dc2626";
                    const isDragTarget = dragOver===job.id;
                    return (
                      <motion.div
                        key={job.id}
                        initial={{opacity:0,scale:0.88,y:20}}
                        animate={{opacity:1,scale:1,y:0}}
                        transition={{delay:idx*0.07,type:"spring",stiffness:280,damping:24}}
                        onDragOver={e=>onDragOver(e,job.id)}
                        onDrop={e=>onDrop(e,job.id)}
                        onDragLeave={()=>setDragOver(null)}
                        style={{
                          background: c.bg,
                          border: `3px solid ${isDragTarget?"#f59e0b":c.border}`,
                          boxShadow: isDragTarget?"0 0 0 4px #fde68a":"0 2px 12px rgba(0,0,0,0.06)",
                          borderRadius:"20px", padding:"18px", transition:"border 0.15s,box-shadow 0.15s"
                        }}
                      >
                        <div className="flex items-center gap-3 mb-3 pb-3" style={{borderBottom:`1.5px solid ${c.border}`}}>
                          <span className="text-3xl bg-white rounded-xl p-2 shadow-sm leading-none">{job.icon}</span>
                          <div className="flex-1 min-w-0">
                            <p className="font-display text-base leading-tight" style={{color:c.text}}>{job.label}</p>
                            <p className="text-xs font-bold opacity-55 mt-0.5" style={{color:c.text}}>{job.slots} {job.slots===1?"person":"people"}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-3 h-3 rounded-full shadow-sm" style={{background:fairColor}} title={`Fairness: ${fairness}`}/>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {assigned.length===0 && (
                            <span className="text-sm italic font-semibold" style={{color:c.text,opacity:0.4}}>Unassigned</span>
                          )}
                          {assigned.map(pupil => (
                            <motion.button
                              key={pupil}
                              draggable={!rota.confirmed}
                              onDragStart={()=>onDragStart(pupil,job.id)}
                              onClick={()=>!rota.confirmed&&setSwapTarget({pupil,jobId:job.id})}
                              whileHover={!rota.confirmed?{scale:1.06}:{}}
                              whileTap={!rota.confirmed?{scale:0.96}:{}}
                              className="px-3 py-1.5 rounded-full font-bold text-sm text-white shadow-sm leading-none cursor-grab active:cursor-grabbing"
                              style={{background:c.pill}}
                            >
                              {pupil}
                            </motion.button>
                          ))}
                        </div>

                        {!rota.confirmed && assigned.length < job.slots && (
                          <p className="mt-2 text-xs font-bold" style={{color:c.text,opacity:0.5}}>
                            {job.slots-assigned.length} more needed
                          </p>
                        )}
                      </motion.div>
                    );
                  })}
                </motion.div>

                {/* Free this week */}
                {(() => {
                  const assignedSet = new Set(Object.values(rota.assignment).flat());
                  const free = pupils.filter(p=>!assignedSet.has(p)&&!absent.includes(p));
                  if(free.length===0) return null;
                  return (
                    <div className="shrink-0 flex flex-wrap items-center gap-2 px-4 py-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-xs font-black uppercase tracking-widest text-slate-400 mr-1">Free this week:</span>
                      {free.map(p=><span key={p} className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 font-bold text-sm">{p}</span>)}
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}

        {/* ══ STATS VIEW ══ */}
        {view==="stats" && (
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-slate-100">
                  <th className="px-5 py-4 text-left text-xs font-black uppercase tracking-widest text-slate-400">Pupil</th>
                  {jobs.map(j=>(
                    <th key={j.id} className="px-3 py-3 text-center min-w-[70px]">
                      <div className="text-xl mb-1">{j.icon}</div>
                      <div className="text-[10px] font-bold text-slate-400 leading-tight">{j.label}</div>
                    </th>
                  ))}
                  <th className="px-4 py-4 text-center text-xs font-black uppercase tracking-widest text-slate-400">Total</th>
                </tr>
              </thead>
              <tbody>
                {pupils.map((p,i) => {
                  const total = jobs.reduce((s,j)=>s+(counts[p]?.[j.id]||0),0);
                  const zeroAll = total===0;
                  return (
                    <tr key={p} className="border-b border-slate-50 hover:bg-slate-50 transition" style={{background:zeroAll?"#fef9c3":i%2===0?"#fff":"#fafafa"}}>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <button onClick={()=>setStatsPupil(p)} className="font-bold text-slate-800 hover:text-amber-600 transition underline underline-offset-2 decoration-dotted">{p}</button>
                        {zeroAll&&<span className="ml-2 text-xs text-amber-700 font-bold">⚠ no jobs</span>}
                      </td>
                      {jobs.map(j=>{
                        const n=counts[p]?.[j.id]||0; const c=JOB_PALETTE[j.color]||JOB_PALETTE.blue;
                        return (
                          <td key={j.id} className="px-3 py-3 text-center">
                            {n===0
                              ?<span className="inline-block px-2 py-0.5 bg-yellow-100 border border-yellow-300 rounded-lg text-amber-700 text-xs font-bold">—</span>
                              :<span className="inline-block px-2 py-0.5 rounded-lg text-xs font-bold" style={{background:c.bg,border:`1px solid ${c.border}`,color:c.text}}>{n}</span>
                            }
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-center font-black text-base" style={{color:total===0?"#dc2626":total<3?"#d97706":"#16a34a"}}>{total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ══ LOG VIEW ══ */}
        {view==="log" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex gap-1 bg-white border border-slate-200 rounded-xl p-1">
                <button onClick={()=>setLogMode("date")} className={`px-4 py-2 rounded-lg font-bold text-sm transition ${logMode==="date"?"bg-slate-800 text-white":"text-slate-500 hover:bg-slate-50"}`}>By Date</button>
                <button onClick={()=>setLogMode("pupil")} className={`px-4 py-2 rounded-lg font-bold text-sm transition ${logMode==="pupil"?"bg-slate-800 text-white":"text-slate-500 hover:bg-slate-50"}`}>By Pupil</button>
              </div>
              <div className="ml-auto flex gap-2">
                <button onClick={()=>setConfirmReset("seed")} className="px-4 py-2 rounded-xl border border-red-200 text-red-500 font-bold text-sm hover:bg-red-50 transition">Reset to original</button>
                <button onClick={()=>setConfirmReset("blank")} className="px-4 py-2 rounded-xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 transition"><Trash2 className="w-4 h-4 inline mr-1"/>Full reset</button>
              </div>
            </div>

            {logMode==="date" && (
              Object.keys(histByDate).length===0
                ? <div className="text-center py-16 text-slate-400 font-body text-lg">No history yet.</div>
                : Object.keys(histByDate).map(date=>(
                  <div key={date}>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-xs font-black uppercase tracking-widest text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg whitespace-nowrap">{date}</span>
                      <div className="flex-1 h-px bg-slate-200"/>
                    </div>
                    <div className="grid gap-2" style={{gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))"}}>
                      {histByDate[date].map((e,i)=>{
                        const job=jobs.find(j=>j.id===e.job); const c=JOB_PALETTE[job?.color||"blue"]||JOB_PALETTE.blue;
                        return (
                          <div key={i} className="flex items-center gap-3 p-3 rounded-xl" style={{background:c.bg,border:`1.5px solid ${c.border}`}}>
                            <span className="text-2xl bg-white rounded-xl p-1.5 shadow-sm">{job?.icon||"?"}</span>
                            <div>
                              <button onClick={()=>setStatsPupil(e.pupil)} className="font-bold text-base hover:underline" style={{color:c.text}}>{e.pupil}</button>
                              <p className="text-xs font-semibold opacity-60" style={{color:c.text}}>{job?.label||e.job}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
            )}

            {logMode==="pupil" && (
              <div className="grid gap-3" style={{gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))"}}>
                {pupils.map(p=>{
                  const entries=histByPupil[p]||[];
                  return (
                    <div key={p} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                        <button onClick={()=>setStatsPupil(p)} className="font-display text-lg text-slate-800 hover:text-amber-600 transition">{p}</button>
                        <span className="text-xs font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{entries.length} jobs</span>
                      </div>
                      {entries.length===0
                        ?<p className="px-4 py-3 text-sm text-slate-400 italic">No assignments yet</p>
                        :<div className="p-3 flex flex-col gap-1.5">
                          {entries.slice(0,4).map((e,i)=>{
                            const job=jobs.find(j=>j.id===e.job); const c=JOB_PALETTE[job?.color||"blue"]||JOB_PALETTE.blue;
                            return <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm" style={{background:c.bg,border:`1px solid ${c.border}`}}>
                              <span>{job?.icon||"?"}</span>
                              <span className="flex-1 font-semibold" style={{color:c.text}}>{job?.label||e.job}</span>
                              <span className="text-xs text-slate-400">{e.date}</span>
                            </div>;
                          })}
                          {entries.length>4&&<p className="text-xs text-slate-400 text-right font-semibold">+{entries.length-4} more</p>}
                        </div>
                      }
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══ PUPILS VIEW ══ */}
        {view==="pupils" && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h2 className="font-display text-xl text-slate-800 mb-4">➕ Add a pupil</h2>
              <div className="flex gap-3">
                <input
                  value={newPupil} onChange={e=>setNewPupil(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&addPupil()}
                  placeholder="Pupil name…"
                  className="flex-1 px-4 py-3 rounded-xl border-2 border-slate-200 font-bold text-slate-700 focus:outline-none focus:border-amber-400"
                />
                <button onClick={addPupil} className="px-5 py-3 rounded-xl bg-slate-800 text-white font-display text-base hover:bg-slate-700 transition flex items-center gap-2">
                  <Plus className="w-5 h-5"/>Add
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-xl text-slate-800">Class list <span className="text-slate-400 font-body text-base">({pupils.length} pupils)</span></h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {pupils.map(p=>(
                  <div key={p} className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="font-bold text-slate-700 text-sm">{p}</span>
                    <button onClick={()=>removePupil(p)} className="text-slate-300 hover:text-red-400 transition leading-none"><X className="w-3.5 h-3.5"/></button>
                  </div>
                ))}
              </div>
              {pupils.length<10&&<p className="mt-4 text-sm text-amber-600 font-bold">⚠ Fewer than 10 pupils — some jobs may not have enough pupils.</p>}
            </div>
          </div>
        )}

      </main>

      <footer className="shrink-0 text-center py-2 text-xs text-slate-400 font-semibold tracking-widest uppercase">
        {schoolName} · {classYear} · {new Date().getFullYear()}
      </footer>
    </div>
  );
}
