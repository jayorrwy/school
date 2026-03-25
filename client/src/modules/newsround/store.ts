import { apiRequest } from "@/lib/queryClient";

export type NewsroundReporterLevel = "challenge" | "core" | "support" | "highSupport";
export type NewsroundDeskType = "main" | "weather" | "sport";
export type NewsroundLockState = "off" | "notes" | "report" | "all";

export interface NewsroundPupilConfig {
  level: NewsroundReporterLevel;
  dyslexiaMode: boolean;
  partnerId: string | null;
  deskTypeOverride: NewsroundDeskType | null;
}

export interface NewsroundSettings {
  pin: string;
  activeSessionKey: string;
  pupilConfig: Record<string, NewsroundPupilConfig>;
}

export interface NewsroundSessionMeta {
  sessionKey: string;
  sessionName: string;
  sessionDate: string;
  learningIntention: string;
  successCriteria: string[];
  topicWords: string[];
  timerMinutes: number;
  lockState: NewsroundLockState;
  deskType: NewsroundDeskType;
  updatedAt: string;
}

export interface NewsroundStoryNote {
  headline: string;
  notes: string;
  who: string;
  what: string;
  where: string;
  when: string;
  why: string;
}

export interface NewsroundNotesEntry {
  pupilId: string;
  sessionKey: string;
  updatedAt: string;
  savedAt?: string;
  completed: boolean;
  stories: NewsroundStoryNote[];
}

export interface NewsroundReportEntry {
  pupilId: string;
  sessionKey: string;
  updatedAt: string;
  savedAt?: string;
  approved: boolean;
  feedback: string;
  presentationDone: boolean;
  selfAssessment: number | null;
  sections: Record<string, string>;
}

export interface NewsroundPauseEntry {
  pupilId: string;
  sessionKey: string;
  requestedAt: string;
  active?: boolean;
}

export interface NewsroundFeedbackEntry {
  pupilId: string;
  sessionKey: string;
  stars: string[];
  wish: string;
  updatedAt: string;
}

export interface NewsroundSessionBundle {
  meta: NewsroundSessionMeta;
  notesByPupilId: Record<string, NewsroundNotesEntry>;
  reportsByPupilId: Record<string, NewsroundReportEntry>;
  pausesByPupilId: Record<string, NewsroundPauseEntry>;
  feedbackByPupilId: Record<string, NewsroundFeedbackEntry>;
}

export const NEWSROUND_SETTINGS_KEY = "newsround:settings";

export const NEWSROUND_DEFAULT_SUCCESS = [
  "I can jot down key facts.",
  "I can use the 5Ws to organise notes.",
  "I can turn my notes into a news report.",
] as const;

export const NEWSROUND_LEVEL_LABELS: Record<NewsroundReporterLevel, string> = {
  challenge: "Editor",
  core: "Senior Reporter",
  support: "Reporter",
  highSupport: "Trainee Reporter",
};

export function todayIsoDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
}

export function defaultPupilConfig(): NewsroundPupilConfig {
  return {
    level: "core",
    dyslexiaMode: false,
    partnerId: null,
    deskTypeOverride: null,
  };
}

