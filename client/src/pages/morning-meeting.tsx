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
  type LucideIcon,
} from "lucide-react";
import { useHubSettings } from "@/modules/hub-settings/context";

// â”€â”€â”€ TYPES â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
interface GCCEvent { sessionYear: string; dateStart: string; dateEnd: string; label: string; type: "holiday"|"inservice"|"termstart"|"termend"; badge: string; notes: string; }
interface Riddle { id: string; difficulty: "Easy"|"Medium"|"Hard"; riddle: string; hint: string; answer: string; }
interface DiscussionPrompt { difficulty: string; prompt: string; followUp: string; stems: string[]; }
interface WeatherData { temp: number; code: number; ts: number; breakTemp?: number; breakCode?: number; lunchTemp?: number; lunchCode?: number; }
interface DoNowItem { text: string; icon: string; }
interface Settings {
  greeting: string; autoSwitch: boolean; switchTime: string; useGccHolidays: boolean;
  animMode: "off"|"calm"|"full"; riddleDifficulty: "Easy"|"Medium"|"Hard"|"Any";
  wordOrNumber: "word"|"number"; projectorMode: boolean;
}
type ScreenMode = "walkin"|"meeting";
type Season = "spring"|"summer"|"autumn"|"winter";

const DEFAULT_SETTINGS: Settings = {
  greeting: "Good morning, P4a! âœ¨", autoSwitch: true, switchTime: "09:15",
  useGccHolidays: true, animMode: "full", riddleDifficulty: "Any",
  wordOrNumber: "word", projectorMode: false,
};

const CATEGORIES = ["community","hwb","literacy","numeracy","seasonal","classroom"];
const CAT_LABELS: Record<string,string> = { community:"ðŸ« Community", hwb:"ðŸ’› HWB", literacy:"ðŸ“– Literacy", numeracy:"ðŸ”¢ Numeracy", seasonal:"ðŸ‚ Seasonal", classroom:"ðŸŽ’ Classroom" };
const DIFFICULTIES = ["Support","Core","Extension"];

// P4 CfE word bank â€” spelling patterns + topic vocabulary (150 words)
const WORD_OF_DAY = [
  // Common P4 spelling words
  "although","because","beautiful","believe","breathe","caught","ceiling","certain",
  "century","circle","complete","daughter","decide","describe","difference","disappear",
  "early","enough","every","exercise","experience","explain","forty","friend",
  "grammar","group","guard","guide","height","history","hour","identify",
  "imagine","impossible","increase","island","jealous","knowledge","library","minute",
  "mystery","necessary","neighbour","notice","occasion","ocean","opposite","particular",
  "perhaps","picture","popular","possible","position","prepare","probably","purpose",
  "quarter","question","receive","regular","remember","rhythm","science","separate",
  "shoulder","special","square","strength","surprise","therefore","though","thought",
  "through","together","tomorrow","trouble","usually","various","weight","whether",
  // Topic vocabulary
  "ancient","atmosphere","balanced","capture","circuit","climate","community",
  "continent","creature","current","damage","decay","democracy","deposit",
  "disaster","distance","division","election","electricity","environment","eruption",
  "evidence","explore","festival","fraction","geometry","habitat","harvest",
  "heritage","horizon","hygiene","industry","infection","invasion","landscape",
  "mammal","material","migration","mineral","monument","multiplication","natural",
  "nutrition","organism","perimeter","pollution","population","predator","preserve",
  "pyramid","rainfall","reaction","reflection","religion","reproduce","revolution",
  "sculpture","shelter","skeleton","society","solution","structure","subtract",
  "symmetry","temperature","tradition","transport","tropical","universe","valuable",
  "vibration","volume","wilderness","investigate","observation","comparison","conclusion",
];

// P4 number bank â€” curated for mathematical discussion (multiples, squares, real-world)
const NUMBER_OF_DAY = [
  4,9,16,24,25,36,48,49,52,56,60,64,72,81,84,90,96,100,108,120,
  144,150,168,180,196,200,225,240,256,270,288,300,324,360,365,366,
  400,432,450,480,500,512,525,540,576,600,625,648,675,700,720,750,
  800,864,900,1000,1024,1080,1200,1296,1440,1500,1600,1728,1800,
  2000,2025,2400,2500,3000,3600,4000,5000,6000,7200,8000,9000,10000,
  7,12,13,28,29,31,52,60,365,24,60,1000,100,1000000,
];

// â”€â”€â”€ SEASON THEMES (LIGHT, bright, pastel) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const SEASON_THEMES: Record<Season, { bg: string; textColor: string; accent: string; cardBg: string; cardBorder: string; topBar: string; particleColours: string[] }> = {
  spring: { bg:"linear-gradient(135deg,#fdf4ff 0%,#f0fdf4 35%,#fef9c3 65%,#fce7f3 100%)", textColor:"#3b1c5a", accent:"#a855f7", cardBg:"rgba(253,244,255,0.90)", cardBorder:"#d8b4fe", topBar:"rgba(253,244,255,0.92)", particleColours:["#f9a8d4","#c084fc","#86efac","#fde68a","#fbcfe8","#ffffff","#ddd6fe"] },
  summer: { bg:"linear-gradient(135deg,#fefce8 0%,#ecfdf5 30%,#eff6ff 65%,#fffbeb 100%)", textColor:"#1c1107", accent:"#f59e0b", cardBg:"rgba(255,253,235,0.90)", cardBorder:"#fde68a", topBar:"rgba(255,253,235,0.92)", particleColours:["#fcd34d","#fbbf24","#fde68a","#fff9c4","#fdba74","#f97316"] },
  autumn: { bg:"linear-gradient(135deg,#fff7ed 0%,#fef3c7 30%,#fce7f3 65%,#fff1f2 100%)", textColor:"#431407", accent:"#ea580c", cardBg:"rgba(255,247,237,0.90)", cardBorder:"#fdba74", topBar:"rgba(255,247,237,0.92)", particleColours:["#fb923c","#f97316","#fbbf24","#ef4444","#dc2626","#fde68a","#c2410c"] },
  winter: { bg:"linear-gradient(135deg,#f0f9ff 0%,#e0f2fe 30%,#f5f3ff 65%,#fdf2f8 100%)", textColor:"#0c1a35", accent:"#0284c7", cardBg:"rgba(240,249,255,0.92)", cardBorder:"#7dd3fc", topBar:"rgba(240,249,255,0.94)", particleColours:["#e0f2fe","#bae6fd","#f0f9ff","#ffffff","#ddd6fe","#c7d2fe"] },
};

// â”€â”€â”€ WEATHER HELPERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function getWeatherDesc(code: number): { headline: string; icon: LucideIcon } {
  if (code === 0) return { icon: Sun, headline:"The sky is clear and sunny today!" };
  if (code <= 2)  return { icon: CloudSun, headline:"It is mostly sunny with a few clouds today." };
  if (code === 3) return { icon: Cloud, headline:"The sky is covered with clouds today. It is quite grey outside." };
  if (code <= 48) return { icon: CloudFog, headline:"It is foggy today! The fog makes it hard to see very far." };
  if (code <= 55) return { icon: CloudDrizzle, headline:"There is a light drizzle falling today. It is damp and cool outside." };
  if (code <= 67) return { icon: CloudRain, headline:"It is raining in Glasgow today! Make sure you have your coat and umbrella!" };
  if (code <= 77) return { icon: CloudSnow, headline:"It is snowing today! How exciting! It is very cold outside." };
  if (code <= 82) return { icon: CloudDrizzle, headline:"There are rain showers today. It might rain on and off throughout the day!" };
  return { icon: CloudLightning, headline:"There is a thunderstorm today! Big claps of thunder and flashes of lightning!" };
}

function getTempDesc(temp: number): string {
  if (temp <= -5) return `Bitterly cold at ${temp}°C - frost everywhere! Keep well wrapped up.`;
  if (temp <= 0)  return `Freezing at ${temp}°C! Ice on the ground - be careful outside!`;
  if (temp <= 4)  return `Very cold at ${temp}°C. Hat, scarf and gloves are essential today!`;
  if (temp <= 7)  return `Cold at ${temp}°C - a thick coat and gloves are a must!`;
  if (temp <= 10) return `Chilly at ${temp}°C. A warm coat is definitely needed today.`;
  if (temp <= 13) return `Cool at ${temp}°C. A coat will keep you comfortable outside.`;
  if (temp <= 16) return `Mild at ${temp}°C. A light jacket should be enough today.`;
  if (temp <= 19) return `Pleasantly warm at ${temp}°C - a great day to be outside!`;
  if (temp <= 23) return `Warm and sunny at ${temp}°C. Enjoy the lovely weather!`;
  return `Hot at ${temp}°C for Glasgow - a rare treat! Suncream weather!`;
}

function getKidWeatherLine(code: number, temp: number): string {
  if (code <= 2) {
    return temp <= 10
      ? "Bright and sunny, but still a bit cool. A light coat is a good idea."
      : "Bright and sunny. Nice weather for outside play.";
  }
  if (code === 3) {
    return temp <= 10
      ? "Cloudy and cool. It may feel a bit grey outside."
      : "Cloudy and calm. A nice day for a light layer.";
  }
  if (code <= 48) {
    return "Foggy and grey. It may feel chilly, so stay wrapped up.";
  }
  if (code <= 55) {
    return temp <= 10
      ? "A light drizzle and cool air. Bring a coat to stay dry."
      : "A little drizzle and damp air. Best to keep a coat nearby.";
  }
  if (code <= 67) {
    return temp <= 8
      ? "Wet and chilly. Bring a coat and umbrella."
      : "Rainy and wet. Keep dry with a coat or umbrella.";
  }
  if (code <= 77) {
    return "Very cold and snowy. Wrap up warm and be careful outside.";
  }
  if (code <= 82) {
    return "Showery and changeable. A coat would help today.";
  }
  return "Stormy and wild. Best to stay safe and inside if you can.";
}

