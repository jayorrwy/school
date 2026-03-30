import type { SwClass, SwGroup, SwWeek, SwWord } from "../../pages/spelling-wall/types";

export interface WheelWord {
  id: number;
  word: string;
  icon: string;
  pattern: string;
  label: string;
  clue: string;
  sentence: string;
  groupId: number;
  groupName: string;
  weekId: number;
  sortOrder: number;
}

export interface WheelGroupDeck {
  id: number | "all";
  name: string;
  emoji: string;
  colorSlot: number;
  description: string | null;
  words: WheelWord[];
}

export interface SpellingWheelDeck {
  classId: number | null;
  className: string;
  weekId: number | null;
  weekLabel: string;
  groups: WheelGroupDeck[];
  allWords: WheelWord[];
}

function trimOrEmpty(value?: string | null): string {
  return value?.trim() ?? "";
}

function sortWords(words: SwWord[]): SwWord[] {
  return [...words].sort((a, b) => a.sortOrder - b.sortOrder || a.word.localeCompare(b.word));
}

function buildSentence(word: SwWord): string {
  return trimOrEmpty(word.dictationSentence)
    || word.sentenceStems?.find((stem) => trimOrEmpty(stem))
    || `Use ${word.word} in a sentence.`;
}

function buildClue(word: SwWord): string {
  return trimOrEmpty(word.meaning)
    || trimOrEmpty(word.tip)
    || trimOrEmpty(word.teacherNotes)
    || trimOrEmpty(word.sortCategory)
    || trimOrEmpty(word.audioText)
    || `Teacher word: ${word.word}`;
}

function buildPattern(word: SwWord): string {
  return trimOrEmpty(word.focusPattern)
    || trimOrEmpty(word.hlPattern)
    || trimOrEmpty(word.sortCategory)
    || "Spelling pattern";
}

function mapWord(word: SwWord, group: SwGroup, week: SwWeek): WheelWord {
  return {
    id: word.id,
    word: trimOrEmpty(word.word),
    icon: group.emoji?.trim() || "⭐",
    pattern: buildPattern(word),
    label: `${week.label} · ${group.name}`,
    clue: buildClue(word),
    sentence: buildSentence(word),
    groupId: group.id,
    groupName: group.name,
    weekId: week.id,
    sortOrder: word.sortOrder,
  };
}

export function buildSpellingWheelDeck(input: {
  activeClass: SwClass | null;
  activeWeek: SwWeek | null;
  groups: SwGroup[];
  wordsByGroup: Record<number, SwWord[]>;
}): SpellingWheelDeck {
  const { activeClass, activeWeek, groups, wordsByGroup } = input;
  const orderedGroups = [...groups].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  const mappedGroups: WheelGroupDeck[] = orderedGroups.map((group) => {
    const words = sortWords(wordsByGroup[group.id] ?? []).map((word) => {
      const resolvedWeek = activeWeek ?? {
        id: word.weekId,
        classId: activeClass?.id ?? 0,
        label: "Active week",
        dateRange: "",
        sortOrder: 0,
        isActive: true,
      };
      return mapWord(word, group, resolvedWeek);
    });

    return {
      id: group.id,
      name: group.name,
      emoji: group.emoji?.trim() || "⭐",
      colorSlot: group.colorSlot,
      description: group.description,
      words,
    };
  });

  const allWords = mappedGroups.flatMap((group) => group.words);

  return {
    classId: activeClass?.id ?? null,
    className: activeClass?.name ?? "",
    weekId: activeWeek?.id ?? null,
    weekLabel: activeWeek?.label ?? "",
    groups: mappedGroups,
    allWords,
  };
}

export function getWheelWordsForGroup(deck: SpellingWheelDeck, groupId: number | "all" | null): WheelWord[] {
  if (groupId === "all" || groupId === null) return deck.allWords;
  return deck.groups.find((group) => group.id === groupId)?.words ?? [];
}
