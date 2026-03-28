export const EMOTIONS = [
  {
    key: "joy",
    label: "Joy",
    childLabel: "Happy and bright",
    helperText: "Feeling cheerful, settled, or glad to be here.",
    category: "positive",
    emoji: "☀️",
    icon: "Sun",
    bgFrom: "#fef08a",
    bgTo: "#facc15",
    border: "#ca8a04",
  },
  {
    key: "sadness",
    label: "Sadness",
    childLabel: "Low and heavy",
    helperText: "Feeling upset, tearful, or a bit down.",
    category: "concern",
    emoji: "🌧️",
    icon: "CloudRain",
    bgFrom: "#bfdbfe",
    bgTo: "#3b82f6",
    border: "#1d4ed8",
  },
  {
    key: "anger",
    label: "Anger",
    childLabel: "Cross and fired up",
    helperText: "Feeling annoyed, upset, or ready to burst.",
    category: "concern",
    emoji: "🔥",
    icon: "Flame",
    bgFrom: "#fecaca",
    bgTo: "#dc2626",
    border: "#991b1b",
  },
  {
    key: "fear",
    label: "Fear",
    childLabel: "Scared and shaky",
    helperText: "Feeling scared, startled, or unsafe.",
    category: "concern",
    emoji: "⚠️",
    icon: "ShieldAlert",
    bgFrom: "#e9d5ff",
    bgTo: "#9333ea",
    border: "#6b21a8",
  },
  {
    key: "disgust",
    label: "Disgust",
    childLabel: "Yuck or put off",
    helperText: "Something feels unpleasant, unfair, or not right.",
    category: "concern",
    emoji: "🌿",
    icon: "Leaf",
    bgFrom: "#bbf7d0",
    bgTo: "#16a34a",
    border: "#166534",
  },
  {
    key: "anxiety",
    label: "Anxiety",
    childLabel: "Worried and wobbly",
    helperText: "Feeling nervous, unsettled, or full of worries.",
    category: "concern",
    emoji: "💨",
    icon: "Wind",
    bgFrom: "#fed7aa",
    bgTo: "#f97316",
    border: "#c2410c",
  },
  {
    key: "envy",
    label: "Envy",
    childLabel: "Left out or jealous",
    helperText: "Wishing you had what someone else has.",
    category: "concern",
    emoji: "💎",
    icon: "Gem",
    bgFrom: "#99f6e4",
    bgTo: "#0d9488",
    border: "#0f766e",
  },
  {
    key: "embarrassment",
    label: "Embarrassment",
    childLabel: "Flushed and awkward",
    helperText: "Feeling shy, uncomfortable, or on the spot.",
    category: "concern",
    emoji: "💗",
    icon: "Heart",
    bgFrom: "#fda4af",
    bgTo: "#e11d48",
    border: "#9f1239",
  },
  {
    key: "ennui",
    label: "Ennui",
    childLabel: "Flat or fed up",
    helperText: "Feeling bored, tired, or not very into things.",
    category: "flat",
    emoji: "🌙",
    icon: "Moon",
    bgFrom: "#bfdbfe",
    bgTo: "#1e40af",
    border: "#1e3a8a",
  },
  {
    key: "nostalgia",
    label: "Nostalgia",
    childLabel: "Warm memories",
    helperText: "Thinking about something special from before.",
    category: "positive",
    emoji: "⭐",
    icon: "Star",
    bgFrom: "#fef08a",
    bgTo: "#d97706",
    border: "#92400e",
  },
] as const;

export type EmotionKey = typeof EMOTIONS[number]["key"];

export const HELP_OPTIONS = [
  { key: "quiet_minute", label: "Quiet minute", helperText: "A calm moment to reset.", icon: "PauseCircle", emoji: "🤫" },
  { key: "talk_teacher", label: "Talk to teacher", helperText: "Let an adult help you.", icon: "MessageCircleHeart", emoji: "🧑‍🏫" },
  { key: "talk_friend", label: "Talk to a friend", helperText: "Chat to someone kind.", icon: "Users", emoji: "🤝" },
  { key: "water", label: "Drink water", helperText: "A small body reset can help.", icon: "GlassWater", emoji: "💧" },
  { key: "breathing", label: "Breathing", helperText: "Slow breaths to feel steadier.", icon: "Wind", emoji: "🌬️" },
] as const;

export type HelpKey = typeof HELP_OPTIONS[number]["key"];

export const CONTEXT_OPTIONS = [
  { key: "home", label: "Home / family", helperText: "Something from home is on my mind.", icon: "House", emoji: "🏠", bgFrom: "#fef9c3", bgTo: "#fde68a", border: "#d97706" },
  { key: "school", label: "School / learning", helperText: "This is linked to work or school.", icon: "School", emoji: "🏫", bgFrom: "#dbeafe", bgTo: "#93c5fd", border: "#3b82f6" },
  { key: "friends", label: "Friends / social", helperText: "It is about playtime, friends, or getting on.", icon: "Users", emoji: "👫", bgFrom: "#dcfce7", bgTo: "#86efac", border: "#22c55e" },
  { key: "other", label: "Something else", helperText: "It does not fit the other choices.", icon: "Shapes", emoji: "🌍", bgFrom: "#f3e8ff", bgTo: "#c084fc", border: "#a855f7" },
] as const;

