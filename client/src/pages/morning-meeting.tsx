import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Coffee,
  Sun,
  Utensils,
  Settings,
  ArrowLeft,
  RefreshCw,
  Lock,
  Unlock,
  Timer,
  Shuffle,
  type LucideIcon,
} from "lucide-react";
import { useHubSettings } from "@/modules/hub-settings/context";

// --- TYPES ---
interface GCCEvent {
  sessionYear: string;
  dateStart: string;
  dateEnd: string;
  label: string;
  type: "holiday" | "inservice" | "termstart" | "termend";
  badge: string;
  notes: string;
}
interface Riddle { id: string; difficulty: "Easy" | "Medium" | "Hard"; riddle: string; hint: string; answer: string; }
interface DiscussionPrompt { difficulty: string; prompt: string; followUp: string; stems: string[]; }
interface WeatherData { temp: number; code: number; ts: number; breakTemp?: number; breakCode?: number; lunchTemp?: number; lunchCode?: number; }
interface DoNowItem { text: string; icon: string; }
interface Settings {
  greeting: string; autoSwitch: boolean; switchTime: string; useGccHolidays: boolean;
  animMode: "off" | "calm" | "full"; riddleDifficulty: "Easy" | "Medium" | "Hard" | "Any";
  wordOrNumber: "word" | "number"; projectorMode: boolean;
}
type ScreenMode = "walkin" | "meeting";
type Season = "spring" | "summer" | "autumn" | "winter";

const DEFAULT_SETTINGS: Settings = {
  greeting: "Good morning!", autoSwitch: true, switchTime: "09:15",
  useGccHolidays: true, animMode: "full", riddleDifficulty: "Any",
  wordOrNumber: "word", projectorMode: false,
};

const CATEGORIES = ["community", "hwb", "literacy", "numeracy", "seasonal", "classroom"];
const CAT_LABELS: Record<string, string> = {
  community: "Community",
  hwb: "HWB",
  literacy: "Literacy",
  numeracy: "Numeracy",
  seasonal: "Seasonal",
  classroom: "Classroom",
};
const DIFFICULTIES = ["Support", "Core", "Extension"];

const WORD_OF_DAY = [
  "although", "because", "beautiful", "believe", "breathe", "caught", "ceiling", "certain",
  "century", "circle", "complete", "daughter", "decide", "describe", "difference", "disappear",
  "early", "enough", "every", "exercise", "experience", "explain", "forty", "friend",
  "grammar", "group", "guard", "guide", "height", "history", "hour", "identify",
  "imagine", "impossible", "increase", "island", "jealous", "knowledge", "library", "minute",
  "mystery", "necessary", "neighbour", "notice", "occasion", "ocean", "opposite", "particular",
  "perhaps", "picture", "popular", "possible", "position", "prepare", "probably", "purpose",
  "quarter", "question", "receive", "regular", "remember", "rhythm", "science", "separate",
  "shoulder", "special", "square", "strength", "surprise", "therefore", "though", "thought",
  "through", "together", "tomorrow", "trouble", "usually", "various", "weight", "whether",
  "ancient", "atmosphere", "balanced", "capture", "circuit", "climate", "community",
  "continent", "creature", "current", "damage", "decay", "democracy", "deposit",
  "disaster", "distance", "division", "election", "electricity", "environment", "eruption",
  "evidence", "explore", "festival", "fraction", "geometry", "habitat", "harvest",
  "heritage", "horizon", "hygiene", "industry", "infection", "invasion", "landscape",
  "mammal", "material", "migration", "mineral", "monument", "multiplication", "natural",
  "nutrition", "organism", "perimeter", "pollution", "population", "predator", "preserve",
  "pyramid", "rainfall", "reaction", "reflection", "religion", "reproduce", "revolution",
  "sculpture", "shelter", "skeleton", "society", "solution", "structure", "subtract",
  "symmetry", "temperature", "tradition", "transport", "tropical", "universe", "valuable",
  "vibration", "volume", "wilderness", "investigate", "observation", "comparison", "conclusion",
];

const NUMBER_OF_DAY = [
  4, 9, 16, 24, 25, 36, 48, 49, 52, 56, 60, 64, 72, 81, 84, 90, 96, 100, 108, 120,
  144, 150, 168, 180, 196, 200, 225, 240, 256, 270, 288, 300, 324, 360, 365, 366,
  400, 432, 450, 480, 500, 512, 525, 540, 576, 600, 625, 648, 675, 700, 720, 750,
  800, 864, 900, 1000, 1024, 1080, 1200, 1296, 1440, 1500, 1600, 1728, 1800,
  2000, 2025, 2400, 2500, 3000, 3600, 4000, 5000, 6000, 7200, 8000, 9000, 10000,
  7, 12, 13, 28, 29, 31, 52, 60, 365, 24, 60, 1000, 100, 1000000,
];

// Season colour systems
const SEASON_THEMES: Record<Season, {
  bg: string;
  cardBg: string;
  cardBorder: string;
  accent: string;
  textColor: string;
  orbs: string[];
}> = {
  spring: {
    bg: "conic-gradient(from 210deg at 55% 55%, #7c3aed, #db2777, #0d9488, #d97706, #6366f1, #a855f7, #7c3aed)",
    cardBg: "rgba(255,255,255,0.88)",
    cardBorder: "rgba(168,85,247,0.25)",
    accent: "#a855f7",
    textColor: "#2e1065",
    orbs: ["rgba(168,85,247,0.55)", "rgba(236,72,153,0.5)", "rgba(20,184,166,0.45)", "rgba(251,191,36,0.4)"],
  },
  summer: {
    bg: "conic-gradient(from 180deg at 50% 60%, #d97706, #f59e0b, #0891b2, #059669, #fbbf24, #38bdf8, #d97706)",
    cardBg: "rgba(255,255,255,0.88)",
    cardBorder: "rgba(245,158,11,0.28)",
    accent: "#d97706",
    textColor: "#1c1107",
    orbs: ["rgba(245,158,11,0.55)", "rgba(251,191,36,0.5)", "rgba(8,145,178,0.45)", "rgba(5,150,105,0.4)"],
  },
  autumn: {
    bg: "conic-gradient(from 160deg at 45% 55%, #ea580c, #dc2626, #d97706, #7c3aed, #f97316, #b91c1c, #ea580c)",
    cardBg: "rgba(255,255,255,0.88)",
    cardBorder: "rgba(234,88,12,0.28)",
    accent: "#ea580c",
    textColor: "#431407",
    orbs: ["rgba(234,88,12,0.55)", "rgba(220,38,38,0.5)", "rgba(217,119,6,0.45)", "rgba(185,28,28,0.4)"],
  },
  winter: {
    bg: "conic-gradient(from 190deg at 50% 50%, #0284c7, #7c3aed, #0891b2, #db2777, #6366f1, #0284c7, #0284c7)",
    cardBg: "rgba(255,255,255,0.88)",
    cardBorder: "rgba(2,132,199,0.28)",
    accent: "#0284c7",
    textColor: "#0c1a35",
    orbs: ["rgba(2,132,199,0.55)", "rgba(124,58,237,0.5)", "rgba(8,145,178,0.45)", "rgba(219,39,119,0.35)"],
  },
};

// --- WEATHER HELPERS ---
function getWeatherDesc(code: number): { headline: string; icon: LucideIcon } {
  if (code === 0) return { icon: Sun, headline: "Clear and sunny today!" };
  if (code <= 2) return { icon: CloudSun, headline: "Mostly sunny with a few clouds." };
  if (code === 3) return { icon: Cloud, headline: "Cloudy today — quite grey outside." };
  if (code <= 48) return { icon: CloudFog, headline: "Foggy today! Hard to see very far." };
  if (code <= 55) return { icon: CloudDrizzle, headline: "Light drizzle — damp and cool." };
  if (code <= 67) return { icon: CloudRain, headline: "Raining in Glasgow! Coat and umbrella needed!" };
  if (code <= 77) return { icon: CloudSnow, headline: "Snowing today! Very cold outside." };
  if (code <= 82) return { icon: CloudDrizzle, headline: "Rain showers on and off today!" };
  return { icon: CloudLightning, headline: "Thunderstorm today! Thunder and lightning!" };
}

function getTempDesc(temp: number): string {
  if (temp <= 0) return `Freezing at ${temp}\u00b0C! Ice on the ground — be careful!`;
  if (temp <= 7) return `Very cold at ${temp}\u00b0C. Hat, scarf and gloves essential!`;
  if (temp <= 13) return `Cool at ${temp}\u00b0C. A warm coat is needed today.`;
  if (temp <= 19) return `Mild at ${temp}\u00b0C. A light jacket should do.`;
  if (temp <= 23) return `Warm and lovely at ${temp}\u00b0C. Enjoy being outside!`;
  return `Hot at ${temp}\u00b0C for Glasgow — a rare treat!`;
}

function getKidWeatherLine(code: number, temp: number): string {
  if (code <= 2) return temp <= 10 ? "Bright but cool — light coat is a good idea." : "Bright and sunny. Nice weather for outside play.";
  if (code === 3) return "Cloudy and calm. A light layer will do.";
  if (code <= 48) return "Foggy and grey. Stay wrapped up.";
  if (code <= 55) return "Light drizzle. Best to keep a coat nearby.";
  if (code <= 67) return "Wet and rainy. Coat and umbrella please.";
  if (code <= 77) return "Snowy and very cold. Wrap up warm.";
  if (code <= 82) return "Showery and changeable. A coat would help.";
  return "Stormy and wild. Best stay safe inside.";
}

