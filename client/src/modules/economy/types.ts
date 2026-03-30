export type EconomyConfig = {
  version: 1;
  enabled: boolean;
  currency: { name: string; symbol: string };
  privacy: {
    pupilCanSeeOwnBalance: boolean;
    showLeaderboards: boolean;
  };
  rules: {
    requireTeacherApprovalForSpends: boolean;
    allowNegativeBalances: boolean;
  };
  earnPresets?: EarnPreset[];
  savingsJars?: SavingsJar[];
  weeklyAllowance?: EconomyAllowancePolicy;
  jobWages?: EconomyJobWagesPolicy;
  integrations: EconomyAutomationSettings;
};

export type EconomyAllowancePolicy = {
  enabled: boolean;
  amount: number;
  cadence: "weekly" | "daily";
};

export type EconomyJobWagesPolicy = {
  enabled: boolean;
  roles: EconomyJobWageRole[];
};

export type EconomyJobWageRole = {
  id: string;
  title: string;
  amount: number;
};

export type EarnPreset = {
  title: string;
  amount: number;
};

export type SavingsJar = {
  id: string;
  label: string;
  targetAmount: number;
  currentAmount: number;
  emoji?: string;
};

export type EconomyRewardMode = "off" | "teacher_confirm" | "auto_award";

export type EconomyRewardCategory = "participation" | "effort" | "responsibility" | "community";

export type EconomyEventType =
  | "session_completed"
  | "task_completed"
  | "streak_completed"
  | "job_completed"
  | "teacher_recognition"
  | "weekly_allowance_due"
  | "class_goal_reached";

export type EconomyToolKey =
  | "manual"
  | "checkin"
  | "flash-recall"
  | "class-jobs"
  | "quick-check"
  | "reading"
  | "newsround"
  | "spelling"
  | "numeracy"
  | "morning-meeting"
  | "inquiry";

export type EconomyEventSource = {
  toolKey: string;
  attemptId?: string;
  eventType?: EconomyEventType;
  ruleId?: string;
  sessionId?: string;
};

export type EconomyAutomationRule = {
  enabled: boolean;
  mode: EconomyRewardMode;
  amount: number;
  reason: string;
  category: EconomyRewardCategory;
  eventTypes: Partial<Record<EconomyEventType, boolean>>;
  maxPerPupilPerDay?: number;
  maxPerSession?: number;
  cooldownHours?: number;
};

export type EconomyAutomationSettings = {
  enabled: boolean;
  manualQuickAwardEnabled: boolean;
  tools: Partial<Record<EconomyToolKey, EconomyAutomationRule>>;
};

export type EconomyEventInput = {
  toolKey: EconomyToolKey;
  eventType: EconomyEventType;
  pupilId?: string;
  pupilIds?: string[];
  amount?: number;
  attemptId: string;
  meta?: Record<string, unknown>;
};

export type EconomyEventRecord = EconomyEventInput & {
  id: string;
  classKey: string;
  createdAt: string;
  status: "ignored" | "queued" | "processed" | "pendingApproval" | "duplicate" | "error";
  reason?: string;
  category?: EconomyRewardCategory;
  mode?: EconomyRewardMode;
  error?: string;
};

export type EconomyTransaction = {
  id: string;
  timestamp: string;
  type: "earn" | "spend" | "adjust" | "refund";
  amount: number;
  toAccountId?: string;
  fromAccountId?: string;
  reason: { title: string; category: "earn" | "spend" | "give" | "save" };
  source?: EconomyEventSource;
  actor: { actorType: "teacher" | "system" };
  target?: { pupilId?: string };
  status: "committed" | "pendingApproval" | "void";
};

export type EconomyAccount = {
  accountId: string;
  balance: number;
  updatedAt: string;
};

export type EconomyPinCredential = {
  pupilId: string;
  pinHash: string;
  attempts: number;
  lockedUntil?: string | null;
  mustChange: boolean;
  updatedAt: string;
  resetBy?: string;
};

