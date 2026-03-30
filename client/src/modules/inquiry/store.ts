import { apiRequest } from "@/lib/queryClient";

export type InquirySubject = "science" | "social-studies" | "both";
export type InquiryStageBand = "Early" | "First" | "Second" | "Third+";
export type InquiryPresetId = "predict-observe-explain" | "claim-evidence-reason" | "map-timeline";
export type InquirySessionStatus = "draft" | "live" | "paused" | "closed";
export type InquiryResponseMode = "choice" | "text" | "mixed";

export interface InquiryStepTemplate {
  key: string;
  label: string;
  prompt: string;
  responseMode: InquiryResponseMode;
  choices?: string[];
  cue?: string;
}

export interface InquiryTemplateMeta {
  id: InquiryPresetId;
  title: string;
  subtitle: string;
  stageLabel: string;
  subject: InquirySubject;
  description: string;
  isStarter: boolean;
  schemaVersion: 1;
  updatedAt: string;
}

export interface InquiryTemplateRecord extends InquiryTemplateMeta {
  steps: InquiryStepTemplate[];
  stageStems: Record<InquiryStageBand, string[]>;
  wordBank: string[];
  safetyPrompt: string;
  materialsHint: string;
  questionPrompt: string;
}

export interface InquirySettings {
  pin: string;
  defaultTemplateId: InquiryPresetId;
  defaultStage: InquiryStageBand;
  autoRevealNames: boolean;
  rewardOnCompletion: boolean;
  rewardMode: "off" | "teacher_confirm" | "auto_award";
  rewardAmount: number;
}

export interface InquirySessionRecord {
  sessionId: string;
  classId: string;
  classLabel: string;
  title: string;
  bigQuestion: string;
  subject: InquirySubject;
  stage: InquiryStageBand;
  presetId: InquiryPresetId;
  status: InquirySessionStatus;
  currentStepIndex: number;
  steps: InquiryStepTemplate[];
  stageStems: Record<InquiryStageBand, string[]>;
  wordBank: string[];
  materials: string[];
  safetyPrompt: string;
  teacherNotes: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string | null;
}

export interface InquiryStepResponse {
  stepKey: string;
  stepLabel: string;
  value: string;
  choice?: string;
  updatedAt: string;
  submittedAt: string;
}

export interface InquiryResponseRecord {
  sessionId: string;
  pupilId: string;
  pupilName: string;
  responses: Record<string, InquiryStepResponse>;
  completed: boolean;
  updatedAt: string;
  submittedAt?: string | null;
}

export interface InquiryArtifactRecord {
  sessionId: string;
  updatedAt: string;
  teacherHighlights: string[];
  classConclusion: string;
  summary: string;
  highlightedResponseIds: string[];
}

export interface InquirySessionIndexItem {
  sessionId: string;
  classId: string;
  classLabel: string;
  title: string;
  presetId: InquiryPresetId;
  subject: InquirySubject;
  stage: InquiryStageBand;
  status: InquirySessionStatus;
  updatedAt: string;
  createdAt: string;
}

export interface InquiryBundle {
  settings: InquirySettings;
  templates: InquiryTemplateMeta[];
  sessions: InquirySessionIndexItem[];
}

const BASE = "/api/store";
export const INQUIRY_SETTINGS_KEY = "inquiry:config";
export const INQUIRY_TEMPLATE_INDEX_KEY = "inquiry:templates:index";
export const INQUIRY_SESSION_INDEX_KEY = "inquiry:sessions:index";
const TEMPLATE_PREFIX = "inquiry:template:";
const SESSION_PREFIX = "inquiry:session:";
const RESPONSE_PREFIX = "inquiry:response:";
const ARTIFACT_PREFIX = "inquiry:artifact:";

function nowIso() {
  return new Date().toISOString();
}

function slug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "inquiry";
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function cleanString(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function normalizeStage(value: unknown, fallback: InquiryStageBand): InquiryStageBand {
  return value === "Early" || value === "First" || value === "Second" || value === "Third+" ? value : fallback;
}

function normalizeSubject(value: unknown, fallback: InquirySubject): InquirySubject {
  return value === "science" || value === "social-studies" || value === "both" ? value : fallback;
}

function normalizeResponseMode(value: unknown, fallback: InquiryResponseMode): InquiryResponseMode {
  return value === "choice" || value === "text" || value === "mixed" ? value : fallback;
}

function normalizeStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, 20);
}

