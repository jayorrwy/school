import { useState, useMemo, useEffect, useRef } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useHubSettings } from "@/modules/hub-settings/context";
import { emitEconomyEvent } from "@/modules/economy/api";
import { useSpellingWallData } from "./spelling-wall/index";
import { getGroupPalette } from "./spelling-wall/constants";
import { autoIncorrectForm as _autoIncorrectForm } from "./spelling-wall/utils";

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
  { key:"ss", name:"Super Spellers", emoji:"⭐", from:"#F472B6", to:"#EC4899", light:"#FDF2F8", dark:"#831843", glow:"#F472B640", num:"#EC4899" },
  { key:"mm", name:"Masterminds",   emoji:"🧠", from:"#38BDF8", to:"#0EA5E9", light:"#F0F9FF", dark:"#0C4A6E", glow:"#38BDF840", num:"#0EA5E9" },
  { key:"gg", name:"Genius Gems",   emoji:"💎", from:"#FBBF24", to:"#F59E0B", light:"#FFFBEB", dark:"#78350F", glow:"#FBBF2440", num:"#F59E0B" },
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

function defaultStems(word: string): string[] {
  const w = word.toLowerCase();
  return WORD_STEMS[w] || [
    `I can use the word '${word}' in a sentence: ________.`,
    `${word.charAt(0).toUpperCase() + word.slice(1)} means ________.`,
    `I know that ${word} is ________.`,
  ];
}

// ─────────────────────────────────────────────────────────────────
// API DATA ADAPTER (converts SwWord[] into the legacy gd shape)
// ─────────────────────────────────────────────────────────────────
type GdShape = {
  set: string; pattern: string; hl: string | string[] | null;
  words: string[]; mistakes: string[];
  dictation: { quick: string; standard: string; challenge: string };
};

function makeGd(words: { word: string; focusPattern: string; hlPattern: string | null; incorrectForm: string | null; dictationSentence: string | null }[]): GdShape {
  if (!words || words.length === 0) return { set: "", pattern: "–", hl: null, words: [], mistakes: [], dictation: { quick: "–", standard: "–", challenge: "–" } };
  const pattern = words[0].focusPattern || "–";
  const hlRaw = words[0].hlPattern;
  const hl: string | string[] | null = hlRaw ? (hlRaw.includes(",") ? hlRaw.split(",").map(s => s.trim()) : hlRaw) : null;
  const sent = words[0].dictationSentence || "Teacher: dictate a sentence using this week's words.";
  return {
    set: pattern,
    pattern,
    hl,
    words: words.map(w => w.word),
    mistakes: words.map(w => w.incorrectForm || _autoIncorrectForm(w.word)),
    dictation: { quick: sent, standard: sent, challenge: sent },
  };
}

