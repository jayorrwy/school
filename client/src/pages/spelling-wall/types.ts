// Spelling Wall — shared TypeScript types (mirrors server schema)

export interface SwClass {
  id: number;
  name: string;
  yearLabel: string;
  termLabel: string;
  isActive: boolean;
  createdAt: string | null;
  archivedAt: string | null;
}

export interface SwGroup {
  id: number;
  classId: number;
  name: string;
  emoji: string;
  colorSlot: number;
  description: string | null;
  sortOrder: number;
}

export interface SwWeek {
  id: number;
  classId: number;
  label: string;
  dateRange: string;
  sortOrder: number;
  isActive: boolean;
}

export interface SwWord {
  id: number;
  weekId: number;
  groupId: number;
  word: string;
  focusPattern: string;
  hlPattern: string | null;
  meaning: string | null;
  tip: string | null;
  syllables: string[] | null;
  sentenceStems: string[] | null;
  dictationSentence: string | null;
  incorrectForm: string | null;
  sortCategory: string | null;
  audioText: string | null;
  teacherNotes: string | null;
  sortOrder: number;
}

export interface SwClassFull extends SwClass {
  groups: SwGroup[];
  weeks: SwWeek[];
}

/** Words keyed by group ID */
export type WordsByGroup = Record<number, SwWord[]>;

/** Colour palette entry derived from colorSlot */
export interface SwPalette {
  from: string;
  to: string;
  light: string;
  dark: string;
  glow: string;
  num: string;
}

export interface SwImportRow {
  weekLabel: string;
  groupName: string;
  word: string;
  focusPattern?: string;
  hlPattern?: string;
  meaning?: string;
  tip?: string;
  syllablesRaw?: string;
  stem1?: string;
  stem2?: string;
  stem3?: string;
  dictationSentence?: string;
  incorrectForm?: string;
  sortCategory?: string;
  _error?: string;
}

export interface SwImportPreview {
  rows: SwImportRow[];
  errors: string[];
  newWeeks: string[];
  newGroups: string[];
}
