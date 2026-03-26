import type { SwWord } from "./types";

// ─── Sentence stems fallback lookup ──────────────────────────────────────────
const WORD_STEMS: Record<string, string[]> = {
  patient:["I was patient while I waited for ________.","Being patient means you ________.","It was hard to be patient when ________."],
  station:["I arrived at the station and saw ________.","The train station was full of ________.","We met at the station because ________."],
  position:["My favourite position in the game is ________.","He moved into position and then ________.","The best position to sit is ________."],
  fraction:["A fraction shows part of a ________.","Half is a fraction because ________.","If I ate a fraction of the pizza, I ate ________."],
  national:["A national event happens across the whole ________.","Our national sport in Scotland is ________.","A national holiday means that ________."],
  nation:["A nation is a country with its own ________.","Our nation is proud of ________.","Every nation has its own ________."],
  action:["The action in the film was ________.","I took action by ________.","The best action I can think of is ________."],
  option:["I had the option to choose ________.","The best option was ________.","When I have an option, I always choose ________."],
  mention:["She didn't mention ________.","I must mention that ________.","He forgot to mention ________."],
  section:["My favourite section of the book is ________.","We sat in the section near ________.","The section about ________ was interesting."],
  out:["I went out to play ________.","The ball flew out of ________.","When I go out, I always ________."],
  shout:["I heard a shout coming from ________.","We gave a big shout when ________.","You should never shout in ________."],
  cloud:["The cloud in the sky looked like ________.","A dark cloud means ________.","I watched a cloud float over ________."],
  down:["The ball rolled down ________.","I felt down when ________.","Going down the hill, I could see ________."],
  town:["Our town is known for ________.","In the town centre, there is ________.","I walked through the town and saw ________."],
  mansion:["A mansion is a very large ________.","The mansion had many rooms including ________.","Inside the mansion, I found ________."],
  expansion:["Expansion means getting ________.","The expansion of the school means ________.","We noticed the expansion when ________."],
  dimension:["A dimension is a way of measuring ________.","The three dimensions are ________.","In another dimension, things might be ________."],
  television:["On television, I like to watch ________.","A television show is made by ________.","I turned on the television and saw ________."],
  occasion:["A special occasion is when ________.","On this occasion, I felt ________.","We celebrate on the occasion of ________."],
  session:["A session is a period of ________.","At the end of the session, we ________.","The training session lasted ________."],
  mission:["The mission was to ________.","I was on a mission to ________.","A mission is important because ________."],
  vision:["My vision for the future is ________.","Good vision helps you to ________.","Without clear vision, it is hard to ________."],
  pension:["A pension is money saved for ________.","When people retire, they receive a ________.","A pension is important because ________."],
  tension:["I felt tension when ________.","Tension in a story means ________.","To relieve tension, you can ________."],
  know:["I know that ________.","Did you know that ________.","I know how to ________."],
  knock:["I heard a knock at the ________.","I knocked on the door because ________.","There was a loud knock when ________."],
  wrap:["I wrapped the present in ________.","To wrap something, you need to ________.","I wrapped it carefully because ________."],
  lamb:["A lamb is a young ________.","The lamb was small and ________.","I saw a lamb in the field that ________."],
  sign:["The sign on the door said ________.","I saw a sign that showed ________.","We followed the sign to ________."],
  neighbour:["My neighbour is ________.","A good neighbour always ________.","I helped my neighbour when ________."],
  freight:["Freight is goods that are ________.","The freight was carried by ________.","Heavy freight is transported by ________."],
  reindeer:["A reindeer has large ________.","Reindeer live in ________.","I saw a reindeer with ________."],
  eighteen:["Eighteen is the number after ________.","When you are eighteen, you can ________.","There were eighteen ________ in the room."],
  eighty:["Eighty is the same as eight ________.","If you count in tens, eighty comes after ________.","My great-grandparent is eighty, which means ________."],
  eight:["Eight is the number after ________.","I can count eight ________.","Eight multiplied by two is ________."],
  weigh:["To weigh something, you use ________.","We need to weigh the ________ before we start.","I weigh ________ kilograms."],
  sleigh:["A sleigh travels over ________.","Father Christmas uses a sleigh to ________.","A sleigh is pulled by ________."],
  neigh:["A horse makes a sound called a ________.","I heard the horse neigh when ________.","The neigh of a horse means it is ________."],
  weight:["The weight of the bag was ________.","Weight can be measured in ________.","I picked up the weight and ________."],
  catch:["I managed to catch the ________.","To catch a ball, you need to ________.","She ran to catch ________."],
  match:["We won the football match against ________.","A match can start a ________.","I watched the match between ________."],
  fetch:["I was asked to fetch ________.","Our dog loves to fetch the ________.","Can you fetch ________ for me?"],
  witch:["The witch in the story was ________.","A witch always carries a ________.","In the fairy tale, the witch ________."],
  hutch:["A hutch is a home for ________.","Our rabbit lives in a hutch with ________.","Inside the hutch, you can find ________."],
  adventure:["I went on an adventure to ________.","An adventure always makes me feel ________.","The best adventure I can imagine would be ________."],
  temperature:["The temperature today is ________.","We measure temperature using a ________.","When the temperature drops, it means ________."],
  architecture:["Architecture is the art of designing ________.","I admire the architecture of ________.","The architecture of that building looks ________."],
  manufacture:["To manufacture something means to ________.","Factories manufacture things like ________.","The company manufactures ________ for people to buy."],
  literature:["Literature includes books like ________.","Reading literature helps you to ________.","My favourite piece of literature is ________."],
  picture:["I drew a picture of ________.","The picture on the wall shows ________.","Taking a picture helps you remember ________."],
  nature:["In nature, you can find ________.","I love being in nature because ________.","Nature is important because ________."],
  creature:["A creature is any living ________.","The creature I found in the garden was ________.","My favourite creature is ________."],
  mixture:["A mixture is made by combining ________.","I made a mixture of ________ and ________.","When you mix ________ together, you get a mixture."],
  capture:["To capture something means to ________.","The photographer tried to capture ________.","We tried to capture ________ on camera."],
  write:["I like to write about ________.","Writing is important because ________.","I write best when ________."],
  wrong:["I got the answer wrong because ________.","It is wrong to ________.","When something goes wrong, I ________."],
  wrist:["My wrist helps me to ________.","I wear my watch on my ________.","I hurt my wrist when ________."],
  wrote:["I wrote a story about ________.","She wrote in her diary that ________.","Yesterday I wrote ________."],
  stomach:["My stomach felt strange when ________.","The stomach helps to ________.","When I am nervous, my stomach ________."],
  accomplish:["I was proud to accomplish ________.","To accomplish a goal, you need to ________.","The team managed to accomplish ________."],
  comfort:["Comfort means feeling ________.","I find comfort in ________.","A warm blanket gives me comfort when ________."],
  frontier:["A frontier is the edge of ________.","Explorers pushed the frontier further by ________.","The new frontier for scientists is ________."],
  government:["The government is responsible for ________.","Our government makes laws about ________.","A government helps its people by ________."],
  come:["Please come and ________.","I will come back when ________.","Come with me to ________."],
  some:["I would like some ________.","Some of the children ________.","Could I have some ________ please?"],
  mother:["My mother helps me by ________.","A mother looks after ________.","My mother always says ________."],
  other:["The other children were ________.","I chose the other ________ because ________.","On the other hand, ________."],
  brother:["My brother likes to ________.","Having a brother means ________.","My brother and I always ________."],
  head:["I nodded my head when ________.","At the head of the table sat ________.","My head hurt because ________."],
  bread:["I love eating fresh bread with ________.","Bread is made from ________.","My favourite type of bread is ________."],
  dead:["The leaves turned dead and ________.","In autumn, dead leaves ________.","The batteries were dead so ________."],
  ready:["I felt ready because ________.","Getting ready for school means ________.","Are you ready to ________?"],
  heavy:["The bag felt heavy because ________.","Something heavy is hard to ________.","I struggled to carry it because it was so ________."],
  achieve:["I was proud to achieve ________.","To achieve your goals, you need to ________.","I hope to achieve ________ this year."],
  retrieve:["To retrieve something means to ________.","I had to retrieve the ball from ________.","The dog retrieved the ________ from the water."],
  believe:["I believe that ________.","It is hard to believe that ________.","I believe in ________."],
  relieve:["The medicine helped to relieve my ________.","To relieve stress, you can ________.","It was a relief to ________."],
  grief:["Grief is the feeling of ________.","When we feel grief, it helps to ________.","Grief can make you feel ________."],
  chief:["The chief was in charge of ________.","A fire chief makes sure that ________.","The chief made a decision to ________."],
  field:["I played in the field where ________.","A field is a large area of ________.","Across the field, I could see ________."],
  shield:["A shield is used to ________.","The knight raised his shield to ________.","A shield protects you from ________."],
  yield:["To yield means to ________.","The yield sign tells drivers to ________.","The farmer was pleased with the yield of ________."],
  brief:["The teacher gave a brief explanation of ________.","A brief message means it is ________.","In brief, the story was about ________."],
  want:["I want to ________.","The thing I want most is ________.","When I want something, I ________."],
  wash:["I wash my hands before ________.","It is important to wash your ________ every day.","We wash our clothes to ________."],
  water:["Water is important because ________.","I drink water when ________.","Without water, plants ________."],
  watch:["I like to watch ________.","A watch tells you ________.","I watched carefully as ________."],
  wasp:["A wasp has a sting that ________.","I saw a wasp near ________.","A wasp builds its nest from ________."],
  have:["I have a ________.","It is good to have ________.","I would love to have ________."],
  give:["I like to give ________.","To give is better than ________.","I will give ________ to my friend."],
  live:["I live in ________.","I love to live near ________.","Living near ________ would be amazing."],
  love:["I love ________ because ________.","Showing love means ________.","The thing I love most about school is ________."],
  move:["I need to move to ________.","The best way to move is ________.","We had to move the ________ because ________."],
  gem:["A gem is a precious ________.","The most beautiful gem is ________.","I found a gem that was ________."],
  giraffe:["A giraffe has a very long ________.","Giraffes live in ________.","A giraffe uses its long neck to ________."],
  gentle:["A gentle touch means ________.","It is important to be gentle with ________.","She spoke in a gentle voice when ________."],
  general:["In general, I like to ________.","A general is in charge of ________.","The general gave an order to ________."],
  giant:["A giant is something that is very ________.","In the fairy tale, the giant ________.","If I were a giant, I would ________."],
};