function getWeatherIconTone(code: number): { color: string; bg: string; border: string } {
  if (code === 0) return { color: "#d97706", bg: "rgba(245,158,11,0.16)", border: "rgba(245,158,11,0.28)" };
  if (code <= 2) return { color: "#0284c7", bg: "rgba(14,165,233,0.14)", border: "rgba(14,165,233,0.24)" };
  if (code === 3) return { color: "#64748b", bg: "rgba(148,163,184,0.16)", border: "rgba(148,163,184,0.28)" };
  if (code <= 48) return { color: "#475569", bg: "rgba(148,163,184,0.18)", border: "rgba(100,116,139,0.22)" };
  if (code <= 67) return { color: "#2563eb", bg: "rgba(59,130,246,0.16)", border: "rgba(59,130,246,0.26)" };
  if (code <= 77) return { color: "#0891b2", bg: "rgba(34,211,238,0.16)", border: "rgba(34,211,238,0.28)" };
  return { color: "#7c3aed", bg: "rgba(168,85,247,0.16)", border: "rgba(168,85,247,0.28)" };
}

// --- TIME HELPERS ---
function getUKParts(d: Date) {
  const fmt = (unit: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", ...unit }).format(d);
  return {
    hours: parseInt(fmt({ hour: "2-digit", hour12: false })),
    minutes: parseInt(fmt({ minute: "2-digit" })),
    seconds: parseInt(fmt({ second: "2-digit" })),
    dateStr: new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d),
    isoDate: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(d),
    month: parseInt(fmt({ month: "numeric" })),
    ukDay: (() => { const w = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/London", weekday: "short" }).format(d); return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(w); })(),
  };
}

function getSeason(month: number): Season {
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

function pad2(n: number) { return String(n).padStart(2, "0"); }

function loadSettings(): Settings {
  try { const s = localStorage.getItem("mm_settings"); return s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : DEFAULT_SETTINGS; }
  catch { return DEFAULT_SETTINGS; }
}
function saveLocalSettings(s: Settings) { try { localStorage.setItem("mm_settings", JSON.stringify(s)); } catch {} }
function todayKey() { return getUKParts(new Date()).isoDate; }
function isDateInRange(isoDate: string, start: string, end: string) { return isoDate >= start && isoDate <= end; }
function daysUntil(isoDate: string): number {
  return Math.floor(Math.max(0, (new Date(isoDate).getTime() - Date.now()) / 86400000));
}

// --- SEASON ORB PARTICLES (CSS-only, no JS animation) ---
const ORB_ANIMS = [
  "mmOrb1 18s ease-in-out infinite",
  "mmOrb2 14s ease-in-out infinite",
  "mmOrb3 20s ease-in-out infinite",
  "mmOrb4 16s ease-in-out infinite",
];

const ORB_POSITIONS = [
  { top: "-15%", left: "-10%", size: 480 },
  { top: "-10%", right: "-12%", size: 400 },
  { bottom: "5%", left: "-8%", size: 360 },
  { bottom: "10%", right: "0%", size: 320 },
];

function SeasonParticles({ season, animMode }: { season: Season; animMode: string }) {
  const counts = { spring: 18, summer: 12, autumn: 16, winter: 22 };
  const particles = useMemo(() => {
    const count = counts[season];
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: `${(i * 7.31 + 3.5) % 100}%`,
      topStart: `${-15 - (i * 4.7) % 20}%`,
      size: 8 + (i * 2.9) % 18,
      duration: 9 + (i * 1.37) % 10,
      delay: (i * 0.73) % 9,
    }));
  }, [season]);

  if (animMode === "off") return null;

  const colours: Record<Season, string[]> = {
    spring: ["#f9a8d4", "#c084fc", "#86efac", "#fde68a", "#fbcfe8", "#ffffff", "#ddd6fe"],
    summer: ["#fcd34d", "#fbbf24", "#fde68a", "#fff9c4", "#fdba74", "#f97316"],
    autumn: ["#fb923c", "#f97316", "#fbbf24", "#ef4444", "#dc2626", "#fde68a", "#c2410c"],
    winter: ["#e0f2fe", "#bae6fd", "#f0f9ff", "#ffffff", "#ddd6fe", "#c7d2fe"],
  };

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 1 }}>
      {particles.map(p => {
        const col = colours[season][p.id % colours[season].length];
        const base: React.CSSProperties = { position: "absolute", left: p.left, top: p.topStart, pointerEvents: "none" };
        if (season === "spring") {
          return <div key={p.id} style={{ ...base, width: p.size + 4, height: p.size, borderRadius: "60% 40% 55% 45%", background: col, opacity: 0.7, animation: `mmPetal ${p.duration}s ${p.delay}s ease-in-out infinite` }} />;
        }
        if (season === "summer") {
          return <span key={p.id} style={{ ...base, fontSize: p.size + 8, color: col, opacity: 0.8, display: "block", textShadow: `0 0 8px ${col}`, animation: `mmSparkle ${p.duration}s ${p.delay}s ease-in-out infinite` }}>&#9733;</span>;
        }
        if (season === "autumn") {
          return <div key={p.id} style={{ ...base, width: p.size + 6, height: p.size, borderRadius: p.id % 2 === 0 ? "0% 60% 40% 80%" : "80% 20% 60% 40%", background: col, opacity: 0.8, animation: `mmLeaf ${p.duration}s ${p.delay}s ease-in-out infinite` }} />;
        }
        if (p.id % 3 === 0) {
          return <span key={p.id} style={{ ...base, fontSize: p.size * 0.8 + 6, color: col, opacity: 0.85, display: "block", animation: `mmSnow ${p.duration + 4}s ${p.delay}s linear infinite` }}>&#10052;</span>;
        }
        return <div key={p.id} style={{ ...base, width: p.size * 0.6 + 4, height: p.size * 0.6 + 4, borderRadius: "50%", background: col, opacity: 0.65, animation: `mmSnow ${p.duration + 3}s ${p.delay}s linear infinite` }} />;
      })}
    </div>
  );
}