function getWeatherIconTone(code: number): { color: string; bg: string; border: string } {
  if (code === 0) return { color: "#d97706", bg: "rgba(245, 158, 11, 0.16)", border: "rgba(245, 158, 11, 0.28)" };
  if (code <= 2) return { color: "#0284c7", bg: "rgba(14, 165, 233, 0.14)", border: "rgba(14, 165, 233, 0.24)" };
  if (code === 3) return { color: "#64748b", bg: "rgba(148, 163, 184, 0.16)", border: "rgba(148, 163, 184, 0.28)" };
  if (code <= 48) return { color: "#475569", bg: "rgba(148, 163, 184, 0.18)", border: "rgba(100, 116, 139, 0.22)" };
  if (code <= 67) return { color: "#2563eb", bg: "rgba(59, 130, 246, 0.16)", border: "rgba(59, 130, 246, 0.26)" };
  if (code <= 77) return { color: "#0891b2", bg: "rgba(34, 211, 238, 0.16)", border: "rgba(34, 211, 238, 0.28)" };
  return { color: "#7c3aed", bg: "rgba(168, 85, 247, 0.16)", border: "rgba(168, 85, 247, 0.28)" };
}

function getWeatherOverlay(code: number): string {
  if (code <= 2) return "transparent";
  if (code === 3) return "rgba(148,163,184,0.07)";
  if (code <= 48) return "rgba(148,163,184,0.13)";
  if (code <= 82) return "rgba(96,165,250,0.08)";
  if (code <= 77) return "rgba(255,255,255,0.13)";
  return "rgba(51,65,85,0.10)";
}

// â”€â”€â”€ TIME HELPERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
    ukDay:   (() => { const w=new Intl.DateTimeFormat("en-US",{timeZone:"Europe/London",weekday:"short"}).format(d); return ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(w); })(),
  };
}

function getSeason(month: number): Season {
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

function pad2(n: number) { return String(n).padStart(2,"0"); }

function loadSettings(): Settings {
  try { const s = localStorage.getItem("mm_settings"); return s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : DEFAULT_SETTINGS; }
  catch { return DEFAULT_SETTINGS; }
}
function saveSettings(s: Settings) { try { localStorage.setItem("mm_settings", JSON.stringify(s)); } catch {} }
function todayKey() { return getUKParts(new Date()).isoDate; }
function isDateInRange(isoDate: string, start: string, end: string) { return isoDate >= start && isoDate <= end; }
function daysUntil(isoDate: string): number {
  return Math.floor(Math.max(0, (new Date(isoDate).getTime() - Date.now()) / 86400000));
}

// â”€â”€â”€ SEASON PARTICLES â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

  const colours = {
    spring: ["#f9a8d4","#c084fc","#86efac","#fde68a","#fbcfe8","#ffffff","#ddd6fe"],
    summer: ["#fcd34d","#fbbf24","#fde68a","#fff9c4","#fdba74","#f97316"],
    autumn: ["#fb923c","#f97316","#fbbf24","#ef4444","#dc2626","#fde68a","#c2410c"],
    winter: ["#e0f2fe","#bae6fd","#f0f9ff","#ffffff","#ddd6fe","#c7d2fe"],
  };

  return (
    <div style={{ position:"absolute", inset:0, pointerEvents:"none", overflow:"hidden", zIndex:1 }}>
      {particles.map(p => {
        const col = colours[season][p.id % colours[season].length];
        const baseStyle: React.CSSProperties = {
          position:"absolute", left:p.left, top:p.topStart,
          pointerEvents:"none", willChange:"transform",
        };
        if (season === "spring") {
          return <div key={p.id} style={{ ...baseStyle, width: p.size + 4, height: p.size, borderRadius:"60% 40% 55% 45%", background: col, opacity: 0.78,
            animation:`petalSway ${p.duration}s ${p.delay}s ease-in-out infinite` }} />;
        }
        if (season === "summer") {
          const star = p.id % 3 === 0 ? "â˜…" : p.id % 3 === 1 ? "âœ¦" : "âœ§";
          return <span key={p.id} style={{ ...baseStyle, fontSize: p.size + 8, color: col, opacity: 0.82, display:"block",
            textShadow:`0 0 8px ${col}`,
            animation:`goldSparkle ${p.duration}s ${p.delay}s ease-in-out infinite` }}>{star}</span>;
        }
        if (season === "autumn") {
          return <div key={p.id} style={{ ...baseStyle, width: p.size + 6, height: p.size, borderRadius: p.id%2===0 ? "0% 60% 40% 80%" : "80% 20% 60% 40%", background: col, opacity: 0.82,
            animation:`leafTumble ${p.duration}s ${p.delay}s ease-in-out infinite` }} />;
        }
        if (p.id % 3 === 0) {
          return <span key={p.id} style={{ ...baseStyle, fontSize: p.size * 0.8 + 6, color: col, opacity: 0.85, display:"block",
            animation:`snowfall ${p.duration + 4}s ${p.delay}s linear infinite` }}>â„</span>;
        }
        return <div key={p.id} style={{ ...baseStyle, width: p.size * 0.6 + 4, height: p.size * 0.6 + 4, borderRadius:"50%", background: col, opacity: 0.70,
          animation:`snowfall ${p.duration + 3}s ${p.delay}s linear infinite` }} />;
      })}
    </div>
  );
}

