import { useState, useMemo, useEffect } from "react";
import { Link } from "wouter";

// ─────────────────────────────────────────────────────────────────
// DATA
// ─────────────────────────────────────────────────────────────────
const DATA: Record<number, Record<string, {
  set: string; pattern: string; hl: string | string[] | null;
  words: string[]; mistakes: string[];
  dictation: { quick: string; standard: string; challenge: string };
}>> = {
  4: {
    ss: { set:"Set 14", pattern:"ti = /sh/", hl:"ti",
      words:["patient","station","position","fraction","national"],
      mistakes:["payshent","stashon","poshition","frackshon","nashonal"],
      dictation:{
        quick:"I was patient at the busy station.",
        standard:"The national team stayed patient and moved into the best position at the station.",
        challenge:"The national team had to be patient as they waited at the station, carefully working out their position on the pitch. They were only leading by a fraction of a point.",
      }},
    mm: { set:"Set 14", pattern:"ti = /sh/", hl:"ti",
      words:["nation","action","option","mention","section"],
      mistakes:["nashon","acshon","opshon","menshon","secshon"],
      dictation:{
        quick:"The best option was to take action.",
        standard:"In the final section, he forgot to mention the action the nation needed to take.",
        challenge:"In the final section of the speech, the leader of the nation explained there was only one option left — to take immediate action. He forgot to mention this at first, but the crowd understood.",
      }},
    gg: { set:"Set 14", pattern:"ou/ow = /ow/", hl:["ou","ow"],
      words:["out","shout","cloud","down","town"],
      mistakes:["owt","showt","clowd","doun","toun"],
      dictation:{
        quick:"A big cloud came down over the town.",
        standard:"A shout rang out across the town as a dark cloud rolled down from the hills.",
        challenge:"There was a loud shout from the crowd gathered in the town centre as an enormous cloud came rolling down from the hills. Everyone rushed out of the shops before the rain came pouring down.",
      }},
  },
  5: {
    ss: { set:"Set 15", pattern:"si = /sh//zh/", hl:"si",
      words:["mansion","expansion","dimension","television","occasion"],
      mistakes:["manshon","expanshon","dimenshon","televishon","ocashon"],
      dictation:{
        quick:"We watched television on a special occasion.",
        standard:"On this occasion, the television showed the expansion of the mansion in three dimensions.",
        challenge:"It was a very special occasion when the television programme explored the remarkable expansion of the old mansion. The presenter walked through every dimension of the building, pointing out the original features.",
      }},
    mm: { set:"Set 15", pattern:"si = /sh//zh/", hl:"si",
      words:["session","mission","vision","pension","tension"],
      mistakes:["seshon","mishon","vishon","penshon","tenshon"],
      dictation:{
        quick:"The team felt tension during the long session.",
        standard:"There was real tension in the session as they debated the pension mission and shared their vision.",
        challenge:"During the final session, the tension in the room was clear as the team reviewed their mission — to secure a fair pension for all workers. They had a shared vision, but reaching agreement proved difficult.",
      }},
    gg: { set:"Set 15", pattern:"Silent Letters", hl:null,
      words:["know","knock","wrap","lamb","sign"],
      mistakes:["no","nock","rap","lam","sine"],
      dictation:{
        quick:"I know how to wrap a gift.",
        standard:"I know that the sign means you should knock gently, just as you would when handling a lamb.",
        challenge:"Follow the sign carefully and knock three times before entering. You must know that the tiny lamb inside needs you to wrap it in a warm blanket — handle it gently and it will soon recover.",
      }},
  },
  6: {
    ss: { set:"Set 16", pattern:"ei/eigh = /ai/", hl:["eigh","ei"],
      words:["neighbour","freight","reindeer","eighteen","eighty"],
      mistakes:["naybour","frayt","rayndeer","ayteen","ayty"],
      dictation:{
        quick:"My neighbour is eighty years old.",
        standard:"My neighbour, who is almost eighty, counted eighteen reindeer pulling a freight sledge.",
        challenge:"My elderly neighbour, who turned eighty last month, told me she once counted eighteen reindeer in a field near a freight depot. She said it was the most magical thing she had ever seen.",
      }},
    mm: { set:"Set 16", pattern:"ei/eigh = /ai/", hl:["eigh","ei"],
      words:["eight","weigh","sleigh","neigh","weight"],
      mistakes:["ayt","way","slay","nay","wayt"],
      dictation:{
        quick:"The horse began to neigh when it felt the weight.",
        standard:"The horse gave a loud neigh as it pulled the sleigh, struggling under the weight of eight heavy crates.",
        challenge:"The horse began to neigh loudly as it strained to pull the sleigh across the snowy field. The driver had not thought to weigh the load — all eight crates were far too heavy for one animal to manage.",
      }},
    gg: { set:"Set 16", pattern:"tch = /ch/", hl:"tch",
      words:["catch","match","fetch","witch","hutch"],
      mistakes:["cach","mach","fech","wich","huch"],
      dictation:{
        quick:"I had to fetch the ball to catch it.",
        standard:"During the match, the dog ran to fetch the ball before the witch escaped from the hutch.",
        challenge:"During the match, the dog raced to fetch the ball that had landed deep in the bushes. When it finally returned, the children cheered — they had started to think the ball had vanished, like something from a witch's hutch.",
      }},
  },
  8: {
    ss: { set:"Set 18", pattern:"ture = /chə/", hl:"ture",
      words:["adventure","temperature","architecture","manufacture","literature"],
      mistakes:["adventcher","tempercher","arkitekcher","manufacher","literacher"],
      dictation:{
        quick:"We read some literature about a big adventure.",
        standard:"The literature described an adventure through stunning architecture in extreme temperature.",
        challenge:"The literature was full of exciting adventure, describing a journey through ancient cities where the architecture was breathtaking. The temperature was scorching, and the travellers marvelled at how people managed to manufacture such magnificent buildings.",
      }},
    mm: { set:"Set 18", pattern:"ture = /chə/", hl:"ture",
      words:["picture","nature","creature","mixture","capture"],
      mistakes:["pikcher","naicher","creacher","mixcher","capcher"],
      dictation:{
        quick:"I took a picture of the creature in nature.",
        standard:"The photographer set out to capture a picture of the rare creature in its natural habitat.",
        challenge:"The nature documentary team spent three weeks trying to capture a clear picture of the elusive creature. When they finally filmed it, the footage showed a remarkable mixture of colours that no one had ever seen before.",
      }},
    gg: { set:"Set 17", pattern:"wr = /r/", hl:"wr",
      words:["write","wrong","wrap","wrist","wrote"],
      mistakes:["rite","rong","rap","rist","rote"],
      dictation:{
        quick:"She wrote the wrong word on her wrist.",
        standard:"She wrote a reminder on her wrist so she would not get it wrong, but wrapped it up by mistake.",
        challenge:"She wrote the instructions carefully so she would not get anything wrong. Later, she wrapped the gift and wrote a message on the card, even though her wrist was still sore from the morning.",
      }},
  },
  9: {
    ss: { set:"Set 17", pattern:"o = /u/", hl:"o",
      words:["stomach","accomplish","comfort","frontier","government"],
      mistakes:["stumack","acumplish","cumfort","frunteer","guvurnment"],
      dictation:{
        quick:"The government worked hard to comfort the people.",
        standard:"The government aimed to accomplish a mission on the frontier and bring comfort to those in need.",
        challenge:"The government announced a bold plan to accomplish what no leader had managed before — bringing comfort to the people on the cold northern frontier. Many had an uneasy feeling in the pit of their stomach, but most were hopeful.",
      }},
    mm: { set:"Set 17", pattern:"o = /u/", hl:"o",
      words:["come","some","mother","other","brother"],
      mistakes:["cum","sum","muther","uther","bruther"],
      dictation:{
        quick:"My mother asked my brother and some others to come in.",
        standard:"My mother told my brother and some of the other children to come inside before the rain started.",
        challenge:"My mother called from the doorway, asking my brother and some of the other children to come inside. Unlike the others, my brother was reluctant to stop playing — but in the end, he came.",
      }},
    gg: { set:"Set 18", pattern:"ea = /e/", hl:"ea",
      words:["head","bread","dead","ready","heavy"],
      mistakes:["hed","bred","ded","reddy","hevy"],
      dictation:{
        quick:"The heavy bread was ready to eat.",
        standard:"She shook her head — the heavy loaf of bread was not ready, and the dead leaves had not been swept up.",
        challenge:"She shook her head as she lifted the heavy tray of bread from the oven — it was finally ready and smelled wonderful. Outside, the garden was covered in dead leaves, but that job could wait until after lunch.",
      }},
  },
  10: {
    ss: { set:"Set 19", pattern:"ie = /ee/", hl:"ie",
      words:["achieve","retrieve","believe","relieve","grief"],
      mistakes:["acheeve","retreeve","beleeve","releeve","greef"],
      dictation:{
        quick:"I believe we can achieve great things.",
        standard:"She managed to retrieve her notes, which helped to relieve her grief and achieve her goal.",
        challenge:"Despite her grief after the long competition, she managed to retrieve her focus and believe in herself once more. In the end, she achieved what she had worked so hard for, and the result helped to relieve all the pressure she had been carrying.",
      }},
    mm: { set:"Set 19", pattern:"ie = /ee/", hl:"ie",
      words:["chief","field","shield","yield","brief"],
      mistakes:["cheef","feeld","sheeld","yeeld","breef"],
      dictation:{
        quick:"The chief held a brief talk in the field.",
        standard:"The chief gave a brief order for the soldiers to raise their shields and yield the open field.",
        challenge:"The chief gave a brief but powerful speech at the edge of the field, instructing the soldiers to raise their shields and hold their position. He told them they must never yield, no matter how fierce the battle became.",
      }},
    gg: { set:"Set 19", pattern:"wa = /wo/", hl:"wa",
      words:["want","wash","water","watch","wasp"],
      mistakes:["wont","wosh","woter","wotch","wosp"],
      dictation:{
        quick:"I want to watch the wasp near the water.",
        standard:"I want to watch the wasp, but first I need to wash my hands with soap and cold water.",
        challenge:"I want to warn you — there is a wasp hovering near the water jug on the table. Watch where you put your hand and do not swat at it. Once it has gone, wash your hands carefully before we sit down for lunch.",
      }},
  },
  11: {
    ss: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null,
      words:["station","dimension","neighbour","adventure","achieve"],
      mistakes:["stashon","dimenshon","naybour","adventcher","acheeve"],
      dictation:{
        quick:"My neighbour went on an adventure to achieve something great.",
        standard:"My neighbour set off on an adventure from the station, hoping to achieve something beyond any normal dimension.",
        challenge:"My neighbour left from the station early in the morning, ready for a real adventure. She believed she could achieve her dream of exploring a place that felt like another dimension entirely — and after all her preparation, I had no doubt she would.",
      }},
    mm: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null,
      words:["nation","session","eight","picture","chief"],
      mistakes:["nashon","seshon","ayt","pikcher","cheef"],
      dictation:{
        quick:"The chief held a session and drew a picture for eight people.",
        standard:"The chief of the nation called a session and had a picture taken with eight senior members.",
        challenge:"The chief of the nation called an emergency session with eight of the most senior advisers. A picture was taken at the end to mark the moment — the nation was watching closely, and everyone knew the decisions made in that room would matter.",
      }},
    gg: { set:"Set 20", pattern:"ve = /v/", hl:"ve",
      words:["have","give","live","love","move"],
      mistakes:["hav","giv","liv","luv","muv"],
      dictation:{
        quick:"I love to give and live in a nice place.",
        standard:"If you live somewhere you love, you will want to give more and move forward with a happy heart.",
        challenge:"I love where I live — it is a place where people give freely and look out for one another. We may not have a great deal, but we have warmth, kindness, and a community that refuses to let difficulties make us move apart.",
      }},
  },
  12: {
    ss: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null,
      words:["position","expansion","freight","manufacture","retrieve"],
      mistakes:["poshition","expanshon","frayt","manufacher","retreeve"],
      dictation:{
        quick:"We had to retrieve the freight from a new position.",
        standard:"The company hoped to manufacture the freight in a new position to allow for the expansion of the site.",
        challenge:"The workers were asked to retrieve the freight from a new position following the expansion of the warehouse. The company had begun to manufacture its own containers on site, which meant the whole loading process had to change.",
      }},
    mm: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null,
      words:["action","vision","weight","nature","field"],
      mistakes:["acshon","vishon","wayt","naicher","feeld"],
      dictation:{
        quick:"His vision was to take action in the field.",
        standard:"His vision was to take action in the field, using the weight of evidence from nature to drive real change.",
        challenge:"His vision was clear — to take action in the field and protect the natural environment before it was too late. He spent weeks collecting data, and the weight of his evidence proved that something had to be done to preserve this precious stretch of nature.",
      }},
    gg: { set:"Set 21", pattern:"Soft g", hl:["ge","gi"],
      words:["gem","giraffe","gentle","general","giant"],
      mistakes:["jem","jiraff","jentle","jeneral","jiant"],
      dictation:{
        quick:"The gentle giant found a shiny gem.",
        standard:"In general, the gentle giant of a giraffe was calm — until it spotted the shiny gem in the grass.",
        challenge:"In general, the giant giraffe was a gentle creature, moving slowly and gracefully through the trees. But on this particular afternoon, something caught its eye — a gem glinting in the long grass below — and it lowered its enormous head to take a closer look.",
      }},
  },
};

