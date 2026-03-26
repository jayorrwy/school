import { apiRequest } from "@/lib/queryClient";

export type ReadingCategory = "FACT" | "INFERENCE" | "OPINION";
export type ReadingGame = "fio" | "evidence" | "sequence" | "missing" | "wordchoice" | "prediction";

export interface ReadingFioItem {
  statement: string;
  category: ReadingCategory;
  explain: string;
}

export interface ReadingMissingSentence {
  gapText: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface ReadingWordChoice {
  sentence: string;
  focusWord: string;
  questions: string[];
  alternatives: string[];
}

export interface ReadingVocabularySupport {
  word: string;
  clue: string;
}

export interface ReadingPackSummary {
  id: string;
  title: string;
  subtitle: string;
  stageLabel: string;
  genre: string;
  tags: string[];
  description: string;
  isStarter: boolean;
  updatedAt: string;
}

export interface ReadingPackRecord extends ReadingPackSummary {
  body: string;
  fioSort: ReadingFioItem[];
  evidenceQuestions: string[];
  sequenceCards: string[];
  missingSentence: ReadingMissingSentence;
  wordChoice: ReadingWordChoice;
  predictionChunks: string[][];
  vocabularySupport?: ReadingVocabularySupport[];
  teacherNotes?: string;
}

export interface ReadingHubSettings {
  pin: string;
  defaultPackId: string;
  defaultGame: ReadingGame;
  rememberLastSelectedPack: boolean;
}

const SETTINGS_KEY = "readinghub:settings";
const PACK_INDEX_KEY = "readinghub:packs:index";

function slug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function nowIso() {
  return new Date().toISOString();
}

function pack(
  id: string,
  title: string,
  subtitle: string,
  stageLabel: string,
  genre: string,
  description: string,
  tags: string[],
  body: string,
  fioSort: ReadingFioItem[],
  evidenceQuestions: string[],
  sequenceCards: string[],
  missingSentence: ReadingMissingSentence,
  wordChoice: ReadingWordChoice,
  predictionChunks: string[][],
): ReadingPackRecord {
  return {
    id,
    title,
    subtitle,
    stageLabel,
    genre,
    tags,
    description,
    body,
    fioSort,
    evidenceQuestions,
    sequenceCards,
    missingSentence,
    wordChoice,
    predictionChunks,
    vocabularySupport: [],
    teacherNotes: "",
    isStarter: true,
    updatedAt: nowIso(),
  };
}

export const STARTER_PACKS: ReadingPackRecord[] = [
  pack(
    "mixed-up-lunchbox",
    "The Mixed-Up Lunchbox",
    "A short school story about honesty",
    "P4",
    "Fiction",
    "School fiction for evidence, inference, and choice-making discussion.",
    ["honesty", "school", "problem-solving"],
    "At lunchtime, Rory opened his bag and froze. The lunchbox inside was bright green, but his was blue. He looked around the table. Nobody else seemed worried. Rory felt a hot rush in his cheeks. If he had taken someone's lunch, that would be unfair. He didn't shout, and he didn't hide it. He put the lunchbox on the teacher's desk and asked quietly, 'Can we do a quick check?' A minute later, a pupil called Isla sighed with relief. 'That's mine!' Rory smiled. He hadn't taken the wrong lunchbox on purpose, but he was glad he fixed it honestly.",
    [
      { statement: "The lunchbox was bright green.", category: "FACT", explain: "This is stated directly in the text." },
      { statement: "Rory was worried about being blamed.", category: "INFERENCE", explain: "We infer this from his hot cheeks and careful action." },
      { statement: "Rory did the right thing.", category: "OPINION", explain: "This is a judgement that a reader makes." },
      { statement: "Rory told the teacher quietly.", category: "FACT", explain: "The text says he asked quietly." },
      { statement: "Rory must have been careless.", category: "INFERENCE", explain: "That is not stated, and the mix-up may have been accidental." },
      { statement: "Honesty is always the best policy.", category: "OPINION", explain: "This is a belief rather than a provable fact from the text." },
    ],
    [
      "Find evidence that Rory was worried.",
      "Find a sentence that shows Rory made a good choice.",
      "Find evidence that Isla was relieved.",
    ],
    [
      "Rory opened his bag and found a green lunchbox.",
      "He looked around but nobody else seemed worried.",
      "He felt embarrassed but did not hide it.",
      "He put the lunchbox on the teacher's desk.",
      "Isla sighed with relief and said, 'That's mine!'",
    ],
    {
      gapText: "He didn't shout, and he didn't hide it. [___?___] A minute later, a pupil called Isla sighed with relief.",
      options: [
        "He put the lunchbox on the teacher's desk and asked quietly, 'Can we do a quick check?'",
        "He decided to keep the lunchbox and not say anything.",
        "He ran out of the classroom to find the owner himself.",
      ],
      answerIndex: 0,
      explanation: "The best sentence links Rory's calm action to Isla being found a moment later.",
    },
    {
      sentence: "Rory felt a hot rush in his cheeks.",
      focusWord: "hot rush",
      questions: [
        "Why did the author choose 'hot rush' instead of just saying Rory felt embarrassed?",
        "How does that phrase help the reader feel what Rory feels?",
      ],
      alternatives: ["warm feeling", "sudden wave", "burst of heat"],
    },
    [
      ["At lunchtime, Rory opened his bag and froze.", "The lunchbox inside was bright green, but his was blue.", "He looked around the table.", "Nobody else seemed worried."],
      ["Rory felt a hot rush in his cheeks.", "If he had taken someone's lunch, that would be unfair.", "He didn't shout, and he didn't hide it."],
      ["He put the lunchbox on the teacher's desk and asked quietly, 'Can we do a quick check?'", "A minute later, a pupil called Isla sighed with relief.", "'That's mine!' Rory smiled.", "He was glad he fixed it honestly."],
    ],
  ),
  pack(
    "windy-shortcut",
    "The Windy Shortcut",
    "Community action and environment",
    "P4",
    "Fiction",
    "A practical text about noticing a problem and deciding to act.",
    ["community", "environment", "responsibility"],
    "On the way home, Ava and Ben tried a shortcut behind the shops. The path was quicker, but it was windy and full of litter. Ben kicked a can and it rolled into a puddle. 'This place is gross,' he said. Ava stopped and looked at the bins near the corner. 'If the bin is overflowing, people might drop rubbish on the ground,' she said. Ben shrugged. 'So what?' Ava took a photo and wrote down the location. 'We could tell the council. Complaining doesn't fix it. Reporting it might.' Ben glanced back at the path. 'Okay. I'll help.'",
    [
      { statement: "There was litter on the shortcut path.", category: "FACT", explain: "The text directly states the path was full of litter." },
      { statement: "Ava cared more about the environment than Ben.", category: "INFERENCE", explain: "We infer this from their different reactions." },
      { statement: "People should always report litter.", category: "OPINION", explain: "This is a belief rather than a fact from the text." },
      { statement: "Ava took a photo of the location.", category: "FACT", explain: "The text states this directly." },
      { statement: "The overflowing bin caused the litter.", category: "INFERENCE", explain: "Ava suggests it, but it is not stated as certain fact." },
      { statement: "Ben was selfish for not caring at first.", category: "OPINION", explain: "This is a judgement about Ben." },
    ],
    [
      "Find evidence that Ava had a plan to fix the problem.",
      "Find a sentence showing Ben changed his mind.",
      "Find evidence that the environment was in poor condition.",
    ],
    [
      "Ava and Ben tried a shortcut behind the shops.",
      "Ben kicked a can and said 'This place is gross.'",
      "Ava noticed the overflowing bins.",
      "Ava took a photo and wrote down the location.",
      "Ben agreed to help report it to the council.",
    ],
    {
      gapText: "Ava took a photo and wrote down the location. [___?___] Ben glanced back at the path.",
      options: [
        "She uploaded it to social media to show everyone.",
        "'We could tell the council. Complaining doesn't fix it. Reporting it might.'",
        "She decided to clean up the litter herself.",
      ],
      answerIndex: 1,
      explanation: "The correct option continues Ava's practical plan and sets up Ben's response.",
    },
    {
      sentence: "The path was quicker, but it was windy and full of litter.",
      focusWord: "windy",
      questions: [
        "Does 'windy' describe the weather or the path? How can you tell?",
        "How does this word add to the mood of the shortcut?",
      ],
      alternatives: ["twisting", "narrow", "winding"],
    },
    [
      ["On the way home, Ava and Ben tried a shortcut behind the shops.", "The path was quicker, but it was windy and full of litter.", "Ben kicked a can and it rolled into a puddle.", "'This place is gross,' he said."],
      ["Ava stopped and looked at the bins near the corner.", "'If the bin is overflowing, people might drop rubbish on the ground,' she said.", "Ben shrugged. 'So what?'"],
      ["Ava took a photo and wrote down the location.", "'We could tell the council. Complaining doesn't fix it. Reporting it might.'", "Ben glanced back at the path.", "'Okay. I'll help.'"],
    ],
  ),
  pack(
    "pencil-snap",
    "The Pencil Snap",
    "Self-regulation and classroom choices",
    "P4",
    "Fiction",
    "A short classroom text about pausing, breathing, and choosing a better response.",
    ["emotions", "self-regulation", "school"],
    "Liam pressed too hard and his pencil snapped in half. He stared at the broken piece like it had betrayed him. His stomach tightened. He wanted to slam his tray, but he remembered the class rule: 'Pause, breathe, choose.' Liam counted three slow breaths. Then he lifted his hand and asked for a new pencil. When he returned to his work, his letters were still messy, but his voice stayed calm.",
    [
      { statement: "Liam's pencil broke in two pieces.", category: "FACT", explain: "Snapped in half tells us it broke into two." },
      { statement: "Liam felt angry when his pencil broke.", category: "INFERENCE", explain: "We infer this from his urge to slam the tray." },
      { statement: "Liam showed great self-control.", category: "OPINION", explain: "This is a judgement about his behaviour." },
      { statement: "The class had a rule about handling emotions.", category: "FACT", explain: "The rule is stated directly." },
      { statement: "Liam's handwriting improved after he calmed down.", category: "INFERENCE", explain: "The text says the letters were still messy, so that inference is wrong." },
      { statement: "It is important to stay calm at school.", category: "OPINION", explain: "This is a belief, not a direct fact from the passage." },
    ],
    [
      "Find evidence that Liam wanted to react badly but did not.",
      "Find the sentence that shows the class rule.",
      "Find evidence that Liam stayed in control.",
    ],
    [
      "Liam pressed too hard and his pencil snapped.",
      "He stared at the broken piece and felt his stomach tighten.",
      "He wanted to slam his tray but remembered the class rule.",
      "He counted three slow breaths.",
      "He lifted his hand and asked for a new pencil.",
    ],
    {
      gapText: "He wanted to slam his tray, but he remembered the class rule. [___?___] Then he lifted his hand and asked for a new pencil.",
      options: [
        "He decided to give up on his work instead.",
        "Liam counted three slow breaths.",
        "He walked out of the classroom to cool down.",
      ],
      answerIndex: 1,
      explanation: "The correct sentence follows the class rule and leads logically into his calmer choice.",
    },
    {
      sentence: "He stared at the broken piece like it had betrayed him.",
      focusWord: "betrayed",
      questions: [
        "Why is 'betrayed' a surprising word to use about a pencil?",
        "What does this word tell us about how Liam feels?",
      ],
      alternatives: ["annoyed him", "let him down", "failed him"],
    },
    [
      ["Liam pressed too hard and his pencil snapped in half.", "He stared at the broken piece like it had betrayed him.", "His stomach tightened."],
      ["He wanted to slam his tray, but he remembered the class rule: 'Pause, breathe, choose.'", "Liam counted three slow breaths."],
      ["Then he lifted his hand and asked for a new pencil.", "When he returned to his work, his letters were still messy, but his voice stayed calm."],
    ],
  ),
  pack(
    "streetlight-moth",
    "The Streetlight Moth",
    "A science explanation text",
    "P5",
    "Non-fiction",
    "An explanation text linking observation, science knowledge, and curiosity.",
    ["science", "nature", "explanation"],
    "A small moth fluttered around a streetlight in tight circles. It looked trapped, but it wasn't. Moths use the moon to travel. The moon is far away, so it stays in one direction. A streetlight is close. If a moth tries to keep it at the same angle, it ends up spiralling. Skye watched and wondered: if lights confuse moths, what else changes for animals at night?",
    [
      { statement: "The moth flew around the streetlight.", category: "FACT", explain: "The text says it fluttered around a streetlight." },
      { statement: "The moth was confused by the streetlight.", category: "INFERENCE", explain: "We infer this from the spiralling explanation." },
      { statement: "It is cruel to leave streetlights on at night.", category: "OPINION", explain: "This is a value judgement not made in the text." },
      { statement: "Moths use the moon to navigate.", category: "FACT", explain: "The text states this directly." },
      { statement: "Skye wanted to rescue the moth.", category: "INFERENCE", explain: "There is no evidence for that; she watched and wondered." },
      { statement: "Artificial light is the biggest threat to wildlife.", category: "OPINION", explain: "This goes beyond the text." },
    ],
    [
      "Find the sentence that explains why moths spiral around lights.",
      "Find evidence that Skye was curious about the natural world.",
      "Find the fact that explains the difference between the moon and a streetlight.",
    ],
    [
      "A moth flew around a streetlight in tight circles.",
      "Moths normally use the moon to navigate.",
      "Because the moon is far away, it stays in one direction.",
      "A streetlight is close, so a moth ends up spiralling.",
      "Skye wondered what else changes for animals at night.",
    ],
    {
      gapText: "A streetlight is close. [___?___] Skye watched and wondered: if lights confuse moths, what else changes for animals at night?",
      options: [
        "So the moth went home and found the moon instead.",
        "If a moth tries to keep it at the same angle, it ends up spiralling.",
        "Streetlights should be switched off to protect wildlife.",
      ],
      answerIndex: 1,
      explanation: "The correct sentence completes the explanation by showing the cause-and-effect link.",
    },
    {
      sentence: "A small moth fluttered around a streetlight in tight circles.",
      focusWord: "fluttered",
      questions: [
        "Why is 'fluttered' a better choice than 'flew' or 'moved'?",
        "What does 'fluttered' suggest about the moth's size and movement?",
      ],
      alternatives: ["circled", "spun", "drifted"],
    },
    [
      ["A small moth fluttered around a streetlight in tight circles.", "It looked trapped, but it wasn't."],
      ["Moths use the moon to travel.", "The moon is far away, so it stays in one direction.", "A streetlight is close.", "If a moth tries to keep it at the same angle, it ends up spiralling."],
      ["Skye watched and wondered: if lights confuse moths, what else changes for animals at night?"],
    ],
  ),
  pack(
    "first-day-back",
    "First Day Back",
    "A back-to-school text about nerves and belonging",
    "P4",
    "Fiction",
    "A classroom story about change, friendship, and settling back into school.",
    ["school", "emotions", "friendship"],
    "Maya stood at the classroom door and took a deep breath. The summer had been long, and things had changed. New seats. New displays. Even a new reading corner rug. She spotted her friend Noor waving from across the room and felt her shoulders drop. Not everything was different. The teacher smiled and said, 'Welcome back. Today we start something new - and that's always exciting.' Maya found a seat next to Noor and opened her jotter. The blank page didn't look so scary now.",
    [
      { statement: "Maya's class had a new reading corner rug.", category: "FACT", explain: "The text lists this directly." },
      { statement: "Maya was nervous about coming back to school.", category: "INFERENCE", explain: "We infer this from her deep breath and shoulders dropping later." },
      { statement: "Starting something new is always exciting.", category: "OPINION", explain: "This is a viewpoint, not a fact everyone would share." },
      { statement: "Noor was already in the classroom.", category: "FACT", explain: "Maya spots Noor waving from across the room." },
      { statement: "Maya had been away all summer.", category: "INFERENCE", explain: "This can be inferred, but it is not directly stated." },
      { statement: "Friendship makes hard moments easier.", category: "OPINION", explain: "This is a theme or message, not a stated fact." },
    ],
    [
      "Find evidence that Maya felt nervous at the start.",
      "Find the moment Maya begins to relax.",
      "Find a sentence that shows the teacher was welcoming.",
    ],
    [
      "Maya stood at the door and took a deep breath.",
      "She noticed new seats, displays, and a reading corner rug.",
      "She spotted Noor waving and felt her shoulders drop.",
      "The teacher welcomed the class and said something new was starting.",
      "Maya opened her jotter and the blank page did not seem so scary.",
    ],
    {
      gapText: "She spotted her friend Noor waving from across the room and felt her shoulders drop. [___?___] The teacher smiled and said, 'Welcome back.'",
      options: [
        "She decided she didn't like the new classroom after all.",
        "Not everything was different.",
        "Maya sat on her own at the back.",
      ],
      answerIndex: 1,
      explanation: "The correct sentence links Noor to the sense of comfort and familiarity.",
    },
    {
      sentence: "Maya found a seat next to Noor and opened her jotter.",
      focusWord: "opened",
      questions: [
        "Why does the author end with Maya opening her jotter rather than just arriving?",
        "What might opening the jotter symbolise for Maya?",
      ],
      alternatives: ["picked up", "reached for", "pulled out"],
    },
    [
      ["Maya stood at the classroom door and took a deep breath.", "The summer had been long, and things had changed.", "New seats. New displays. Even a new reading corner rug."],
      ["She spotted her friend Noor waving from across the room and felt her shoulders drop.", "Not everything was different.", "The teacher smiled and said, 'Welcome back. Today we start something new - and that's always exciting.'"],
      ["Maya found a seat next to Noor and opened her jotter.", "The blank page didn't look so scary now."],
    ],
  ),
  pack(
    "big-clean-up",
    "The Big Clean-Up",
    "Community action in the rain",
    "P4",
    "Fiction",
    "A teamwork text about litter-picking, effort, and making a difference.",
    ["environment", "community", "teamwork"],
    "It was raining, but the P4 class still went outside. They had litter-pickers, gloves, and three big bags. 'Even a small difference counts,' said their teacher, Ms Grant. In twenty minutes, they filled two bags. Harris found a very old crisp packet from 2019. Poppy picked up so much plastic she had to get a third bag. By the end, the path looked completely different. 'I didn't know it could get this clean this fast,' said Jude. Ms Grant smiled. 'That's what happens when everyone does a small part.'",
    [
      { statement: "The class filled two bags in twenty minutes.", category: "FACT", explain: "The text states this directly." },
      { statement: "The pupils were proud of what they achieved.", category: "INFERENCE", explain: "We infer pride from Jude's surprise and Ms Grant's smile." },
      { statement: "Litter-picking is the best way to help the environment.", category: "OPINION", explain: "This is a view rather than a fact." },
      { statement: "Harris found a crisp packet from 2019.", category: "FACT", explain: "The text says this directly." },
      { statement: "Poppy worked harder than the others.", category: "INFERENCE", explain: "We know she collected a lot, but cannot compare her effort fairly." },
      { statement: "Small actions can make a big difference.", category: "OPINION", explain: "This is the text's message rather than a direct fact." },
    ],
    [
      "Find evidence that it was a difficult day to go outside.",
      "Find the sentence that shows the path really did change.",
      "Find what Ms Grant says about teamwork.",
    ],
    [
      "The class went outside in the rain with litter-pickers and gloves.",
      "Ms Grant said 'Even a small difference counts.'",
      "In twenty minutes they filled two bags.",
      "Poppy needed a third bag for all her plastic.",
      "Jude said he did not know the path could get so clean so fast.",
    ],
    {
      gapText: "By the end, the path looked completely different. [___?___] Ms Grant smiled. 'That's what happens when everyone does a small part.'",
      options: [
        "'I didn't know it could get this clean this fast,' said Jude.",
        "The class decided they would never do this again.",
        "Harris threw the 2019 crisp packet back on the ground.",
      ],
      answerIndex: 0,
      explanation: "Jude's reaction proves the impact of the clean-up and sets up Ms Grant's final comment.",
    },
    {
      sentence: "'Even a small difference counts,' said their teacher, Ms Grant.",
      focusWord: "counts",
      questions: [
        "Why does the author use 'counts' rather than 'matters' or 'helps'?",
        "How does this word connect to the idea of teamwork later in the story?",
      ],
      alternatives: ["matters", "helps", "makes a change"],
    },
    [
      ["It was raining, but the P4 class still went outside.", "They had litter-pickers, gloves, and three big bags.", "'Even a small difference counts,' said their teacher, Ms Grant."],
      ["In twenty minutes, they filled two bags.", "Harris found a very old crisp packet from 2019.", "Poppy picked up so much plastic she had to get a third bag."],
      ["By the end, the path looked completely different.", "'I didn't know it could get this clean this fast,' said Jude.", "Ms Grant smiled.", "'That's what happens when everyone does a small part.'"],
    ],
  ),
];

function fallbackPack(index = 0) {
  return STARTER_PACKS[Math.max(0, Math.min(index, STARTER_PACKS.length - 1))] ?? blankReadingPack();
}

export function summarizePack(pack: ReadingPackRecord): ReadingPackSummary {
  return {
    id: pack.id,
    title: pack.title,
    subtitle: pack.subtitle,
    stageLabel: pack.stageLabel,
    genre: pack.genre,
    tags: pack.tags,
    description: pack.description,
    isStarter: pack.isStarter,
    updatedAt: pack.updatedAt,
  };
}

export function defaultReadingHubSettings(): ReadingHubSettings {
  return {
    pin: "1234",
    defaultPackId: STARTER_PACKS[0]?.id ?? "pack-default",
    defaultGame: "fio",
    rememberLastSelectedPack: true,
  };
}

export function blankReadingPack(): ReadingPackRecord {
  return {
    id: `pack-${Date.now()}`,
    title: "New comprehension pack",
    subtitle: "Custom reading pack",
    stageLabel: "Custom",
    genre: "Fiction",
    tags: ["custom"],
    description: "Teacher-created comprehension pack.",
    body: "Paste or type your reading text here.",
    fioSort: [
      { statement: "A direct detail from the text.", category: "FACT", explain: "This is stated clearly in the text." },
      { statement: "A reader has to work this out.", category: "INFERENCE", explain: "You infer this from clues in the text." },
      { statement: "This is someone's judgement.", category: "OPINION", explain: "This is a view, not a fact." },
    ],
    evidenceQuestions: ["Find one sentence that proves an important idea."],
    sequenceCards: ["First event", "Second event", "Third event"],
    missingSentence: {
      gapText: "The story builds to an important moment. [___?___] Then the ending makes sense.",
      options: ["A strong linking sentence.", "A silly unrelated sentence.", "A repeated sentence."],
      answerIndex: 0,
      explanation: "The best option should connect smoothly to what comes before and after.",
    },
    wordChoice: {
      sentence: "The writer chooses one strong word here.",
      focusWord: "strong",
      questions: ["Why might the writer choose this word?", "What feeling or idea does it create?"],
      alternatives: ["powerful", "clear", "bold"],
    },
    predictionChunks: [["First chunk of text."], ["Second chunk of text."], ["Final chunk of text."]],
    vocabularySupport: [],
    teacherNotes: "",
    isStarter: false,
    updatedAt: nowIso(),
  };
}

export function normalizeReadingSettings(value: unknown, fallback = defaultReadingHubSettings()): ReadingHubSettings {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Record<string, unknown>;
  return {
    pin: typeof candidate.pin === "string" && candidate.pin.trim() ? candidate.pin.trim() : fallback.pin,
    defaultPackId: typeof candidate.defaultPackId === "string" && candidate.defaultPackId.trim() ? candidate.defaultPackId.trim() : fallback.defaultPackId,
    defaultGame:
      candidate.defaultGame === "fio" ||
      candidate.defaultGame === "evidence" ||
      candidate.defaultGame === "sequence" ||
      candidate.defaultGame === "missing" ||
      candidate.defaultGame === "wordchoice" ||
      candidate.defaultGame === "prediction"
        ? candidate.defaultGame
        : fallback.defaultGame,
    rememberLastSelectedPack: candidate.rememberLastSelectedPack === true,
  };
}

function normalizeFioItem(value: unknown): ReadingFioItem | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  const statement = typeof candidate.statement === "string" ? candidate.statement.trim() : "";
  const explain = typeof candidate.explain === "string" ? candidate.explain.trim() : "";
  const category = candidate.category;
  if (!statement || !explain) return null;
  if (category !== "FACT" && category !== "INFERENCE" && category !== "OPINION") return null;
  return { statement, category, explain };
}