function readStageStemMap(value: unknown): Partial<Record<InquiryStageBand, unknown>> {
  if (!value || typeof value !== "object") return {};
  return value as Partial<Record<InquiryStageBand, unknown>>;
}

function normalizeStep(value: unknown, fallback: InquiryStepTemplate): InquiryStepTemplate {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Partial<Record<keyof InquiryStepTemplate, unknown>>;
  return {
    key: cleanString(candidate.key, fallback.key),
    label: cleanString(candidate.label, fallback.label),
    prompt: cleanString(candidate.prompt, fallback.prompt),
    responseMode: normalizeResponseMode(candidate.responseMode, fallback.responseMode),
    choices: Array.isArray(candidate.choices)
      ? candidate.choices.map((choice) => (typeof choice === "string" ? choice.trim() : "")).filter(Boolean).slice(0, 6)
      : fallback.choices,
    cue: cleanString(candidate.cue, fallback.cue ?? ""),
  };
}

function normalizeTemplate(template: InquiryTemplateRecord, fallback?: InquiryTemplateRecord): InquiryTemplateRecord {
  const base = fallback ?? template;
  const templateStages = readStageStemMap((template as { stageStems?: unknown }).stageStems);
  const stageStems: Record<InquiryStageBand, string[]> = {
    Early: normalizeStringArray(templateStages.Early, base.stageStems.Early),
    First: normalizeStringArray(templateStages.First, base.stageStems.First),
    Second: normalizeStringArray(templateStages.Second, base.stageStems.Second),
    "Third+": normalizeStringArray(templateStages["Third+"], base.stageStems["Third+"]),
  };
  return {
    ...template,
    id: template.id,
    title: cleanString(template.title, base.title),
    subtitle: cleanString(template.subtitle, base.subtitle),
    stageLabel: cleanString(template.stageLabel, base.stageLabel),
    subject: normalizeSubject(template.subject, base.subject),
    description: cleanString(template.description, base.description),
    isStarter: template.isStarter ?? base.isStarter,
    schemaVersion: 1,
    updatedAt: cleanString(template.updatedAt, nowIso()),
    questionPrompt: cleanString(template.questionPrompt, base.questionPrompt),
    safetyPrompt: cleanString(template.safetyPrompt, base.safetyPrompt),
    materialsHint: cleanString(template.materialsHint, base.materialsHint),
    wordBank: normalizeStringArray(template.wordBank, base.wordBank),
    stageStems,
    steps: Array.isArray(template.steps) && template.steps.length
      ? template.steps.map((step, index) => normalizeStep(step, base.steps[Math.min(index, base.steps.length - 1)] ?? base.steps[0]))
      : base.steps,
  };
}

function normalizeSettings(settings: InquirySettings | null | undefined): InquirySettings {
  const fallback = defaultInquirySettings();
  return {
    pin: cleanString(settings?.pin, fallback.pin),
    defaultTemplateId:
      settings?.defaultTemplateId === "predict-observe-explain" ||
      settings?.defaultTemplateId === "claim-evidence-reason" ||
      settings?.defaultTemplateId === "map-timeline"
        ? settings.defaultTemplateId
        : fallback.defaultTemplateId,
    defaultStage: normalizeStage(settings?.defaultStage, fallback.defaultStage),
    autoRevealNames: settings?.autoRevealNames ?? fallback.autoRevealNames,
    rewardOnCompletion: settings?.rewardOnCompletion ?? fallback.rewardOnCompletion,
    rewardMode:
      settings?.rewardMode === "off" || settings?.rewardMode === "teacher_confirm" || settings?.rewardMode === "auto_award"
        ? settings.rewardMode
        : fallback.rewardMode,
    rewardAmount:
      typeof settings?.rewardAmount === "number" && Number.isFinite(settings.rewardAmount)
        ? Math.max(1, Math.min(20, Math.round(settings.rewardAmount)))
        : fallback.rewardAmount,
  };
}

