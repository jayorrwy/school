import { apiRequest } from "@/lib/queryClient";

export type FlashRecallTimerMode = "hold" | 2 | 3 | 5 | 10;

export interface FlashRecallWordEntry {
  id: string;
  word: string;
  sentence: string;
  phonicsClue?: string;
  note?: string;
}

export interface FlashRecallListSummary {
  id: string;
  title: string;
  subtitle: string;
  stageLabel: string;
  tags: string[];
  description: string;
  wordCount: number;
  isStarter: boolean;
  updatedAt: string;
}

export interface FlashRecallListRecord extends FlashRecallListSummary {
  words: FlashRecallWordEntry[];
}

export interface FlashRecallSettings {
  pin: string;
  defaultListId: string;
  defaultCount: number;
  defaultTimer: FlashRecallTimerMode;
  showSentencesByDefault: boolean;
}

export interface FlashRecallSessionResult {
  total: number;
  correct: number;
  incorrect: number;
  skipped: number;
  revealed: number;
  revisitWords: string[];
}

const FLASH_RECALL_SETTINGS_KEY = "flashrecall:settings";
const FLASH_RECALL_LIST_INDEX_KEY = "flashrecall:lists:index";
const FLASH_RECALL_SEEDED_FLAG = "flashrecall:seeded";

function slug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function wordEntry(word: string, sentence: string, extra?: Partial<Omit<FlashRecallWordEntry, "id" | "word" | "sentence">>): FlashRecallWordEntry {
  return {
    id: slug(word),
    word,
    sentence,
    phonicsClue: extra?.phonicsClue ?? "",
    note: extra?.note ?? "",
  };
}

