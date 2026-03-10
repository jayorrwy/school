export const EMOTIONS = [
  { key: "joy",           label: "Joy",           icon: "Sun",           bgFrom: "#fef9c3", bgTo: "#fbbf24", border: "#f59e0b", emoji: "😄" },
  { key: "sadness",       label: "Sadness",        icon: "Droplets",      bgFrom: "#dbeafe", bgTo: "#93c5fd", border: "#3b82f6", emoji: "🥺" },
  { key: "anger",         label: "Anger",          icon: "Flame",         bgFrom: "#fee2e2", bgTo: "#f87171", border: "#ef4444", emoji: "😤" },
  { key: "fear",          label: "Fear",           icon: "AlertTriangle", bgFrom: "#f3e8ff", bgTo: "#c084fc", border: "#a855f7", emoji: "😨" },
  { key: "disgust",       label: "Disgust",        icon: "Leaf",          bgFrom: "#dcfce7", bgTo: "#86efac", border: "#22c55e", emoji: "😒" },
  { key: "anxiety",       label: "Anxiety",        icon: "Wind",          bgFrom: "#fef3c7", bgTo: "#fcd34d", border: "#f59e0b", emoji: "😰" },
  { key: "envy",          label: "Envy",           icon: "Gem",           bgFrom: "#d1fae5", bgTo: "#6ee7b7", border: "#10b981", emoji: "😏" },
  { key: "embarrassment", label: "Embarrassment",  icon: "Heart",         bgFrom: "#fce7f3", bgTo: "#f9a8d4", border: "#ec4899", emoji: "😳" },
  { key: "ennui",         label: "Ennui",          icon: "Moon",          bgFrom: "#e0e7ff", bgTo: "#a5b4fc", border: "#6366f1", emoji: "😶" },
  { key: "nostalgia",     label: "Nostalgia",      icon: "Star",          bgFrom: "#fef9c3", bgTo: "#fde68a", border: "#d97706", emoji: "🥹" },
] as const;

export type EmotionKey = typeof EMOTIONS[number]["key"];

export const HELP_OPTIONS = [
  { key: "quiet_minute",  label: "Quiet minute",       emoji: "🤫" },
  { key: "talk_teacher",  label: "Talk to teacher",    emoji: "🧑‍🏫" },
  { key: "talk_friend",   label: "Talk to a friend",   emoji: "🤝" },
  { key: "water",         label: "Drink water",        emoji: "💧" },
  { key: "breathing",     label: "Breathing",          emoji: "🌬️" },
] as const;

export type HelpKey = typeof HELP_OPTIONS[number]["key"];

export const CONTEXT_OPTIONS = [
  { key: "home",    label: "Home / family",    emoji: "🏠", bgFrom: "#fef9c3", bgTo: "#fde68a", border: "#d97706" },
  { key: "school",  label: "School / learning", emoji: "🏫", bgFrom: "#dbeafe", bgTo: "#93c5fd", border: "#3b82f6" },
  { key: "friends", label: "Friends / social",  emoji: "👫", bgFrom: "#dcfce7", bgTo: "#86efac", border: "#22c55e" },
  { key: "other",   label: "Something else",    emoji: "🌍", bgFrom: "#f3e8ff", bgTo: "#c084fc", border: "#a855f7" },
] as const;

export type ContextKey = typeof CONTEXT_OPTIONS[number]["key"];

export const CONCERN_EMOTIONS = new Set([
  "sadness", "anger", "fear", "disgust", "anxiety", "embarrassment", "ennui", "envy",
]);

export const HIGH_CONCERN = new Set(["anger", "anxiety", "fear", "sadness"]);

export const PERIODS = [
  { key: "P1",       label: "Period 1",  time: "09:00–10:30", startH: 9,  startM: 0,  endH: 10, endM: 30 },
  { key: "PLAYTIME", label: "Playtime",  time: "10:30–10:45", startH: 10, startM: 30, endH: 10, endM: 45 },
  { key: "P2",       label: "Period 2",  time: "10:45–12:00", startH: 10, startM: 45, endH: 12, endM: 0  },
  { key: "LUNCH",    label: "Lunch",     time: "12:00–12:45", startH: 12, startM: 0,  endH: 12, endM: 45 },
  { key: "P3",       label: "Period 3",  time: "12:45–14:00", startH: 12, startM: 45, endH: 14, endM: 0  },
  { key: "P4",       label: "Period 4",  time: "14:00–15:00", startH: 14, startM: 0,  endH: 15, endM: 0  },
] as const;

