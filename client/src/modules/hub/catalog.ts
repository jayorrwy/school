import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Blocks,
  BriefcaseBusiness,
  HeartHandshake,
  NotebookPen,
  PencilLine,
  Radar,
  Sparkles,
} from "lucide-react";
import type { HubSettings } from "@/modules/hub-settings/context";

export type HubSectionKey = "literacy" | "numeracy" | "classroom" | "dashboards";
export type HubToneKey =
  | "literacy"
  | "numeracy"
  | "classroom"
  | "dashboards"
  | "system"
  | "emotion";

export interface HubToolMeta {
  key: string;
  title: string | ((settings: HubSettings) => string);
  icon: string;
  description: string;
  section: HubSectionKey;
  tone: HubToneKey;
  path: string;
  badge?: string;
  subtitle: string | ((settings: HubSettings) => string);
}

export interface HubSectionMeta {
  key: HubSectionKey;
  label: string;
  icon: LucideIcon;
  tone: HubToneKey;
  rows: string[][];
}

export const hubTools: HubToolMeta[] = [
  {
    key: "morning-meeting",
    title: "Morning Meeting",
    icon: "🌅",
    description: "Daily welcome board, date, time and class warm-up routines.",
    section: "classroom",
    tone: "system",
    path: "/morning-meeting",
    badge: "NEW",
    subtitle: "Walk-in · Class board",
  },
  {
    key: "checkin",
    title: "Emotional Check-In",
    icon: "💛",
    description: "Inside Out pupil kiosk for quick emotional check-ins and support.",
    section: "dashboards",
    tone: "emotion",
    path: "/checkin",
    subtitle: "Inside Out · Pupil kiosk",
  },
  {
    key: "spelling-wheel",
    title: "Spelling Wheel",
    icon: "🎡",
    description: "Wheel of Fortune spelling rounds with team play and clue ladders.",
    section: "literacy",
    tone: "literacy",
    path: "/spelling-wheel",
    badge: "NEW",
    subtitle: (settings) => `Wheel of Fortune · ${settings.classYear}`,
  },
  {
    key: "writing",
    title: "Writing Whiteboard",
    icon: "✍️",
    description: "Have-a-go prompts, reports, discussion and explanation packs.",
    section: "literacy",
    tone: "literacy",
    path: "/writing",
    subtitle: "Shared writing studio",
  },
  {
    key: "flash-recall",
    title: "Flash & Recall",
    icon: "⭐",
    description: "Timed flashcards for high-frequency words and quick retrieval practice.",
    section: "literacy",
    tone: "literacy",
    path: "/flash-recall",
    subtitle: "Rapid word recall",
  },
  {
    key: "spelling-wall",
    title: "Spelling Wall",
    icon: "🧱",
    description: "Look & Learn, Dictation, Build the Word and multi-mode spelling practice.",
    section: "literacy",
    tone: "literacy",
    path: "/spelling-wall",
    subtitle: (settings) => `${settings.classYear} word patterns`,
  },
  {
    key: "grammar",
    title: "Write on Track",
    icon: "🏷️",
    description: "Whole-class grammar lessons through LI, I Do, We Do and You Do.",
    section: "literacy",
    tone: "literacy",
    path: "/grammar",
    subtitle: "Grammar toolkit",
  },
  {
    key: "reading",
    title: "Comprehension Depth",
    icon: "📖",
    description: "Reading games for evidence, sequence, inference and prediction.",
    section: "literacy",
    tone: "literacy",
    path: "/reading",
    subtitle: "Reading hub",
  },
  {
    key: "newsround",
    title: "Newsround Reporter",
    icon: "NR",
    description: "News notes, 5Ws, reporter writing, live wallboard and teleprompter studio.",
    section: "literacy",
    tone: "literacy",
    path: "/newsround",
    badge: "NEW",
    subtitle: "News report notes - Reporter studio",
  },
  {
    key: "numeracy",
    title: "Numeracy Toolkit",
    icon: "🔢",
    description: "Daily starter, arrays, fractions, time, calendar and quick checks.",
    section: "numeracy",
    tone: "numeracy",
    path: "/numeracy",
    subtitle: "Teaching toolkit",
  },
  {
    key: "inquiry",
    title: "Inquiry Studio",
    icon: "🔬",
    description: "Science and Social Studies investigations with projector and pupil kiosk modes.",
    section: "classroom",
    tone: "classroom",
    path: "/inquiry",
    badge: "NEW",
    subtitle: "Projector · Kiosk · Review",
  },
  {
    key: "games",
    title: (settings) => `${settings.classYear} Games Hub`,
    icon: "🎮",
    description: "Wordle, Country Guesser, Sentence Fix, Spelling Bee Buzz, Synonym Swap, Factor Hunter and more.",
    section: "numeracy",
    tone: "numeracy",
    path: "/games",
    subtitle: "Interactive practice hub",
  },
  {
    key: "oracy",
    title: "Speaking & Listening",
    icon: "🗣",
    description: "Listening Ladder, Paraphrase Pass, Question Boss and Barrier Talk.",
    section: "numeracy",
    tone: "numeracy",
    path: "/oracy",
    subtitle: "Oracy hub",
  },
  {
    key: "classjobs",
    title: "Class Jobs",
    icon: "📋",
    description: "Weekly job rota, attendance checks, stats and printable wall charts.",
    section: "classroom",
    tone: "classroom",
    path: "/class-jobs",
    subtitle: (settings) => `${settings.classYear} class jobs`,
  },
  {
    key: "expectations",
    title: "Class Expectations",
    icon: "🏷️",
    description: "Teach-mode behaviour prompts, scenarios, posters and sticker library.",
    section: "classroom",
    tone: "classroom",
    path: "/expectations",
    badge: "NEW",
    subtitle: "Class culture toolkit",
  },
  {
    key: "lineup",
    title: "Line-Up Shuffle",
    icon: "🎯",
    description: "Best-effort alternation, reveal next, absent toggle and print strips.",
    section: "classroom",
    tone: "classroom",
    path: "/lineup",
    badge: "NEW",
    subtitle: "Order and transitions",
  },
  {
    key: "handwriting",
    title: "Handwriting Toolkit",
    icon: "🖊️",
    description: "Nelson Book 3 viewer, overlay tools, tracing and cursive printouts.",
    section: "classroom",
    tone: "classroom",
    path: "/handwriting",
    badge: "NEW",
    subtitle: "Penmanship studio",
  },
  {
    key: "class-setup",
    title: "Class list",
    icon: "📋",
    description:
      "Your live register: add names, bulk paste, archive leavers. Click a name to open their pupil snapshot. Powers check-in, line-up, jobs, and notes.",
    section: "classroom",
    tone: "classroom",
    path: "/class-setup",
    subtitle: "Roster · Pupil snapshots",
  },
  {
    key: "observations",
    title: "Teacher notes",
    icon: "📝",
    description:
      "A calm observation log: quick notes from lessons—link to a child or leave a whole-class note.",
    section: "classroom",
    tone: "classroom",
    path: "/observations",
    subtitle: "Observation log",
  },
  {
    key: "guided-groups",
    title: "Guided groups",
    icon: "📐",
    description:
      "Turn a Quick Check or fresh register into Support, Core and Challenge groups with clear next-step tasks.",
    section: "classroom",
    tone: "classroom",
    path: "/guided-groups",
    subtitle: "Differentiation · Next steps",
  },
  {
    key: "quick-check",
    title: "Quick Check",
    icon: "🚦",
    description: "One-minute exit ticket: traffic lights, short quiz, or your teacher judgement grid.",
    section: "classroom",
    tone: "classroom",
    path: "/quick-check",
    subtitle: "Exit ticket · Board or devices",
  },
  {
    key: "checkin-dash",
    title: "Check-In Dashboard",
    icon: "💛",
    description: "Review emotional check-in logs, trends, summaries and teacher notes.",
    section: "dashboards",
    tone: "dashboards",
    path: "/checkin-dashboard",
    subtitle: "Teacher dashboard",
  },
  {
    key: "pupils-dashboard",
    title: "Pupils dashboard",
    icon: "🧭",
    description:
      "A joined-up class view: notes, Quick Checks, check-ins and guided groups in one calm, easy-to-scan place.",
    section: "dashboards",
    tone: "dashboards",
    path: "/pupils-dashboard",
    subtitle: "Class overview · Pupil snapshots",
  },
  {
    key: "economy",
    title: "Class Bank",
    icon: "\uD83E\uDE99",
    description: "Thistle Coins economy: award, spend, save and give across the whole class.",
    section: "dashboards",
    tone: "dashboards",
    path: "/economy",
    badge: "NEW",
    subtitle: "Class economy \u00B7 Pupil wallet",
  },
];