const STARTER_P3_WORDS: FlashRecallWordEntry[] = [
  wordEntry("the", "I put the book on my desk."),
  wordEntry("and", "I packed my pencil and my ruler."),
  wordEntry("a", "We saw a bird in a tree."),
  wordEntry("to", "We walked to the hall quietly."),
  wordEntry("said", "My mum said it was bedtime."),
  wordEntry("in", "My lunch is in my bag."),
  wordEntry("he", "He finished his work early."),
  wordEntry("I", "I am proud of my writing."),
  wordEntry("of", "A bowl of fruit was on the table."),
  wordEntry("it", "It was my turn to answer."),
  wordEntry("was", "It was cold at playtime."),
  wordEntry("you", "You can try again if you need to."),
  wordEntry("they", "They shared the crayons fairly."),
  wordEntry("on", "My jotter is on the desk."),
  wordEntry("she", "She read the story out loud."),
  wordEntry("is", "The answer is twelve."),
  wordEntry("for", "This pencil is for my homework."),
  wordEntry("at", "Meet me at the door."),
  wordEntry("his", "His coat was on the hook."),
  wordEntry("but", "I wanted to run, but I had to walk."),
  wordEntry("that", "I think that idea will work."),
  wordEntry("with", "I wrote with a sharp pencil."),
  wordEntry("all", "All the children listened carefully."),
  wordEntry("we", "We worked as a team today."),
  wordEntry("can", "I can use a capital letter."),
  wordEntry("are", "We are ready to learn."),
  wordEntry("up", "Please pick up your litter."),
  wordEntry("had", "I had a banana at break."),
  wordEntry("my", "My water bottle is full."),
  wordEntry("her", "Her drawing was very neat."),
  wordEntry("what", "What time is lunch?"),
  wordEntry("there", "Put your bag over there."),
  wordEntry("out", "We went out to the playground."),
  wordEntry("this", "This question is tricky."),
  wordEntry("have", "I have two pencils."),
  wordEntry("went", "We went to the library."),
  wordEntry("be", "Be kind to everyone."),
  wordEntry("like", "I like learning about space."),
  wordEntry("some", "Can I have some water, please?"),
  wordEntry("so", "I was tired, so I sat down."),
  wordEntry("no", "No shouting in the corridor."),
  wordEntry("then", "First we planned, then we wrote."),
  wordEntry("were", "We were early for assembly."),
  wordEntry("go", "Go back to your seat."),
  wordEntry("little", "We needed a little more time."),
  wordEntry("as", "Use the ruler as a straight edge."),
  wordEntry("not", "Do not forget your jacket."),
  wordEntry("one", "One answer was different."),
  wordEntry("mum", "Mum helped me practise my spellings."),
  wordEntry("them", "Please give them the worksheets."),
  wordEntry("do", "Do your best work today."),
  wordEntry("me", "Can you help me, please?"),
  wordEntry("down", "Sit down and listen."),
  wordEntry("dad", "Dad walked me to school."),
  wordEntry("big", "The big poster filled the wall."),
  wordEntry("when", "When it rains, we stay inside."),
  wordEntry("it's", "It's time to tidy up."),
  wordEntry("see", "I can see the board clearly."),
  wordEntry("looked", "We looked at the map of Glasgow."),
  wordEntry("very", "The water was very cold."),
  wordEntry("look", "Look at the heading first."),
  wordEntry("don't", "Don't rush your writing."),
  wordEntry("come", "Come back to your seat, please."),
  wordEntry("will", "I will finish my sentence."),
  wordEntry("into", "Put the sheet into your folder."),
  wordEntry("back", "Push your chair back carefully."),
  wordEntry("from", "I learned that fact from a book."),
  wordEntry("children", "The children wrote a report."),
  wordEntry("him", "I gave him the note."),
  wordEntry("Mr", "Mr Smith read us a story."),
  wordEntry("get", "Get your jotter and pencil ready."),
  wordEntry("just", "I just need one minute."),
  wordEntry("now", "Now we can start the task."),
  wordEntry("came", "The bus came early today."),
  wordEntry("oh", "Oh no, I dropped my ruler!"),
  wordEntry("about", "We learned about volcanoes."),
  wordEntry("got", "I got full marks on the quiz."),
  wordEntry("their", "Their coats were wet after the rain."),
  wordEntry("people", "People use trains to travel."),
  wordEntry("your", "Your answer is correct."),
  wordEntry("put", "Put the date at the top."),
  wordEntry("could", "I could try the challenge question."),
  wordEntry("house", "The house on the corner is old."),
  wordEntry("old", "The old bridge is still strong."),
  wordEntry("too", "This bag is too heavy."),
  wordEntry("by", "I sat by the window to read."),
  wordEntry("day", "It was a bright day outside."),
  wordEntry("made", "We made a class poster."),
  wordEntry("time", "Time to pack up our things."),
  wordEntry("I'm", "I'm ready to learn."),
  wordEntry("if", "If you finish, read a book."),
  wordEntry("help", "I asked for help with my spelling."),
  wordEntry("Mrs", "Mrs Jones marked our jotters."),
  wordEntry("called", "I called my mum after school."),
  wordEntry("here", "Leave your bag here."),
  wordEntry("off", "Take your coat off carefully."),
  wordEntry("asked", "I asked a sensible question."),
  wordEntry("saw", "I saw a robin in the garden."),
  wordEntry("make", "Make your writing neat and clear."),
  wordEntry("an", "I ate an apple at break."),
];

