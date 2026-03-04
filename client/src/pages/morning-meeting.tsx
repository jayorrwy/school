import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";

// ─── TYPES ───────────────────────────────────────────────────────
interface GCCEvent { sessionYear: string; dateStart: string; dateEnd: string; label: string; type: "holiday"|"inservice"|"termstart"|"termend"; badge: string; notes: string; }
interface Riddle { id: string; difficulty: "Easy"|"Medium"|"Hard"; riddle: string; hint: string; answer: string; }
interface DiscussionPrompt { difficulty: string; prompt: string; followUp: string; stems: string[]; }
interface WeatherData { temp: number; code: number; ts: number; }
interface DoNowItem { text: string; checked: boolean; }
interface PlanData { now: string; next: string; later: string; }
interface Settings {
  greeting: string; autoSwitch: boolean; switchTime: string; useGccHolidays: boolean;
  animMode: "off"|"calm"|"full"; riddleDifficulty: "Easy"|"Medium"|"Hard"|"Any";
  wordOrNumber: "word"|"number"; projectorMode: boolean;
}

type ScreenMode = "walkin"|"meeting";
type Season = "spring"|"summer"|"autumn"|"winter";

const DEFAULT_SETTINGS: Settings = {
  greeting: "Good morning, P4a! ✨", autoSwitch: true, switchTime: "09:15",
  useGccHolidays: true, animMode: "full", riddleDifficulty: "Any",
  wordOrNumber: "word", projectorMode: false,
};

const CATEGORIES = ["community","hwb","literacy","numeracy","seasonal","classroom"];
const CAT_LABELS: Record<string,string> = { community:"🏫 Community", hwb:"💛 HWB", literacy:"📖 Literacy", numeracy:"🔢 Numeracy", seasonal:"🍂 Seasonal", classroom:"🎒 Classroom" };
const DIFFICULTIES = ["Support","Core","Extension"];

const WEATHER_ICONS: Record<number,string> = { 0:"☀️", 1:"🌤", 2:"🌤", 3:"☁️", 45:"🌫", 48:"🌫", 51:"🌦", 53:"🌦", 55:"🌧", 61:"🌧", 63:"🌧", 65:"🌧", 71:"❄️", 73:"❄️", 75:"❄️", 80:"🌦", 81:"🌦", 82:"🌦", 95:"⛈" };

const WORD_OF_DAY = ["patient","station","fraction","adventure","manufacture","retrieve","achieve","believe","relieve","neighbour","creature","mixture","temperature","literature","position","expansion","dimension","tension","mission","vision","national","fraction","action","section","mention"];

// ─── HELPERS ─────────────────────────────────────────────────────
function getSeason(month: number): Season {
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

const SEASON_THEMES: Record<Season, { bg: string; accent: string; card: string; glow: string }> = {
  spring:  { bg:"linear-gradient(135deg,#0d1b0f 0%,#1a3320 40%,#0f2318 100%)", accent:"#86efac", card:"rgba(134,239,172,0.12)", glow:"rgba(134,239,172,0.25)" },
  summer:  { bg:"linear-gradient(135deg,#1a1200 0%,#2d1f00 40%,#1a1500 100%)", accent:"#fcd34d", card:"rgba(252,211,77,0.12)",  glow:"rgba(252,211,77,0.25)"  },
  autumn:  { bg:"linear-gradient(135deg,#1a0a00 0%,#2d1500 40%,#1a0d00 100%)", accent:"#fb923c", card:"rgba(251,146,60,0.12)",  glow:"rgba(251,146,60,0.25)"  },
  winter:  { bg:"linear-gradient(135deg,#060d1f 0%,#0d1930 40%,#060e20 100%)", accent:"#93c5fd", card:"rgba(147,197,253,0.12)", glow:"rgba(147,197,253,0.25)" },
};

function getUKParts(d: Date) {
  const fmt = (unit: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone:"Europe/London", ...unit }).format(d);
  return {
    hours:   parseInt(fmt({ hour:"2-digit", hour12:false })),
    minutes: parseInt(fmt({ minute:"2-digit" })),
    seconds: parseInt(fmt({ second:"2-digit" })),
    dateStr: new Intl.DateTimeFormat("en-GB", { timeZone:"Europe/London", weekday:"long", day:"numeric", month:"long", year:"numeric" }).format(d),
    isoDate: new Intl.DateTimeFormat("en-CA", { timeZone:"Europe/London" }).format(d),
    month:   parseInt(fmt({ month:"numeric" })),
  };
}

function pad2(n: number) { return String(n).padStart(2,"0"); }

function loadSettings(): Settings {
  try { const s = localStorage.getItem("mm_settings"); return s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : DEFAULT_SETTINGS; }
  catch { return DEFAULT_SETTINGS; }
}

function saveSettings(s: Settings) {
  try { localStorage.setItem("mm_settings", JSON.stringify(s)); } catch {}
}

function todayKey() { return getUKParts(new Date()).isoDate; }

function isDateInRange(isoDate: string, start: string, end: string): boolean {
  return isoDate >= start && isoDate <= end;
}

function daysUntil(isoDate: string): number {
  const today = getUKParts(new Date()).isoDate;
  const d1 = new Date(today), d2 = new Date(isoDate);
  return Math.round((d2.getTime() - d1.getTime()) / 86400000);
}