function normalizeSession(record: InquirySessionRecord, fallback?: InquirySessionRecord): InquirySessionRecord {
  const base = fallback ?? record;
  const recordStages = readStageStemMap((record as { stageStems?: unknown }).stageStems);
  return {
    sessionId: cleanString(record.sessionId, base.sessionId),
    classId: cleanString(record.classId, base.classId),
    classLabel: cleanString(record.classLabel, base.classLabel),
    title: cleanString(record.title, base.title),
    bigQuestion: cleanString(record.bigQuestion, base.bigQuestion),
    subject: normalizeSubject(record.subject, base.subject),
    stage: normalizeStage(record.stage, base.stage),
    presetId:
      record.presetId === "predict-observe-explain" || record.presetId === "claim-evidence-reason" || record.presetId === "map-timeline"
        ? record.presetId
        : base.presetId,
    status:
      record.status === "draft" || record.status === "live" || record.status === "paused" || record.status === "closed"
        ? record.status
        : base.status,
    currentStepIndex:
      typeof record.currentStepIndex === "number" && Number.isFinite(record.currentStepIndex)
        ? Math.max(0, Math.min((record.steps?.length ?? base.steps.length) - 1, Math.round(record.currentStepIndex)))
        : base.currentStepIndex,
    steps: Array.isArray(record.steps) && record.steps.length
      ? record.steps.map((step, index) => normalizeStep(step, base.steps[Math.min(index, base.steps.length - 1)] ?? base.steps[0]))
      : base.steps,
    stageStems: {
      Early: normalizeStringArray(recordStages.Early, base.stageStems.Early),
      First: normalizeStringArray(recordStages.First, base.stageStems.First),
      Second: normalizeStringArray(recordStages.Second, base.stageStems.Second),
      "Third+": normalizeStringArray(recordStages["Third+"], base.stageStems["Third+"]),
    },
    wordBank: normalizeStringArray(record.wordBank, base.wordBank),
    materials: normalizeStringArray(record.materials, base.materials),
    safetyPrompt: cleanString(record.safetyPrompt, base.safetyPrompt),
    teacherNotes: cleanString(record.teacherNotes, base.teacherNotes),
    createdAt: cleanString(record.createdAt, base.createdAt),
    updatedAt: cleanString(record.updatedAt, base.updatedAt),
    closedAt: record.closedAt ?? base.closedAt ?? null,
  };
}

function normalizeResponse(value: InquiryResponseRecord, fallback?: InquiryResponseRecord): InquiryResponseRecord {
  const base = fallback ?? value;
  const responses: Record<string, InquiryStepResponse> = {};
  if (value.responses && typeof value.responses === "object") {
    for (const [key, raw] of Object.entries(value.responses)) {
      if (!raw || typeof raw !== "object") continue;
      const candidate = raw as Partial<Record<keyof InquiryStepResponse, unknown>>;
      responses[key] = {
        stepKey: cleanString(candidate.stepKey, key),
        stepLabel: cleanString(candidate.stepLabel, key),
        value: cleanString(candidate.value, ""),
        choice: cleanString(candidate.choice, ""),
        updatedAt: cleanString(candidate.updatedAt, nowIso()),
        submittedAt: cleanString(candidate.submittedAt, nowIso()),
      };
    }
  }
  return {
    sessionId: cleanString(value.sessionId, base.sessionId),
    pupilId: cleanString(value.pupilId, base.pupilId),
    pupilName: cleanString(value.pupilName, base.pupilName),
    responses,
    completed: value.completed ?? base.completed ?? false,
    updatedAt: cleanString(value.updatedAt, nowIso()),
    submittedAt: value.submittedAt ?? base.submittedAt ?? null,
  };
}

function normalizeArtifact(value: InquiryArtifactRecord, fallback?: InquiryArtifactRecord): InquiryArtifactRecord {
  const base = fallback ?? value;
  return {
    sessionId: cleanString(value.sessionId, base.sessionId),
    updatedAt: cleanString(value.updatedAt, nowIso()),
    teacherHighlights: normalizeStringArray(value.teacherHighlights, base.teacherHighlights),
    classConclusion: cleanString(value.classConclusion, base.classConclusion),
    summary: cleanString(value.summary, base.summary),
    highlightedResponseIds: normalizeStringArray(value.highlightedResponseIds, base.highlightedResponseIds),
  };
}

function defaultStages(): Record<InquiryStageBand, string[]> {
  return {
    Early: ["I notice...", "I think...", "I wonder..."],
    First: ["I predict...", "My evidence is...", "I can tell because..."],
    Second: ["My claim is...", "My evidence shows...", "I can conclude..."],
    "Third+": ["The evidence suggests...", "A possible explanation is...", "My conclusion is..."],
  };
}

