// ---------------------------------------------------------------------------
// Core numeracy system types
// ---------------------------------------------------------------------------

export type Level = "support" | "core" | "challenge";

export type CfELevel = "early" | "first" | "second" | "mixed";

export type BlockType =
  | "explore"
  | "explain"
  | "practice"
  | "apply"
  | "check"
  | "intervene";

export type RendererKey =
  | "dailyStarter"
  | "arrayLab"
  | "fractionLab"
  | "timeLab"
  | "calendarTimetable"
  | "quickCheck"
  | "mentalMathsLink";

export type NumeracyView = "teach" | "library" | "tools";

// ---------------------------------------------------------------------------
// Activity block — one teachable unit inside a session
// ---------------------------------------------------------------------------

export interface ActivityBlock {
  id: string;
  renderer: RendererKey;
  title: string;
  type: BlockType;
  taskRef?: string;
  tierOverrides?: Partial<Record<Level, unknown>>;
  teacherNotes?: string;
}

// ---------------------------------------------------------------------------
// Session — an ordered sequence of activity blocks
// ---------------------------------------------------------------------------

export interface Session {
  id: string;
  title: string;
  description?: string;
  estimatedMinutes?: number;
  blocks: ActivityBlock[];
}

// ---------------------------------------------------------------------------
// Pack — the main reusable teacher planning unit
// ---------------------------------------------------------------------------

export interface Pack {
  id: string;
  title: string;
  description: string;
  cfeLevel: CfELevel;
  organisers: string[];
  topics: string[];
  tags: string[];
  defaultTier: Level | "mixed";
  sessions: Session[];
  origin?: "default" | "duplicate" | "custom";
  createdAt?: string;
}