function weatherIcon(code: number): string {
  const keys = Object.keys(WEATHER_ICONS).map(Number).sort((a,b)=>b-a);
  for (const k of keys) if (code >= k) return WEATHER_ICONS[k];
  return "🌤";
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────
export default function MorningMeeting() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [now, setNow] = useState(new Date());
  const [minuteKey, setMinuteKey] = useState(0);
  const [screenMode, setScreenMode] = useState<ScreenMode>(() => {
    const override = localStorage.getItem(`mm_mode_${todayKey()}`);
    if (override) return override as ScreenMode;
    const { hours, minutes } = getUKParts(new Date());
    const [sh, sm] = (loadSettings().switchTime || "09:15").split(":").map(Number);
    return (hours > sh || (hours === sh && minutes >= sm)) ? "meeting" : "walkin";
  });

  // ── Data
  const [holidays, setHolidays]   = useState<GCCEvent[]>([]);
  const [riddles, setRiddles]     = useState<Riddle[]>([]);
  const [prompts, setPrompts]     = useState<Record<string, DiscussionPrompt[]>>({});
  const [weather, setWeather]     = useState<WeatherData|null>(() => {
    try { const c = localStorage.getItem("mm_weather_cache"); return c ? JSON.parse(c) : null; } catch { return null; }
  });

  // ── Riddle state
  const [todayRiddle, setTodayRiddle]     = useState<Riddle|null>(null);
  const [hintShown, setHintShown]         = useState(false);
  const [answerShown, setAnswerShown]     = useState(false);
  const [confetti, setConfetti]           = useState(false);

  // ── Discussion state
  const [selCategory, setSelCategory]     = useState("community");
  const [selDifficulty, setSelDifficulty] = useState("Core");
  const [currentPrompt, setCurrentPrompt] = useState<DiscussionPrompt|null>(null);
  const [promptLocked, setPromptLocked]   = useState(false);
  const [discussTimer, setDiscussTimer]   = useState(0);
  const [timerRunning, setTimerRunning]   = useState(false);

  // ── Plan state
  const [plan, setPlan]         = useState<PlanData>(() => {
    try { const p = localStorage.getItem(`mm_plan_${todayKey()}`); return p ? JSON.parse(p) : {now:"",next:"",later:""}; } catch { return {now:"",next:"",later:""}; }
  });
  const [editPlan, setEditPlan] = useState(false);

  // ── Do Now state
  const [doNowItems, setDoNowItems] = useState<DoNowItem[]>(() => {
    try { const d = localStorage.getItem(`mm_donow_${todayKey()}`); return d ? JSON.parse(d) : [{text:"Get your jotter and pencil",checked:false},{text:"Read your independent reading book",checked:false},{text:"Record the date on a fresh page",checked:false}]; } catch { return [{text:"Get your jotter and pencil",checked:false},{text:"Read your independent reading book",checked:false},{text:"Record the date on a fresh page",checked:false}]; }
  });
  const [doNowTitle, setDoNowTitle] = useState(() => { try { return localStorage.getItem("mm_donow_title") || "📋 DO NOW"; } catch { return "📋 DO NOW"; } });
  const [doNowType, setDoNowType] = useState<"routine"|"important"|"reminder"|"celebration">("routine");

  // ── Kindness
  const [kindness, setKindness] = useState(() => { try { return localStorage.getItem(`mm_kindness_${todayKey()}`) || ""; } catch { return ""; } });

  // ── Teacher panel
  const [showCustomiser, setShowCustomiser] = useState(false);
  const [pinInput, setPinInput]             = useState("");
  const [pinVerified, setPinVerified]       = useState(false);
  const [customiserTab, setCustomiserTab]   = useState("greeting");

  // ── Calendar modal
  const [showCalendar, setShowCalendar]     = useState(false);
  const [calMonth, setCalMonth]             = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });

  const longPressTimer = useRef<ReturnType<typeof setTimeout>|null>(null);

  const { hours, minutes, seconds, dateStr, month } = getUKParts(now);
  const season = getSeason(month);
  const theme  = SEASON_THEMES[season];
  const calm   = settings.animMode === "calm" || settings.animMode === "off";
  const proj   = settings.projectorMode;

  // ── CLOCK ──────────────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => {
      const n = new Date();
      setNow(n);
      const { minutes: nm } = getUKParts(n);
      if (nm !== minutes) setMinuteKey(k => k + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [minutes]);

  // ── AUTO-SWITCH ────────────────────────────────────────────────
  useEffect(() => {
    if (!settings.autoSwitch) return;
    const [sh, sm] = (settings.switchTime || "09:15").split(":").map(Number);
    const shouldBeMeeting = hours > sh || (hours === sh && minutes >= sm);
    const override = localStorage.getItem(`mm_mode_${todayKey()}`);
    if (!override && shouldBeMeeting && screenMode === "walkin") setScreenMode("meeting");
  }, [hours, minutes, settings.autoSwitch, settings.switchTime]);

  const setMode = (m: ScreenMode) => {
    setScreenMode(m);
    try { localStorage.setItem(`mm_mode_${todayKey()}`, m); } catch {}
  };

  // ── LOAD DATA ──────────────────────────────────────────────────
  useEffect(() => {
    fetch("/data/glasgowSchoolHolidays.json").then(r=>r.json()).then(d => setHolidays(d.events || [])).catch(()=>{});
    fetch("/data/riddles.jsonl").then(r=>r.text()).then(t => {
      const parsed: Riddle[] = t.trim().split("\n").map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) as Riddle[];
      setRiddles(parsed);
    }).catch(()=>{});
    fetch("/data/discussionPrompts.json").then(r=>r.json()).then(d => setPrompts(d)).catch(()=>{});
  }, []);

  // ── PICK RIDDLE ────────────────────────────────────────────────
  useEffect(() => {
    if (!riddles.length) return;
    const pinned = localStorage.getItem(`mm_riddle_${todayKey()}`);
    if (pinned) { try { setTodayRiddle(JSON.parse(pinned)); return; } catch {} }
    const filtered = settings.riddleDifficulty === "Any" ? riddles : riddles.filter(r => r.difficulty === settings.riddleDifficulty);
    const used: string[] = (() => { try { return JSON.parse(localStorage.getItem("mm_usedRiddles") || "[]"); } catch { return []; } })();
    const available = filtered.filter(r => !used.includes(r.id));
    const pool = available.length ? available : filtered;
    const today = getUKParts(new Date()).isoDate;
    const seed = today.split("").reduce((a,c) => a + c.charCodeAt(0), 0);
    const riddle = pool[seed % pool.length];
    setTodayRiddle(riddle);
    const newUsed = [...used, riddle.id].slice(-14);
    try { localStorage.setItem("mm_usedRiddles", JSON.stringify(newUsed)); } catch {}
  }, [riddles, settings.riddleDifficulty]);

  // ── PICK PROMPT ────────────────────────────────────────────────
  useEffect(() => {
    if (promptLocked || !Object.keys(prompts).length) return;
    const pinned = localStorage.getItem(`mm_discussion_${todayKey()}`);
    if (pinned) { try { setCurrentPrompt(JSON.parse(pinned)); setPromptLocked(true); return; } catch {} }
    newPrompt();
  }, [prompts, selCategory, selDifficulty]);

  function newPrompt() {
    const pool = (prompts[selCategory] || []).filter(p => p.difficulty === selDifficulty);
    if (!pool.length) { setCurrentPrompt(null); return; }
    const r = pool[Math.floor(Math.random() * pool.length)];
    setCurrentPrompt(r);
  }

  // ── WEATHER ────────────────────────────────────────────────────
  useEffect(() => {
    const cached = weather;
    if (cached && Date.now() - cached.ts < 30 * 60 * 1000) return;
    fetch("https://api.open-meteo.com/v1/forecast?latitude=55.8617&longitude=-4.2583&current_weather=true&timezone=Europe%2FLondon")
      .then(r => r.json())
      .then(d => {
        const w: WeatherData = { temp: Math.round(d.current_weather.temperature), code: d.current_weather.weathercode, ts: Date.now() };
        setWeather(w);
        try { localStorage.setItem("mm_weather_cache", JSON.stringify(w)); } catch {}
      }).catch(() => {});
  }, []);

  // ── TODAY'S GCC EVENT ──────────────────────────────────────────
  const todayISO = getUKParts(new Date()).isoDate;
  const todayEvent = useMemo<GCCEvent|null>(() => {
    if (!settings.useGccHolidays) return null;
    return holidays.find(e => isDateInRange(todayISO, e.dateStart, e.dateEnd)) || null;
  }, [holidays, todayISO, settings.useGccHolidays]);

  const nextEvents = useMemo(() => {
    const future = holidays.filter(e => e.dateStart > todayISO);
    const nextHol = future.find(e => e.type === "holiday");
    const nextIn  = future.find(e => e.type === "inservice");
    const nextEnd = future.find(e => e.type === "termend" || e.type === "termstart");
    return { nextHol, nextIn, nextEnd };
  }, [holidays, todayISO]);

  // ── COUNTDOWN ─────────────────────────────────────────────────
  const [sh, sm] = (settings.switchTime || "09:15").split(":").map(Number);
  const totalSecNow = hours * 3600 + minutes * 60 + seconds;
  const totalSecSwitch = sh * 3600 + sm * 60;
  const secsUntilSwitch = totalSecSwitch - totalSecNow;
  const countdownStr = secsUntilSwitch > 0
    ? `${pad2(Math.floor(secsUntilSwitch / 60))}:${pad2(secsUntilSwitch % 60)}`
    : null;

  // ── DISCUSS TIMER ──────────────────────────────────────────────
  useEffect(() => {
    if (!timerRunning) return;
    if (discussTimer <= 0) { setTimerRunning(false); return; }
    const id = setInterval(() => setDiscussTimer(t => t - 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning, discussTimer]);

  // ── PERSIST ────────────────────────────────────────────────────
  useEffect(() => {
    try { localStorage.setItem(`mm_donow_${todayKey()}`, JSON.stringify(doNowItems)); } catch {}
  }, [doNowItems]);
  useEffect(() => {
    try { localStorage.setItem(`mm_plan_${todayKey()}`, JSON.stringify(plan)); } catch {}
  }, [plan]);
  useEffect(() => {
    try { localStorage.setItem(`mm_kindness_${todayKey()}`, kindness); } catch {}
  }, [kindness]);

  // ── UPDATE SETTINGS ────────────────────────────────────────────
  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings(prev => { const next = { ...prev, ...patch }; saveSettings(next); return next; });
  }, []);

  const toggleProjector = () => updateSettings({ projectorMode: !settings.projectorMode });

  // ── WORD OF DAY ────────────────────────────────────────────────
  const wordOfDay = useMemo(() => {
    const seed = todayISO.split("").reduce((a,c) => a+c.charCodeAt(0),0);
    return WORD_OF_DAY[seed % WORD_OF_DAY.length];
  }, [todayISO]);

  // ── NUMBER OF DAY ──────────────────────────────────────────────
  const numOfDay = useMemo(() => {
    const seed = todayISO.split("").reduce((a,c) => a+c.charCodeAt(0),0);
    return (seed % 98) + 2;
  }, [todayISO]);

  // ── PIN & CUSTOMISER ───────────────────────────────────────────
  const handlePinDigit = (d: string) => {
    const next = (pinInput + d).slice(-4);
    setPinInput(next);
    if (next === "1234") { setPinVerified(true); setPinInput(""); }
  };

  const doNowAccent: Record<string, string> = {
    routine:"rgba(99,102,241,0.35)", important:"rgba(239,68,68,0.35)", reminder:"rgba(245,158,11,0.35)", celebration:"rgba(34,197,94,0.35)"
  };

  // ─────────────────────────────────────────────────────────────
  // ── RENDER ───────────────────────────────────────────────────
  // ─────────────────────────────────────────────────────────────
  return (
    <div style={{ height:"100vh", width:"100vw", overflow:"hidden", display:"flex", flexDirection:"column", background:theme.bg, fontFamily:"system-ui,sans-serif", position:"relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@700;800;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .mm-btn { transition: all 0.15s; cursor: pointer; }
        .mm-btn:hover { transform: scale(1.05); filter: brightness(1.12); }
        .mm-btn:active { transform: scale(0.97); }
        @keyframes colonBreathe { 0%,100%{ opacity:1; } 50%{ opacity:0.3; } }
        @keyframes mmFloat { 0%,100%{ transform:translateY(0); } 50%{ transform:translateY(-8px); } }
        @keyframes mmPulse { 0%,100%{ box-shadow:0 0 0 0 ${theme.glow}; } 50%{ box-shadow:0 0 0 12px transparent; } }
        @keyframes mmReveal { 0%{ opacity:0; transform:scale(0.7) rotate(-5deg); } 70%{ transform:scale(1.08) rotate(1deg); } 100%{ opacity:1; transform:scale(1) rotate(0); } }
        @keyframes confettiBurst { 0%{ opacity:1; transform:translateY(0) scale(1); } 100%{ opacity:0; transform:translateY(-60px) scale(0.5); } }
        .colon-pulse { animation: colonBreathe 2s ease-in-out infinite; }
        .mm-float { animation: ${calm?"none":"mmFloat 6s ease-in-out infinite"}; }
        .reveal-anim { animation: mmReveal 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards; }
        .mm-card { border-radius:20px; border:1px solid rgba(255,255,255,0.08); background:rgba(255,255,255,0.04); backdrop-filter:blur(10px); }
        input,textarea { outline:none; background:transparent; color:white; font-family:'Nunito',sans-serif; font-weight:800; }
        .tab-active { background:rgba(255,255,255,0.15) !important; color:white !important; }
      `}</style>

      {/* ═══ TOP BAR ══════════════════════════════════════════════ */}
      <div style={{ flexShrink:0, display:"flex", alignItems:"center", gap:8, padding: proj ? "4px 10px" : "6px 14px", background:"rgba(0,0,0,0.22)", borderBottom:"1px solid rgba(255,255,255,0.07)", flexWrap:"wrap" }}>
        <Link href="/"><button className="mm-btn" style={{ padding:"4px 12px", borderRadius:20, border:"1.5px solid rgba(255,255,255,0.15)", background:"rgba(255,255,255,0.06)", color:"rgba(255,255,255,0.6)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11 }}>← Hub</button></Link>

        {screenMode === "meeting" && !proj && (
          <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:18, color:"white", letterSpacing:1 }}>
            {pad2(hours)}<span className="colon-pulse">:</span>{pad2(minutes)}
          </div>
        )}

        {!proj && weather && (
          <div style={{ display:"flex", alignItems:"center", gap:5, padding:"3px 10px", borderRadius:20, background:"rgba(255,255,255,0.07)", border:"1px solid rgba(255,255,255,0.1)", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, color:"rgba(255,255,255,0.8)" }}>
            {weatherIcon(weather.code)} Glasgow · {weather.temp}°C
          </div>
        )}

        {!proj && todayEvent && (
          <div style={{ padding:"3px 10px", borderRadius:20, background:todayEvent.type==="holiday"?"rgba(239,68,68,0.25)":todayEvent.type==="inservice"?"rgba(59,130,246,0.25)":todayEvent.type==="termend"?"rgba(245,158,11,0.25)":"rgba(34,197,94,0.25)", border:`1px solid ${todayEvent.type==="holiday"?"rgba(239,68,68,0.5)":todayEvent.type==="inservice"?"rgba(59,130,246,0.5)":todayEvent.type==="termend"?"rgba(245,158,11,0.5)":"rgba(34,197,94,0.5)"}`, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:"white" }}>
            {todayEvent.badge} {todayEvent.label}
          </div>
        )}

        <div style={{ marginLeft:"auto", display:"flex", gap:6 }}>
          {screenMode === "meeting"
            ? <button className="mm-btn" onClick={() => setMode("walkin")} style={{ padding:"4px 12px", borderRadius:20, border:"1.5px solid rgba(255,255,255,0.15)", background:"rgba(255,255,255,0.06)", color:"rgba(255,255,255,0.7)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11 }}>🕐 Walk-In</button>
            : <button className="mm-btn" onClick={() => setMode("meeting")} style={{ padding:"4px 12px", borderRadius:20, border:`1.5px solid ${theme.accent}44`, background:`${theme.accent}15`, color:theme.accent, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11 }}>☀️ Start Meeting</button>
          }
          <button className="mm-btn" onClick={toggleProjector} style={{ padding:"4px 12px", borderRadius:20, border:`1.5px solid ${proj?"#F59E0B":"rgba(255,255,255,0.15)"}`, background:proj?"rgba(245,158,11,0.2)":"rgba(255,255,255,0.06)", color:proj?"#FCD34D":"rgba(255,255,255,0.6)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11 }}>📺 {proj?"On":"Projector"}</button>
          <button className="mm-btn" onClick={() => { setShowCustomiser(true); setPinVerified(false); setPinInput(""); }} style={{ padding:"4px 12px", borderRadius:20, border:"1.5px solid rgba(255,255,255,0.15)", background:"rgba(255,255,255,0.06)", color:"rgba(255,255,255,0.6)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11 }}>⚙️</button>
        </div>
      </div>

      {/* ═══ WALK-IN MODE ══════════════════════════════════════════ */}
      {screenMode === "walkin" && (
        <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
          {/* GIANT CLOCK BLOCK */}
          <div className="mm-float" style={{ flex:"0 0 62%", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"10px 20px", gap: proj ? 4 : 8 }}
            onMouseDown={() => { longPressTimer.current = setTimeout(() => { setShowCustomiser(true); setPinVerified(false); }, 700); }}
            onMouseUp={() => { if (longPressTimer.current) clearTimeout(longPressTimer.current); }}
          >
            {!proj && (
              <motion.div key="date" initial={{ opacity:0, y:-20 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.7, ease:"easeOut" }}
                style={{ fontFamily:"'Fredoka One',cursive", fontSize: proj?30:46, color:"rgba(255,255,255,0.75)", textAlign:"center", letterSpacing:1, textShadow:`0 0 40px ${theme.glow}` }}>
                {dateStr}
              </motion.div>
            )}
            {proj && (
              <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:36, color:"rgba(255,255,255,0.65)", textAlign:"center" }}>{dateStr}</div>
            )}

            <motion.div key={minuteKey} initial={calm?{}:{ scale:1.06, opacity:0.7 }} animate={{ scale:1, opacity:1 }} transition={{ duration:0.5, ease:"easeOut" }}
              style={{ fontFamily:"'Fredoka One',cursive", fontSize: proj?120:106, color:"white", letterSpacing:6, lineHeight:1, textShadow:`0 0 80px ${theme.glow}, 0 4px 20px rgba(0,0,0,0.6)`, display:"flex", alignItems:"center", gap:0 }}>
              <span>{pad2(hours)}</span>
              <span className="colon-pulse" style={{ color:theme.accent, margin:"0 4px" }}>:</span>
              <span>{pad2(minutes)}</span>
              {!proj && <><span className="colon-pulse" style={{ fontSize:60, color:"rgba(255,255,255,0.3)", margin:"0 3px" }}>:</span><span style={{ fontSize:60, color:"rgba(255,255,255,0.3)" }}>{pad2(seconds)}</span></>}
            </motion.div>

            {!proj && (
              <motion.div key="greeting" initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.5 }}
                style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:`${theme.accent}CC`, textAlign:"center", letterSpacing:1 }}>
                {settings.greeting}
              </motion.div>
            )}

            {/* Season decoration dots */}
            {!calm && !proj && (
              <div style={{ display:"flex", gap:8, marginTop:4 }}>
                {["✨","🌸","✨"].map((e,i) => (
                  <span key={i} style={{ fontSize:18, opacity:0.5, animation:`mmFloat ${3+i}s ease-in-out ${i*0.4}s infinite` }}>{season==="spring"?"🌸":season==="summer"?"☀️":season==="autumn"?"🍂":"❄️"}</span>
                ))}
              </div>
            )}
          </div>

          {/* BOTTOM INFO STRIP */}
          <div style={{ flex:1, display:"flex", gap:10, padding:"6px 14px 10px", overflow:"hidden" }}>
            {/* DO NOW card */}
            <div className="mm-card" style={{ flex:"0 0 55%", padding:"10px 14px", display:"flex", flexDirection:"column", gap:6, border:`1.5px solid ${doNowAccent[doNowType]}`, background:`${doNowAccent[doNowType]}` }}>
              <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:16, color:"white" }}>{doNowTitle}</div>
              <div style={{ flex:1, display:"flex", flexDirection:"column", gap:5, overflow:"hidden" }}>
                {doNowItems.map((item, i) => (
                  <button key={i} className="mm-btn" onClick={() => setDoNowItems(prev => prev.map((it,idx) => idx===i ? {...it, checked:!it.checked} : it))}
                    style={{ display:"flex", alignItems:"center", gap:10, padding:"5px 8px", borderRadius:10, background:item.checked?"rgba(34,197,94,0.2)":"rgba(255,255,255,0.07)", border:`1.5px solid ${item.checked?"rgba(34,197,94,0.5)":"rgba(255,255,255,0.1)"}`, textAlign:"left", width:"100%" }}>
                    <span style={{ fontSize:20, flexShrink:0 }}>{item.checked?"✅":"⬜"}</span>
                    <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize: proj?15:13, color:item.checked?"rgba(134,239,172,0.9)":"rgba(255,255,255,0.88)", textDecoration:item.checked?"line-through":"none" }}>{item.text}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* RIGHT SIDE: countdown + event */}
            <div style={{ flex:1, display:"flex", flexDirection:"column", gap:8 }}>
              {/* Countdown */}
              <div className="mm-card" style={{ flex:1, padding:"10px 14px", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4 }}>
                {countdownStr ? (<>
                  <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:"rgba(255,255,255,0.45)", textTransform:"uppercase", letterSpacing:2 }}>Morning Meeting starts in</div>
                  <div style={{ fontFamily:"'Fredoka One',cursive", fontSize: proj?40:34, color:theme.accent, textShadow:`0 0 20px ${theme.glow}` }}>{countdownStr}</div>
                  <button className="mm-btn" onClick={() => setMode("meeting")} style={{ padding:"4px 12px", borderRadius:20, border:`1.5px solid ${theme.accent}55`, background:`${theme.accent}15`, color:theme.accent, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>▶ Start now</button>
                </>) : (
                  <div style={{ textAlign:"center" }}>
                    <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:"#86efac" }}>Morning Meeting time!</div>
                    <button className="mm-btn" onClick={() => setMode("meeting")} style={{ marginTop:6, padding:"5px 16px", borderRadius:20, border:"1.5px solid rgba(134,239,172,0.5)", background:"rgba(134,239,172,0.15)", color:"#86efac", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11 }}>▶ Switch to Meeting</button>
                  </div>
                )}
              </div>

              {/* Today's event / next event */}
              <div className="mm-card" style={{ flex:1, padding:"8px 12px", display:"flex", flexDirection:"column", justifyContent:"center", gap:4 }}>
                {todayEvent ? (
                  <>
                    <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:"rgba(255,255,255,0.4)", textTransform:"uppercase", letterSpacing:2 }}>Today</div>
                    <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:15, color:"white" }}>{todayEvent.badge} {todayEvent.label}</div>
                    <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:10, color:"rgba(255,255,255,0.5)" }}>{todayEvent.notes}</div>
                  </>
                ) : (
                  <>
                    <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:"rgba(255,255,255,0.4)", textTransform:"uppercase", letterSpacing:2 }}>Today · Glasgow Schools</div>
                    <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:14, color:"rgba(255,255,255,0.7)" }}>📚 Regular school day</div>
                    {nextEvents.nextHol && <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:10, color:"rgba(255,255,255,0.4)" }}>{nextEvents.nextHol.badge} {nextEvents.nextHol.label} in {daysUntil(nextEvents.nextHol.dateStart)} day{daysUntil(nextEvents.nextHol.dateStart)===1?"":"s"}</div>}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ MEETING MODE ══════════════════════════════════════════ */}
      {screenMode === "meeting" && (
        <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", padding:"6px 10px 8px", gap:7 }}>
          {/* MAIN GRID 2×2 */}
          <div style={{ flex:1, display:"grid", gridTemplateColumns:"1fr 1fr", gridTemplateRows:"1fr 1fr", gap:7, overflow:"hidden" }}>

            {/* DISCUSSION GENERATOR */}
            <motion.div className="mm-card" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.05 }}
              style={{ padding:"10px 12px", display:"flex", flexDirection:"column", gap:6, gridRow:"1/3" }}>
              <div style={{ display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
                <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:15, color:"white" }}>💬 Discussion</span>
                <button className="mm-btn" onClick={() => { setShowCalendar(true); }} style={{ marginLeft:"auto", padding:"2px 8px", borderRadius:12, border:`1px solid ${theme.accent}44`, background:`${theme.accent}12`, color:theme.accent, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>📅 Calendar</button>
              </div>

              {/* Category chips */}
              <div style={{ display:"flex", gap:4, flexWrap:"wrap", flexShrink:0 }}>
                {CATEGORIES.map(c => (
                  <button key={c} className="mm-btn" onClick={() => { if(!promptLocked) setSelCategory(c); }}
                    style={{ padding:"2px 8px", borderRadius:20, border:`1.5px solid ${selCategory===c?theme.accent:"rgba(255,255,255,0.1)"}`, background:selCategory===c?`${theme.accent}20`:"transparent", color:selCategory===c?theme.accent:"rgba(255,255,255,0.45)", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:9 }}>
                    {CAT_LABELS[c].split(" ")[0]} {c.charAt(0).toUpperCase()+c.slice(1)}
                  </button>
                ))}
              </div>

              {/* Difficulty chips */}
              <div style={{ display:"flex", gap:4, flexShrink:0 }}>
                {DIFFICULTIES.map(d => (
                  <button key={d} className="mm-btn" onClick={() => { if(!promptLocked) setSelDifficulty(d); }}
                    style={{ flex:1, padding:"3px 6px", borderRadius:16, border:`1.5px solid ${selDifficulty===d?"rgba(255,255,255,0.5)":"rgba(255,255,255,0.1)"}`, background:selDifficulty===d?"rgba(255,255,255,0.12)":"transparent", color:selDifficulty===d?"white":"rgba(255,255,255,0.35)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9, textAlign:"center" }}>
                    {d==="Support"?"🟢":d==="Core"?"🟡":"🔴"} {d}
                  </button>
                ))}
              </div>

              {/* Prompt */}
              <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", gap:8, overflow:"hidden" }}>
                <AnimatePresence mode="wait">
                  {currentPrompt ? (
                    <motion.div key={currentPrompt.prompt} initial={{ opacity:0, x:-20 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:20 }} transition={{ duration:0.3 }}
                      style={{ display:"flex", flexDirection:"column", gap:7 }}>
                      <div style={{ fontFamily:"'Fredoka One',cursive", fontSize: proj?20:18, color:"white", lineHeight:1.35 }}>{currentPrompt.prompt}</div>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, color:`${theme.accent}CC`, fontStyle:"italic" }}>💭 {currentPrompt.followUp}</div>
                      <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                        {currentPrompt.stems.map((s,i) => (
                          <span key={i} style={{ padding:"2px 8px", borderRadius:12, background:`${theme.accent}18`, border:`1px solid ${theme.accent}33`, fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:9, color:theme.accent }}>{s}</span>
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12, color:"rgba(255,255,255,0.3)", textAlign:"center" }}>No prompts for this filter</div>
                  )}
                </AnimatePresence>
              </div>

              {/* Talk timer */}
              {discussTimer > 0 && (
                <div style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 10px", borderRadius:12, background:"rgba(255,255,255,0.06)", flexShrink:0 }}>
                  <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:discussTimer < 30 ? "#ef4444":theme.accent }}>⏱ {pad2(Math.floor(discussTimer/60))}:{pad2(discussTimer%60)}</span>
                  <button className="mm-btn" onClick={() => setTimerRunning(r=>!r)} style={{ padding:"2px 8px", borderRadius:10, border:"1px solid rgba(255,255,255,0.15)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>{timerRunning?"⏸":"▶"}</button>
                </div>
              )}

              {/* Buttons */}
              <div style={{ display:"flex", gap:5, flexShrink:0, flexWrap:"wrap" }}>
                <button className="mm-btn" onClick={() => { setPromptLocked(false); newPrompt(); }}
                  style={{ flex:1, padding:"5px 8px", borderRadius:12, border:`1.5px solid ${theme.accent}44`, background:`${theme.accent}15`, color:theme.accent, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>🎲 New prompt</button>
                <button className="mm-btn" onClick={() => { if(currentPrompt){ setPromptLocked(!promptLocked); try { promptLocked ? localStorage.removeItem(`mm_discussion_${todayKey()}`) : localStorage.setItem(`mm_discussion_${todayKey()}`, JSON.stringify(currentPrompt)); } catch {} } }}
                  style={{ padding:"5px 8px", borderRadius:12, border:"1.5px solid rgba(255,255,255,0.15)", background:promptLocked?"rgba(255,255,255,0.12)":"rgba(255,255,255,0.04)", color:promptLocked?"white":"rgba(255,255,255,0.5)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>{promptLocked?"🔓 Unlock":"🔒 Keep"}</button>
                <button className="mm-btn" onClick={() => { setDiscussTimer(120); setTimerRunning(true); }}
                  style={{ padding:"5px 8px", borderRadius:12, border:"1.5px solid rgba(255,255,255,0.1)", background:"rgba(255,255,255,0.04)", color:"rgba(255,255,255,0.5)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>⏱ 2min</button>
              </div>
            </motion.div>

            {/* RIDDLE OF THE DAY */}
            <motion.div className="mm-card" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1 }}
              style={{ padding:"10px 12px", display:"flex", flexDirection:"column", gap:6, overflow:"hidden" }}>
              <div style={{ display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
                <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:15, color:"white" }}>🎭 Riddle of the Day</span>
                {todayRiddle && <span style={{ padding:"2px 7px", borderRadius:10, background:`${theme.accent}18`, border:`1px solid ${theme.accent}33`, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9, color:theme.accent, marginLeft:"auto" }}>{todayRiddle.difficulty}</span>}
              </div>
              <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", gap:8, overflow:"hidden" }}>
                {todayRiddle ? (<>
                  <div style={{ fontFamily:"'Fredoka One',cursive", fontSize: proj?19:17, color:"white", lineHeight:1.4 }}>"{todayRiddle.riddle}"</div>
                  <AnimatePresence>
                    {hintShown && (
                      <motion.div key="hint" initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }}
                        style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, color:"rgba(252,211,77,0.8)", fontStyle:"italic" }}>💡 Hint: {todayRiddle.hint}</motion.div>
                    )}
                    {answerShown && (
                      <motion.div key="answer" initial={{ opacity:0, scale:0.7 }} animate={{ opacity:1, scale:1 }} transition={{ type:"spring", stiffness:300, damping:20 }}
                        className="reveal-anim" style={{ fontFamily:"'Fredoka One',cursive", fontSize: proj?22:20, color:"#86efac", padding:"6px 12px", borderRadius:12, background:"rgba(134,239,172,0.12)", border:"1.5px solid rgba(134,239,172,0.3)" }}>
                        ✅ {todayRiddle.answer}
                        {confetti && [..."🎉🌟✨💫⭐"].map((e,i) => (
                          <span key={i} style={{ position:"absolute", fontSize:20, animation:`confettiBurst 0.8s ease-out ${i*0.1}s forwards`, pointerEvents:"none", left:`${20+i*15}%`, top:"-10px" }}>{e}</span>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>) : (
                  <div style={{ fontFamily:"'Nunito',sans-serif", color:"rgba(255,255,255,0.3)", fontSize:12, textAlign:"center" }}>Loading riddle…</div>
                )}
              </div>
              <div style={{ display:"flex", gap:5, flexShrink:0, flexWrap:"wrap" }}>
                <button className="mm-btn" onClick={() => setHintShown(h=>!h)} style={{ flex:1, padding:"5px", borderRadius:12, border:"1.5px solid rgba(252,211,77,0.3)", background:"rgba(252,211,77,0.08)", color:"rgba(252,211,77,0.9)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>💡 {hintShown?"Hide hint":"Hint"}</button>
                <button className="mm-btn" onClick={() => { setAnswerShown(a=>!a); if(!answerShown){ setConfetti(true); setTimeout(()=>setConfetti(false),1000); } }} style={{ flex:1, padding:"5px", borderRadius:12, border:"1.5px solid rgba(134,239,172,0.35)", background:"rgba(134,239,172,0.1)", color:"#86efac", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>✅ {answerShown?"Hide":"Reveal"}</button>
                <button className="mm-btn" onClick={() => {
                  setHintShown(false); setAnswerShown(false);
                  const pool = settings.riddleDifficulty==="Any" ? riddles : riddles.filter(r=>r.difficulty===settings.riddleDifficulty);
                  const r = pool[Math.floor(Math.random()*pool.length)];
                  setTodayRiddle(r);
                  try { localStorage.removeItem(`mm_riddle_${todayKey()}`); } catch {}
                }} style={{ padding:"5px 8px", borderRadius:12, border:"1.5px solid rgba(255,255,255,0.1)", background:"rgba(255,255,255,0.04)", color:"rgba(255,255,255,0.5)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>🎲</button>
                <button className="mm-btn" onClick={() => { if(todayRiddle) try { localStorage.setItem(`mm_riddle_${todayKey()}`,JSON.stringify(todayRiddle)); } catch {} }} style={{ padding:"5px 8px", borderRadius:12, border:"1.5px solid rgba(255,255,255,0.1)", background:"rgba(255,255,255,0.04)", color:"rgba(255,255,255,0.5)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>📌</button>
              </div>
            </motion.div>

            {/* TODAY'S PLAN */}
            <motion.div className="mm-card" initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.15 }}
              style={{ padding:"10px 12px", display:"flex", flexDirection:"column", gap:6, overflow:"hidden" }}>
              <div style={{ display:"flex", alignItems:"center", flexShrink:0 }}>
                <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:15, color:"white" }}>📅 Today's Plan</span>
                <button className="mm-btn" onClick={() => setEditPlan(e=>!e)} style={{ marginLeft:"auto", padding:"2px 8px", borderRadius:10, border:"1px solid rgba(255,255,255,0.12)", background:"rgba(255,255,255,0.06)", color:"rgba(255,255,255,0.6)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>{editPlan?"✅ Done":"✏️ Edit"}</button>
              </div>
              <div style={{ flex:1, display:"flex", flexDirection:"column", gap:5, justifyContent:"center" }}>
                {(["now","next","later"] as const).map((slot, i) => {
                  const colours = ["rgba(134,239,172,0.2)","rgba(147,197,253,0.2)","rgba(252,211,77,0.2)"];
                  const borders = ["rgba(134,239,172,0.4)","rgba(147,197,253,0.4)","rgba(252,211,77,0.4)"];
                  const labels  = ["🟩 Now","🟦 Next","🟨 Later"];
                  return (
                    <div key={slot} style={{ padding:"6px 10px", borderRadius:12, background:colours[i], border:`1.5px solid ${borders[i]}`, display:"flex", alignItems:"center", gap:8 }}>
                      <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:13, color:"white", flexShrink:0 }}>{labels[i]}</span>
                      {editPlan
                        ? <input value={plan[slot]} onChange={e=>setPlan(p=>({...p,[slot]:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&setEditPlan(false)} placeholder={`What's ${slot}?`} style={{ flex:1, border:"none", borderBottom:"1px solid rgba(255,255,255,0.2)", padding:"2px 4px", fontSize:12, background:"transparent", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:800 }} />
                        : <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize: proj?14:12, color:plan[slot]?"rgba(255,255,255,0.88)":"rgba(255,255,255,0.3)" }}>{plan[slot] || "Tap ✏️ Edit to add…"}</span>
                      }
                    </div>
                  );
                })}
              </div>
              {/* Quick templates */}
              {editPlan && (
                <div style={{ display:"flex", gap:4, flexWrap:"wrap", flexShrink:0 }}>
                  {[["Literacy morning",{now:"Mental Maths warm-up",next:"Literacy — Writing",later:"Numeracy — Fractions"}],["Numeracy morning",{now:"Spelling Wall",next:"Numeracy — Problem Solving",later:"Literacy — Reading"}],["Assembly day",{now:"Mental Maths",next:"Assembly",later:"P.E."}]].map(([label,vals]:[any,any]) => (
                    <button key={label} className="mm-btn" onClick={()=>setPlan(vals)} style={{ padding:"2px 8px", borderRadius:10, border:"1px solid rgba(255,255,255,0.12)", background:"rgba(255,255,255,0.06)", color:"rgba(255,255,255,0.6)", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:9 }}>{label}</button>
                  ))}
                </div>
              )}
            </motion.div>
          </div>

          {/* BOTTOM STRIP */}
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.2 }}
            style={{ flexShrink:0, display:"flex", gap:7 }}>
            {/* Kindness shout-out */}
            <div className="mm-card" style={{ flex:"0 0 48%", padding:"7px 12px", display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:18 }}>💛</span>
              <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:13, color:"rgba(255,255,255,0.6)", flexShrink:0 }}>Kind words:</span>
              <input value={kindness} onChange={e=>setKindness(e.target.value)} placeholder="Who was kind today? Type a shout-out…" style={{ flex:1, border:"none", borderBottom:"1px solid rgba(255,255,255,0.15)", padding:"2px 4px", fontSize: proj?15:12, background:"transparent" }} />
            </div>

            {/* Word / Number of Day */}
            <div className="mm-card" style={{ flex:1, padding:"7px 12px", display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ display:"flex", gap:4 }}>
                <button className="mm-btn" onClick={()=>updateSettings({wordOrNumber:"word"})} style={{ padding:"2px 8px", borderRadius:10, border:`1px solid ${settings.wordOrNumber==="word"?theme.accent:"rgba(255,255,255,0.1)"}`, background:settings.wordOrNumber==="word"?`${theme.accent}18`:"transparent", color:settings.wordOrNumber==="word"?theme.accent:"rgba(255,255,255,0.4)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>🔤 Word</button>
                <button className="mm-btn" onClick={()=>updateSettings({wordOrNumber:"number"})} style={{ padding:"2px 8px", borderRadius:10, border:`1px solid ${settings.wordOrNumber==="number"?theme.accent:"rgba(255,255,255,0.1)"}`, background:settings.wordOrNumber==="number"?`${theme.accent}18`:"transparent", color:settings.wordOrNumber==="number"?theme.accent:"rgba(255,255,255,0.4)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>🔢 Number</button>
              </div>
              {settings.wordOrNumber==="word"
                ? <><span style={{ fontFamily:"'Fredoka One',cursive", fontSize: proj?24:20, color:theme.accent }}>{wordOfDay}</span><span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:9, color:"rgba(255,255,255,0.35)" }}>Word of the day</span></>
                : <><span style={{ fontFamily:"'Fredoka One',cursive", fontSize: proj?26:22, color:theme.accent }}>{numOfDay}</span><span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:9, color:"rgba(255,255,255,0.35)" }}>Number of the day · What can you say about it?</span></>
              }
              {/* Next key dates mini */}
              {nextEvents.nextHol && !proj && (
                <div style={{ marginLeft:"auto", display:"flex", flexDirection:"column", gap:2 }}>
                  <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9, color:"rgba(255,255,255,0.4)" }}>{nextEvents.nextHol.badge} {nextEvents.nextHol.label.slice(0,22)} — {daysUntil(nextEvents.nextHol.dateStart)}d</div>
                  {nextEvents.nextEnd && <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9, color:"rgba(255,255,255,0.3)" }}>{nextEvents.nextEnd.badge} {nextEvents.nextEnd.label.slice(0,22)} — {daysUntil(nextEvents.nextEnd.dateStart)}d</div>}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* ═══ CALENDAR MODAL ════════════════════════════════════════ */}
      <AnimatePresence>
        {showCalendar && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={()=>setShowCalendar(false)}
            style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.75)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:8888, padding:16 }}>
            <motion.div initial={{ scale:0.9, opacity:0 }} animate={{ scale:1, opacity:1 }} exit={{ scale:0.9, opacity:0 }}
              onClick={e=>e.stopPropagation()} style={{ background:"rgba(15,10,40,0.98)", border:"1.5px solid rgba(255,255,255,0.1)", borderRadius:24, width:"min(600px,94vw)", maxHeight:"85vh", overflow:"auto", padding:20 }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
                <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:18, color:"white" }}>📅 GCC School Calendar</div>
                <button className="mm-btn" onClick={()=>setShowCalendar(false)} style={{ padding:"4px 10px", borderRadius:10, border:"1.5px solid rgba(255,255,255,0.15)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11 }}>✕</button>
              </div>

              {/* Next key dates */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:14 }}>
                {[nextEvents.nextHol, nextEvents.nextIn, nextEvents.nextEnd].filter(Boolean).map((ev,i) => ev && (
                  <div key={i} style={{ padding:"8px 10px", borderRadius:12, background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)" }}>
                    <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:13, color:"white" }}>{ev.badge} {ev.label.slice(0,30)}</div>
                    <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:theme.accent, marginTop:2 }}>in {daysUntil(ev.dateStart)} day{daysUntil(ev.dateStart)===1?"":"s"}</div>
                  </div>
                ))}
              </div>

              {/* Month navigator */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
                <button className="mm-btn" onClick={()=>setCalMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))} style={{ padding:"4px 12px", borderRadius:10, border:"1.5px solid rgba(255,255,255,0.15)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12 }}>◀</button>
                <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:16, color:"white" }}>
                  {calMonth.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}
                </div>
                <button className="mm-btn" onClick={()=>setCalMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))} style={{ padding:"4px 12px", borderRadius:10, border:"1.5px solid rgba(255,255,255,0.15)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12 }}>▶</button>
              </div>

              {/* Calendar grid */}
              <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:3 }}>
                {["Mo","Tu","We","Th","Fr","Sa","Su"].map(d => (
                  <div key={d} style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:"rgba(255,255,255,0.4)", textAlign:"center", padding:"4px 0" }}>{d}</div>
                ))}
                {(() => {
                  const year=calMonth.getFullYear(), mon=calMonth.getMonth();
                  const firstDay=(new Date(year,mon,1).getDay()+6)%7;
                  const daysInMon=new Date(year,mon+1,0).getDate();
                  const cells: React.ReactNode[] = [];
                  for(let i=0;i<firstDay;i++) cells.push(<div key={`e${i}`}/>);
                  for(let d=1;d<=daysInMon;d++) {
                    const iso=`${year}-${pad2(mon+1)}-${pad2(d)}`;
                    const ev=holidays.find(e=>isDateInRange(iso,e.dateStart,e.dateEnd));
                    const isToday=iso===todayISO;
                    cells.push(
                      <div key={d} title={ev?`${ev.badge} ${ev.label}\n${ev.notes}`:""}
                        style={{ aspectRatio:"1", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:8, fontSize:11, fontFamily:"'Nunito',sans-serif", fontWeight:900, cursor:ev?"help":"default",
                          background: isToday?theme.accent:ev?.type==="holiday"?"rgba(239,68,68,0.25)":ev?.type==="inservice"?"rgba(59,130,246,0.25)":ev?.type==="termend"||ev?.type==="termstart"?"rgba(245,158,11,0.25)":"rgba(255,255,255,0.03)",
                          border: isToday?`2px solid ${theme.accent}`:`2px solid ${ev?"rgba(255,255,255,0.2)":"rgba(255,255,255,0.06)"}`,
                          color: isToday?"#000":"rgba(255,255,255,0.8)" }}>
                        <span>{d}</span>
                        {ev && <span style={{ fontSize:9 }}>{ev.badge}</span>}
                      </div>
                    );
                  }
                  return cells;
                })()}
              </div>

              {/* Legend */}
              <div style={{ display:"flex", gap:12, marginTop:12, flexWrap:"wrap" }}>
                {[["rgba(239,68,68,0.3)","Holiday"],["rgba(59,130,246,0.3)","In-service"],["rgba(245,158,11,0.3)","Term start/end"]].map(([c,l])=>(
                  <div key={l} style={{ display:"flex", alignItems:"center", gap:5 }}>
                    <div style={{ width:14, height:14, borderRadius:4, background:c }}/>
                    <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:10, color:"rgba(255,255,255,0.5)" }}>{l}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══ TEACHER CUSTOMISER ════════════════════════════════════ */}
      <AnimatePresence>
        {showCustomiser && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={()=>setShowCustomiser(false)}
            style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:9999 }}>
            <motion.div initial={{ x:"100%" }} animate={{ x:0 }} exit={{ x:"100%" }} transition={{ type:"spring", stiffness:300, damping:35 }}
              onClick={e=>e.stopPropagation()} style={{ position:"absolute", top:0, right:0, bottom:0, width:"min(380px,90vw)", background:"rgba(12,8,38,0.98)", borderLeft:"1.5px solid rgba(255,255,255,0.1)", display:"flex", flexDirection:"column", overflow:"hidden" }}>

              <div style={{ padding:"14px 16px", borderBottom:"1px solid rgba(255,255,255,0.08)", display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
                <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:16, color:"white" }}>⚙️ Teacher Settings</div>
                <button className="mm-btn" onClick={()=>setShowCustomiser(false)} style={{ padding:"4px 10px", borderRadius:10, border:"1.5px solid rgba(255,255,255,0.15)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11 }}>✕</button>
              </div>

              {!pinVerified ? (
                <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:16, padding:20 }}>
                  <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:18, color:"white", textAlign:"center" }}>🔒 Enter Teacher PIN</div>
                  <div style={{ display:"flex", gap:8 }}>
                    {[0,1,2,3].map(i => (
                      <div key={i} style={{ width:16, height:16, borderRadius:"50%", background:pinInput.length>i?theme.accent:"rgba(255,255,255,0.2)" }}/>
                    ))}
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
                    {["1","2","3","4","5","6","7","8","9","←","0","✓"].map(d => (
                      <button key={d} className="mm-btn" onClick={()=>{ if(d==="←") setPinInput(p=>p.slice(0,-1)); else if(d!=="✓") handlePinDigit(d); }} style={{ padding:"12px", borderRadius:12, border:"1.5px solid rgba(255,255,255,0.15)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Fredoka One',cursive", fontSize:20, cursor:"pointer" }}>{d}</button>
                    ))}
                  </div>
                  <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, color:"rgba(255,255,255,0.35)" }}>PIN: 1234</div>
                </div>
              ) : (
                <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
                  {/* Tabs */}
                  <div style={{ display:"flex", gap:4, padding:"8px 12px", flexWrap:"wrap", borderBottom:"1px solid rgba(255,255,255,0.08)", flexShrink:0 }}>
                    {["greeting","switch","donow","riddle","holidays","anim","export"].map(t => (
                      <button key={t} className="mm-btn" onClick={()=>setCustomiserTab(t)} style={{ padding:"3px 10px", borderRadius:20, border:`1.5px solid ${customiserTab===t?theme.accent:"rgba(255,255,255,0.1)"}`, background:customiserTab===t?`${theme.accent}20`:"transparent", color:customiserTab===t?theme.accent:"rgba(255,255,255,0.5)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>
                        {t==="greeting"?"👋 Greeting":t==="switch"?"⏱ Auto-switch":t==="donow"?"📋 Do Now":t==="riddle"?"🎭 Riddle":t==="holidays"?"📅 Holidays":t==="anim"?"✨ Animations":"💾 Export"}
                      </button>
                    ))}
                  </div>

                  <div style={{ flex:1, overflowY:"auto", padding:14, display:"flex", flexDirection:"column", gap:12 }}>
                    {customiserTab==="greeting" && (<>
                      <Label>Greeting text</Label>
                      <input value={settings.greeting} onChange={e=>updateSettings({greeting:e.target.value})} style={{ width:"100%", padding:"8px 10px", borderRadius:10, border:"1.5px solid rgba(255,255,255,0.13)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:13 }} />
                      <Label>Word or Number of Day</Label>
                      <div style={{ display:"flex", gap:6 }}>
                        <SettBtn active={settings.wordOrNumber==="word"} onClick={()=>updateSettings({wordOrNumber:"word"})} col={theme.accent}>🔤 Word</SettBtn>
                        <SettBtn active={settings.wordOrNumber==="number"} onClick={()=>updateSettings({wordOrNumber:"number"})} col={theme.accent}>🔢 Number</SettBtn>
                      </div>
                    </>)}

                    {customiserTab==="switch" && (<>
                      <Label>Auto-switch to Meeting mode</Label>
                      <div style={{ display:"flex", gap:6 }}>
                        <SettBtn active={settings.autoSwitch} onClick={()=>updateSettings({autoSwitch:true})} col="#86efac">ON</SettBtn>
                        <SettBtn active={!settings.autoSwitch} onClick={()=>updateSettings({autoSwitch:false})} col="#f87171">OFF</SettBtn>
                      </div>
                      <Label>Switch time</Label>
                      <input type="time" value={settings.switchTime} onChange={e=>updateSettings({switchTime:e.target.value})} style={{ padding:"8px 10px", borderRadius:10, border:"1.5px solid rgba(255,255,255,0.13)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:16 }} />
                      <button className="mm-btn" onClick={()=>{ try { localStorage.removeItem(`mm_mode_${todayKey()}`); } catch {} setScreenMode(settings.autoSwitch&&(hours>sh||(hours===sh&&minutes>=sm))?"meeting":"walkin"); }} style={{ padding:"6px 14px", borderRadius:12, border:"1.5px solid rgba(239,68,68,0.35)", background:"rgba(239,68,68,0.1)", color:"#fca5a5", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11 }}>🔄 Reset today's override</button>
                    </>)}

                    {customiserTab==="donow" && (<>
                      <Label>Do Now title</Label>
                      <input value={doNowTitle} onChange={e=>{ setDoNowTitle(e.target.value); try { localStorage.setItem("mm_donow_title",e.target.value); } catch {} }} style={{ width:"100%", padding:"8px 10px", borderRadius:10, border:"1.5px solid rgba(255,255,255,0.13)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:13 }} />
                      <Label>Type</Label>
                      <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
                        {(["routine","important","reminder","celebration"] as const).map(t=>(
                          <SettBtn key={t} active={doNowType===t} onClick={()=>setDoNowType(t)} col={theme.accent}>{t}</SettBtn>
                        ))}
                      </div>
                      <Label>Checklist items</Label>
                      {doNowItems.map((item,i)=>(
                        <div key={i} style={{ display:"flex", gap:6, alignItems:"center" }}>
                          <input value={item.text} onChange={e=>setDoNowItems(prev=>prev.map((it,idx)=>idx===i?{...it,text:e.target.value}:it))} style={{ flex:1, padding:"5px 8px", borderRadius:8, border:"1px solid rgba(255,255,255,0.1)", background:"rgba(255,255,255,0.05)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11 }} />
                          <button className="mm-btn" onClick={()=>setDoNowItems(prev=>prev.filter((_,idx)=>idx!==i))} style={{ padding:"3px 8px", borderRadius:8, border:"1px solid rgba(239,68,68,0.3)", background:"rgba(239,68,68,0.08)", color:"#fca5a5", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>✕</button>
                        </div>
                      ))}
                      {doNowItems.length < 6 && (
                        <button className="mm-btn" onClick={()=>setDoNowItems(prev=>[...prev,{text:"",checked:false}])} style={{ padding:"5px", borderRadius:10, border:`1px dashed ${theme.accent}55`, background:"transparent", color:theme.accent, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, width:"100%" }}>+ Add item</button>
                      )}
                    </>)}

                    {customiserTab==="riddle" && (<>
                      <Label>Riddle difficulty</Label>
                      <div style={{ display:"flex", gap:5 }}>
                        {["Any","Easy","Medium","Hard"].map(d=>(
                          <SettBtn key={d} active={settings.riddleDifficulty===d} onClick={()=>updateSettings({riddleDifficulty:d as any})} col={theme.accent}>{d}</SettBtn>
                        ))}
                      </div>
                    </>)}

                    {customiserTab==="holidays" && (<>
                      <Label>Use GCC holidays</Label>
                      <div style={{ display:"flex", gap:6 }}>
                        <SettBtn active={settings.useGccHolidays} onClick={()=>updateSettings({useGccHolidays:true})} col="#86efac">ON</SettBtn>
                        <SettBtn active={!settings.useGccHolidays} onClick={()=>updateSettings({useGccHolidays:false})} col="#f87171">OFF</SettBtn>
                      </div>
                      <button className="mm-btn" onClick={()=>{ setShowCustomiser(false); setShowCalendar(true); }} style={{ padding:"8px 12px", borderRadius:12, border:`1.5px solid ${theme.accent}44`, background:`${theme.accent}12`, color:theme.accent, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12, textAlign:"center" }}>📅 View Full Calendar</button>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:10, color:"rgba(255,255,255,0.4)", lineHeight:1.5 }}>Data: Glasgow City Council term dates 2025-26 and 2026-27, loaded from local dataset.</div>
                    </>)}

                    {customiserTab==="anim" && (<>
                      <Label>Animation mode</Label>
                      <div style={{ display:"flex", gap:5 }}>
                        {(["off","calm","full"] as const).map(m=>(
                          <SettBtn key={m} active={settings.animMode===m} onClick={()=>updateSettings({animMode:m})} col={theme.accent}>{m.charAt(0).toUpperCase()+m.slice(1)}</SettBtn>
                        ))}
                      </div>
                    </>)}

                    {customiserTab==="export" && (<>
                      <Label>Export settings</Label>
                      <button className="mm-btn" onClick={()=>{ const blob=new Blob([JSON.stringify(settings,null,2)],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="mm-settings.json"; a.click(); }} style={{ padding:"8px 12px", borderRadius:12, border:`1.5px solid ${theme.accent}44`, background:`${theme.accent}12`, color:theme.accent, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12 }}>📥 Export settings JSON</button>
                      <Label>Import settings</Label>
                      <input type="file" accept=".json" onChange={e=>{ const f=e.target.files?.[0]; if(!f) return; const r=new FileReader(); r.onload=ev=>{ try{ const s=JSON.parse(ev.target?.result as string); updateSettings(s); } catch{} }; r.readAsText(f); }} style={{ color:"rgba(255,255,255,0.6)", fontFamily:"'Nunito',sans-serif", fontSize:11 }} />
                    </>)}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── SMALL HELPERS ────────────────────────────────────────────────
function Label({ children }: { children: React.ReactNode }) {
  return <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:"rgba(255,255,255,0.5)", textTransform:"uppercase", letterSpacing:1, marginTop:4 }}>{children}</div>;
}
function SettBtn({ children, active, onClick, col }: { children: React.ReactNode; active: boolean; onClick: () => void; col: string }) {
  return (
    <button className="mm-btn" onClick={onClick} style={{ flex:1, padding:"6px 10px", borderRadius:12, border:`1.5px solid ${active?col:"rgba(255,255,255,0.1)"}`, background:active?`${col}20`:"rgba(255,255,255,0.04)", color:active?col:"rgba(255,255,255,0.4)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, cursor:"pointer" }}>
      {children}
    </button>
  );
}
