import type { SwPalette } from "./types";

// ─── 6-slot pastel colour palette ────────────────────────────────────────────
export const SW_PALETTE: SwPalette[] = [
  { from:"#F472B6", to:"#EC4899", light:"#FDF2F8", dark:"#831843", glow:"#F472B640", num:"#EC4899" }, // 0 Rose
  { from:"#FB923C", to:"#F97316", light:"#FFF7ED", dark:"#7C2D12", glow:"#FB923C40", num:"#F97316" }, // 1 Orange
  { from:"#FBBF24", to:"#F59E0B", light:"#FFFBEB", dark:"#78350F", glow:"#FBBF2440", num:"#F59E0B" }, // 2 Amber
  { from:"#34D399", to:"#10B981", light:"#ECFDF5", dark:"#064E3B", glow:"#34D39940", num:"#10B981" }, // 3 Emerald
  { from:"#38BDF8", to:"#0EA5E9", light:"#F0F9FF", dark:"#0C4A6E", glow:"#38BDF840", num:"#0EA5E9" }, // 4 Sky
  { from:"#A78BFA", to:"#8B5CF6", light:"#F5F3FF", dark:"#3B0764", glow:"#A78BFA40", num:"#8B5CF6" }, // 5 Violet
];

export function getGroupPalette(colorSlot: number): SwPalette {
  return SW_PALETTE[Math.max(0, Math.min(5, colorSlot))];
}

// ─── Activity modes ───────────────────────────────────────────────────────────
export const LESSON_MODES = [
  { id:"look",      label:"👁️ Look & Learn", sub:"Mon · Tue",   col:"#10B981" },
  { id:"focus",     label:"🔦 Focus",         sub:"Whiteboard",  col:"#F59E0B" },
  { id:"sentence",  label:"✍️ Sentences",      sub:"Wednesday",   col:"#A855F7" },
  { id:"dictation", label:"🎤 Dictation",      sub:"Thursday",    col:"#F59E0B" },
  { id:"test",      label:"📋 Test",           sub:"Friday",      col:"#EF4444" },
];

export const BONUS_MODES = [
  { id:"build",     label:"🧩 Build the Word",   sub:"Fill the Gap",   col:"#06B6D4" },
  { id:"spot",      label:"🔍 Spot the Mistake", sub:"Find & Fix",     col:"#F43F5E" },
  { id:"sort",      label:"🔀 Word Sort",         sub:"Which Group?",   col:"#84CC16" },
  { id:"syllables", label:"👏 Syllable Clap",     sub:"Say & Split",    col:"#22C55E" },
  { id:"jumble",    label:"🔤 Jumble",             sub:"Unscramble!",    col:"#F472B6" },
];

export const ALL_MODES = [...LESSON_MODES, ...BONUS_MODES];

export const REVEAL_STYLES = [
  { id:"dots",    label:"● ● ●" },
  { id:"first",   label:"First letter" },
  { id:"vowels",  label:"Vowels" },
  { id:"pattern", label:"Pattern" },
  { id:"full",    label:"Full word" },
];

export const DICT_LEVELS = [
  { id:0, label:"🟢 Quick",    key:"quick"     as const },
  { id:1, label:"🟡 Standard", key:"standard"  as const },
  { id:2, label:"🔴 Challenge",key:"challenge" as const },
];

export const LI_TEXT: Record<string, (p: string) => string> = {
  look:      p => `I can read and spell words with the ${p} pattern.`,
  focus:     p => `I can read and spell words with the ${p} pattern.`,
  sentence:  p => `I can use words with the ${p} pattern in a sentence.`,
  dictation: p => `I can write words with the ${p} pattern in a sentence.`,
  test:      p => `I can spell words with the ${p} pattern correctly.`,
  build:     p => `I can complete words by adding the ${p} pattern.`,
  spot:      p => `I can spot and correct a mistake with the ${p} pattern.`,
  sort:      () => `I can sort words by their spelling group.`,
  syllables: () => `I can clap and split words into syllables.`,
  jumble:    p => `I can unscramble words with the ${p} pattern.`,
};

// Pupil-facing activity list (subset shown to pupils)
export const PUPIL_ACTIVITIES = [
  { id:"look",      label:"Look & Learn",    emoji:"👁️",  col:"#10B981" },
  { id:"focus",     label:"Focus",           emoji:"🔦",  col:"#F59E0B" },
  { id:"sentence",  label:"Sentences",       emoji:"✍️",  col:"#A855F7" },
  { id:"dictation", label:"Dictation",       emoji:"🎤",  col:"#F59E0B" },
  { id:"test",      label:"Test",            emoji:"📋",  col:"#EF4444" },
  { id:"build",     label:"Build the Word",  emoji:"🧩",  col:"#06B6D4" },
  { id:"spot",      label:"Spot the Mistake",emoji:"🔍",  col:"#F43F5E" },
  { id:"jumble",    label:"Jumble",          emoji:"🔤",  col:"#F472B6" },
  { id:"syllables", label:"Syllable Clap",   emoji:"👏",  col:"#22C55E" },
];