const STARTER_P4_WORDS: FlashRecallWordEntry[] = [
  wordEntry("accidentally", "I accidentally spilled my water."),
  wordEntry("actually", "I actually finished my work early."),
  wordEntry("address", "We wrote our address on the envelope."),
  wordEntry("answer", "I checked my answer with the inverse."),
  wordEntry("appear", "Dark clouds appear before rain."),
  wordEntry("arrive", "We arrive at school on time."),
  wordEntry("believe", "I believe I can improve with practice."),
  wordEntry("bicycle", "I rode my bicycle in the park."),
  wordEntry("breath", "Take a deep breath and count to five."),
  wordEntry("breathe", "Breathe in slowly, then breathe out."),
  wordEntry("build", "We can build a model bridge in class."),
  wordEntry("business", "The cafe is a busy business."),
  wordEntry("calendar", "I looked at the calendar for March."),
  wordEntry("caught", "I caught the ball with two hands."),
  wordEntry("centre", "The office is in the centre of the school."),
  wordEntry("century", "The Glasgow Subway opened in the 19th century."),
  wordEntry("certain", "I am certain my name is on my jotter."),
  wordEntry("circle", "Draw a circle around the key word."),
  wordEntry("complete", "Complete the task before you pack up."),
  wordEntry("consider", "Consider both sides of the argument."),
  wordEntry("continue", "Continue your writing on the next line."),
  wordEntry("decide", "Decide which title fits best."),
  wordEntry("describe", "Describe what you can see in the picture."),
  wordEntry("different", "My idea is different from yours."),
  wordEntry("difficult", "This problem is difficult, but I will try."),
  wordEntry("disappear", "The sun can disappear behind clouds."),
  wordEntry("early", "I woke up early on Monday."),
  wordEntry("earth", "The Earth moves around the sun."),
  wordEntry("eighth", "My birthday is on the eighth of May."),
  wordEntry("enough", "I have enough time to finish."),
  wordEntry("exercise", "We did exercise in PE."),
  wordEntry("experience", "The museum trip was a great experience."),
  wordEntry("experiment", "We did an experiment with seeds."),
  wordEntry("extreme", "The wind was extreme on the coast."),
  wordEntry("famous", "The Clyde is a famous river in Glasgow."),
  wordEntry("favourite", "My favourite book makes me laugh."),
  wordEntry("February", "February is a short month."),
  wordEntry("forwards", "Step forwards one space."),
  wordEntry("fruit", "I ate fruit at playtime."),
  wordEntry("grammar", "Grammar helps our sentences make sense."),
  wordEntry("group", "Work with your group quietly."),
  wordEntry("guard", "A guard stood near the gate."),
  wordEntry("guide", "Use the guide to find information."),
  wordEntry("heard", "I heard a loud bang outside."),
  wordEntry("heart", "My heart beat fast after skipping."),
  wordEntry("height", "We measured the height of the plant."),
  wordEntry("history", "We learned about Glasgow's history."),
  wordEntry("imagine", "Imagine the scene in your mind."),
  wordEntry("increase", "We can increase the number by ten."),
  wordEntry("important", "It is important to be kind."),
  wordEntry("interest", "I have an interest in space."),
  wordEntry("island", "Arran is an island in Scotland."),
  wordEntry("knowledge", "My knowledge grows each day."),
  wordEntry("learn", "We learn new words every week."),
  wordEntry("length", "Find the length of the table."),
  wordEntry("library", "We borrowed books from the library."),
  wordEntry("material", "This material feels soft and warm."),
  wordEntry("medicine", "Only adults should give medicine."),
  wordEntry("mention", "Please mention the title in your report."),
  wordEntry("minute", "Wait one minute, please."),
  wordEntry("natural", "Rain is a natural process."),
  wordEntry("naughty", "It is naughty to push in line."),
  wordEntry("notice", "Notice the capital letter at the start."),
  wordEntry("occasionally", "We occasionally have a quiz."),
  wordEntry("often", "I often read before bed."),
  wordEntry("opposite", "The opposite of hot is cold."),
  wordEntry("ordinary", "It was an ordinary school day."),
  wordEntry("particular", "This particular fact is important."),
  wordEntry("peculiar", "That is a peculiar sound."),
  wordEntry("perhaps", "Perhaps it will snow tomorrow."),
  wordEntry("popular", "Football is popular at playtime."),
  wordEntry("position", "Put the label in the correct position."),
  wordEntry("possession", "Keep your possession safe in your bag."),
  wordEntry("possible", "It is possible to improve with practice."),
  wordEntry("potatoes", "We had potatoes with dinner."),
  wordEntry("pressure", "Pressure can push air out of a balloon."),
  wordEntry("probably", "It will probably rain later."),
  wordEntry("promise", "I promise to try my best."),
  wordEntry("purpose", "The purpose of a report is to inform."),
  wordEntry("quarter", "A quarter past nine is 9:15."),
  wordEntry("question", "Ask a question if you are stuck."),
  wordEntry("recent", "Our recent lesson was about time."),
  wordEntry("regular", "I do regular reading at home."),
  wordEntry("reign", "A queen can reign for many years."),
  wordEntry("remember", "Remember to put your name on."),
  wordEntry("sentence", "Write a clear sentence with a full stop."),
  wordEntry("separate", "Separate your ideas into paragraphs."),
  wordEntry("special", "Today is a special day."),
  wordEntry("straight", "Draw a straight line with a ruler."),
  wordEntry("strange", "That is a strange shape."),
  wordEntry("strength", "Skipping builds strength in your legs."),
  wordEntry("suppose", "I suppose we can try again."),
  wordEntry("surprise", "The birthday card was a surprise."),
  wordEntry("therefore", "It was raining; therefore, we stayed inside."),
  wordEntry("although", "Although it was cold, we played outside."),
  wordEntry("thought", "I thought carefully before I answered."),
  wordEntry("through", "We walked through the corridor quietly."),
  wordEntry("various", "We used various colours in art."),
  wordEntry("weight", "We checked the weight of the bag."),
  wordEntry("women", "Women can be scientists and engineers."),
];