export function defaultStems(word: string): string[] {
  const w = word.toLowerCase();
  return WORD_STEMS[w] || [
    `I can use the word '${word}' in a sentence: ________.`,
    `${word.charAt(0).toUpperCase() + word.slice(1)} means ________.`,
    `I know that ${word} is ________.`,
  ];
}

/** Get sentence stems for a word: DB data takes priority over fallback lookup */
export function getSentenceStems(word: SwWord): string[] {
  if (word.sentenceStems && word.sentenceStems.length > 0) return word.sentenceStems;
  return defaultStems(word.word);
}

/** Get syllables for a word: DB data takes priority over auto-split */
export function getSyllables(word: SwWord): string[] {
  if (word.syllables && word.syllables.length > 0) return word.syllables;
  return autoSyllables(word.word);
}

/** Get the highlight pattern as an array */
export function getHlArray(hlPattern: string | null): string[] {
  if (!hlPattern) return [];
  return hlPattern.split(",").map(s => s.trim()).filter(Boolean);
}

// ─── Word transformation helpers ────────────────────────────────────────────

export function autoSyllables(word: string): string[] {
  const w = word.toLowerCase();
  const vowels = "aeiouy";
  const parts: string[] = [];
  let cur = "";
  let prevVowel = false;
  for (let i = 0; i < w.length; i++) {
    const ch = w[i];
    const isV = vowels.includes(ch);
    if (cur && !prevVowel && isV) { parts.push(cur); cur = ch; }
    else { cur += ch; }
    prevVowel = isV;
  }
  if (cur) parts.push(cur);
  let idx = 0;
  return parts.map(p => { const s = word.slice(idx, idx + p.length); idx += p.length; return s; });
}