const WEEKS = [
  { id:4,  label:"Wk 4",  dates:"26 Jan" },
  { id:5,  label:"Wk 5",  dates:"2 Feb"  },
  { id:6,  label:"Wk 6",  dates:"9 Feb"  },
  { id:8,  label:"Wk 8",  dates:"23 Feb" },
  { id:9,  label:"Wk 9",  dates:"2 Mar"  },
  { id:10, label:"Wk 10", dates:"9 Mar"  },
  { id:11, label:"Wk 11", dates:"16 Mar" },
  { id:12, label:"Wk 12", dates:"23 Mar" },
];

const GROUPS = [
  { key:"ss", name:"Super Spellers", emoji:"⭐", from:"#7C3AED", to:"#A855F7", glow:"#A855F780", num:"#C4B5FD" },
  { key:"mm", name:"Masterminds",   emoji:"🧠", from:"#0369A1", to:"#06B6D4", glow:"#06B6D480", num:"#67E8F9" },
  { key:"gg", name:"Genius Gems",   emoji:"💎", from:"#B45309", to:"#F59E0B", glow:"#F59E0B80", num:"#FCD34D" },
];

const LESSON_MODES = [
  { id:"look",      label:"👁️ Look & Learn", sub:"Mon · Tue",   col:"#10B981" },
  { id:"focus",     label:"🔦 Focus",         sub:"Whiteboard",  col:"#F59E0B" },
  { id:"sentence",  label:"✍️ Sentences",      sub:"Wednesday",   col:"#A855F7" },
  { id:"dictation", label:"🎤 Dictation",      sub:"Thursday",    col:"#F59E0B" },
  { id:"test",      label:"📋 Test",           sub:"Friday",      col:"#EF4444" },
];
const BONUS_MODES = [
  { id:"build",     label:"🧩 Build the Word",   sub:"Fill the Gap",   col:"#06B6D4" },
  { id:"spot",      label:"🔍 Spot the Mistake", sub:"Find & Fix",     col:"#F43F5E" },
  { id:"sort",      label:"🔀 Word Sort",         sub:"Which Group?",   col:"#84CC16" },
  { id:"syllables", label:"👏 Syllable Clap",     sub:"Say & Split",    col:"#22C55E" },
  { id:"jumble",    label:"🔤 Jumble",             sub:"Unscramble!",    col:"#F472B6" },
];

const REVEAL_STYLES = [
  { id:"dots",    label:"● ● ●" },
  { id:"first",   label:"First letter" },
  { id:"vowels",  label:"Vowels" },
  { id:"pattern", label:"Pattern" },
  { id:"full",    label:"Full word" },
];

const DICT_LEVELS = [
  { id:0, label:"🟢 Quick",     key:"quick" as const },
  { id:1, label:"🟡 Standard",  key:"standard" as const },
  { id:2, label:"🔴 Challenge", key:"challenge" as const },
];

const LI_TEXT: Record<string, (p: string) => string> = {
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

// ─────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────
function todayLabel() {
  return new Date().toLocaleDateString("en-GB", { weekday:"short", day:"2-digit", month:"short" });
}

function getPatternSummary(wd: Record<string, { pattern: string }>) {
  const pats = Array.from(new Set(Object.values(wd).map(g => g.pattern).filter(Boolean)));
  return pats.length <= 1 ? pats[0] || "spelling" : pats[0];
}

function autoSyllables(word: string): string[] {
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

function makeGap(word: string, hl: string | string[] | null): string {
  if (!hl) return "_ _ _ _ _";
  const pats = Array.isArray(hl) ? hl : [hl];
  const lw = word.toLowerCase();
  for (const p of pats) {
    const idx = lw.indexOf(String(p).toLowerCase());
    if (idx !== -1) {
      const blanks = "* ".repeat(String(p).length).trim();
      return word.slice(0, idx) + blanks + word.slice(idx + String(p).length);
    }
  }
  return word;
}

function maskWord(word: string, hl: string | string[] | null, style: string): string {
  if (style === "full") return word;
  if (style === "dots") return "● ".repeat(Math.min(7, Math.max(5, word.length))).trim();
  if (style === "first") return word[0] + "_".repeat(Math.max(0, word.length - 1));
  if (style === "vowels") return word.split("").map(ch => "aeiou".includes(ch.toLowerCase()) ? ch : "_").join("");
  if (style === "pattern" && hl) {
    const pats = Array.isArray(hl) ? hl : [hl];
    const show = new Array(word.length).fill(false);
    const lw = word.toLowerCase();
    for (const p of pats) {
      const pat = String(p).toLowerCase();
      const idx = lw.indexOf(pat);
      if (idx !== -1) for (let i = 0; i < pat.length; i++) show[idx + i] = true;
    }
    return word.split("").map((ch, i) => show[i] ? ch : "_").join("");
  }
  return "● ".repeat(Math.min(7, Math.max(5, word.length))).trim();
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function seededShuffle(word: string, week: number): string[] {
  const letters = word.split("");
  let seed = word.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) + week * 7;
  const rng = () => { seed = (seed * 1664525 + 1013904223) & 0xffffffff; return (seed >>> 0) / 0xffffffff; };
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  if (letters.join("") === word && letters.length > 1) {
    [letters[0], letters[1]] = [letters[1], letters[0]];
  }
  return letters;
}

// ─────────────────────────────────────────────────────────────────
// WORD STEMS
// ─────────────────────────────────────────────────────────────────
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
  expansion:["Expansion means becoming ________.","The expansion of the school allowed ________.","When things heat up, expansion causes ________."],
  dimension:["A dimension is a measurement of ________.","The third dimension means we can see ________.","In a different dimension, everything might ________."],
  television:["I watched television and saw ________.","My favourite television programme is ________.","Television is useful because ________."],
  occasion:["A special occasion is a time when ________.","On this occasion, we decided to ________.","We dressed up for the occasion because ________."],
  session:["In our reading session, we ________.","A session is a period of time spent ________.","The training session helped me to ________."],
  mission:["Our mission was to ________.","A mission means you have a goal to ________.","I felt proud when I completed my mission because ________."],
  vision:["My vision for the future is ________.","Good vision helps you to ________.","She had a vision of ________."],
  pension:["A pension is money paid to people who ________.","When you retire, a pension helps you to ________.","Saving for a pension is important because ________."],
  tension:["There was tension in the room when ________.","I could feel the tension when ________.","Tension can build up before ________."],
  know:["I know how to ________.","Did you know that ________?","It is important to know ________."],
  knock:["I heard a knock at the ________.","I will knock on the door when ________.","A knock on the door can mean ________."],
  wrap:["I will wrap the present in ________.","To wrap something, you need to ________.","She began to wrap up ________."],
  lamb:["A lamb is a young ________.","In spring, you can often see ________.","The lamb was small and ________."],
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

function defaultStems(word: string): string[] {
  const w = word.toLowerCase();
  return WORD_STEMS[w] || [
    `I can use the word '${word}' in a sentence: ________.`,
    `${word.charAt(0).toUpperCase() + word.slice(1)} means ________.`,
    `I know that ${word} is ________.`,
  ];
}

function openPrint(week: number, wd: Record<string, { words: string[]; dictation: { quick: string; standard: string; challenge: string } }>, notes: Record<string, { meaning?: string; trap?: string }>) {
  const date = todayLabel();
  const rows = GROUPS.flatMap(g => wd[g.key].words.map(w => {
    const n = notes[w.toLowerCase()] || {};
    return `<tr><td>${g.name}</td><td><b>${w}</b></td><td>${n.meaning || ""}</td><td>${n.trap || ""}</td></tr>`;
  })).join("");
  const dict = GROUPS.map(g => `
    <li><b>${g.name}:</b>
      <ul>
        <li>🟢 Quick: ${wd[g.key].dictation.quick}</li>
        <li>🟡 Standard: ${wd[g.key].dictation.standard}</li>
        <li>🔴 Challenge: ${wd[g.key].dictation.challenge}</li>
      </ul>
    </li>`).join("");
  const html = `<html><head><meta charset="utf-8"/><title>Spelling Wall - Week ${week}</title>
    <style>body{font-family:Arial,sans-serif;padding:20px}h1{margin:0 0 8px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:8px;font-size:12px}th{background:#f3f3f3}@media print{button{display:none}}</style></head>
    <body><h1>Spelling Wall — Week ${week}</h1><p>${date}</p>
    <table><thead><tr><th>Group</th><th>Word</th><th>Meaning</th><th>Trap/Tip</th></tr></thead><tbody>${rows}</tbody></table>
    <h3>Dictation Sentences</h3><ul>${dict}</ul>
    <button onclick="window.print()">Print / Save PDF</button></body></html>`;
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.open(); w.document.write(html); w.document.close(); w.focus();
}

// ─────────────────────────────────────────────────────────────────
// UI PRIMITIVES
// ─────────────────────────────────────────────────────────────────
function Pill({ children, col = "rgba(255,255,255,0.13)" }: { children: React.ReactNode; col?: string }) {
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, background:col, padding:"3px 9px", borderRadius:999, fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:10, color:"rgba(255,255,255,0.88)", whiteSpace:"nowrap" }}>
      {children}
    </span>
  );
}