function starterList(
  id: string,
  title: string,
  subtitle: string,
  stageLabel: string,
  description: string,
  tags: string[],
  words: FlashRecallWordEntry[],
): FlashRecallListRecord {
  return {
    id,
    title,
    subtitle,
    stageLabel,
    tags,
    description,
    wordCount: words.length,
    isStarter: true,
    updatedAt: new Date().toISOString(),
    words,
  };
}

export const STARTER_LISTS: FlashRecallListRecord[] = [
  starterList(
    "starter-p3-common-words",
    "P3 Common Words",
    "100 high-frequency words",
    "P3",
    "Core common words for Primary 3 retrieval practice.",
    ["common words", "high frequency", "starter"],
    STARTER_P3_WORDS,
  ),
  starterList(
    "starter-p4-common-words",
    "P4 Common Words",
    "100 high-frequency words",
    "P4",
    "Primary 4 common words with sentence context for reading and spelling recall.",
    ["common words", "high frequency", "starter"],
    STARTER_P4_WORDS,
  ),
];

export function listKey(listId: string) {
  return `flashrecall:list:${listId}`;
}

export function defaultFlashRecallSettings(): FlashRecallSettings {
  return {
    pin: "1234",
    defaultListId: STARTER_LISTS[1]?.id ?? STARTER_LISTS[0].id,
    defaultCount: 10,
    defaultTimer: 3,
    showSentencesByDefault: false,
  };
}

function normalizeWordEntry(value: unknown, index: number): FlashRecallWordEntry | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  const word = typeof candidate.word === "string" ? candidate.word.trim() : "";
  const sentence = typeof candidate.sentence === "string" ? candidate.sentence.trim() : "";
  if (!word || !sentence) return null;
  return {
    id: typeof candidate.id === "string" && candidate.id ? candidate.id : `${slug(word)}-${index}`,
    word,
    sentence,
    phonicsClue: typeof candidate.phonicsClue === "string" ? candidate.phonicsClue : "",
    note: typeof candidate.note === "string" ? candidate.note : "",
  };
}

