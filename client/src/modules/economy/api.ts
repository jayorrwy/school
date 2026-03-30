import type {
  EconomyAccount,
  EconomyAutomationRule,
  EconomyAutomationSettings,
  EconomyEventInput,
  EconomyEventRecord,
  EconomyConfig,
  EconomyClassSettings,
  EconomyEventType,
  EconomyEventSource,
  EconomyPinCredential,
  EconomyRuntimeState,
  EconomyTemplateMeta,
  EconomyTemplateRecord,
  EconomyTransaction,
  SavingsJar,
  ShopItem,
  VerifyPinResult,
} from "./types";
import {
  DEFAULT_ECONOMY_CONFIG,
  DEFAULT_ECONOMY_AUTOMATION_RULES,
  DEFAULT_ECONOMY_TEMPLATES,
  DEFAULT_SHOP_ITEMS,
} from "./types";

const BASE = "/api/store";
const LEGACY_CONFIG_KEY = "economy:config";
const LEGACY_SHOP_KEY = "economy:shop";
const TEMPLATE_INDEX_KEY = "economy:templates:index";
const TEMPLATE_PREFIX = "economy:template:";
const CLASS_SETTINGS_PREFIX = "economy:class:";
const EVENT_LOG_PREFIX = "economy:event:";
const EVENT_QUEUE_KEY = "economy:event:queue";
const HUB_SETTINGS_KEY = "hub_settings";
const DEFAULT_TEMPLATE_ID = DEFAULT_ECONOMY_TEMPLATES[0]?.id ?? "starter-bank";