function normalizeStringArray(value: unknown, fallback: string[]) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim())
    : fallback;
}

function normalizeChunks(value: unknown, fallback: string[][]) {
  if (!Array.isArray(value)) return fallback;
  return value
    .map((chunk) =>
      Array.isArray(chunk)
        ? chunk.filter((sentence): sentence is string => typeof sentence === "string" && sentence.trim().length > 0).map((sentence) => sentence.trim())
        : [],
    )
    .filter((chunk) => chunk.length > 0);
}

export function normalizeReadingPack(value: unknown, fallback = fallbackPack()): ReadingPackRecord {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Record<string, unknown>;
  const fioSort = Array.isArray(candidate.fioSort)
    ? candidate.fioSort.map(normalizeFioItem).filter((item): item is ReadingFioItem => Boolean(item))
    : fallback.fioSort;
  const missing = candidate.missingSentence && typeof candidate.missingSentence === "object"
    ? candidate.missingSentence as Record<string, unknown>
    : null;
  const wordChoice = candidate.wordChoice && typeof candidate.wordChoice === "object"
    ? candidate.wordChoice as Record<string, unknown>
    : null;
  const vocab = Array.isArray(candidate.vocabularySupport)
    ? candidate.vocabularySupport
        .map((entry) => {
          if (!entry || typeof entry !== "object") return null;
          const item = entry as Record<string, unknown>;
          const word = typeof item.word === "string" ? item.word.trim() : "";
          const clue = typeof item.clue === "string" ? item.clue.trim() : "";
          return word && clue ? { word, clue } : null;
        })
        .filter((entry): entry is ReadingVocabularySupport => Boolean(entry))
    : fallback.vocabularySupport ?? [];

  const missingOptions = normalizeStringArray(missing?.options, fallback.missingSentence.options);

  return {
    id: typeof candidate.id === "string" && candidate.id ? candidate.id : fallback.id,
    title: typeof candidate.title === "string" && candidate.title.trim() ? candidate.title.trim() : fallback.title,
    subtitle: typeof candidate.subtitle === "string" ? candidate.subtitle.trim() : fallback.subtitle,
    stageLabel: typeof candidate.stageLabel === "string" && candidate.stageLabel.trim() ? candidate.stageLabel.trim() : fallback.stageLabel,
    genre: typeof candidate.genre === "string" && candidate.genre.trim() ? candidate.genre.trim() : fallback.genre,
    tags: normalizeStringArray(candidate.tags, fallback.tags).slice(0, 8),
    description: typeof candidate.description === "string" ? candidate.description.trim() : fallback.description,
    body: typeof candidate.body === "string" && candidate.body.trim() ? candidate.body.trim() : fallback.body,
    fioSort: fioSort.length ? fioSort : fallback.fioSort,
    evidenceQuestions: normalizeStringArray(candidate.evidenceQuestions, fallback.evidenceQuestions),
    sequenceCards: normalizeStringArray(candidate.sequenceCards, fallback.sequenceCards),
    missingSentence: {
      gapText: typeof missing?.gapText === "string" && missing.gapText.trim() ? missing.gapText.trim() : fallback.missingSentence.gapText,
      options: missingOptions,
      answerIndex:
        typeof missing?.answerIndex === "number" && Number.isFinite(missing.answerIndex)
          ? Math.max(0, Math.min(missingOptions.length - 1, Math.round(missing.answerIndex)))
          : fallback.missingSentence.answerIndex,
      explanation: typeof missing?.explanation === "string" && missing.explanation.trim() ? missing.explanation.trim() : fallback.missingSentence.explanation,
    },
    wordChoice: {
      sentence: typeof wordChoice?.sentence === "string" && wordChoice.sentence.trim() ? wordChoice.sentence.trim() : fallback.wordChoice.sentence,
      focusWord: typeof wordChoice?.focusWord === "string" && wordChoice.focusWord.trim() ? wordChoice.focusWord.trim() : fallback.wordChoice.focusWord,
      questions: normalizeStringArray(wordChoice?.questions, fallback.wordChoice.questions),
      alternatives: normalizeStringArray(wordChoice?.alternatives, fallback.wordChoice.alternatives),
    },
    predictionChunks: normalizeChunks(candidate.predictionChunks, fallback.predictionChunks),
    vocabularySupport: vocab,
    teacherNotes: typeof candidate.teacherNotes === "string" ? candidate.teacherNotes : fallback.teacherNotes ?? "",
    isStarter: candidate.isStarter === true ? true : fallback.isStarter,
    updatedAt: typeof candidate.updatedAt === "string" && candidate.updatedAt ? candidate.updatedAt : fallback.updatedAt,
  };
}