export function summarizeList(list: FlashRecallListRecord): FlashRecallListSummary {
  return {
    id: list.id,
    title: list.title,
    subtitle: list.subtitle,
    stageLabel: list.stageLabel,
    tags: list.tags,
    description: list.description,
    wordCount: list.words.length,
    isStarter: list.isStarter,
    updatedAt: list.updatedAt,
  };
}

export function normalizeListRecord(value: unknown, fallback: FlashRecallListRecord): FlashRecallListRecord {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Record<string, unknown>;
  const words = Array.isArray(candidate.words)
    ? candidate.words.map((entry, index) => normalizeWordEntry(entry, index)).filter((entry): entry is FlashRecallWordEntry => Boolean(entry))
    : fallback.words;
  return {
    id: typeof candidate.id === "string" && candidate.id ? candidate.id : fallback.id,
    title: typeof candidate.title === "string" && candidate.title.trim() ? candidate.title.trim() : fallback.title,
    subtitle: typeof candidate.subtitle === "string" ? candidate.subtitle.trim() : fallback.subtitle,
    stageLabel: typeof candidate.stageLabel === "string" && candidate.stageLabel.trim() ? candidate.stageLabel.trim() : fallback.stageLabel,
    tags: Array.isArray(candidate.tags)
      ? candidate.tags.filter((tag): tag is string => typeof tag === "string" && tag.trim().length > 0).map((tag) => tag.trim()).slice(0, 8)
      : fallback.tags,
    description: typeof candidate.description === "string" ? candidate.description.trim() : fallback.description,
    wordCount: words.length,
    isStarter: candidate.isStarter === true ? true : fallback.isStarter,
    updatedAt: typeof candidate.updatedAt === "string" && candidate.updatedAt ? candidate.updatedAt : fallback.updatedAt,
    words,
  };
}

export function normalizeListSummary(value: unknown, fallback: FlashRecallListSummary): FlashRecallListSummary {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Record<string, unknown>;
  return {
    id: typeof candidate.id === "string" && candidate.id ? candidate.id : fallback.id,
    title: typeof candidate.title === "string" && candidate.title.trim() ? candidate.title.trim() : fallback.title,
    subtitle: typeof candidate.subtitle === "string" ? candidate.subtitle.trim() : fallback.subtitle,
    stageLabel: typeof candidate.stageLabel === "string" && candidate.stageLabel.trim() ? candidate.stageLabel.trim() : fallback.stageLabel,
    tags: Array.isArray(candidate.tags)
      ? candidate.tags.filter((tag): tag is string => typeof tag === "string" && tag.trim().length > 0).map((tag) => tag.trim()).slice(0, 8)
      : fallback.tags,
    description: typeof candidate.description === "string" ? candidate.description.trim() : fallback.description,
    wordCount:
      typeof candidate.wordCount === "number" && Number.isFinite(candidate.wordCount) ? Math.max(0, Math.round(candidate.wordCount)) : fallback.wordCount,
    isStarter: candidate.isStarter === true ? true : fallback.isStarter,
    updatedAt: typeof candidate.updatedAt === "string" && candidate.updatedAt ? candidate.updatedAt : fallback.updatedAt,
  };
}

export function normalizeSettings(value: unknown, fallback = defaultFlashRecallSettings()): FlashRecallSettings {
  if (!value || typeof value !== "object") return fallback;
  const candidate = value as Record<string, unknown>;
  const timer = candidate.defaultTimer;
  const nextTimer: FlashRecallTimerMode =
    timer === "hold" || timer === 2 || timer === 3 || timer === 5 || timer === 10
      ? timer
      : typeof timer === "string" && ["2", "3", "5", "10"].includes(timer)
        ? Number(timer) as 2 | 3 | 5 | 10
        : fallback.defaultTimer;
  return {
    pin: typeof candidate.pin === "string" && candidate.pin.trim() ? candidate.pin.trim() : fallback.pin,
    defaultListId:
      typeof candidate.defaultListId === "string" && candidate.defaultListId.trim() ? candidate.defaultListId.trim() : fallback.defaultListId,
    defaultCount:
      typeof candidate.defaultCount === "number" && Number.isFinite(candidate.defaultCount)
        ? Math.max(5, Math.min(20, Math.round(candidate.defaultCount)))
        : fallback.defaultCount,
    defaultTimer: nextTimer,
    showSentencesByDefault: candidate.showSentencesByDefault === true,
  };
}