export type VerifyPinResult =
  | {
      ok: true;
      mustChange: boolean;
      remainingAttempts: number;
    }
  | {
      ok: false;
      reason: "missing" | "invalid" | "locked";
      remainingAttempts: number;
      lockedUntil?: string;
    };

export type ShopItem = {
  id: string;
  title: string;
  price: number;
  stock?: number;
  cooldownDays?: number;
  requiresApproval: boolean;
  iconKey?: string;
};

export type EconomyTemplateMeta = {
  id: string;
  name: string;
  description: string;
  stageLabel: string;
  isStarter: boolean;
  schemaVersion: 1;
  updatedAt: string;
};

export type EconomyTemplateRecord = EconomyTemplateMeta & {
  config: EconomyConfig;
  shop: ShopItem[];
};

export type EconomyClassSettings = {
  schemaVersion: 1;
  classKey: string;
  templateId: string;
  config?: EconomyConfig;
  shop?: ShopItem[];
};

export type EconomyRuntimeState = {
  classKey: string;
  templateId: string;
  config: EconomyConfig;
  shop: ShopItem[];
  templates: EconomyTemplateMeta[];
  classSettings: EconomyClassSettings;
};

export const DEFAULT_CURRENCY = { name: "Thistle Coins", symbol: "TC" };

export const DEFAULT_EARN_PRESETS: EarnPreset[] = [
  { title: "Great work", amount: 1 },
  { title: "Correct answer", amount: 1 },
  { title: "Helping others", amount: 2 },
  { title: "Class job", amount: 5 },
  { title: "Check-in bonus", amount: 1 },
];

export const DEFAULT_ECONOMY_AUTOMATION_RULES: EconomyAutomationSettings = {
  enabled: true,
  manualQuickAwardEnabled: true,
  tools: {
    manual: {
      enabled: true,
      mode: "teacher_confirm",
      amount: 1,
      reason: "Manual award",
      category: "effort",
      eventTypes: {
        teacher_recognition: true,
      },
    },
    checkin: {
      enabled: false,
      mode: "auto_award",
      amount: 1,
      reason: "Check-in completed",
      category: "participation",
      eventTypes: {
        session_completed: true,
      },
      maxPerPupilPerDay: 1,
      maxPerSession: 1,
    },
    "flash-recall": {
      enabled: false,
      mode: "teacher_confirm",
      amount: 1,
      reason: "Flash recall completed",
      category: "effort",
      eventTypes: {
        session_completed: true,
      },
      maxPerSession: 1,
    },
    "quick-check": {
      enabled: false,
      mode: "teacher_confirm",
      amount: 1,
      reason: "Quick check completed",
      category: "participation",
      eventTypes: {
        task_completed: true,
      },
      maxPerPupilPerDay: 1,
      maxPerSession: 1,
    },
    "class-jobs": {
      enabled: false,
      mode: "auto_award",
      amount: 1,
      reason: "Class job completed",
      category: "responsibility",
      eventTypes: {
        job_completed: true,
      },
    },
    reading: {
      enabled: false,
      mode: "teacher_confirm",
      amount: 1,
      reason: "Reading session completed",
      category: "effort",
      eventTypes: {
        session_completed: true,
      },
      maxPerPupilPerDay: 1,
      maxPerSession: 1,
    },
    newsround: {
      enabled: false,
      mode: "teacher_confirm",
      amount: 1,
      reason: "Newsround task completed",
      category: "participation",
      eventTypes: {
        task_completed: true,
      },
      maxPerPupilPerDay: 1,
      maxPerSession: 1,
    },
    spelling: {
      enabled: false,
      mode: "teacher_confirm",
      amount: 1,
      reason: "Spelling session completed",
      category: "effort",
      eventTypes: {
        session_completed: true,
      },
      maxPerPupilPerDay: 1,
      maxPerSession: 1,
    },
    numeracy: {
      enabled: false,
      mode: "teacher_confirm",
      amount: 1,
      reason: "Numeracy session completed",
      category: "effort",
      eventTypes: {
        session_completed: true,
      },
      maxPerPupilPerDay: 1,
      maxPerSession: 1,
    },
    "morning-meeting": {
      enabled: false,
      mode: "teacher_confirm",
      amount: 1,
      reason: "Morning meeting completed",
      category: "participation",
      eventTypes: {
        session_completed: true,
      },
      maxPerPupilPerDay: 1,
      maxPerSession: 1,
    },
    inquiry: {
      enabled: false,
      mode: "teacher_confirm",
      amount: 1,
      reason: "Inquiry session completed",
      category: "participation",
      eventTypes: {
        session_completed: true,
      },
      maxPerPupilPerDay: 1,
      maxPerSession: 1,
    },
  },
};