// --- MAIN COMPONENT ---
export default function MorningMeeting() {
  const { classYear } = useHubSettings();
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [now, setNow] = useState(new Date());
  const [minuteKey, setMinuteKey] = useState(0);
  const greetingText = settings.greeting === DEFAULT_SETTINGS.greeting
    ? `Good morning, ${classYear}!`
    : settings.greeting;
  const [screenMode, setScreenMode] = useState<ScreenMode>(() => {
    const override = localStorage.getItem(`mm_mode_${todayKey()}`);
    if (override) return override as ScreenMode;
    const { hours, minutes } = getUKParts(new Date());
    const [sh, sm] = (loadSettings().switchTime || "09:15").split(":").map(Number);
    return (hours > sh || (hours === sh && minutes >= sm)) ? "meeting" : "walkin";
  });

  const [holidays, setHolidays] = useState<GCCEvent[]>([]);
  const [riddles, setRiddles] = useState<Riddle[]>([]);
  const [prompts, setPrompts] = useState<Record<string, DiscussionPrompt[]>>({});
  const [weather, setWeather] = useState<WeatherData | null>(() => {
    try { const c = localStorage.getItem("mm_weather_cache"); return c ? JSON.parse(c) : null; } catch { return null; }
  });

  const [todayRiddle, setTodayRiddle] = useState<Riddle | null>(null);
  const [hintShown, setHintShown] = useState(false);
  const [answerShown, setAnswerShown] = useState(false);
  const [confetti, setConfetti] = useState(false);

  const [selCategory, setSelCategory] = useState("community");
  const [selDifficulty, setSelDifficulty] = useState("Core");
  const [currentPrompt, setCurrentPrompt] = useState<DiscussionPrompt | null>(null);
  const [promptLocked, setPromptLocked] = useState(false);
  const [discussTimer, setDiscussTimer] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const DEFAULT_DONOW: DoNowItem[] = [
    { text: "Get your jotter and a sharp pencil", icon: "\u270f\ufe0f" },
    { text: "Read your independent reading book", icon: "\ud83d\udcd6" },
    { text: "Write today's date on a fresh page", icon: "\ud83d\udcc5" },
  ];
  const [doNowItems, setDoNowItems] = useState<DoNowItem[]>(() => {
    try {
      const d = localStorage.getItem(`mm_donow_${todayKey()}`);
      if (!d) return DEFAULT_DONOW;
      const parsed = JSON.parse(d);
      if (!Array.isArray(parsed)) return DEFAULT_DONOW;
      const normalized = parsed
        .map((it: { text?: unknown; icon?: unknown }) => ({ text: String(it?.text || "").trim(), icon: String(it?.icon || "\ud83d\udccb") }))
        .filter((it: DoNowItem) => it.text.length > 0);
      return normalized.length ? normalized : DEFAULT_DONOW;
    } catch { return DEFAULT_DONOW; }
  });
  const [doNowTitle, setDoNowTitle] = useState(() => {
    try { return localStorage.getItem("mm_donow_title") || "DO NOW"; } catch { return "DO NOW"; }
  });
  const [countdownFmt, setCountdownFmt] = useState<"words" | "clock">("words");
  const visibleDoNowItems = doNowItems.length ? doNowItems : DEFAULT_DONOW;

  const [kindness, setKindness] = useState(() => {
    try { return localStorage.getItem(`mm_kindness_${todayKey()}`) || ""; } catch { return ""; }
  });

  const [showCustomiser, setShowCustomiser] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinVerified, setPinVerified] = useState(false);
  const [customiserTab, setCustomiserTab] = useState("greeting");

  const [showCalendar, setShowCalendar] = useState(false);
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });

  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { hours, minutes, seconds, dateStr, month, ukDay } = getUKParts(now);
  const isWeekend = [0, 6].includes(ukDay);
  const weekendName = ukDay === 0 ? "Sunday" : "Saturday";
  const season = getSeason(month);
  const theme = SEASON_THEMES[season];
  const proj = settings.projectorMode;
  const calm = settings.animMode !== "full";

  const weatherInfo = weather ? getWeatherDesc(weather.code) : null;
  const TopBarWeatherIcon = weatherInfo?.icon;

  const todayISO = getUKParts(new Date()).isoDate;
  const todayEvent = useMemo<GCCEvent | null>(() => {
    if (!settings.useGccHolidays) return null;
    return holidays.find(e => isDateInRange(todayISO, e.dateStart, e.dateEnd)) || null;
  }, [holidays, todayISO, settings.useGccHolidays]);

  const nextHoliday = useMemo(() => {
    const future = holidays.filter(e => e.type === "holiday" && e.dateStart > todayISO);
    return future.length ? future[0] : null;
  }, [holidays, todayISO]);

  const nextEvents = useMemo(() => ({
    nextHol: holidays.filter(e => e.type === "holiday" && e.dateStart > todayISO)[0] || null,
    nextIn: holidays.filter(e => e.type === "inservice" && e.dateStart > todayISO)[0] || null,
    nextEnd: holidays.filter(e => (e.type === "termend" || e.type === "termstart") && e.dateStart > todayISO)[0] || null,
  }), [holidays, todayISO]);

  const [sh, sm] = (settings.switchTime || "09:15").split(":").map(Number);
  const totalSecNow = hours * 3600 + minutes * 60 + seconds;
  const totalSecSwitch = sh * 3600 + sm * 60;
  const secsUntil = totalSecSwitch - totalSecNow;

  function formatCountdown(secs: number, fmt: "words" | "clock"): string {
    if (fmt === "clock" || secs < 300) return `${pad2(Math.floor(secs / 60))}:${pad2(secs % 60)}`;
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    if (h > 0) return `${h} hr${h > 1 ? "s" : ""} ${m} min${m !== 1 ? "s" : ""}`;
    return `${m} min${m !== 1 ? "s" : ""}`;
  }

  const countdownDisplay = secsUntil > 0 ? formatCountdown(secsUntil, countdownFmt) : null;

  const [pinnedWord, setPinnedWord] = useState<string>(() => {
    try { return localStorage.getItem(`mm_word_${todayKey()}`) || ""; } catch { return ""; }
  });
  const [pinnedNum, setPinnedNum] = useState<number>(() => {
    try { const n = localStorage.getItem(`mm_num_${todayKey()}`); return n ? parseInt(n) : 0; } catch { return 0; }
  });

  const wordOfDay = useMemo(() => {
    if (pinnedWord) return pinnedWord;
    const seed = todayISO.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    return WORD_OF_DAY[seed % WORD_OF_DAY.length];
  }, [todayISO, pinnedWord]);

  const numOfDay = useMemo(() => {
    if (pinnedNum) return pinnedNum;
    const seed = todayISO.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    return NUMBER_OF_DAY[seed % NUMBER_OF_DAY.length];
  }, [todayISO, pinnedNum]);

  function shuffleWord() {
    const others = WORD_OF_DAY.filter(w => w !== wordOfDay);
    const next = others[Math.floor(Math.random() * others.length)];
    setPinnedWord(next);
    try { localStorage.setItem(`mm_word_${todayKey()}`, next); } catch {}
  }

  function shuffleNum() {
    const others = NUMBER_OF_DAY.filter(n => n !== numOfDay);
    const next = others[Math.floor(Math.random() * others.length)];
    setPinnedNum(next);
    try { localStorage.setItem(`mm_num_${todayKey()}`, String(next)); } catch {}
  }

  // Effects
  useEffect(() => {
    const id = setInterval(() => {
      const n = new Date();
      setNow(n);
      const { minutes: nm } = getUKParts(n);
      if (nm !== minutes) setMinuteKey(k => k + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [minutes]);

  useEffect(() => {
    if (!settings.autoSwitch || isWeekend) return;
    const shouldBeMeeting = hours > sh || (hours === sh && minutes >= sm);
    const override = localStorage.getItem(`mm_mode_${todayKey()}`);
    if (!override && shouldBeMeeting && screenMode === "walkin") setScreenMode("meeting");
  }, [hours, minutes, settings.autoSwitch, settings.switchTime, isWeekend]);

  useEffect(() => {
    fetch("/data/glasgowSchoolHolidays.json").then(r => r.json()).then(d => setHolidays(d.events || [])).catch(() => {});
    fetch("/data/riddles.jsonl").then(r => r.text()).then(t => {
      const parsed: Riddle[] = t.trim().split("\n").map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) as Riddle[];
      setRiddles(parsed);
    }).catch(() => {});
    fetch("/data/discussionPrompts.json").then(r => r.json()).then(d => setPrompts(d)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!riddles.length) return;
    const pinned = localStorage.getItem(`mm_riddle_${todayKey()}`);
    if (pinned) { try { setTodayRiddle(JSON.parse(pinned)); return; } catch {} }
    const filtered = settings.riddleDifficulty === "Any" ? riddles : riddles.filter(r => r.difficulty === settings.riddleDifficulty);
    const used: string[] = (() => { try { return JSON.parse(localStorage.getItem("mm_usedRiddles") || "[]"); } catch { return []; } })();
    const pool = filtered.filter(r => !used.includes(r.id));
    const src = pool.length ? pool : filtered;
    const seed = todayISO.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const riddle = src[seed % src.length];
    setTodayRiddle(riddle);
    try { localStorage.setItem("mm_usedRiddles", JSON.stringify([...used, riddle.id].slice(-14))); } catch {}
  }, [riddles, settings.riddleDifficulty]);

  useEffect(() => {
    if (promptLocked || !Object.keys(prompts).length) return;
    const pinned = localStorage.getItem(`mm_discussion_${todayKey()}`);
    if (pinned) { try { setCurrentPrompt(JSON.parse(pinned)); setPromptLocked(true); return; } catch {} }
    pickNewPrompt();
  }, [prompts, selCategory, selDifficulty]);

  function pickNewPrompt() {
    const pool = (prompts[selCategory] || []).filter(p => p.difficulty === selDifficulty);
    if (!pool.length) { setCurrentPrompt(null); return; }
    setCurrentPrompt(pool[Math.floor(Math.random() * pool.length)]);
  }

  useEffect(() => {
    const cached = weather;
    if (cached && Date.now() - cached.ts < 30 * 60 * 1000) return;
    fetch("https://api.open-meteo.com/v1/forecast?latitude=55.8617&longitude=-4.2583&current_weather=true&hourly=temperature_2m,weathercode&forecast_days=1&timezone=Europe%2FLondon")
      .then(r => r.json()).then(d => {
        const times: string[] = d.hourly?.time || [];
        const temps: number[] = d.hourly?.temperature_2m || [];
        const codes: number[] = d.hourly?.weathercode || [];
        const idxBreak = times.findIndex(t => t.endsWith("T10:00"));
        const idxLunch = times.findIndex(t => t.endsWith("T12:00"));
        const w: WeatherData = {
          temp: Math.round(d.current_weather.temperature),
          code: d.current_weather.weathercode,
          ts: Date.now(),
          breakTemp: idxBreak >= 0 ? Math.round(temps[idxBreak]) : undefined,
          breakCode: idxBreak >= 0 ? codes[idxBreak] : undefined,
          lunchTemp: idxLunch >= 0 ? Math.round(temps[idxLunch]) : undefined,
          lunchCode: idxLunch >= 0 ? codes[idxLunch] : undefined,
        };
        setWeather(w);
        try { localStorage.setItem("mm_weather_cache", JSON.stringify(w)); } catch {}
      }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    if (discussTimer <= 0) { setTimerRunning(false); return; }
    const id = setInterval(() => setDiscussTimer(t => t - 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning, discussTimer]);

  useEffect(() => { try { localStorage.setItem(`mm_donow_${todayKey()}`, JSON.stringify(doNowItems)); } catch {} }, [doNowItems]);
  useEffect(() => { try { localStorage.setItem(`mm_kindness_${todayKey()}`, kindness); } catch {} }, [kindness]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings(prev => { const next = { ...prev, ...patch }; saveLocalSettings(next); return next; });
  }, []);

  const setMode = (m: ScreenMode) => {
    setScreenMode(m);
    try { localStorage.setItem(`mm_mode_${todayKey()}`, m); } catch {}
  };

  const handlePinDigit = (d: string) => {
    const next = (pinInput + d).slice(-4);
    setPinInput(next);
    if (next === "1234") { setPinVerified(true); setPinInput(""); }
  };

  // Shared card style
  const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    background: theme.cardBg,
    border: `1.5px solid ${theme.cardBorder}`,
    borderRadius: 20,
    boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
    backdropFilter: "blur(12px)",
    ...extra,
  });

  const accentCard = (extra?: React.CSSProperties): React.CSSProperties => ({
    ...card(),
    borderLeft: `5px solid ${theme.accent}`,
    ...extra,
  });

  const ff = "'Fredoka One', cursive";

  // Weather sub-panels
  function WeatherCompact() {
    if (!weatherInfo || !weather) {
      return (
        <div style={{ ...card({ padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }) }}>
          <CloudSun size={28} color={theme.accent} />
          <span style={{ fontFamily: ff, fontSize: 16, color: theme.textColor }}>Loading Glasgow weather...</span>
        </div>
      );
    }
    const tone = getWeatherIconTone(weather.code);
    const CurrentIcon = weatherInfo.icon;
    const fcastPills = [
      weather.breakTemp !== undefined ? { label: "Break", time: "10:30", temp: weather.breakTemp, code: weather.breakCode!, SlotIcon: Coffee } : null,
      weather.lunchTemp !== undefined ? { label: "Lunch", time: "12:00", temp: weather.lunchTemp, code: weather.lunchCode!, SlotIcon: Utensils } : null,
    ].filter(Boolean) as { label: string; time: string; temp: number; code: number; SlotIcon: LucideIcon }[];

    return (
      <div style={{ ...card({ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }) }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 60, height: 60, borderRadius: 16, background: tone.bg, border: `1.5px solid ${tone.border}`, color: tone.color, flexShrink: 0 }}>
            <CurrentIcon size={34} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: ff, fontSize: "clamp(32px, 4vw, 52px)", color: theme.accent, lineHeight: 1, fontWeight: 900 }}>{weather.temp}&deg;C</div>
            <div style={{ fontFamily: ff, fontSize: "clamp(18px, 2vw, 26px)", color: theme.textColor, lineHeight: 1.3 }}>{weatherInfo.headline}</div>
          </div>
        </div>
        <div style={{ fontFamily: ff, fontSize: "clamp(16px, 1.8vw, 22px)", color: theme.accent, padding: "9px 12px", borderRadius: 12, background: `${theme.accent}12`, border: `1px solid ${theme.cardBorder}` }}>
          {getKidWeatherLine(weather.code, weather.temp)}
        </div>
        <div style={{ fontFamily: ff, fontSize: "clamp(14px, 1.4vw, 18px)", color: `${theme.textColor}77` }}>{getTempDesc(weather.temp)}</div>
        {fcastPills.length > 0 && (
          <div style={{ display: "flex", gap: 10 }}>
            {fcastPills.map(p => {
              const ft = getWeatherIconTone(p.code);
              const FIcon = getWeatherDesc(p.code).icon;
              return (
                <div key={p.label} style={{ flex: 1, display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 14, background: ft.bg, border: `1px solid ${ft.border}` }}>
                  <FIcon size={22} color={ft.color} />
                  <div>
                    <div style={{ fontFamily: ff, fontSize: "clamp(13px, 1.3vw, 17px)", color: `${theme.textColor}88` }}>{p.label} {p.time}</div>
                    <div style={{ fontFamily: ff, fontSize: "clamp(18px, 1.8vw, 24px)", color: ft.color, fontWeight: 800 }}>{p.temp}&deg;C</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div style={{ fontFamily: ff, fontSize: "clamp(13px, 1.2vw, 16px)", color: `${theme.textColor}44`, borderTop: `1px solid ${theme.cardBorder}`, paddingTop: 6 }}>Glasgow, Scotland</div>
      </div>
    );
  }

  function NextHolidayCompact() {
    if (!nextHoliday) return null;
    const days = daysUntil(nextHoliday.dateStart);
    const urgentColor = days <= 7 ? "#dc2626" : days <= 14 ? theme.accent : theme.textColor;
    return (
      <div style={{ ...card({ padding: "12px 16px", display: "flex", alignItems: "center", gap: 14 }) }}>
        <span style={{ fontSize: "clamp(32px, 3.5vw, 48px)", flexShrink: 0 }}>{nextHoliday.badge}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: ff, fontSize: "clamp(12px, 1.2vw, 16px)", color: `${theme.textColor}66`, textTransform: "uppercase", letterSpacing: 1.5 }}>Next holiday</div>
          <div style={{ fontFamily: ff, fontSize: "clamp(16px, 1.8vw, 24px)", color: theme.textColor, lineHeight: 1.2 }}>{nextHoliday.label}</div>
          <div style={{ fontFamily: ff, fontSize: "clamp(22px, 2.6vw, 36px)", color: urgentColor, marginTop: 4 }}>
            {days === 0 ? "Today!" : days === 1 ? "Tomorrow!" : `in ${days} days`}
          </div>
        </div>
      </div>
    );
  }

  // Embedded CSS — clean UTF-8, no garbling
  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Fredoka:wght@400;600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .mm-btn { transition: transform 0.15s, filter 0.15s; cursor: pointer; }
    .mm-btn:hover { transform: scale(1.05); filter: brightness(1.08); }
    .mm-btn:active { transform: scale(0.96); }
    @keyframes mmColon { 0%,100%{ opacity:1; } 50%{ opacity:0.18; } }
    @keyframes mmRainbow { 0%{ background-position:0% 50%; } 50%{ background-position:100% 50%; } 100%{ background-position:0% 50%; } }
    @keyframes mmHeaderStripe { 0%{ background-position:0% 50%; } 100%{ background-position:300% 50%; } }
    @keyframes mmOrb1 { 0%,100%{ transform:translate(0,0) scale(1); } 33%{ transform:translate(-40px,-60px) scale(1.1); } 66%{ transform:translate(30px,40px) scale(0.92); } }
    @keyframes mmOrb2 { 0%,100%{ transform:translate(0,0) scale(1); } 33%{ transform:translate(50px,30px) scale(1.08); } 66%{ transform:translate(-30px,-50px) scale(0.95); } }
    @keyframes mmOrb3 { 0%,100%{ transform:translate(0,0) scale(1); } 50%{ transform:translate(-20px,60px) scale(1.12); } }
    @keyframes mmOrb4 { 0%,100%{ transform:translate(0,0) scale(1); } 40%{ transform:translate(60px,-40px) scale(0.9); } 80%{ transform:translate(-20px,20px) scale(1.05); } }
    @keyframes mmPetal { 0%{ transform:translateY(0) rotate(0deg); opacity:0; } 8%{ opacity:0.78; } 100%{ transform:translateY(112vh) rotate(55deg) translateX(14px); opacity:0; } }
    @keyframes mmSparkle { 0%{ transform:translateY(116vh) scale(0.5) rotate(0deg); opacity:0; } 8%{ opacity:0.85; } 100%{ transform:translateY(-10vh) scale(0.7) rotate(340deg); opacity:0; } }
    @keyframes mmLeaf { 0%{ transform:translateY(-10px) rotate(0deg); opacity:0; } 8%{ opacity:0.82; } 100%{ transform:translateY(112vh) rotate(560deg) translateX(8px); opacity:0; } }
    @keyframes mmSnow { 0%{ transform:translateY(-16px) translateX(0); opacity:0; } 10%{ opacity:0.85; } 100%{ transform:translateY(114vh) translateX(12px); opacity:0; } }
    @keyframes mmLeafSpin { 0%{ transform:translateY(0) rotate(0deg); opacity:0; } 8%{ opacity:0.76; } 100%{ transform:translateY(112vh) rotate(540deg); opacity:0; } }
    @keyframes mmWordBounce { 0%,100%{ transform:scale(1); } 50%{ transform:scale(1.02); } }
    @keyframes mmConfetti { 0%{ transform:scale(0) rotate(0deg); opacity:1; } 100%{ transform:scale(1.5) rotate(360deg); opacity:0; } }
    .mm-clock-rainbow {
      background: linear-gradient(90deg, #fde68a, #f9a8d4, #a5b4fc, #6ee7b7, #fde68a);
      background-size: 300% 100%;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: mmRainbow 5s ease infinite;
    }
    .mm-header-stripe {
      height: 3px;
      background: linear-gradient(90deg, #7c3aed, #db2777, #d97706, #0d9488, #6366f1, #a855f7, #7c3aed);
      background-size: 280% 100%;
      animation: mmHeaderStripe 6s linear infinite;
    }
    input, textarea { outline: none; }
  `;

  // The main render
  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <style>{CSS}</style>

      {/* Background: vivid conic gradient */}
      <div style={{ position: "absolute", inset: 0, background: theme.bg, zIndex: 0 }} />

      {/* Floating orbs */}
      {!calm && (
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
          {theme.orbs.map((color, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                width: ORB_POSITIONS[i].size,
                height: ORB_POSITIONS[i].size,
                borderRadius: "50%",
                background: `radial-gradient(circle, ${color}, transparent 70%)`,
                filter: "blur(48px)",
                animation: ORB_ANIMS[i],
                ...(ORB_POSITIONS[i] as Record<string, unknown>),
              }}
            />
          ))}
        </div>
      )}

      {/* Season particles */}
      {!calm && <SeasonParticles season={season} animMode={settings.animMode} />}

      {/* === HEADER BAR === */}
      <div style={{
        position: "relative", zIndex: 10, flexShrink: 0,
        background: "#1e0a3c",
        boxShadow: "0 4px 32px rgba(0,0,0,0.4)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: proj ? "4px 12px" : "8px 16px" }}>
          <Link href="/">
            <button className="mm-btn" style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 14px", borderRadius: 20, border: "1.5px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.1)", color: "#fff", fontFamily: ff, fontSize: 14 }}>
              <ArrowLeft size={14} /> Hub
            </button>
          </Link>

          {/* Clock in header for meeting mode */}
          {screenMode === "meeting" && !proj && (
            <div style={{ fontFamily: ff, fontSize: 22, color: "#fff", letterSpacing: 2 }}>
              {pad2(hours)}<span style={{ animation: "mmColon 2s ease-in-out infinite", display: "inline-block", color: theme.accent }}>:</span>{pad2(minutes)}
            </div>
          )}

          {/* Date pill */}
          {!proj && (
            <div style={{ padding: "4px 12px", borderRadius: 20, background: "rgba(255,255,255,0.1)", border: "1.5px solid rgba(255,255,255,0.18)", fontFamily: ff, fontSize: 13, color: "rgba(255,255,255,0.85)" }}>
              {dateStr}
            </div>
          )}

          {/* Weather pill */}
          {!proj && weatherInfo && weather && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 12px", borderRadius: 20, background: "rgba(255,255,255,0.1)", border: "1.5px solid rgba(255,255,255,0.18)", fontFamily: ff, fontSize: 13, color: "#fff" }}>
              {TopBarWeatherIcon && <TopBarWeatherIcon size={14} />}
              Glasgow {weather.temp}&deg;C
            </div>
          )}

          {/* Event pill */}
          {!proj && todayEvent && (
            <div style={{ padding: "4px 12px", borderRadius: 20, background: "rgba(255,255,255,0.12)", border: "1.5px solid rgba(255,255,255,0.22)", fontFamily: ff, fontSize: 13, color: "#e9d5ff" }}>
              {todayEvent.badge} {todayEvent.label}
            </div>
          )}

          <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
            {screenMode === "meeting"
              ? <button className="mm-btn" onClick={() => setMode("walkin")} style={{ padding: "5px 14px", borderRadius: 20, border: "1.5px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.1)", color: "#fff", fontFamily: ff, fontSize: 13 }}>Walk-In</button>
              : <button className="mm-btn" onClick={() => setMode("meeting")} style={{ padding: "5px 14px", borderRadius: 20, border: `1.5px solid ${theme.accent}`, background: `${theme.accent}30`, color: "#fff", fontFamily: ff, fontSize: 13 }}>Start Meeting</button>
            }
            <button className="mm-btn" onClick={() => updateSettings({ projectorMode: !proj })} style={{ padding: "5px 14px", borderRadius: 20, border: `1.5px solid ${proj ? theme.accent : "rgba(255,255,255,0.2)"}`, background: proj ? `${theme.accent}30` : "rgba(255,255,255,0.1)", color: "#fff", fontFamily: ff, fontSize: 13 }}>
              {proj ? "Projector: On" : "Projector"}
            </button>
            <button className="mm-btn" data-testid="btn-settings" onClick={() => { setShowCustomiser(true); setPinVerified(false); setPinInput(""); }} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, borderRadius: "50%", border: "1.5px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.1)", color: "#fff" }}>
              <Settings size={16} />
            </button>
          </div>
        </div>
        <div className="mm-header-stripe" />
      </div>

      {/* === WEEKEND MODE === */}
      {screenMode === "walkin" && isWeekend && (
        <div style={{ flex: 1, position: "relative", zIndex: 5, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: "16px 5vw" }}>
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} style={{ textAlign: "center" }}>
            <div style={{ fontFamily: ff, fontSize: proj ? 90 : "clamp(56px, 7vw, 80px)", color: "#fff", lineHeight: 1.1, textShadow: "0 4px 24px rgba(0,0,0,0.3)" }}>
              {weekendName === "Sunday" ? "\u{1F31E}" : "\u{1F389}"} It&apos;s {weekendName}!
            </div>
            <div style={{ fontFamily: ff, fontSize: proj ? 44 : "clamp(30px, 3.5vw, 44px)", color: "rgba(255,255,255,0.85)", marginTop: 8 }}>No school today!</div>
          </motion.div>
          <motion.div key={minuteKey} initial={calm ? {} : { scale: 1.04, opacity: 0.8 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4 }}
            style={{ fontFamily: ff, fontSize: proj ? 160 : 130, color: "#fff", lineHeight: 1, letterSpacing: 4, textShadow: `0 2px 40px ${theme.accent}66` }}>
            <span className="mm-clock-rainbow">{pad2(hours)}</span>
            <span style={{ animation: "mmColon 2s ease-in-out infinite", display: "inline-block", color: "rgba(255,255,255,0.5)" }}>:</span>
            <span className="mm-clock-rainbow">{pad2(minutes)}</span>
          </motion.div>
          <div style={{ fontFamily: ff, fontSize: proj ? 44 : "clamp(28px, 3.2vw, 44px)", color: "rgba(255,255,255,0.85)" }}>{dateStr}</div>
          <div style={{ width: "100%", maxWidth: "min(900px, 90vw)", display: "flex", flexDirection: "column", gap: 14 }}>
            <WeatherCompact />
            {nextHoliday && <NextHolidayCompact />}
          </div>
        </div>
      )}

      {/* === WALK-IN MODE === */}
      {screenMode === "walkin" && !isWeekend && (
        <div style={{ flex: 1, minHeight: 0, position: "relative", zIndex: 5, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Giant clock block */}
          <div style={{ flex: "0 0 auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, padding: `${proj ? 4 : 6}px 20px 2px`, cursor: "pointer" }}
            onMouseDown={() => { longPressTimer.current = setTimeout(() => { setShowCustomiser(true); setPinVerified(false); }, 700); }}
            onMouseUp={() => { if (longPressTimer.current) clearTimeout(longPressTimer.current); }}
          >
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
              style={{ fontFamily: ff, fontSize: proj ? 40 : 32, color: "rgba(255,255,255,0.85)", textAlign: "center", textShadow: "0 2px 12px rgba(0,0,0,0.2)" }}>
              {dateStr}
            </motion.div>

            <motion.div key={minuteKey} initial={calm ? {} : { scale: 1.05, opacity: 0.8 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4, ease: "easeOut" }}
              style={{ display: "flex", alignItems: "flex-end", gap: 0, lineHeight: 0.9, letterSpacing: 4 }}>
              <span className="mm-clock-rainbow" style={{ fontFamily: ff, fontSize: proj ? 175 : 148 }}>{pad2(hours)}</span>
              <span style={{ fontFamily: ff, animation: "mmColon 2s ease-in-out infinite", display: "inline-block", color: "rgba(255,255,255,0.4)", fontSize: proj ? 150 : 124, marginBottom: 8 }}>:</span>
              <span className="mm-clock-rainbow" style={{ fontFamily: ff, fontSize: proj ? 175 : 148 }}>{pad2(minutes)}</span>
              {!proj && (
                <>
                  <span style={{ fontFamily: ff, color: "rgba(255,255,255,0.25)", fontSize: 52, marginBottom: 10, marginLeft: 6 }}>:</span>
                  <span style={{ fontFamily: ff, color: "rgba(255,255,255,0.25)", fontSize: 52, marginBottom: 10 }}>{pad2(seconds)}</span>
                </>
              )}
            </motion.div>

            <div style={{ fontFamily: ff, fontSize: proj ? 22 : 20, color: "rgba(255,255,255,0.9)", textAlign: "center", textShadow: "0 1px 8px rgba(0,0,0,0.2)" }}>
              {greetingText}
            </div>
          </div>

          {/* Bottom 2-column row */}
          <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 10, padding: "6px 12px 10px", overflow: "hidden" }}>

            {/* DO NOW */}
            <div style={{ flex: "0 0 52%", minHeight: 0, ...accentCard({ display: "flex", flexDirection: "column", gap: 8, padding: "14px 18px" }) }}>
              <div style={{ fontFamily: ff, fontSize: proj ? 32 : "clamp(26px, 2.5vw, 36px)", color: theme.textColor, flexShrink: 0 }}>{doNowTitle}</div>
              <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 8, overflow: "hidden", justifyContent: "center" }}>
                {visibleDoNowItems.map((item, i) => (
                  <div key={i} data-testid={`donow-item-${i}`}
                    style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", borderRadius: 16, minHeight: "clamp(72px, 8vh, 100px)", background: `${theme.accent}0e`, border: `1.5px solid ${theme.cardBorder}`, borderLeft: `5px solid ${theme.accent}` }}>
                    <span style={{ fontSize: proj ? 42 : "clamp(36px, 3.5vw, 50px)", flexShrink: 0, lineHeight: 1 }}>{item.icon || "\ud83d\udccb"}</span>
                    <span style={{ fontFamily: ff, fontSize: proj ? 30 : "clamp(26px, 2.8vw, 38px)", color: theme.textColor, lineHeight: 1.25 }}>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT: Weather + Holiday + Countdown */}
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: 8, overflow: "hidden" }}>
              <div style={{ flex: "0 0 auto" }}><WeatherCompact /></div>
              {nextHoliday && <div style={{ flex: "0 0 auto" }}><NextHolidayCompact /></div>}

              {/* Countdown */}
              <div style={{ flex: 1, ...card({ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: "12px 16px" }) }}>
                {countdownDisplay ? (
                  <>
                    <div style={{ fontFamily: ff, fontSize: "clamp(14px, 1.4vw, 18px)", color: `${theme.textColor}66`, textTransform: "uppercase", letterSpacing: 2 }}>Morning Meeting starts in</div>
                    <div style={{ fontFamily: ff, fontSize: proj ? 60 : "clamp(48px, 5vw, 72px)", color: theme.accent, lineHeight: 1.1, textAlign: "center" }}>{countdownDisplay}</div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <button className="mm-btn" onClick={() => setMode("meeting")} style={{ padding: "6px 16px", borderRadius: 20, border: `1.5px solid ${theme.accent}`, background: `${theme.accent}18`, color: theme.accent, fontFamily: ff, fontSize: 13 }}>Start now</button>
                      <button className="mm-btn" title="Toggle format" onClick={() => setCountdownFmt(f => f === "words" ? "clock" : "words")} style={{ padding: "5px 10px", borderRadius: 20, border: `1.5px solid ${theme.cardBorder}`, background: theme.cardBg, color: `${theme.textColor}77`, fontFamily: ff, fontSize: 12 }}>
                        {countdownFmt === "words" ? "Clock" : "Words"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontFamily: ff, fontSize: 18, color: theme.accent }}>Morning Meeting time!</div>
                    <button className="mm-btn" onClick={() => setMode("meeting")} style={{ marginTop: 8, padding: "7px 20px", borderRadius: 20, border: `2px solid ${theme.accent}`, background: `${theme.accent}18`, color: theme.accent, fontFamily: ff, fontSize: 14 }}>Go to Meeting</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === MEETING MODE === */}
      {screenMode === "meeting" && (
        <div style={{ flex: 1, minHeight: 0, position: "relative", zIndex: 5, display: "flex", flexDirection: "column", overflow: "hidden", padding: "8px 12px 6px", gap: 8 }}>

          {/* Main grid */}
          <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, overflow: "hidden" }}>

            {/* LEFT: Discussion */}
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}
              style={{ ...accentCard({ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }) }}>
              <div style={{ fontFamily: ff, fontSize: 20, color: theme.textColor, flexShrink: 0 }}>Discussion</div>

              {/* Category chips */}
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap", flexShrink: 0 }}>
                {CATEGORIES.map(c => (
                  <button key={c} className="mm-btn" onClick={() => { if (!promptLocked) setSelCategory(c); }}
                    style={{ padding: "4px 10px", borderRadius: 20, border: `2px solid ${selCategory === c ? theme.accent : theme.cardBorder}`, background: selCategory === c ? `${theme.accent}22` : theme.cardBg, color: selCategory === c ? theme.accent : theme.textColor, fontFamily: ff, fontSize: 12 }}>
                    {CAT_LABELS[c]}
                  </button>
                ))}
              </div>

              {/* Difficulty */}
              <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                {DIFFICULTIES.map(d => (
                  <button key={d} className="mm-btn" onClick={() => { if (!promptLocked) setSelDifficulty(d); }}
                    style={{ flex: 1, padding: "5px 8px", borderRadius: 16, border: `2px solid ${selDifficulty === d ? theme.textColor : theme.cardBorder}`, background: selDifficulty === d ? `${theme.textColor}15` : theme.cardBg, color: selDifficulty === d ? theme.textColor : `${theme.textColor}66`, fontFamily: ff, fontSize: 13, textAlign: "center" }}>
                    {d === "Support" ? "\ud83d\udfe2" : d === "Core" ? "\ud83d\udfe1" : "\ud83d\udd34"} {d}
                  </button>
                ))}
              </div>

              {/* Prompt */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 10, overflow: "hidden" }}>
                <AnimatePresence mode="wait">
                  {currentPrompt ? (
                    <motion.div key={currentPrompt.prompt} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.28 }}
                      style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div style={{ fontFamily: ff, fontSize: proj ? 30 : "clamp(22px, 2.2vw, 32px)", color: theme.textColor, lineHeight: 1.4 }}>{currentPrompt.prompt}</div>
                      <div style={{ fontFamily: ff, fontSize: proj ? 22 : "clamp(16px, 1.6vw, 22px)", color: theme.accent, fontStyle: "italic", lineHeight: 1.35 }}>{currentPrompt.followUp}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {currentPrompt.stems.map((s, i) => (
                          <span key={i} style={{ padding: "5px 12px", borderRadius: 12, background: `${theme.accent}15`, border: `1.5px solid ${theme.accent}44`, fontFamily: ff, fontSize: "clamp(14px, 1.4vw, 18px)", color: theme.accent }}>{s}</span>
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    <div style={{ fontFamily: ff, fontSize: 15, color: `${theme.textColor}55`, textAlign: "center" }}>No prompts — try a different filter</div>
                  )}
                </AnimatePresence>
              </div>

              {/* Discussion timer */}
              {discussTimer > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 12px", borderRadius: 12, background: `${theme.accent}12`, border: `1.5px solid ${theme.accent}44`, flexShrink: 0 }}>
                  <Timer size={16} color={discussTimer < 30 ? "#dc2626" : theme.accent} />
                  <span style={{ fontFamily: ff, fontSize: 22, color: discussTimer < 30 ? "#dc2626" : theme.accent }}>{pad2(Math.floor(discussTimer / 60))}:{pad2(discussTimer % 60)}</span>
                  <button className="mm-btn" onClick={() => setTimerRunning(r => !r)} style={{ padding: "3px 10px", borderRadius: 10, border: `1.5px solid ${theme.cardBorder}`, background: theme.cardBg, color: theme.textColor, fontFamily: ff, fontSize: 13 }}>{timerRunning ? "Pause" : "Play"}</button>
                </div>
              )}

              <div style={{ display: "flex", gap: 6, flexShrink: 0, flexWrap: "wrap" }}>
                <button className="mm-btn" onClick={() => { setPromptLocked(false); pickNewPrompt(); }}
                  style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "7px 10px", borderRadius: 14, border: `2px solid ${theme.accent}`, background: `${theme.accent}15`, color: theme.accent, fontFamily: ff, fontSize: 14 }}>
                  <RefreshCw size={14} /> New
                </button>
                <button className="mm-btn" onClick={() => { if (currentPrompt) { setPromptLocked(!promptLocked); try { promptLocked ? localStorage.removeItem(`mm_discussion_${todayKey()}`) : localStorage.setItem(`mm_discussion_${todayKey()}`, JSON.stringify(currentPrompt)); } catch {} } }}
                  style={{ padding: "7px 12px", borderRadius: 14, border: `2px solid ${theme.cardBorder}`, background: promptLocked ? `${theme.accent}12` : theme.cardBg, color: promptLocked ? theme.accent : theme.textColor, fontFamily: ff, fontSize: 14, display: "inline-flex", alignItems: "center", gap: 6 }}>
                  {promptLocked ? <><Lock size={14} /> Locked</> : <><Unlock size={14} /> Keep</>}
                </button>
                <button className="mm-btn" onClick={() => { setDiscussTimer(120); setTimerRunning(true); }}
                  style={{ padding: "7px 12px", borderRadius: 14, border: `1.5px solid ${theme.cardBorder}`, background: theme.cardBg, color: `${theme.textColor}88`, fontFamily: ff, fontSize: 13, display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Timer size={13} /> 2 min
                </button>
              </div>
            </motion.div>

            {/* RIGHT: Weather + Riddle + Holiday + Calendar */}
            <div style={{ display: "flex", flexDirection: "column", gap: 8, overflow: "hidden", minHeight: 0 }}>

              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} style={{ flexShrink: 0 }}>
                <WeatherCompact />
              </motion.div>

              {/* Riddle */}
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
                style={{ ...card({ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 8, flex: 1, overflow: "hidden" }) }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  <span style={{ fontFamily: ff, fontSize: 18, color: theme.textColor }}>Riddle of the Day</span>
                  {todayRiddle && (
                    <span style={{ marginLeft: "auto", padding: "3px 10px", borderRadius: 10, background: `${theme.accent}18`, border: `1.5px solid ${theme.accent}44`, fontFamily: ff, fontSize: 12, color: theme.accent }}>
                      {todayRiddle.difficulty}
                    </span>
                  )}
                </div>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 8, overflow: "hidden" }}>
                  {todayRiddle ? (
                    <>
                      <div style={{ fontFamily: ff, fontSize: proj ? 26 : "clamp(20px, 2vw, 28px)", color: theme.textColor, lineHeight: 1.4 }}>&ldquo;{todayRiddle.riddle}&rdquo;</div>
                      <AnimatePresence>
                        {hintShown && (
                          <motion.div key="hint" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                            style={{ fontFamily: ff, fontSize: 14, color: "#92400e", fontStyle: "italic", padding: "6px 10px", borderRadius: 10, background: "#fffbeb", border: "1px solid #fde68a" }}>
                            Hint: {todayRiddle.hint}
                          </motion.div>
                        )}
                        {answerShown && (
                          <motion.div key="answer" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 320, damping: 22 }}
                            style={{ fontFamily: ff, fontSize: proj ? 26 : "clamp(20px, 2vw, 28px)", color: "#166534", padding: "10px 16px", borderRadius: 14, background: "#dcfce7", border: "2px solid #86efac", position: "relative" }}>
                            {todayRiddle.answer}
                            {confetti && ["✨", "⭐", "🌟"].map((e, i) => (
                              <span key={i} style={{ position: "absolute", fontSize: 20, top: -12, left: `${15 + i * 25}%`, animation: `mmConfetti 0.7s ease-out ${i * 0.1}s forwards`, pointerEvents: "none" }}>{e}</span>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : <div style={{ fontFamily: ff, fontSize: 14, color: `${theme.textColor}44`, textAlign: "center" }}>Loading riddle...</div>}
                </div>
                <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
                  <button className="mm-btn" onClick={() => setHintShown(h => !h)} style={{ flex: 1, padding: "6px 8px", borderRadius: 12, border: "2px solid #fde68a", background: "#fffbeb", color: "#92400e", fontFamily: ff, fontSize: 13 }}>
                    {hintShown ? "Hide" : "Hint"}
                  </button>
                  <button className="mm-btn" onClick={() => { setAnswerShown(a => !a); if (!answerShown) { setConfetti(true); setTimeout(() => setConfetti(false), 1000); } }} style={{ flex: 1, padding: "6px 8px", borderRadius: 12, border: "2px solid #86efac", background: "#f0fdf4", color: "#166534", fontFamily: ff, fontSize: 13 }}>
                    {answerShown ? "Hide" : "Reveal"}
                  </button>
                  <button className="mm-btn" onClick={() => { setHintShown(false); setAnswerShown(false); const p = settings.riddleDifficulty === "Any" ? riddles : riddles.filter(r => r.difficulty === settings.riddleDifficulty); setTodayRiddle(p[Math.floor(Math.random() * p.length)]); try { localStorage.removeItem(`mm_riddle_${todayKey()}`); } catch {} }}
                    style={{ padding: "6px 10px", borderRadius: 12, border: `1.5px solid ${theme.cardBorder}`, background: theme.cardBg, color: `${theme.textColor}88`, fontFamily: ff, fontSize: 13, display: "inline-flex", alignItems: "center" }}>
                    <Shuffle size={14} />
                  </button>
                </div>
              </motion.div>

              {nextHoliday && (
                <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} style={{ flexShrink: 0 }}>
                  <NextHolidayCompact />
                </motion.div>
              )}

              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} style={{ flexShrink: 0 }}>
                <button className="mm-btn" onClick={() => setShowCalendar(true)}
                  style={{ width: "100%", padding: "8px", borderRadius: 14, border: `1.5px solid ${theme.cardBorder}`, background: theme.cardBg, color: theme.textColor, fontFamily: ff, fontSize: 13 }}>
                  View GCC School Calendar
                </button>
              </motion.div>
            </div>
          </div>

          {/* Word / Number bottom bar */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            style={{ flexShrink: 0, height: "clamp(108px, 12vh, 140px)", overflow: "hidden", ...card({ padding: "8px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }) }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, flexShrink: 0 }}>
              <button className="mm-btn" onClick={() => updateSettings({ wordOrNumber: "word" })} style={{ padding: "3px 10px", borderRadius: 20, border: `2px solid ${settings.wordOrNumber === "word" ? theme.accent : theme.cardBorder}`, background: settings.wordOrNumber === "word" ? `${theme.accent}20` : theme.cardBg, color: settings.wordOrNumber === "word" ? theme.accent : theme.textColor, fontFamily: ff, fontSize: 12 }}>Word</button>
              <button className="mm-btn" onClick={() => updateSettings({ wordOrNumber: "number" })} style={{ padding: "3px 10px", borderRadius: 20, border: `2px solid ${settings.wordOrNumber === "number" ? theme.accent : theme.cardBorder}`, background: settings.wordOrNumber === "number" ? `${theme.accent}20` : theme.cardBg, color: settings.wordOrNumber === "number" ? theme.accent : theme.textColor, fontFamily: ff, fontSize: 12 }}>Number</button>
            </div>

            {settings.wordOrNumber === "word" ? (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, lineHeight: 1 }}>
                <div style={{ textAlign: "center", animation: calm ? "none" : "mmWordBounce 4s ease-in-out infinite" }}>
                  <div style={{ fontFamily: ff, fontSize: proj ? 96 : "clamp(64px, 7vw, 96px)", color: theme.accent, letterSpacing: 4, lineHeight: 1 }}>{wordOfDay}</div>
                  <div style={{ fontFamily: ff, fontSize: 12, color: `${theme.textColor}55` }}>Word of the Day</div>
                </div>
                <button className="mm-btn" onClick={shuffleWord} title="Pick a different word"
                  style={{ flexShrink: 0, width: 42, height: 42, borderRadius: "50%", border: `2px solid ${theme.accent}`, background: `${theme.accent}18`, color: theme.accent, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <Shuffle size={18} />
                </button>
              </div>
            ) : (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, lineHeight: 1 }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontFamily: ff, fontSize: proj ? 96 : "clamp(64px, 7vw, 96px)", color: theme.accent, lineHeight: 1 }}>{numOfDay.toLocaleString()}</div>
                  <div style={{ fontFamily: ff, fontSize: 12, color: `${theme.textColor}55` }}>Number of the Day — what do you know about it?</div>
                </div>
                <button className="mm-btn" onClick={shuffleNum} title="Pick a different number"
                  style={{ flexShrink: 0, width: 42, height: 42, borderRadius: "50%", border: `2px solid ${theme.accent}`, background: `${theme.accent}18`, color: theme.accent, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <Shuffle size={18} />
                </button>
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 190, flexShrink: 0 }}>
              <span style={{ fontSize: 22 }}>&#x1F49B;</span>
              <input value={kindness} onChange={e => setKindness(e.target.value)} placeholder="Kind words today..." style={{ flex: 1, border: "none", borderBottom: `2px solid ${theme.cardBorder}`, padding: "4px 6px", fontSize: 14, background: "transparent", color: theme.textColor, fontFamily: ff }} />
            </div>
          </motion.div>
        </div>
      )}

      {/* === CALENDAR MODAL === */}
      <AnimatePresence>
        {showCalendar && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCalendar(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 8888, padding: 16 }}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              style={{ background: "white", border: `2px solid ${theme.cardBorder}`, borderRadius: 24, width: "min(620px, 94vw)", maxHeight: "88vh", overflow: "auto", padding: 22 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <div style={{ fontFamily: ff, fontSize: 20, color: "#0f172a" }}>GCC School Calendar</div>
                <button className="mm-btn" onClick={() => setShowCalendar(false)} style={{ padding: "4px 12px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#f8fafc", color: "#0f172a", fontFamily: ff, fontSize: 14 }}>Close</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
                {[nextEvents.nextHol, nextEvents.nextIn, nextEvents.nextEnd].filter(Boolean).map((ev, i) => ev && (
                  <div key={i} style={{ padding: "10px 12px", borderRadius: 14, background: "#f8fafc", border: "1.5px solid #e2e8f0" }}>
                    <div style={{ fontFamily: ff, fontSize: 14, color: "#0f172a" }}>{ev.badge} {ev.label.slice(0, 28)}</div>
                    <div style={{ fontFamily: ff, fontSize: 13, color: theme.accent, marginTop: 3 }}>in {daysUntil(ev.dateStart)} day{daysUntil(ev.dateStart) === 1 ? "" : "s"}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <button className="mm-btn" onClick={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={{ padding: "5px 14px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#f8fafc", color: "#0f172a", fontFamily: ff, fontSize: 14 }}>&#9664;</button>
                <div style={{ fontFamily: ff, fontSize: 18, color: "#0f172a" }}>{calMonth.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</div>
                <button className="mm-btn" onClick={() => setCalMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))} style={{ padding: "5px 14px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#f8fafc", color: "#0f172a", fontFamily: ff, fontSize: 14 }}>&#9654;</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 3 }}>
                {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(d => (
                  <div key={d} style={{ fontFamily: ff, fontSize: 11, color: "#94a3b8", textAlign: "center", padding: "4px 0" }}>{d}</div>
                ))}
                {(() => {
                  const year = calMonth.getFullYear(), mon = calMonth.getMonth();
                  const firstDay = (new Date(year, mon, 1).getDay() + 6) % 7;
                  const days = new Date(year, mon + 1, 0).getDate();
                  const cells: React.ReactNode[] = [];
                  for (let i = 0; i < firstDay; i++) cells.push(<div key={`e${i}`} />);
                  for (let d = 1; d <= days; d++) {
                    const iso = `${year}-${pad2(mon + 1)}-${pad2(d)}`;
                    const ev = holidays.find(e => isDateInRange(iso, e.dateStart, e.dateEnd));
                    const isToday = iso === todayISO;
                    cells.push(
                      <div key={d} title={ev ? `${ev.badge} ${ev.label}` : ""} style={{ aspectRatio: "1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: 8, fontSize: 12, fontFamily: ff, cursor: ev ? "help" : "default",
                        background: isToday ? theme.accent : ev?.type === "holiday" ? "#fee2e2" : ev?.type === "inservice" ? "#dbeafe" : ev?.type === "termend" || ev?.type === "termstart" ? "#fef3c7" : "transparent",
                        border: `2px solid ${isToday ? theme.accent : ev ? "#e2e8f0" : "transparent"}`,
                        color: isToday ? "white" : "#0f172a" }}>
                        <span>{d}</span>
                        {ev && <span style={{ fontSize: 8 }}>{ev.badge}</span>}
                      </div>
                    );
                  }
                  return cells;
                })()}
              </div>
              <div style={{ display: "flex", gap: 14, marginTop: 14, flexWrap: "wrap" }}>
                {[["#fee2e2", "Holiday"], ["#dbeafe", "In-service"], ["#fef3c7", "Term start/end"]].map(([c, l]) => (
                  <div key={l} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 14, height: 14, borderRadius: 4, background: c, border: "1px solid #e2e8f0" }} />
                    <span style={{ fontFamily: ff, fontSize: 12, color: "#94a3b8" }}>{l}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === TEACHER CUSTOMISER === */}
      <AnimatePresence>
        {showCustomiser && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCustomiser(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999 }}>
            <motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 35 }}
              onClick={e => e.stopPropagation()}
              style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: "min(380px,90vw)", background: "#ffffff", borderLeft: "2px solid #e2e8f0", display: "flex", flexDirection: "column", overflow: "hidden" }}>

              <div style={{ padding: "16px 18px", borderBottom: "1px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
                <div style={{ fontFamily: ff, fontSize: 18, color: "#0f172a" }}>Teacher Settings</div>
                <button className="mm-btn" onClick={() => setShowCustomiser(false)} style={{ padding: "4px 12px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#f8fafc", color: "#0f172a", fontFamily: ff, fontSize: 14 }}>Close</button>
              </div>

              {!pinVerified ? (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, padding: 24 }}>
                  <div style={{ fontFamily: ff, fontSize: 20, color: "#0f172a", textAlign: "center" }}>Enter Teacher PIN</div>
                  <div style={{ display: "flex", gap: 10 }}>
                    {[0, 1, 2, 3].map(i => <div key={i} style={{ width: 18, height: 18, borderRadius: "50%", background: pinInput.length > i ? theme.accent : "#e2e8f0" }} />)}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9", "Del", "0", "OK"].map(d => (
                      <button key={d} className="mm-btn" onClick={() => { if (d === "Del") setPinInput(p => p.slice(0, -1)); else if (d !== "OK") handlePinDigit(d); }}
                        style={{ padding: "14px", borderRadius: 14, border: "2px solid #e2e8f0", background: "#f8fafc", color: "#0f172a", fontFamily: ff, fontSize: 22, cursor: "pointer" }}>{d}</button>
                    ))}
                  </div>
                  <div style={{ fontFamily: ff, fontSize: 13, color: "#94a3b8" }}>PIN: 1234</div>
                </div>
              ) : (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                  <div style={{ display: "flex", gap: 4, padding: "8px 12px", flexWrap: "wrap", borderBottom: "1px solid #f1f5f9", flexShrink: 0 }}>
                    {["greeting", "switch", "donow", "riddle", "holidays", "anim"].map(t => (
                      <button key={t} className="mm-btn" onClick={() => setCustomiserTab(t)}
                        style={{ padding: "4px 12px", borderRadius: 20, border: `1.5px solid ${customiserTab === t ? theme.accent : "#e2e8f0"}`, background: customiserTab === t ? `${theme.accent}18` : "#f8fafc", color: customiserTab === t ? theme.accent : "#64748b", fontFamily: ff, fontSize: 12 }}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </button>
                    ))}
                  </div>
                  <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                    {customiserTab === "greeting" && (
                      <>
                        <CLabel>Greeting text</CLabel>
                        <input value={greetingText} onChange={e => updateSettings({ greeting: e.target.value })} style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#f8fafc", color: "#0f172a", fontFamily: ff, fontSize: 14 }} />
                      </>
                    )}
                    {customiserTab === "switch" && (
                      <>
                        <CLabel>Auto-switch to Meeting</CLabel>
                        <div style={{ display: "flex", gap: 6 }}>
                          <CBtn active={settings.autoSwitch} onClick={() => updateSettings({ autoSwitch: true })} accent="#22c55e">ON</CBtn>
                          <CBtn active={!settings.autoSwitch} onClick={() => updateSettings({ autoSwitch: false })} accent="#ef4444">OFF</CBtn>
                        </div>
                        <CLabel>Switch time</CLabel>
                        <input type="time" value={settings.switchTime} onChange={e => updateSettings({ switchTime: e.target.value })} style={{ padding: "8px 12px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#f8fafc", color: "#0f172a", fontFamily: ff, fontSize: 16 }} />
                        <button className="mm-btn" onClick={() => { try { localStorage.removeItem(`mm_mode_${todayKey()}`); } catch {} setScreenMode("walkin"); }} style={{ padding: "7px 14px", borderRadius: 12, border: "1.5px solid #fca5a5", background: "#fff1f2", color: "#dc2626", fontFamily: ff, fontSize: 13 }}>Reset today&apos;s mode</button>
                      </>
                    )}
                    {customiserTab === "donow" && (
                      <>
                        <CLabel>Do Now title</CLabel>
                        <input value={doNowTitle} onChange={e => { setDoNowTitle(e.target.value); try { localStorage.setItem("mm_donow_title", e.target.value); } catch {} }} style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#f8fafc", color: "#0f172a", fontFamily: ff, fontSize: 14 }} />
                        <CLabel>Items &amp; Icons</CLabel>
                        {doNowItems.map((item, i) => (
                          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 5, padding: "8px 10px", borderRadius: 12, border: "1.5px solid #e2e8f0", background: "#f8fafc" }}>
                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <span style={{ fontSize: 24 }}>{item.icon || "\ud83d\udccb"}</span>
                              <input value={item.text} onChange={e => setDoNowItems(prev => prev.map((it, idx) => idx === i ? { ...it, text: e.target.value } : it))} style={{ flex: 1, padding: "5px 8px", borderRadius: 8, border: "1px solid #e2e8f0", background: "white", color: "#0f172a", fontFamily: ff, fontSize: 13 }} />
                              <button className="mm-btn" onClick={() => setDoNowItems(prev => prev.filter((_, idx) => idx !== i))} style={{ padding: "4px 10px", borderRadius: 8, border: "1px solid #fca5a5", background: "#fff1f2", color: "#dc2626", fontFamily: ff, fontSize: 12 }}>Remove</button>
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                              {["\u270f\ufe0f", "\ud83d\udcd6", "\ud83d\udcc5", "\ud83d\udd22", "\ud83c\udfa8", "\ud83c\udfb5", "\ud83c\udfc3", "\ud83d\udcdd", "\ud83d\udcd4", "\ud83d\udca1", "\ud83d\udde3\ufe0f", "\ud83d\udd8a\ufe0f", "\ud83e\udde0", "\ud83c\udf0d", "\u23f0", "\ud83c\udfaf"].map(emoji => (
                                <button key={emoji} className="mm-btn" onClick={() => setDoNowItems(prev => prev.map((it, idx) => idx === i ? { ...it, icon: emoji } : it))}
                                  style={{ fontSize: 18, padding: "3px 5px", borderRadius: 8, border: `2px solid ${item.icon === emoji ? theme.accent : "#e2e8f0"}`, background: item.icon === emoji ? `${theme.accent}18` : "white", cursor: "pointer" }}>{emoji}</button>
                              ))}
                            </div>
                          </div>
                        ))}
                        {doNowItems.length < 6 && (
                          <button className="mm-btn" onClick={() => setDoNowItems(prev => [...prev, { text: "", icon: "\ud83d\udccb" }])} style={{ padding: "7px", borderRadius: 10, border: `1.5px dashed ${theme.accent}`, background: "transparent", color: theme.accent, fontFamily: ff, fontSize: 13, width: "100%" }}>+ Add item</button>
                        )}
                      </>
                    )}
                    {customiserTab === "riddle" && (
                      <>
                        <CLabel>Riddle difficulty</CLabel>
                        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                          {["Any", "Easy", "Medium", "Hard"].map(d => (
                            <CBtn key={d} active={settings.riddleDifficulty === d} onClick={() => updateSettings({ riddleDifficulty: d as Settings["riddleDifficulty"] })} accent={theme.accent}>{d}</CBtn>
                          ))}
                        </div>
                      </>
                    )}
                    {customiserTab === "holidays" && (
                      <>
                        <CLabel>Use GCC holidays</CLabel>
                        <div style={{ display: "flex", gap: 6 }}>
                          <CBtn active={settings.useGccHolidays} onClick={() => updateSettings({ useGccHolidays: true })} accent="#22c55e">ON</CBtn>
                          <CBtn active={!settings.useGccHolidays} onClick={() => updateSettings({ useGccHolidays: false })} accent="#ef4444">OFF</CBtn>
                        </div>
                        <button className="mm-btn" onClick={() => { setShowCustomiser(false); setShowCalendar(true); }} style={{ padding: "8px 14px", borderRadius: 12, border: `1.5px solid ${theme.accent}`, background: `${theme.accent}12`, color: theme.accent, fontFamily: ff, fontSize: 14, textAlign: "center" }}>View Full Calendar</button>
                      </>
                    )}
                    {customiserTab === "anim" && (
                      <>
                        <CLabel>Animations</CLabel>
                        <div style={{ display: "flex", gap: 5 }}>
                          {(["off", "calm", "full"] as const).map(m => (
                            <CBtn key={m} active={settings.animMode === m} onClick={() => updateSettings({ animMode: m })} accent={theme.accent}>{m.charAt(0).toUpperCase() + m.slice(1)}</CBtn>
                          ))}
                        </div>
                      </>
                    )}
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

// --- CUSTOMISER HELPERS ---
function CLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ fontFamily: "'Fredoka One',cursive", fontSize: 11, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1.5, marginTop: 4 }}>{children}</div>;
}
function CBtn({ children, active, onClick, accent }: { children: React.ReactNode; active: boolean; onClick: () => void; accent: string }) {
  return (
    <button
      className="mm-btn"
      onClick={onClick}
      style={{ flex: 1, padding: "7px 10px", borderRadius: 12, border: `1.5px solid ${active ? accent : "#e2e8f0"}`, background: active ? `${accent}18` : "#f8fafc", color: active ? accent : "#64748b", fontFamily: "'Fredoka One',cursive", fontSize: 13, cursor: "pointer" }}
    >
      {children}
    </button>
  );
}