function IBtn({ children, onClick, col = "rgba(255,255,255,0.08)", border = "rgba(255,255,255,0.18)", fg = "white" }: {
  children: React.ReactNode; onClick?: React.MouseEventHandler; col?: string; border?: string; fg?: string;
}) {
  return (
    <button className="btn-h" onClick={onClick} style={{ padding:"5px 11px", borderRadius:12, border:`2px solid ${border}`, background:col, color:fg, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, cursor:"pointer", flexShrink:0 }}>
      {children}
    </button>
  );
}

function ModeBtn({ m, active, onClick, compact }: { m: { id: string; label: string; sub: string; col: string }; active: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <button className="btn-h" onClick={onClick} style={{ padding: compact ? "4px 10px" : "4px 10px", borderRadius:40, border:`2px solid ${active ? m.col : "rgba(255,255,255,0.1)"}`, background:active ? `${m.col}22` : "rgba(255,255,255,0.04)", color:active ? m.col : "rgba(255,255,255,0.3)", fontFamily:"'Fredoka One',cursive", fontSize:12, display:"flex", flexDirection:"column", alignItems:"center", boxShadow:active ? `0 0 16px ${m.col}55` : "none", cursor:"pointer", gap:compact ? 0 : 1 }}>
      {m.label}
      {!compact && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:700, opacity:0.65 }}>{m.sub}</span>}
    </button>
  );
}

function HL({ word, hl, size = 46, calm = false }: { word: string; hl: string | string[] | null; size?: number; calm?: boolean }) {
  const base: React.CSSProperties = { fontFamily:"'Fredoka One',cursive", fontSize:size, lineHeight:1.1, color:"white" };
  if (!hl) return <span style={base}>{word}</span>;
  const pats = Array.isArray(hl) ? hl : [hl];
  const lw = String(word).toLowerCase();
  for (const p of pats) {
    const pat = String(p).toLowerCase();
    const idx = lw.indexOf(pat);
    if (idx !== -1) return (
      <span style={base}>
        {word.slice(0, idx)}
        <span style={{ color:"#FDE047", textDecoration:"underline", textDecorationThickness:calm ? 3 : 4, textUnderlineOffset:calm ? 4 : 5 }}>{word.slice(idx, idx + pat.length)}</span>
        {word.slice(idx + pat.length)}
      </span>
    );
  }
  return <span style={base}>{word}</span>;
}