export function buildSessionKey(sessionName: string, sessionDate: string) {
  const cleanName = sessionName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${sessionDate}__${cleanName || "newsround"}`;
}

export function defaultSessionMeta(sessionName = "Newsround", sessionDate = todayIsoDate()): NewsroundSessionMeta {
  const key = buildSessionKey(sessionName, sessionDate);
  return {
    sessionKey: key,
    sessionName,
    sessionDate,
    learningIntention: "I can write a news report using notes from Newsround.",
    successCriteria: [...NEWSROUND_DEFAULT_SUCCESS],
    topicWords: [],
    timerMinutes: 0,
    lockState: "off",
    deskType: "main",
    updatedAt: new Date().toISOString(),
  };
}

export function defaultSettings(activeSessionKey: string): NewsroundSettings {
  return {
    pin: "1234",
    activeSessionKey,
    pupilConfig: {},
  };
}

export function blankStories(): NewsroundStoryNote[] {
  return [1, 2, 3].map(() => ({
    headline: "",
    notes: "",
    who: "",
    what: "",
    where: "",
    when: "",
    why: "",
  }));
}

export function defaultNotesEntry(pupilId: string, sessionKey: string): NewsroundNotesEntry {
  return {
    pupilId,
    sessionKey,
    updatedAt: new Date().toISOString(),
    completed: false,
    stories: blankStories(),
  };
}

export function defaultReportEntry(pupilId: string, sessionKey: string): NewsroundReportEntry {
  return {
    pupilId,
    sessionKey,
    updatedAt: new Date().toISOString(),
    approved: false,
    feedback: "",
    presentationDone: false,
    selfAssessment: null,
    sections: {},
  };
}

export function sessionMetaKey(sessionKey: string) {
  return `newsround:session:${sessionKey}:meta`;
}

export function sessionPupilPrefix(sessionKey: string) {
  return `newsround:session:${sessionKey}:pupil:`;
}

export function notesKey(sessionKey: string, pupilId: string) {
  return `newsround:session:${sessionKey}:pupil:${pupilId}:notes`;
}

export function reportKey(sessionKey: string, pupilId: string) {
  return `newsround:session:${sessionKey}:pupil:${pupilId}:report`;
}

export function pauseKey(sessionKey: string, pupilId: string) {
  return `newsround:session:${sessionKey}:pupil:${pupilId}:pause`;
}

export function feedbackKey(sessionKey: string, pupilId: string) {
  return `newsround:session:${sessionKey}:pupil:${pupilId}:feedback`;
}

export async function fetchStoreValue<T>(key: string, fallback: T): Promise<T> {
  const response = await fetch(`/api/store/${encodeURIComponent(key)}`, { credentials: "include" });
  if (response.status === 404) return fallback;
  if (!response.ok) throw new Error(`Failed to load ${key}`);
  const data = (await response.json()) as { value?: T };
  return data.value ?? fallback;
}

export async function putStoreValue(key: string, value: unknown) {
  await apiRequest("PUT", `/api/store/${encodeURIComponent(key)}`, { value });
}

export async function fetchStorePrefix(prefix: string): Promise<{ key: string; value: unknown }[]> {
  const response = await fetch(`/api/store?prefix=${encodeURIComponent(prefix)}`, { credentials: "include" });
  if (!response.ok) throw new Error(`Failed to load ${prefix}`);
  return (await response.json()) as { key: string; value: unknown }[];
}

function isStoryNote(value: unknown): value is NewsroundStoryNote {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return ["headline", "notes", "who", "what", "where", "when", "why"].every((key) => typeof candidate[key] === "string");
}

export function normalizeSessionMeta(value: unknown, fallback: NewsroundSessionMeta): NewsroundSessionMeta {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Partial<Record<keyof NewsroundSessionMeta, unknown>>;
  return {
    sessionKey: typeof candidate.sessionKey === "string" && candidate.sessionKey ? candidate.sessionKey : fallback.sessionKey,
    sessionName: typeof candidate.sessionName === "string" && candidate.sessionName.trim() ? candidate.sessionName.trim() : fallback.sessionName,
    sessionDate: typeof candidate.sessionDate === "string" && candidate.sessionDate.trim() ? candidate.sessionDate.trim() : fallback.sessionDate,
    learningIntention:
      typeof candidate.learningIntention === "string" && candidate.learningIntention.trim()
        ? candidate.learningIntention.trim()
        : fallback.learningIntention,
    successCriteria: Array.isArray(candidate.successCriteria)
      ? candidate.successCriteria.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 6)
      : fallback.successCriteria,
    topicWords: Array.isArray(candidate.topicWords)
      ? candidate.topicWords.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 16)
      : fallback.topicWords,
    timerMinutes:
      typeof candidate.timerMinutes === "number" && Number.isFinite(candidate.timerMinutes)
        ? Math.max(0, Math.min(120, Math.round(candidate.timerMinutes)))
        : fallback.timerMinutes,
    lockState:
      candidate.lockState === "notes" || candidate.lockState === "report" || candidate.lockState === "all" || candidate.lockState === "off"
        ? candidate.lockState
        : fallback.lockState,
    deskType:
      candidate.deskType === "weather" || candidate.deskType === "sport" || candidate.deskType === "main"
        ? candidate.deskType
        : fallback.deskType,
    updatedAt: typeof candidate.updatedAt === "string" && candidate.updatedAt ? candidate.updatedAt : fallback.updatedAt,
  };
}

export function normalizeSettings(value: unknown, fallback: NewsroundSettings): NewsroundSettings {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Partial<Record<keyof NewsroundSettings, unknown>>;
  const rawConfig = candidate.pupilConfig && typeof candidate.pupilConfig === "object" ? (candidate.pupilConfig as Record<string, unknown>) : {};
  const pupilConfig: Record<string, NewsroundPupilConfig> = {};
  for (const [pupilId, config] of Object.entries(rawConfig)) {
    if (!config || typeof config !== "object") continue;
    const valueConfig = config as Partial<Record<keyof NewsroundPupilConfig, unknown>>;
    pupilConfig[pupilId] = {
      level:
        valueConfig.level === "challenge" || valueConfig.level === "support" || valueConfig.level === "highSupport" || valueConfig.level === "core"
          ? valueConfig.level
          : "core",
      dyslexiaMode: valueConfig.dyslexiaMode === true,
      partnerId: typeof valueConfig.partnerId === "string" && valueConfig.partnerId ? valueConfig.partnerId : null,
      deskTypeOverride:
        valueConfig.deskTypeOverride === "main" || valueConfig.deskTypeOverride === "weather" || valueConfig.deskTypeOverride === "sport"
          ? valueConfig.deskTypeOverride
          : null,
    };
  }
  return {
    pin: typeof candidate.pin === "string" && candidate.pin.trim() ? candidate.pin.trim() : fallback.pin,
    activeSessionKey:
      typeof candidate.activeSessionKey === "string" && candidate.activeSessionKey.trim() ? candidate.activeSessionKey.trim() : fallback.activeSessionKey,
    pupilConfig,
  };
}

export function normalizeNotesEntry(value: unknown, fallback: NewsroundNotesEntry): NewsroundNotesEntry {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Partial<Record<keyof NewsroundNotesEntry, unknown>>;
  return {
    pupilId: typeof candidate.pupilId === "string" && candidate.pupilId ? candidate.pupilId : fallback.pupilId,
    sessionKey: typeof candidate.sessionKey === "string" && candidate.sessionKey ? candidate.sessionKey : fallback.sessionKey,
    updatedAt: typeof candidate.updatedAt === "string" && candidate.updatedAt ? candidate.updatedAt : fallback.updatedAt,
    savedAt: typeof candidate.savedAt === "string" && candidate.savedAt ? candidate.savedAt : undefined,
    completed: candidate.completed === true,
    stories: Array.isArray(candidate.stories)
      ? candidate.stories.filter(isStoryNote).slice(0, 3)
      : fallback.stories,
  };
}

export function normalizeReportEntry(value: unknown, fallback: NewsroundReportEntry): NewsroundReportEntry {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Partial<Record<keyof NewsroundReportEntry, unknown>>;
  const sectionsRaw = candidate.sections && typeof candidate.sections === "object" ? (candidate.sections as Record<string, unknown>) : {};
  const sections = Object.fromEntries(
    Object.entries(sectionsRaw)
      .filter(([, sectionValue]) => typeof sectionValue === "string")
      .map(([key, sectionValue]) => [key, sectionValue as string]),
  );
  return {
    pupilId: typeof candidate.pupilId === "string" && candidate.pupilId ? candidate.pupilId : fallback.pupilId,
    sessionKey: typeof candidate.sessionKey === "string" && candidate.sessionKey ? candidate.sessionKey : fallback.sessionKey,
    updatedAt: typeof candidate.updatedAt === "string" && candidate.updatedAt ? candidate.updatedAt : fallback.updatedAt,
    savedAt: typeof candidate.savedAt === "string" && candidate.savedAt ? candidate.savedAt : undefined,
    approved: candidate.approved === true,
    feedback: typeof candidate.feedback === "string" ? candidate.feedback : fallback.feedback,
    presentationDone: candidate.presentationDone === true,
    selfAssessment:
      typeof candidate.selfAssessment === "number" && Number.isFinite(candidate.selfAssessment)
        ? Math.max(1, Math.min(5, Math.round(candidate.selfAssessment)))
        : fallback.selfAssessment,
    sections,
  };
}

export function normalizePauseEntry(value: unknown, fallback: NewsroundPauseEntry): NewsroundPauseEntry {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Partial<Record<keyof NewsroundPauseEntry, unknown>>;
  return {
    pupilId: typeof candidate.pupilId === "string" && candidate.pupilId ? candidate.pupilId : fallback.pupilId,
    sessionKey: typeof candidate.sessionKey === "string" && candidate.sessionKey ? candidate.sessionKey : fallback.sessionKey,
    requestedAt: typeof candidate.requestedAt === "string" && candidate.requestedAt ? candidate.requestedAt : fallback.requestedAt,
    active: candidate.active === false ? false : true,
  };
}

export function normalizeFeedbackEntry(value: unknown, fallback: NewsroundFeedbackEntry): NewsroundFeedbackEntry {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Partial<Record<keyof NewsroundFeedbackEntry, unknown>>;
  return {
    pupilId: typeof candidate.pupilId === "string" && candidate.pupilId ? candidate.pupilId : fallback.pupilId,
    sessionKey: typeof candidate.sessionKey === "string" && candidate.sessionKey ? candidate.sessionKey : fallback.sessionKey,
    stars: Array.isArray(candidate.stars)
      ? candidate.stars.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 3)
      : fallback.stars,
    wish: typeof candidate.wish === "string" ? candidate.wish : fallback.wish,
    updatedAt: typeof candidate.updatedAt === "string" && candidate.updatedAt ? candidate.updatedAt : fallback.updatedAt,
  };
}

export async function fetchSessionBundle(sessionKey: string, fallbackMeta: NewsroundSessionMeta): Promise<NewsroundSessionBundle> {
  const [metaRaw, rows] = await Promise.all([
    fetchStoreValue(sessionMetaKey(sessionKey), fallbackMeta),
    fetchStorePrefix(`newsround:session:${sessionKey}:`),
  ]);

  const bundle: NewsroundSessionBundle = {
    meta: normalizeSessionMeta(metaRaw, fallbackMeta),
    notesByPupilId: {},
    reportsByPupilId: {},
    pausesByPupilId: {},
    feedbackByPupilId: {},
  };

  for (const row of rows) {
    const key = row.key;
    if (key.endsWith(":notes")) {
      const pupilId = key.split(":").slice(-2, -1)[0] ?? "";
      bundle.notesByPupilId[pupilId] = normalizeNotesEntry(row.value, defaultNotesEntry(pupilId, sessionKey));
    } else if (key.endsWith(":report")) {
      const pupilId = key.split(":").slice(-2, -1)[0] ?? "";
      bundle.reportsByPupilId[pupilId] = normalizeReportEntry(row.value, defaultReportEntry(pupilId, sessionKey));
    } else if (key.endsWith(":pause")) {
      const pupilId = key.split(":").slice(-2, -1)[0] ?? "";
      const pause = normalizePauseEntry(row.value, {
        pupilId,
        sessionKey,
        requestedAt: new Date().toISOString(),
      });
      if (pause.active !== false) bundle.pausesByPupilId[pupilId] = pause;
    } else if (key.endsWith(":feedback")) {
      const pupilId = key.split(":").slice(-2, -1)[0] ?? "";
      bundle.feedbackByPupilId[pupilId] = normalizeFeedbackEntry(row.value, {
        pupilId,
        sessionKey,
        stars: [],
        wish: "",
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return bundle;
}

export function groupLabel(level: NewsroundReporterLevel) {
  return NEWSROUND_LEVEL_LABELS[level];
}

export function getReporterSections(level: NewsroundReporterLevel) {
  if (level === "challenge") {
    return [
      { key: "challenge", label: "My News Report", placeholder: "Write your full report here..." },
      { key: "improve1", label: "Make it stronger", placeholder: "Add a stronger sentence or viewpoint..." },
    ];
  }
  if (level === "support") {
    return [
      { key: "s1", label: "Opening sentence", placeholder: "This report is about..." },
      { key: "s2", label: "What happened", placeholder: "It happened when..." },
      { key: "s3", label: "More details", placeholder: "One important detail is..." },
      { key: "s4", label: "Why it matters", placeholder: "This matters because..." },
    ];
  }
  if (level === "highSupport") {
    return [
      { key: "hs1", label: "Who?", placeholder: "Who is this story about?" },
      { key: "hs2", label: "What happened?", placeholder: "What happened?" },
      { key: "hs3", label: "Where?", placeholder: "Where did it happen?" },
      { key: "hs4", label: "When?", placeholder: "When did it happen?" },
      { key: "hs5", label: "Why does it matter?", placeholder: "Why is it important?" },
    ];
  }
  return [
    { key: "intro", label: "Introduction", placeholder: "This week's story is about..." },
    { key: "facts", label: "Key facts", placeholder: "The most important fact is..." },
    { key: "why", label: "Why it matters", placeholder: "This matters because..." },
    { key: "view", label: "Reporter's view", placeholder: "I think this story is important because..." },
  ];
}
