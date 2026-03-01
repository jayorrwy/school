export type DifficultyLevel = "Support" | "Core" | "Challenge";
export type ConfidenceLevel = "sure" | "not_sure" | "guess";
export type DifficultyMode  = "Fixed" | "Adaptive";
export type MasteryLevel    = "secure" | "developing" | "not_yet" | "not_assessed";

export interface LiteracyQuestion {
  id:              string;
  packId:          string;
  area:            string;
  cfeCode:         string | null;
  skillTag:        string;
  impactLevel:     string | null;
  difficultyLevel: DifficultyLevel;
  type:            "mcq" | "short";
  prompt:          string;
  choices:         string[] | null;
  answer:          string;
  acceptedAnswers: string[] | null;
  hint:            string | null;
  misconceptionTag?: string | null;
}

export interface SessionResponse {
  questionId:      string;
  givenAnswer:     string;
  isCorrect:       boolean;
  confidence:      ConfidenceLevel;
  timeMs:          number;
  difficultyLevel: DifficultyLevel;
  isProbe:         boolean;
  skillTag:        string;
  area:            string;
  misconceptionTag?: string | null;
}

export interface SkillTagStat {
  skillTag:    string;
  area:        string;
  level:       DifficultyLevel;
  correct:     number;
  total:       number;
  mastery:     MasteryLevel;
  sureWrong:   number;
  guessCount:  number;
  slowCount:   number;
}

export interface PupilSummary {
  pupilId:       string;
  firstName:     string;
  priorityScore: number;
  lastSeen:      string | null;
  areaMastery:   Record<string, MasteryLevel>;
  whyChips:      string[];
  hasSureWrong:  boolean;
  isGuessing:    boolean;
  isSlow:        boolean;
  isStale:       boolean;
}

export interface PupilDetail extends PupilSummary {
  sessions:      SessionSummary[];
  skillStats:    SkillTagStat[];
  itemList:      ItemRecord[];
  teacherNote:   string | null;
}

export interface SessionSummary {
  id:             string;
  packId:         string;
  startedAt:      string;
  completedAt:    string | null;
  difficultyMode: string;
  totalQuestions: number | null;
  correctCount:   number | null;
}

export interface ItemRecord {
  questionId:      string;
  prompt:          string;
  givenAnswer:     string;
  correctAnswer:   string;
  isCorrect:       boolean;
  confidence:      string | null;
  timeMs:          number | null;
  difficultyLevel: string;
  skillTag:        string;
  area:            string;
}

export interface AreaSummary {
  area:           string;
  assessed:       number;
  total:          number;
  pctSecure:      number;
  pctDeveloping:  number;
  pctNotYet:      number;
  sureWrongCount: number;
  guessingCount:  number;
  slowCount:      number;
  supportSecurePct: number;
  coreSecurePct:  number;
  challengeAttemptedPct: number;
}

export interface InterventionEntry {
  pupilId:       string;
  firstName:     string;
  priorityScore: number;
  whyChips:      string[];
  areaMastery:   Record<string, MasteryLevel>;
}

export interface OverviewData {
  coverage:          Record<string, { assessed: number; total: number }>;
  areaSummaries:     AreaSummary[];
  interventionQueue: InterventionEntry[];
  totalPupils:       number;
}