export function buildInquiryClassId(args: { schoolName: string; classYear: string; academicYear: string }) {
  return [args.schoolName, args.classYear, args.academicYear || "current"]
    .map((part) => slug(part))
    .join("__");
}

export function buildInquirySessionId(title: string) {
  const stamp = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
  return `${stamp}__${slug(title)}`;
}

export function defaultInquirySettings(): InquirySettings {
  return {
    pin: "1234",
    defaultTemplateId: "predict-observe-explain",
    defaultStage: "First",
    autoRevealNames: false,
    rewardOnCompletion: false,
    rewardMode: "off",
    rewardAmount: 1,
  };
}

function makeTemplate(
  id: InquiryPresetId,
  title: string,
  subtitle: string,
  stageLabel: string,
  subject: InquirySubject,
  description: string,
  questionPrompt: string,
  safetyPrompt: string,
  materialsHint: string,
  steps: InquiryStepTemplate[],
  wordBank: string[],
): InquiryTemplateRecord {
  return {
    id,
    title,
    subtitle,
    stageLabel,
    subject,
    description,
    isStarter: true,
    schemaVersion: 1,
    updatedAt: nowIso(),
    questionPrompt,
    safetyPrompt,
    materialsHint,
    steps,
    wordBank,
    stageStems: defaultStages(),
  };
}

export const DEFAULT_INQUIRY_TEMPLATES: InquiryTemplateRecord[] = [
  makeTemplate(
    "predict-observe-explain",
    "Predict, Observe, Explain",
    "Science inquiry with practical evidence",
    "Early to Second",
    "science",
    "Run a simple investigation with predictions, observations and explanations.",
    "What are we investigating today?",
    "What is safe to touch, move or test?",
    "Practical materials, measuring tools, paper and pencils.",
    [
      { key: "question", label: "Question", prompt: "What are we investigating?", responseMode: "text" },
      {
        key: "predict",
        label: "Predict",
        prompt: "What do you think will happen?",
        responseMode: "choice",
        choices: ["It will change", "It will stay the same", "I am not sure yet"],
        cue: "Use a stem: I think... because...",
      },
      {
        key: "observe",
        label: "Observe / Data",
        prompt: "What did you notice or measure?",
        responseMode: "mixed",
        choices: ["I noticed a change", "I measured something", "I saw no change"],
      },
      { key: "explain", label: "Explain", prompt: "What does the evidence show?", responseMode: "text" },
      { key: "share", label: "Share", prompt: "What will you tell the class?", responseMode: "text" },
    ],
    ["notice", "measure", "compare", "pattern", "because", "evidence", "change", "same"],
  ),
  makeTemplate(
    "claim-evidence-reason",
    "Claim, Evidence, Reason",
    "Social Studies evidence and trustworthiness",
    "First to Third+",
    "social-studies",
    "Build informed views with claims, evidence and reasons.",
    "What is the big issue or question?",
    "What evidence can we trust, and why?",
    "Source cards, map images, notes and pencils.",
    [
      { key: "question", label: "Question", prompt: "What is the issue or question?", responseMode: "text" },
      {
        key: "claim",
        label: "Claim",
        prompt: "What do you think the answer is?",
        responseMode: "mixed",
        choices: ["I agree", "I disagree", "I am unsure"],
        cue: "Use a stem: My claim is...",
      },
      { key: "evidence", label: "Evidence", prompt: "What evidence supports your claim?", responseMode: "text" },
      { key: "reason", label: "Reason", prompt: "How does the evidence support your claim?", responseMode: "text" },
      { key: "share", label: "Share", prompt: "What will you tell the class?", responseMode: "text" },
    ],
    ["claim", "evidence", "reason", "trustworthy", "source", "viewpoint", "because", "compare"],
  ),
  makeTemplate(
    "map-timeline",
    "Map / Timeline",
    "Social Studies location and chronology",
    "First to Third+",
    "social-studies",
    "Use maps, routes, sequences and timelines to organise ideas.",
    "What place, route or time period are we looking at?",
    "What should we label carefully and in the right order?",
    "Maps, arrows, cards, time line strips and pencils.",
    [
      { key: "question", label: "Question", prompt: "What are we looking at on the map or timeline?", responseMode: "text" },
      {
        key: "place-order",
        label: "Place / Order",
        prompt: "Where does this belong?",
        responseMode: "choice",
        choices: ["First", "Next", "Then", "After that"],
      },
      { key: "evidence", label: "Evidence", prompt: "What clue helps you place it there?", responseMode: "text" },
      { key: "explain", label: "Explain", prompt: "How do you know that is the right place or order?", responseMode: "text" },
      { key: "share", label: "Share", prompt: "What will you tell the class?", responseMode: "text" },
    ],
    ["map", "timeline", "before", "after", "next", "first", "route", "place"],
  ),
];

