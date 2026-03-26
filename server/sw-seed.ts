/**
 * Spelling Wall seed — converts legacy hardcoded data into DB rows.
 * Runs once on startup if sw_classes table is empty.
 */
import { db } from "./db";
import { swClasses } from "@shared/schema";
import { swStorage } from "./sw-storage";
import { log } from "./index";
import { sql } from "drizzle-orm";

// ─── Legacy data ─────────────────────────────────────────────────────────────

const LEGACY_GROUPS = [
  { key: "ss", name: "Super Spellers", emoji: "⭐", colorSlot: 0 },
  { key: "mm", name: "Masterminds",    emoji: "🧠", colorSlot: 4 },
  { key: "gg", name: "Genius Gems",    emoji: "💎", colorSlot: 2 },
];

const LEGACY_WEEKS = [
  { id: 4,  label: "Wk 4",  dates: "26 Jan" },
  { id: 5,  label: "Wk 5",  dates: "2 Feb"  },
  { id: 6,  label: "Wk 6",  dates: "9 Feb"  },
  { id: 8,  label: "Wk 8",  dates: "23 Feb" },
  { id: 9,  label: "Wk 9",  dates: "2 Mar"  },
  { id: 10, label: "Wk 10", dates: "9 Mar"  },
  { id: 11, label: "Wk 11", dates: "16 Mar" },
  { id: 12, label: "Wk 12", dates: "23 Mar" },
];