export type PeriodKey = typeof PERIODS[number]["key"] | "OTHER";

export function getPeriodKey(): PeriodKey {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const h = parseInt(parts.find((p) => p.type === "hour")!.value);
  const m = parseInt(parts.find((p) => p.type === "minute")!.value);
  const total = h * 60 + m;
  for (const period of PERIODS) {
    const start = period.startH * 60 + period.startM;
    const end   = period.endH   * 60 + period.endM;
    if (total >= start && total < end) return period.key;
  }
  return "OTHER";
}

export function getLocalDateStr(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
}

export function getLocalTimeStr(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

export const CHECKIN_THEMES = {
  "Cotton Candy": { bg: "#fdf4ff", card: "#fae8ff", accent: "#a855f7", soft: "#f5d0fe", text: "#581c87", btn: "#7c3aed" },
  "Ocean Pastels": { bg: "#f0f9ff", card: "#e0f2fe", accent: "#0ea5e9", soft: "#bae6fd", text: "#0c4a6e", btn: "#0284c7" },
  "Sunny Pastels": { bg: "#fffbeb", card: "#fef9c3", accent: "#d97706", soft: "#fde68a", text: "#713f12", btn: "#b45309" },
} as const;

export type ThemeName = keyof typeof CHECKIN_THEMES;

export interface CheckinSettings {
  showHelp: boolean;
  showNostalgia: boolean;
  allowRecheck: boolean;
  showContext: boolean;
  showNote: boolean;
  pin: string;
  theme: ThemeName;
  reduceMotion: boolean;
}

export const DEFAULT_SETTINGS: CheckinSettings = {
  showHelp: true,
  showNostalgia: false,
  allowRecheck: false,
  showContext: true,
  showNote: true,
  pin: "1234",
  theme: "Cotton Candy",
  reduceMotion: false,
};

const SETTINGS_VERSION = 2;

export function resetSettingsIfStale(): void {
  try {
    const raw = localStorage.getItem("p4a.checkin.settings");
    if (!raw) return;
    const stored = JSON.parse(raw);
    if (!stored.__v || stored.__v < SETTINGS_VERSION) {
      const merged = { ...DEFAULT_SETTINGS, ...stored, __v: SETTINGS_VERSION };
      if (stored.__v === undefined || stored.__v < SETTINGS_VERSION) {
        merged.showContext = DEFAULT_SETTINGS.showContext;
        merged.showNote = DEFAULT_SETTINGS.showNote;
      }
      localStorage.setItem("p4a.checkin.settings", JSON.stringify(merged));
    }
  } catch {
    // ignore
  }
}

export function loadSettings(): CheckinSettings {
  try {
    resetSettingsIfStale();
    const raw = localStorage.getItem("p4a.checkin.settings");
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: CheckinSettings): void {
  localStorage.setItem("p4a.checkin.settings", JSON.stringify(s));
}

export function getDoneMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem("p4a.checkin.done");
    if (!raw) return {};
    const stored = JSON.parse(raw);
    if (stored._date !== getLocalDateStr()) return {};
    return stored.map ?? {};
  } catch {
    return {};
  }
}

export function markDone(pupilId: string, periodKey: string): void {
  const map = getDoneMap();
  map[`${pupilId}_${periodKey}`] = new Date().toISOString();
  localStorage.setItem("p4a.checkin.done", JSON.stringify({ _date: getLocalDateStr(), map }));
}

export function isDone(pupilId: string, periodKey: string): boolean {
  const map = getDoneMap();
  return !!map[`${pupilId}_${periodKey}`];
}

export function clearDoneMap(): void {
  localStorage.removeItem("p4a.checkin.done");
}

export function countDoneForPeriod(periodKey: string): number {
  const map = getDoneMap();
  return Object.keys(map).filter((k) => k.endsWith(`_${periodKey}`)).length;
}

export interface QueuedCheckin {
  pupilId: string;
  dateLocal: string;
  timeLocal: string;
  timestampUtc: string;
  periodKey: string;
  emotionKey: string;
  helpKey?: string;
  contextKey?: string;
  note?: string;
}

export function getQueue(): QueuedCheckin[] {
  try {
    const raw = localStorage.getItem("p4a.checkin.queue");
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function addToQueue(item: QueuedCheckin): void {
  const q = getQueue();
  q.push(item);
  localStorage.setItem("p4a.checkin.queue", JSON.stringify(q));
}

export function clearQueue(): void {
  localStorage.removeItem("p4a.checkin.queue");
}