function openPrint(week: number, wd: Record<string, { words: string[]; dictation: { quick: string; standard: string; challenge: string } }>, notes: Record<string, { meaning?: string; trap?: string }>, groups: typeof GROUPS) {
  const date = todayLabel();
  const rows = groups.flatMap(g => (wd[g.key]?.words ?? []).map(w => {
    const n = notes[w.toLowerCase()] || {};
    return `<tr><td>${g.name}</td><td><b>${w}</b></td><td>${n.meaning || ""}</td><td>${n.trap || ""}</td></tr>`;
  })).join("");
  const dict = groups.map(g => `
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
function Pill({ children, col = "#F3F4F6", fg = "#374151", border = "#E5E7EB" }: { children: React.ReactNode; col?: string; fg?: string; border?: string }) {
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, background:col, padding:"3px 9px", borderRadius:999, fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:10, color:fg, whiteSpace:"nowrap", border:`1px solid ${border}` }}>
      {children}
    </span>
  );
}

function IBtn({ children, onClick, col = "white", border = "#E5E7EB", fg = "#374151" }: {
  children: React.ReactNode; onClick?: React.MouseEventHandler; col?: string; border?: string; fg?: string;
}) {
  return (
    <button className="btn-h" onClick={onClick} style={{ padding:"5px 11px", borderRadius:12, border:`2px solid ${border}`, background:col, color:fg, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, cursor:"pointer", flexShrink:0, boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}>
      {children}
    </button>
  );
}

function ModeBtn({ m, active, onClick, compact }: { m: { id: string; label: string; sub: string; col: string }; active: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <button className="btn-h" onClick={onClick} style={{ padding:"4px 10px", borderRadius:40, border:`2px solid ${active ? m.col : "#E5E7EB"}`, background:active ? m.col : "white", color:active ? "white" : "#6B7280", fontFamily:"'Fredoka One',cursive", fontSize:12, display:"flex", flexDirection:"column", alignItems:"center", boxShadow:active ? `0 2px 12px ${m.col}55` : "0 1px 3px rgba(0,0,0,0.06)", cursor:"pointer", gap:compact ? 0 : 1 }}>
      {m.label}
      {!compact && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:700, opacity: active ? 0.85 : 0.65 }}>{m.sub}</span>}
    </button>
  );
}

function HL({ word, hl, size = 46, calm = false, fg = "white", hlColor }: { word: string; hl: string | string[] | null; size?: number; calm?: boolean; fg?: string; hlColor?: string }) {
  // fg="white" = dark bg (pupil/focus) — yellow highlight; fg=g.dark = light bg (teacher board) — colored underline
  const resolvedHl = hlColor ?? (fg === "white" ? "#FDE047" : "#F59E0B");
  const base: React.CSSProperties = { fontFamily:"'Fredoka One',cursive", fontSize:size, lineHeight:1.1, color:fg };
  if (!hl) return <span style={base}>{word}</span>;
  const pats = Array.isArray(hl) ? hl : [hl];
  const lw = String(word).toLowerCase();
  for (const p of pats) {
    const pat = String(p).toLowerCase();
    const idx = lw.indexOf(pat);
    if (idx !== -1) return (
      <span style={base}>
        {word.slice(0, idx)}
        <span style={{ color: fg === "white" ? resolvedHl : fg, textDecoration:"underline", textDecorationColor:resolvedHl, textDecorationThickness:calm ? 3 : 4, textUnderlineOffset:calm ? 4 : 5 }}>{word.slice(idx, idx + pat.length)}</span>
        {word.slice(idx + pat.length)}
      </span>
    );
  }
  return <span style={base}>{word}</span>;
}

function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:9999, padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ width:"min(920px,96vw)", borderRadius:20, background:"white", border:"1px solid #E5E7EB", boxShadow:"0 20px 60px rgba(0,0,0,0.18)", overflow:"auto", maxHeight:"90vh" }}>
        <div style={{ padding:"10px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", borderBottom:"1.5px solid #F3F4F6", position:"sticky", top:0, background:"white", zIndex:1 }}>
          <div style={{ fontFamily:"'Fredoka One',cursive", color:"#1E1B4B", fontSize:17 }}>{title}</div>
          <button className="btn-h" onClick={onClose} style={{ padding:"5px 10px", borderRadius:12, border:"2px solid #E5E7EB", background:"#F9FAFB", color:"#374151", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12 }}>✕ Close</button>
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
  const { schoolName, classYear } = useHubSettings();

  // ── TEACHER STATE ──────────────────────────────────────────────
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
  const [focusGroup, setFocusGroup] = useState<string>("ss");
  const [dictLevel, setDictLevel] = useState<0|1|2>(0);

  const [lcwc, setLcwc]             = useState<Record<string, number>>({});
  const [dictRev, setDictRev]       = useState<Record<string, boolean>>({});
  const [buildRev, setBuildRev]     = useState<Record<string, boolean>>({});
  const [spotRev, setSpotRev]       = useState<Record<string, boolean>>({});
  const [testRev, setTestRev]       = useState<Record<string, boolean>>({});
  const [testScores, setTestScores] = useState<Record<string, number>>({});
  const [jumbleRev, setJumbleRev]   = useState<Record<string, boolean>>({});
  const [sortRevealed, setSortRevealed] = useState<Record<string, boolean>>({});
  const [sortSeed, setSortSeed]     = useState(0);

  const [notes, setNotes] = useState<Record<string, { meaning?: string; trap?: string; synonym?: string; phrase?: string; syllables?: string[]; stems?: string[] }>>({});

  const [infoOpen, setInfoOpen]         = useState(false);
  const [infoWord, setInfoWord]         = useState<string | null>(null);
  const [infoGroupKey, setInfoGroupKey] = useState<string | null>(null);

  const [stats, setStats] = useState({ sentences:0, mistakesFixed:0, tests:0, sorts:0, claps:0 });

  const [voices, setVoices]                   = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>(() => localStorage.getItem("sw_voice") || "");

  // ── PUPIL MODE STATE ───────────────────────────────────────────
  const [pupilMode, setPupilMode]         = useState(false);
  const [pupilGroup, setPupilGroup]       = useState<string|null>(null);
  const [pupilActivity, setPupilActivity] = useState<string|null>(null);
  const [pupilStars, setPupilStars]       = useState<Record<number,"got"|"retry"|null>>({});
  const [pupilComplete, setPupilComplete] = useState(false);
  const rewardSentRef = useRef<string | null>(null);

  // LCWC pupil
  const [lcwcPWordIdx, setLcwcPWordIdx] = useState(0);
  const [lcwcPStep, setLcwcPStep]       = useState<"look"|"cover"|"check">("look");

  // Jumble pupil
  const [jumblePWordIdx, setJumblePWordIdx] = useState(0);
  const [jumbleTapOrder, setJumbleTapOrder] = useState<number[]>([]);
  const [jumbleTapped, setJumbleTapped]     = useState<boolean[]>([]);
  const [jumbleResult, setJumbleResult]     = useState<"correct"|"wrong"|null>(null);
  const [jumbleGaveUp, setJumbleGaveUp]     = useState(false);
  const [jumbleShakeKey, setJumbleShakeKey] = useState(0);

  // Spot It pupil
  const [spotPWordIdx, setSpotPWordIdx] = useState(0);
  const [spotPChoice, setSpotPChoice]   = useState<"correct"|"wrong"|null>(null);

  // Build It pupil
  const [buildPWordIdx, setBuildPWordIdx]   = useState(0);
  const [buildPRevealed, setBuildPRevealed] = useState(false);

  // Sentences pupil
  const [sentPWordIdx, setSentPWordIdx]   = useState(0);
  const [sentPTicked, setSentPTicked]     = useState<Record<number, boolean[]>>({});

  // ── VOICE ──────────────────────────────────────────────────────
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

  // ── API DATA (from context, falls back to hardcoded) ───────────
  const swData = useSpellingWallData();
  const { data: pupils = [] } = useQuery({
    queryKey: ["/api/pupils", "spelling-wall-economy"],
    queryFn: async () => {
      const res = await fetch("/api/pupils", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load pupils");
      return res.json() as Promise<Array<{ id: string; firstName: string; active: boolean; sortOrder: number }>>;
    },
  });
  const activePupils = pupils.filter((p) => p.active);

  // Build resolved groups: API groups (with palette) or legacy GROUPS
  const resolvedGroups = useMemo(() => {
    if (swData && swData.groups.length > 0) {
      return swData.groups.map(g => {
        const p = getGroupPalette(g.colorSlot);
        return { key: String(g.id), name: g.name, emoji: g.emoji, from: p.from, to: p.to, light: p.light, dark: p.dark, glow: p.glow, num: p.num };
      });
    }
    return GROUPS;
  }, [swData?.groups]);

  // Build resolved weeks: API weeks or legacy WEEKS
  const resolvedWeeks = useMemo(() => {
    if (swData && swData.weeks.length > 0) {
      return swData.weeks.map(w => ({ id: w.id, label: w.label, dates: w.dateRange }));
    }
    return WEEKS;
  }, [swData?.weeks]);

  // Resolved active week ID
  const resolvedWeekId = swData?.activeWeek?.id ?? week;

  useEffect(() => {
    if (!pupilComplete || !pupilGroup || !pupilActivity || activePupils.length === 0) return;
    const rewardKey = `spelling:${swData?.classId ?? "unknown"}:${resolvedWeekId}:${pupilGroup}:${pupilActivity}`;
    if (rewardSentRef.current === rewardKey) return;
    rewardSentRef.current = rewardKey;
    void emitEconomyEvent({
      toolKey: "spelling",
      eventType: "session_completed",
      pupilIds: activePupils.map((p) => p.id),
      amount: 1,
      attemptId: rewardKey,
      meta: {
        weekId: resolvedWeekId,
        groupKey: pupilGroup,
        activity: pupilActivity,
        classId: swData?.classId,
      },
    });
  }, [activePupils, pupilComplete, pupilGroup, pupilActivity, resolvedWeekId, swData?.classId]);

  // Build resolved week data (gd map): API words or legacy DATA
  const resolvedWd = useMemo<Record<string, GdShape>>(() => {
    if (swData && swData.groups.length > 0) {
      const map: Record<string, GdShape> = {};
      for (const g of swData.groups) {
        map[String(g.id)] = makeGd(swData.wordsByGroup[g.id] ?? []);
      }
      return map;
    }
    // Legacy fallback
    const legacy: Record<string, GdShape> = {};
    for (const g of GROUPS) legacy[g.key] = (DATA[week] || DATA[8])[g.key];
    return legacy;
  }, [swData?.wordsByGroup, swData?.groups, week]);

  // ── DATA / COMPUTED ────────────────────────────────────────────
  const wd = resolvedWd;
  const patternSummary = useMemo(() => {
    const pats = Array.from(new Set(Object.values(wd).map(g => g.pattern).filter(Boolean)));
    return pats.length <= 1 ? pats[0] || "spelling" : pats[0];
  }, [wd]);

  const isBoard = uiMode === "board";
  const sizes = useMemo(() => ({
    headerTitle: isBoard ? 20 : 16,
    wordHL:      projectorMode ? (isBoard ? 52 : 44) : (isBoard ? 38 : 32),
    sentHL:      projectorMode ? (isBoard ? 62 : 54) : (isBoard ? 50 : 44),
    tileWord:    projectorMode ? (isBoard ? 30 : 26) : (isBoard ? 24 : 20),
  }), [uiMode, projectorMode]);

  const sortTiles = useMemo(() => {
    const tiles: { word: string; groupKey: string }[] = [];
    resolvedGroups.forEach(g => (wd[g.key]?.words ?? []).forEach(w => tiles.push({ word: w, groupKey: g.key })));
    return shuffle(tiles);
  }, [resolvedWeekId, sortSeed, resolvedGroups, wd]);

  const baseFont = fontMode === "hyper"
    ? "'Atkinson Hyperlegible',system-ui,-apple-system,Arial"
    : "system-ui,-apple-system,Arial";

  // ── TEACHER HELPERS ────────────────────────────────────────────
  const resetAll = (w: number | null, m: string | null) => {
    if (w != null) {
      if (swData) swData.onActivateWeek(w);
      else setWeek(w);
      setFocusGroup(resolvedGroups[0]?.key ?? "ss");
    }
    if (m != null) setMode(m);
    setWordIdx(0); setDirection("next");
    setLcwc({}); setDictRev({}); setBuildRev({}); setSpotRev({});
    setTestRev({}); setSortRevealed({}); setJumbleRev({});
    const emptyScores: Record<string, number> = {};
    resolvedGroups.forEach(g => { emptyScores[g.key] = 0; });
    setTestScores(emptyScores);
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

  // ── PUPIL HELPERS ──────────────────────────────────────────────
  function enterPupilActivity(act: string) {
    setPupilActivity(act);
    setPupilStars({});
    setPupilComplete(false);
    setLcwcPWordIdx(0); setLcwcPStep("look");
    setJumblePWordIdx(0); setJumbleTapOrder([]); setJumbleTapped([]); setJumbleResult(null); setJumbleGaveUp(false); setJumbleShakeKey(0);
    setSpotPWordIdx(0); setSpotPChoice(null);
    setBuildPWordIdx(0); setBuildPRevealed(false);
    setSentPWordIdx(0); setSentPTicked({});
  }

  function resetJumbleForWord(idx: number, wordLen: number) {
    setJumblePWordIdx(idx);
    setJumbleTapOrder([]);
    setJumbleTapped(new Array(wordLen).fill(false));
    setJumbleResult(null);
    setJumbleGaveUp(false);
  }

  function advancePupilWord(star: "got"|"retry", currentIdx: number, activity: string, wordLen: number) {
    setPupilStars(prev => ({ ...prev, [currentIdx]: star }));
    if (currentIdx >= 4) {
      setPupilComplete(true);
    } else {
      const next = currentIdx + 1;
      if (activity === "look")      { setLcwcPWordIdx(next); setLcwcPStep("look"); }
      if (activity === "jumble")    { resetJumbleForWord(next, wordLen); }
      if (activity === "spot")      { setSpotPWordIdx(next); setSpotPChoice(null); }
      if (activity === "build")     { setBuildPWordIdx(next); setBuildPRevealed(false); }
      if (activity === "sentences") { setSentPWordIdx(next); }
    }
  }

  // ── PUPIL SUB-COMPONENTS ───────────────────────────────────────
  function PupilStars({ stars }: { stars: Record<number,"got"|"retry"|null> }) {
    return (
      <div style={{ display:"flex", gap:5, alignItems:"center" }}>
        {[0,1,2,3,4].map(i => {
          const s = stars[i];
          return (
            <span key={i} style={{ fontSize:24, filter: s === "got" ? "none" : s === "retry" ? "grayscale(0.4) brightness(0.85)" : "grayscale(1) brightness(0.35)", animation: s ? `starFill 0.4s ease ${i * 0.08}s both` : "none", display:"inline-block" }}>
              {s === "got" ? "⭐" : s === "retry" ? "🔄" : "☆"}
            </span>
          );
        })}
      </div>
    );
  }

  function ProgressBar({ pct, color }: { pct: number; color: string }) {
    return (
      <div style={{ height:7, borderRadius:99, background:"rgba(0,0,0,0.08)", overflow:"hidden", width:"100%" }}>
        <div style={{ height:"100%", borderRadius:99, background:color, width:`${pct}%`, transition:"width 0.4s ease" }} />
      </div>
    );
  }

  function ActivityHeader({ g, wordNum, onBack }: { g: { from: string; to: string; emoji: string; name: string; glow?: string }; wordNum: number; onBack: () => void }) {
    return (
      <div data-testid="sw-activity-header" style={{ flexShrink:0, padding:"10px 16px", background:`linear-gradient(135deg,${g.from},${g.to})`, display:"flex", alignItems:"center", gap:12, flexWrap:"wrap", justifyContent:"space-between" }}>
        <button data-testid="sw-activity-back" className="pbtn" onClick={onBack}
          style={{ padding:"8px 14px", borderRadius:12, border:"2px solid rgba(255,255,255,0.35)", background:"rgba(0,0,0,0.22)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13 }}>
          ← Activities
        </button>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:"white" }}>{g.emoji} {g.name}</span>
          <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:13, color:"rgba(255,255,255,0.7)" }}>Word {wordNum} / 5</span>
        </div>
        <PupilStars stars={pupilStars} />
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ height:"100vh", width:"100vw", display:"flex", flexDirection:"column", background: projectorMode ? "#FFFFFF" : "linear-gradient(160deg,#FFF5F8 0%,#FFFBF0 35%,#F0FAF5 65%,#F5F0FF 100%)", overflow:"hidden", userSelect:"none", fontFamily:baseFont, color:"#1F2937" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@700;800;900&family=Atkinson+Hyperlegible:wght@400;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        .btn-h{transition:all 0.15s ease;cursor:pointer;}
        .btn-h:hover{transform:scale(1.05);filter:brightness(1.06);}
        .btn-h:disabled{pointer-events:none;opacity:0.3;}
        .wc{transition:all 0.2s ease;cursor:pointer;}
        .wc:hover{filter:brightness(1.04);box-shadow:0 2px 12px rgba(0,0,0,0.08);}
        .wc:active{transform:scale(0.97);}
        .tile{transition:all 0.2s ease;cursor:pointer;}
        .tile:hover{transform:scale(1.05);box-shadow:0 4px 20px rgba(0,0,0,0.12);}
        .pbtn{transition:all 0.15s ease;cursor:pointer;}
        .pbtn:hover{transform:scale(1.03);filter:brightness(1.06);}
        .pbtn:active{transform:scale(0.97);}
        .pbtn:disabled{pointer-events:none;opacity:0.35;}
        @keyframes slideInRight{0%{opacity:0;transform:translateX(60px) scale(0.9)}100%{opacity:1;transform:translateX(0) scale(1)}}
        @keyframes slideInLeft{0%{opacity:0;transform:translateX(-60px) scale(0.9)}100%{opacity:1;transform:translateX(0) scale(1)}}
        @keyframes popIn{0%{opacity:0;transform:scale(0.6)}70%{transform:scale(1.08)}100%{opacity:1;transform:scale(1)}}
        @keyframes shimmer{0%,100%{opacity:0.25}50%{opacity:0.75}}
        @keyframes revealRow{0%{opacity:0;transform:translateY(-6px)}100%{opacity:1;transform:translateY(0)}}
        @keyframes bounceIn{0%{opacity:0;transform:scale(0.3) translateY(-40px)}60%{transform:scale(1.15) translateY(8px)}80%{transform:scale(0.95)}100%{opacity:1;transform:scale(1) translateY(0)}}
        @keyframes shakeX{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-12px)}40%,80%{transform:translateX(12px)}}
        @keyframes correctGlow{0%{box-shadow:0 0 0 rgba(34,197,94,0)}40%{box-shadow:0 0 50px rgba(34,197,94,0.9)}100%{box-shadow:0 0 24px rgba(34,197,94,0.45)}}
        @keyframes starFill{0%{transform:scale(0) rotate(-180deg);opacity:0}70%{transform:scale(1.4) rotate(15deg)}100%{transform:scale(1) rotate(0deg);opacity:1}}
        @keyframes pencilBounce{0%,100%{transform:translateY(0) rotate(-8deg)}50%{transform:translateY(-14px) rotate(8deg)}}
        @keyframes fadeSlideUp{0%{opacity:0;transform:translateY(18px)}100%{opacity:1;transform:translateY(0)}}
        @keyframes confettiFloat{0%{transform:rotate(0deg) scale(1);opacity:1}100%{transform:rotate(400deg) scale(0.2);opacity:0}}
        @keyframes rainbowShift{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
        @keyframes patternPulse{0%,100%{text-decoration-thickness:3px}50%{text-decoration-thickness:5px}}
        @keyframes burstPop{0%{transform:scale(1)}40%{transform:scale(1.15)}70%{transform:scale(0.97)}100%{transform:scale(1)}}
        .sw-rainbow-title{background:linear-gradient(90deg,#F472B6,#FB923C,#FBBF24,#34D399,#38BDF8,#A78BFA);background-size:200% auto;-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;animation:rainbowShift 4s ease infinite;}
      `}</style>

      {/* ═══════════════ TEACHER BOARD ═══════════════ */}
      <div style={{ display: pupilMode ? "none" : "flex", flexDirection:"column", flex:1, overflow:"hidden" }}>

        {/* ── ROUTINE STRIP ── */}
        <div style={{ padding: projectorMode ? "2px 8px" : "4px 12px", display:"flex", alignItems:"center", justifyContent:"space-between", background:"rgba(255,255,255,0.7)", borderBottom:"1px solid #E5E7EB", flexShrink:0, backdropFilter:"blur(8px)" }}>
          <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
            <Link href="/"><button className="btn-h" style={{ padding:"3px 10px", borderRadius:10, border:"2px solid #E5E7EB", background:"white", color:"#6B7280", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>← Hub</button></Link>
            {!projectorMode && <>
              <Pill>📅 {todayLabel()}</Pill>
              <Pill>🗓️ {resolvedWeeks.find(w => w.id === resolvedWeekId)?.label}</Pill>
              <Pill>🎯 {mode}</Pill>
              <Pill>🧩 {patternSummary}</Pill>
            </>}
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
            {!projectorMode && <Pill col="#F9FAFB" fg="#6B7280" border="#E5E7EB">✍️{stats.sentences} 🔍{stats.mistakesFixed} 📋{stats.tests} 🔀{stats.sorts} 👏{stats.claps}</Pill>}
            {!projectorMode && activeVoice && (
              <Pill col={isBritish ? "rgba(34,197,94,0.12)" : "#F9FAFB"} fg={isBritish ? "#15803D" : "#6B7280"} border={isBritish ? "rgba(34,197,94,0.3)" : "#E5E7EB"}>
                {voiceFlag(activeVoice.lang)} {activeVoice.name.length > 14 ? activeVoice.name.slice(0, 14) + "…" : activeVoice.name}
              </Pill>
            )}
            <button className="btn-h" onClick={toggleProjector}
              style={{ padding:"3px 10px", borderRadius:10, border:`2px solid ${projectorMode ? "#F59E0B" : "#E5E7EB"}`, background:projectorMode ? "rgba(245,158,11,0.12)" : "white", color:projectorMode ? "#92400E" : "#6B7280", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>
              📺 {projectorMode ? "Projector ON" : "Projector"}
            </button>
            <button data-testid="sw-pupil-mode-btn" className="btn-h"
              onClick={() => { setPupilMode(true); setPupilGroup(null); setPupilActivity(null); setPupilStars({}); setPupilComplete(false); }}
              style={{ padding:"3px 12px", borderRadius:10, border:"2px solid rgba(139,92,246,0.4)", background:"rgba(139,92,246,0.08)", color:"#7C3AED", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>
              🎒 Pupil Mode
            </button>
            {swData && <button className="btn-h" onClick={swData.onOpenAdmin} style={{ padding:"3px 12px", borderRadius:10, border:"2px solid rgba(16,185,129,0.4)", background:"rgba(16,185,129,0.08)", color:"#065F46", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>⚙️ Admin</button>}
            <IBtn onClick={() => setSettingsOpen(true)}>🔧 Settings</IBtn>
          </div>
        </div>

        {/* ── HEADER ── */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding: projectorMode ? "3px 12px 3px" : "5px 12px 4px", background:"rgba(255,255,255,0.8)", borderBottom:"1.5px solid #E5E7EB", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <span style={{ fontSize:22 }}>📚</span>
            <div>
              <div className="sw-rainbow-title" style={{ fontFamily:"'Fredoka One',cursive", fontSize:sizes.headerTitle, lineHeight:1 }}>{classYear} Spelling Wall</div>
              {!projectorMode && <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:9, color:"#9CA3AF" }}>{schoolName}</div>}
            </div>
          </div>
          <div style={{ display:"flex", gap:4, alignItems:"center" }}>
            <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:10, color:"#9CA3AF", marginRight:2 }}>WEEK</span>
            {resolvedWeeks.map(w => (
              <button key={w.id} className="btn-h" onClick={() => resetAll(w.id, null)}
                style={{ padding:"2px 7px", borderRadius:8, border:`2px solid ${resolvedWeekId === w.id ? "#A78BFA" : "#E5E7EB"}`, background:resolvedWeekId === w.id ? "linear-gradient(135deg,#A78BFA,#8B5CF6)" : "white", color:resolvedWeekId === w.id ? "white" : "#6B7280", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:9, lineHeight:1.3, textAlign:"center", boxShadow:resolvedWeekId === w.id ? "0 2px 10px #A78BFA60" : "0 1px 3px rgba(0,0,0,0.05)" }}>
                <div>{w.label}</div>
                {!projectorMode && <div style={{ fontSize:7, opacity:0.7 }}>{w.dates}</div>}
              </button>
            ))}
          </div>
        </div>

        {/* ── MODE TABS ── */}
        {projectorMode ? (
          <div style={{ flexShrink:0, padding:"3px 10px 2px", display:"flex", justifyContent:"center", gap:4, alignItems:"center", flexWrap:"wrap", background:"rgba(255,255,255,0.7)", borderBottom:"1px solid #E5E7EB" }}>
            {[...LESSON_MODES, ...BONUS_MODES].map(m => <ModeBtn key={m.id} m={m} active={mode === m.id} onClick={() => resetAll(null, m.id)} compact />)}
          </div>
        ) : (
          <div style={{ flexShrink:0, padding:"4px 10px 3px", display:"flex", flexDirection:"column", gap:3, background:"rgba(255,255,255,0.7)", borderBottom:"1px solid #E5E7EB" }}>
            <div style={{ display:"flex", justifyContent:"center", gap:4, alignItems:"center" }}>
              <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:8, color:"#D1D5DB", letterSpacing:1, marginRight:2, width:36 }}>DAILY</span>
              {LESSON_MODES.map(m => <ModeBtn key={m.id} m={m} active={mode === m.id} onClick={() => resetAll(null, m.id)} />)}
            </div>
            <div style={{ display:"flex", justifyContent:"center", gap:4, alignItems:"center" }}>
              <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:8, color:"#D1D5DB", letterSpacing:1, marginRight:2, width:36 }}>BONUS</span>
              {BONUS_MODES.map(m => <ModeBtn key={m.id} m={m} active={mode === m.id} onClick={() => resetAll(null, m.id)} />)}
            </div>
          </div>
        )}

        {/* ── LI BANNER ── */}
        {!projectorMode && (
          <div style={{ margin:"2px 10px 2px", borderRadius:8, flexShrink:0, background:"rgba(255,255,255,0.8)", border:"1.5px solid #E5E7EB", padding:"3px 12px", display:"flex", alignItems:"center", gap:8 }}>
            <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:12, color:"#7C3AED", whiteSpace:"nowrap" }}>📌 LI:</span>
            <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, color:"#374151" }}>{LI_TEXT[mode]?.(patternSummary)}</span>
          </div>
        )}

        {/* ── WORD SORT ── */}
        {mode === "sort" && (
          <div style={{ flex:1, display:"flex", flexDirection:"column", padding:"2px 10px", overflow:"hidden" }}>
            <div style={{ flex:1, display:"flex", flexWrap:"wrap", alignContent:"center", justifyContent:"center", gap:8, padding:10, borderRadius:18, background:"rgba(255,255,255,0.5)", border:"2px solid #E5E7EB", overflow:"hidden" }}>
              {sortTiles.map((tile, i) => {
                const grp = resolvedGroups.find(g => g.key === tile.groupKey) || resolvedGroups[0];
                const k = String(i);
                const isRev = !!sortRevealed[k];
                return (
                  <div key={k} className="tile"
                    onClick={() => { setSortRevealed(p => ({ ...p, [k]: !p[k] })); if (!isRev) setStats(s => ({ ...s, sorts: s.sorts + 1 })); }}
                    style={{ padding:"8px 18px", borderRadius:14, background:isRev ? `linear-gradient(135deg,${grp.from},${grp.to})` : "white", border:`2px solid ${isRev ? grp.from : "#E5E7EB"}`, boxShadow:isRev ? `0 4px 18px ${grp.glow}` : "0 1px 4px rgba(0,0,0,0.06)", display:"flex", flexDirection:"column", alignItems:"center", gap:2, minWidth:110 }}>
                    <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:sizes.tileWord, color:isRev ? "white" : "#374151", textAlign:"center" }}>{tile.word}</span>
                    {isRev && <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9, color:"rgba(255,255,255,0.9)" }}>{grp.emoji} {grp.name}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SYLLABLES MODE ── */}
        {mode === "syllables" && (
          <div style={{ flex:1, display:"flex", gap:8, padding:"2px 10px", overflow:"hidden" }}>
            {resolvedGroups.map(g => {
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
                        <div key={idx} className="wc" onClick={() => { openInfo(wrd, g.key); setStats(s => ({ ...s, claps: s.claps + 1 })); }}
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

        {/* ── FOCUS MODE ── */}
        {mode === "focus" && (() => {
          const g = resolvedGroups.find(x => x.key === focusGroup) || resolvedGroups[0];
          const gd = wd[g.key];
          const word = gd.words[wordIdx];
          const note = getNote(word);
          const syls = (Array.isArray(note.syllables) && note.syllables.length) ? note.syllables : autoSyllables(word);
          const stem = (note.stems && note.stems.length ? note.stems : defaultStems(word))[0];
          return (
            <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", padding:"2px 10px 0" }}>
              <div style={{ display:"flex", gap:6, justifyContent:"center", padding:"4px 0 3px", flexShrink:0 }}>
                {resolvedGroups.map(gr => (
                  <button key={gr.key} className="btn-h" onClick={() => { setFocusGroup(gr.key); setWordIdx(0); }}
                    style={{ padding:"5px 16px", borderRadius:20, border:`2px solid ${focusGroup === gr.key ? gr.from : "#E5E7EB"}`, background:focusGroup === gr.key ? `linear-gradient(135deg,${gr.from},${gr.to})` : "white", color:focusGroup === gr.key ? "white" : "#6B7280", fontFamily:"'Fredoka One',cursive", fontSize:14, boxShadow:focusGroup === gr.key ? `0 2px 16px ${gr.glow}` : "0 1px 3px rgba(0,0,0,0.05)" }}>
                    {gr.emoji} {gr.name}
                  </button>
                ))}
              </div>
              <div key={`focus-${g.key}-${wordIdx}`}
                style={{ flex:1, borderRadius:18, background:`linear-gradient(155deg,${g.from},${g.to})`, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14, padding:"16px 20px", boxShadow:`0 8px 40px ${g.glow}`, animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards`, overflow:"hidden" }}>
                <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13, color:"rgba(255,255,255,0.5)", letterSpacing:3, textTransform:"uppercase" }}>Word {wordIdx + 1} of 5 · {g.emoji} {g.name}</span>
                <HL word={word} hl={gd.hl} size={isBoard ? 110 : 88} calm={calmMode} />
                <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                  {syls.map((s, i) => (
                    <span key={i} style={{ fontFamily:"'Fredoka One',cursive", fontSize:isBoard ? 32 : 26, color:"rgba(255,255,255,0.75)" }}>
                      {i > 0 && <span style={{ color:"rgba(255,255,255,0.3)", margin:"0 4px" }}>–</span>}{s}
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

        {/* ── THREE-COLUMN CARDS (all other modes) ── */}
        {mode !== "sort" && mode !== "syllables" && mode !== "focus" && (
          <div style={{ flex:1, display:"flex", gap:8, padding:"2px 10px 5px", overflow:"hidden" }}>
            {resolvedGroups.map(g => {
              const gd = wd[g.key];
              return (
                <div key={g.key} style={{ flex:1, borderRadius:20, background:"white", border: projectorMode ? `4px solid ${g.from}` : `3px solid ${g.from}`, display:"flex", flexDirection:"column", overflow:"hidden", boxShadow:`0 6px 28px ${g.glow},0 1px 4px rgba(0,0,0,0.05)` }}>
                  {/* Gradient header */}
                  <div style={{ padding:"6px 10px", textAlign:"center", flexShrink:0, background:`linear-gradient(135deg,${g.from},${g.to})`, borderRadius:"17px 17px 0 0" }}>
                    <div style={{ fontFamily:"'Fredoka One',cursive", color:"white", fontSize:16, textShadow:"0 1px 3px rgba(0,0,0,0.25)" }}>{g.emoji} {g.name}</div>
                    {mode === "test" && (
                      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, marginTop:3 }}>
                        <button className="btn-h" onClick={e => { e.stopPropagation(); setTestScores(p => ({ ...p, [g.key]: Math.max(0, (p[g.key] ?? 0) - 1) })); }} style={{ width:20, height:20, borderRadius:6, border:"1.5px solid rgba(255,255,255,0.4)", background:"rgba(255,255,255,0.2)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13, lineHeight:1, display:"flex", alignItems:"center", justifyContent:"center" }}>−</button>
                        <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:15, color:"white" }}>{testScores[g.key] ?? 0} / 5</span>
                        <button className="btn-h" onClick={e => { e.stopPropagation(); setTestScores(p => ({ ...p, [g.key]: Math.min(5, (p[g.key] ?? 0) + 1) })); }} style={{ width:20, height:20, borderRadius:6, border:"1.5px solid rgba(255,255,255,0.4)", background:"rgba(255,255,255,0.2)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13, lineHeight:1, display:"flex", alignItems:"center", justifyContent:"center" }}>+</button>
                      </div>
                    )}
                    {mode !== "test" && (
                      <div style={{ marginTop:2, display:"flex", justifyContent:"center", gap:5, flexWrap:"wrap" }}>
                        <Pill col="rgba(255,255,255,0.25)" fg="white" border="rgba(255,255,255,0.4)">{gd.set}</Pill>
                        <Pill col="rgba(255,255,255,0.25)" fg="white" border="rgba(255,255,255,0.4)">{gd.pattern}</Pill>
                      </div>
                    )}
                  </div>
                  {/* Light body */}
                  <div style={{ flex:1, background:g.light, display:"flex", flexDirection:"column", overflow:"hidden" }}>

                  {/* LOOK */}
                  {mode === "look" && (
                    <div style={{ flex:1, display:"flex", flexDirection:"column", padding:"4px 5px", gap:3, overflow:"hidden" }}>
                      {gd.words.map((word, idx) => {
                        const rowKey = `${resolvedWeekId}_${g.key}_${idx}`;
                        const step = lcwc[rowKey] ?? 0;
                        const note = getNote(word);
                        const isCov = step === 1;
                        const isCheck = step === 2;
                        return (
                          <div key={rowKey} className="wc"
                            onClick={() => setLcwc(p => ({ ...p, [rowKey]: p[rowKey] == null ? 1 : (p[rowKey] + 1) % 3 }))}
                            onDoubleClick={() => openInfo(word, g.key)}
                            style={{ flex:1, display:"flex", alignItems:"center", borderRadius:11, position:"relative", overflow:"hidden", background:isCov ? `${g.from}18` : "white", border:`2px solid ${isCheck ? "#10B981" : isCov ? `${g.from}40` : `${g.from}30`}`, boxShadow:isCheck ? `0 0 12px #10B98120` : "0 1px 4px rgba(0,0,0,0.05)", padding:"0 8px", gap:8, borderBottom: projectorMode && !isCov ? `2px dashed ${g.from}40` : undefined }}>
                            <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:12, color:isCov ? `${g.from}60` : g.from, minWidth:16 }}>{idx + 1}</span>
                            <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", gap:1, overflow:"hidden" }}>
                              <div style={{ display:"flex", alignItems:"center", justifyContent:isCov ? "center" : "space-between", gap:6 }}>
                                <div>
                                  {isCov
                                    ? <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:sizes.wordHL, color:`${g.from}55`, letterSpacing:2 }}>{maskWord(word, gd.hl, revealStyle)}</span>
                                    : <HL word={word} hl={gd.hl} size={sizes.wordHL} calm={calmMode} fg={g.dark} hlColor={g.from} />
                                  }
                                </div>
                                {!isCov && (
                                  <div style={{ display:"flex", gap:4, flexShrink:0 }}>
                                    <button className="btn-h" onClick={e => { e.stopPropagation(); speak(word, { rate:0.9 }); }} style={{ padding:"2px 7px", borderRadius:999, border:`1.5px solid ${g.from}40`, background:`${g.from}10`, color:g.dark, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>🔊</button>
                                    <button className="btn-h" onClick={e => { e.stopPropagation(); openInfo(word, g.key); }} style={{ padding:"2px 7px", borderRadius:999, border:`1.5px solid ${g.from}40`, background:`${g.from}10`, color:g.dark, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>ℹ️</button>
                                  </div>
                                )}
                              </div>
                              {note.meaning && !isCov && <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:9, color:"#6B7280", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>💡 {note.meaning}</div>}
                            </div>
                            <span style={{ position:"absolute", bottom:2, right:6, fontFamily:"'Nunito',sans-serif", fontSize:7, fontWeight:800, color:"#D1D5DB" }}>{step === 0 ? "tap: cover" : step === 1 ? "tap: check" : "tap: show"} · dbl: info</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* SENTENCE */}
                  {mode === "sentence" && (
                    <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                      <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"white", border:`2px solid ${g.from}30`, padding:"8px 8px", gap:8, overflow:"hidden", boxShadow:"0 2px 10px rgba(0,0,0,0.04)" }}>
                        <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:`${g.from}99`, letterSpacing:2, textTransform:"uppercase" }}>Word {wordIdx + 1} of 5</div>
                        <div key={`${g.key}-s-${wordIdx}`} style={{ animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards` }}>
                          <HL word={gd.words[wordIdx]} hl={gd.hl} size={sizes.sentHL} calm={calmMode} fg={g.dark} hlColor={g.from} />
                        </div>
                        {(() => {
                          const note = getNote(gd.words[wordIdx]);
                          const stems = (note.stems && note.stems.length ? note.stems : defaultStems(gd.words[wordIdx])).slice(0, 3);
                          return (
                            <div style={{ width:"94%", display:"flex", flexDirection:"column", gap:4 }}>
                              {stems.map((s, i) => <div key={i} style={{ padding:"5px 9px", borderRadius:10, background:g.light, border:`1.5px solid ${g.from}25`, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:projectorMode ? 13 : 10, color:g.dark }}>✍️ {s}</div>)}
                            </div>
                          );
                        })()}
                        <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                          <IBtn onClick={() => speak(gd.words[wordIdx], { rate:0.85 })}>🔊 Say</IBtn>
                          <IBtn onClick={() => openInfo(gd.words[wordIdx], g.key)}>ℹ️ Info</IBtn>
                          <IBtn onClick={() => setStats(s => ({ ...s, sentences: s.sentences + 1 }))} col="rgba(16,185,129,0.12)" border="rgba(16,185,129,0.4)" fg="#065F46">✅ Done</IBtn>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* DICTATION */}
                  {mode === "dictation" && (
                    <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                      <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"white", border:`2px solid ${g.from}30`, padding:"10px 8px", gap:10, overflow:"hidden", boxShadow:"0 2px 10px rgba(0,0,0,0.04)" }}>
                        <div style={{ display:"flex", gap:5 }}>
                          {DICT_LEVELS.map(lv => <button key={lv.id} className="btn-h" onClick={() => setDictLevel(lv.id as 0|1|2)} style={{ padding:"3px 9px", borderRadius:20, border:`2px solid ${dictLevel === lv.id ? g.from : "#E5E7EB"}`, background:dictLevel === lv.id ? `linear-gradient(135deg,${g.from},${g.to})` : "white", color:dictLevel === lv.id ? "white" : "#6B7280", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10 }}>{lv.label}</button>)}
                        </div>
                        <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9, color:`${g.from}99`, letterSpacing:2, textTransform:"uppercase" }}>🎤 Dictation Sentence</div>
                        {dictRev[g.key]
                          ? <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:projectorMode ? (isBoard ? 24 : 20) : (isBoard ? 22 : 19), color:g.dark, textAlign:"center", lineHeight:1.45, animation:calmMode ? "none" : "popIn 0.35s ease forwards" }}>{gd.dictation[DICT_LEVELS[dictLevel].key]}</span>
                          : <div style={{ display:"flex", flexDirection:"column", gap:8, alignItems:"center", width:"80%" }}>
                              {[90, 70, 50].map((w, i) => <div key={i} style={{ width:`${w}%`, height:4, borderRadius:4, background:`${g.from}30`, animation:calmMode ? "none" : `shimmer 2s ease ${i * 0.3}s infinite` }} />)}
                            </div>
                        }
                        <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                          <IBtn onClick={() => speak(gd.dictation[DICT_LEVELS[dictLevel].key], { rate:0.9 })}>🔊 Read</IBtn>
                          <IBtn onClick={() => speak(gd.dictation[DICT_LEVELS[dictLevel].key], { rate:0.62 })}>🐢 Slow</IBtn>
                          <IBtn onClick={() => setDictRev(p => ({ ...p, [g.key]: !p[g.key] }))} col={dictRev[g.key] ? "rgba(0,0,0,0.06)" : `linear-gradient(135deg,${g.from},${g.to})`} fg={dictRev[g.key] ? "#6B7280" : "white"} border={dictRev[g.key] ? "#E5E7EB" : "transparent"}>{dictRev[g.key] ? "🙈 Hide" : "✅ Reveal"}</IBtn>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TEST */}
                  {mode === "test" && (
                    <div style={{ flex:1, display:"flex", flexDirection:"column", padding:"4px 5px", gap:3, overflow:"hidden" }}>
                      {gd.words.map((word, idx) => {
                        const k = `${g.key}_${idx}`;
                        const isRev = !!testRev[k];
                        return (
                          <div key={k} className="wc" onClick={() => { setTestRev(p => ({ ...p, [k]: !p[k] })); if (!isRev) setStats(s => ({ ...s, tests: s.tests + 1 })); }}
                            style={{ flex:1, display:"flex", alignItems:"center", gap:8, borderRadius:11, padding:"0 10px", background:isRev ? "white" : g.light, border:`1.5px solid ${isRev ? `${g.from}50` : `${g.from}25`}`, boxShadow:isRev ? `0 2px 10px ${g.glow}` : "none" }}>
                            <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:g.from, minWidth:26 }}>{idx + 1}.</span>
                            {isRev ? <div style={{ animation:calmMode ? "none" : "revealRow 0.3s ease forwards" }}><HL word={word} hl={gd.hl} size={sizes.wordHL} calm={calmMode} fg={g.dark} hlColor={g.from} /></div>
                              : <div style={{ flex:1, display:"flex", alignItems:"center", gap:6 }}>
                                  <div style={{ flex:1, height:3, borderRadius:3, background:`${g.from}25`, marginTop:4 }} />
                                  <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:8, fontWeight:800, color:"#D1D5DB" }}>tap to reveal</span>
                                </div>
                            }
                            <button className="btn-h" onClick={e => { e.stopPropagation(); speak(word, { rate:0.85 }); }} style={{ padding:"3px 8px", borderRadius:10, border:`1.5px solid ${g.from}30`, background:`${g.from}10`, color:g.dark, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:9 }}>🔊</button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* BUILD */}
                  {mode === "build" && (
                    <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                      <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"white", border:`2px solid ${g.from}30`, padding:"10px 8px", gap:10, overflow:"hidden", boxShadow:"0 2px 10px rgba(0,0,0,0.04)" }}>
                        <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:`${g.from}99`, letterSpacing:2, textTransform:"uppercase" }}>Word {wordIdx + 1} of 5</div>
                        <div key={`${g.key}-b-${wordIdx}`} style={{ animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards`, display:"flex", alignItems:"center", justifyContent:"center", minHeight:60 }}>
                          {buildRev[`${g.key}_${wordIdx}`]
                            ? <div style={{ animation:calmMode ? "none" : "popIn 0.3s ease forwards" }}><HL word={gd.words[wordIdx]} hl={gd.hl} size={isBoard ? 48 : 42} calm={calmMode} fg={g.dark} hlColor={g.from} /></div>
                            : <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:isBoard ? 40 : 36, color:g.dark, letterSpacing:3, textAlign:"center" }}>{makeGap(gd.words[wordIdx], gd.hl)}</span>
                          }
                        </div>
                        <div style={{ padding:"4px 12px", borderRadius:20, background:g.light, border:`2px dashed ${g.from}40` }}>
                          <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:g.dark, fontStyle:"italic" }}>🧩 Fill in the missing letters!</span>
                        </div>
                        <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                          <IBtn onClick={() => setBuildRev(p => ({ ...p, [`${g.key}_${wordIdx}`]: !p[`${g.key}_${wordIdx}`] }))} col={buildRev[`${g.key}_${wordIdx}`] ? "rgba(0,0,0,0.06)" : `linear-gradient(135deg,${g.from},${g.to})`} fg={buildRev[`${g.key}_${wordIdx}`] ? "#6B7280" : "white"} border={buildRev[`${g.key}_${wordIdx}`] ? "#E5E7EB" : "transparent"}>{buildRev[`${g.key}_${wordIdx}`] ? "🙈 Hide" : "✅ Reveal"}</IBtn>
                          <IBtn onClick={() => speak(gd.words[wordIdx], { rate:0.85 })}>🔊 Say</IBtn>
                          <IBtn onClick={() => openInfo(gd.words[wordIdx], g.key)}>ℹ️ Info</IBtn>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SPOT */}
                  {mode === "spot" && (
                    <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                      <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"white", border:`2px solid ${g.from}30`, padding:"10px 8px", gap:10, overflow:"hidden", boxShadow:"0 2px 10px rgba(0,0,0,0.04)" }}>
                        <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:`${g.from}99`, letterSpacing:2, textTransform:"uppercase" }}>Word {wordIdx + 1} · Spot the mistake!</div>
                        <div key={`${g.key}-sp-${wordIdx}`} style={{ animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards`, display:"flex", flexDirection:"column", alignItems:"center", gap:7 }}>
                          <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:isBoard ? 40 : 36, color:"#DC2626", textDecoration:"line-through", textDecorationColor:"#EF4444", textDecorationThickness:3, textAlign:"center" }}>{gd.mistakes[wordIdx]}</span>
                          {spotRev[`${g.key}_${wordIdx}`] && (
                            <div style={{ animation:calmMode ? "none" : "popIn 0.3s ease forwards", display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                              <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:"#059669" }}>✅ Correct spelling:</span>
                              <HL word={gd.words[wordIdx]} hl={gd.hl} size={isBoard ? 44 : 40} calm={calmMode} fg={g.dark} hlColor={g.from} />
                            </div>
                          )}
                        </div>
                        <div style={{ padding:"4px 10px", borderRadius:20, background:g.light, border:`2px dashed ${g.from}40` }}>
                          <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:g.dark, fontStyle:"italic" }}>🔍 Write the correct spelling in your jotter!</span>
                        </div>
                        <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                          <IBtn onClick={() => { const k = `${g.key}_${wordIdx}`; const was = !!spotRev[k]; setSpotRev(p => ({ ...p, [k]: !p[k] })); if (!was) setStats(s => ({ ...s, mistakesFixed: s.mistakesFixed + 1 })); }} col={spotRev[`${g.key}_${wordIdx}`] ? "rgba(0,0,0,0.06)" : `linear-gradient(135deg,${g.from},${g.to})`} fg={spotRev[`${g.key}_${wordIdx}`] ? "#6B7280" : "white"} border={spotRev[`${g.key}_${wordIdx}`] ? "#E5E7EB" : "transparent"}>{spotRev[`${g.key}_${wordIdx}`] ? "🙈 Hide" : "✅ Reveal"}</IBtn>
                          <IBtn onClick={() => speak(gd.words[wordIdx], { rate:0.85 })}>🔊 Say</IBtn>
                          <IBtn onClick={() => openInfo(gd.words[wordIdx], g.key)}>ℹ️ Info</IBtn>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* JUMBLE */}
                  {mode === "jumble" && (
                    <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"6px 6px", overflow:"hidden" }}>
                      <div style={{ width:"100%", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", borderRadius:16, background:"white", border:`2px solid ${g.from}30`, padding:"10px 8px", gap:10, overflow:"hidden", boxShadow:"0 2px 10px rgba(0,0,0,0.04)" }}>
                        <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:10, color:`${g.from}99`, letterSpacing:2, textTransform:"uppercase" }}>Word {wordIdx + 1} · Unscramble!</div>
                        <div key={`${g.key}-j-${wordIdx}`} style={{ animation:calmMode ? "none" : `${direction === "next" ? "slideInRight" : "slideInLeft"} 0.4s ease forwards`, display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                          {jumbleRev[`${g.key}_${wordIdx}`]
                            ? <div style={{ animation:calmMode ? "none" : "popIn 0.3s ease forwards" }}><HL word={gd.words[wordIdx]} hl={gd.hl} size={isBoard ? 46 : 40} calm={calmMode} fg={g.dark} hlColor={g.from} /></div>
                            : <div style={{ display:"flex", gap:5, flexWrap:"wrap", justifyContent:"center" }}>
                                {seededShuffle(gd.words[wordIdx], resolvedWeekId).map((letter, li) => (
                                  <span key={li} style={{ fontFamily:"'Fredoka One',cursive", fontSize:isBoard ? 38 : 32, color:g.dark, background:"white", border:`2px solid ${g.from}`, borderRadius:10, width:isBoard ? 48 : 42, height:isBoard ? 54 : 48, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:`0 2px 8px ${g.glow}` }}>{letter}</span>
                                ))}
                              </div>
                          }
                        </div>
                        <div style={{ padding:"4px 10px", borderRadius:20, background:g.light, border:`2px dashed ${g.from}40` }}>
                          <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, color:g.dark, fontStyle:"italic" }}>🔤 Can you unscramble the letters? Write it in your jotter!</span>
                        </div>
                        <div style={{ display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                          <IBtn onClick={() => setJumbleRev(p => ({ ...p, [`${g.key}_${wordIdx}`]: !p[`${g.key}_${wordIdx}`] }))} col={jumbleRev[`${g.key}_${wordIdx}`] ? "rgba(0,0,0,0.06)" : `linear-gradient(135deg,${g.from},${g.to})`} fg={jumbleRev[`${g.key}_${wordIdx}`] ? "#6B7280" : "white"} border={jumbleRev[`${g.key}_${wordIdx}`] ? "#E5E7EB" : "transparent"}>{jumbleRev[`${g.key}_${wordIdx}`] ? "🙈 Hide" : "✅ Reveal"}</IBtn>
                          <IBtn onClick={() => speak(gd.words[wordIdx], { rate:0.85 })}>🔊 Say</IBtn>
                          <IBtn onClick={() => openInfo(gd.words[wordIdx], g.key)}>ℹ️ Info</IBtn>
                        </div>
                      </div>
                    </div>
                  )}

                  </div>{/* end light body */}
                </div>
              );
            })}
          </div>
        )}

        {/* ── FOOTER ── */}
        <div style={{ padding:"3px 10px 5px", display:"flex", alignItems:"center", justifyContent:"center", gap:8, flexShrink:0, borderTop:"1.5px solid #E5E7EB", background:"rgba(255,255,255,0.7)" }}>
          {mode === "look" && !projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"#9CA3AF" }}>LCWC: tap = cover → check → show again · double-tap = word info</span>}
          {mode === "focus" && !projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"#9CA3AF" }}>🔦 One word at a time — tabs to switch group · ◀ ▶ to navigate · 🔊 to hear</span>}
          {(mode === "sentence" || mode === "build" || mode === "spot" || mode === "jumble") && (<>
            {!projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"#9CA3AF" }}>{mode === "sentence" ? "✍️ Use a scaffold stem" : mode === "build" ? "🧩 Fill the gap then reveal" : mode === "spot" ? "🔍 Fix the spelling then reveal" : "🔤 Unscramble then reveal"}</span>}
            <IBtn onClick={goPrev}>◀ Prev</IBtn>
            <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:16, color:"#374151" }}>{wordIdx + 1} / 5</span>
            <IBtn onClick={goNext} col="rgba(167,139,250,0.12)" border="#A78BFA" fg="#7C3AED">Next ▶</IBtn>
            <IBtn onClick={randomWord}>🎲 Random</IBtn>
          </>)}
          {mode === "dictation" && !projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"#9CA3AF" }}>🎤 Pick a level · Read or Slow · reveal each group to check</span>}
          {mode === "test" && (<>
            {!projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"#9CA3AF" }}>🎤 Say each word · pupils write · tap rows to reveal · use +/− to score</span>}
            <IBtn onClick={() => { const r: Record<string, boolean> = {}; resolvedGroups.forEach(grp => (wd[grp.key]?.words ?? []).forEach((_, i) => { r[`${grp.key}_${i}`] = true; })); setTestRev(r); }}>✅ Reveal All</IBtn>
            <IBtn onClick={() => { setTestRev({}); setTestScores({}); }} col="rgba(239,68,68,0.06)" border="rgba(239,68,68,0.35)" fg="#DC2626">🔄 Reset</IBtn>
          </>)}
          {mode === "sort" && (<>
            {!projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"#9CA3AF" }}>🔀 Tap tiles to reveal group</span>}
            <IBtn onClick={() => { setSortRevealed({}); setSortSeed(s => s + 1); }} col="rgba(132,204,22,0.08)" border="rgba(132,204,22,0.5)" fg="#4D7C0F">🔀 Shuffle</IBtn>
            <IBtn onClick={() => { const r: Record<string, boolean> = {}; sortTiles.forEach((_, i) => { r[String(i)] = true; }); setSortRevealed(r); }}>✅ Reveal All</IBtn>
            <IBtn onClick={() => setSortRevealed({})} col="rgba(239,68,68,0.06)" border="rgba(239,68,68,0.35)" fg="#DC2626">🔄 Reset</IBtn>
          </>)}
          {mode === "syllables" && !projectorMode && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:800, color:"#9CA3AF" }}>👏 Tap a word row for full info · use buttons to speak word or syllables</span>}
        </div>

        {/* ── SETTINGS MODAL ── */}
        <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="⚙️ Settings">
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:10 }}>
            {[
              { title:"Display", content:(
                <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                  <IBtn onClick={() => setUiMode("board")} col={uiMode === "board" ? "rgba(167,139,250,0.15)" : "white"} border={uiMode === "board" ? "#A78BFA" : "#E5E7EB"} fg={uiMode === "board" ? "#7C3AED" : "#374151"}>🖥️ Board</IBtn>
                  <IBtn onClick={() => setUiMode("ipad")} col={uiMode === "ipad" ? "rgba(167,139,250,0.15)" : "white"} border={uiMode === "ipad" ? "#A78BFA" : "#E5E7EB"} fg={uiMode === "ipad" ? "#7C3AED" : "#374151"}>📱 iPad</IBtn>
                  <IBtn onClick={() => setCalmMode(v => !v)} col={calmMode ? "rgba(167,139,250,0.15)" : "white"} border={calmMode ? "#A78BFA" : "#E5E7EB"} fg={calmMode ? "#7C3AED" : "#374151"}>😌 Calm mode</IBtn>
                </div>
              )},
              { title:"Voice (Speech)", content:(
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {sortedVoices.length === 0
                    ? <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, color:"#9CA3AF", fontSize:12 }}>No English voices loaded yet…</div>
                    : <div style={{ display:"flex", flexDirection:"column", gap:4, maxHeight:180, overflowY:"auto" }}>
                        {sortedVoices.map(v => {
                          const isBrit = v.lang.startsWith("en-GB");
                          const isActive = activeVoice?.name === v.name;
                          return (
                            <button key={v.name} className="btn-h" onClick={() => { setSelectedVoiceName(v.name); localStorage.setItem("sw_voice", v.name); speak("Hello, let's practise our spelling.", { rate:0.9 }); }}
                              style={{ padding:"5px 10px", borderRadius:10, border:`2px solid ${isActive ? (isBrit ? "#22C55E" : "#A855F7") : "#E5E7EB"}`, background:isActive ? (isBrit ? "rgba(34,197,94,0.1)" : "rgba(168,85,247,0.1)") : "white", color:isActive ? (isBrit ? "#065F46" : "#6D28D9") : "#374151", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, textAlign:"left", display:"flex", alignItems:"center", gap:6 }}>
                              {voiceFlag(v.lang)} {v.name}
                              <span style={{ fontSize:9, opacity:0.6, marginLeft:"auto" }}>{v.lang}</span>
                              {isActive && <span style={{ fontSize:9, color:isBrit ? "#059669" : "#7C3AED" }}>✓ {isBrit ? "British" : "Active"}</span>}
                            </button>
                          );
                        })}
                      </div>
                  }
                  <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:10, color:"#9CA3AF", lineHeight:1.5 }}>
                    💡 No British voice? <strong style={{ color:"#6B7280" }}>Windows:</strong> Settings → Time &amp; Language → Speech → Add a voice → search "English (United Kingdom)". <strong style={{ color:"#6B7280" }}>Mac:</strong> System Settings → Accessibility → Spoken Content → System Voice → Manage → choose <em>Fiona</em> or Siri (British).
                  </div>
                </div>
              )},
              { title:"Accessibility", content:(
                <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                  <IBtn onClick={() => setFontMode("default")} col={fontMode === "default" ? "rgba(167,139,250,0.15)" : "white"} border={fontMode === "default" ? "#A78BFA" : "#E5E7EB"} fg={fontMode === "default" ? "#7C3AED" : "#374151"}>Aa Default</IBtn>
                  <IBtn onClick={() => setFontMode("hyper")} col={fontMode === "hyper" ? "rgba(167,139,250,0.15)" : "white"} border={fontMode === "hyper" ? "#A78BFA" : "#E5E7EB"} fg={fontMode === "hyper" ? "#7C3AED" : "#374151"}>Aa Hyperlegible</IBtn>
                </div>
              )},
              { title:"Cover style (Look mode)", content:(
                <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                  {REVEAL_STYLES.map(r => <IBtn key={r.id} onClick={() => setRevealStyle(r.id)} col={revealStyle === r.id ? "rgba(167,139,250,0.15)" : "white"} border={revealStyle === r.id ? "#A78BFA" : "#E5E7EB"} fg={revealStyle === r.id ? "#7C3AED" : "#374151"}>{r.label}</IBtn>)}
                </div>
              )},
              { title:"Teacher tools", content:(
                <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                  <IBtn onClick={() => setTeacherMode(v => !v)} col={teacherMode ? "rgba(167,139,250,0.15)" : "white"} border={teacherMode ? "#A78BFA" : "#E5E7EB"} fg={teacherMode ? "#7C3AED" : "#374151"}>🧑‍🏫 {teacherMode ? "Teacher: ON" : "Teacher: OFF"}</IBtn>
                  <IBtn onClick={() => openPrint(resolvedWeekId, wd, notes, resolvedGroups)}>🖨️ Print / PDF</IBtn>
                </div>
              )},
              { title:"Reset", content:(
                <div style={{ display:"flex", gap:7, flexWrap:"wrap" }}>
                  <IBtn onClick={() => setStats({ sentences:0, mistakesFixed:0, tests:0, sorts:0, claps:0 })} col="rgba(239,68,68,0.06)" border="rgba(239,68,68,0.35)" fg="#DC2626">🔄 Reset counters</IBtn>
                </div>
              )},
            ].map(({ title, content }) => (
              <div key={title} style={{ borderRadius:13, background:"#F9FAFB", border:"1.5px solid #E5E7EB", padding:11, display:"flex", flexDirection:"column", gap:9 }}>
                <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, color:"#374151", fontSize:12 }}>{title}</div>
                {content}
              </div>
            ))}
          </div>
        </Modal>

        {/* ── WORD INFO MODAL ── */}
        <Modal open={infoOpen} onClose={() => setInfoOpen(false)} title={infoWord ? `Word Info: ${infoWord}` : "Word Info"}>
          {infoWord && (() => {
            const g = resolvedGroups.find(x => x.key === infoGroupKey) || resolvedGroups[0];
            const gd = wd[infoGroupKey || g.key];
            const note = getNote(infoWord);
            const syls = (Array.isArray(note.syllables) && note.syllables.length) ? note.syllables : autoSyllables(infoWord);
            const stems = (note.stems && note.stems.length ? note.stems : defaultStems(infoWord)).slice(0, 3);
            const inputStyle: React.CSSProperties = { width:"100%", padding:"8px 10px", borderRadius:10, border:"2px solid #E5E7EB", background:"white", color:"#1F2937", fontFamily:"inherit", fontWeight:700, fontSize:12 };
            return (
              <div style={{ display:"grid", gridTemplateColumns:"minmax(160px,1fr) 2fr", gap:12 }}>
                <div style={{ display:"flex", flexDirection:"column", gap:9, alignItems:"center" }}>
                  <HL word={infoWord} hl={gd.hl} size={52} fg={g.dark} hlColor={g.from} />
                  <div style={{ display:"flex", gap:7, flexWrap:"wrap", justifyContent:"center" }}>
                    <IBtn onClick={() => speak(infoWord, { rate:0.85 })}>🔊 Word</IBtn>
                    <IBtn onClick={() => speakSyllables(syls, 0.85)}>👏 Syllables</IBtn>
                  </div>
                  <div style={{ display:"flex", gap:5, flexWrap:"wrap", justifyContent:"center" }}>
                    <Pill>🔤 {gd.pattern}</Pill><Pill>👏 {syls.join("-")}</Pill>
                  </div>
                </div>
                <div style={{ display:"flex", flexDirection:"column", gap:9 }}>
                  {[
                    { title:"Meaning", content:teacherMode ? <>
                        <input value={note.meaning || ""} onChange={e => setNote(infoWord, { meaning:e.target.value })} placeholder="Child-friendly meaning (one line)" style={inputStyle} />
                        <div style={{ display:"flex", gap:7, marginTop:5 }}>
                          <input value={note.synonym || ""} onChange={e => setNote(infoWord, { synonym:e.target.value })} placeholder="Synonym" style={{ ...inputStyle, flex:1 }} />
                          <input value={note.phrase || ""} onChange={e => setNote(infoWord, { phrase:e.target.value })} placeholder="Phrase" style={{ ...inputStyle, flex:1 }} />
                        </div>
                      </>
                      : <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, color:"#374151", fontSize:12, lineHeight:1.4 }}>
                          {note.meaning ? `💡 ${note.meaning}` : <span style={{ color:"#9CA3AF" }}>(No meaning added yet)</span>}
                          {note.synonym && <div style={{ marginTop:4 }}>🔁 {note.synonym}</div>}
                          {note.phrase && <div style={{ marginTop:4 }}>📝 {note.phrase}</div>}
                        </div>
                    },
                    { title:"Trap / Tip", content:teacherMode
                      ? <input value={note.trap || ""} onChange={e => setNote(infoWord, { trap:e.target.value })} placeholder="Common spelling trap or tip" style={inputStyle} />
                      : <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, color:"#374151", fontSize:12 }}>{note.trap ? `⚠️ ${note.trap}` : <span style={{ color:"#9CA3AF" }}>(No trap/tip added yet)</span>}</div>
                    },
                    { title:"Syllables", content:teacherMode
                      ? <input value={syls.join("-")} onChange={e => setNote(infoWord, { syllables:e.target.value.split("-").map(x => x.trim()).filter(Boolean) })} placeholder="e.g. ad-ven-ture" style={inputStyle} />
                      : <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:"#1E1B4B" }}>{syls.join(" – ")}</div>
                    },
                    { title:"Sentence stems", content:teacherMode
                      ? <textarea value={stems.join("\n")} onChange={e => setNote(infoWord, { stems:e.target.value.split("\n").map(x => x.trim()).filter(Boolean) })} rows={3} placeholder="One stem per line" style={{ ...inputStyle, resize:"vertical" }} />
                      : <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                          {stems.map((s, i) => <div key={i} style={{ padding:"5px 9px", borderRadius:9, background:"#F9FAFB", border:"1px solid #E5E7EB", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, color:"#374151" }}>✍️ {s}</div>)}
                        </div>
                    },
                  ].map(({ title, content }) => (
                    <div key={title} style={{ borderRadius:12, background:"#F9FAFB", border:"1.5px solid #E5E7EB", padding:10, display:"flex", flexDirection:"column", gap:7 }}>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, color:"#374151", fontSize:11 }}>{title}</div>
                      {content}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </Modal>

      </div>{/* end teacher board */}

      {/* ═══════════════ PUPIL MODE ═══════════════ */}
      <div style={{ display: pupilMode ? "flex" : "none", flexDirection:"column", flex:1, overflow:"hidden", background:"linear-gradient(160deg,#FFF5F8 0%,#FFFBF0 35%,#F0FAF5 65%,#F5F0FF 100%)" }}>

        {/* ── GROUP SELECTOR ── */}
        {!pupilGroup && (
          <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"auto", padding:"20px" }}>
            <div style={{ marginBottom:12 }}>
              <button data-testid="sw-exit-pupil" className="pbtn"
                onClick={() => setPupilMode(false)}
                style={{ padding:"8px 16px", borderRadius:12, border:"2px solid rgba(139,92,246,0.3)", background:"rgba(139,92,246,0.08)", color:"#7C3AED", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13 }}>
                ↩ Teacher View
              </button>
            </div>

            <div style={{ textAlign:"center", marginBottom:28 }}>
              <div className="sw-rainbow-title" style={{ fontFamily:"'Fredoka One',cursive", fontSize:"clamp(26px,5vw,42px)", marginBottom:6 }}>
                Which group are you in?
              </div>
              <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:15, color:"#9CA3AF" }}>
                Tap your spelling group to get started
              </div>
            </div>

            <div style={{ display:"flex", gap:16, justifyContent:"center", flexWrap:"wrap", flex:1, alignContent:"flex-start" }}>
              {resolvedGroups.map(g => (
                <button key={g.key} data-testid={`sw-group-${g.key}`} className="pbtn"
                  onClick={() => { setPupilGroup(g.key); setPupilActivity(null); setPupilStars({}); setPupilComplete(false); }}
                  style={{ minWidth:200, maxWidth:260, flex:"1 1 200px", minHeight:200, borderRadius:24, background:"white", border:`3px solid ${g.from}`, boxShadow:`0 14px 40px ${g.glow},0 2px 8px rgba(0,0,0,0.06)`, display:"flex", flexDirection:"column", alignItems:"center", overflow:"hidden", padding:0 }}>
                  <div style={{ width:"100%", background:`linear-gradient(135deg,${g.from},${g.to})`, padding:"20px 20px 16px", display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                    <span style={{ fontSize:64 }}>{g.emoji}</span>
                    <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:26, color:"white", textAlign:"center", textShadow:"0 1px 3px rgba(0,0,0,0.2)" }}>{g.name}</span>
                  </div>
                  <div style={{ padding:"12px 20px", background:g.light }}>
                    <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:13, color:g.dark, background:`${g.from}25`, padding:"4px 14px", borderRadius:20, border:`1.5px solid ${g.from}40` }}>
                      5 words · {resolvedWeeks.find(w => w.id === resolvedWeekId)?.label ?? `Week ${resolvedWeekId}`}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div style={{ textAlign:"center", marginTop:20 }}>
              <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12, color:"#9CA3AF", background:"rgba(255,255,255,0.8)", padding:"6px 16px", borderRadius:20, border:"1px solid #E5E7EB" }}>
                📅 {todayLabel()} · {resolvedWeeks.find(w => w.id === resolvedWeekId)?.label} · {resolvedWeeks.find(w => w.id === resolvedWeekId)?.dates}
              </span>
            </div>
          </div>
        )}

        {/* ── ACTIVITY MENU ── */}
        {pupilGroup && !pupilActivity && (() => {
          const pG = resolvedGroups.find(g => g.key === pupilGroup) || resolvedGroups[0];
          const pGD = wd[pupilGroup];
          return (
            <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"auto" }}>
              {/* Group header */}
              <div data-testid="sw-pupil-header"
                style={{ padding:"14px 18px", background:`linear-gradient(135deg,${pG.from},${pG.to})`, display:"flex", alignItems:"center", gap:12, flexWrap:"wrap", justifyContent:"space-between", flexShrink:0 }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:32 }}>{pG.emoji}</span>
                  <div>
                    <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:"white", lineHeight:1 }}>{pG.name}</div>
                    <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12, color:"rgba(255,255,255,0.62)" }}>{resolvedWeeks.find(w => w.id === resolvedWeekId)?.label ?? `Week ${resolvedWeekId}`} · {pGD.pattern}</div>
                  </div>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <PupilStars stars={pupilStars} />
                  <button className="pbtn" onClick={() => setPupilGroup(null)}
                    style={{ padding:"7px 14px", borderRadius:12, border:"2px solid rgba(255,255,255,0.3)", background:"rgba(0,0,0,0.22)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12 }}>
                    Change group
                  </button>
                </div>
              </div>

              {/* Words preview */}
              <div data-testid="sw-pupil-wordrow"
                style={{ padding:"10px 14px", background:"rgba(255,255,255,0.7)", borderBottom:"1px solid #E5E7EB", display:"flex", gap:8, overflowX:"auto", flexShrink:0, alignItems:"center" }}>
                <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:11, color:"#9CA3AF", whiteSpace:"nowrap" }}>This week:</span>
                {pGD.words.map((w, i) => (
                  <button key={i} className="pbtn" onClick={() => speak(w, { rate:0.78 })}
                    style={{ padding:"6px 14px", borderRadius:20, border:`2px solid ${pG.from}40`, background:"white", color:pG.dark, fontFamily:"'Fredoka One',cursive", fontSize:17, whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:5, boxShadow:`0 2px 8px ${pG.glow}` }}>
                    <HL word={w} hl={pGD.hl} size={17} fg={pG.dark} hlColor={pG.from} />
                    <span style={{ fontSize:11, opacity:0.5 }}>🔊</span>
                  </button>
                ))}
              </div>

              {/* Activity grid */}
              <div style={{ flex:1, padding:"14px", display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))", gap:11, alignContent:"start", background:"linear-gradient(160deg,#FFF5F8 0%,#FFFBF0 35%,#F0FAF5 65%,#F5F0FF 100%)" }}>
                {[
                  { id:"look",      emoji:"👁",  label:"Look & Learn",  desc:"Look · Cover · Write · Check — guided step by step",  col:"#10B981", dark:"#065F46" },
                  { id:"jumble",    emoji:"🔤", label:"Jumble",         desc:"Tap the letters to spell the word correctly",          col:"#F472B6", dark:"#831843" },
                  { id:"spot",      emoji:"🔍", label:"Spot It",        desc:"Which spelling is right? Tap to choose",               col:"#F43F5E", dark:"#881337" },
                  { id:"build",     emoji:"🧩", label:"Build It",       desc:"Fill in the missing letters and reveal",               col:"#06B6D4", dark:"#164E63" },
                  { id:"sentences", emoji:"✍️",  label:"Sentences",      desc:"Use each word in a sentence — write in your jotter",   col:"#A855F7", dark:"#581C87" },
                ].map(act => (
                  <button key={act.id} data-testid={`sw-act-${act.id}`} className="pbtn"
                    onClick={() => enterPupilActivity(act.id)}
                    style={{ borderRadius:18, border:`2px solid ${act.col}40`, background:"white", padding:"18px 18px", display:"flex", alignItems:"center", gap:14, minHeight:96, cursor:"pointer", textAlign:"left", boxShadow:`0 4px 16px ${act.col}20` }}>
                    <span style={{ fontSize:38, flexShrink:0 }}>{act.emoji}</span>
                    <div>
                      <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:act.dark, marginBottom:3 }}>{act.label}</div>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:13, color:"#6B7280", lineHeight:1.35 }}>{act.desc}</div>
                    </div>
                    <span style={{ marginLeft:"auto", fontSize:20, color:`${act.col}60`, flexShrink:0 }}>›</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* ── ACTIVE ACTIVITIES ── */}
        {pupilGroup && pupilActivity && !pupilComplete && (() => {
          const pG = resolvedGroups.find(g => g.key === pupilGroup) || resolvedGroups[0];
          const pGD = wd[pupilGroup];
          const pWords = pGD.words;

          // ══ LOOK & LEARN ══
          if (pupilActivity === "look") {
            const word = pWords[lcwcPWordIdx];
            const note = getNote(word);
            const syls = (Array.isArray(note.syllables) && note.syllables.length) ? note.syllables : autoSyllables(word);
            const wordFontSize = Math.min(88, Math.max(42, Math.floor(520 / word.length)));

            return (
              <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
                <ActivityHeader g={pG} wordNum={lcwcPWordIdx + 1} onBack={() => setPupilActivity(null)} />
                <div style={{ flex:1, overflow:"auto" }}>
                  <div data-testid="sw-lcwc-look" key={`${lcwcPWordIdx}-${lcwcPStep}`}
                    style={{ minHeight:"100%", background:pG.light, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px 20px 32px", gap:0, animation:"fadeSlideUp 0.35s ease forwards" }}>

                    <div data-testid="sw-lcwc-progress" style={{ width:"100%", maxWidth:480, marginBottom:24 }}>
                      <ProgressBar pct={(lcwcPWordIdx / 5) * 100} color="rgba(255,255,255,0.65)" />
                    </div>

                    {lcwcPStep === "look" && (<>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13, color:pG.from, letterSpacing:2, textTransform:"uppercase", marginBottom:18 }}>👁 Look carefully</div>
                      <div style={{ marginBottom:14 }}>
                        <HL word={word} hl={pGD.hl} size={wordFontSize} fg={pG.dark} hlColor={pG.from} />
                      </div>
                      <div style={{ display:"flex", gap:7, alignItems:"center", marginBottom:10, flexWrap:"wrap", justifyContent:"center" }}>
                        {syls.map((s, i) => (
                          <span key={i} style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:pG.dark }}>
                            {i > 0 && <span style={{ color:`${pG.from}60`, margin:"0 4px" }}>–</span>}{s}
                          </span>
                        ))}
                      </div>
                      {pGD.hl && (
                        <div style={{ marginBottom:10, padding:"4px 16px", borderRadius:20, background:"white", border:`2px solid ${pG.from}40` }}>
                          <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:13, color:pG.dark }}>Pattern: {pGD.pattern}</span>
                        </div>
                      )}
                      <button data-testid="sw-lcwc-speak" className="pbtn"
                        onClick={() => speak(word, { rate:0.78 })}
                        style={{ marginTop:8, marginBottom:20, padding:"14px 28px", borderRadius:18, border:`3px solid ${pG.from}`, background:"white", color:pG.from, fontFamily:"'Fredoka One',cursive", fontSize:20, boxShadow:`0 4px 18px ${pG.glow}` }}>
                        🔊 Hear it
                      </button>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:15, color:"#6B7280", textAlign:"center", marginBottom:22 }}>
                        Look carefully. Say it. Count the letters.
                      </div>
                      <button data-testid="sw-lcwc-ready" className="pbtn"
                        onClick={() => setLcwcPStep("cover")}
                        style={{ padding:"18px 0", borderRadius:20, border:"none", background:`linear-gradient(135deg,${pG.from},${pG.to})`, color:"white", fontFamily:"'Fredoka One',cursive", fontSize:22, boxShadow:`0 6px 24px ${pG.glow}`, width:"100%", maxWidth:420 }}>
                        I'm ready — cover it! ✋
                      </button>
                    </>)}

                    {lcwcPStep === "cover" && (<>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13, color:pG.from, letterSpacing:2, textTransform:"uppercase", marginBottom:20 }}>✋ Cover and write</div>
                      <div data-testid="sw-lcwc-cover" style={{ marginBottom:8, padding:"20px 28px", borderRadius:20, background:"white", border:`3px dashed ${pG.from}` }}>
                        <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:38, color:`${pG.from}40`, letterSpacing:10 }}>{Array.from(word).map(() => "_").join("  ")}</span>
                      </div>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:13, color:"#9CA3AF", marginBottom:22 }}>{word.length} letters</div>
                      <div style={{ fontSize:50, animation:"pencilBounce 1.1s ease-in-out infinite", marginBottom:14 }}>✏️</div>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:16, color:"#4B5563", textAlign:"center", marginBottom:26, maxWidth:340 }}>
                        Write the word in your jotter.<br />Take your time!
                      </div>
                      <button data-testid="sw-lcwc-written" className="pbtn"
                        onClick={() => setLcwcPStep("check")}
                        style={{ padding:"18px 0", borderRadius:20, border:"none", background:`linear-gradient(135deg,${pG.from},${pG.to})`, color:"white", fontFamily:"'Fredoka One',cursive", fontSize:22, boxShadow:`0 6px 24px ${pG.glow}`, width:"100%", maxWidth:420 }}>
                        I've written it — check now! 📖
                      </button>
                    </>)}

                    {lcwcPStep === "check" && (<>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:13, color:pG.from, letterSpacing:2, textTransform:"uppercase", marginBottom:18 }}>✅ Check your spelling</div>
                      <div data-testid="sw-lcwc-check" style={{ marginBottom:22, animation:"popIn 0.4s ease forwards" }}>
                        <HL word={word} hl={pGD.hl} size={wordFontSize} fg={pG.dark} hlColor={pG.from} />
                      </div>
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:17, color:"#374151", textAlign:"center", marginBottom:26 }}>How did you do?</div>
                      <div style={{ display:"flex", gap:16, width:"100%", maxWidth:440 }}>
                        <button data-testid="sw-lcwc-got" className="pbtn"
                          onClick={() => advancePupilWord("got", lcwcPWordIdx, "look", word.length)}
                          style={{ flex:1, minHeight:76, borderRadius:18, border:"3px solid #22C55E", background:"rgba(34,197,94,0.18)", color:"#86EFAC", fontFamily:"'Fredoka One',cursive", fontSize:20, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3 }}>
                          <span style={{ fontSize:30 }}>✅</span>Got it!
                        </button>
                        <button data-testid="sw-lcwc-retry" className="pbtn"
                          onClick={() => advancePupilWord("retry", lcwcPWordIdx, "look", word.length)}
                          style={{ flex:1, minHeight:76, borderRadius:18, border:"3px solid #F59E0B", background:"rgba(245,158,11,0.18)", color:"#FCD34D", fontFamily:"'Fredoka One',cursive", fontSize:20, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3 }}>
                          <span style={{ fontSize:30 }}>🔄</span>Not quite
                        </button>
                      </div>
                    </>)}
                  </div>
                </div>
              </div>
            );
          }

          // ══ INTERACTIVE JUMBLE ══
          if (pupilActivity === "jumble") {
            const word = pWords[jumblePWordIdx];
            const scrambled = seededShuffle(word, resolvedWeekId);
            const tapped = jumbleTapped.length === word.length ? jumbleTapped : new Array(word.length).fill(false);
            const answeredLetters = jumbleTapOrder.map(i => scrambled[i]);

            return (
              <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
                <ActivityHeader g={pG} wordNum={jumblePWordIdx + 1} onBack={() => setPupilActivity(null)} />
                <div style={{ flex:1, overflow:"auto", display:"flex", flexDirection:"column", alignItems:"center", padding:"16px 14px 24px", gap:14, background:pG.light }}>

                  <div style={{ width:"100%", maxWidth:500 }}>
                    <ProgressBar pct={(jumblePWordIdx / 5) * 100} color={pG.to} />
                  </div>

                  <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:14, color:pG.from, letterSpacing:2, textTransform:"uppercase" }}>
                    🔤 Tap the letters in order
                  </div>

                  {/* Answer tray */}
                  <div data-testid="sw-jumble-answer" key={`tray-${jumbleShakeKey}`}
                    style={{ display:"flex", gap:7, justifyContent:"center", flexWrap:"wrap", padding:"14px 18px", borderRadius:18, border:`3px solid ${jumbleResult === "correct" ? "#22C55E" : jumbleResult === "wrong" ? "#EF4444" : `${pG.from}40`}`, background: jumbleResult === "correct" ? "rgba(34,197,94,0.1)" : jumbleResult === "wrong" ? "rgba(239,68,68,0.08)" : "white", animation: jumbleResult === "correct" ? "correctGlow 0.6s ease forwards" : jumbleShakeKey > 0 && jumbleResult === null ? "shakeX 0.5s ease" : "none", minWidth:180, maxWidth:500, width:"100%", boxShadow:"0 2px 12px rgba(0,0,0,0.06)" }}>
                    {Array.from(word).map((_, i) => (
                      <div key={i} style={{ width:Math.min(56, Math.floor(480 / word.length)), height:64, borderRadius:13, border:`2.5px solid ${answeredLetters[i] ? `${pG.from}80` : `${pG.from}25`}`, background: answeredLetters[i] ? `${pG.from}15` : pG.light, display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:28, color: answeredLetters[i] ? pG.dark : `${pG.from}40` }}>{answeredLetters[i] || "_"}</span>
                      </div>
                    ))}
                  </div>

                  {pGD.hl && (
                    <div style={{ padding:"4px 14px", borderRadius:20, background:"white", border:`1px solid ${pG.from}30` }}>
                      <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12, color:pG.dark }}>Look for: <strong style={{ color:pG.from }}>{Array.isArray(pGD.hl) ? pGD.hl.join(" or ") : pGD.hl}</strong></span>
                    </div>
                  )}

                  {/* Feedback messages */}
                  {jumbleResult === "correct" && (
                    <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:"#059669", animation:"bounceIn 0.5s ease forwards" }}>🎉 Yes! That's right!</div>
                  )}
                  {jumbleGaveUp && !jumbleResult && (
                    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                      <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:13, color:"#6B7280" }}>The word is:</span>
                      <HL word={word} hl={pGD.hl} size={44} fg={pG.dark} hlColor={pG.from} />
                    </div>
                  )}

                  {/* Letter tiles */}
                  {!jumbleResult && !jumbleGaveUp && (
                    <div style={{ display:"flex", gap:9, flexWrap:"wrap", justifyContent:"center", maxWidth:500 }}>
                      {scrambled.map((letter, i) => (
                        <button key={i} data-testid={`sw-jumble-tile-${i}`} className="pbtn"
                          disabled={tapped[i]}
                          onClick={() => {
                            if (tapped[i]) return;
                            const newOrder = [...jumbleTapOrder, i];
                            const newTapped = [...tapped]; newTapped[i] = true;
                            setJumbleTapOrder(newOrder); setJumbleTapped(newTapped);
                            if (newOrder.length === word.length) {
                              const attempt = newOrder.map(idx => scrambled[idx]).join("");
                              if (attempt === word) {
                                setJumbleResult("correct");
                                setPupilStars(prev => ({ ...prev, [jumblePWordIdx]: "got" }));
                              } else {
                                setJumbleShakeKey(k => k + 1);
                                setTimeout(() => {
                                  setJumbleTapOrder([]); setJumbleTapped(new Array(word.length).fill(false));
                                }, 650);
                              }
                            }
                          }}
                          style={{ width:56, height:66, borderRadius:14, border:`3px solid ${tapped[i] ? `${pG.from}15` : pG.from}`, background: tapped[i] ? pG.light : `linear-gradient(155deg,${pG.from},${pG.to})`, color: tapped[i] ? `${pG.from}40` : "white", fontFamily:"'Fredoka One',cursive", fontSize:28, boxShadow: tapped[i] ? "none" : `0 4px 14px ${pG.glow}`, opacity: tapped[i] ? 0.5 : 1 }}>
                          {letter}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Action row */}
                  <div style={{ display:"flex", gap:10, flexWrap:"wrap", justifyContent:"center", marginTop:4 }}>
                    <button className="pbtn" onClick={() => speak(word, { rate:0.72 })}
                      style={{ padding:"12px 22px", borderRadius:16, border:`2px solid ${pG.from}40`, background:"white", color:pG.dark, fontFamily:"'Fredoka One',cursive", fontSize:17 }}>
                      🔊 Hear it
                    </button>
                    {!jumbleResult && !jumbleGaveUp && (
                      <button data-testid="sw-jumble-giveup" className="pbtn"
                        onClick={() => { setJumbleGaveUp(true); setPupilStars(prev => ({ ...prev, [jumblePWordIdx]: "retry" })); }}
                        style={{ padding:"12px 22px", borderRadius:16, border:"2px solid #E5E7EB", background:"white", color:"#9CA3AF", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:14 }}>
                        ❓ Give up
                      </button>
                    )}
                    {(jumbleResult === "correct" || jumbleGaveUp) && (
                      <button data-testid="sw-jumble-next" className="pbtn"
                        onClick={() => {
                          if (jumblePWordIdx >= 4) { setPupilComplete(true); }
                          else { resetJumbleForWord(jumblePWordIdx + 1, pWords[jumblePWordIdx + 1].length); }
                        }}
                        style={{ padding:"14px 28px", borderRadius:18, border:"none", background:`linear-gradient(135deg,${pG.from},${pG.to})`, color:"white", fontFamily:"'Fredoka One',cursive", fontSize:20, boxShadow:`0 4px 18px ${pG.glow}` }}>
                        {jumblePWordIdx >= 4 ? "See my results! 🎉" : "Next word ▶"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          // ══ SPOT IT ══
          if (pupilActivity === "spot") {
            const word = pWords[spotPWordIdx];
            const mistake = pGD.mistakes[spotPWordIdx];
            const leftIsCorrect = (spotPWordIdx + resolvedWeekId) % 2 === 0;

            return (
              <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
                <ActivityHeader g={pG} wordNum={spotPWordIdx + 1} onBack={() => setPupilActivity(null)} />
                <div style={{ flex:1, overflow:"auto", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"20px 16px 28px", gap:18, background:pG.light }}>

                  <div style={{ width:"100%", maxWidth:480 }}>
                    <ProgressBar pct={(spotPWordIdx / 5) * 100} color={pG.to} />
                  </div>

                  <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:17, color:pG.dark, textAlign:"center" }}>
                    🔍 Which spelling is correct?
                  </div>

                  <div style={{ display:"flex", gap:14, width:"100%", maxWidth:480, flexWrap:"wrap" }}>
                    {[
                      { label: leftIsCorrect ? word : mistake, isCorrect: leftIsCorrect },
                      { label: leftIsCorrect ? mistake : word,  isCorrect: !leftIsCorrect },
                    ].map((opt, oi) => {
                      const chosen = spotPChoice !== null;
                      const wasChosen = (opt.isCorrect && spotPChoice === "correct") || (!opt.isCorrect && spotPChoice === "wrong");
                      const bCol = !chosen ? pG.from : opt.isCorrect ? "#22C55E" : wasChosen ? "#EF4444" : "#E5E7EB";
                      const bg = !chosen ? "white" : opt.isCorrect ? "rgba(34,197,94,0.1)" : wasChosen ? "rgba(239,68,68,0.08)" : "#F9FAFB";
                      return (
                        <button key={oi}
                          data-testid={opt.isCorrect ? "sw-spot-card-correct" : "sw-spot-card-wrong"}
                          className="pbtn" disabled={chosen}
                          onClick={() => { setSpotPChoice(opt.isCorrect ? "correct" : "wrong"); setPupilStars(prev => ({ ...prev, [spotPWordIdx]: opt.isCorrect ? "got" : "retry" })); }}
                          style={{ flex:"1 1 180px", minHeight:110, borderRadius:20, border:`3px solid ${bCol}`, background:bg, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8, padding:"18px 12px", cursor: chosen ? "default" : "pointer", boxShadow: !chosen ? `0 4px 22px ${pG.glow}` : "none" }}>
                          <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:30, color: chosen ? (opt.isCorrect ? "#059669" : "#DC2626") : pG.dark, textDecoration: !opt.isCorrect && chosen ? "line-through" : "none" }}>
                            {opt.isCorrect && chosen ? <HL word={opt.label} hl={pGD.hl} size={30} fg={pG.dark} hlColor={pG.from} /> : opt.label}
                          </span>
                          {chosen && <span style={{ fontSize:26 }}>{opt.isCorrect ? "✅" : wasChosen ? "❌" : ""}</span>}
                        </button>
                      );
                    })}
                  </div>

                  {spotPChoice !== null && (
                    <div style={{ textAlign:"center", animation:"fadeSlideUp 0.3s ease forwards", display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
                      {spotPChoice === "correct"
                        ? <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:"#059669" }}>✅ Brilliant — that's right!</div>
                        : <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:8 }}>
                            <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:20, color:"#DC2626" }}>❌ Not quite — the correct spelling is:</div>
                            <HL word={word} hl={pGD.hl} size={36} fg={pG.dark} hlColor={pG.from} />
                          </div>
                      }
                      <button data-testid="sw-spot-next" className="pbtn"
                        onClick={() => { if (spotPWordIdx >= 4) { setPupilComplete(true); } else { setSpotPWordIdx(i => i + 1); setSpotPChoice(null); } }}
                        style={{ padding:"14px 32px", borderRadius:18, border:"none", background:`linear-gradient(135deg,${pG.from},${pG.to})`, color:"white", fontFamily:"'Fredoka One',cursive", fontSize:20, boxShadow:`0 4px 18px ${pG.glow}` }}>
                        {spotPWordIdx >= 4 ? "See my results! 🎉" : "Next word ▶"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          }

          // ══ BUILD IT ══
          if (pupilActivity === "build") {
            const word = pWords[buildPWordIdx];
            const wordFontSize = Math.min(68, Math.max(32, Math.floor(480 / word.length)));

            return (
              <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
                <ActivityHeader g={pG} wordNum={buildPWordIdx + 1} onBack={() => setPupilActivity(null)} />
                <div style={{ flex:1, overflow:"auto", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"20px 16px 28px", gap:18, background:pG.light }}>

                  <div style={{ width:"100%", maxWidth:480 }}>
                    <ProgressBar pct={(buildPWordIdx / 5) * 100} color={pG.to} />
                  </div>

                  <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:15, color:pG.from, textAlign:"center" }}>
                    🧩 Fill in the missing letters!
                  </div>

                  <div data-testid="sw-build-gap"
                    style={{ padding:"22px 28px", borderRadius:20, background:"white", border:`3px ${buildPRevealed ? `solid ${pG.from}` : `dashed ${pG.from}60`}`, textAlign:"center", animation: buildPRevealed ? "popIn 0.4s ease forwards" : "none", minWidth:220, boxShadow:buildPRevealed ? `0 4px 18px ${pG.glow}` : "none" }}>
                    {buildPRevealed
                      ? <HL word={word} hl={pGD.hl} size={wordFontSize} fg={pG.dark} hlColor={pG.from} />
                      : <span style={{ fontFamily:"'Fredoka One',cursive", fontSize:wordFontSize, color:pG.dark, letterSpacing:5 }}>{makeGap(word, pGD.hl)}</span>
                    }
                  </div>

                  {pGD.hl && !buildPRevealed && (
                    <div style={{ padding:"8px 18px", borderRadius:16, background:"white", border:`1.5px solid ${pG.from}30` }}>
                      <span style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:14, color:pG.dark }}>
                        💡 Missing: the <strong style={{ color:pG.from }}>{Array.isArray(pGD.hl) ? pGD.hl.join(" or ") : pGD.hl}</strong> sound
                      </span>
                    </div>
                  )}

                  <button className="pbtn" onClick={() => speak(word, { rate:0.75 })}
                    style={{ padding:"12px 24px", borderRadius:16, border:`2px solid ${pG.from}40`, background:"white", color:pG.dark, fontFamily:"'Fredoka One',cursive", fontSize:18 }}>
                    🔊 Hear the word
                  </button>

                  {!buildPRevealed && (
                    <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:14, color:"#6B7280", textAlign:"center", maxWidth:340 }}>
                      Write the complete word in your jotter, then tap Reveal to check.
                    </div>
                  )}

                  <div style={{ display:"flex", gap:12 }}>
                    {!buildPRevealed && (
                      <button data-testid="sw-build-reveal" className="pbtn"
                        onClick={() => { setBuildPRevealed(true); setPupilStars(prev => ({ ...prev, [buildPWordIdx]: "got" })); }}
                        style={{ padding:"14px 32px", borderRadius:18, border:"none", background:`linear-gradient(135deg,${pG.from},${pG.to})`, color:"white", fontFamily:"'Fredoka One',cursive", fontSize:20, boxShadow:`0 4px 18px ${pG.glow}` }}>
                        ✅ Reveal answer
                      </button>
                    )}
                    {buildPRevealed && (
                      <button data-testid="sw-build-next" className="pbtn"
                        onClick={() => { if (buildPWordIdx >= 4) { setPupilComplete(true); } else { setBuildPWordIdx(i => i + 1); setBuildPRevealed(false); } }}
                        style={{ padding:"14px 32px", borderRadius:18, border:"none", background:`linear-gradient(135deg,${pG.from},${pG.to})`, color:"white", fontFamily:"'Fredoka One',cursive", fontSize:20, boxShadow:`0 4px 18px ${pG.glow}` }}>
                        {buildPWordIdx >= 4 ? "See my results! 🎉" : "Next word ▶"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          // ══ SENTENCES ══
          if (pupilActivity === "sentences") {
            const word = pWords[sentPWordIdx];
            const note = getNote(word);
            const stems = (note.stems && note.stems.length ? note.stems : defaultStems(word)).slice(0, 3);
            const ticked = sentPTicked[sentPWordIdx] || [false, false, false];
            const allTicked = ticked.every(t => t);
            const wordFontSize = Math.min(66, Math.max(34, Math.floor(480 / word.length)));

            return (
              <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
                <ActivityHeader g={pG} wordNum={sentPWordIdx + 1} onBack={() => setPupilActivity(null)} />
                <div style={{ flex:1, overflow:"auto", display:"flex", flexDirection:"column", alignItems:"center", padding:"18px 16px 28px", gap:14, background:pG.light }}>

                  <div style={{ width:"100%", maxWidth:560 }}>
                    <ProgressBar pct={(sentPWordIdx / 5) * 100} color={pG.to} />
                  </div>

                  <div data-testid="sw-sent-word"
                    style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:10, padding:"16px 22px", borderRadius:20, background:"white", border:`3px solid ${pG.from}`, width:"100%", maxWidth:520, boxShadow:`0 4px 18px ${pG.glow}` }}>
                    <HL word={word} hl={pGD.hl} size={wordFontSize} fg={pG.dark} hlColor={pG.from} />
                    <button className="pbtn" onClick={() => speak(word, { rate:0.75 })}
                      style={{ padding:"10px 22px", borderRadius:14, border:`2px solid ${pG.from}40`, background:pG.light, color:pG.dark, fontFamily:"'Fredoka One',cursive", fontSize:18 }}>
                      🔊 Hear it
                    </button>
                  </div>

                  <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:14, color:"#6B7280", textAlign:"center" }}>
                    ✍️ Write each sentence in your jotter, then tick it off.
                  </div>

                  <div style={{ width:"100%", maxWidth:560, display:"flex", flexDirection:"column", gap:10 }}>
                    {stems.map((stem, i) => (
                      <button key={i} data-testid={`sw-sent-tick-${i}`} className="pbtn"
                        onClick={() => {
                          const next = [...ticked]; next[i] = !next[i];
                          const updated = { ...sentPTicked, [sentPWordIdx]: next };
                          setSentPTicked(updated);
                          if (next.every(t => t)) setPupilStars(prev => ({ ...prev, [sentPWordIdx]: "got" }));
                        }}
                        style={{ padding:"14px 16px", borderRadius:16, border:`2.5px solid ${ticked[i] ? "#22C55E" : `${pG.from}30`}`, background: ticked[i] ? "rgba(34,197,94,0.08)" : "white", display:"flex", alignItems:"flex-start", gap:14, textAlign:"left", boxShadow:"0 1px 6px rgba(0,0,0,0.05)" }}>
                        <span style={{ fontSize:28, flexShrink:0, marginTop:1 }}>{ticked[i] ? "✅" : "⬜"}</span>
                        <span data-testid={`sw-sent-stem-${i}`}
                          style={{ fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:15, color: ticked[i] ? "#9CA3AF" : pG.dark, lineHeight:1.5, textDecoration: ticked[i] ? "line-through" : "none", textDecorationColor:"#D1D5DB" }}>
                          {stem}
                        </span>
                      </button>
                    ))}
                  </div>

                  {allTicked && (
                    <div style={{ animation:"fadeSlideUp 0.35s ease forwards", display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
                      <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:"#059669" }}>🎉 Brilliant writing!</div>
                      <button data-testid="sw-sent-next" className="pbtn"
                        onClick={() => { if (sentPWordIdx >= 4) { setPupilComplete(true); } else { setSentPWordIdx(i => i + 1); } }}
                        style={{ padding:"14px 32px", borderRadius:18, border:"none", background:`linear-gradient(135deg,${pG.from},${pG.to})`, color:"white", fontFamily:"'Fredoka One',cursive", fontSize:20, boxShadow:`0 4px 18px ${pG.glow}` }}>
                        {sentPWordIdx >= 4 ? "See my results! 🎉" : "Next word ▶"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          }

          return null;
        })()}

        {/* ── COMPLETION SCREEN ── */}
        {pupilGroup && pupilActivity && pupilComplete && (() => {
          const pG = resolvedGroups.find(g => g.key === pupilGroup) || resolvedGroups[0];
          const gotCount = Object.values(pupilStars).filter(s => s === "got").length;
          const confettiCols = ["#F472B6","#FB923C","#FBBF24","#34D399","#38BDF8","#A78BFA","#F472B6","#FB923C","#34D399","#38BDF8","#FBBF24","#A78BFA","#F472B6","#34D399","#38BDF8","#FB923C","#A78BFA","#FBBF24"];
          return (
            <div data-testid="sw-complete-screen"
              style={{ flex:1, position:"relative", overflow:"hidden", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"linear-gradient(160deg,#FFF5F8 0%,#FFFBF0 35%,#F0FAF5 65%,#F5F0FF 100%)", padding:"28px 20px", gap:18 }}>

              {/* Confetti dots — 18 dots, all 6 pastel colours */}
              {confettiCols.map((c, i) => (
                <div key={i} style={{ position:"absolute", width:Math.max(8, 8 + (i % 5) * 3), height:Math.max(8, 8 + (i % 5) * 3), borderRadius:"50%", background:c, top:`${(i * 17 + 4) % 90}%`, left:`${(i * 23 + 3) % 94}%`, animation:`confettiFloat ${1.4 + (i % 4) * 0.25}s ease ${(i % 6) * 0.12}s both`, pointerEvents:"none" }} />
              ))}

              <div style={{ fontSize:80, animation:"bounceIn 0.65s ease forwards" }}>🎉</div>

              {/* Card */}
              <div style={{ background:"white", borderRadius:28, border:`3px solid ${pG.from}`, boxShadow:`0 10px 40px ${pG.glow}`, overflow:"hidden", width:"100%", maxWidth:440 }}>
                <div style={{ background:`linear-gradient(135deg,${pG.from},${pG.to})`, padding:"20px 24px", textAlign:"center" }}>
                  <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:"clamp(28px,5vw,44px)", color:"white", lineHeight:1.1, textShadow:"0 2px 6px rgba(0,0,0,0.2)" }}>Well done!</div>
                </div>
                <div style={{ padding:"20px 24px", display:"flex", flexDirection:"column", alignItems:"center", gap:14 }}>
                  <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:17, color:pG.dark, textAlign:"center" }}>
                    You've practised all 5 words!
                  </div>
                  <div style={{ padding:"12px 24px", borderRadius:16, background:pG.light, border:`2px solid ${pG.from}30` }}>
                    <PupilStars stars={pupilStars} />
                  </div>
                  <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:26, color:pG.dark }}>{gotCount} out of 5 ✅</div>
                </div>
              </div>

              <div style={{ display:"flex", gap:14, flexWrap:"wrap", justifyContent:"center" }}>
                <button data-testid="sw-complete-activities" className="pbtn"
                  onClick={() => { setPupilActivity(null); setPupilStars({}); setPupilComplete(false); }}
                  style={{ padding:"15px 26px", borderRadius:18, border:`3px solid ${pG.from}40`, background:"white", color:pG.dark, fontFamily:"'Fredoka One',cursive", fontSize:19 }}>
                  Try another activity
                </button>
                <button data-testid="sw-complete-again" className="pbtn"
                  onClick={() => enterPupilActivity(pupilActivity)}
                  style={{ padding:"15px 26px", borderRadius:18, border:"none", background:`linear-gradient(135deg,${pG.from},${pG.to})`, color:"white", fontFamily:"'Fredoka One',cursive", fontSize:19, boxShadow:`0 6px 24px ${pG.glow}` }}>
                  Do this one again 🔁
                </button>
              </div>
            </div>
          );
        })()}

      </div>{/* end pupil mode */}

    </div>
  );
}