const LEGACY_DATA: Record<number, Record<string, {
  set: string; pattern: string; hl: string | string[] | null;
  words: string[]; mistakes: string[];
  dictation: { quick: string; standard: string; challenge: string };
}>> = {
  4: {
    ss: { set:"Set 14", pattern:"ti = /sh/", hl:"ti",
      words:["patient","station","position","fraction","national"],
      mistakes:["payshent","stashon","poshition","frackshon","nashonal"],
      dictation:{quick:"I was patient at the busy station.",standard:"The national team stayed patient and moved into the best position at the station.",challenge:"The national team had to be patient as they waited at the station, carefully working out their position on the pitch. They were only leading by a fraction of a point."}},
    mm: { set:"Set 14", pattern:"ti = /sh/", hl:"ti",
      words:["nation","action","option","mention","section"],
      mistakes:["nashon","acshon","opshon","menshon","secshon"],
      dictation:{quick:"The best option was to take action.",standard:"In the final section, he forgot to mention the action the nation needed to take.",challenge:"In the final section of the speech, the leader of the nation explained there was only one option left — to take immediate action. He forgot to mention this at first, but the crowd understood."}},
    gg: { set:"Set 14", pattern:"ou/ow = /ow/", hl:["ou","ow"],
      words:["out","shout","cloud","down","town"],
      mistakes:["owt","showt","clowd","doun","toun"],
      dictation:{quick:"A big cloud came down over the town.",standard:"A shout rang out across the town as a dark cloud rolled down from the hills.",challenge:"There was a loud shout from the crowd gathered in the town centre as an enormous cloud came rolling down from the hills. Everyone rushed out of the shops before the rain came pouring down."}},
  },
  5: {
    ss: { set:"Set 15", pattern:"si = /sh//zh/", hl:"si",
      words:["mansion","expansion","dimension","television","occasion"],
      mistakes:["manshon","expanshon","dimenshon","televishon","ocashon"],
      dictation:{quick:"We watched television on a special occasion.",standard:"On this occasion, the television showed the expansion of the mansion in three dimensions.",challenge:"It was a very special occasion when the television programme explored the remarkable expansion of the old mansion. The presenter walked through every dimension of the building, pointing out the original features."}},
    mm: { set:"Set 15", pattern:"si = /sh//zh/", hl:"si",
      words:["session","mission","vision","pension","tension"],
      mistakes:["seshon","mishon","vishon","penshon","tenshon"],
      dictation:{quick:"The team felt tension during the long session.",standard:"There was real tension in the session as they debated the pension mission and shared their vision.",challenge:"During the final session, the tension in the room was clear as the team reviewed their mission — to secure a fair pension for all workers. They had a shared vision, but reaching agreement proved difficult."}},
    gg: { set:"Set 15", pattern:"Silent Letters", hl:null,
      words:["know","knock","wrap","lamb","sign"],
      mistakes:["no","nock","rap","lam","sine"],
      dictation:{quick:"I know how to wrap a gift.",standard:"I know that the sign means you should knock gently, just as you would when handling a lamb.",challenge:"Follow the sign carefully and knock three times before entering. You must know that the tiny lamb inside needs you to wrap it in a warm blanket — handle it gently and it will soon recover."}},
  },
  6: {
    ss: { set:"Set 16", pattern:"ei/eigh = /ai/", hl:["eigh","ei"],
      words:["neighbour","freight","reindeer","eighteen","eighty"],
      mistakes:["naybour","frayt","rayndeer","ayteen","ayty"],
      dictation:{quick:"My neighbour is eighty years old.",standard:"My neighbour, who is almost eighty, counted eighteen reindeer pulling a freight sledge.",challenge:"My elderly neighbour, who turned eighty last month, told me she once counted eighteen reindeer in a field near a freight depot. She said it was the most magical thing she had ever seen."}},
    mm: { set:"Set 16", pattern:"ei/eigh = /ai/", hl:["eigh","ei"],
      words:["eight","weigh","sleigh","neigh","weight"],
      mistakes:["ayt","way","slay","nay","wayt"],
      dictation:{quick:"The horse began to neigh when it felt the weight.",standard:"The horse gave a loud neigh as it pulled the sleigh, struggling under the weight of eight heavy crates.",challenge:"The horse began to neigh loudly as it strained to pull the sleigh across the snowy field. The driver had not thought to weigh the load — all eight crates were far too heavy for one animal to manage."}},
    gg: { set:"Set 16", pattern:"tch = /ch/", hl:"tch",
      words:["catch","match","fetch","witch","hutch"],
      mistakes:["cach","mach","fech","wich","huch"],
      dictation:{quick:"I had to fetch the ball to catch it.",standard:"During the match, the dog ran to fetch the ball before the witch escaped from the hutch.",challenge:"During the match, the dog raced to fetch the ball that had landed deep in the bushes. When it finally returned, the children cheered — they had started to think the ball had vanished, like something from a witch's hutch."}},
  },
  8: {
    ss: { set:"Set 18", pattern:"ture = /chə/", hl:"ture",
      words:["adventure","temperature","architecture","manufacture","literature"],
      mistakes:["adventcher","tempercher","arkitekcher","manufacher","literacher"],
      dictation:{quick:"We read some literature about a big adventure.",standard:"The literature described an adventure through stunning architecture in extreme temperature.",challenge:"The literature was full of exciting adventure, describing a journey through ancient cities where the architecture was breathtaking. The temperature was scorching, and the travellers marvelled at how people managed to manufacture such magnificent buildings."}},
    mm: { set:"Set 18", pattern:"ture = /chə/", hl:"ture",
      words:["picture","nature","creature","mixture","capture"],
      mistakes:["pikcher","naicher","creacher","mixcher","capcher"],
      dictation:{quick:"I took a picture of the creature in nature.",standard:"The photographer set out to capture a picture of the rare creature in its natural habitat.",challenge:"The nature documentary team spent three weeks trying to capture a clear picture of the elusive creature. When they finally filmed it, the footage showed a remarkable mixture of colours that no one had ever seen before."}},
    gg: { set:"Set 17", pattern:"wr = /r/", hl:"wr",
      words:["write","wrong","wrap","wrist","wrote"],
      mistakes:["rite","rong","rap","rist","rote"],
      dictation:{quick:"She wrote the wrong word on her wrist.",standard:"She wrote a reminder on her wrist so she would not get it wrong, but wrapped it up by mistake.",challenge:"She wrote the instructions carefully so she would not get anything wrong. Later, she wrapped the gift and wrote a message on the card, even though her wrist was still sore from the morning."}},
  },
  9: {
    ss: { set:"Set 17", pattern:"o = /u/", hl:"o",
      words:["stomach","accomplish","comfort","frontier","government"],
      mistakes:["stumack","acumplish","cumfort","frunteer","guvurnment"],
      dictation:{quick:"The government worked hard to comfort the people.",standard:"The government aimed to accomplish a mission on the frontier and bring comfort to those in need.",challenge:"The government announced a bold plan to accomplish what no leader had managed before — bringing comfort to the people on the cold northern frontier. Many had an uneasy feeling in the pit of their stomach, but most were hopeful."}},
    mm: { set:"Set 17", pattern:"o = /u/", hl:"o",
      words:["come","some","mother","other","brother"],
      mistakes:["cum","sum","muther","uther","bruther"],
      dictation:{quick:"My mother asked my brother and some others to come in.",standard:"My mother told my brother and some of the other children to come inside before the rain started.",challenge:"My mother called from the doorway, asking my brother and some of the other children to come inside. Unlike the others, my brother was reluctant to stop playing — but in the end, he came."}},
    gg: { set:"Set 18", pattern:"ea = /e/", hl:"ea",
      words:["head","bread","dead","ready","heavy"],
      mistakes:["hed","bred","ded","reddy","hevy"],
      dictation:{quick:"The heavy bread was ready to eat.",standard:"She shook her head — the heavy loaf of bread was not ready, and the dead leaves had not been swept up.",challenge:"She shook her head as she lifted the heavy tray of bread from the oven — it was finally ready and smelled wonderful. Outside, the garden was covered in dead leaves, but that job could wait until after lunch."}},
  },
  10: {
    ss: { set:"Set 19", pattern:"ie = /ee/", hl:"ie",
      words:["achieve","retrieve","believe","relieve","grief"],
      mistakes:["acheeve","retreeve","beleeve","releeve","greef"],
      dictation:{quick:"I believe we can achieve great things.",standard:"She managed to retrieve her notes, which helped to relieve her grief and achieve her goal.",challenge:"Despite her grief after the long competition, she managed to retrieve her focus and believe in herself once more. In the end, she achieved what she had worked so hard for, and the result helped to relieve all the pressure she had been carrying."}},
    mm: { set:"Set 19", pattern:"ie = /ee/", hl:"ie",
      words:["chief","field","shield","yield","brief"],
      mistakes:["cheef","feeld","sheeld","yeeld","breef"],
      dictation:{quick:"The chief held a brief talk in the field.",standard:"The chief gave a brief order for the soldiers to raise their shields and yield the open field.",challenge:"The chief gave a brief but powerful speech at the edge of the field, instructing the soldiers to raise their shields and hold their position. He told them they must never yield, no matter how fierce the battle became."}},
    gg: { set:"Set 19", pattern:"wa = /wo/", hl:"wa",
      words:["want","wash","water","watch","wasp"],
      mistakes:["wont","wosh","woter","wotch","wosp"],
      dictation:{quick:"I want to watch the wasp near the water.",standard:"I want to watch the wasp, but first I need to wash my hands with soap and cold water.",challenge:"I want to warn you — there is a wasp hovering near the water jug on the table. Watch where you put your hand and do not swat at it. Once it has gone, wash your hands carefully before we sit down for lunch."}},
  },
  11: {
    ss: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null,
      words:["station","dimension","neighbour","adventure","achieve"],
      mistakes:["stashon","dimenshon","naybour","adventcher","acheeve"],
      dictation:{quick:"My neighbour went on an adventure to achieve something great.",standard:"My neighbour set off on an adventure from the station, hoping to achieve something beyond any normal dimension.",challenge:"My neighbour left from the station early in the morning, ready for a real adventure. She believed she could achieve her dream of exploring a place that felt like another dimension entirely — and after all her preparation, I had no doubt she would."}},
    mm: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null,
      words:["nation","session","eight","picture","chief"],
      mistakes:["nashon","seshon","ayt","pikcher","cheef"],
      dictation:{quick:"The chief held a session and drew a picture for eight people.",standard:"The chief of the nation called a session and had a picture taken with eight senior members.",challenge:"The chief of the nation called an emergency session with eight of the most senior advisers. A picture was taken at the end to mark the moment — the nation was watching closely, and everyone knew the decisions made in that room would matter."}},
    gg: { set:"Set 20", pattern:"ve = /v/", hl:"ve",
      words:["have","give","live","love","move"],
      mistakes:["hav","giv","liv","luv","muv"],
      dictation:{quick:"I love to give and live in a nice place.",standard:"If you live somewhere you love, you will want to give more and move forward with a happy heart.",challenge:"I love where I live — it is a place where people give freely and look out for one another. We may not have a great deal, but we have warmth, kindness, and a community that refuses to let difficulties make us move apart."}},
  },
  12: {
    ss: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null,
      words:["position","expansion","freight","manufacture","retrieve"],
      mistakes:["poshition","expanshon","frayt","manufacher","retreeve"],
      dictation:{quick:"We had to retrieve the freight from a new position.",standard:"The company hoped to manufacture the freight in a new position to allow for the expansion of the site.",challenge:"The workers were asked to retrieve the freight from a new position following the expansion of the warehouse. The company had begun to manufacture its own containers on site, which meant the whole loading process had to change."}},
    mm: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null,
      words:["action","vision","weight","nature","field"],
      mistakes:["acshon","vishon","wayt","naicher","feeld"],
      dictation:{quick:"His vision was to take action in the field.",standard:"His vision was to take action in the field, using the weight of evidence from nature to drive real change.",challenge:"His vision was clear — to take action in the field and protect the natural environment before it was too late. He spent weeks collecting data, and the weight of his evidence proved that something had to be done to preserve this precious stretch of nature."}},
    gg: { set:"Set 21", pattern:"Soft g", hl:["ge","gi"],
      words:["gem","giraffe","gentle","general","giant"],
      mistakes:["jem","jiraff","jentle","jeneral","jiant"],
      dictation:{quick:"The gentle giant found a shiny gem.",standard:"In general, the gentle giant of a giraffe was calm — until it spotted the shiny gem in the grass.",challenge:"In general, the giant giraffe was a gentle creature, moving slowly and gracefully through the trees. But on this particular afternoon, something caught its eye — a gem glinting in the long grass below — and it lowered its enormous head to take a closer look."}},
  },
};