export async function fetchStoreValue<T>(key: string, fallback: T): Promise<T> {
  const response = await fetch(`/api/store/${encodeURIComponent(key)}`, { credentials: "include" });
  if (response.status === 404) return fallback;
  if (!response.ok) throw new Error(`Failed to load ${key}`);
  const data = (await response.json()) as { value?: T };
  return data.value ?? fallback;
}

export async function putStoreValue(key: string, value: unknown) {
  await apiRequest("PUT", `/api/store/${encodeURIComponent(key)}`, { value });
}

function packKey(id: string) {
  return `readinghub:pack:${id}`;
}

async function ensureSeeded() {
  const index = await fetchStoreValue<ReadingPackSummary[]>(PACK_INDEX_KEY, []);
  if (Array.isArray(index) && index.length > 0) return;
  await putStoreValue(PACK_INDEX_KEY, STARTER_PACKS.map(summarizePack));
  await Promise.all(STARTER_PACKS.map((starter) => putStoreValue(packKey(starter.id), starter)));
  await putStoreValue(SETTINGS_KEY, defaultReadingHubSettings());
}

export async function fetchReadingSettings() {
  await ensureSeeded();
  return normalizeReadingSettings(await fetchStoreValue<ReadingHubSettings>(SETTINGS_KEY, defaultReadingHubSettings()));
}