export type ContextKey = typeof CONTEXT_OPTIONS[number]["key"];

export const CONCERN_EMOTIONS = new Set([
  "sadness",
  "anger",
  "fear",
  "disgust",
  "anxiety",
  "embarrassment",
  "ennui",
  "envy",
]);

export const HIGH_CONCERN = new Set(["anger", "anxiety", "fear", "sadness"]);

export const POSITIVE_EMOTION_KEYS = new Set(["joy", "nostalgia"]);

export const INTENSITY_OPTIONS = [
  { value: 1, label: "Small", positiveLabel: "A little", helperText: "It is there, but not huge." },
  { value: 2, label: "Medium", positiveLabel: "Quite", helperText: "It is noticeable today." },
  { value: 3, label: "Big", positiveLabel: "Very", helperText: "It feels strong right now." },
] as const;

export const NOTE_STARTERS = [
  "I'm worried about...",
  "Something happened at...",
  "I need help with...",
  "I want to tell you...",
] as const;

export const POSITIVE_NOTE_STARTERS = [
  "I'm excited about...",
  "Something nice happened when...",
  "I'm proud because...",
  "Today feels good because...",
] as const;

export const FOLLOW_UP_STATUSES = [
  { key: "none", label: "Seen", shortLabel: "Seen", color: "#64748b", bg: "rgba(100,116,139,0.14)" },
  { key: "spoke", label: "Spoke to pupil", shortLabel: "Spoke", color: "#2563eb", bg: "rgba(37,99,235,0.14)" },
  { key: "monitor", label: "Monitor", shortLabel: "Monitor", color: "#d97706", bg: "rgba(217,119,6,0.14)" },
  { key: "later", label: "Follow up later", shortLabel: "Later", color: "#dc2626", bg: "rgba(220,38,38,0.14)" },
] as const;

export type FollowUpStatusKey = typeof FOLLOW_UP_STATUSES[number]["key"];

export const PERIODS = [
  { key: "P1", label: "Period 1", time: "09:00-10:30", startH: 9, startM: 0, endH: 10, endM: 30 },
  { key: "PLAYTIME", label: "Playtime", time: "10:30-10:45", startH: 10, startM: 30, endH: 10, endM: 45 },
  { key: "P2", label: "Period 2", time: "10:45-12:00", startH: 10, startM: 45, endH: 12, endM: 0 },
  { key: "LUNCH", label: "Lunch", time: "12:00-12:45", startH: 12, startM: 0, endH: 12, endM: 45 },
  { key: "P3", label: "Period 3", time: "12:45-14:00", startH: 12, startM: 45, endH: 14, endM: 0 },
  { key: "P4", label: "Period 4", time: "14:00-15:00", startH: 14, startM: 0, endH: 15, endM: 0 },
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
  const h = parseInt(parts.find((p) => p.type === "hour")!.value, 10);
  const m = parseInt(parts.find((p) => p.type === "minute")!.value, 10);
  const total = h * 60 + m;
  for (const period of PERIODS) {
    const start = period.startH * 60 + period.startM;
    const end = period.endH * 60 + period.endM;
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
  "Forest Dawn": { bg: "#f0fdf4", card: "#dcfce7", accent: "#16a34a", soft: "#bbf7d0", text: "#14532d", btn: "#15803d" },
  "Twilight Plum": { bg: "#faf5ff", card: "#f3e8ff", accent: "#7c3aed", soft: "#e9d5ff", text: "#4c1d95", btn: "#6d28d9" },
  "Arctic Blue": { bg: "#f0f9ff", card: "#e0f2fe", accent: "#0284c7", soft: "#bae6fd", text: "#0c4a6e", btn: "#0369a1" },
  // Deep HQ interior — children feel like they're inside the head, looking out through the arched windows
  "Inside Out HQ": { bg: "#0f0520", card: "#1e0d3f", accent: "#facc15", soft: "#160a2e", text: "#f0e6ff", btn: "#9333ea" },
} as const;

export type ThemeName = keyof typeof CHECKIN_THEMES;

export interface CheckinSettings {
  showHelp: boolean;
  showNostalgia: boolean;
  allowRecheck: boolean;
  showContext: boolean;
  showNote: boolean;
  /** @deprecated PIN is now hashed and stored server-side in app_store (key: checkin:pin_hash). This field is kept only for legacy migration. */
  pin?: string;
  theme: ThemeName;
  reduceMotion: boolean;
  audioEnabled: boolean;
  notifyHighConcern: boolean;
}

export const DEFAULT_SETTINGS: CheckinSettings = {
  showHelp: true,
  showNostalgia: false,
  allowRecheck: false,
  showContext: true,
  showNote: true,
  theme: "Inside Out HQ",
  reduceMotion: false,
  audioEnabled: true,
  notifyHighConcern: false,
};

/** Hash a PIN string using SHA-256 (Web Crypto API). Returns hex string. */
export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(pin);
  const buf = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const SETTINGS_VERSION = 3;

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
  intensity?: number;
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