function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:9999, padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ width:"min(920px,96vw)", borderRadius:20, background:"rgba(15,10,46,0.98)", border:"2px solid rgba(255,255,255,0.12)", boxShadow:"0 20px 60px rgba(0,0,0,0.6)", overflow:"auto", maxHeight:"90vh" }}>
        <div style={{ padding:"10px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", borderBottom:"1.5px solid rgba(255,255,255,0.1)", position:"sticky", top:0, background:"rgba(15,10,46,0.99)", zIndex:1 }}>
          <div style={{ fontFamily:"'Fredoka One',cursive", color:"white", fontSize:17 }}>{title}</div>
          <button className="btn-h" onClick={onClose} style={{ padding:"5px 10px", borderRadius:12, border:"2px solid rgba(255,255,255,0.18)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12 }}>✕ Close</button>
        </div>
        <div style={{ padding:16 }}>{children}</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────
export default function SpellingWall() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [teacherMode, setTeacherMode]   = useState(false);
  const [uiMode, setUiMode]             = useState<"board"|"ipad">("board");
  const [calmMode, setCalmMode]         = useState(false);
  const [fontMode, setFontMode]         = useState<"default"|"hyper">("default");
  const [revealStyle, setRevealStyle]   = useState("pattern");
  const [projectorMode, setProjectorMode] = useState<boolean>(() => localStorage.getItem("sw_projector") === "1");

  const [week, setWeek]           = useState(8);
  const [mode, setMode]           = useState("look");
  const [wordIdx, setWordIdx]     = useState(0);
  const [direction, setDirection] = useState("next");
  const [focusGroup, setFocusGroup] = useState<"ss"|"mm"|"gg">("ss");
  const [dictLevel, setDictLevel] = useState<0|1|2>(0);

  const [lcwc, setLcwc]               = useState<Record<string, number>>({});
  const [dictRev, setDictRev]         = useState<Record<string, boolean>>({});
  const [buildRev, setBuildRev]       = useState<Record<string, boolean>>({});
  const [spotRev, setSpotRev]         = useState<Record<string, boolean>>({});
  const [testRev, setTestRev]         = useState<Record<string, boolean>>({});
  const [testScores, setTestScores]   = useState<Record<string, number>>({ ss:0, mm:0, gg:0 });
  const [jumbleRev, setJumbleRev]     = useState<Record<string, boolean>>({});
  const [sortRevealed, setSortRevealed] = useState<Record<string, boolean>>({});
  const [sortSeed, setSortSeed]       = useState(0);

  const [notes, setNotes] = useState<Record<string, { meaning?: string; trap?: string; synonym?: string; phrase?: string; syllables?: string[]; stems?: string[] }>>({});

  const [infoOpen, setInfoOpen]         = useState(false);
  const [infoWord, setInfoWord]         = useState<string | null>(null);
  const [infoGroupKey, setInfoGroupKey] = useState<string | null>(null);

  const [stats, setStats] = useState({ sentences:0, mistakesFixed:0, tests:0, sorts:0, claps:0 });

  const [voices, setVoices]                 = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>(() => localStorage.getItem("sw_voice") || "");

  useEffect(() => {
    const load = () => {
      const v = (window.speechSynthesis?.getVoices() || []).filter(x => x.lang.startsWith("en"));
      if (v.length) setVoices(v);
    };
    load();
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = load;
  }, []);

  const sortedVoices = useMemo(() => {
    const rank = (v: SpeechSynthesisVoice) => {
      if (v.lang === "en-GB") return 0;
      if (v.lang.startsWith("en-GB")) return 1;
      if (v.lang === "en-AU") return 2;
      if (v.lang.startsWith("en-AU")) return 3;
      if (v.lang === "en-IE") return 4;
      if (v.lang === "en-US") return 5;
      return 10;
    };
    return [...voices].sort((a, b) => rank(a) - rank(b));
  }, [voices]);

  const activeVoice = useMemo<SpeechSynthesisVoice | null>(() => {
    if (!sortedVoices.length) return null;
    if (selectedVoiceName) {
      const found = sortedVoices.find(v => v.name === selectedVoiceName);
      if (found) return found;
    }
    return sortedVoices[0] || null;
  }, [sortedVoices, selectedVoiceName]);

  const isBritish = activeVoice && activeVoice.lang.startsWith("en-GB");

  function voiceFlag(lang: string): string {
    if (lang.startsWith("en-GB")) return "🏴󠁧󠁢󠁥󠁮󠁧󠁿";
    if (lang.startsWith("en-AU")) return "🇦🇺";
    if (lang.startsWith("en-US")) return "🇺🇸";
    if (lang.startsWith("en-IE")) return "🇮🇪";
    return "🔊";
  }

  function speak(text: string, opts: { rate?: number; pitch?: number } = {}) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (activeVoice) u.voice = activeVoice;
    u.lang = activeVoice?.lang || "en-GB";
    u.rate = opts.rate ?? 0.9;
    u.pitch = opts.pitch ?? 1;
    window.speechSynthesis.speak(u);
  }

  function speakSyllables(syls: string[], rate = 0.9) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    syls.forEach((s, i) => {
      setTimeout(() => {
        const u = new SpeechSynthesisUtterance(s);
        if (activeVoice) u.voice = activeVoice;
        u.lang = activeVoice?.lang || "en-GB";
        u.rate = rate;
        window.speechSynthesis.speak(u);
      }, i * 520);
    });
  }

  const wd = DATA[week] || DATA[8];
  const patternSummary = useMemo(() => getPatternSummary(wd), [wd]);

  const isBoard = uiMode === "board";
  const sizes = useMemo(() => ({
    headerTitle: isBoard ? 20 : 16,
    wordHL:      projectorMode ? (isBoard ? 52 : 44) : (isBoard ? 38 : 32),
    sentHL:      projectorMode ? (isBoard ? 62 : 54) : (isBoard ? 50 : 44),
    tileWord:    projectorMode ? (isBoard ? 30 : 26) : (isBoard ? 24 : 20),
  }), [uiMode, projectorMode]);

  const sortTiles = useMemo(() => {
    const tiles: { word: string; groupKey: string }[] = [];
    GROUPS.forEach(g => wd[g.key].words.forEach(w => tiles.push({ word: w, groupKey: g.key })));
    return shuffle(tiles);
  }, [week, sortSeed]);

  const baseFont = fontMode === "hyper"
    ? "'Atkinson Hyperlegible',system-ui,-apple-system,Arial"
    : "system-ui,-apple-system,Arial";

  const resetAll = (w: number | null, m: string | null) => {
    if (w != null) { setWeek(w); setFocusGroup("ss"); }
    if (m != null) setMode(m);
    setWordIdx(0); setDirection("next");
    setLcwc({}); setDictRev({}); setBuildRev({}); setSpotRev({});
    setTestRev({}); setSortRevealed({}); setJumbleRev({});
    setTestScores({ ss:0, mm:0, gg:0 });
    setDictLevel(0);
  };

  const getNote = (word: string) => notes[word.toLowerCase()] || {};
  const setNote = (word: string, patch: object) => setNotes(prev => {
    const k = word.toLowerCase();
    return { ...prev, [k]: { ...(prev[k] || {}), ...patch } };
  });

  const openInfo = (word: string, groupKey: string) => { setInfoWord(word); setInfoGroupKey(groupKey); setInfoOpen(true); };
  const goPrev = () => { setDirection("prev"); setWordIdx(p => Math.max(0, p - 1)); };
  const goNext = () => { setDirection("next"); setWordIdx(p => Math.min(4, p + 1)); };
  const randomWord = () => { setDirection("next"); setWordIdx(Math.floor(Math.random() * 5)); };

  const toggleProjector = () => {
    setProjectorMode(v => {
      const next = !v;
      localStorage.setItem("sw_projector", next ? "1" : "0");
      return next;
    });
  };

  // ─── RENDER ───────────────────────────────────────────────────
  return (
    <div style={{ height:"100vh", width:"100vw", display:"flex", flexDirection:"column", background:"#0F0A2E", overflow:"hidden", userSelect:"none", fontFamily:baseFont }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@700;800;900&family=Atkinson+Hyperlegible:wght@400;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        .btn-h{transition:all 0.15s ease;cursor:pointer;}
        .btn-h:hover{transform:scale(1.05);filter:brightness(1.13);}
        .btn-h:disabled{pointer-events:none;opacity:0.3;}
        .wc{transition:all 0.2s ease;cursor:pointer;}
        .wc:hover{filter:brightness(1.1);}
        .wc:active{transform:scale(0.97);}
        .tile{transition:all 0.2s ease;cursor:pointer;}
        .tile:hover{transform:scale(1.04);}
        @keyframes slideInRight{0%{opacity:0;transform:translateX(60px) scale(0.9)}100%{opacity:1;transform:translateX(0) scale(1)}}
        @keyframes slideInLeft{0%{opacity:0;transform:translateX(-60px) scale(0.9)}100%{opacity:1;transform:translateX(0) scale(1)}}
        @keyframes popIn{0%{opacity:0;transform:scale(0.6)}70%{transform:scale(1.08)}100%{opacity:1;transform:scale(1)}}
        @keyframes shimmer{0%,100%{opacity:0.3}50%{opacity:0.7}}
        @keyframes revealRow{0%{opacity:0;transform:translateY(-6px)}100%{opacity:1;transform:translateY(0)}}
      `}</style>

      {/* ══ ROUTINE STRIP ══ */}
      <div style={{ padding: projectorMode ? "2px 8px" : "4px 12px", display:"flex", alignItems:"center", justifyContent:"space-between", background:"rgba(255,255,255,0.03)", borderBottom:"1px solid rgba(255,255,255,0.06)", flexShrink:0 }}>
        <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
          <Link href="/">
            <button className="btn-h" style={{ padding:"3px 10px", borderRadius:10, border:"2px solid rgba(255,255,255,0.12)", background:"rgba(255,255,255,0.06)", color:"rgba(255,255,255,0.6)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>← Hub</button>
          </Link>
          {!projectorMode && <>
            <Pill>📅 {todayLabel()}</Pill>
            <Pill>🗓️ {WEEKS.find(w => w.id === week)?.label}</Pill>
            <Pill>🎯 {mode}</Pill>
            <Pill>🧩 {patternSummary}</Pill>
          </>}
        </div>
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          {!projectorMode && (
            <Pill col="rgba(255,255,255,0.08)">✍️{stats.sentences} 🔍{stats.mistakesFixed} 📋{stats.tests} 🔀{stats.sorts} 👏{stats.claps}</Pill>
          )}
          {!projectorMode && activeVoice && (
            <Pill col={isBritish ? "rgba(34,197,94,0.2)" : "rgba(255,255,255,0.08)"}>
              {voiceFlag(activeVoice.lang)} {activeVoice.name.length > 14 ? activeVoice.name.slice(0, 14) + "…" : activeVoice.name}
            </Pill>
          )}
          <button className="btn-h" onClick={toggleProjector}
            style={{ padding:"3px 10px", borderRadius:10, border:`2px solid ${projectorMode ? "#F59E0B" : "rgba(255,255,255,0.12)"}`, background:projectorMode ? "rgba(245,158,11,0.2)" : "rgba(255,255,255,0.06)", color:projectorMode ? "#FCD34D" : "rgba(255,255,255,0.6)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>
            📺 {projectorMode ? "Projector ON" : "Projector"}
          </button>
          <IBtn onClick={() => setSettingsOpen(true)}>⚙️ Settings</IBtn>
        </div>
      </div>

      {/* ══ HEADER ══ */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding: projectorMode ? "3px 12px 3px" : "5px 12px 4px", background:"rgba(255,255,255,0.04)", borderBottom:"1.5px solid rgba(255,255,255,0.09)", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:22 }}>📚</span>
          <div>
            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:sizes.headerTitle, color:"white", lineHeight:1 }}>P4a Spelling Wall</div>
            {!projectorMode && <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:9, color:"rgba(255,255,255,0.3)" }}>Ashpark Primary School</div>}
          </div>
        </div>
        <div style={{ display:"flex", gap:4, alignItems:"center" }}>
          <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:10, color:"rgba(255,255,255,0.28)", marginRight:2 }}>WEEK</span>
          {WEEKS.map(w => (
            <button key={w.id} className="btn-h" onClick={() => resetAll(w.id, null)}
              style={{ padding:"2px 7px", borderRadius:8, border:`2px solid ${week === w.id ? "#A855F7" : "rgba(255,255,255,0.1)"}`, background:week === w.id ? "#7C3AED" : "rgba(255,255,255,0.05)", color:week === w.id ? "white" : "rgba(255,255,255,0.35)", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:9, lineHeight:1.3, textAlign:"center", boxShadow:week === w.id ? "0 0 12px #7C3AED80" : "none" }}>
              <div>{w.label}</div>
              {!projectorMode && <div style={{ fontSize:7, opacity:0.7 }}>{w.dates}</div>}
            </button>
          ))}
        </div>
      </div>

      {/* ══ MODE TABS ══ */}
      {projectorMode ? (
        <div style={{ flexShrink:0, padding:"3px 10px 2px", display:"flex", justifyContent:"center", gap:4, alignItems:"center", flexWrap:"wrap" }}>
          {[...LESSON_MODES, ...BONUS_MODES].map(m => (
            <ModeBtn key={m.id} m={m} active={mode === m.id} onClick={() => resetAll(null, m.id)} compact />
          ))}
        </div>
      ) : (
        <div style={{ flexShrink:0, padding:"4px 10px 3px", display:"flex", flexDirection:"column", gap:3 }}>
          <div style={{ display:"flex", justifyContent:"center", gap:4, alignItems:"center" }}>
            <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:8, color:"rgba(255,255,255,0.2)", letterSpacing:1, marginRight:2, width:36 }}>DAILY</span>
            {LESSON_MODES.map(m => <ModeBtn key={m.id} m={m} active={mode === m.id} onClick={() => resetAll(null, m.id)} />)}
          </div>
          <div style={{ display:"flex", justifyContent:"center", gap:4, alignItems:"center" }}>
            <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:8, color:"rgba(255,255,255,0.2)", letterSpacing:1, marginRight:2, width:36 }}>BONUS</span>
            {BONUS_MODES.map(m => <ModeBtn key={m.id} m={m} active={mode === m.id} onClick={() => resetAll(null, m.id)} />)}
          </div>
        </div>
      )}

      {/* ══ LI BANNER ══ */}
      {!projectorMode && (
        <div style={{ margin:"2px 10px 2px", borderRadius:8, flexShrink:0, background:"rgba(255,255,255,0.05)", border:"1.5px solid rgba(255,255,255,0.1)", padding:"3px 12px", display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:12, color:"#A855F7", whiteSpace:"nowrap" }}>📌 LI:</span>
          <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, color:"rgba(255,255,255,0.8)" }}>{LI_TEXT[mode]?.(patternSummary)}</span>
        </div>
      )}

      {/* ══ WORD SORT ══ */}
      {mode === "sort" && (
        <div style={{ flex:1, display:"flex", flexDirection:"column", padding:"2px 10px", overflow:"hidden" }}>
          <div style={{ flex:1, display:"flex", flexWrap:"wrap", alignContent:"center", justifyContent:"center", gap:8, padding:10, borderRadius:18, background:"rgba(255,255,255,0.03)", border:"2px solid rgba(255,255,255,0.07)", overflow:"hidden" }}>
            {sortTiles.map((tile, i) => {
              const grp = GROUPS.find(g => g.key === tile.groupKey)!;
              const k = String(i);
              const isRev = !!sortRevealed[k];
              return (
                <div key={k} className="tile"
                  onClick={() => { setSortRevealed(p => ({ ...p, [k]: !p[k] })); if (!isRev) setStats(s => ({ ...s, sorts: s.sorts + 1 })); }}
                  style={{ padding:"8px 18px", borderRadius:14, background:isRev ? `linear-gradient(135deg,${grp.from},${grp.to})` : "rgba(255,255,255,0.09)", border:`2px solid ${isRev ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.15)"}`, boxShadow:isRev ? `0 4px 18px ${grp.glow}` : "none", display:"flex", flexDirection:"column", alignItems:"center", gap:2, minWidth:110 }}>
                  <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:sizes.tileWord, color:"white", textAlign:"center" }}>{tile.word}</span>
                  {isRev && <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9, color:"rgba(255,255,255,0.9)" }}>{grp.emoji} {grp.name}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══ SYLLABLES MODE ══ */}
      {mode === "syllables" && (
        <div style={{ flex:1, display:"flex", gap:8, padding:"2px 10px", overflow:"hidden" }}>
          {GROUPS.map(g => {
            const gd = wd[g.key];
            return (
              <div key={g.key} style={{ flex:1, borderRadius:18, background:`linear-gradient(155deg,${g.from},${g.to})`, display:"flex", flexDirection:"column", overflow:"hidden", boxShadow:`0 6px 30px ${g.glow}` }}>
                <div style={{ padding:"6px 10px", textAlign:"center", borderBottom:"2px solid rgba(255,255,255,0.18)", background:"rgba(0,0,0,0.15)", flexShrink:0 }}>
                  <div style={{ fontFamily:"'Fredoka One',cursive", color:"white", fontSize:16 }}>{g.emoji} {g.name}</div>
                </div>
                <div style={{ flex:1, display:"flex", flexDirection:"column", gap:4, padding:"6px 6px" }}>
                  {gd.words.map((wrd, idx) => {
                    const note = getNote(wrd);
                    const syls = (Array.isArray(note.syllables) && note.syllables.length) ? note.syllables : autoSyllables(wrd);
                    return (
                      <div key={idx} className="wc"
                        onClick={() => { openInfo(wrd, g.key); setStats(s => ({ ...s, claps: s.claps + 1 })); }}
                        style={{ flex:1, borderRadius:11, background:"rgba(255,255,255,0.15)", border:"2px solid rgba(255,255,255,0.26)", padding:"6px 10px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, overflow:"hidden" }}>
                        <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
                          <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:26, color:"white" }}>{wrd}</span>
                          <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12, color:"rgba(255,255,255,0.88)" }}>{syls.join(" - ")}</span>
                        </div>
                        <div style={{ display:"flex", gap:4 }}>
                          <IBtn onClick={e => { e.stopPropagation(); speak(wrd, { rate:0.9 }); }}>🔊</IBtn>
                          <IBtn onClick={e => { e.stopPropagation(); speakSyllables(syls, 0.85); }}>👏</IBtn>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ══ FOCUS MODE ══ */}
      {mode === "focus" && (() => {
        const g = GROUPS.find(x => x.key === focusGroup) || GROUPS[0];
        const gd = wd[g.key];
        const word = gd.words[wordIdx];
        const note = getNote(word);
        const syls = (Array.isArray(note.syllables) && note.syllables.length) ? note.syllables : autoSyllables(word);
        const stem = (note.stems && note.stems.length ? note.stems : defaultStems(word))[0];
        return (
          <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", padding:"2px 10px 0" }}>
            {/* Group tabs */}
            <div style={{ display:"flex", gap:6, justifyContent:"center", padding:"4px 0 3px", flexShrink:0 }}>
              {GROUPS.map(gr => (
                <button key={gr.key} className="btn-h"
                  onClick={() => { setFocusGroup(gr.key as "ss"|"mm"|"gg"); setWordIdx(0); }}
                  style={{ padding:"5px 16px", borderRadius:20, border:`2px solid ${focusGroup === gr.key ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.12)"}`, background:focusGroup === gr.key ? `linear-gradient(135deg,${gr.from},${gr.to})` : "rgba(255,255,255,0.05)", color:"white", fontFamily:"'Fredoka One',cursive", fontSize:14, boxShadow:focusGroup === gr.key ? `0 0 20px ${gr.glow}` : "none" }}>
                  {gr.emoji} {gr.name}
                </button>
              ))}
            </div>
            {/* Main word display */}
            <div key={`focus-${g.key}-${wordIdx}`}
              style={{ flex:1, borderRadius:18, background:`linear-gradient(155deg,${g.from},${g.to})`, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14, padding:"16px 20px", boxShadow:`0 8px 40px ${g.glow}`, animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards`, overflow:"hidden" }}>
              <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13, color:"rgba(255,255,255,0.5)", letterSpacing:3, textTransform:"uppercase" }}>Word {wordIdx + 1} of 5 · {g.emoji} {g.name}</span>
              <HL word={word} hl={gd.hl} size={isBoard ? 110 : 88} calm={calmMode} />
              <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                {syls.map((s, i) => (
                  <span key={i} style={{ fontFamily:"'Fredoka One',cursive", fontSize:isBoard ? 32 : 26, color:"rgba(255,255,255,0.75)" }}>
                    {i > 0 && <span style={{ color:"rgba(255,255,255,0.3)", margin:"0 4px" }}>–</span>}
                    {s}
                  </span>
                ))}
              </div>
              <div style={{ maxWidth:520, width:"100%", padding:"10px 18px", borderRadius:16, background:"rgba(0,0,0,0.22)", border:"2px solid rgba(255,255,255,0.18)", textAlign:"center" }}>
                <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:isBoard ? 17 : 14, color:"rgba(255,255,255,0.9)" }}>✍️ {stem}</span>
              </div>
              <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap", justifyContent:"center" }}>
                <IBtn onClick={goPrev}>◀ Prev</IBtn>
                <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:"white" }}>{wordIdx + 1} / 5</span>
                <IBtn onClick={goNext} col="rgba(255,255,255,0.18)" border="rgba(255,255,255,0.4)">Next ▶</IBtn>
                <IBtn onClick={() => speak(word, { rate:0.85 })}>🔊 Word</IBtn>
                <IBtn onClick={() => speak(word, { rate:0.6 })}>🐢 Slow</IBtn>
                <IBtn onClick={randomWord}>🎲 Random</IBtn>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ══ THREE-COLUMN CARDS (all other modes) ══ */}
      {mode !== "sort" && mode !== "syllables" && mode !== "focus" && (
        <div style={{ flex:1, display:"flex", gap:8, padding:"2px 10px 5px", overflow:"hidden" }}>
          {GROUPS.map(g => {
            const gd = wd[g.key];
            return (
              <div key={g.key} style={{ flex:1, borderRadius:18, background:`linear-gradient(155deg,${g.from},${g.to})`, display:"flex", flexDirection:"column", overflow:"hidden", boxShadow:`0 6px 30px ${g.glow},0 0 0 2px rgba(255,255,255,0.07)`, position:"relative" }}>
                <div style={{ position:"absolute", top:-20, right:-20, width:90, height:90, borderRadius:"50%", background:"rgba(255,255,255,0.06)", pointerEvents:"none" }} />

                {/* Card header */}
                <div style={{ padding:"5px 10px", textAlign:"center", flexShrink:0, borderBottom:"2px solid rgba(255,255,255,0.17)", background:"rgba(0,0,0,0.14)" }}>
                  <div style={{ fontFamily:"'Fredoka One',cursive", color:"white", fontSize:16, textShadow:"0 2px 6px rgba(0,0,0,0.3)" }}>{g.emoji} {g.name}</div>
                  {mode === "test" && (
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, marginTop:3 }}>
                      <button className="btn-h" onClick={e => { e.stopPropagation(); setTestScores(p => ({ ...p, [g.key]: Math.max(0, (p[g.key] ?? 0) - 1) })); }}
                        style={{ width:20, height:20, borderRadius:6, border:"1.5px solid rgba(255,255,255,0.3)", background:"rgba(255,255,255,0.1)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13, lineHeight:1, display:"flex", alignItems:"center", justifyContent:"center" }}>−</button>
                      <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:15, color:"white" }}>{testScores[g.key] ?? 0} / 5</span>
                      <button className="btn-h" onClick={e => { e.stopPropagation(); setTestScores(p => ({ ...p, [g.key]: Math.min(5, (p[g.key] ?? 0) + 1) })); }}
                        style={{ width:20, height:20, borderRadius:6, border:"1.5px solid rgba(255,255,255,0.3)", background:"rgba(255,255,255,0.1)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13, lineHeight:1, display:"flex", alignItems:"center", justifyContent:"center" }}>+</button>
                    </div>
                  )}
                  {mode !== "test" && (
                    <div style={{ marginTop:2, display:"flex", justifyContent:"center", gap:5, flexWrap:"wrap" }}>
                      <Pill>{gd.set}</Pill>
                      <Pill>{gd.pattern}</Pill>
                    </div>
                  )}
                </div>

                {/* ── LOOK (LCWC) ── */}
                {mode === "look" && (
                  <div style={{ flex:1, display:"flex", flexDirection:"column", padding:"4px 5px", gap:3, overflow:"hidden" }}>
                    {gd.words.map((word, idx) => {
                      const rowKey = `${week}_${g.key}_${idx}`;
                      const step = lcwc[rowKey] ?? 0;
                      const note = getNote(word);
                      const isCov = step === 1;
                      const isCheck = step === 2;
                      return (
                        <div key={rowKey} className="wc"
                          onClick={() => setLcwc(p => ({ ...p, [rowKey]: p[rowKey] == null ? 1 : (p[rowKey] + 1) % 3 }))}
                          onDoubleClick={() => openInfo(word, g.key)}
                          style={{ flex:1, display:"flex", alignItems:"center", borderRadius:11, position:"relative", overflow:"hidden", background:isCov ? "rgba(0,0,0,0.42)" : "rgba(255,255,255,0.17)", border:`2px solid ${isCheck ? "rgba(134,239,172,0.8)" : isCov ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.3)"}`, padding:"0 8px", gap:8,
                            borderBottom: projectorMode && !isCov ? "2px dashed rgba(255,255,255,0.2)" : undefined }}>
                          <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:12, color:isCov ? "rgba(255,255,255,0.2)" : g.num, minWidth:16 }}>{idx + 1}</span>
                          <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", gap:1, overflow:"hidden" }}>
                            <div style={{ display:"flex", alignItems:"center", justifyContent:isCov ? "center" : "space-between", gap:6 }}>
                              <div>
                                {isCov
                                  ? <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:sizes.wordHL, color:"rgba(255,255,255,0.85)", letterSpacing:2 }}>{maskWord(word, gd.hl, revealStyle)}</span>
                                  : <HL word={word} hl={gd.hl} size={sizes.wordHL} calm={calmMode} />
                                }
                              </div>
                              {!isCov && (
                                <div style={{ display:"flex", gap:4, flexShrink:0 }}>
                                  <button className="btn-h" onClick={e => { e.stopPropagation(); speak(word, { rate:0.9 }); }} style={{ padding:"2px 7px", borderRadius:999, border:"1.5px solid rgba(255,255,255,0.2)", background:"rgba(255,255,255,0.09)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>🔊</button>
                                  <button className="btn-h" onClick={e => { e.stopPropagation(); openInfo(word, g.key); }} style={{ padding:"2px 7px", borderRadius:999, border:"1.5px solid rgba(255,255,255,0.2)", background:"rgba(255,255,255,0.09)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>ℹ️</button>
                                </div>
                              )}
                            </div>
                            {note.meaning && !isCov && <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:9, color:"rgba(255,255,255,0.7)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>💡 {note.meaning}</div>}
                          </div>
                          <span style={{ position:"absolute", bottom:2, right:6, fontFamily:"'Nunito',sans-serif", fontSize:7, fontWeight:800, color:"rgba(255,255,255,0.22)" }}>
                            {step === 0 ? "tap: cover" : step === 1 ? "tap: check" : "tap: show"} · dbl: info
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ── SENTENCE ── */}
                {mode === "sentence" && (
                  <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                    <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"rgba(255,255,255,0.14)", border:"2px solid rgba(255,255,255,0.26)", padding:"8px 8px", gap:8, overflow:"hidden" }}>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:"rgba(255,255,255,0.5)", letterSpacing:2, textTransform:"uppercase" }}>Word {wordIdx + 1} of 5</div>
                      <div key={`${g.key}-s-${wordIdx}`} style={{ animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards`, display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                        <HL word={gd.words[wordIdx]} hl={gd.hl} size={sizes.sentHL} calm={calmMode} />
                      </div>
                      {(() => {
                        const note = getNote(gd.words[wordIdx]);
                        const stems = (note.stems && note.stems.length ? note.stems : defaultStems(gd.words[wordIdx])).slice(0, 3);
                        return (
                          <div style={{ width:"94%", display:"flex", flexDirection:"column", gap:4 }}>
                            {stems.map((s, i) => (
                              <div key={i} style={{ padding:"5px 9px", borderRadius:10, background:"rgba(255,255,255,0.09)", border:"2px solid rgba(255,255,255,0.15)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:projectorMode ? 13 : 10, color:"rgba(255,255,255,0.88)" }}>✍️ {s}</div>
                            ))}
                          </div>
                        );
                      })()}
                      <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                        <IBtn onClick={() => speak(gd.words[wordIdx], { rate:0.85 })}>🔊 Say</IBtn>
                        <IBtn onClick={() => openInfo(gd.words[wordIdx], g.key)}>ℹ️ Info</IBtn>
                        <IBtn onClick={() => setStats(s => ({ ...s, sentences: s.sentences + 1 }))} col="rgba(16,185,129,0.15)" border="rgba(16,185,129,0.35)" fg="#A7F3D0">✅ Done</IBtn>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── DICTATION ── */}
                {mode === "dictation" && (
                  <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                    <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"rgba(255,255,255,0.14)", border:"2px solid rgba(255,255,255,0.26)", padding:"10px 8px", gap:10, overflow:"hidden" }}>
                      {/* Level selector */}
                      <div style={{ display:"flex", gap:5 }}>
                        {DICT_LEVELS.map(lv => (
                          <button key={lv.id} className="btn-h"
                            onClick={() => setDictLevel(lv.id as 0|1|2)}
                            style={{ padding:"3px 9px", borderRadius:20, border:`2px solid ${dictLevel === lv.id ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.15)"}`, background:dictLevel === lv.id ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.05)", color:dictLevel === lv.id ? "white" : "rgba(255,255,255,0.4)", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>
                            {lv.label}
                          </button>
                        ))}
                      </div>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9, color:"rgba(255,255,255,0.5)", letterSpacing:2, textTransform:"uppercase" }}>🎤 Dictation Sentence</div>
                      {dictRev[g.key]
                        ? <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:projectorMode ? (isBoard ? 24 : 20) : (isBoard ? 22 : 19), color:"white", textAlign:"center", lineHeight:1.45, animation:calmMode ? "none" : "popIn 0.35s ease forwards" }}>
                            {gd.dictation[DICT_LEVELS[dictLevel].key]}
                          </span>
                        : <div style={{ display:"flex", flexDirection:"column", gap:8, alignItems:"center", width:"80%" }}>
                            {[90, 70, 50].map((w, i) => (
                              <div key={i} style={{ width:`${w}%`, height:4, borderRadius:4, background:"rgba(255,255,255,0.16)", animation:calmMode ? "none" : `shimmer 2s ease ${i * 0.3}s infinite` }} />
                            ))}
                          </div>
                      }
                      <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                        <IBtn onClick={() => speak(gd.dictation[DICT_LEVELS[dictLevel].key], { rate:0.9 })}>🔊 Read</IBtn>
                        <IBtn onClick={() => speak(gd.dictation[DICT_LEVELS[dictLevel].key], { rate:0.62 })}>🐢 Slow</IBtn>
                        <IBtn onClick={() => setDictRev(p => ({ ...p, [g.key]: !p[g.key] }))} col={dictRev[g.key] ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.92)"} fg={dictRev[g.key] ? "rgba(255,255,255,0.65)" : g.from} border="transparent">
                          {dictRev[g.key] ? "🙈 Hide" : "✅ Reveal"}
                        </IBtn>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TEST ── */}
                {mode === "test" && (
                  <div style={{ flex:1, display:"flex", flexDirection:"column", padding:"4px 5px", gap:3, overflow:"hidden" }}>
                    {gd.words.map((word, idx) => {
                      const k = `${g.key}_${idx}`;
                      const isRev = !!testRev[k];
                      return (
                        <div key={k} className="wc"
                          onClick={() => { setTestRev(p => ({ ...p, [k]: !p[k] })); if (!isRev) setStats(s => ({ ...s, tests: s.tests + 1 })); }}
                          style={{ flex:1, display:"flex", alignItems:"center", gap:8, borderRadius:11, padding:"0 10px", background:isRev ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)", border:`2px solid ${isRev ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.14)"}`, boxShadow:isRev ? "0 3px 14px rgba(0,0,0,0.3)" : "none" }}>
                          <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:g.num, minWidth:26 }}>{idx + 1}.</span>
                          {isRev
                            ? <div style={{ animation:calmMode ? "none" : "revealRow 0.3s ease forwards" }}><HL word={word} hl={gd.hl} size={sizes.wordHL} calm={calmMode} /></div>
                            : <div style={{ flex:1, display:"flex", alignItems:"center", gap:6 }}>
                                <div style={{ flex:1, height:3, borderRadius:3, background:"rgba(255,255,255,0.16)", marginTop:4 }} />
                                <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:8, fontWeight:800, color:"rgba(255,255,255,0.22)" }}>tap to reveal</span>
                              </div>
                          }
                          <button className="btn-h" onClick={e => { e.stopPropagation(); speak(word, { rate:0.85 }); }} style={{ padding:"3px 8px", borderRadius:10, border:"2px solid rgba(255,255,255,0.14)", background:"rgba(255,255,255,0.06)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>🔊</button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ── BUILD THE WORD ── */}
                {mode === "build" && (
                  <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                    <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"rgba(255,255,255,0.14)", border:"2px solid rgba(255,255,255,0.26)", padding:"10px 8px", gap:10, overflow:"hidden" }}>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:"rgba(255,255,255,0.5)", letterSpacing:2, textTransform:"uppercase" }}>Word {wordIdx + 1} of 5</div>
                      <div key={`${g.key}-b-${wordIdx}`} style={{ animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards`, display:"flex", alignItems:"center", justifyContent:"center", minHeight:60 }}>
                        {buildRev[`${g.key}_${wordIdx}`]
                          ? <div style={{ animation:calmMode ? "none" : "popIn 0.3s ease forwards" }}><HL word={gd.words[wordIdx]} hl={gd.hl} size={isBoard ? 48 : 42} calm={calmMode} /></div>
                          : <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:isBoard ? 40 : 36, color:"white", letterSpacing:3, textAlign:"center" }}>{makeGap(gd.words[wordIdx], gd.hl)}</span>
                        }
                      </div>
                      <div style={{ padding:"4px 12px", borderRadius:20, background:"rgba(0,0,0,0.2)", border:"2px dashed rgba(255,255,255,0.2)" }}>
                        <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:"rgba(255,255,255,0.88)", fontStyle:"italic" }}>🧩 Fill in the missing letters!</span>
                      </div>
                      <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                        <IBtn onClick={() => setBuildRev(p => ({ ...p, [`${g.key}_${wordIdx}`]: !p[`${g.key}_${wordIdx}`] }))} col={buildRev[`${g.key}_${wordIdx}`] ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.92)"} fg={buildRev[`${g.key}_${wordIdx}`] ? "rgba(255,255,255,0.65)" : g.from} border="transparent">
                          {buildRev[`${g.key}_${wordIdx}`] ? "🙈 Hide" : "✅ Reveal"}
                        </IBtn>
                        <IBtn onClick={() => speak(gd.words[wordIdx], { rate:0.85 })}>🔊 Say</IBtn>
                        <IBtn onClick={() => openInfo(gd.words[wordIdx], g.key)}>ℹ️ Info</IBtn>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── SPOT THE MISTAKE ── */}
                {mode === "spot" && (
                  <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                    <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"rgba(255,255,255,0.14)", border:"2px solid rgba(255,255,255,0.26)", padding:"10px 8px", gap:10, overflow:"hidden" }}>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:"rgba(255,255,255,0.5)", letterSpacing:2, textTransform:"uppercase" }}>Word {wordIdx + 1} · Spot the mistake!</div>
                      <div key={`${g.key}-sp-${wordIdx}`} style={{ animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards`, display:"flex", flexDirection:"column", alignItems:"center", gap:7 }}>
                        <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:isBoard ? 40 : 36, color:"#FCA5A5", textDecoration:"line-through", textDecorationColor:"#EF4444", textDecorationThickness:3, textAlign:"center" }}>{gd.mistakes[wordIdx]}</span>
                        {spotRev[`${g.key}_${wordIdx}`] && (
                          <div style={{ animation:calmMode ? "none" : "popIn 0.3s ease forwards", display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                            <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:"#86EFAC" }}>✅ Correct spelling:</span>
                            <HL word={gd.words[wordIdx]} hl={gd.hl} size={isBoard ? 44 : 40} calm={calmMode} />
                          </div>
                        )}
                      </div>
                      <div style={{ padding:"4px 10px", borderRadius:20, background:"rgba(0,0,0,0.2)", border:"2px dashed rgba(255,255,255,0.2)" }}>
                        <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:"rgba(255,255,255,0.88)", fontStyle:"italic" }}>🔍 Write the correct spelling in your jotter!</span>
                      </div>
                      <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                        <IBtn onClick={() => { const k = `${g.key}_${wordIdx}`; const was = !!spotRev[k]; setSpotRev(p => ({ ...p, [k]: !p[k] })); if (!was) setStats(s => ({ ...s, mistakesFixed: s.mistakesFixed + 1 })); }} col={spotRev[`${g.key}_${wordIdx}`] ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.92)"} fg={spotRev[`${g.key}_${wordIdx}`] ? "rgba(255,255,255,0.65)" : g.from} border="transparent">
                          {spotRev[`${g.key}_${wordIdx}`] ? "🙈 Hide" : "✅ Reveal"}
                        </IBtn>
                        <IBtn onClick={() => speak(gd.words[wordIdx], { rate:0.85 })}>🔊 Say</IBtn>
                        <IBtn onClick={() => openInfo(gd.words[wordIdx], g.key)}>ℹ️ Info</IBtn>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── JUMBLE ── */}
                {mode === "jumble" && (
                  <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                    <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"rgba(255,255,255,0.14)", border:"2px solid rgba(255,255,255,0.26)", padding:"10px 8px", gap:10, overflow:"hidden" }}>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:"rgba(255,255,255,0.5)", letterSpacing:2, textTransform:"uppercase" }}>Word {wordIdx + 1} · Unscramble!</div>
                      <div key={`${g.key}-j-${wordIdx}`} style={{ animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards`, display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                        {jumbleRev[`${g.key}_${wordIdx}`]
                          ? <div style={{ animation:calmMode ? "none" : "popIn 0.3s ease forwards" }}><HL word={gd.words[wordIdx]} hl={gd.hl} size={isBoard ? 46 : 40} calm={calmMode} /></div>
                          : <div style={{ display:"flex", gap:5, flexWrap:"wrap", justifyContent:"center" }}>
                              {seededShuffle(gd.words[wordIdx], week).map((letter, li) => (
                                <span key={li} style={{ fontFamily:"'Fredoka One',cursive", fontSize:isBoard ? 38 : 32, color:"white", background:"rgba(255,255,255,0.14)", border:"2px solid rgba(255,255,255,0.28)", borderRadius:10, width:isBoard ? 48 : 42, height:isBoard ? 54 : 48, display:"flex", alignItems:"center", justifyContent:"center" }}>{letter}</span>
                              ))}
                            </div>
                        }
                      </div>
                      <div style={{ padding:"4px 10px", borderRadius:20, background:"rgba(0,0,0,0.2)", border:"2px dashed rgba(255,255,255,0.2)" }}>
                        <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:"rgba(255,255,255,0.88)", fontStyle:"italic" }}>🔤 Can you unscramble the letters? Write it in your jotter!</span>
                      </div>
                      <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                        <IBtn onClick={() => setJumbleRev(p => ({ ...p, [`${g.key}_${wordIdx}`]: !p[`${g.key}_${wordIdx}`] }))} col={jumbleRev[`${g.key}_${wordIdx}`] ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.92)"} fg={jumbleRev[`${g.key}_${wordIdx}`] ? "rgba(255,255,255,0.65)" : g.from} border="transparent">
                          {jumbleRev[`${g.key}_${wordIdx}`] ? "🙈 Hide" : "✅ Reveal"}
                        </IBtn>
                        <IBtn onClick={() => speak(gd.words[wordIdx], { rate:0.85 })}>🔊 Say</IBtn>
                        <IBtn onClick={() => openInfo(gd.words[wordIdx], g.key)}>ℹ️ Info</IBtn>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}

      {/* ══ FOOTER ══ */}
      <div style={{ padding:"3px 10px 5px", display:"flex", alignItems:"center", justifyContent:"center", gap:8, flexShrink:0, borderTop:"1.5px solid rgba(255,255,255,0.06)" }}>
        {mode === "look" && !projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"rgba(255,255,255,0.25)" }}>LCWC: tap = cover → check → show again · double-tap = word info</span>}
        {mode === "focus" && !projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"rgba(255,255,255,0.25)" }}>🔦 One word at a time — tabs to switch group · ◀ ▶ to navigate · 🔊 to hear</span>}
        {(mode === "sentence" || mode === "build" || mode === "spot" || mode === "jumble") && (<>
          {!projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"rgba(255,255,255,0.25)" }}>
            {mode === "sentence" ? "✍️ Use a scaffold stem" : mode === "build" ? "🧩 Fill the gap then reveal" : mode === "spot" ? "🔍 Fix the spelling then reveal" : "🔤 Unscramble then reveal"}
          </span>}
          <IBtn onClick={goPrev} col="rgba(255,255,255,0.07)" border="rgba(255,255,255,0.14)">◀ Prev</IBtn>
          <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:16, color:"white" }}>{wordIdx + 1} / 5</span>
          <IBtn onClick={goNext} col="rgba(167,139,250,0.16)" border="rgba(167,139,250,0.4)" fg="#E9D5FF">Next ▶</IBtn>
          <IBtn onClick={randomWord} col="rgba(255,255,255,0.05)">🎲 Random</IBtn>
        </>)}
        {mode === "dictation" && !projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"rgba(255,255,255,0.25)" }}>🎤 Pick a level · Read or Slow · reveal each group to check</span>}
        {mode === "test" && (<>
          {!projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"rgba(255,255,255,0.25)" }}>🎤 Say each word · pupils write · tap rows to reveal · use +/− to score</span>}
          <IBtn onClick={() => { const r: Record<string, boolean> = {}; GROUPS.forEach(grp => wd[grp.key].words.forEach((_, i) => { r[`${grp.key}_${i}`] = true; })); setTestRev(r); }}>✅ Reveal All</IBtn>
          <IBtn onClick={() => { setTestRev({}); setTestScores({ ss:0, mm:0, gg:0 }); }} col="rgba(239,68,68,0.1)" border="rgba(239,68,68,0.35)" fg="#FCA5A5">🔄 Reset</IBtn>
        </>)}
        {mode === "sort" && (<>
          {!projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"rgba(255,255,255,0.25)" }}>🔀 Tap tiles to reveal group</span>}
          <IBtn onClick={() => { setSortRevealed({}); setSortSeed(s => s + 1); }} col="rgba(132,204,22,0.12)" border="rgba(132,204,22,0.4)" fg="#BEF264">🔀 Shuffle</IBtn>
          <IBtn onClick={() => { const r: Record<string, boolean> = {}; sortTiles.forEach((_, i) => { r[String(i)] = true; }); setSortRevealed(r); }}>✅ Reveal All</IBtn>
          <IBtn onClick={() => setSortRevealed({})} col="rgba(239,68,68,0.1)" border="rgba(239,68,68,0.35)" fg="#FCA5A5">🔄 Reset</IBtn>
        </>)}
        {mode === "syllables" && !projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"rgba(255,255,255,0.25)" }}>👏 Tap a word row for full info · use buttons to speak word or syllables</span>}
      </div>

      {/* ══ SETTINGS MODAL ══ */}
      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="⚙️ Settings">
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:10 }}>
          {[
            { title:"Display", content:(
              <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                <IBtn onClick={() => setUiMode("board")} col={uiMode === "board" ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.06)"}>🖥️ Board</IBtn>
                <IBtn onClick={() => setUiMode("ipad")} col={uiMode === "ipad" ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.06)"}>📱 iPad</IBtn>
                <IBtn onClick={() => setCalmMode(v => !v)} col={calmMode ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.06)"}>😌 Calm mode</IBtn>
              </div>
            )},
            { title:"Voice (Speech)", content:(
              <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                {sortedVoices.length === 0
                  ? <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, color:"rgba(255,255,255,0.5)", fontSize:12 }}>No English voices loaded yet…</div>
                  : <div style={{ display:"flex", flexDirection:"column", gap:4, maxHeight:180, overflowY:"auto" }}>
                      {sortedVoices.map(v => {
                        const isBrit = v.lang.startsWith("en-GB");
                        const isActive = activeVoice?.name === v.name;
                        return (
                          <button key={v.name} className="btn-h"
                            onClick={() => { setSelectedVoiceName(v.name); localStorage.setItem("sw_voice", v.name); speak("Hello, let's practise our spelling.", { rate:0.9 }); }}
                            style={{ padding:"5px 10px", borderRadius:10, border:`2px solid ${isActive ? (isBrit ? "#22C55E" : "#A855F7") : "rgba(255,255,255,0.1)"}`, background:isActive ? (isBrit ? "rgba(34,197,94,0.15)" : "rgba(168,85,247,0.15)") : "rgba(255,255,255,0.05)", color:isActive ? "white" : "rgba(255,255,255,0.55)", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, textAlign:"left", display:"flex", alignItems:"center", gap:6 }}>
                            {voiceFlag(v.lang)} {v.name}
                            <span style={{ fontSize:9, opacity:0.6, marginLeft:"auto" }}>{v.lang}</span>
                            {isActive && <span style={{ fontSize:9, color:isBrit ? "#86EFAC" : "#C4B5FD" }}>✓ {isBrit ? "British" : "Active"}</span>}
                          </button>
                        );
                      })}
                    </div>
                }
                <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:10, color:"rgba(255,255,255,0.4)", lineHeight:1.5 }}>
                  💡 No British voice? <strong style={{ color:"rgba(255,255,255,0.6)" }}>Windows:</strong> Settings → Time &amp; Language → Speech → Add a voice → search "English (United Kingdom)". <strong style={{ color:"rgba(255,255,255,0.6)" }}>Mac:</strong> System Settings → Accessibility → Spoken Content → System Voice → Manage → choose <em>Fiona</em> or Siri (British).
                </div>
              </div>
            )},
            { title:"Accessibility", content:(
              <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                <IBtn onClick={() => setFontMode("default")} col={fontMode === "default" ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.06)"}>Aa Default</IBtn>
                <IBtn onClick={() => setFontMode("hyper")} col={fontMode === "hyper" ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.06)"}>Aa Hyperlegible</IBtn>
              </div>
            )},
            { title:"Cover style (Look mode)", content:(
              <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                {REVEAL_STYLES.map(r => <IBtn key={r.id} onClick={() => setRevealStyle(r.id)} col={revealStyle === r.id ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.06)"}>{r.label}</IBtn>)}
              </div>
            )},
            { title:"Teacher tools", content:(
              <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                <IBtn onClick={() => setTeacherMode(v => !v)} col={teacherMode ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.06)"}>🧑‍🏫 {teacherMode ? "Teacher: ON" : "Teacher: OFF"}</IBtn>
                <IBtn onClick={() => openPrint(week, wd, notes)} col="rgba(255,255,255,0.07)">🖨️ Print / PDF</IBtn>
              </div>
            )},
            { title:"Reset", content:(
              <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                <IBtn onClick={() => setStats({ sentences:0, mistakesFixed:0, tests:0, sorts:0, claps:0 })} col="rgba(239,68,68,0.1)" border="rgba(239,68,68,0.35)" fg="#FCA5A5">🔄 Reset counters</IBtn>
              </div>
            )},
          ].map(({ title, content }) => (
            <div key={title} style={{ borderRadius:13, background:"rgba(255,255,255,0.05)", border:"1.5px solid rgba(255,255,255,0.11)", padding:11, display:"flex", flexDirection:"column", gap:9 }}>
              <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, color:"white", fontSize:12 }}>{title}</div>
              {content}
            </div>
          ))}
        </div>
      </Modal>

      {/* ══ WORD INFO MODAL ══ */}
      <Modal open={infoOpen} onClose={() => setInfoOpen(false)} title={infoWord ? `Word Info: ${infoWord}` : "Word Info"}>
        {infoWord && (() => {
          const g = GROUPS.find(x => x.key === infoGroupKey) || GROUPS[0];
          const gd = wd[infoGroupKey || g.key];
          const note = getNote(infoWord);
          const syls = (Array.isArray(note.syllables) && note.syllables.length) ? note.syllables : autoSyllables(infoWord);
          const stems = (note.stems && note.stems.length ? note.stems : defaultStems(infoWord)).slice(0, 3);
          const inputStyle: React.CSSProperties = { width:"100%", padding:"8px 10px", borderRadius:10, border:"2px solid rgba(255,255,255,0.13)", background:"rgba(0,0,0,0.2)", color:"white", fontFamily:"inherit", fontWeight:700, fontSize:12 };

          return (
            <div style={{ display:"grid", gridTemplateColumns:"minmax(160px,1fr) 2fr", gap:12 }}>
              <div style={{ display:"flex", flexDirection:"column", gap:9, alignItems:"center" }}>
                <HL word={infoWord} hl={gd.hl} size={52} />
                <div style={{ display:"flex", gap:7, flexWrap:"wrap", justifyContent:"center" }}>
                  <IBtn onClick={() => speak(infoWord, { rate:0.85 })}>🔊 Word</IBtn>
                  <IBtn onClick={() => speakSyllables(syls, 0.85)}>👏 Syllables</IBtn>
                </div>
                <div style={{ display:"flex", gap:5, flexWrap:"wrap", justifyContent:"center" }}>
                  <Pill>🔤 {gd.pattern}</Pill>
                  <Pill>👏 {syls.join("-")}</Pill>
                </div>
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:9 }}>
                {[
                  { title:"Meaning", content:teacherMode
                    ? <>
                        <input value={note.meaning || ""} onChange={e => setNote(infoWord, { meaning:e.target.value })} placeholder="Child-friendly meaning (one line)" style={inputStyle} />
                        <div style={{ display:"flex", gap:7, marginTop:5 }}>
                          <input value={note.synonym || ""} onChange={e => setNote(infoWord, { synonym:e.target.value })} placeholder="Synonym" style={{ ...inputStyle, flex:1 }} />
                          <input value={note.phrase || ""} onChange={e => setNote(infoWord, { phrase:e.target.value })} placeholder="Phrase" style={{ ...inputStyle, flex:1 }} />
                        </div>
                      </>
                    : <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, color:"rgba(255,255,255,0.8)", fontSize:12, lineHeight:1.4 }}>
                        {note.meaning ? `💡 ${note.meaning}` : "(No meaning added yet)"}
                        {note.synonym && <div style={{ marginTop:4 }}>🔁 {note.synonym}</div>}
                        {note.phrase && <div style={{ marginTop:4 }}>📝 {note.phrase}</div>}
                      </div>
                  },
                  { title:"Trap / Tip", content:teacherMode
                    ? <input value={note.trap || ""} onChange={e => setNote(infoWord, { trap:e.target.value })} placeholder="Common spelling trap or tip" style={inputStyle} />
                    : <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, color:"rgba(255,255,255,0.8)", fontSize:12 }}>{note.trap ? `⚠️ ${note.trap}` : "(No trap/tip added yet)"}</div>
                  },
                  { title:"Syllables", content:teacherMode
                    ? <input value={syls.join("-")} onChange={e => setNote(infoWord, { syllables:e.target.value.split("-").map(x => x.trim()).filter(Boolean) })} placeholder="e.g. ad-ven-ture" style={inputStyle} />
                    : <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:"white" }}>{syls.join(" – ")}</div>
                  },
                  { title:"Sentence stems", content:teacherMode
                    ? <textarea value={stems.join("\n")} onChange={e => setNote(infoWord, { stems:e.target.value.split("\n").map(x => x.trim()).filter(Boolean) })} rows={3} placeholder="One stem per line" style={{ ...inputStyle, resize:"vertical" }} />
                    : <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                        {stems.map((s, i) => (
                          <div key={i} style={{ padding:"5px 9px", borderRadius:9, background:"rgba(255,255,255,0.07)", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, color:"rgba(255,255,255,0.86)" }}>✍️ {s}</div>
                        ))}
                      </div>
                  },
                ].map(({ title, content }) => (
                  <div key={title} style={{ borderRadius:12, background:"rgba(255,255,255,0.05)", border:"1.5px solid rgba(255,255,255,0.1)", padding:10, display:"flex", flexDirection:"column", gap:7 }}>
                    <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, color:"white", fontSize:11 }}>{title}</div>
                    {content}
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