function uuidv4(): string {
  return crypto.randomUUID();
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function normalizePart(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "default";
}

type HubSettingsLike = {
  schoolName?: string;
  classYear?: string;
  academicYear?: string;
};

function defaultHubSettings(): HubSettingsLike {
  return {
    schoolName: "Ashpark Primary School",
    classYear: "P4",
    academicYear: "",
  };
}

function buildClassKey(settings: HubSettingsLike): string {
  const school = normalizePart(settings.schoolName ?? defaultHubSettings().schoolName!);
  const classYear = normalizePart(settings.classYear ?? defaultHubSettings().classYear!);
  const academicYear = normalizePart(settings.academicYear ?? "current");
  return `${school}__${classYear}__${academicYear}`;
}

function classSettingsKey(classKey: string): string {
  return `${CLASS_SETTINGS_PREFIX}${classKey}`;
}

function templateKey(templateId: string): string {
  return `${TEMPLATE_PREFIX}${templateId}`;
}

function normalizeAutomationRule(rule: EconomyAutomationRule | undefined | null): EconomyAutomationRule {
  const fallback = DEFAULT_ECONOMY_AUTOMATION_RULES.tools.manual!;
  return {
    enabled: rule?.enabled ?? false,
    mode: rule?.mode ?? "off",
    amount: Math.max(1, rule?.amount ?? fallback.amount),
    reason: rule?.reason ?? fallback.reason,
    category: rule?.category ?? fallback.category,
    eventTypes: {
      ...fallback.eventTypes,
      ...(rule?.eventTypes ?? {}),
    },
    maxPerPupilPerDay: rule?.maxPerPupilPerDay,
    maxPerSession: rule?.maxPerSession,
    cooldownHours: rule?.cooldownHours,
  };
}

function normalizeAutomationSettings(settings: EconomyAutomationSettings | undefined | null): EconomyAutomationSettings {
  const base = DEFAULT_ECONOMY_AUTOMATION_RULES;
  return {
    enabled: settings?.enabled ?? base.enabled,
    manualQuickAwardEnabled: settings?.manualQuickAwardEnabled ?? base.manualQuickAwardEnabled,
    tools: {
      manual: normalizeAutomationRule(settings?.tools?.manual ?? base.tools.manual),
      checkin: normalizeAutomationRule(settings?.tools?.checkin ?? base.tools.checkin),
      "flash-recall": normalizeAutomationRule(settings?.tools?.["flash-recall"] ?? base.tools["flash-recall"]),
      "class-jobs": normalizeAutomationRule(settings?.tools?.["class-jobs"] ?? base.tools["class-jobs"]),
      reading: normalizeAutomationRule(settings?.tools?.reading ?? base.tools.reading),
      spelling: normalizeAutomationRule(settings?.tools?.spelling ?? base.tools.spelling),
      numeracy: normalizeAutomationRule(settings?.tools?.numeracy ?? base.tools.numeracy),
      "morning-meeting": normalizeAutomationRule(settings?.tools?.["morning-meeting"] ?? base.tools["morning-meeting"]),
      inquiry: normalizeAutomationRule(settings?.tools?.inquiry ?? base.tools.inquiry),
    },
  };
}

function normalizeConfig(cfg: EconomyConfig): EconomyConfig {
  return {
    ...DEFAULT_ECONOMY_CONFIG,
    ...cfg,
    enabled: cfg.enabled ?? DEFAULT_ECONOMY_CONFIG.enabled,
    currency: {
      ...DEFAULT_ECONOMY_CONFIG.currency,
      ...cfg.currency,
    },
    privacy: {
      ...DEFAULT_ECONOMY_CONFIG.privacy,
      ...cfg.privacy,
    },
    rules: {
      ...DEFAULT_ECONOMY_CONFIG.rules,
      ...cfg.rules,
    },
    earnPresets: cfg.earnPresets ?? DEFAULT_ECONOMY_CONFIG.earnPresets,
    savingsJars: cfg.savingsJars ?? DEFAULT_ECONOMY_CONFIG.savingsJars,
    weeklyAllowance: cfg.weeklyAllowance ?? DEFAULT_ECONOMY_CONFIG.weeklyAllowance,
    jobWages: cfg.jobWages ?? DEFAULT_ECONOMY_CONFIG.jobWages,
    integrations: normalizeAutomationSettings(cfg.integrations),
  };
}

function normalizeShop(items: ShopItem[] | undefined | null): ShopItem[] {
  return items ? clone(items) : clone(DEFAULT_SHOP_ITEMS);
}

function normalizeTemplateMeta(template: EconomyTemplateRecord): EconomyTemplateMeta {
  return {
    id: template.id,
    name: template.name,
    description: template.description,
    stageLabel: template.stageLabel,
    isStarter: template.isStarter,
    schemaVersion: template.schemaVersion,
    updatedAt: template.updatedAt,
  };
}

function normalizeTemplate(template: EconomyTemplateRecord): EconomyTemplateRecord {
  return {
    ...normalizeTemplateMeta(template),
    config: normalizeConfig(template.config),
    shop: normalizeShop(template.shop),
  };
}

function normalizeClassSettings(classKey: string, value: EconomyClassSettings | null, templateId: string): EconomyClassSettings {
  return {
    schemaVersion: 1,
    classKey,
    templateId: value?.templateId ?? templateId,
    config: value?.config ? normalizeConfig(value.config) : undefined,
    shop: value?.shop ? normalizeShop(value.shop) : undefined,
  };
}

async function storeGet<T>(key: string): Promise<T | null> {
  const res = await fetch(`${BASE}/${key}`, { credentials: "include" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`store GET ${key} failed: ${res.status}`);
  const data = (await res.json()) as { value: T };
  return data.value;
}

async function storePut(key: string, value: unknown): Promise<void> {
  const res = await fetch(`${BASE}/${key}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value }),
  });
  if (!res.ok) throw new Error(`store PUT ${key} failed: ${res.status}`);
}

async function storeGetByPrefix(prefix: string): Promise<{ key: string; value: unknown }[]> {
  const res = await fetch(`${BASE}?prefix=${encodeURIComponent(prefix)}`, { credentials: "include" });
  if (!res.ok) return [];
  return (await res.json()) as { key: string; value: unknown }[];
}

async function loadHubSettings(): Promise<HubSettingsLike> {
  const res = await fetch(`${BASE}/${HUB_SETTINGS_KEY}`, { credentials: "include" });
  if (res.status === 404) return defaultHubSettings();
  if (!res.ok) return defaultHubSettings();
  const data = (await res.json()) as { value?: HubSettingsLike };
  return {
    ...defaultHubSettings(),
    ...(data.value ?? {}),
  };
}

async function seedTemplatesIfNeeded(): Promise<void> {
  const index = await storeGet<EconomyTemplateMeta[]>(TEMPLATE_INDEX_KEY);
  if (index && index.length > 0) return;
  const metas = DEFAULT_ECONOMY_TEMPLATES.map(normalizeTemplateMeta);
  await storePut(TEMPLATE_INDEX_KEY, metas);
  await Promise.all(
    DEFAULT_ECONOMY_TEMPLATES.map((template) => storePut(templateKey(template.id), normalizeTemplate(template))),
  );
}

async function loadTemplateIndex(): Promise<EconomyTemplateMeta[]> {
  await seedTemplatesIfNeeded();
  const index = await storeGet<EconomyTemplateMeta[]>(TEMPLATE_INDEX_KEY);
  if (index && index.length > 0) return index;
  return DEFAULT_ECONOMY_TEMPLATES.map(normalizeTemplateMeta);
}

export async function getEconomyTemplates(): Promise<EconomyTemplateMeta[]> {
  return loadTemplateIndex();
}

export async function getEconomyTemplate(templateId: string): Promise<EconomyTemplateRecord | null> {
  await seedTemplatesIfNeeded();
  const template = await storeGet<EconomyTemplateRecord>(templateKey(templateId));
  if (template) return normalizeTemplate(template);
  const fallback = DEFAULT_ECONOMY_TEMPLATES.find((t) => t.id === templateId) ?? DEFAULT_ECONOMY_TEMPLATES[0];
  return fallback ? normalizeTemplate(fallback) : null;
}

export async function saveEconomyTemplate(template: EconomyTemplateRecord): Promise<void> {
  const next = normalizeTemplate(template);
  const metas = await loadTemplateIndex();
  const filtered = metas.filter((entry) => entry.id !== next.id);
  filtered.push(normalizeTemplateMeta(next));
  await storePut(TEMPLATE_INDEX_KEY, filtered);
  await storePut(templateKey(next.id), next);
}

export async function getActiveEconomyClassKey(): Promise<string> {
  const settings = await loadHubSettings();
  return buildClassKey(settings);
}

async function loadClassSettings(): Promise<EconomyClassSettings> {
  await seedTemplatesIfNeeded();
  const hubKey = await getActiveEconomyClassKey();
  const template = await getEconomyTemplate(DEFAULT_TEMPLATE_ID);
  const defaultTemplateId = template?.id ?? DEFAULT_TEMPLATE_ID;
  const settings = await storeGet<EconomyClassSettings>(classSettingsKey(hubKey));
  if (settings) return normalizeClassSettings(hubKey, settings, defaultTemplateId);

  const legacyConfig = await storeGet<EconomyConfig>(LEGACY_CONFIG_KEY);
  const legacyShop = await storeGet<ShopItem[]>(LEGACY_SHOP_KEY);
  const seeded: EconomyClassSettings = {
    schemaVersion: 1,
    classKey: hubKey,
    templateId: defaultTemplateId,
    config: normalizeConfig(legacyConfig ?? template?.config ?? DEFAULT_ECONOMY_CONFIG),
    shop: normalizeShop(legacyShop ?? template?.shop ?? DEFAULT_SHOP_ITEMS),
  };
  await storePut(classSettingsKey(hubKey), seeded);
  return seeded;
}

export async function getEconomyClassSettings(): Promise<EconomyClassSettings> {
  return loadClassSettings();
}

export async function saveEconomyClassSettings(settings: EconomyClassSettings): Promise<void> {
  const normalized: EconomyClassSettings = {
    schemaVersion: 1,
    classKey: settings.classKey,
    templateId: settings.templateId,
    config: settings.config ? normalizeConfig(settings.config) : undefined,
    shop: settings.shop ? normalizeShop(settings.shop) : undefined,
  };
  await storePut(classSettingsKey(settings.classKey), normalized);
}

export async function applyEconomyTemplate(templateId: string): Promise<void> {
  const template = await getEconomyTemplate(templateId);
  if (!template) return;
  const classKey = await getActiveEconomyClassKey();
  const nextSettings: EconomyClassSettings = {
    schemaVersion: 1,
    classKey,
    templateId: template.id,
    config: clone(template.config),
    shop: clone(template.shop),
  };
  await saveEconomyClassSettings(nextSettings);
  await storePut(LEGACY_CONFIG_KEY, nextSettings.config);
  await storePut(LEGACY_SHOP_KEY, nextSettings.shop);
}

export async function getEconomyRuntime(): Promise<EconomyRuntimeState> {
  await seedTemplatesIfNeeded();
  const templates = await loadTemplateIndex();
  const classKey = await getActiveEconomyClassKey();
  let classSettings = await storeGet<EconomyClassSettings>(classSettingsKey(classKey));
  if (!classSettings) {
    const template = await getEconomyTemplate(DEFAULT_TEMPLATE_ID);
    const fallbackTemplate = template ?? DEFAULT_ECONOMY_TEMPLATES[0];
    const legacyConfig = await storeGet<EconomyConfig>(LEGACY_CONFIG_KEY);
    const legacyShop = await storeGet<ShopItem[]>(LEGACY_SHOP_KEY);
    classSettings = {
      schemaVersion: 1,
      classKey,
      templateId: fallbackTemplate?.id ?? DEFAULT_TEMPLATE_ID,
      config: normalizeConfig(legacyConfig ?? fallbackTemplate?.config ?? DEFAULT_ECONOMY_CONFIG),
      shop: normalizeShop(legacyShop ?? fallbackTemplate?.shop ?? DEFAULT_SHOP_ITEMS),
    };
    await storePut(classSettingsKey(classKey), classSettings);
  }
  const activeTemplate = (await getEconomyTemplate(classSettings.templateId)) ?? DEFAULT_ECONOMY_TEMPLATES[0];
  const config = normalizeConfig(classSettings.config ?? activeTemplate.config);
  const shop = normalizeShop(classSettings.shop ?? activeTemplate.shop);
  return {
    classKey,
    templateId: classSettings.templateId,
    config,
    shop,
    templates,
    classSettings: {
      schemaVersion: 1,
      classKey,
      templateId: classSettings.templateId,
      config: classSettings.config ? normalizeConfig(classSettings.config) : undefined,
      shop: classSettings.shop ? normalizeShop(classSettings.shop) : undefined,
    },
  };
}

// ─── Config ────────────────────────────────────────────────────────────────

export async function getEconomyConfig(): Promise<EconomyConfig> {
  const runtime = await getEconomyRuntime();
  return runtime.config;
}

export async function setEconomyConfig(cfg: EconomyConfig): Promise<void> {
  const runtime = await getEconomyRuntime();
  const nextConfig = normalizeConfig(cfg);
  const nextSettings: EconomyClassSettings = {
    ...runtime.classSettings,
    classKey: runtime.classKey,
    templateId: runtime.templateId,
    config: nextConfig,
  };
  await saveEconomyClassSettings(nextSettings);
  await storePut(LEGACY_CONFIG_KEY, nextConfig);
}

// ─── Shop ──────────────────────────────────────────────────────────────────

export async function getShop(): Promise<ShopItem[]> {
  const runtime = await getEconomyRuntime();
  return runtime.shop;
}

export async function setShop(items: ShopItem[]): Promise<void> {
  const runtime = await getEconomyRuntime();
  const nextShop = normalizeShop(items);
  const nextSettings: EconomyClassSettings = {
    ...runtime.classSettings,
    classKey: runtime.classKey,
    templateId: runtime.templateId,
    shop: nextShop,
  };
  await saveEconomyClassSettings(nextSettings);
  await storePut(LEGACY_SHOP_KEY, nextShop);
}

// ─── Accounts ──────────────────────────────────────────────────────────────

export async function getAccount(pupilId: string): Promise<EconomyAccount> {
  const key = `economy:account:${pupilId}`;
  const acc = await storeGet<EconomyAccount>(key);
  if (acc) return acc;
  return { accountId: `pupil:${pupilId}`, balance: 0, updatedAt: new Date().toISOString() };
}

async function updateAccount(pupilId: string, delta: number): Promise<number> {
  const acc = await getAccount(pupilId);
  const newBalance = Math.max(0, acc.balance + delta);
  const updated: EconomyAccount = {
    accountId: `pupil:${pupilId}`,
    balance: newBalance,
    updatedAt: new Date().toISOString(),
  };
  await storePut(`economy:account:${pupilId}`, updated);
  return newBalance;
}

function eventLogKey(attemptId: string): string {
  return `${EVENT_LOG_PREFIX}${attemptId}`;
}

async function saveEventLog(record: EconomyEventRecord): Promise<void> {
  await storePut(eventLogKey(record.attemptId), record);
}

async function getEventLog(attemptId: string): Promise<EconomyEventRecord | null> {
  return storeGet<EconomyEventRecord>(eventLogKey(attemptId));
}

function eventAppliesToTool(rule: EconomyAutomationRule, eventType: EconomyEventType): boolean {
  const flag = rule.eventTypes[eventType];
  return flag !== false;
}

function readToolRule(
  settings: EconomyAutomationSettings,
  toolKey: keyof EconomyAutomationSettings["tools"],
): EconomyAutomationRule | null {
  const rule = settings.tools[toolKey];
  return rule ? normalizeAutomationRule(rule) : null;
}

function getTransactionReason(rule: EconomyAutomationRule, fallback?: string): { title: string; category: "earn" | "spend" | "give" | "save" } {
  return {
    title: fallback ?? rule.reason,
    category: rule.category === "responsibility" || rule.category === "community" ? "earn" : "earn",
  };
}

// ─── PIN credentials ───────────────────────────────────────────────────────────

const PIN_MAX_ATTEMPTS = 5;
const PIN_LOCK_MS = 5 * 60 * 1000;

function pinKey(pupilId: string): string {
  return `economy:pin:${pupilId}`;
}

function assertPinFormat(pin: string): void {
  if (!/^\d{4}$/.test(pin)) {
    throw new Error("PIN must be exactly 4 digits");
  }
}

async function hashPin(pupilId: string, pin: string): Promise<string> {
  const payload = `bank-pin-v1:${pupilId}:${pin}`;
  const bytes = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex;
}

function remainingAttemptsFrom(credential: EconomyPinCredential): number {
  return Math.max(0, PIN_MAX_ATTEMPTS - credential.attempts);
}

export async function getPupilPinCredential(pupilId: string): Promise<EconomyPinCredential | null> {
  return storeGet<EconomyPinCredential>(pinKey(pupilId));
}

export async function setPupilPinCredential(
  pupilId: string,
  plainPin: string,
  options?: { mustChange?: boolean; resetBy?: string },
): Promise<void> {
  assertPinFormat(plainPin);
  const pinHash = await hashPin(pupilId, plainPin);
  const next: EconomyPinCredential = {
    pupilId,
    pinHash,
    attempts: 0,
    lockedUntil: null,
    mustChange: options?.mustChange ?? false,
    updatedAt: new Date().toISOString(),
    resetBy: options?.resetBy,
  };
  await storePut(pinKey(pupilId), next);
}

export async function verifyPupilPin(pupilId: string, plainPin: string): Promise<VerifyPinResult> {
  assertPinFormat(plainPin);
  const existing = await getPupilPinCredential(pupilId);
  if (!existing) {
    return { ok: false, reason: "missing", remainingAttempts: PIN_MAX_ATTEMPTS };
  }
  const now = Date.now();
  const lockUntilMs = existing.lockedUntil ? Date.parse(existing.lockedUntil) : 0;
  if (lockUntilMs > now) {
    return {
      ok: false,
      reason: "locked",
      remainingAttempts: remainingAttemptsFrom(existing),
      lockedUntil: existing.lockedUntil ?? undefined,
    };
  }

  const pinHash = await hashPin(pupilId, plainPin);
  if (pinHash === existing.pinHash) {
    const cleared: EconomyPinCredential = {
      ...existing,
      attempts: 0,
      lockedUntil: null,
      updatedAt: new Date().toISOString(),
    };
    await storePut(pinKey(pupilId), cleared);
    return {
      ok: true,
      mustChange: existing.mustChange,
      remainingAttempts: PIN_MAX_ATTEMPTS,
    };
  }

  const nextAttempts = existing.attempts + 1;
  const shouldLock = nextAttempts >= PIN_MAX_ATTEMPTS;
  const updated: EconomyPinCredential = {
    ...existing,
    attempts: nextAttempts,
    lockedUntil: shouldLock ? new Date(now + PIN_LOCK_MS).toISOString() : null,
    updatedAt: new Date().toISOString(),
  };
  await storePut(pinKey(pupilId), updated);
  return {
    ok: false,
    reason: "invalid",
    remainingAttempts: Math.max(0, PIN_MAX_ATTEMPTS - nextAttempts),
    lockedUntil: updated.lockedUntil ?? undefined,
  };
}

export async function changePupilPin(
  pupilId: string,
  oldPin: string,
  newPin: string,
): Promise<VerifyPinResult> {
  assertPinFormat(newPin);
  const verified = await verifyPupilPin(pupilId, oldPin);
  if (!verified.ok) return verified;
  await setPupilPinCredential(pupilId, newPin, { mustChange: false });
  return { ok: true, mustChange: false, remainingAttempts: PIN_MAX_ATTEMPTS };
}

export async function teacherResetPupilPin(
  pupilId: string,
  tempPin: string,
  actorId = "teacher",
): Promise<void> {
  await setPupilPinCredential(pupilId, tempPin, { mustChange: true, resetBy: actorId });
}

// ─── Transactions ───────────────────────────────────────────────────────────

export async function getTransactions(pupilId?: string, limit = 100): Promise<EconomyTransaction[]> {
  const rows = await storeGetByPrefix("economy:txn:");
  let txns = rows
    .map((r) => r.value as EconomyTransaction)
    .filter((t) => t && t.status !== "void")
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  if (pupilId) txns = txns.filter((t) => t.target?.pupilId === pupilId);
  return txns.slice(0, limit);
}

export async function getPendingSpends(): Promise<EconomyTransaction[]> {
  const rows = await storeGetByPrefix("economy:txn:");
  return rows
    .map((r) => r.value as EconomyTransaction)
    .filter((t) => t && t.status === "pendingApproval" && t.type === "spend")
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

export async function getPendingApprovals(): Promise<EconomyTransaction[]> {
  const rows = await storeGetByPrefix("economy:txn:");
  return rows
    .map((r) => r.value as EconomyTransaction)
    .filter((t) => t && t.status === "pendingApproval")
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

export async function approveTransaction(txnId: string): Promise<void> {
  const runtime = await getEconomyRuntime();
  if (!runtime.config.enabled) return;
  const txn = await storeGet<EconomyTransaction>(`economy:txn:${txnId}`);
  if (!txn) return;
  if (txn.status !== "pendingApproval") return;
  if (txn.target?.pupilId) {
    const delta = txn.type === "spend" ? -txn.amount : txn.amount;
    await updateAccount(txn.target.pupilId, delta);
  }
  await storePut(`economy:txn:${txnId}`, { ...txn, status: "committed" });
  // Decrement stock for the matching shop item (if any)
  try {
    const shop = await storeGet<ShopItem[]>("economy:shop");
    if (shop && txn.type === "spend") {
      const updated = shop.map((item) => {
        if (item.title === txn.reason.title && item.stock != null && item.stock > 0) {
          return { ...item, stock: item.stock - 1 };
        }
        return item;
      });
      if (JSON.stringify(updated) !== JSON.stringify(shop)) {
        await storePut("economy:shop", updated);
      }
    }
  } catch {
    // non-fatal: stock decrement failure shouldn't block approval
  }
}

export async function approveSpend(txnId: string): Promise<void> {
  await approveTransaction(txnId);
}

export async function voidTransaction(txnId: string): Promise<void> {
  const txn = await storeGet<EconomyTransaction>(`economy:txn:${txnId}`);
  if (!txn) return;
  await storePut(`economy:txn:${txnId}`, { ...txn, status: "void" });
}

// ─── Award coins ────────────────────────────────────────────────────────────

export type AwardCoinsArgs = {
  pupilIds: string[]; 
  amount: number;
  reason: { title: string; category: "earn" | "spend" | "give" | "save" };
  source?: EconomyEventSource;
};

export async function awardCoins(args: AwardCoinsArgs): Promise<void> {
  const runtime = await getEconomyRuntime();
  if (!runtime.config.enabled) return;
  if (!args.source && !runtime.config.integrations.manualQuickAwardEnabled) return;
  const { pupilIds, amount, reason, source } = args;

  if (source?.attemptId) {
    const existing = await storeGetByPrefix("economy:txn:");
    const alreadyAwarded = existing.some((r) => {
      const t = r.value as EconomyTransaction;
      return t?.source?.attemptId === source.attemptId;
    });
    if (alreadyAwarded) return;
  }

  for (const pupilId of pupilIds) {
    const id = uuidv4();
    const txn: EconomyTransaction = {
      id,
      timestamp: new Date().toISOString(),
      type: "earn",
      amount,
      toAccountId: `pupil:${pupilId}`,
      reason,
      source,
      actor: { actorType: source ? "system" : "teacher" },
      target: { pupilId },
      status: "committed",
    };
    await storePut(`economy:txn:${id}`, txn);
    await updateAccount(pupilId, amount);
  }
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readQueuedEvents(): EconomyEventInput[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(EVENT_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as EconomyEventInput[]) : [];
  } catch {
    return [];
  }
}

function writeQueuedEvents(next: EconomyEventInput[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(EVENT_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

async function countMatchingTxns(args: {
  pupilId?: string;
  toolKey: string;
  eventType: EconomyEventType;
  onDayKey: string;
  sessionId?: string;
}): Promise<number> {
  const txns = await getTransactions(args.pupilId, 500);
  return txns.filter((txn) =>
    txn.status !== "void"
    && txn.source?.toolKey === args.toolKey
    && txn.source?.eventType === args.eventType
    && dayKey(txn.timestamp) === args.onDayKey
    && (args.sessionId ? txn.source?.sessionId === args.sessionId : true)
  ).length;
}

async function findLatestMatchingTxn(args: {
  toolKey: string;
  eventType: EconomyEventType;
  sessionId?: string;
}): Promise<EconomyTransaction | null> {
  const txns = await getTransactions(undefined, 500);
  return txns.find((txn) =>
    txn.status !== "void"
    && txn.source?.toolKey === args.toolKey
    && txn.source?.eventType === args.eventType
    && (args.sessionId ? txn.source?.sessionId === args.sessionId : true)
  ) ?? null;
}

function eventToRecord(
  runtimeClassKey: string,
  input: EconomyEventInput,
  status: EconomyEventRecord["status"],
  extra?: Partial<EconomyEventRecord>,
): EconomyEventRecord {
  return {
    id: extra?.id ?? input.attemptId,
    classKey: runtimeClassKey,
    createdAt: extra?.createdAt ?? new Date().toISOString(),
    status,
    ...input,
    ...extra,
  };
}

export async function getEconomyToolRule(toolKey: string): Promise<EconomyAutomationRule | null> {
  const runtime = await getEconomyRuntime();
  const rule = runtime.config.integrations.tools[toolKey as keyof EconomyAutomationSettings["tools"]];
  return rule ? normalizeAutomationRule(rule) : null;
}

export async function emitEconomyEvent(
  input: EconomyEventInput,
  options?: { suppressQueue?: boolean },
): Promise<EconomyEventRecord> {
  const runtime = await getEconomyRuntime();
  const rule = runtime.config.integrations.tools[input.toolKey as keyof EconomyAutomationSettings["tools"]];
  const normalizedRule = rule ? normalizeAutomationRule(rule) : null;
  const attemptId = input.attemptId;
  const existing = await getEventLog(attemptId);
  if (existing && existing.status !== "error") {
    return existing;
  }

  const pupilIds = (input.pupilIds ?? (input.pupilId ? [input.pupilId] : [])).filter((pupilId, index, list) => list.indexOf(pupilId) === index);
  const sessionId = typeof input.meta?.sessionId === "string" ? input.meta.sessionId : undefined;
  const queueAndReturn = async (record: EconomyEventRecord) => {
    await saveEventLog(record);
    return record;
  };

  if (!runtime.config.enabled || !normalizedRule || !normalizedRule.enabled || normalizedRule.mode === "off") {
    const record = eventToRecord(runtime.classKey, input, "ignored", {
      reason: "Economy disabled for this tool",
      mode: normalizedRule?.mode ?? "off",
      category: normalizedRule?.category,
    });
    return queueAndReturn(record);
  }

  if (!normalizedRule.eventTypes[input.eventType]) {
    const record = eventToRecord(runtime.classKey, input, "ignored", {
      reason: "Event type is turned off",
      mode: normalizedRule.mode,
      category: normalizedRule.category,
    });
    return queueAndReturn(record);
  }

  if (pupilIds.length === 0) {
    const record = eventToRecord(runtime.classKey, input, "ignored", {
      reason: "No pupil target provided",
      mode: normalizedRule.mode,
      category: normalizedRule.category,
    });
    return queueAndReturn(record);
  }

  const amount = Math.max(1, input.amount ?? normalizedRule.amount);
  const today = dayKey(new Date().toISOString());

  if (normalizedRule.maxPerSession != null && sessionId) {
    const sessionCount = (await getTransactions(undefined, 500)).filter((txn) =>
      txn.status !== "void"
      && txn.source?.toolKey === input.toolKey
      && txn.source?.eventType === input.eventType
      && txn.source?.sessionId === sessionId
    ).length;
    if (sessionCount >= normalizedRule.maxPerSession) {
      const record = eventToRecord(runtime.classKey, input, "ignored", {
        reason: "Session cap reached",
        mode: normalizedRule.mode,
        category: normalizedRule.category,
      });
      return queueAndReturn(record);
    }
  }

  if (normalizedRule.cooldownHours != null) {
    const lastTxn = await findLatestMatchingTxn({
      toolKey: input.toolKey,
      eventType: input.eventType,
      sessionId,
    });
    if (lastTxn) {
      const ageMs = Date.now() - Date.parse(lastTxn.timestamp);
      if (ageMs >= 0 && ageMs < normalizedRule.cooldownHours * 60 * 60 * 1000) {
        const record = eventToRecord(runtime.classKey, input, "ignored", {
          reason: "Cooldown active",
          mode: normalizedRule.mode,
          category: normalizedRule.category,
        });
        return queueAndReturn(record);
      }
    }
  }

  for (const pupilId of pupilIds) {
    if (normalizedRule.maxPerPupilPerDay != null) {
      const count = await countMatchingTxns({
        pupilId,
        toolKey: input.toolKey,
        eventType: input.eventType,
        onDayKey: today,
        sessionId,
      });
      if (count >= normalizedRule.maxPerPupilPerDay) {
        const record = eventToRecord(runtime.classKey, input, "ignored", {
          reason: "Daily cap reached",
          mode: normalizedRule.mode,
          category: normalizedRule.category,
        });
        return queueAndReturn(record);
      }
    }
  }

  if (normalizedRule.mode === "teacher_confirm") {
    for (const pupilId of pupilIds) {
      const txnId = uuidv4();
      const txn: EconomyTransaction = {
        id: txnId,
        timestamp: new Date().toISOString(),
        type: "earn",
        amount,
        toAccountId: `pupil:${pupilId}`,
        reason: { title: normalizedRule.reason, category: "earn" },
        source: {
          toolKey: input.toolKey,
          attemptId,
          eventType: input.eventType,
          ruleId: input.toolKey,
          sessionId,
        },
        actor: { actorType: "system" },
        target: { pupilId },
        status: "pendingApproval",
      };
      await storePut(`economy:txn:${txnId}`, txn);
    }
    const record = eventToRecord(runtime.classKey, input, "pendingApproval", {
      reason: normalizedRule.reason,
      category: normalizedRule.category,
      mode: normalizedRule.mode,
    });
    return queueAndReturn(record);
  }

  try {
    await awardCoins({
      pupilIds,
      amount,
      reason: { title: normalizedRule.reason, category: "earn" },
      source: {
        toolKey: input.toolKey,
        attemptId,
        eventType: input.eventType,
        ruleId: input.toolKey,
        sessionId,
      },
    });
    const record = eventToRecord(runtime.classKey, input, "processed", {
      reason: normalizedRule.reason,
      category: normalizedRule.category,
      mode: normalizedRule.mode,
    });
    return await queueAndReturn(record);
  } catch (error) {
    const record = eventToRecord(runtime.classKey, input, "error", {
      reason: normalizedRule.reason,
      category: normalizedRule.category,
      mode: normalizedRule.mode,
      error: error instanceof Error ? error.message : "Failed to process event",
    });
    if (!options?.suppressQueue) {
      const queued = readQueuedEvents();
      if (!queued.some((item) => item.attemptId === input.attemptId)) {
        queued.push(input);
        writeQueuedEvents(queued);
      }
    }
    return queueAndReturn(record);
  }
}

export async function flushQueuedEconomyEvents(): Promise<void> {
  const queued = readQueuedEvents();
  if (queued.length === 0) return;
  const remaining: EconomyEventInput[] = [];
  for (const event of queued) {
    try {
      await emitEconomyEvent(event, { suppressQueue: true });
    } catch {
      remaining.push(event);
    }
  }
  writeQueuedEvents(remaining);
}


/** Pupil donates from their balance into a class-wide savings jar (ledger + config). */
export async function donateToClassJar(args: {
  pupilId: string;
  jarId: string;
  amount: number;
}): Promise<void> {
  const runtime = await getEconomyRuntime();
  if (!runtime.config.enabled) return;
  const { pupilId, jarId, amount } = args;
  if (amount < 1) throw new Error("Invalid amount");
  const cfg = await getEconomyConfig();
  const jars: SavingsJar[] = cfg.savingsJars ?? [];
  const jar = jars.find((j) => j.id === jarId);
  if (!jar) throw new Error("Jar not found");
  const acc = await getAccount(pupilId);
  if (acc.balance < amount) throw new Error("Insufficient balance");

  await updateAccount(pupilId, -amount);

  const nextJars = jars.map((j) =>
    j.id === jarId ? { ...j, currentAmount: j.currentAmount + amount } : j,
  );
  await setEconomyConfig({ ...cfg, savingsJars: nextJars });

  const id = uuidv4();
  const txn: EconomyTransaction = {
    id,
    timestamp: new Date().toISOString(),
    type: "spend",
    amount,
    fromAccountId: `pupil:${pupilId}`,
    reason: { title: `Team saving: ${jar.label}`, category: "give" },
    actor: { actorType: "system" },
    target: { pupilId },
    status: "committed",
  };
  await storePut(`economy:txn:${id}`, txn);
}

/** Teacher-only: add coins to a jar without taking from any pupil (bank match). */
export async function teacherBoostClassJar(jarId: string, amount: number): Promise<void> {
  const runtime = await getEconomyRuntime();
  if (!runtime.config.enabled) return;
  if (amount < 1) return;
  const cfg = await getEconomyConfig();
  const jars: SavingsJar[] = cfg.savingsJars ?? [];
  const nextJars = jars.map((j) =>
    j.id === jarId ? { ...j, currentAmount: j.currentAmount + amount } : j,
  );
  await setEconomyConfig({ ...cfg, savingsJars: nextJars });
}

export async function resetClassJar(jarId: string): Promise<void> {
  const runtime = await getEconomyRuntime();
  if (!runtime.config.enabled) return;
  const cfg = await getEconomyConfig();
  const jars: SavingsJar[] = cfg.savingsJars ?? [];
  const nextJars = jars.map((j) =>
    j.id === jarId ? { ...j, currentAmount: 0 } : j,
  );
  await setEconomyConfig({ ...cfg, savingsJars: nextJars });
}

export async function requestSpend(args: {
  pupilId: string;
  item: ShopItem;
  requiresApproval: boolean;
}): Promise<void> {
  const runtime = await getEconomyRuntime();
  if (!runtime.config.enabled) return;
  const { pupilId, item, requiresApproval } = args;
  const acc = await getAccount(pupilId);
  if (acc.balance < item.price) throw new Error("Insufficient balance");

  const id = uuidv4();
  const txn: EconomyTransaction = {
    id,
    timestamp: new Date().toISOString(),
    type: "spend",
    amount: item.price,
    fromAccountId: `pupil:${pupilId}`,
    reason: { title: item.title, category: "spend" },
    actor: { actorType: "teacher" },
    target: { pupilId },
    status: requiresApproval ? "pendingApproval" : "committed",
  };
  await storePut(`economy:txn:${id}`, txn);
  if (!requiresApproval) {
    await updateAccount(pupilId, -item.price);
  }
}