export function makeGap(word: string, hlPattern: string | null): string {
  if (!hlPattern) {
    // Default: blank the last 3 letters
    return word.slice(0, Math.max(1, word.length - 3)) + "* * *".slice(0, (word.length - Math.max(1, word.length - 3)) * 2 - 1);
  }
  const pats = getHlArray(hlPattern);
  const lw = word.toLowerCase();
  for (const p of pats) {
    const idx = lw.indexOf(p.toLowerCase());
    if (idx !== -1) {
      const blanks = "* ".repeat(p.length).trim();
      return word.slice(0, idx) + blanks + word.slice(idx + p.length);
    }
  }
  return word;
}

export function maskWord(word: string, hlPattern: string | null, style: string): string {
  if (style === "full") return word;
  if (style === "dots") return "● ".repeat(Math.min(7, Math.max(5, word.length))).trim();
  if (style === "first") return word[0] + "_".repeat(Math.max(0, word.length - 1));
  if (style === "vowels") return word.split("").map(ch => "aeiou".includes(ch.toLowerCase()) ? ch : "_").join("");
  if (style === "pattern" && hlPattern) {
    const pats = getHlArray(hlPattern);
    const show = new Array(word.length).fill(false);
    const lw = word.toLowerCase();
    for (const p of pats) {
      const idx = lw.indexOf(p.toLowerCase());
      if (idx !== -1) for (let i = 0; i < p.length; i++) show[idx + i] = true;
    }
    return word.split("").map((ch, i) => show[i] ? ch : "_").join("");
  }
  return "● ".repeat(Math.min(7, Math.max(5, word.length))).trim();
}