export const featuredToolKeys = ["morning-meeting", "checkin", "spelling-wheel"] as const;

export const hubSections: HubSectionMeta[] = [
  {
    key: "literacy",
    label: "Literacy & Language",
    icon: PencilLine,
    tone: "literacy",
    rows: [
      ["writing", "flash-recall", "spelling-wall", "spelling-wheel"],
      ["grammar", "reading", "newsround"],
    ],
  },
  {
    key: "numeracy",
    label: "Numeracy & Games",
    icon: Blocks,
    tone: "numeracy",
    rows: [["numeracy", "games", "oracy"]],
  },
  {
    key: "classroom",
    label: "Classroom",
    icon: Sparkles,
    tone: "classroom",
    rows: [
      ["classjobs", "expectations", "lineup", "handwriting"],
      ["inquiry", "class-setup", "observations", "guided-groups"],
      ["quick-check"],
    ],
  },
  {
    key: "dashboards",
    label: "Dashboards",
    icon: BarChart3,
    tone: "dashboards",
    rows: [["checkin-dash", "pupils-dashboard", "economy"]],
  },
];

export const toneIcons: Record<HubToneKey, LucideIcon> = {
  literacy: NotebookPen,
  numeracy: Radar,
  classroom: BriefcaseBusiness,
  dashboards: BarChart3,
  system: Sparkles,
  emotion: HeartHandshake,
};

export const hubToolsByKey = Object.fromEntries(hubTools.map((tool) => [tool.key, tool])) as Record<string, HubToolMeta>;

export function getToolSubtitle(tool: HubToolMeta, settings: HubSettings): string {
  return typeof tool.subtitle === "function" ? tool.subtitle(settings) : tool.subtitle;
}

export function getToolTitle(tool: HubToolMeta, settings: HubSettings): string {
  return typeof tool.title === "function" ? tool.title(settings) : tool.title;
}
