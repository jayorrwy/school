import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Home } from "lucide-react";
import { emitEconomyEvent } from "@/modules/economy/api";

/* ─── THEME ─── */
const R = {
  bg: "#041a1a", surface: "#0a2e2e", border: "#0f4f4f",
  accent: "#2dd4bf", accentDark: "#0d9488",
  yellow: "#fde68a", green: "#4ade80", red: "#f87171",
  blue: "#60a5fa", orange: "#fb923c", pink: "#f472b6",
  muted: "#5eada5", text: "#ccfbf1",
  fact: "#3b82f6", inference: "#eab308", opinion: "#f97316",
};
const FONT = "'Fredoka One', cursive";

/* ─── TEXT DATA ─── */
type FIOItem = { statement: string; category: "FACT" | "INFERENCE" | "OPINION"; explain: string };
type TextEntry = {
  title: string;
  body: string;
  tags: string[];
  fio_sort: FIOItem[];
  evidence_questions: string[];
  sequence_cards: string[];
  missing_sentence: { gapText: string; options: string[]; answerIndex: number; explanation: string };
  word_choice: { sentence: string; focusWord: string; questions: string[]; alternatives: string[] };
  chunks: string[][];
};

const TEXTS: TextEntry[] = [
  {
    title: "The Mixed-Up Lunchbox",
    body: "At lunchtime, Rory opened his bag and froze. The lunchbox inside was bright green, but his was blue. He looked around the table. Nobody else seemed worried. Rory felt a hot rush in his cheeks. If he had taken someone's lunch, that would be unfair. He didn't shout, and he didn't hide it. He put the lunchbox on the teacher's desk and asked quietly, 'Can we do a quick check?' A minute later, a pupil called Isla sighed with relief. 'That's mine!' Rory smiled. He hadn't taken the wrong lunchbox on purpose — but he was glad he fixed it honestly.",
    tags: ["honesty", "school", "problem-solving"],
    fio_sort: [
      { statement: "The lunchbox was bright green.", category: "FACT", explain: "This is stated directly in the text." },
      { statement: "Rory was worried about being blamed.", category: "INFERENCE", explain: "We infer this from his hot cheeks and careful action." },
      { statement: "Rory did the right thing.", category: "OPINION", explain: "This is a judgement — others might disagree." },
      { statement: "Rory told the teacher quietly.", category: "FACT", explain: "The text says he 'asked quietly'." },
      { statement: "Rory must have been careless.", category: "INFERENCE", explain: "We can't know — taking the wrong bag was an accident." },
      { statement: "Honesty is always the best policy.", category: "OPINION", explain: "This is a belief, not something the text proves as fact." },
    ],
    evidence_questions: [
      "Find evidence that Rory was worried.",
      "Find a sentence that shows Rory made a good choice.",
      "Find evidence that Isla was relieved.",
    ],
    sequence_cards: [
      "Rory opened his bag and found a green lunchbox.",
      "He looked around but nobody else seemed worried.",
      "He felt embarrassed but didn't hide it.",
      "He put the lunchbox on the teacher's desk.",
      "Isla sighed with relief and said, 'That's mine!'",
    ],
    missing_sentence: {
      gapText: "He didn't shout, and he didn't hide it. [___?___] A minute later, a pupil called Isla sighed with relief.",
      options: [
        "He put the lunchbox on the teacher's desk and asked quietly, 'Can we do a quick check?'",
        "He decided to keep the lunchbox and not say anything.",
        "He ran out of the classroom to find the owner himself.",
      ],
      answerIndex: 0,
      explanation: "The pronoun 'He' connects back to Rory, and the idea of asking for help links to 'a quick check' before Isla is found.",
    },
    word_choice: {
      sentence: "Rory felt a hot rush in his cheeks.",
      focusWord: "hot rush",
      questions: [
        "Why did the author choose 'hot rush' instead of just 'felt embarrassed'?",
        "How does 'hot rush' help the reader feel what Rory feels?",
      ],
      alternatives: ["warm feeling", "sudden wave", "burst of heat"],
    },
    chunks: [
      ["At lunchtime, Rory opened his bag and froze.", "The lunchbox inside was bright green, but his was blue.", "He looked around the table.", "Nobody else seemed worried."],
      ["Rory felt a hot rush in his cheeks.", "If he had taken someone's lunch, that would be unfair.", "He didn't shout, and he didn't hide it."],
      ["He put the lunchbox on the teacher's desk and asked quietly, 'Can we do a quick check?'", "A minute later, a pupil called Isla sighed with relief.", "'That's mine!' Rory smiled.", "He hadn't taken the wrong lunchbox on purpose — but he was glad he fixed it honestly."],
    ],
  },
  {
    title: "The Windy Shortcut",
    body: "On the way home, Ava and Ben tried a shortcut behind the shops. The path was quicker, but it was windy and full of litter. Ben kicked a can and it rolled into a puddle. 'This place is gross,' he said. Ava stopped and looked at the bins near the corner. 'If the bin is overflowing, people might drop rubbish on the ground,' she said. Ben shrugged. 'So what?' Ava took a photo and wrote down the location. 'We could tell the council. Complaining doesn't fix it. Reporting it might.' Ben glanced back at the path. 'Okay. I'll help.'",
    tags: ["community", "environment", "responsibility"],
    fio_sort: [
      { statement: "There was litter on the shortcut path.", category: "FACT", explain: "The text directly states the path was 'full of litter'." },
      { statement: "Ava cared more about the environment than Ben.", category: "INFERENCE", explain: "We infer this from their different reactions to the litter." },
      { statement: "People should always report litter.", category: "OPINION", explain: "This is a belief — not everyone would agree." },
      { statement: "Ava took a photo of the location.", category: "FACT", explain: "The text states this directly." },
      { statement: "The overflowing bin caused the litter.", category: "INFERENCE", explain: "Ava suggests this but it is not stated as certain fact." },
      { statement: "Ben was selfish for not caring at first.", category: "OPINION", explain: "This is a judgement about Ben's character." },
    ],
    evidence_questions: [
      "Find evidence that Ava had a plan to fix the problem.",
      "Find a sentence showing Ben changed his mind.",
      "Find evidence that the environment was in poor condition.",
    ],
    sequence_cards: [
      "Ava and Ben tried a shortcut behind the shops.",
      "Ben kicked a can and said 'This place is gross.'",
      "Ava noticed the overflowing bins.",
      "Ava took a photo and wrote down the location.",
      "Ben agreed to help report it to the council.",
    ],
    missing_sentence: {
      gapText: "Ava took a photo and wrote down the location. [___?___] Ben glanced back at the path.",
      options: [
        "She uploaded it to social media to show everyone.",
        "'We could tell the council. Complaining doesn't fix it. Reporting it might.'",
        "She decided to clean up the litter herself.",
      ],
      answerIndex: 1,
      explanation: "'Reporting it' links logically to contacting the council, and the short punchy sentences match Ava's practical, direct character.",
    },
    word_choice: {
      sentence: "The path was quicker, but it was windy and full of litter.",
      focusWord: "windy",
      questions: [
        "Does 'windy' describe the weather or the path? How can you tell?",
        "How does this word add to the mood of the shortcut?",
      ],
      alternatives: ["twisting", "narrow", "winding"],
    },
    chunks: [
      ["On the way home, Ava and Ben tried a shortcut behind the shops.", "The path was quicker, but it was windy and full of litter.", "Ben kicked a can and it rolled into a puddle.", "'This place is gross,' he said."],
      ["Ava stopped and looked at the bins near the corner.", "'If the bin is overflowing, people might drop rubbish on the ground,' she said.", "Ben shrugged. 'So what?'"],
      ["Ava took a photo and wrote down the location.", "'We could tell the council. Complaining doesn't fix it. Reporting it might.'", "Ben glanced back at the path.", "'Okay. I'll help.'"],
    ],
  },
  {
    title: "The Pencil Snap",
    body: "Liam pressed too hard and his pencil snapped in half. He stared at the broken piece like it had betrayed him. His stomach tightened. He wanted to slam his tray, but he remembered the class rule: 'Pause, breathe, choose.' Liam counted three slow breaths. Then he lifted his hand and asked for a new pencil. When he returned to his work, his letters were still messy — but his voice stayed calm.",
    tags: ["emotions", "self-regulation", "school"],
    fio_sort: [
      { statement: "Liam's pencil broke in two pieces.", category: "FACT", explain: "'Snapped in half' tells us it broke into two." },
      { statement: "Liam felt angry when his pencil broke.", category: "INFERENCE", explain: "We infer anger from 'wanted to slam his tray' — it is not stated directly." },
      { statement: "Liam showed great self-control.", category: "OPINION", explain: "This is a judgement about his behaviour." },
      { statement: "The class had a rule about handling emotions.", category: "FACT", explain: "'Pause, breathe, choose' is described as the class rule." },
      { statement: "Liam's handwriting improved after he calmed down.", category: "INFERENCE", explain: "The text says letters were 'still messy' — the opposite is an incorrect inference." },
      { statement: "It is important to stay calm at school.", category: "OPINION", explain: "This is a belief, not a fact from the text." },
    ],
    evidence_questions: [
      "Find evidence that Liam wanted to react badly but didn't.",
      "Find the sentence that shows the class rule.",
      "Find evidence that Liam stayed in control.",
    ],
    sequence_cards: [
      "Liam pressed too hard and his pencil snapped.",
      "He stared at the broken piece and felt his stomach tighten.",
      "He wanted to slam his tray but remembered the class rule.",
      "He counted three slow breaths.",
      "He lifted his hand and asked for a new pencil.",
    ],
    missing_sentence: {
      gapText: "He wanted to slam his tray, but he remembered the class rule. [___?___] Then he lifted his hand and asked for a new pencil.",
      options: [
        "He decided to give up on his work instead.",
        "Liam counted three slow breaths.",
        "He walked out of the classroom to cool down.",
      ],
      answerIndex: 1,
      explanation: "'Three slow breaths' directly follows from 'Pause, breathe, choose' — the connective 'Then' shows the next step in his calm-down sequence.",
    },
    word_choice: {
      sentence: "He stared at the broken piece like it had betrayed him.",
      focusWord: "betrayed",
      questions: [
        "Why is 'betrayed' a surprising word to use about a pencil?",
        "What does this word tell us about how Liam feels?",
      ],
      alternatives: ["annoyed him", "let him down", "failed him"],
    },
    chunks: [
      ["Liam pressed too hard and his pencil snapped in half.", "He stared at the broken piece like it had betrayed him.", "His stomach tightened."],
      ["He wanted to slam his tray, but he remembered the class rule: 'Pause, breathe, choose.'", "Liam counted three slow breaths."],
      ["Then he lifted his hand and asked for a new pencil.", "When he returned to his work, his letters were still messy — but his voice stayed calm."],
    ],
  },
  {
    title: "The Streetlight Moth",
    body: "A small moth fluttered around a streetlight in tight circles. It looked trapped, but it wasn't. Moths use the moon to travel. The moon is far away, so it stays in one direction. A streetlight is close. If a moth tries to keep it at the same angle, it ends up spiralling. Skye watched and wondered: if lights confuse moths, what else changes for animals at night?",
    tags: ["science", "nature", "explanation"],
    fio_sort: [
      { statement: "The moth flew around the streetlight.", category: "FACT", explain: "The text says it 'fluttered around a streetlight in tight circles'." },
      { statement: "The moth was confused by the streetlight.", category: "INFERENCE", explain: "We infer confusion from its spiralling — the text explains this happens because the light is close." },
      { statement: "It is cruel to leave streetlights on at night.", category: "OPINION", explain: "This is a value judgement not made in the text." },
      { statement: "Moths use the moon to navigate.", category: "FACT", explain: "The text states: 'Moths use the moon to travel.'" },
      { statement: "Skye wanted to rescue the moth.", category: "INFERENCE", explain: "There is no evidence for this — she only 'watched and wondered'." },
      { statement: "Artificial light is the biggest threat to wildlife.", category: "OPINION", explain: "This is a claim that goes beyond anything in the text." },
    ],
    evidence_questions: [
      "Find the sentence that explains WHY moths spiral around lights.",
      "Find evidence that Skye was curious about the natural world.",
      "Find the fact that explains the difference between the moon and a streetlight.",
    ],
    sequence_cards: [
      "A moth flew around a streetlight in tight circles.",
      "Moths normally use the moon to navigate.",
      "Because the moon is far, it stays in one direction.",
      "A streetlight is close, so a moth ends up spiralling.",
      "Skye wondered what else changes for animals at night.",
    ],
    missing_sentence: {
      gapText: "A streetlight is close. [___?___] Skye watched and wondered: if lights confuse moths, what else changes for animals at night?",
      options: [
        "So the moth went home and found the moon instead.",
        "If a moth tries to keep it at the same angle, it ends up spiralling.",
        "Streetlights should be switched off to protect wildlife.",
      ],
      answerIndex: 1,
      explanation: "'If a moth tries to keep it at the same angle' directly extends the explanation about the streetlight being close, using a cause-and-effect structure.",
    },
    word_choice: {
      sentence: "A small moth fluttered around a streetlight in tight circles.",
      focusWord: "fluttered",
      questions: [
        "Why is 'fluttered' a better choice than 'flew' or 'moved'?",
        "What does 'fluttered' suggest about the moth's size and how it moves?",
      ],
      alternatives: ["circled", "spun", "drifted"],
    },
    chunks: [
      ["A small moth fluttered around a streetlight in tight circles.", "It looked trapped, but it wasn't."],
      ["Moths use the moon to travel.", "The moon is far away, so it stays in one direction.", "A streetlight is close.", "If a moth tries to keep it at the same angle, it ends up spiralling."],
      ["Skye watched and wondered: if lights confuse moths, what else changes for animals at night?"],
    ],
  },
  {
    title: "First Day Back",
    body: "Maya stood at the classroom door and took a deep breath. The summer had been long, and things had changed. New seats. New displays. Even a new reading corner rug. She spotted her friend Noor waving from across the room and felt her shoulders drop. Not everything was different. The teacher smiled and said, 'Welcome back. Today we start something new — and that's always exciting.' Maya found a seat next to Noor and opened her jotter. The blank page didn't look so scary now.",
    tags: ["school", "emotions", "friendship"],
    fio_sort: [
      { statement: "Maya's class had a new reading corner rug.", category: "FACT", explain: "The text lists this directly as something new." },
      { statement: "Maya was nervous about coming back to school.", category: "INFERENCE", explain: "We infer this from 'took a deep breath' and 'shoulders drop'." },
      { statement: "Starting something new is always exciting.", category: "OPINION", explain: "This is the teacher's opinion — not everyone would agree." },
      { statement: "Noor was already in the classroom.", category: "FACT", explain: "Maya 'spotted her friend Noor waving from across the room'." },
      { statement: "Maya had been away all summer.", category: "INFERENCE", explain: "We can infer this from 'The summer had been long' but it is not stated as fact." },
      { statement: "Friendship makes hard moments easier.", category: "OPINION", explain: "This is a theme the reader might take from the story — it is not a stated fact." },
    ],
    evidence_questions: [
      "Find evidence that Maya felt nervous at the start.",
      "Find the moment Maya begins to relax.",
      "Find a sentence that shows the teacher was welcoming.",
    ],
    sequence_cards: [
      "Maya stood at the door and took a deep breath.",
      "She noticed new seats, displays, and a reading corner rug.",
      "She spotted Noor waving and felt her shoulders drop.",
      "The teacher welcomed the class and said something new was starting.",
      "Maya opened her jotter — the blank page didn't seem so scary.",
    ],
    missing_sentence: {
      gapText: "She spotted her friend Noor waving from across the room and felt her shoulders drop. [___?___] The teacher smiled and said, 'Welcome back.'",
      options: [
        "She decided she didn't like the new classroom after all.",
        "Not everything was different.",
        "Maya sat on her own at the back.",
      ],
      answerIndex: 1,
      explanation: "'Not everything was different' forms a contrast with the new changes — it connects back to Noor as the familiar, comforting thing.",
    },
    word_choice: {
      sentence: "Maya found a seat next to Noor and opened her jotter.",
      focusWord: "opened",
      questions: [
        "Why does the author end with Maya opening her jotter rather than with her arriving?",
        "What does opening the jotter symbolise for Maya?",
      ],
      alternatives: ["picked up", "reached for", "pulled out"],
    },
    chunks: [
      ["Maya stood at the classroom door and took a deep breath.", "The summer had been long, and things had changed.", "New seats. New displays. Even a new reading corner rug."],
      ["She spotted her friend Noor waving from across the room and felt her shoulders drop.", "Not everything was different.", "The teacher smiled and said, 'Welcome back. Today we start something new — and that's always exciting.'"],
      ["Maya found a seat next to Noor and opened her jotter.", "The blank page didn't look so scary now."],
    ],
  },
  {
    title: "The Big Clean-Up",
    body: "It was raining, but the P4 class still went outside. They had litter-pickers, gloves, and three big bags. 'Even a small difference counts,' said their teacher, Ms Grant. In twenty minutes, they filled two bags. Harris found a very old crisp packet from 2019. Poppy picked up so much plastic she had to get a third bag. By the end, the path looked completely different. 'I didn't know it could get this clean this fast,' said Jude. Ms Grant smiled. 'That's what happens when everyone does a small part.'",
    tags: ["environment", "community", "teamwork"],
    fio_sort: [
      { statement: "The class filled two bags in twenty minutes.", category: "FACT", explain: "The text states this directly." },
      { statement: "The pupils were proud of what they achieved.", category: "INFERENCE", explain: "We infer pride from Jude's surprise and Ms Grant's smile." },
      { statement: "Litter-picking is the best way to help the environment.", category: "OPINION", explain: "This is a view — many other approaches exist." },
      { statement: "Harris found a crisp packet from 2019.", category: "FACT", explain: "The text says 'an old crisp packet from 2019'." },
      { statement: "Poppy worked harder than the others.", category: "INFERENCE", explain: "We can infer she collected a lot but we don't know how hard others worked." },
      { statement: "Small actions can make a big difference.", category: "OPINION", explain: "This is the message of the story — a theme, not a proven fact." },
    ],
    evidence_questions: [
      "Find evidence that it was a difficult day to go outside.",
      "Find the sentence that shows the path really did change.",
      "Find what Ms Grant says about teamwork.",
    ],
    sequence_cards: [
      "The class went outside in the rain with litter-pickers and gloves.",
      "Ms Grant said 'Even a small difference counts.'",
      "In twenty minutes they filled two bags.",
      "Poppy needed a third bag for all her plastic.",
      "Jude said he didn't know the path could get so clean so fast.",
    ],
    missing_sentence: {
      gapText: "By the end, the path looked completely different. [___?___] Ms Grant smiled. 'That's what happens when everyone does a small part.'",
      options: [
        "'I didn't know it could get this clean this fast,' said Jude.",
        "The class decided they would never do this again.",
        "Harris threw the 2019 crisp packet back on the ground.",
      ],
      answerIndex: 0,
      explanation: "Jude's surprised reaction directly shows the impact of their work, and 'I didn't know' sets up Ms Grant's explanation perfectly.",
    },
    word_choice: {
      sentence: "'Even a small difference counts,' said their teacher, Ms Grant.",
      focusWord: "counts",
      questions: [
        "Why does the author use 'counts' rather than 'matters' or 'helps'?",
        "How does this word connect to the idea of teamwork later in the story?",
      ],
      alternatives: ["matters", "helps", "makes a change"],
    },
    chunks: [
      ["It was raining, but the P4 class still went outside.", "They had litter-pickers, gloves, and three big bags.", "'Even a small difference counts,' said their teacher, Ms Grant."],
      ["In twenty minutes, they filled two bags.", "Harris found a very old crisp packet from 2019.", "Poppy picked up so much plastic she had to get a third bag."],
      ["By the end, the path looked completely different.", "'I didn't know it could get this clean this fast,' said Jude.", "Ms Grant smiled.", "'That's what happens when everyone does a small part.'"],
    ],
  },
];