export function blankListRecord(): FlashRecallListRecord {
  const now = new Date().toISOString();
  return {
    id: `list-${Date.now()}`,
    title: "New word list",
    subtitle: "Custom practice set",
    stageLabel: "Custom",
    tags: ["custom"],
    description: "Teacher-created Flash & Recall word list.",
    wordCount: 3,
    isStarter: false,
    updatedAt: now,
    words: [
      wordEntry("example", "Here is an example sentence."),
      wordEntry("practice", "Practice helps our spelling improve."),
      wordEntry("remember", "Remember to say the word clearly."),
    ],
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

async function seedFlashRecallStore() {
  const summaries = STARTER_LISTS.map(summarizeList);
  await putStoreValue(FLASH_RECALL_LIST_INDEX_KEY, summaries);
  await Promise.all(STARTER_LISTS.map((list) => putStoreValue(listKey(list.id), list)));
  await putStoreValue(FLASH_RECALL_SETTINGS_KEY, defaultFlashRecallSettings());
  localStorage.setItem(FLASH_RECALL_SEEDED_FLAG, "1");
}

export async function ensureFlashRecallSeeded() {
  const index = await fetchStoreValue<unknown[]>(FLASH_RECALL_LIST_INDEX_KEY, []);
  if (Array.isArray(index) && index.length > 0) return;
  await seedFlashRecallStore();
}

export async function fetchFlashRecallSettings() {
  await ensureFlashRecallSeeded();
  return normalizeSettings(await fetchStoreValue<FlashRecallSettings>(FLASH_RECALL_SETTINGS_KEY, defaultFlashRecallSettings()));
}

export async function saveFlashRecallSettings(settings: FlashRecallSettings) {
  await putStoreValue(FLASH_RECALL_SETTINGS_KEY, settings);
}

export async function fetchFlashRecallLists(): Promise<FlashRecallListRecord[]> {
  await ensureFlashRecallSeeded();
  const fallbackSummaries = STARTER_LISTS.map(summarizeList);
  const index = await fetchStoreValue<FlashRecallListSummary[]>(FLASH_RECALL_LIST_INDEX_KEY, fallbackSummaries);
  const summaries = (Array.isArray(index) ? index : fallbackSummaries).map((summary, index) =>
    normalizeListSummary(summary, fallbackSummaries[index] ?? fallbackSummaries[0]),
  );

  const records = await Promise.all(
    summaries.map(async (summary) => {
      const starter = STARTER_LISTS.find((list) => list.id === summary.id) ?? STARTER_LISTS[0];
      const stored = await fetchStoreValue<FlashRecallListRecord>(listKey(summary.id), starter);
      return normalizeListRecord(stored, { ...starter, ...summary, words: starter.words });
    }),
  );

  return records.map((record) => ({ ...record, wordCount: record.words.length }));
}

export async function saveFlashRecallList(record: FlashRecallListRecord, currentLists: FlashRecallListRecord[]) {
  const nextRecord: FlashRecallListRecord = {
    ...record,
    id: record.id || `list-${Date.now()}`,
    title: record.title.trim() || "Untitled list",
    subtitle: record.subtitle.trim() || "Custom practice set",
    stageLabel: record.stageLabel.trim() || "Custom",
    description: record.description.trim() || "Teacher-created Flash & Recall list.",
    tags: record.tags.filter((tag) => tag.trim()).slice(0, 8),
    updatedAt: new Date().toISOString(),
    words: record.words
      .map((entry, index) => normalizeWordEntry(entry, index))
      .filter((entry): entry is FlashRecallWordEntry => Boolean(entry)),
  };

  const existingIndex = currentLists.findIndex((list) => list.id === nextRecord.id);
  const nextLists = existingIndex >= 0
    ? currentLists.map((list, index) => (index === existingIndex ? nextRecord : list))
    : [...currentLists, nextRecord];

  await Promise.all([
    putStoreValue(FLASH_RECALL_LIST_INDEX_KEY, nextLists.map(summarizeList)),
    putStoreValue(listKey(nextRecord.id), nextRecord),
  ]);

  return nextRecord;
}

export async function deleteFlashRecallList(listId: string, currentLists: FlashRecallListRecord[]) {
  const nextLists = currentLists.filter((list) => list.id !== listId);
  await putStoreValue(FLASH_RECALL_LIST_INDEX_KEY, nextLists.map(summarizeList));
}

export async function reorderFlashRecallLists(idsInOrder: string[], currentLists: FlashRecallListRecord[]) {
  const byId = new Map(currentLists.map((list) => [list.id, list]));
  const ordered = idsInOrder.map((id) => byId.get(id)).filter((list): list is FlashRecallListRecord => Boolean(list));
  const leftovers = currentLists.filter((list) => !idsInOrder.includes(list.id));
  await putStoreValue(FLASH_RECALL_LIST_INDEX_KEY, [...ordered, ...leftovers].map(summarizeList));
}

export function getUsedWords(listId: string): string[] {
  try {
    const raw = localStorage.getItem(`flashrecall:used:${listId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveUsedWords(listId: string, words: string[]) {
  localStorage.setItem(`flashrecall:used:${listId}`, JSON.stringify(words));
}

export function clearUsedWords(listId: string) {
  localStorage.removeItem(`flashrecall:used:${listId}`);
}

export function shuffle<T>(items: T[]) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export function buildSessionWords(list: FlashRecallListRecord, count: number) {
  const used = getUsedWords(list.id);
  const unused = list.words.filter((entry) => !used.includes(entry.word));
  const pool = unused.length >= count ? unused : list.words;
  if (unused.length < count) clearUsedWords(list.id);
  const selection = shuffle(pool).slice(0, Math.min(count, pool.length));
  const nextUsed = [...(unused.length >= count ? used : []), ...selection.map((entry) => entry.word)];
  saveUsedWords(list.id, nextUsed);
  return {
    words: selection,
    usedCount: nextUsed.length,
  };
}

export function escapeCsvCell(value: string) {
  const safe = value.replace(/"/g, "\"\"");
  return `"${safe}"`;
}

export function exportListToCsv(list: FlashRecallListRecord) {
  const header = "word,sentence,phonicsClue,note";
  const body = list.words
    .map((entry) =>
      [
        escapeCsvCell(entry.word),
        escapeCsvCell(entry.sentence),
        escapeCsvCell(entry.phonicsClue ?? ""),
        escapeCsvCell(entry.note ?? ""),
      ].join(","),
    )
    .join("\n");
  return `${header}\n${body}`;
}

function parseCsvRow(line: string) {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === "\"") {
      if (inQuotes && line[i + 1] === "\"") {
        current += "\"";
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells.map((cell) => cell.replace(/^"|"$/g, ""));
}

export function parseCsvWordEntries(text: string) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const content = lines[0]?.toLowerCase().startsWith("word,") ? lines.slice(1) : lines;
  return content
    .map((line, index) => {
      const [word, sentence, phonicsClue = "", note = ""] = parseCsvRow(line);
      return normalizeWordEntry({ id: `${slug(word)}-${index}`, word, sentence, phonicsClue, note }, index);
    })
    .filter((entry): entry is FlashRecallWordEntry => Boolean(entry));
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

export {
  FLASH_RECALL_LIST_INDEX_KEY,
  FLASH_RECALL_SETTINGS_KEY,
};