async function fetchStoreValue<T>(key: string, fallback: T): Promise<T> {
  const response = await fetch(`${BASE}/${encodeURIComponent(key)}`, { credentials: "include" });
  if (response.status === 404) return fallback;
  if (!response.ok) throw new Error(`Failed to load ${key}`);
  const data = (await response.json()) as { value?: T };
  return data.value ?? fallback;
}

async function putStoreValue(key: string, value: unknown) {
  await apiRequest("PUT", `${BASE}/${encodeURIComponent(key)}`, { value });
}

async function fetchStorePrefix(prefix: string): Promise<{ key: string; value: unknown }[]> {
  const response = await fetch(`${BASE}?prefix=${encodeURIComponent(prefix)}`, { credentials: "include" });
  if (!response.ok) throw new Error(`Failed to load ${prefix}`);
  return (await response.json()) as { key: string; value: unknown }[];
}

export async function fetchInquirySettings(): Promise<InquirySettings> {
  const raw = await fetchStoreValue<InquirySettings>(INQUIRY_SETTINGS_KEY, defaultInquirySettings());
  return normalizeSettings(raw);
}

export async function saveInquirySettings(settings: InquirySettings): Promise<void> {
  await putStoreValue(INQUIRY_SETTINGS_KEY, normalizeSettings(settings));
}

async function seedTemplatesIfNeeded(): Promise<void> {
  const index = await fetchStoreValue<InquiryTemplateMeta[] | null>(INQUIRY_TEMPLATE_INDEX_KEY, null);
  if (index && index.length > 0) return;
  await putStoreValue(INQUIRY_TEMPLATE_INDEX_KEY, DEFAULT_INQUIRY_TEMPLATES.map((template) => ({
    id: template.id,
    title: template.title,
    subtitle: template.subtitle,
    stageLabel: template.stageLabel,
    subject: template.subject,
    description: template.description,
    isStarter: template.isStarter,
    schemaVersion: 1,
    updatedAt: template.updatedAt,
  } satisfies InquiryTemplateMeta)));
  await Promise.all(DEFAULT_INQUIRY_TEMPLATES.map((template) => putStoreValue(`${TEMPLATE_PREFIX}${template.id}`, normalizeTemplate(template))));
}

export async function fetchInquiryTemplates(): Promise<InquiryTemplateMeta[]> {
  await seedTemplatesIfNeeded();
  const index = await fetchStoreValue<InquiryTemplateMeta[] | null>(INQUIRY_TEMPLATE_INDEX_KEY, null);
  if (index && index.length > 0) return index;
  return DEFAULT_INQUIRY_TEMPLATES.map((template) => ({
    id: template.id,
    title: template.title,
    subtitle: template.subtitle,
    stageLabel: template.stageLabel,
    subject: template.subject,
    description: template.description,
    isStarter: template.isStarter,
    schemaVersion: 1,
    updatedAt: template.updatedAt,
  }));
}

export async function fetchInquiryTemplate(templateId: InquiryPresetId): Promise<InquiryTemplateRecord> {
  await seedTemplatesIfNeeded();
  const fallback = DEFAULT_INQUIRY_TEMPLATES.find((template) => template.id === templateId) ?? DEFAULT_INQUIRY_TEMPLATES[0];
  const record = await fetchStoreValue<InquiryTemplateRecord | null>(`${TEMPLATE_PREFIX}${templateId}`, null);
  return normalizeTemplate(record ?? fallback, fallback);
}