const rewardedReadingAttempts = new Set<string>();

function rewardReadingOnce(mode: string, text: TextEntry, meta?: Record<string, unknown>) {
  void (async () => {
    try {
      const res = await fetch("/api/pupils", { credentials: "include" });
      if (!res.ok) return;
      const pupils = (await res.json()) as Array<{ id: string; active: boolean }>;
      const activePupilIds = pupils.filter((p) => p.active).map((p) => p.id);
      if (activePupilIds.length === 0) return;
      const attemptId = `reading:${mode}:${text.title}:${activePupilIds.join("|")}`;
      if (rewardedReadingAttempts.has(attemptId)) return;
      rewardedReadingAttempts.add(attemptId);
      await emitEconomyEvent({
        toolKey: "reading",
        eventType: "session_completed",
        pupilIds: activePupilIds,
        amount: 1,
        attemptId,
        meta: {
          ...meta,
          textTitle: text.title,
          mode,
        },
      });
    } catch {
      // If the roster fetch fails, keep reading flowing without blocking.
    }
  })();
}

/* ─── HELPERS ─── */
function shuffle<T>(arr: T[]): T[] { return [...arr].sort(() => Math.random() - 0.5); }

/* ─── TEXT PICKER ─── */
function TextPicker({ texts, selected, onSelect }: { texts: TextEntry[]; selected: TextEntry | null; onSelect: (t: TextEntry) => void }) {
  const allTags = Array.from(new Set(texts.flatMap(t => t.tags)));
  const [tagFilter, setTagFilter] = useState("all");

  const filtered = tagFilter === "all" ? texts : texts.filter(t => t.tags.includes(tagFilter));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button onClick={() => setTagFilter("all")}
          style={{ padding: "4px 12px", borderRadius: 50, border: `2px solid ${tagFilter === "all" ? R.accent : R.border}`, background: tagFilter === "all" ? R.accentDark : "transparent", color: tagFilter === "all" ? "#fff" : R.muted, fontFamily: FONT, fontSize: ".85rem", cursor: "pointer" }}>
          All
        </button>
        {allTags.map(tag => (
          <button key={tag} onClick={() => setTagFilter(tag)}
            style={{ padding: "4px 12px", borderRadius: 50, border: `2px solid ${tagFilter === tag ? R.accent : R.border}`, background: tagFilter === tag ? R.accentDark : "transparent", color: tagFilter === tag ? "#fff" : R.muted, fontFamily: FONT, fontSize: ".85rem", cursor: "pointer" }}>
            {tag}
          </button>
        ))}
        <button onClick={() => onSelect(filtered[Math.floor(Math.random() * filtered.length)])}
          style={{ padding: "4px 12px", borderRadius: 50, border: `2px solid ${R.yellow}`, background: "#2d1a00", color: R.yellow, fontFamily: FONT, fontSize: ".85rem", cursor: "pointer", marginLeft: "auto" }}>
          🎲 Random
        </button>
      </div>
      <div style={{ maxHeight: 180, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
        {filtered.map(t => (
          <button key={t.title} onClick={() => onSelect(t)}
            style={{ textAlign: "left", padding: "10px 14px", borderRadius: 12, border: `2px solid ${selected?.title === t.title ? R.yellow : R.border}`, background: selected?.title === t.title ? "#1a1000" : R.surface, color: R.text, fontFamily: FONT, fontSize: "1rem", cursor: "pointer", boxShadow: selected?.title === t.title ? `0 0 0 2px ${R.yellow}` : "none" }}>
            {t.title}
            <span style={{ fontSize: ".75rem", color: R.muted, marginLeft: 10, fontFamily: "Nunito,sans-serif" }}>
              {t.tags.join(" · ")}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════
   B1 — FACT/INFERENCE/OPINION
══════════════════════════ */
type FIOCategory = "FACT" | "INFERENCE" | "OPINION" | null;

function FIOSort({ text }: { text: TextEntry }) {
  const [categories, setCategories] = useState<FIOCategory[]>(text.fio_sort.map(() => null));
  const [revealed, setRevealed] = useState(false);
  const [showFull, setShowFull] = useState(false);

  function cycleCategory(i: number) {
    if (revealed) return;
    const order: FIOCategory[] = [null, "FACT", "INFERENCE", "OPINION"];
    const cur = categories[i];
    const next = order[(order.indexOf(cur) + 1) % order.length];
    setCategories(prev => prev.map((c, ci) => ci === i ? next : c));
  }

  const catColor = (c: FIOCategory) => c === "FACT" ? R.fact : c === "INFERENCE" ? R.inference : c === "OPINION" ? R.opinion : R.border;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 10 }}>
      <div style={{ background: R.surface, border: `1px solid ${R.border}`, borderRadius: 14, padding: "10px 14px", flexShrink: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontFamily: FONT, fontSize: ".85rem", color: R.accent }}>{text.title}</span>
          <button onClick={() => setShowFull(v => !v)} style={{ background: "none", border: "none", color: R.muted, fontFamily: FONT, fontSize: ".8rem", cursor: "pointer" }}>
            {showFull ? "▲ Less" : "▼ More"}
          </button>
        </div>
        <div style={{ fontFamily: "Nunito,sans-serif", fontSize: ".9rem", color: R.text, overflow: "hidden", maxHeight: showFull ? 200 : 60, transition: "max-height .3s" }}>
          {text.body}
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 4, flexShrink: 0 }}>
        {(["FACT","INFERENCE","OPINION"] as const).map(cat => (
          <div key={cat} style={{ flex: 1, textAlign: "center", padding: "6px", borderRadius: 12, border: `2px solid ${catColor(cat)}`, fontFamily: FONT, fontSize: ".9rem", color: catColor(cat) }}>
            {cat === "FACT" ? "🔵" : cat === "INFERENCE" ? "🟡" : "🟠"} {cat}
            <span style={{ marginLeft: 6, background: catColor(cat), color: "#fff", borderRadius: 50, padding: "1px 8px", fontSize: ".75rem" }}>
              {categories.filter(c => c === cat).length}
            </span>
          </div>
        ))}
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6, overflowY: "auto" }}>
        {text.fio_sort.map((item, i) => {
          const correct = revealed && categories[i] === item.category;
          const wrong = revealed && categories[i] !== null && categories[i] !== item.category;
          return (
            <button key={i} data-testid={`btn-statement-${i}`} onClick={() => cycleCategory(i)}
              style={{ textAlign: "left", padding: "10px 14px", borderRadius: 12, border: `2px solid ${wrong ? R.red : correct ? R.green : catColor(categories[i])}`, background: R.surface, color: R.text, cursor: revealed ? "default" : "pointer", fontFamily: "Nunito,sans-serif", fontSize: ".95rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <span>{item.statement}</span>
                <span style={{ flexShrink: 0 }}>
                  {categories[i] && <span style={{ background: catColor(categories[i]), color: "#fff", borderRadius: 50, padding: "2px 8px", fontFamily: FONT, fontSize: ".75rem" }}>{categories[i]}</span>}
                  {correct && " ✅"}
                  {wrong && " ❌"}
                </span>
              </div>
              {revealed && (
                <div style={{ marginTop: 6, fontFamily: "Nunito,sans-serif", fontSize: ".8rem", color: correct ? R.green : wrong ? R.red : R.muted }}>
                  {wrong && <span style={{ color: R.red }}>→ {item.category} | </span>}{item.explain}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
        <button data-testid="btn-reveal-fio" onClick={() => { setRevealed(true); rewardReadingOnce("fio", text, { action: "reveal-answers" }); }}
          style={{ padding: "8px 18px", borderRadius: 50, border: `2px solid ${R.green}`, background: "#14532d", color: "#fff", fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          ✅ Reveal Answers
        </button>
        <button data-testid="btn-reset-fio" onClick={() => { setCategories(text.fio_sort.map(() => null)); setRevealed(false); }}
          style={{ padding: "8px 16px", borderRadius: 50, border: `2px solid ${R.border}`, background: "transparent", color: R.muted, fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          🔄 Reset
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════
   B2 — EVIDENCE HUNT
══════════════════════════ */
function EvidenceHunt({ text }: { text: TextEntry }) {
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const sentences = text.body.split(/(?<=[.!?])\s+/);

  function toggleSentence(i: number) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else if (next.size < 3) next.add(i);
      return next;
    });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 10 }}>
      <div style={{ background: R.surface, border: `2px solid ${R.accent}`, borderRadius: 14, padding: "12px 16px", flexShrink: 0 }}>
        <div style={{ fontFamily: FONT, fontSize: ".8rem", color: R.muted, marginBottom: 4 }}>QUESTION {qIdx + 1}/{text.evidence_questions.length}</div>
        <div style={{ fontFamily: FONT, fontSize: "1.5rem", color: R.text }}>{text.evidence_questions[qIdx]}</div>
      </div>

      <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
        <button data-testid="btn-clear-evidence" onClick={() => setSelected(new Set())}
          style={{ padding: "6px 14px", borderRadius: 50, border: `2px solid ${R.border}`, background: "transparent", color: R.muted, fontFamily: FONT, fontSize: ".85rem", cursor: "pointer" }}>
          Clear Evidence
        </button>
        <button data-testid="btn-next-question-eh" onClick={() => { const nextIdx = (qIdx + 1) % text.evidence_questions.length; if (nextIdx === 0) rewardReadingOnce("evidence", text, { action: "next-question" }); setQIdx(nextIdx); setSelected(new Set()); }}
          style={{ padding: "6px 14px", borderRadius: 50, border: `2px solid ${R.accent}`, background: R.accentDark, color: "#fff", fontFamily: FONT, fontSize: ".85rem", cursor: "pointer" }}>
          Next Question →
        </button>
      </div>

      <div style={{ display: "flex", gap: 12, flex: 1, minHeight: 0 }}>
        <div style={{ flex: 2, display: "flex", flexDirection: "column", gap: 6, overflowY: "auto" }}>
          {sentences.map((s, i) => (
            <button key={i} data-testid={`btn-eh-sentence-${i}`} onClick={() => toggleSentence(i)}
              style={{ textAlign: "left", padding: "8px 12px", borderRadius: 10, border: `2px solid ${selected.has(i) ? R.yellow : R.border}`, background: selected.has(i) ? "#1a1000" : R.surface, color: R.text, fontFamily: "Nunito,sans-serif", fontSize: ".95rem", cursor: "pointer" }}>
              {s}
              {selected.has(i) && <span style={{ marginLeft: 8, color: R.yellow }}>📌</span>}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontFamily: FONT, fontSize: "1rem", color: R.yellow }}>📦 Evidence Box</div>
          {Array.from(selected).map(i => (
            <div key={i} style={{ background: "#1a1000", border: `1px solid ${R.yellow}`, borderRadius: 10, padding: "8px 10px", fontFamily: "Nunito,sans-serif", fontSize: ".85rem", color: R.text }}>
              {sentences[i]}
            </div>
          ))}
          {selected.size === 0 && (
            <div style={{ fontFamily: "Nunito,sans-serif", fontSize: ".85rem", color: R.muted, textAlign: "center", marginTop: 12 }}>
              Tap sentences to pin evidence here (max 3)
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════
   B3 — SEQUENCE SURGERY
══════════════════════════ */
function SequenceSurgery({ text }: { text: TextEntry }) {
  const [order, setOrder] = useState(() => shuffle(text.sequence_cards.map((s, i) => ({ s, orig: i }))));
  const [checked, setChecked] = useState(false);

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    setOrder(prev => {
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setChecked(false);
  }

  function reshuf() {
    setOrder(shuffle(text.sequence_cards.map((s, i) => ({ s, orig: i }))));
    setChecked(false);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}>
      <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
        <button data-testid="btn-check-sequence" onClick={() => { const allCorrect = order.every((item, i) => item.orig === i); setChecked(true); if (allCorrect) rewardReadingOnce("sequence", text, { action: "check-order" }); }}
          style={{ padding: "8px 18px", borderRadius: 50, border: `2px solid ${R.green}`, background: "#14532d", color: "#fff", fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          ✅ Check Order
        </button>
        <button data-testid="btn-shuffle-seq" onClick={reshuf}
          style={{ padding: "8px 16px", borderRadius: 50, border: `2px solid ${R.border}`, background: "transparent", color: R.muted, fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
          🔀 Shuffle Again
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
        {order.map((item, i) => {
          const correct = checked && item.orig === i;
          const wrong = checked && item.orig !== i;
          return (
            <div key={item.orig} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ fontFamily: FONT, fontSize: "1.2rem", color: R.muted, minWidth: 28 }}>{i + 1}.</span>
              <div style={{ flex: 1, background: R.surface, border: `2px solid ${wrong ? R.red : correct ? R.green : R.border}`, borderRadius: 12, padding: "10px 14px", fontFamily: "Nunito,sans-serif", fontSize: ".95rem", color: R.text }}>
                {item.s}
                {wrong && (
                  <div style={{ fontFamily: "Nunito,sans-serif", fontSize: ".8rem", color: R.muted, marginTop: 4 }}>
                    ❌ Correct position: {item.orig + 1} — "{text.sequence_cards[item.orig]}"
                  </div>
                )}
                {correct && <span style={{ marginLeft: 8, color: R.green }}>✅</span>}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <button data-testid={`btn-seq-up-${i}`} onClick={() => move(i, -1)} disabled={i === 0}
                  style={{ padding: "2px 8px", borderRadius: 6, border: `1px solid ${R.border}`, background: "transparent", color: i === 0 ? R.border : R.muted, cursor: i === 0 ? "not-allowed" : "pointer", fontFamily: FONT }}>
                  ↑
                </button>
                <button data-testid={`btn-seq-down-${i}`} onClick={() => move(i, 1)} disabled={i === order.length - 1}
                  style={{ padding: "2px 8px", borderRadius: 6, border: `1px solid ${R.border}`, background: "transparent", color: i === order.length - 1 ? R.border : R.muted, cursor: i === order.length - 1 ? "not-allowed" : "pointer", fontFamily: FONT }}>
                  ↓
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════
   B4 — MISSING SENTENCE
══════════════════════════ */
function MissingSentence({ text, onNext }: { text: TextEntry; onNext: () => void }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const ms = text.missing_sentence;
  const correct = chosen === ms.answerIndex;
  const LETTERS = ["A", "B", "C"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 14 }}>
      <div style={{ background: R.surface, border: `2px solid ${R.border}`, borderRadius: 16, padding: "14px 18px", flexShrink: 0 }}>
        <div style={{ fontFamily: "Nunito,sans-serif", fontSize: "1rem", color: R.text, lineHeight: 1.6 }}>
          {ms.gapText.split("[___?___]").map((part, i) => (
            <span key={i}>
              {part}
              {i === 0 && <span style={{ display: "inline-block", background: "#2d1a00", border: `2px solid ${R.yellow}`, borderRadius: 8, padding: "2px 12px", fontFamily: FONT, fontSize: "1rem", color: R.yellow, margin: "0 4px" }}>___?___</span>}
            </span>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
        {ms.options.map((opt, i) => {
          const isCorrect = chosen !== null && i === ms.answerIndex;
          const isWrong = chosen === i && i !== ms.answerIndex;
          return (
            <button key={i} data-testid={`btn-missing-opt-${i}`} onClick={() => setChosen(i)}
              style={{ textAlign: "left", padding: "12px 16px", borderRadius: 14, border: `2px solid ${isCorrect ? R.green : isWrong ? R.red : chosen === i ? R.accent : R.border}`, background: isCorrect ? "#14532d" : isWrong ? "#7f1d1d" : R.surface, color: R.text, fontFamily: "Nunito,sans-serif", fontSize: ".95rem", cursor: chosen !== null ? "default" : "pointer" }}>
              <span style={{ fontFamily: FONT, fontSize: "1.1rem", color: R.accent, marginRight: 10 }}>{LETTERS[i]}.</span>
              {opt}
              {isCorrect && " ✅"}
              {isWrong && " ❌"}
            </button>
          );
        })}
      </div>

      {chosen !== null && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          style={{ background: correct ? "#14532d" : "#7f1d1d", border: `2px solid ${correct ? R.green : R.red}`, borderRadius: 14, padding: "12px 16px", flexShrink: 0 }}>
          <div style={{ fontFamily: FONT, fontSize: "1rem", color: correct ? R.green : R.red, marginBottom: 4 }}>
            {correct ? "✅ Correct!" : `❌ The answer is ${LETTERS[ms.answerIndex]}`}
          </div>
          <div style={{ fontFamily: "Nunito,sans-serif", fontSize: ".9rem", color: R.text }}>{ms.explanation}</div>
        </motion.div>
      )}

        <button data-testid="btn-next-missing" onClick={() => { rewardReadingOnce("missing", text, { action: "next-text" }); onNext(); }}
          style={{ padding: "8px 18px", borderRadius: 50, border: `2px solid ${R.accent}`, background: R.accentDark, color: "#fff", fontFamily: FONT, fontSize: ".9rem", cursor: "pointer", alignSelf: "flex-end", flexShrink: 0 }}>
          Next Text →
        </button>
    </div>
  );
}

/* ═══════════════════════
   B5 — WORD CHOICE ZOOM
══════════════════════════ */
function WordChoiceZoom({ text, onNext }: { text: TextEntry; onNext: () => void }) {
  const wc = text.word_choice;
  const [activeAlt, setActiveAlt] = useState<number | null>(null);

  const displaySentence = activeAlt !== null
    ? wc.sentence.replace(wc.focusWord, wc.alternatives[activeAlt])
    : wc.sentence;

  const highlightWord = activeAlt !== null ? wc.alternatives[activeAlt] : wc.focusWord;
  const parts = displaySentence.split(highlightWord);
  const highlightColor = activeAlt !== null ? R.accent : R.yellow;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 14 }}>
      <div style={{ background: R.surface, border: `2px solid ${R.border}`, borderRadius: 16, padding: "20px 24px", textAlign: "center", flexShrink: 0 }}>
        <div style={{ fontFamily: FONT, fontSize: "1.5rem", color: R.text, lineHeight: 1.5 }}>
          {parts[0]}
          <span style={{ background: highlightColor, color: "#000", borderRadius: 8, padding: "2px 8px", margin: "0 2px" }}>{highlightWord}</span>
          {parts.slice(1).join(highlightWord)}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
        {wc.questions.map((q, i) => (
          <div key={i} style={{ background: R.surface, border: `1px solid ${R.border}`, borderRadius: 12, padding: "12px 16px" }}>
            <span style={{ fontFamily: FONT, fontSize: "1rem", color: R.accent, marginRight: 10 }}>{i + 1}.</span>
            <span style={{ fontFamily: "Nunito,sans-serif", fontSize: "1rem", color: R.text }}>{q}</span>
          </div>
        ))}
      </div>

      <div style={{ flexShrink: 0 }}>
        <div style={{ fontFamily: FONT, fontSize: ".9rem", color: R.muted, marginBottom: 8 }}>🔀 Word Swap — tap to try an alternative:</div>
        <div style={{ display: "flex", gap: 10 }}>
          {wc.alternatives.map((alt, i) => (
            <button key={i} data-testid={`btn-swap-${i}`} onClick={() => setActiveAlt(activeAlt === i ? null : i)}
              style={{ flex: 1, padding: "10px", borderRadius: 12, border: `2px solid ${activeAlt === i ? R.accent : R.border}`, background: activeAlt === i ? "#0a3a3a" : R.surface, color: activeAlt === i ? R.accent : R.muted, fontFamily: FONT, fontSize: "1rem", cursor: "pointer" }}>
              "{alt}"
            </button>
          ))}
        </div>
      </div>

        <button data-testid="btn-next-wcz" onClick={() => { rewardReadingOnce("wordchoice", text, { action: "next-text" }); onNext(); }}
          style={{ padding: "8px 18px", borderRadius: 50, border: `2px solid ${R.accent}`, background: R.accentDark, color: "#fff", fontFamily: FONT, fontSize: ".9rem", cursor: "pointer", alignSelf: "flex-end", flexShrink: 0 }}>
          Next Text →
        </button>
    </div>
  );
}

/* ═══════════════════════
   B6 — PREDICTION WITH PROOF
══════════════════════════ */
function PredictionWithProof({ text }: { text: TextEntry }) {
  const [chunkIdx, setChunkIdx] = useState(0);
  const [predictions, setPredictions] = useState(["", "", ""]);
  const [clues, setClues] = useState<(number | null)[]>([null, null, null]);
  const done = chunkIdx >= text.chunks.length;

  useEffect(() => {
    if (!done) return;
    rewardReadingOnce("prediction", text, { action: "full-text-revealed" });
  }, [done, text]);

  function revealNext() {
    if (chunkIdx < text.chunks.length) setChunkIdx(i => i + 1);
  }

  function setClue(chunk: number, sentenceIdx: number) {
    setClues(prev => prev.map((c, i) => i === chunk ? (c === sentenceIdx ? null : sentenceIdx) : c));
  }

  const allSentencesBefore = text.chunks.slice(0, chunkIdx).flat();

  return (
    <div style={{ display: "flex", gap: 16, height: "100%" }}>
      <div style={{ flex: 2, display: "flex", flexDirection: "column", gap: 10, overflow: "hidden" }}>
        {text.chunks.slice(0, Math.max(1, chunkIdx)).map((chunk, ci) => (
          <div key={ci} style={{ background: R.surface, border: `2px solid ${ci < chunkIdx ? R.border : R.accent}`, borderRadius: 14, padding: "12px 14px", flexShrink: 0 }}>
            <div style={{ fontFamily: FONT, fontSize: ".8rem", color: R.accent, marginBottom: 6 }}>CHUNK {ci + 1}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {chunk.map((sentence, si) => {
                const globalIdx = text.chunks.slice(0, ci).flat().length + si;
                const isClue = clues[ci] === si;
                return (
                  <button key={si} data-testid={`btn-clue-${globalIdx}`} onClick={() => setClue(ci, si)}
                    style={{ textAlign: "left", padding: "4px 8px", borderRadius: 8, border: `1px solid ${isClue ? R.yellow : "transparent"}`, background: isClue ? "#1a1000" : "transparent", color: R.text, fontFamily: "Nunito,sans-serif", fontSize: ".9rem", cursor: "pointer" }}>
                    {sentence}
                    {isClue && <span style={{ marginLeft: 6, color: R.yellow }}>🔍</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {!done && (
          <button data-testid="btn-reveal-chunk" onClick={revealNext}
            style={{ padding: "10px 20px", borderRadius: 50, border: `2px solid ${R.accent}`, background: R.accentDark, color: "#fff", fontFamily: FONT, fontSize: "1rem", cursor: "pointer", alignSelf: "flex-start", flexShrink: 0 }}>
            Reveal Next Chunk →
          </button>
        )}
        {done && (
          <div style={{ background: R.accentDark, borderRadius: 14, padding: "10px 16px", fontFamily: FONT, fontSize: "1rem", color: "#fff", flexShrink: 0 }}>
            📖 Full text revealed! 3 chunks read ✓
          </div>
        )}
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, overflow: "hidden" }}>
        <div style={{ fontFamily: FONT, fontSize: "1rem", color: R.yellow }}>📝 Prediction Log</div>
        {[0, 1, 2].map(ci => (
          <div key={ci} style={{ background: R.surface, border: `1px solid ${R.border}`, borderRadius: 12, padding: "10px 12px", display: ci < chunkIdx || ci === 0 ? "flex" : "none", flexDirection: "column", gap: 6 }}>
            <div style={{ fontFamily: FONT, fontSize: ".8rem", color: R.accent }}>After Chunk {ci + 1}</div>
            <textarea data-testid={`textarea-prediction-${ci + 1}`}
              value={predictions[ci]}
              onChange={e => setPredictions(prev => prev.map((p, pi) => pi === ci ? e.target.value : p))}
              placeholder="My prediction…"
              style={{ background: R.bg, border: `1px solid ${R.border}`, borderRadius: 8, padding: "6px 10px", fontFamily: FONT, fontSize: ".9rem", color: R.text, resize: "none", height: 50, outline: "none" }} />
            {clues[ci] !== null && (
              <div style={{ background: "#1a1000", border: `1px solid ${R.yellow}`, borderRadius: 8, padding: "4px 8px", fontFamily: "Nunito,sans-serif", fontSize: ".8rem", color: R.yellow }}>
                🔍 Clue: "{text.chunks[ci]?.[clues[ci]!]}"
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════
   MAIN READING HUB
═══════════════════════════ */
type ReadingGame = "fio" | "evidence" | "sequence" | "missing" | "wordchoice" | "prediction";

const GAMES: { id: ReadingGame; emoji: string; title: string; desc: string; color: string }[] = [
  { id: "fio", emoji: "🔵", title: "Fact / Inference / Opinion Sort", desc: "Tap each statement to sort it into the right category", color: R.fact },
  { id: "evidence", emoji: "🔍", title: "Evidence Hunt", desc: "Tap sentences in the text to build an Evidence Box", color: R.yellow },
  { id: "sequence", emoji: "🔢", title: "Sequence Surgery", desc: "Reorder the shuffled sentences with ↑ ↓ arrows", color: R.green },
  { id: "missing", emoji: "❓", title: "Missing Sentence", desc: "Choose the best sentence to fill the gap in the text", color: R.orange },
  { id: "wordchoice", emoji: "💬", title: "Word Choice Zoom", desc: "Explore why the author chose a specific word", color: R.accent },
  { id: "prediction", emoji: "🔭", title: "Prediction With Proof", desc: "Reveal text chunk by chunk and predict what comes next", color: R.pink },
];

export default function ReadingHub() {
  const [, setLocation] = useLocation();
  const [activeGame, setActiveGame] = useState<ReadingGame | null>(null);
  const [selectedText, setSelectedText] = useState<TextEntry | null>(null);
  const [textIdx, setTextIdx] = useState(0);
  const [pickingText, setPickingText] = useState(false);

  function startGame(id: ReadingGame) {
    if (!selectedText) {
      setPickingText(true);
      setActiveGame(id);
    } else {
      setActiveGame(id);
    }
  }

  function handleTextPicked(t: TextEntry) {
    setSelectedText(t);
    setPickingText(false);
  }

  function nextText() {
    const ni = (TEXTS.indexOf(selectedText!) + 1) % TEXTS.length;
    setSelectedText(TEXTS[ni]);
  }

  const current = GAMES.find(g => g.id === activeGame);

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden", background: R.bg, color: R.text, fontFamily: "Nunito,sans-serif", display: "flex", flexDirection: "column" }}>
      <header style={{ background: R.surface, borderBottom: `2px solid ${R.border}`, padding: "10px 20px", display: "flex", alignItems: "center", gap: 16, flexShrink: 0 }}>
        <button onClick={() => { if (pickingText) { setPickingText(false); setActiveGame(null); } else if (activeGame) setActiveGame(null); else setLocation("/"); }} data-testid="btn-back-reading"
          style={{ background: "none", border: "none", color: R.text, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
          <Home size={22} />
        </button>
        <h1 style={{ fontFamily: FONT, fontSize: "1.8rem", color: R.accent, margin: 0 }}>
          {activeGame && !pickingText ? `📖 ${current?.title}` : "📖 Comprehension Depth"}
        </h1>
        {selectedText && !pickingText && activeGame && (
          <span style={{ fontFamily: FONT, fontSize: ".85rem", color: R.muted, marginLeft: 8 }}>
            "{selectedText.title}"
          </span>
        )}
        {activeGame && !pickingText && (
          <button onClick={() => setActiveGame(null)}
            style={{ marginLeft: "auto", padding: "6px 16px", borderRadius: 50, border: `2px solid ${R.border}`, background: "transparent", color: R.muted, fontFamily: FONT, fontSize: ".9rem", cursor: "pointer" }}>
            ← All Games
          </button>
        )}
        {selectedText && !pickingText && !activeGame && (
          <button onClick={() => setSelectedText(null)}
            style={{ marginLeft: "auto", padding: "6px 14px", borderRadius: 50, border: `2px solid ${R.yellow}`, background: "transparent", color: R.yellow, fontFamily: FONT, fontSize: ".85rem", cursor: "pointer" }}>
            Change Text ✕
          </button>
        )}
      </header>

      <main style={{ flex: 1, minHeight: 0, padding: 20, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        {pickingText ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%" }}>
            <div style={{ fontFamily: FONT, fontSize: "1.3rem", color: R.accent }}>Choose a text for {current?.title}</div>
            <TextPicker texts={TEXTS} selected={selectedText} onSelect={handleTextPicked} />
          </div>
        ) : !activeGame ? (
          <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "center", gap: 16 }}>
            {!selectedText ? (
              <>
                <div style={{ fontFamily: FONT, fontSize: "1rem", color: R.muted, textAlign: "center" }}>Select a text to get started (optional — you can pick per-game too)</div>
                <TextPicker texts={TEXTS} selected={selectedText} onSelect={(t) => setSelectedText(t)} />
              </>
            ) : (
              <div style={{ background: R.surface, border: `2px solid ${R.yellow}`, borderRadius: 14, padding: "10px 16px", flexShrink: 0 }}>
                <span style={{ fontFamily: FONT, fontSize: ".85rem", color: R.yellow }}>Active text: </span>
                <span style={{ fontFamily: FONT, fontSize: "1rem", color: R.text }}>{selectedText.title}</span>
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, maxWidth: 1100, margin: "0 auto", width: "100%" }}>
              {GAMES.map(g => (
                <button key={g.id} onClick={() => startGame(g.id)} data-testid={`btn-game-${g.id}`}
                  style={{ background: R.surface, border: `2px solid ${R.border}`, borderRadius: 18, padding: "20px 16px", cursor: "pointer", transition: "all .2s", display: "flex", flexDirection: "column", alignItems: "center", gap: 10, minHeight: 130 }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = g.color; (e.currentTarget as HTMLElement).style.transform = "translateY(-4px)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = R.border; (e.currentTarget as HTMLElement).style.transform = "translateY(0)"; }}>
                  <span style={{ fontSize: "2.5rem" }}>{g.emoji}</span>
                  <span style={{ fontFamily: FONT, fontSize: "1rem", color: "#fff", textAlign: "center", lineHeight: 1.2 }}>{g.title}</span>
                  <span style={{ fontFamily: "Nunito,sans-serif", fontSize: ".78rem", color: R.muted, textAlign: "center" }}>{g.desc}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
            {selectedText ? (
              <>
                {activeGame === "fio" && <FIOSort key={selectedText.title} text={selectedText} />}
                {activeGame === "evidence" && <EvidenceHunt key={selectedText.title} text={selectedText} />}
                {activeGame === "sequence" && <SequenceSurgery key={selectedText.title} text={selectedText} />}
                {activeGame === "missing" && <MissingSentence key={selectedText.title} text={selectedText} onNext={nextText} />}
                {activeGame === "wordchoice" && <WordChoiceZoom key={selectedText.title} text={selectedText} onNext={nextText} />}
                {activeGame === "prediction" && <PredictionWithProof key={selectedText.title} text={selectedText} />}
              </>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ fontFamily: FONT, fontSize: "1.2rem", color: R.accent }}>Pick a text to play {current?.title}</div>
                <TextPicker texts={TEXTS} selected={selectedText} onSelect={(t) => { setSelectedText(t); setPickingText(false); }} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