export const DEFAULT_SHOP_ITEMS: ShopItem[] = [
  { id: "s1", title: "Sit beside a friend", price: 10, requiresApproval: true },
  { id: "s2", title: "Choose the starter", price: 15, requiresApproval: true },
  { id: "s3", title: "Extra iPad time", price: 20, requiresApproval: true },
  { id: "s4", title: "Show and tell slot", price: 25, requiresApproval: true },
  { id: "s5", title: "Bring a cuddly toy", price: 30, requiresApproval: true },
];

export const DEFAULT_SAVINGS_JARS: SavingsJar[] = [
  { id: "jar_treat", label: "Class treat fund", targetAmount: 100, currentAmount: 0, emoji: "\uD83C\uDF6A" },
  { id: "jar_kindness", label: "Kindness and charity pot", targetAmount: 50, currentAmount: 0, emoji: "\u2764\uFE0F" },
];

export const DEFAULT_ECONOMY_CONFIG: EconomyConfig = {
  version: 1,
  enabled: true,
  currency: DEFAULT_CURRENCY,
  privacy: {
    pupilCanSeeOwnBalance: true,
    showLeaderboards: false,
  },
  rules: {
    requireTeacherApprovalForSpends: true,
    allowNegativeBalances: false,
  },
  earnPresets: DEFAULT_EARN_PRESETS,
  savingsJars: DEFAULT_SAVINGS_JARS,
  weeklyAllowance: {
    enabled: false,
    amount: 1,
    cadence: "weekly",
  },
  jobWages: {
    enabled: false,
    roles: [
      { id: "line-leader", title: "Line leader", amount: 1 },
      { id: "tech-helper", title: "Tech helper", amount: 1 },
      { id: "tidy-team", title: "Tidy team", amount: 1 },
    ],
  },
  integrations: DEFAULT_ECONOMY_AUTOMATION_RULES,
};

const seededAt = new Date().toISOString();

export const DEFAULT_ECONOMY_TEMPLATES: EconomyTemplateRecord[] = [
  {
    id: "starter-bank",
    name: "Class Bank Starter",
    description: "The current bank setup, tuned for everyday classroom use.",
    stageLabel: "All classes",
    isStarter: true,
    schemaVersion: 1,
    updatedAt: seededAt,
    config: DEFAULT_ECONOMY_CONFIG,
    shop: DEFAULT_SHOP_ITEMS,
  },
  {
    id: "starter-wallet",
    name: "Simple Choices Bank",
    description: "A lighter template with smaller shop choices and a calmer saving rhythm.",
    stageLabel: "Early / First Level",
    isStarter: true,
    schemaVersion: 1,
    updatedAt: seededAt,
    config: {
      ...DEFAULT_ECONOMY_CONFIG,
      weeklyAllowance: { enabled: true, amount: 1, cadence: "weekly" },
      jobWages: {
        enabled: true,
        roles: [
          { id: "line-leader", title: "Line leader", amount: 1 },
          { id: "tech-helper", title: "Tech helper", amount: 1 },
        ],
      },
    },
    shop: [
      { id: "s1", title: "Sit beside a friend", price: 8, requiresApproval: true },
      { id: "s2", title: "Choose the starter", price: 10, requiresApproval: true },
      { id: "s3", title: "Extra iPad time", price: 15, requiresApproval: true },
    ],
  },
];