export async function saveInquiryTemplate(template: InquiryTemplateRecord): Promise<void> {
  await seedTemplatesIfNeeded();
  const index = await fetchInquiryTemplates();
  const meta: InquiryTemplateMeta = {
    id: template.id,
    title: template.title,
    subtitle: template.subtitle,
    stageLabel: template.stageLabel,
    subject: template.subject,
    description: template.description,
    isStarter: template.isStarter,
    schemaVersion: 1,
    updatedAt: nowIso(),
  };
  const next = index.filter((entry) => entry.id !== template.id);
  next.push(meta);
  await putStoreValue(INQUIRY_TEMPLATE_INDEX_KEY, next);
  await putStoreValue(`${TEMPLATE_PREFIX}${template.id}`, normalizeTemplate({ ...template, updatedAt: meta.updatedAt }, template));
}

export async function fetchInquirySessionsIndex(): Promise<InquirySessionIndexItem[]> {
  const rows = await fetchStorePrefix(SESSION_PREFIX);
  return rows
    .filter((row) => typeof row.value === "object" && row.value !== null)
    .map((row) => normalizeSessionIndex(row.value as Partial<InquirySessionIndexItem>))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function normalizeSessionIndex(value: Partial<InquirySessionIndexItem>): InquirySessionIndexItem {
  const fallback: InquirySessionIndexItem = {
    sessionId: "inquiry-session",
    classId: "default",
    classLabel: "Class",
    title: "Inquiry Studio",
    presetId: "predict-observe-explain",
    subject: "science",
    stage: "First",
    status: "draft",
    updatedAt: nowIso(),
    createdAt: nowIso(),
  };
  return {
    sessionId: cleanString(value.sessionId, fallback.sessionId),
    classId: cleanString(value.classId, fallback.classId),
    classLabel: cleanString(value.classLabel, fallback.classLabel),
    title: cleanString(value.title, fallback.title),
    presetId:
      value.presetId === "predict-observe-explain" || value.presetId === "claim-evidence-reason" || value.presetId === "map-timeline"
        ? value.presetId
        : fallback.presetId,
    subject: normalizeSubject(value.subject, fallback.subject),
    stage: normalizeStage(value.stage, fallback.stage),
    status:
      value.status === "draft" || value.status === "live" || value.status === "paused" || value.status === "closed"
        ? value.status
        : fallback.status,
    updatedAt: cleanString(value.updatedAt, fallback.updatedAt),
    createdAt: cleanString(value.createdAt, fallback.createdAt),
  };
}

export function sessionKey(sessionId: string) {
  return `${SESSION_PREFIX}${sessionId}`;
}

export function responseKey(sessionId: string, pupilId: string) {
  return `${RESPONSE_PREFIX}${sessionId}:${pupilId}`;
}

export function artifactKey(sessionId: string) {
  return `${ARTIFACT_PREFIX}${sessionId}`;
}

export async function fetchInquirySession(sessionId: string): Promise<InquirySessionRecord | null> {
  const record = await fetchStoreValue<InquirySessionRecord | null>(sessionKey(sessionId), null);
  if (!record) return null;
  const settings = await fetchInquirySettings();
  const template = await fetchInquiryTemplate(record.presetId);
  return normalizeSession(record, buildDefaultSession(sessionId, record.classId, record.classLabel, settings.defaultStage, template));
}

export async function saveInquirySession(session: InquirySessionRecord): Promise<void> {
  const normalized = normalizeSession(session, session);
  await putStoreValue(sessionKey(normalized.sessionId), normalized);
  const index = await fetchInquirySessionsIndex();
  const meta: InquirySessionIndexItem = {
    sessionId: normalized.sessionId,
    classId: normalized.classId,
    classLabel: normalized.classLabel,
    title: normalized.title,
    presetId: normalized.presetId,
    subject: normalized.subject,
    stage: normalized.stage,
    status: normalized.status,
    updatedAt: normalized.updatedAt,
    createdAt: normalized.createdAt,
  };
  const next = index.filter((item) => item.sessionId !== meta.sessionId);
  next.push(meta);
  await putStoreValue(INQUIRY_SESSION_INDEX_KEY, next);
}

export async function fetchInquiryResponses(sessionId: string): Promise<InquiryResponseRecord[]> {
  const rows = await fetchStorePrefix(`${RESPONSE_PREFIX}${sessionId}:`);
  return rows
    .filter((row) => typeof row.value === "object" && row.value !== null)
    .map((row) => normalizeResponse(row.value as InquiryResponseRecord))
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
}

export async function saveInquiryResponse(response: InquiryResponseRecord): Promise<void> {
  const normalized = normalizeResponse(response, response);
  await putStoreValue(responseKey(normalized.sessionId, normalized.pupilId), normalized);
}

export async function fetchInquiryArtifact(sessionId: string): Promise<InquiryArtifactRecord | null> {
  const record = await fetchStoreValue<InquiryArtifactRecord | null>(artifactKey(sessionId), null);
  if (!record) return null;
  return normalizeArtifact(record);
}

export async function saveInquiryArtifact(artifact: InquiryArtifactRecord): Promise<void> {
  await putStoreValue(artifactKey(artifact.sessionId), normalizeArtifact(artifact, artifact));
}

export function buildDefaultSession(
  sessionId: string,
  classId: string,
  classLabel: string,
  stage: InquiryStageBand,
  template: InquiryTemplateRecord,
): InquirySessionRecord {
  return {
    sessionId,
    classId,
    classLabel,
    title: template.title,
    bigQuestion: template.questionPrompt,
    subject: template.subject,
    stage,
    presetId: template.id,
    status: "draft",
    currentStepIndex: 0,
    steps: clone(template.steps),
    stageStems: clone(template.stageStems),
    wordBank: clone(template.wordBank),
    materials: [],
    safetyPrompt: template.safetyPrompt,
    teacherNotes: "",
    createdAt: nowIso(),
    updatedAt: nowIso(),
    closedAt: null,
  };
}

export interface InquiryStepRollup {
  stepKey: string;
  stepLabel: string;
  answeredCount: number;
  pupilTotal: number;
  choiceTally: { label: string; count: number }[];
  sampleQuote: string | null;
}

export function buildInquiryStepRollups(session: InquirySessionRecord, responses: InquiryResponseRecord[]): InquiryStepRollup[] {
  const pupilTotal = responses.length;
  return session.steps.map((step) => {
    const answered = responses.filter((record) => Boolean(record.responses[step.key]));
    const answeredCount = answered.length;
    const tallies = new Map<string, number>();
    let sampleQuote: string | null = null;
    for (const record of answered) {
      const resp = record.responses[step.key];
      if (!resp) continue;
      const display = (resp.choice || resp.value || "").trim();
      if (display && !sampleQuote) sampleQuote = display.length > 140 ? `${display.slice(0, 137)}…` : display;
      const key = display || "(empty)";
      tallies.set(key, (tallies.get(key) ?? 0) + 1);
    }
    const choiceTally = Array.from(tallies.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    return {
      stepKey: step.key,
      stepLabel: step.label,
      answeredCount,
      pupilTotal,
      choiceTally,
      sampleQuote,
    };
  });
}

export function buildInquirySummary(session: InquirySessionRecord, responses: InquiryResponseRecord[]): string {
  const prompt = session.bigQuestion || session.title;
  const responseCount = responses.reduce((sum, record) => sum + Object.keys(record.responses).length, 0);
  const lines: string[] = [
    `${session.classLabel} inquiry on “${prompt}”. ${responses.length} pupil${responses.length === 1 ? "" : "s"} recorded ${responseCount} step response${responseCount === 1 ? "" : "s"}.`,
  ];
  const rollups = buildInquiryStepRollups(session, responses);
  for (const rollup of rollups) {
    if (rollup.answeredCount === 0) {
      lines.push(`• ${rollup.stepLabel}: no answers yet.`);
      continue;
    }
    const pct = rollup.pupilTotal ? Math.round((rollup.answeredCount / rollup.pupilTotal) * 100) : 0;
    let detail = `• ${rollup.stepLabel}: ${rollup.answeredCount}/${rollup.pupilTotal} pupils (${pct}%)`;
    const top = rollup.choiceTally.slice(0, 3);
    if (top.length && top[0].count >= 1) {
      detail += `. Common: ${top.map((c) => `“${c.label}” (${c.count})`).join("; ")}`;
    } else if (rollup.sampleQuote) {
      detail += `. Example: “${rollup.sampleQuote}”`;
    }
    lines.push(detail);
  }
  return lines.join("\n");
}

export function getCurrentStep(session: InquirySessionRecord) {
  return session.steps[Math.max(0, Math.min(session.currentStepIndex, session.steps.length - 1))] ?? session.steps[0];
}