export async function saveReadingSettings(settings: ReadingHubSettings) {
  await putStoreValue(SETTINGS_KEY, settings);
}

export async function fetchReadingPacks() {
  await ensureSeeded();
  const fallbackSummaries = STARTER_PACKS.map(summarizePack);
  const summaries = await fetchStoreValue<ReadingPackSummary[]>(PACK_INDEX_KEY, fallbackSummaries);
  const normalizedSummaries = (Array.isArray(summaries) ? summaries : fallbackSummaries).map((summary, index) =>
    summarizePack(normalizeReadingPack(summary, fallbackPack(index))),
  );
  return Promise.all(
    normalizedSummaries.map(async (summary, index) => {
      const starter = STARTER_PACKS.find((pack) => pack.id === summary.id) ?? fallbackPack(index);
      const stored = await fetchStoreValue<ReadingPackRecord>(packKey(summary.id), starter);
      return normalizeReadingPack(stored, { ...starter, ...summary });
    }),
  );
}

export async function saveReadingPack(packRecord: ReadingPackRecord, currentPacks: ReadingPackRecord[]) {
  const nextRecord = normalizeReadingPack(
    {
      ...packRecord,
      id: packRecord.id || slug(packRecord.title) || `pack-${Date.now()}`,
      title: packRecord.title.trim() || "Untitled pack",
      subtitle: packRecord.subtitle.trim() || "Custom reading pack",
      stageLabel: packRecord.stageLabel.trim() || "Custom",
      genre: packRecord.genre.trim() || "Fiction",
      description: packRecord.description.trim() || "Teacher-created comprehension pack.",
      updatedAt: nowIso(),
      isStarter: packRecord.isStarter === true,
    },
    blankReadingPack(),
  );

  const existingIndex = currentPacks.findIndex((item) => item.id === nextRecord.id);
  const nextPacks = existingIndex >= 0
    ? currentPacks.map((item, index) => (index === existingIndex ? nextRecord : item))
    : [...currentPacks, nextRecord];

  await Promise.all([
    putStoreValue(PACK_INDEX_KEY, nextPacks.map(summarizePack)),
    putStoreValue(packKey(nextRecord.id), nextRecord),
  ]);

  return nextRecord;
}

export async function deleteReadingPack(packId: string, currentPacks: ReadingPackRecord[]) {
  await putStoreValue(PACK_INDEX_KEY, currentPacks.filter((pack) => pack.id !== packId).map(summarizePack));
}

export async function reorderReadingPacks(idsInOrder: string[], currentPacks: ReadingPackRecord[]) {
  const byId = new Map(currentPacks.map((pack) => [pack.id, pack]));
  const ordered = idsInOrder.map((id) => byId.get(id)).filter((pack): pack is ReadingPackRecord => Boolean(pack));
  const leftovers = currentPacks.filter((pack) => !idsInOrder.includes(pack.id));
  await putStoreValue(PACK_INDEX_KEY, [...ordered, ...leftovers].map(summarizePack));
}

export function parseReadingPackJson(text: string): ReadingPackRecord | ReadingPackRecord[] {
  const parsed = JSON.parse(text) as unknown;
  if (Array.isArray(parsed)) return parsed.map((item, index) => normalizeReadingPack(item, fallbackPack(index)));
  return normalizeReadingPack(parsed, blankReadingPack());
}

export function downloadText(filename: string, content: string, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export { PACK_INDEX_KEY, SETTINGS_KEY };
