import type { DifficultyLevel, ConfidenceLevel, MasteryLevel } from "./types";

export const PACK_ID = "PACK1_SPELLING_GRAMMAR";

export const SKILL_TAG_LABELS: Record<string, string> = {
  "spelling_a-e":               "Magic E (a-e)",
  "spelling_i-e":               "Magic E (i-e)",
  "spelling_o-e":               "Magic E (o-e)",
  "spelling_u-e":               "Magic E (u-e)",
  "spelling_ai/ay":             "Long A (ai/ay)",
  "spelling_ee/ea":             "Long E (ee/ea)",
  "spelling_ie/igh":            "Long I (ie/igh)",
  "spelling_y_sound":           "Y Sound",
  "spelling_soft_c":            "Soft C",
  "spelling_soft_g":            "Soft G",
  "spelling_le_endings":        "-le Endings",
  "spelling_tion":              "-tion Words",
  "spelling_ture":              "-ture Words",
  "spelling_ie_ee":             "ie/ee Pattern",
  "common_words":               "Common Words",
  "subordinating_conjunctions": "Subordinating Conjunctions",
  "ing_ed_rules":               "ing / ed Rules",
  "sentence_openers_flow":      "Sentence Openers",
  "fragments":                  "Complete Sentences",
  "adverbs_time":               "Adverbs of Time",
  "adverbs_place":              "Adverbs of Place",
  "adverbs_manner":             "Adverbs of Manner",
  "comma_two_adjectives":       "Commas + Adjectives",
  "paragraphing":               "Paragraphing",
  "commas_in_lists":            "Commas in Lists",
};

export const AREA_CONFIG: Record<string, { emoji: string; colour: string; light: string; textDark: string }> = {
  "Spelling-Phonics":    { emoji: "✏️", colour: "#7c3aed", light: "#ede9fe", textDark: "#4c1d95" },
  "Grammar-Punctuation": { emoji: "📝", colour: "#d97706", light: "#fef3c7", textDark: "#78350f" },
  "Reading":             { emoji: "📖", colour: "#0891b2", light: "#e0f2fe", textDark: "#0c4a6e" },
  "Writing":             { emoji: "✍️", colour: "#059669", light: "#d1fae5", textDark: "#064e3b" },
};

export const PACK_DEFS = [
  {
    id:          "PACK1_SPELLING_GRAMMAR",
    name:        "Spelling + Grammar",
    emoji:       "🔤",
    description: "Spelling patterns · Grammar · Punctuation",
    time:        "8–10 mins",
    areas:       ["Spelling-Phonics", "Grammar-Punctuation"],
    gradient:    "from-violet-500 to-amber-500",
    active:      true,
  },
  {
    id:          "PACK2_READING",
    name:        "Reading Comprehension",
    emoji:       "📖",
    description: "Fact vs opinion · Character motivation · Evidence",
    time:        "10–12 mins",
    areas:       ["Reading"],
    gradient:    "from-sky-500 to-blue-600",
    active:      false,
  },
  {
    id:          "PACK3_WRITING",
    name:        "Writing Skills",
    emoji:       "✍️",
    description: "Paragraphing · Sentence variety · Vocabulary",
    time:        "6–8 mins",
    areas:       ["Writing"],
    gradient:    "from-emerald-500 to-teal-600",
    active:      false,
  },
  {
    id:          "PACK4_QUICK",
    name:        "Quick Check",
    emoji:       "⚡",
    description: "Samples all areas lightly",
    time:        "4–5 mins",
    areas:       ["Spelling-Phonics", "Grammar-Punctuation", "Reading"],
    gradient:    "from-pink-500 to-rose-600",
    active:      false,
  },
];

export const CONFIDENCE_OPTIONS: { key: ConfidenceLevel; label: string; emoji: string; colour: string }[] = [
  { key: "sure",     label: "Sure!",    emoji: "😎", colour: "#16a34a" },
  { key: "not_sure", label: "Not sure", emoji: "🤔", colour: "#d97706" },
  { key: "guess",    label: "A guess",  emoji: "🙈", colour: "#6b7280" },
];

export const LEVEL_ORDER: DifficultyLevel[] = ["Support", "Core", "Challenge"];

export const LEVEL_CONFIG: Record<DifficultyLevel, { colour: string; bg: string; label: string; emoji: string }> = {
  Support:   { colour: "#16a34a", bg: "#dcfce7", label: "Support",   emoji: "💚" },
  Core:      { colour: "#2563eb", bg: "#dbeafe", label: "Core",      emoji: "💙" },
  Challenge: { colour: "#7c3aed", bg: "#ede9fe", label: "Challenge", emoji: "💜" },
};

export const MASTERY_CONFIG: Record<MasteryLevel, { colour: string; bg: string; label: string; dot: string }> = {
  secure:       { colour: "#15803d", bg: "#dcfce7", label: "Secure",       dot: "🟢" },
  developing:   { colour: "#b45309", bg: "#fef3c7", label: "Developing",   dot: "🟡" },
  not_yet:      { colour: "#dc2626", bg: "#fee2e2", label: "Not yet",      dot: "🔴" },
  not_assessed: { colour: "#9ca3af", bg: "#f3f4f6", label: "Not assessed", dot: "⚪" },
};

export const ENCOURAGE_MSGS = [
  "Brilliant work — you're a star! ⭐",
  "Fantastic effort today! 🚀",
  "You should be really proud of that! 🦁",
  "Amazing — your brain is working hard! 🧠",
  "Super session — keep it up! 🌟",
  "Every question makes you smarter! 💪",
  "You gave it your best — that's all that matters! 🎉",
  "What a legend! 🏆",
  "Incredible focus — well done! 🎯",
  "Keep shining — you're doing great! ✨",
];

export const BADGE_DEFS = [
  { key: "hot_streak",    label: "Hot Streak!",     emoji: "🔥", check: (r: { maxStreak: number }) => r.maxStreak >= 5 },
  { key: "spelling_star", label: "Spelling Star!",  emoji: "⭐", check: (r: { spellingPct: number }) => r.spellingPct >= 80 },
  { key: "grammar_champ", label: "Grammar Champ!",  emoji: "📝", check: (r: { grammarPct: number }) => r.grammarPct >= 80 },
  { key: "never_give_up", label: "Never Give Up!",  emoji: "💪", check: (r: { totalPct: number; total: number }) => r.total >= 15 && r.totalPct < 60 },
  { key: "sure_thing",    label: "Sure Thing!",     emoji: "😎", check: (r: { sureCorrect: number }) => r.sureCorrect >= 5 },
  { key: "perfect",       label: "Perfect Round!",  emoji: "🎯", check: (r: { totalPct: number; total: number }) => r.totalPct === 100 && r.total >= 5 },
];

export const CHOICE_COLOURS = [
  { bg: "#fce7f3", border: "#f9a8d4", text: "#831843" },
  { bg: "#e0f2fe", border: "#7dd3fc", text: "#0c4a6e" },
  { bg: "#fef9c3", border: "#fde047", text: "#713f12" },
  { bg: "#dcfce7", border: "#86efac", text: "#14532d" },
];

export const MASTERY_THRESHOLD = { secure: 75, developing: 40 };
export const SESSION_MAX_QUESTIONS = 20;
export const SLOW_CORRECT_MS = 8000;
export const STALE_DAYS = 14;