// â”€â”€â”€ MAIN COMPONENT â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function MorningMeeting() {
  const { classYear } = useHubSettings();
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [now, setNow] = useState(new Date());
  const [minuteKey, setMinuteKey] = useState(0);
  const greetingText = settings.greeting === DEFAULT_SETTINGS.greeting ? `Good morning, ${classYear}! âœ¨` : settings.greeting;
  const [screenMode, setScreenMode] = useState<ScreenMode>(() => {
    const override = localStorage.getItem(`mm_mode_${todayKey()}`);
    if (override) return override as ScreenMode;
    const { hours, minutes } = getUKParts(new Date());
    const [sh, sm] = (loadSettings().switchTime || "09:15").split(":").map(Number);
    return (hours > sh || (hours === sh && minutes >= sm)) ? "meeting" : "walkin";
  });

  // Data
  const [holidays, setHolidays]   = useState<GCCEvent[]>([]);
  const [riddles, setRiddles]     = useState<Riddle[]>([]);
  const [prompts, setPrompts]     = useState<Record<string, DiscussionPrompt[]>>({});
  const [weather, setWeather]     = useState<WeatherData|null>(() => {
    try { const c = localStorage.getItem("mm_weather_cache"); return c ? JSON.parse(c) : null; } catch { return null; }
  });

  // Riddle
  const [todayRiddle, setTodayRiddle] = useState<Riddle|null>(null);
  const [hintShown, setHintShown]     = useState(false);
  const [answerShown, setAnswerShown] = useState(false);
  const [confetti, setConfetti]       = useState(false);

  // Discussion
  const [selCategory, setSelCategory]   = useState("community");
  const [selDifficulty, setSelDifficulty] = useState("Core");
  const [currentPrompt, setCurrentPrompt] = useState<DiscussionPrompt|null>(null);
  const [promptLocked, setPromptLocked]   = useState(false);
  const [discussTimer, setDiscussTimer]   = useState(0);
  const [timerRunning, setTimerRunning]   = useState(false);

  // Do Now
  const DEFAULT_DONOW: DoNowItem[] = [
    { text:"Get your jotter and a sharp pencil", icon:"âœï¸" },
    { text:"Read your independent reading book", icon:"ðŸ“–" },
    { text:"Write today's date on a fresh page", icon:"ðŸ“…" },
  ];
  const [doNowItems, setDoNowItems] = useState<DoNowItem[]>(() => {
    try {
      const d = localStorage.getItem(`mm_donow_${todayKey()}`);
      if (!d) return DEFAULT_DONOW;
      const parsed = JSON.parse(d);
      if (!Array.isArray(parsed)) return DEFAULT_DONOW;
      const normalized = parsed
        .map((it: any) => ({ text: String(it?.text || "").trim(), icon: String(it?.icon || "ðŸ“‹") }))
        .filter((it: DoNowItem) => it.text.length > 0);
      return normalized.length ? normalized : DEFAULT_DONOW;
    } catch { return DEFAULT_DONOW; }
  });
  const [doNowTitle, setDoNowTitle] = useState(() => { try { return localStorage.getItem("mm_donow_title") || "ðŸ“‹ DO NOW"; } catch { return "ðŸ“‹ DO NOW"; } });
  const [countdownFmt, setCountdownFmt] = useState<"words"|"clock">("words");
  const visibleDoNowItems = doNowItems.length ? doNowItems : DEFAULT_DONOW;

  // Kindness / word
  const [kindness, setKindness] = useState(() => { try { return localStorage.getItem(`mm_kindness_${todayKey()}`) || ""; } catch { return ""; } });

  // Teacher customiser
  const [showCustomiser, setShowCustomiser] = useState(false);
  const [pinInput, setPinInput]             = useState("");
  const [pinVerified, setPinVerified]       = useState(false);
  const [customiserTab, setCustomiserTab]   = useState("greeting");

  // Calendar modal
  const [showCalendar, setShowCalendar] = useState(false);
  const [calMonth, setCalMonth]         = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });

  const longPressTimer = useRef<ReturnType<typeof setTimeout>|null>(null);

  // â”€â”€ DERIVED â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const { hours, minutes, seconds, dateStr, month, ukDay } = getUKParts(now);
  const isWeekend = [0, 6].includes(ukDay); // 0=Sun, 6=Sat
  const weekendName = ukDay === 0 ? "Sunday" : "Saturday";
  const season = getSeason(month);
  const theme  = SEASON_THEMES[season];
  const proj   = settings.projectorMode;
  const calm   = settings.animMode !== "full";

  const weatherInfo  = weather ? getWeatherDesc(weather.code) : null;
  const TopBarWeatherIcon = weatherInfo?.icon;
  const tempDesc     = weather ? getTempDesc(weather.temp) : null;
  const weatherLayer = weather ? getWeatherOverlay(weather.code) : "transparent";

  const todayISO   = getUKParts(new Date()).isoDate;
  const todayEvent = useMemo<GCCEvent|null>(() => {
    if (!settings.useGccHolidays) return null;
    return holidays.find(e => isDateInRange(todayISO, e.dateStart, e.dateEnd)) || null;
  }, [holidays, todayISO, settings.useGccHolidays]);

  const nextHoliday = useMemo(() => {
    const future = holidays.filter(e => e.type === "holiday" && e.dateStart > todayISO);
    return future.length ? future[0] : null;
  }, [holidays, todayISO]);

  const nextEvents = useMemo(() => ({
    nextHol: holidays.filter(e => e.type === "holiday" && e.dateStart > todayISO)[0] || null,
    nextIn:  holidays.filter(e => e.type === "inservice" && e.dateStart > todayISO)[0] || null,
    nextEnd: holidays.filter(e => (e.type==="termend"||e.type==="termstart") && e.dateStart > todayISO)[0] || null,
  }), [holidays, todayISO]);

  const [sh, sm] = (settings.switchTime || "09:15").split(":").map(Number);
  const totalSecNow    = hours * 3600 + minutes * 60 + seconds;
  const totalSecSwitch = sh * 3600 + sm * 60;
  const secsUntil      = totalSecSwitch - totalSecNow;

  function formatCountdown(secs: number, fmt: "words"|"clock"): string {
    if (fmt === "clock" || secs < 300) return `${pad2(Math.floor(secs/60))}:${pad2(secs%60)}`;
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    if (h > 0) return `${h} hr${h>1?"s":""} ${m} min${m!==1?"s":""}`;
    return `${m} min${m!==1?"s":""}`;
  }

  const countdownDisplay = secsUntil > 0 ? formatCountdown(secsUntil, countdownFmt) : null;

  // â”€â”€ PINNED WORD / NUMBER (shuffle overrides date-seed) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [pinnedWord, setPinnedWord] = useState<string>(() => {
    try { return localStorage.getItem(`mm_word_${todayKey()}`) || ""; } catch { return ""; }
  });
  const [pinnedNum, setPinnedNum] = useState<number>(() => {
    try { const n = localStorage.getItem(`mm_num_${todayKey()}`); return n ? parseInt(n) : 0; } catch { return 0; }
  });

  const wordOfDay = useMemo(() => {
    if (pinnedWord) return pinnedWord;
    const seed = todayISO.split("").reduce((a,c) => a+c.charCodeAt(0),0);
    return WORD_OF_DAY[seed % WORD_OF_DAY.length];
  }, [todayISO, pinnedWord]);

  const numOfDay = useMemo(() => {
    if (pinnedNum) return pinnedNum;
    const seed = todayISO.split("").reduce((a,c) => a+c.charCodeAt(0),0);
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

  // â”€â”€ EFFECTS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  useEffect(() => {
    const id = setInterval(() => {
      const n = new Date();
      setNow(n);
      const { minutes: nm } = getUKParts(n);
      if (nm !== minutes) setMinuteKey(k => k+1);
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
    fetch("/data/glasgowSchoolHolidays.json").then(r=>r.json()).then(d => setHolidays(d.events||[])).catch(()=>{});
    fetch("/data/riddles.jsonl").then(r=>r.text()).then(t => {
      const parsed: Riddle[] = t.trim().split("\n").map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) as Riddle[];
      setRiddles(parsed);
    }).catch(()=>{});
    fetch("/data/discussionPrompts.json").then(r=>r.json()).then(d => setPrompts(d)).catch(()=>{});
  }, []);

  useEffect(() => {
    if (!riddles.length) return;
    const pinned = localStorage.getItem(`mm_riddle_${todayKey()}`);
    if (pinned) { try { setTodayRiddle(JSON.parse(pinned)); return; } catch {} }
    const filtered = settings.riddleDifficulty === "Any" ? riddles : riddles.filter(r => r.difficulty === settings.riddleDifficulty);
    const used: string[] = (() => { try { return JSON.parse(localStorage.getItem("mm_usedRiddles")||"[]"); } catch { return []; } })();
    const pool = filtered.filter(r => !used.includes(r.id));
    const src  = pool.length ? pool : filtered;
    const seed = todayISO.split("").reduce((a,c) => a+c.charCodeAt(0),0);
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
    const pool = (prompts[selCategory]||[]).filter(p => p.difficulty === selDifficulty);
    if (!pool.length) { setCurrentPrompt(null); return; }
    setCurrentPrompt(pool[Math.floor(Math.random()*pool.length)]);
  }

  useEffect(() => {
    const cached = weather;
    if (cached && Date.now() - cached.ts < 30*60*1000) return;
    fetch("https://api.open-meteo.com/v1/forecast?latitude=55.8617&longitude=-4.2583&current_weather=true&hourly=temperature_2m,weathercode&forecast_days=1&timezone=Europe%2FLondon")
      .then(r=>r.json()).then(d => {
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
      }).catch(()=>{});
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    if (discussTimer <= 0) { setTimerRunning(false); return; }
    const id = setInterval(() => setDiscussTimer(t => t-1), 1000);
    return () => clearInterval(id);
  }, [timerRunning, discussTimer]);

  useEffect(() => { try { localStorage.setItem(`mm_donow_${todayKey()}`, JSON.stringify(doNowItems)); } catch {} }, [doNowItems]);
  useEffect(() => { try { localStorage.setItem(`mm_kindness_${todayKey()}`, kindness); } catch {} }, [kindness]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings(prev => { const next = { ...prev, ...patch }; saveSettings(next); return next; });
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

  // â”€â”€ CSS ANIMATIONS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Fredoka:wght@400;600&display=swap');
    * { box-sizing:border-box; margin:0; padding:0; }
    .mm-btn { transition:all 0.15s; cursor:pointer; }
    .mm-btn:hover { transform:scale(1.05); filter:brightness(1.08); }
    .mm-btn:active { transform:scale(0.97); }
    @keyframes colonBreath { 0%,100%{ opacity:1; } 50%{ opacity:0.25; } }
    @keyframes petalSway { 0%{ transform:translateY(0) rotate(0deg) translateX(0); opacity:0; } 8%{ opacity:0.78; } 40%{ transform:translateY(44vh) rotate(22deg) translateX(18px); } 70%{ transform:translateY(76vh) rotate(38deg) translateX(-10px); } 90%{ opacity:0.45; } 100%{ transform:translateY(112vh) rotate(55deg) translateX(14px); opacity:0; } }
    @keyframes goldSparkle { 0%{ transform:translateY(116vh) scale(0.5) rotate(0deg); opacity:0; } 8%{ opacity:0.85; } 45%{ transform:translateY(52vh) scale(1.25) rotate(160deg); } 88%{ opacity:0.55; } 100%{ transform:translateY(-10vh) scale(0.7) rotate(340deg); opacity:0; } }
    @keyframes leafTumble { 0%{ transform:translateY(-10px) rotate(0deg) translateX(0); opacity:0; } 8%{ opacity:0.82; } 35%{ transform:translateY(40vh) rotate(200deg) translateX(26px); } 70%{ transform:translateY(75vh) rotate(420deg) translateX(-14px); } 90%{ opacity:0.5; } 100%{ transform:translateY(112vh) rotate(560deg) translateX(8px); opacity:0; } }
    @keyframes snowfall { 0%{ transform:translateY(-16px) translateX(0) rotate(0deg); opacity:0; } 10%{ opacity:0.85; } 40%{ transform:translateY(38vh) translateX(16px) rotate(90deg); } 70%{ transform:translateY(72vh) translateX(-8px) rotate(180deg); } 90%{ opacity:0.6; } 100%{ transform:translateY(114vh) translateX(12px) rotate(260deg); opacity:0; } }
    @keyframes leafSpin { 0%{ transform:translateY(0) rotate(0deg); opacity:0; } 8%{ opacity:0.76; } 50%{ transform:translateY(55vh) rotate(270deg) translateX(22px); } 90%{ opacity:0.4; } 100%{ transform:translateY(112vh) rotate(540deg) translateX(-12px); opacity:0; } }
    @keyframes wordBounce { 0%,100%{ transform:scale(1); } 50%{ transform:scale(1.03); } }
    @keyframes fadeSlideIn { 0%{ opacity:0; transform:translateY(-16px); } 100%{ opacity:1; transform:translateY(0); } }
    input, textarea { outline:none; }
    .donow-item { transition:all 0.2s; }
    .donow-item:hover { transform:scale(1.01); }
  `;

  // â”€â”€ SHARED SUB-COMPONENTS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    background: theme.cardBg, border:`2px solid ${theme.cardBorder}`,
    borderRadius:20, boxShadow:"0 4px 24px rgba(0,0,0,0.07)",
    backdropFilter:"blur(8px)", ...extra,
  });

  const ff = "'Fredoka One',cursive";

  // Weather Panel (reused in both modes)
  function WeatherPanel({ compact = false }: { compact?: boolean }) {
    if (!weatherInfo) {
      return (
        <div style={{ ...card(), padding: compact?"14px 16px":"20px 22px", display:"flex", alignItems:"center", gap:12 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 52,
              height: 52,
              borderRadius: 16,
              background: "rgba(14, 165, 233, 0.14)",
              border: "1.5px solid rgba(14, 165, 233, 0.24)",
              color: "#0284c7",
              flexShrink: 0,
            }}
          >
            <CloudSun size={28} />
          </span>
          <div style={{ fontFamily:ff, fontSize:20, color:theme.textColor }}>Loading weather for Glasgow...</div>
        </div>
      );
    }
    const hasForecasts = weather && (weather.breakTemp !== undefined || weather.lunchTemp !== undefined);
    const fcastPills = [
      weather?.breakTemp !== undefined ? { label:"Break 10:30", temp: weather.breakTemp, code: weather.breakCode!, slotIcon: Coffee } : null,
      weather?.lunchTemp !== undefined ? { label:"Lunch 12:00", temp: weather.lunchTemp, code: weather.lunchCode!, slotIcon: Utensils } : null,
    ].filter(Boolean) as { label:string; temp:number; code:number; slotIcon: LucideIcon }[];
    const forecastPillHeight = compact ? 60 : 68;
    const forecastIconSize = compact ? 26 : 30;
    const forecastTempSize = compact ? 18 : 22;
    const forecastLabelSize = compact ? 12 : 13;
    const panelBackground = `linear-gradient(135deg, rgba(255,255,255,0.86) 0%, ${theme.cardBg} 58%, ${currentWeatherTone.bg} 100%)`;
    const panelShadow = `0 10px 28px ${currentWeatherTone.border}`;
    const badgeStyle: React.CSSProperties = {
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      width: "fit-content",
      padding: compact ? "6px 10px" : "7px 12px",
      borderRadius: 999,
      background: "rgba(255,255,255,0.58)",
      border: `1px solid ${currentWeatherTone.border}`,
      boxShadow: `0 4px 14px ${currentWeatherTone.bg}`,
      fontFamily: ff,
      color: currentWeatherTone.color,
      fontSize: compact ? 11 : 12,
      letterSpacing: 0.3,
    };
    const laterTodayStyle: React.CSSProperties = {
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      alignSelf: "flex-start",
      padding: compact ? "4px 10px" : "5px 12px",
      borderRadius: 999,
      background: `${theme.accent}12`,
      border: `1px solid ${theme.cardBorder}`,
      color: theme.accent,
      fontFamily: ff,
      fontSize: compact ? 11 : 12,
      textTransform: "uppercase",
      letterSpacing: 0.9,
    };
    const forecastCardStyle: React.CSSProperties = {
      display: "flex",
      alignItems: "center",
      gap: 12,
      minHeight: forecastPillHeight,
      padding: compact ? "10px 14px" : "12px 16px",
      borderRadius: 18,
      background: `linear-gradient(135deg, rgba(255,255,255,0.72) 0%, ${theme.cardBg} 70%, ${getWeatherIconTone(weather.code).bg} 100%)`,
      border: `1.5px solid ${theme.cardBorder}`,
      boxShadow: `0 8px 18px rgba(15, 23, 42, 0.06), inset 0 0 0 1px ${theme.accent}18`,
      fontFamily: ff,
      fontSize: forecastLabelSize,
      color: theme.textColor,
      position: "relative",
      overflow: "hidden",
    };
    const forecastTitle = (label: string) => label.split(" ").slice(1).join(" ");
    const currentKidLine = getKidWeatherLine(weather.code, weather.temp);
    const CurrentWeatherIcon = weatherInfo.icon;
    const currentWeatherTone = getWeatherIconTone(weather.code);

    if (compact) {
      return (
        <div style={{ ...card({ background: panelBackground, boxShadow: panelShadow }), padding:"12px 14px", display:"flex", flexDirection:"column", gap:8 }}>
          <div style={badgeStyle}>
            <CurrentWeatherIcon size={14} />
            <span>Today's Weather</span>
          </div>
          <div style={{ display:"flex", alignItems:"flex-start", gap:14 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 58,
                height: 58,
                borderRadius: 18,
                flexShrink: 0,
                background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.92), ${currentWeatherTone.bg})`,
                border: `1.5px solid ${currentWeatherTone.border}`,
                boxShadow: `0 10px 18px ${currentWeatherTone.bg}`,
                color: currentWeatherTone.color,
              }}
            >
              <CurrentWeatherIcon size={30} />
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontFamily:ff, fontSize:18, color:theme.accent, lineHeight:1, fontWeight:900 }}>{weather!.temp}°C</div>
              <div style={{ fontFamily:ff, fontSize:16, color:theme.textColor, lineHeight:1.25, marginTop:4, fontWeight:700 }}>{weatherInfo.headline}</div>
              <div style={{ fontFamily:ff, fontSize:14, color:theme.accent, lineHeight:1.25, marginTop:6, fontWeight:700, background:`${theme.accent}12`, border:`1px solid ${theme.cardBorder}`, borderRadius:14, padding:"7px 10px" }}>{currentKidLine}</div>
              {tempDesc && <div style={{ fontFamily:ff, fontSize:13, color:theme.textColor, marginTop:5, opacity:0.76 }}>{tempDesc}</div>}
            </div>
          </div>
          {hasForecasts && (
            <>
              <div style={laterTodayStyle}>Later Today</div>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:2 }}>
              {fcastPills.map(p => (
                <div key={p.label} style={{ ...forecastCardStyle, alignItems: "flex-start" }}>
                  <div style={{ position:"absolute", inset:0, background:`linear-gradient(90deg, ${getWeatherIconTone(p.code).bg}, transparent 55%)`, opacity:0.65, pointerEvents:"none" }} />
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: forecastPillHeight - 14,
                      height: forecastPillHeight - 14,
                      borderRadius: 14,
                      background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.92), ${getWeatherIconTone(p.code).bg})`,
                      border: `1px solid ${getWeatherIconTone(p.code).border}`,
                      color: getWeatherIconTone(p.code).color,
                      flexShrink: 0,
                      boxShadow: `0 8px 18px ${getWeatherIconTone(p.code).bg}`,
                      position: "relative",
                      zIndex: 1,
                    }}
                  >
                    {(() => {
                      const SlotIcon = p.slotIcon;
                      const ForecastIcon = getWeatherDesc(p.code).icon;
                      return (
                        <span style={{ position: "relative", display: "inline-flex", width: 28, height: 28, alignItems: "center", justifyContent: "center" }}>
                          <ForecastIcon size={22} />
                          <span style={{ position: "absolute", right: -6, bottom: -6, display: "inline-flex", alignItems: "center", justifyContent: "center", width: 16, height: 16, borderRadius: 999, background: theme.cardBg, color: theme.accent }}>
                            <SlotIcon size={10} />
                          </span>
                        </span>
                      );
                    })()}
                  </span>
                  <span style={{ display:"flex", flexDirection:"column", gap:3, minWidth:0, flex:1, position:"relative", zIndex:1 }}>
                    <span style={{ color:`${theme.textColor}aa`, fontSize:12, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.label}</span>
                    <span style={{ color:theme.accent, fontWeight:800, fontSize:forecastTempSize, lineHeight:1 }}>{p.temp}°C</span>
                    <span style={{ color:theme.textColor, fontSize:11, lineHeight:1.25, opacity:0.9 }}>{getKidWeatherLine(p.code, p.temp)}</span>
                  </span>
                </div>
              ))}
              </div>
            </>
          )}
        </div>
      );
    }

    return (
      <div style={{ ...card({ background: panelBackground, boxShadow: panelShadow }), padding:"16px 18px 14px", display:"flex", flexDirection:"column", gap:10 }}>
        <div style={badgeStyle}>
          <CurrentWeatherIcon size={16} />
          <span>Today's Weather Story</span>
        </div>
        <div style={{ display:"flex", alignItems:"flex-start", gap:16 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
                width: 74,
                height: 74,
                borderRadius: 22,
                flexShrink: 0,
                background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.92), ${currentWeatherTone.bg})`,
                border: `1.5px solid ${currentWeatherTone.border}`,
                color: currentWeatherTone.color,
                boxShadow: `0 14px 26px ${currentWeatherTone.bg}`,
              }}
            >
              <CurrentWeatherIcon size={36} />
            </span>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", alignItems:"baseline", gap:10, flexWrap:"wrap" }}>
              <div style={{ fontFamily:ff, fontSize:"clamp(40px,7vh,90px)", lineHeight:0.95, color:theme.accent, fontWeight:900 }}>{weather!.temp}°C</div>
              <div style={{ fontFamily:ff, fontSize:"clamp(16px,2.6vh,30px)", color:theme.textColor, lineHeight:1.2, fontWeight:700 }}>{weatherInfo.headline}</div>
            </div>
            <div style={{ fontFamily:ff, fontSize:"clamp(13px,1.7vh,20px)", color:theme.accent, marginTop:8, opacity:0.98, fontWeight:700, background:`${theme.accent}12`, border:`1px solid ${theme.cardBorder}`, borderRadius:16, padding:"10px 12px", display:"inline-block" }}>{getKidWeatherLine(weather.code, weather.temp)}</div>
            {tempDesc && <div style={{ fontFamily:ff, fontSize:"clamp(12px,1.6vh,18px)", color:theme.textColor, marginTop:6, opacity:0.78 }}>{tempDesc}</div>}
          </div>
        </div>
        {hasForecasts && (
          <>
            <div style={laterTodayStyle}>Later Today</div>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:2 }}>
            {fcastPills.map(p => (
              <div key={p.label} style={{ ...forecastCardStyle, alignItems: "flex-start" }}>
                <div style={{ position:"absolute", inset:0, background:`linear-gradient(90deg, ${getWeatherIconTone(p.code).bg}, transparent 60%)`, opacity:0.65, pointerEvents:"none" }} />
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: forecastPillHeight - 14,
                    height: forecastPillHeight - 14,
                    borderRadius: 14,
                    background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.92), ${getWeatherIconTone(p.code).bg})`,
                    border: `1px solid ${getWeatherIconTone(p.code).border}`,
                    color: getWeatherIconTone(p.code).color,
                    flexShrink: 0,
                    boxShadow: `0 10px 20px ${getWeatherIconTone(p.code).bg}`,
                    position: "relative",
                    zIndex: 1,
                  }}
                >
                  {(() => {
                    const SlotIcon = p.slotIcon;
                    const ForecastIcon = getWeatherDesc(p.code).icon;
                    return (
                      <span style={{ position: "relative", display: "inline-flex", width: 32, height: 32, alignItems: "center", justifyContent: "center" }}>
                        <ForecastIcon size={26} />
                        <span style={{ position: "absolute", right: -8, bottom: -8, display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: 999, background: theme.cardBg, color: theme.accent }}>
                          <SlotIcon size={11} />
                        </span>
                      </span>
                    );
                  })()}
                </span>
                <span style={{ display:"flex", flexDirection:"column", gap:3, minWidth:0, flex:1, position:"relative", zIndex:1 }}>
                  <span style={{ color:`${theme.textColor}aa`, fontSize:12, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.label}</span>
                  <span style={{ color:theme.accent, fontWeight:800, fontSize:"clamp(18px,2.4vh,26px)", lineHeight:1 }}>{p.temp}°C</span>
                  <span style={{ color:theme.textColor, fontSize:"clamp(11px,1.4vh,16px)", lineHeight:1.25, opacity:0.9 }}>{getKidWeatherLine(p.code, p.temp)}</span>
                </span>
              </div>
            ))}
            </div>
          </>
        )}
        <div style={{ fontFamily:ff, fontSize:13, color:`${theme.textColor}55`, borderTop:`1px solid ${theme.cardBorder}`, paddingTop:6 }}>
          Glasgow, Scotland
        </div>
      </div>
    );
  }  // Next Holiday Panel
  function NextHolidayPanel({ compact = false }: { compact?: boolean }) {
    if (!nextHoliday) return null;
    const days = daysUntil(nextHoliday.dateStart);
    const urgentColour = days <= 7 ? "#dc2626" : days <= 14 ? theme.accent : theme.textColor;
    return (
      <div style={{ ...card({ borderColor: urgentColour === "#dc2626" ? "#fca5a5" : theme.cardBorder }), padding: compact?"12px 16px":"16px 20px", display:"flex", alignItems:"center", gap:12 }}>
        <span style={{ fontSize: compact?32:40, flexShrink:0 }}>{nextHoliday.badge}</span>
        <div style={{ flex:1 }}>
          <div style={{ fontFamily:ff, fontSize:13, color:`${theme.textColor}88`, textTransform:"uppercase", letterSpacing:1.5 }}>Next school holiday</div>
          <div style={{ fontFamily:ff, fontSize: compact?16:20, color:theme.textColor, lineHeight:1.2 }}>{nextHoliday.label}</div>
          <div style={{ fontFamily:ff, fontSize: compact?20:26, color:urgentColour, marginTop:2 }}>
            {days === 0 ? "Starting today! ðŸŽ‰" : days === 1 ? "Tomorrow! ðŸŽ‰" : `in ${days} days`}
          </div>
        </div>
      </div>
    );
  }

  // â”€â”€ RENDER â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  return (
    <div style={{ position:"fixed", inset:0, overflow:"hidden", display:"flex", flexDirection:"column", background:theme.bg }}>
      <style>{CSS}</style>

      {/* Season particles */}
      {!calm && <SeasonParticles season={season} animMode={settings.animMode} />}

      {/* Weather overlay */}
      <div style={{ position:"absolute", inset:0, background:weatherLayer, pointerEvents:"none", zIndex:2 }} />

      {/* â•â•â• TOP BAR â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div style={{ position:"relative", zIndex:10, flexShrink:0, display:"flex", alignItems:"center", gap:8, padding: proj?"4px 12px":"8px 16px", background:`${theme.topBar}`, backdropFilter:"blur(14px)", borderBottom:`1px solid ${theme.cardBorder}` }}>
        <Link href="/">
          <button className="mm-btn" style={{ padding:"5px 14px", borderRadius:20, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:theme.textColor, fontFamily:ff, fontSize:14 }}>â† Hub</button>
        </Link>

        {screenMode === "meeting" && !proj && (
          <div style={{ fontFamily:ff, fontSize:22, color:theme.textColor }}>
            {pad2(hours)}<span style={{ animation:"colonBreath 2s ease-in-out infinite", display:"inline-block", color:theme.accent }}>:</span>{pad2(minutes)}
          </div>
        )}

        {!proj && weatherInfo && weather && (
          <div style={{ display:"flex", alignItems:"center", gap:8, padding:"4px 12px", borderRadius:20, background:theme.cardBg, border:`1.5px solid ${theme.cardBorder}`, fontFamily:ff, fontSize:13, color:theme.textColor }}>
            {TopBarWeatherIcon ? (
              <span style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", width:24, height:24, borderRadius:999, background:getWeatherIconTone(weather.code).bg, color:getWeatherIconTone(weather.code).color, border:`1px solid ${getWeatherIconTone(weather.code).border}` }}>
                <TopBarWeatherIcon size={14} />
              </span>
            ) : null}
            Glasgow - {weather.temp}°C
          </div>
        )}

        {!proj && todayEvent && (
          <div style={{ padding:"4px 12px", borderRadius:20, background: todayEvent.type==="holiday"?"#fee2e2":todayEvent.type==="inservice"?"#dbeafe":"#fef3c7", border:`1.5px solid ${todayEvent.type==="holiday"?"#fca5a5":todayEvent.type==="inservice"?"#93c5fd":"#fcd34d"}`, fontFamily:ff, fontSize:13, color:theme.textColor }}>
            {todayEvent.badge} {todayEvent.label}
          </div>
        )}

        <div style={{ marginLeft:"auto", display:"flex", gap:6, alignItems:"center" }}>
          {screenMode === "meeting"
            ? <button className="mm-btn" onClick={() => setMode("walkin")} style={{ padding:"5px 14px", borderRadius:20, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:theme.textColor, fontFamily:ff, fontSize:13 }}>ðŸ• Walk-In</button>
            : !isWeekend && <button className="mm-btn" onClick={() => setMode("meeting")} style={{ padding:"5px 14px", borderRadius:20, border:`2px solid ${theme.accent}`, background:`${theme.accent}18`, color:theme.accent, fontFamily:ff, fontSize:13 }}>â˜€ï¸ Start Meeting</button>
          }
          <button className="mm-btn" onClick={() => updateSettings({ projectorMode: !proj })} style={{ padding:"5px 14px", borderRadius:20, border:`1.5px solid ${proj?theme.accent:theme.cardBorder}`, background:proj?`${theme.accent}20`:theme.cardBg, color:proj?theme.accent:theme.textColor, fontFamily:ff, fontSize:13 }}>ðŸ“º {proj?"On":"Projector"}</button>
          <button className="mm-btn" data-testid="btn-settings" onClick={() => { setShowCustomiser(true); setPinVerified(false); setPinInput(""); }} style={{ padding:"5px 14px", borderRadius:20, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:theme.textColor, fontFamily:ff, fontSize:13 }}>âš™ï¸ Settings</button>
        </div>
      </div>

      {/* â•â•â• WALK-IN WEEKEND MODE â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {screenMode === "walkin" && isWeekend && (
        <div style={{ flex:1, position:"relative", zIndex:5, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:20, padding:"20px 40px", overflow:"hidden" }}>
          <motion.div initial={{ opacity:0, y:-20 }} animate={{ opacity:1, y:0 }} style={{ textAlign:"center" }}>
            <div style={{ fontFamily:ff, fontSize: proj?80:56, color:theme.textColor, lineHeight:1.1 }}>
              {weekendName === "Sunday" ? "ðŸŒž" : "ðŸŽ‰"} It's {weekendName}!
            </div>
            <div style={{ fontFamily:ff, fontSize: proj?38:28, color:theme.accent, marginTop:8 }}>No school today!</div>
          </motion.div>

          <motion.div key={minuteKey} initial={calm?{}:{scale:1.04,opacity:0.8}} animate={{scale:1,opacity:1}} transition={{duration:0.4}}
            style={{ fontFamily:ff, fontSize: proj?160:130, color:theme.textColor, lineHeight:1, letterSpacing:4, textShadow:`0 2px 24px ${theme.accent}33` }}>
            {pad2(hours)}<span style={{ animation:"colonBreath 2s ease-in-out infinite", display:"inline-block", color:theme.accent }}>:</span>{pad2(minutes)}
          </motion.div>

          <div style={{ fontFamily:ff, fontSize: proj?40:30, color:`${theme.textColor}99` }}>{dateStr}</div>

          <div style={{ width:"100%", maxWidth:700, display:"flex", flexDirection:"column", gap:12, marginTop:8 }}>
            <WeatherPanel />
            {nextHoliday && <NextHolidayPanel />}
          </div>
        </div>
      )}

      {/* â•â•â• WALK-IN NORMAL MODE â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {screenMode === "walkin" && !isWeekend && (
        <div style={{ flex:1, minHeight:0, position:"relative", zIndex:5, display:"flex", flexDirection:"column", overflow:"hidden" }}>
          {/* GIANT CLOCK BLOCK */}
          <div style={{ flex:"0 0 auto", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4, padding:"6px 20px 2px",
            cursor:"pointer" }}
            onMouseDown={() => { longPressTimer.current = setTimeout(() => { setShowCustomiser(true); setPinVerified(false); }, 700); }}
            onMouseUp={() => { if (longPressTimer.current) clearTimeout(longPressTimer.current); }}
          >
            <motion.div initial={{ opacity:0, y:-20 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6 }}
              style={{ fontFamily:ff, fontSize: proj?44:36, color:theme.textColor, textAlign:"center" }}>
              {dateStr}
            </motion.div>

            <motion.div key={minuteKey} initial={calm?{}:{scale:1.05,opacity:0.8}} animate={{scale:1,opacity:1}} transition={{duration:0.45,ease:"easeOut"}}
              style={{ fontFamily:ff, color:theme.textColor, lineHeight:0.9, letterSpacing:4, display:"flex", alignItems:"flex-end", gap:0 }}>
              <span style={{ fontSize: proj?180:150 }}>{pad2(hours)}</span>
              <span style={{ animation:"colonBreath 2s ease-in-out infinite", display:"inline-block", color:theme.accent, fontSize: proj?160:130, marginBottom:6 }}>:</span>
              <span style={{ fontSize: proj?180:150 }}>{pad2(minutes)}</span>
              {!proj && (
                <>
                  <span style={{ color:`${theme.textColor}40`, fontSize:56, marginBottom:8, marginLeft:6 }}>:</span>
                  <span style={{ color:`${theme.textColor}40`, fontSize:56, marginBottom:8 }}>{pad2(seconds)}</span>
                </>
              )}
            </motion.div>

            <div style={{ fontFamily:ff, fontSize: proj?22:22, color:theme.accent, textAlign:"center" }}>
              {greetingText}
            </div>
          </div>

          {/* BOTTOM ROW: Do Now + Weather/Holiday */}
          <div style={{ flex:1, minHeight:0, display:"flex", gap:10, padding:"6px 12px 10px", overflow:"hidden" }}>
            {/* DO NOW */}
            <div style={{ flex:"0 0 56%", minHeight:0, ...card({ display:"flex", flexDirection:"column", gap:8, padding:"12px 16px", borderLeft:`5px solid ${theme.accent}` }) }}>
              <div style={{ fontFamily:ff, fontSize: proj?28:23, color:theme.textColor, flexShrink:0 }}>{doNowTitle}</div>
              <div style={{ flex:1, minHeight:0, display:"flex", flexDirection:"column", gap:7, overflow:"hidden", justifyContent:"center" }}>
                {visibleDoNowItems.map((item, i) => (
                  <div key={i} className="donow-item" data-testid={`donow-item-${i}`}
                    style={{ display:"flex", alignItems:"center", gap:14, padding:"11px 16px", borderRadius:16,
                      minHeight:60, background:`${theme.accent}0e`,
                      border:`2px solid ${theme.cardBorder}`,
                      borderLeft:`5px solid ${theme.accent}` }}>
                    <span style={{ fontSize:36, flexShrink:0, lineHeight:1 }}>{item.icon || "ðŸ“‹"}</span>
                    <span style={{ fontFamily:ff, fontSize: proj?28:24, color:theme.textColor, lineHeight:1.25 }}>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT: Weather + Next Holiday + Countdown */}
            <div style={{ flex:1, minHeight:0, display:"flex", flexDirection:"column", gap:8, overflow:"hidden" }}>
              <div style={{ flex:"0 0 auto" }}><WeatherPanel compact={false} /></div>
              {nextHoliday && <div style={{ flex:"0 0 auto" }}><NextHolidayPanel compact={!proj} /></div>}
              {/* Countdown */}
              <div style={{ flex:1, ...card({ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4, padding:"10px 14px", position:"relative" }) }}>
                {countdownDisplay ? (
                  <>
                    <div style={{ fontFamily:ff, fontSize:12, color:`${theme.textColor}66`, textTransform:"uppercase", letterSpacing:2 }}>Morning Meeting starts in</div>
                    <div style={{ fontFamily:ff, fontSize: proj?52:44, color:theme.accent, lineHeight:1.1, textAlign:"center" }}>{countdownDisplay}</div>
                    <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                      <button className="mm-btn" onClick={() => setMode("meeting")} style={{ padding:"5px 14px", borderRadius:20, border:`1.5px solid ${theme.accent}`, background:`${theme.accent}15`, color:theme.accent, fontFamily:ff, fontSize:13 }}>â–¶ Start now</button>
                      <button className="mm-btn" title="Toggle countdown format" onClick={() => setCountdownFmt(f => f==="words"?"clock":"words")} style={{ padding:"5px 10px", borderRadius:20, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:`${theme.textColor}77`, fontFamily:ff, fontSize:12 }}>{countdownFmt==="words"?"â±":"ðŸ’¬"}</button>
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign:"center" }}>
                    <div style={{ fontFamily:ff, fontSize:20, color:theme.accent }}>Morning Meeting time! â˜€ï¸</div>
                    <button className="mm-btn" onClick={() => setMode("meeting")} style={{ marginTop:8, padding:"6px 18px", borderRadius:20, border:`2px solid ${theme.accent}`, background:`${theme.accent}18`, color:theme.accent, fontFamily:ff, fontSize:14 }}>â–¶ Go to Meeting</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â• MEETING MODE â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {screenMode === "meeting" && (
        <div style={{ flex:1, minHeight:0, position:"relative", zIndex:5, display:"flex", flexDirection:"column", overflow:"hidden", padding:"8px 12px 6px", gap:8 }}>
          {/* MAIN GRID: left=Discussion, right=3-row column */}
          <div style={{ flex:1, minHeight:0, display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, overflow:"hidden" }}>

            {/* DISCUSSION GENERATOR â€” full left column */}
            <motion.div initial={{ opacity:0, y:14 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.04 }}
              style={{ ...card({ padding:"14px 16px", display:"flex", flexDirection:"column", gap:10 }) }}>
              <div style={{ fontFamily:ff, fontSize:22, color:theme.textColor, flexShrink:0 }}>ðŸ’¬ Discussion</div>

              {/* Category chips */}
              <div style={{ display:"flex", gap:5, flexWrap:"wrap", flexShrink:0 }}>
                {CATEGORIES.map(c => (
                  <button key={c} className="mm-btn" onClick={() => { if(!promptLocked) setSelCategory(c); }}
                    style={{ padding:"4px 10px", borderRadius:20, border:`2px solid ${selCategory===c?theme.accent:theme.cardBorder}`, background:selCategory===c?`${theme.accent}20`:theme.cardBg, color:selCategory===c?theme.accent:theme.textColor, fontFamily:ff, fontSize:12 }}>
                    {CAT_LABELS[c]}
                  </button>
                ))}
              </div>

              {/* Difficulty */}
              <div style={{ display:"flex", gap:6, flexShrink:0 }}>
                {DIFFICULTIES.map(d => (
                  <button key={d} className="mm-btn" onClick={() => { if(!promptLocked) setSelDifficulty(d); }}
                    style={{ flex:1, padding:"5px 8px", borderRadius:16, border:`2px solid ${selDifficulty===d?theme.textColor:theme.cardBorder}`, background:selDifficulty===d?`${theme.textColor}15`:theme.cardBg, color:selDifficulty===d?theme.textColor:`${theme.textColor}66`, fontFamily:ff, fontSize:13, textAlign:"center" }}>
                    {d==="Support"?"ðŸŸ¢":d==="Core"?"ðŸŸ¡":"ðŸ”´"} {d}
                  </button>
                ))}
              </div>

              {/* Prompt */}
              <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", gap:10, overflow:"hidden" }}>
                <AnimatePresence mode="wait">
                  {currentPrompt ? (
                    <motion.div key={currentPrompt.prompt} initial={{opacity:0,x:-16}} animate={{opacity:1,x:0}} exit={{opacity:0,x:16}} transition={{duration:0.3}} style={{display:"flex",flexDirection:"column",gap:10}}>
                      <div style={{ fontFamily:ff, fontSize: proj?26:24, color:theme.textColor, lineHeight:1.4 }}>{currentPrompt.prompt}</div>
                      <div style={{ fontFamily:ff, fontSize: proj?19:17, color:theme.accent, fontStyle:"italic", lineHeight:1.35 }}>ðŸ’­ {currentPrompt.followUp}</div>
                      <div style={{ display:"flex", flexWrap:"wrap", gap:5 }}>
                        {currentPrompt.stems.map((s,i) => (
                          <span key={i} style={{ padding:"4px 10px", borderRadius:12, background:`${theme.accent}15`, border:`1.5px solid ${theme.accent}44`, fontFamily:ff, fontSize:13, color:theme.accent }}>{s}</span>
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    <div style={{ fontFamily:ff, fontSize:16, color:`${theme.textColor}55`, textAlign:"center" }}>No prompts â€” try a different filter</div>
                  )}
                </AnimatePresence>
              </div>

              {/* Timer */}
              {discussTimer > 0 && (
                <div style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 12px", borderRadius:12, background:`${theme.accent}12`, border:`1.5px solid ${theme.accent}44`, flexShrink:0 }}>
                  <span style={{ fontFamily:ff, fontSize:22, color:discussTimer<30?"#dc2626":theme.accent }}>â± {pad2(Math.floor(discussTimer/60))}:{pad2(discussTimer%60)}</span>
                  <button className="mm-btn" onClick={() => setTimerRunning(r=>!r)} style={{ padding:"3px 10px", borderRadius:10, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:theme.textColor, fontFamily:ff, fontSize:13 }}>{timerRunning?"â¸":"â–¶"}</button>
                </div>
              )}

              <div style={{ display:"flex", gap:6, flexShrink:0, flexWrap:"wrap" }}>
                <button className="mm-btn" onClick={() => { setPromptLocked(false); pickNewPrompt(); }} style={{ flex:1, padding:"7px 10px", borderRadius:14, border:`2px solid ${theme.accent}`, background:`${theme.accent}15`, color:theme.accent, fontFamily:ff, fontSize:14 }}>ðŸŽ² New prompt</button>
                <button className="mm-btn" onClick={() => { if(currentPrompt){ setPromptLocked(!promptLocked); try { promptLocked ? localStorage.removeItem(`mm_discussion_${todayKey()}`) : localStorage.setItem(`mm_discussion_${todayKey()}`, JSON.stringify(currentPrompt)); } catch {} } }} style={{ padding:"7px 12px", borderRadius:14, border:`2px solid ${theme.cardBorder}`, background:promptLocked?`${theme.accent}12`:theme.cardBg, color:promptLocked?theme.accent:theme.textColor, fontFamily:ff, fontSize:14 }}>{promptLocked?"ðŸ”“ Unlock":"ðŸ”’ Keep"}</button>
                <button className="mm-btn" onClick={() => { setDiscussTimer(120); setTimerRunning(true); }} style={{ padding:"7px 12px", borderRadius:14, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:`${theme.textColor}88`, fontFamily:ff, fontSize:13 }}>â± 2min</button>
              </div>
            </motion.div>

            {/* RIGHT COLUMN: 3 cards stacked */}
            <div style={{ display:"flex", flexDirection:"column", gap:8, overflow:"hidden", minHeight:0 }}>

              {/* WEATHER */}
              <motion.div initial={{ opacity:0, y:14 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.08 }} style={{ flexShrink:0 }}>
                <WeatherPanel compact />
              </motion.div>

              {/* RIDDLE */}
              <motion.div initial={{ opacity:0, y:14 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.12 }}
                style={{ ...card({ padding:"12px 16px", display:"flex", flexDirection:"column", gap:8, flex:1, overflow:"hidden" }) }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0 }}>
                  <span style={{ fontFamily:ff, fontSize:20, color:theme.textColor }}>ðŸŽ­ Riddle of the Day</span>
                  {todayRiddle && <span style={{ padding:"3px 10px", borderRadius:10, background:`${theme.accent}18`, border:`1.5px solid ${theme.accent}44`, fontFamily:ff, fontSize:12, color:theme.accent, marginLeft:"auto" }}>{todayRiddle.difficulty}</span>}
                </div>

                <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", gap:8, overflow:"hidden" }}>
                  {todayRiddle ? (
                    <>
                      <div style={{ fontFamily:ff, fontSize: proj?22:20, color:theme.textColor, lineHeight:1.4 }}>"{todayRiddle.riddle}"</div>
                      <AnimatePresence>
                        {hintShown && <motion.div key="hint" initial={{opacity:0,height:0}} animate={{opacity:1,height:"auto"}} exit={{opacity:0,height:0}} style={{ fontFamily:ff, fontSize:15, color:"#92400e", fontStyle:"italic" }}>ðŸ’¡ {todayRiddle.hint}</motion.div>}
                        {answerShown && (
                          <motion.div key="answer" initial={{opacity:0,scale:0.8}} animate={{opacity:1,scale:1}} transition={{type:"spring",stiffness:320,damping:22}}
                            style={{ fontFamily:ff, fontSize: proj?22:20, color:"#166534", padding:"8px 14px", borderRadius:14, background:"#dcfce7", border:"2px solid #86efac", position:"relative" }}>
                            âœ… {todayRiddle.answer}
                            {confetti && [..."ðŸŽ‰ðŸŒŸâœ¨ðŸ’«â­"].map((e,i) => (
                              <span key={i} style={{ position:"absolute", fontSize:20, top:-12, left:`${15+i*18}%`, animation:`leafSpin 0.7s ease-out ${i*0.08}s forwards`, pointerEvents:"none" }}>{e}</span>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : <div style={{ fontFamily:ff, fontSize:15, color:`${theme.textColor}44`, textAlign:"center" }}>Loading riddleâ€¦</div>}
                </div>

                <div style={{ display:"flex", gap:5, flexShrink:0, flexWrap:"wrap" }}>
                  <button className="mm-btn" onClick={() => setHintShown(h=>!h)} style={{ flex:1, padding:"6px 8px", borderRadius:12, border:"2px solid #fde68a", background:"#fffbeb", color:"#92400e", fontFamily:ff, fontSize:13 }}>ðŸ’¡ {hintShown?"Hide":"Hint"}</button>
                  <button className="mm-btn" onClick={() => { setAnswerShown(a=>!a); if(!answerShown){ setConfetti(true); setTimeout(()=>setConfetti(false),1000); } }} style={{ flex:1, padding:"6px 8px", borderRadius:12, border:"2px solid #86efac", background:"#f0fdf4", color:"#166534", fontFamily:ff, fontSize:13 }}>âœ… {answerShown?"Hide":"Reveal"}</button>
                  <button className="mm-btn" onClick={() => { setHintShown(false); setAnswerShown(false); const p = settings.riddleDifficulty==="Any"?riddles:riddles.filter(r=>r.difficulty===settings.riddleDifficulty); setTodayRiddle(p[Math.floor(Math.random()*p.length)]); try{localStorage.removeItem(`mm_riddle_${todayKey()}`);}catch{} }} style={{ padding:"6px 10px", borderRadius:12, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:`${theme.textColor}88`, fontFamily:ff, fontSize:13 }}>ðŸŽ²</button>
                  <button className="mm-btn" onClick={() => { if(todayRiddle) try{localStorage.setItem(`mm_riddle_${todayKey()}`,JSON.stringify(todayRiddle));}catch{} }} style={{ padding:"6px 10px", borderRadius:12, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:`${theme.textColor}88`, fontFamily:ff, fontSize:13 }}>ðŸ“Œ</button>
                </div>
              </motion.div>

              {/* NEXT HOLIDAY */}
              {nextHoliday && (
                <motion.div initial={{ opacity:0, y:14 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.16 }} style={{ flexShrink:0 }}>
                  <NextHolidayPanel compact />
                </motion.div>
              )}

              {/* Calendar button */}
              <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.2 }} style={{ flexShrink:0 }}>
                <button className="mm-btn" onClick={() => setShowCalendar(true)} style={{ width:"100%", padding:"8px", borderRadius:14, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:theme.textColor, fontFamily:ff, fontSize:13 }}>ðŸ“… View GCC School Calendar</button>
              </motion.div>
            </div>
          </div>

          {/* WORD / NUMBER OF DAY â€” HUGE bottom bar */}
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.2 }}
            style={{ flexShrink:0, height:110, overflow:"hidden", ...card({ padding:"8px 20px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:16 }) }}>
            <div style={{ display:"flex", flexDirection:"column", gap:4, flexShrink:0 }}>
              <button className="mm-btn" onClick={()=>updateSettings({wordOrNumber:"word"})} style={{ padding:"3px 10px", borderRadius:20, border:`2px solid ${settings.wordOrNumber==="word"?theme.accent:theme.cardBorder}`, background:settings.wordOrNumber==="word"?`${theme.accent}20`:theme.cardBg, color:settings.wordOrNumber==="word"?theme.accent:theme.textColor, fontFamily:ff, fontSize:12 }}>ðŸ”¤ Word</button>
              <button className="mm-btn" onClick={()=>updateSettings({wordOrNumber:"number"})} style={{ padding:"3px 10px", borderRadius:20, border:`2px solid ${settings.wordOrNumber==="number"?theme.accent:theme.cardBorder}`, background:settings.wordOrNumber==="number"?`${theme.accent}20`:theme.cardBg, color:settings.wordOrNumber==="number"?theme.accent:theme.textColor, fontFamily:ff, fontSize:12 }}>ðŸ”¢ Number</button>
            </div>

            {settings.wordOrNumber === "word" ? (
              <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:12, lineHeight:1 }}>
                <div style={{ textAlign:"center", animation:calm?"none":"wordBounce 4s ease-in-out infinite" }}>
                  <div style={{ fontFamily:ff, fontSize: proj?84:70, color:theme.accent, letterSpacing:5, lineHeight:1 }}>{wordOfDay}</div>
                  <div style={{ fontFamily:ff, fontSize:13, color:`${theme.textColor}55` }}>Word of the Day â€” changes every day</div>
                </div>
                <button className="mm-btn" onClick={shuffleWord} title="Pick a different word"
                  style={{ flexShrink:0, width:44, height:44, borderRadius:"50%", border:`2px solid ${theme.accent}`, background:`${theme.accent}18`, color:theme.accent, fontSize:20, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>ðŸ”€</button>
              </div>
            ) : (
              <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:12, lineHeight:1 }}>
                <div style={{ textAlign:"center" }}>
                  <div style={{ fontFamily:ff, fontSize: proj?84:70, color:theme.accent, lineHeight:1 }}>{numOfDay.toLocaleString()}</div>
                  <div style={{ fontFamily:ff, fontSize:13, color:`${theme.textColor}55` }}>Number of the Day â€” what do you know about it?</div>
                </div>
                <button className="mm-btn" onClick={shuffleNum} title="Pick a different number"
                  style={{ flexShrink:0, width:44, height:44, borderRadius:"50%", border:`2px solid ${theme.accent}`, background:`${theme.accent}18`, color:theme.accent, fontSize:20, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>ðŸ”€</button>
              </div>
            )}

            {/* Kindness input */}
            <div style={{ display:"flex", alignItems:"center", gap:8, minWidth:180, flexShrink:0 }}>
              <span style={{ fontSize:22 }}>ðŸ’›</span>
              <input value={kindness} onChange={e=>setKindness(e.target.value)} placeholder="Kind words todayâ€¦" style={{ flex:1, border:"none", borderBottom:`2px solid ${theme.cardBorder}`, padding:"4px 6px", fontSize:14, background:"transparent", color:theme.textColor, fontFamily:ff }} />
            </div>
          </motion.div>
        </div>
      )}

      {/* â•â•â• CALENDAR MODAL â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <AnimatePresence>
        {showCalendar && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setShowCalendar(false)}
            style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:8888, padding:16 }}>
            <motion.div initial={{scale:0.9,opacity:0}} animate={{scale:1,opacity:1}} exit={{scale:0.9,opacity:0}}
              onClick={e=>e.stopPropagation()} style={{ background:"white", border:`2px solid ${theme.cardBorder}`, borderRadius:24, width:"min(620px,94vw)", maxHeight:"88vh", overflow:"auto", padding:22 }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
                <div style={{ fontFamily:ff, fontSize:20, color:theme.textColor }}>ðŸ“… GCC School Calendar</div>
                <button className="mm-btn" onClick={()=>setShowCalendar(false)} style={{ padding:"4px 12px", borderRadius:10, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:theme.textColor, fontFamily:ff, fontSize:14 }}>âœ• Close</button>
              </div>

              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:16 }}>
                {[nextEvents.nextHol, nextEvents.nextIn, nextEvents.nextEnd].filter(Boolean).map((ev,i) => ev && (
                  <div key={i} style={{ padding:"10px 12px", borderRadius:14, background:theme.cardBg, border:`1.5px solid ${theme.cardBorder}` }}>
                    <div style={{ fontFamily:ff, fontSize:14, color:theme.textColor }}>{ev.badge} {ev.label.slice(0,28)}</div>
                    <div style={{ fontFamily:ff, fontSize:13, color:theme.accent, marginTop:3 }}>in {daysUntil(ev.dateStart)} day{daysUntil(ev.dateStart)===1?"":"s"}</div>
                  </div>
                ))}
              </div>

              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
                <button className="mm-btn" onClick={()=>setCalMonth(m=>new Date(m.getFullYear(),m.getMonth()-1,1))} style={{ padding:"5px 14px", borderRadius:10, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:theme.textColor, fontFamily:ff, fontSize:14 }}>â—€</button>
                <div style={{ fontFamily:ff, fontSize:18, color:theme.textColor }}>{calMonth.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</div>
                <button className="mm-btn" onClick={()=>setCalMonth(m=>new Date(m.getFullYear(),m.getMonth()+1,1))} style={{ padding:"5px 14px", borderRadius:10, border:`1.5px solid ${theme.cardBorder}`, background:theme.cardBg, color:theme.textColor, fontFamily:ff, fontSize:14 }}>â–¶</button>
              </div>

              <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:3 }}>
                {["Mo","Tu","We","Th","Fr","Sa","Su"].map(d => (
                  <div key={d} style={{ fontFamily:ff, fontSize:11, color:`${theme.textColor}66`, textAlign:"center", padding:"4px 0" }}>{d}</div>
                ))}
                {(() => {
                  const year=calMonth.getFullYear(), mon=calMonth.getMonth();
                  const firstDay=(new Date(year,mon,1).getDay()+6)%7;
                  const days=new Date(year,mon+1,0).getDate();
                  const cells: React.ReactNode[] = [];
                  for(let i=0;i<firstDay;i++) cells.push(<div key={`e${i}`}/>);
                  for(let d=1;d<=days;d++) {
                    const iso=`${year}-${pad2(mon+1)}-${pad2(d)}`;
                    const ev=holidays.find(e=>isDateInRange(iso,e.dateStart,e.dateEnd));
                    const isToday=iso===todayISO;
                    cells.push(
                      <div key={d} title={ev?`${ev.badge} ${ev.label}`:""} style={{ aspectRatio:"1", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:8, fontSize:12, fontFamily:ff, cursor:ev?"help":"default",
                        background: isToday?theme.accent:ev?.type==="holiday"?"#fee2e2":ev?.type==="inservice"?"#dbeafe":ev?.type==="termend"||ev?.type==="termstart"?"#fef3c7":"transparent",
                        border:`2px solid ${isToday?theme.accent:ev?"#e2e8f0":"transparent"}`,
                        color: isToday?"white":theme.textColor }}>
                        <span>{d}</span>
                        {ev && <span style={{fontSize:8}}>{ev.badge}</span>}
                      </div>
                    );
                  }
                  return cells;
                })()}
              </div>

              <div style={{ display:"flex", gap:14, marginTop:14, flexWrap:"wrap" }}>
                {[["#fee2e2","Holiday"],["#dbeafe","In-service"],["#fef3c7","Term start/end"]].map(([c,l])=>(
                  <div key={l} style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ width:14, height:14, borderRadius:4, background:c, border:"1px solid #e2e8f0" }}/>
                    <span style={{ fontFamily:ff, fontSize:12, color:`${theme.textColor}88` }}>{l}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* â•â•â• TEACHER CUSTOMISER â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <AnimatePresence>
        {showCustomiser && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setShowCustomiser(false)}
            style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", zIndex:9999 }}>
            <motion.div initial={{x:"100%"}} animate={{x:0}} exit={{x:"100%"}} transition={{type:"spring",stiffness:300,damping:35}}
              onClick={e=>e.stopPropagation()} style={{ position:"absolute", top:0, right:0, bottom:0, width:"min(380px,90vw)", background:"#ffffff", borderLeft:`2px solid ${theme.cardBorder}`, display:"flex", flexDirection:"column", overflow:"hidden" }}>

              <div style={{ padding:"16px 18px", borderBottom:`1px solid #f1f5f9`, display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
                <div style={{ fontFamily:ff, fontSize:18, color:"#0f172a" }}>âš™ï¸ Teacher Settings</div>
                <button className="mm-btn" onClick={()=>setShowCustomiser(false)} style={{ padding:"4px 12px", borderRadius:10, border:"1.5px solid #e2e8f0", background:"#f8fafc", color:"#0f172a", fontFamily:ff, fontSize:14 }}>âœ•</button>
              </div>

              {!pinVerified ? (
                <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:18, padding:24 }}>
                  <div style={{ fontFamily:ff, fontSize:20, color:"#0f172a", textAlign:"center" }}>ðŸ”’ Enter Teacher PIN</div>
                  <div style={{ display:"flex", gap:10 }}>
                    {[0,1,2,3].map(i => <div key={i} style={{ width:18, height:18, borderRadius:"50%", background:pinInput.length>i?theme.accent:"#e2e8f0" }}/>)}
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
                    {["1","2","3","4","5","6","7","8","9","â†","0","âœ“"].map(d => (
                      <button key={d} className="mm-btn" onClick={()=>{ if(d==="â†") setPinInput(p=>p.slice(0,-1)); else if(d!=="âœ“") handlePinDigit(d); }}
                        style={{ padding:"14px", borderRadius:14, border:`2px solid ${theme.cardBorder}`, background:"#f8fafc", color:"#0f172a", fontFamily:ff, fontSize:22, cursor:"pointer" }}>{d}</button>
                    ))}
                  </div>
                  <div style={{ fontFamily:ff, fontSize:13, color:"#94a3b8" }}>PIN: 1234</div>
                </div>
              ) : (
                <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
                  <div style={{ display:"flex", gap:4, padding:"8px 12px", flexWrap:"wrap", borderBottom:"1px solid #f1f5f9", flexShrink:0 }}>
                    {["greeting","switch","donow","riddle","holidays","anim"].map(t => (
                      <button key={t} className="mm-btn" onClick={()=>setCustomiserTab(t)} style={{ padding:"4px 12px", borderRadius:20, border:`1.5px solid ${customiserTab===t?theme.accent:"#e2e8f0"}`, background:customiserTab===t?`${theme.accent}18`:"#f8fafc", color:customiserTab===t?theme.accent:"#64748b", fontFamily:ff, fontSize:12 }}>
                        {t==="greeting"?"ðŸ‘‹":t==="switch"?"â±":t==="donow"?"ðŸ“‹":t==="riddle"?"ðŸŽ­":t==="holidays"?"ðŸ“…":"âœ¨"} {t.charAt(0).toUpperCase()+t.slice(1)}
                      </button>
                    ))}
                  </div>

                  <div style={{ flex:1, overflowY:"auto", padding:16, display:"flex", flexDirection:"column", gap:12 }}>
                    {customiserTab==="greeting" && (<>
                      <CLabel>Greeting text</CLabel>
                      <input value={greetingText} onChange={e=>updateSettings({greeting:e.target.value})} style={{ width:"100%", padding:"8px 12px", borderRadius:10, border:"1.5px solid #e2e8f0", background:"#f8fafc", color:"#0f172a", fontFamily:ff, fontSize:14 }} />
                    </>)}

                    {customiserTab==="switch" && (<>
                      <CLabel>Auto-switch to Meeting</CLabel>
                      <div style={{ display:"flex", gap:6 }}>
                        <CBtn active={settings.autoSwitch} onClick={()=>updateSettings({autoSwitch:true})} accent="#22c55e">ON</CBtn>
                        <CBtn active={!settings.autoSwitch} onClick={()=>updateSettings({autoSwitch:false})} accent="#ef4444">OFF</CBtn>
                      </div>
                      <CLabel>Switch time</CLabel>
                      <input type="time" value={settings.switchTime} onChange={e=>updateSettings({switchTime:e.target.value})} style={{ padding:"8px 12px", borderRadius:10, border:"1.5px solid #e2e8f0", background:"#f8fafc", color:"#0f172a", fontFamily:ff, fontSize:16 }} />
                      <button className="mm-btn" onClick={()=>{ try{localStorage.removeItem(`mm_mode_${todayKey()}`);}catch{} setScreenMode("walkin"); }} style={{ padding:"7px 14px", borderRadius:12, border:"1.5px solid #fca5a5", background:"#fff1f2", color:"#dc2626", fontFamily:ff, fontSize:13 }}>ðŸ”„ Reset today's mode</button>
                    </>)}

                    {customiserTab==="donow" && (<>
                      <CLabel>Do Now title</CLabel>
                      <input value={doNowTitle} onChange={e=>{ setDoNowTitle(e.target.value); try{localStorage.setItem("mm_donow_title",e.target.value);}catch{} }} style={{ width:"100%", padding:"8px 12px", borderRadius:10, border:"1.5px solid #e2e8f0", background:"#f8fafc", color:"#0f172a", fontFamily:ff, fontSize:14 }} />
                      <CLabel>Items &amp; Icons</CLabel>
                      {doNowItems.map((item,i)=>(
                        <div key={i} style={{ display:"flex", flexDirection:"column", gap:5, padding:"8px 10px", borderRadius:12, border:"1.5px solid #e2e8f0", background:"#f8fafc" }}>
                          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                            <span style={{ fontSize:24 }}>{item.icon || "ðŸ“‹"}</span>
                            <input value={item.text} onChange={e=>setDoNowItems(prev=>prev.map((it,idx)=>idx===i?{...it,text:e.target.value}:it))} style={{ flex:1, padding:"5px 8px", borderRadius:8, border:"1px solid #e2e8f0", background:"white", color:"#0f172a", fontFamily:ff, fontSize:13 }} />
                            <button className="mm-btn" onClick={()=>setDoNowItems(prev=>prev.filter((_,idx)=>idx!==i))} style={{ padding:"4px 10px", borderRadius:8, border:"1px solid #fca5a5", background:"#fff1f2", color:"#dc2626", fontFamily:ff, fontSize:12 }}>âœ•</button>
                          </div>
                          <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
                            {["âœï¸","ðŸ“–","ðŸ“…","ðŸ”¢","ðŸŽ¨","ðŸŽµ","ðŸƒ","ðŸ“","ðŸ”","ðŸ’¡","ðŸ—£ï¸","ðŸ–Šï¸","ðŸ§ ","ðŸŒ","â°","ðŸŽ¯"].map(emoji=>(
                              <button key={emoji} className="mm-btn" onClick={()=>setDoNowItems(prev=>prev.map((it,idx)=>idx===i?{...it,icon:emoji}:it))}
                                style={{ fontSize:18, padding:"3px 5px", borderRadius:8, border:`2px solid ${item.icon===emoji?theme.accent:"#e2e8f0"}`, background:item.icon===emoji?`${theme.accent}18`:"white", cursor:"pointer" }}>{emoji}</button>
                            ))}
                          </div>
                        </div>
                      ))}
                      {doNowItems.length < 6 && (
                        <button className="mm-btn" onClick={()=>setDoNowItems(prev=>[...prev,{text:"",icon:"ðŸ“‹"}])} style={{ padding:"7px", borderRadius:10, border:`1.5px dashed ${theme.accent}`, background:"transparent", color:theme.accent, fontFamily:ff, fontSize:13, width:"100%" }}>+ Add item</button>
                      )}
                    </>)}

                    {customiserTab==="riddle" && (<>
                      <CLabel>Riddle difficulty</CLabel>
                      <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
                        {["Any","Easy","Medium","Hard"].map(d=>(
                          <CBtn key={d} active={settings.riddleDifficulty===d} onClick={()=>updateSettings({riddleDifficulty:d as any})} accent={theme.accent}>{d}</CBtn>
                        ))}
                      </div>
                    </>)}

                    {customiserTab==="holidays" && (<>
                      <CLabel>Use GCC holidays</CLabel>
                      <div style={{ display:"flex", gap:6 }}>
                        <CBtn active={settings.useGccHolidays} onClick={()=>updateSettings({useGccHolidays:true})} accent="#22c55e">ON</CBtn>
                        <CBtn active={!settings.useGccHolidays} onClick={()=>updateSettings({useGccHolidays:false})} accent="#ef4444">OFF</CBtn>
                      </div>
                      <button className="mm-btn" onClick={()=>{ setShowCustomiser(false); setShowCalendar(true); }} style={{ padding:"8px 14px", borderRadius:12, border:`1.5px solid ${theme.accent}`, background:`${theme.accent}12`, color:theme.accent, fontFamily:ff, fontSize:14, textAlign:"center" }}>ðŸ“… View Full Calendar</button>
                    </>)}

                    {customiserTab==="anim" && (<>
                      <CLabel>Animations</CLabel>
                      <div style={{ display:"flex", gap:5 }}>
                        {(["off","calm","full"] as const).map(m=>(
                          <CBtn key={m} active={settings.animMode===m} onClick={()=>updateSettings({animMode:m})} accent={theme.accent}>{m.charAt(0).toUpperCase()+m.slice(1)}</CBtn>
                        ))}
                      </div>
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

// â”€â”€â”€ CUSTOMISER HELPERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function CLabel({ children }: { children: React.ReactNode }) {
  return <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:11, color:"#94a3b8", textTransform:"uppercase", letterSpacing:1.5, marginTop:4 }}>{children}</div>;
}
function CBtn({ children, active, onClick, accent }: { children: React.ReactNode; active: boolean; onClick: () => void; accent: string }) {
  return (
    <button className="mm-btn" onClick={onClick} style={{ flex:1, padding:"7px 10px", borderRadius:12, border:`1.5px solid ${active?accent:"#e2e8f0"}`, background:active?`${accent}18`:"#f8fafc", color:active?accent:"#64748b", fontFamily:"'Fredoka One',cursive", fontSize:13, cursor:"pointer" }}>
      {children}
    </button>
  );
}