// ─── Seed function ────────────────────────────────────────────────────────────

export async function seedSpellingWall(): Promise<void> {
  try {
    // Check if already seeded
    const existing = await db.select({ id: swClasses.id }).from(swClasses).limit(1);
    if (existing.length > 0) return;

    log("Spelling Wall: seeding Demo Class...", "sw-seed");

    // Create class
    const cls = await swStorage.createClass({
      name: "Demo Class",
      yearLabel: "2025/26",
      termLabel: "Term 2",
    });

    // Create groups
    const groupIdMap = new Map<string, number>();
    for (let i = 0; i < LEGACY_GROUPS.length; i++) {
      const lg = LEGACY_GROUPS[i];
      const g = await swStorage.createGroup(cls.id, {
        name: lg.name,
        emoji: lg.emoji,
        colorSlot: lg.colorSlot,
        sortOrder: i,
      });
      groupIdMap.set(lg.key, g.id);
    }

    // Create weeks and words
    let wordCount = 0;
    for (let wi = 0; wi < LEGACY_WEEKS.length; wi++) {
      const lw = LEGACY_WEEKS[wi];
      const isActive = lw.id === 8; // Week 8 is default active
      const week = await swStorage.createWeek(cls.id, {
        label: lw.label,
        dateRange: lw.dates,
        sortOrder: wi,
        isActive,
      });

      const weekData = LEGACY_DATA[lw.id];
      if (!weekData) continue;

      for (const groupKey of ["ss", "mm", "gg"]) {
        const gd = weekData[groupKey];
        if (!gd) continue;
        const groupId = groupIdMap.get(groupKey)!;

        const hlPattern = Array.isArray(gd.hl)
          ? gd.hl.join(",")
          : gd.hl ?? null;

        for (let wordIdx = 0; wordIdx < gd.words.length; wordIdx++) {
          await swStorage.createWord({
            weekId: week.id,
            groupId,
            word: gd.words[wordIdx],
            focusPattern: gd.pattern,
            hlPattern,
            incorrectForm: gd.mistakes[wordIdx] ?? null,
            dictationSentence: gd.dictation.challenge,
            sortOrder: wordIdx,
          });
          wordCount++;
        }
      }
    }

    log(`Spelling Wall: seeded Demo Class with ${wordCount} words`, "sw-seed");
  } catch (err) {
    log(`Spelling Wall seed failed: ${err}`, "sw-seed");
  }
}