export function seededShuffle(word: string, seed: number): string[] {
  const letters = word.split("");
  let s = word.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) + seed * 7;
  const rng = () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  if (letters.join("") === word && letters.length > 1) {
    [letters[0], letters[1]] = [letters[1], letters[0]];
  }
  return letters;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Auto-generate a plausible incorrect form for Spot the Mistake */
export function autoIncorrectForm(word: string): string {
  // Simple substitutions: common phonemic errors
  const subs: [RegExp, string][] = [
    [/tion/g, "shon"],
    [/sion/g, "shon"],
    [/ture/g, "cher"],
    [/ight/g, "ite"],
    [/eigh/g, "ay"],
    [/ough/g, "uff"],
    [/ph/g,   "f"],
    [/kn/g,   "n"],
    [/wr/g,   "r"],
  ];
  for (const [re, rep] of subs) {
    const result = word.replace(re, rep);
    if (result !== word) return result;
  }
  // Fallback: double a vowel
  return word.replace(/([aeiou])/, "$1$1");
}

// ─── TTS ─────────────────────────────────────────────────────────────────────

export function speak(text: string, voiceName?: string): void {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.rate = 0.85;
  utt.pitch = 1.05;
  if (voiceName) {
    const v = window.speechSynthesis.getVoices().find(v => v.name === voiceName);
    if (v) utt.voice = v;
  }
  window.speechSynthesis.speak(utt);
}

// ─── Misc ────────────────────────────────────────────────────────────────────

export function todayLabel(): string {
  return new Date().toLocaleDateString("en-GB", { weekday:"short", day:"2-digit", month:"short" });
}

/** Get the focus pattern for a group's words in a week */
export function getGroupPattern(words: SwWord[]): string {
  if (!words || words.length === 0) return "spelling";
  return words[0].focusPattern || "spelling";
}
