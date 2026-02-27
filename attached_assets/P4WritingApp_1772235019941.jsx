import { useState, useEffect, useRef, useCallback } from "react";

// ─── Google Fonts ───────────────────────────────────────────
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;600;700;800&display=swap";
document.head.appendChild(fontLink);

// ─── GLOBAL STYLES ──────────────────────────────────────────
const globalStyle = document.createElement("style");
globalStyle.textContent = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Nunito', sans-serif; background: #f0f4ff; }
  .fredoka { font-family: 'Fredoka One', cursive; }
  textarea { font-family: 'Nunito', sans-serif; }
  @keyframes pop { 0%{transform:scale(0.95);opacity:0} 100%{transform:scale(1);opacity:1} }
  @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  .pop { animation: pop 0.25s ease-out forwards; }
  .fadeIn { animation: fadeIn 0.3s ease-out forwards; }
  @media print {
    .no-print { display:none !important; }
    body { background: white; }
    .print-area { box-shadow:none !important; }
  }
  ::-webkit-scrollbar { width:6px; }
  ::-webkit-scrollbar-track { background:#f0f4ff; }
  ::-webkit-scrollbar-thumb { background:#c4b5fd; border-radius:3px; }
`;
document.head.appendChild(globalStyle);

// ─── COLOURS ────────────────────────────────────────────────
const C = {
  coral:   "#FF6B6B",
  teal:    "#00BFA5",
  purple:  "#7C3AED",
  yellow:  "#FFD166",
  blue:    "#4B9EFF",
  green:   "#43D787",
  pink:    "#F472B6",
  orange:  "#FB923C",
  lavender:"#A78BFA",
  navy:    "#1E1B4B",
  cream:   "#FFFBF0",
  light:   "#F0F4FF",
};

// ─── DATA ────────────────────────────────────────────────────

const HAVE_A_GO_PROMPTS = {
  recount: [
    "Write about a trip you went on with your family.",
    "Recount the best birthday you have ever had.",
    "Write about a time you felt really proud of yourself.",
    "Tell the story of your first day at a new school or club.",
    "Write about a time something went wrong and how you fixed it.",
    "Recount a fun day out in your local area.",
    "Write about the last time you tried something for the first time.",
    "Tell the story of a funny thing that happened to you.",
    "Write about a time you worked well as part of a team.",
    "Recount a school event you enjoyed, e.g. Sports Day or a show.",
  ],
  description: [
    "Describe your perfect bedroom.",
    "Write a description of your favourite place outside.",
    "Describe a mythical creature in detail.",
    "Write about what you can see, hear, smell and feel in a busy market.",
    "Describe a stormy night using all your senses.",
    "Write a detailed description of your best friend (without naming them).",
    "Describe the inside of a magical treehouse.",
    "Write about the colours, sounds and smells of a fireworks display.",
    "Describe a winter landscape just after heavy snowfall.",
    "Write a description of a robot built to help in schools.",
  ],
  story_starter: [
    "The door at the end of the corridor had never been opened – until today...",
    "She found the note tucked inside her lunchbox. It said: 'Meet me at the oak tree at 3pm.'",
    "The last thing I expected to find in the garden was a tiny spaceship.",
    "When I woke up that morning, everything in the house was upside down.",
    "He pressed the button. Nothing happened. Then everything happened at once.",
    "The map was old, the ink was faded, but the X was very clear.",
    "Nobody believed her – but she knew the school library had a secret.",
    "The new kid in class could do something nobody else could explain.",
    "We had been walking for hours when we saw the light in the trees.",
    "The robot had one job. It wasn't supposed to fall in love with the family dog.",
  ],
  opinion: [
    "Should children be allowed to choose their own school subjects? Give your view.",
    "Is it better to have one really good friend or lots of friends? Explain your opinion.",
    "Should screens be banned in bedrooms at night? Say what you think and why.",
    "Is homework helpful or a waste of time? Give your reasons.",
    "Should all children learn to cook at school? Give your point of view.",
    "Is it more important to be kind or to be clever? Explain your thinking.",
    "Should zoos exist? Say what you think with reasons.",
    "Is it fair that some people have much more money than others? Share your view.",
    "Should school start later in the morning? Give your opinion with reasons.",
    "Are video games good or bad for children? Write your point of view.",
  ],
};

const WORD_BANKS = {
  general_connectives: ["however","although","furthermore","in addition","on the other hand","therefore","as a result","because","despite","moreover","similarly","in contrast","consequently","for example","for instance","in conclusion"],
  time_connectives:    ["first","next","then","after that","following this","finally","meanwhile","soon","before long","at the same time","later","eventually","once","subsequently","in the end"],
  cause_effect:        ["because","as a result of","this causes","this leads to","due to","therefore","consequently","which means that","so","this is why","the reason for this is","it follows that"],
  report_openers:      ["This report explains…","One key feature is…","It is important to note that…","Evidence suggests…","According to…","There are several reasons why…","A significant aspect of… is…"],
  explanation_openers: ["The reason for this is…","This happens because…","As a result…","This causes…","The process begins when…","The first stage is…","This is due to…"],
};

const REPORT_LESSONS = [
  {
    id: 1,
    title: "Purpose, Audience & Features of Report Writing",
    li: "I can identify the purpose and key features of a non-chronological report.",
    sc: ["I can say what a report is for and who reads it.", "I can spot at least 3 features of a report.", "I can write a topic sentence for a section heading."],
    model: `Glasgow is a city in the west of Scotland. It is one of the largest cities in the United Kingdom.\n\nGlasgow has many famous landmarks. The Kelvingrove Art Gallery and Museum is visited by millions of people every year. The Riverside Museum is home to hundreds of vehicles from Glasgow's history.\n\nGlasgow is well known for its transport links. The city has an underground railway called the Subway. Buses and trains connect Glasgow to the rest of Scotland.`,
    task_support: "Look at the model report. Underline the heading in red. Underline one fact in blue. Complete: 'This report is about ___. It tells the reader ___.'",
    task_core: "Read the model report. List 3 features you can see. Write your own opening paragraph about your school using the same style.",
    task_challenge: "Analyse the model report. Identify all the features and explain how each one helps the reader. Write your own opening two paragraphs on a topic of your choice.",
    word_bank: ["fact","heading","sub-heading","introduction","present tense","third person","topic sentence","formal language"],
    hinge: [
      { q: "What tense is used in a non-chronological report?", opts: ["Past tense","Present tense","Future tense"], ans: 1 },
      { q: "What is the purpose of a sub-heading?", opts: ["To make the page look nice","To organise information into sections","To start a new story"], ans: 1 },
      { q: "Which is a feature of a report?", opts: ["Speech marks","Rhyming words","Facts written in the third person"], ans: 2 },
    ],
    exit: "Name two features of a non-chronological report and explain what each one does.",
  },
  {
    id: 2,
    title: "Note-Taking Under Headings",
    li: "I can take notes under headings to gather information for my report.",
    sc: ["I can use sub-headings to organise my notes.", "I can write notes in my own words (not copy).", "I can include at least two facts under each heading."],
    model: `Topic: The Glasgow Subway\n\nHistory\n- Opened 1896\n- One of the oldest underground railways in the world\n- Called 'The Clockwork Orange' because of bright orange trains\n\nRoute\n- 15 stations in a circle\n- Inner and outer circle routes\n- Journey around whole circle takes about 24 minutes\n\nFacts\n- Runs under the River Clyde\n- Used by thousands of passengers every day`,
    task_support: "Use the headings provided. Read the sentences on your sheet and sort them under the correct heading. Write 1 extra fact you know under any heading.",
    task_core: "Use the headings: History / Route / Interesting Facts. Write at least 2 bullet-point notes under each heading about the Glasgow Subway.",
    task_challenge: "Create your own set of sub-headings for a report on the Glasgow Subway. Take notes under each heading. Include at least 3 facts per section and use your own words throughout.",
    word_bank: ["note","bullet point","sub-heading","key word","paraphrase","organise","section","fact"],
    hinge: [
      { q: "Why do we use bullet points in notes?", opts: ["To make it a story","To record short, key pieces of information","To add our opinions"], ans: 1 },
      { q: "What does 'paraphrase' mean?", opts: ["Copy word for word","Write in your own words","Add pictures"], ans: 1 },
      { q: "Where should you put a new fact about how long the Subway takes?", opts: ["Under 'History'","Under 'Route'","Under 'Introduction'"], ans: 1 },
    ],
    exit: "Write two facts you have noted today in your own words.",
  },
  {
    id: 3,
    title: "Plan and First Draft",
    li: "I can use my notes to write a planned first draft of my report.",
    sc: ["I can turn my bullet-point notes into full sentences.", "I can use a topic sentence to begin each paragraph.", "I can write in the third person and present tense."],
    model: `Introduction\nThe Glasgow Subway is a famous underground railway. It is one of the oldest in the world.\n\nHistory\nThe Subway first opened in 1896. It was powered by a cable system before it became electric. People call it 'The Clockwork Orange' because of its bright orange trains.\n\nRoute\nThe Subway follows a circular route with 15 stations. Passengers can travel on the inner or outer circle. It takes approximately 24 minutes to complete the full route.`,
    task_support: "Use the paragraph frame. Fill in the gaps to write two paragraphs of your report. Use your notes from last lesson.",
    task_core: "Use your notes. Write an introduction and two body paragraphs for your report. Start each paragraph with a topic sentence.",
    task_challenge: "Write a full first draft of your report (introduction + three body paragraphs + conclusion). Use formal language, present tense, and varied sentence starters.",
    word_bank: [...WORD_BANKS.report_openers, "paragraph","draft","topic sentence","third person","present tense"],
    hinge: [
      { q: "Which is written in the third person?", opts: ["I visited the Subway last year.","The Subway carries thousands of passengers.","We think the Subway is amazing."], ans: 1 },
      { q: "What is a topic sentence?", opts: ["The last sentence of a paragraph","The first sentence that tells the reader what the paragraph is about","A sentence with a connective"], ans: 1 },
      { q: "Which sentence is in the present tense?", opts: ["The Subway opened in 1896.","The Subway carries 13 million passengers each year.","The Subway will be renovated soon."], ans: 1 },
    ],
    exit: "Read back your first paragraph. Does it have a topic sentence? Is it in the present tense? Tick yes or no and fix any errors.",
  },
  {
    id: 4,
    title: "Edit and Publish",
    li: "I can use an editing checklist to improve and publish my report.",
    sc: ["I can check my draft against the report checklist.", "I can improve at least two sentences in my draft.", "I can write a neat, final version of my report."],
    model: `Before editing:\n'the subway is old and it goes in a circle it has 15 stops and people like it'\n\nAfter editing:\n'The Glasgow Subway is one of the oldest underground railways in the world. It follows a circular route with 15 stations, making it convenient for commuters and tourists alike.'`,
    task_support: "Use the checklist. Tick each box. Fix one thing in your draft. Write your best sentence again more neatly.",
    task_core: "Use the editing checklist to check your full draft. Make at least three improvements. Write your final version neatly in your jotter.",
    task_challenge: "Edit your draft using the checklist. Improve vocabulary (use a thesaurus if needed), vary your sentence structures, and write a polished final version with a title and sub-headings.",
    word_bank: ["edit","proofread","improve","publish","checklist","capital letter","full stop","sub-heading","formal","accurate"],
    hinge: [
      { q: "What should you check first when editing?", opts: ["The length","Spelling, punctuation and capital letters","Whether it has pictures"], ans: 1 },
      { q: "How could you improve 'It is nice and people like it'?", opts: ["Make it longer by adding 'very'","Replace vague words with specific facts","Add speech marks"], ans: 1 },
      { q: "What is the purpose of publishing your report?", opts: ["To start a new topic","To produce a neat, final version for an audience","To add colour"], ans: 1 },
    ],
    exit: "Name one change you made to your report and explain why it made it better.",
  },
];

const EXPLANATION_LESSONS = [
  {
    id: 1,
    title: "What is an Explanation Text?",
    li: "I can identify the purpose and features of an explanation text.",
    sc: ["I can say what an explanation text is for.", "I can spot features of an explanation.", "I can write a sentence explaining how something works."],
    model: `How does a rainbow form?\n\nA rainbow forms when sunlight passes through water droplets in the air. First, the light enters the droplet and slows down. Then it bends, which is called refraction. Next, the light bounces off the inside of the droplet. Finally, it bends again as it exits, splitting into the colours of the spectrum: red, orange, yellow, green, blue, indigo and violet.`,
    task_support: "Read the model. Find and underline: a time connective (blue), a cause/effect word (red), a technical word (green). Complete: 'A rainbow forms because ___.'",
    task_core: "List 4 features of the explanation text. Write your own short explanation of how something works (e.g. how a plant grows, how we digest food).",
    task_challenge: "Analyse the model explanation. Label every feature. Write your own explanation of a natural process using all the features correctly.",
    word_bank: [...WORD_BANKS.cause_effect.slice(0,6), ...WORD_BANKS.time_connectives.slice(0,5), "technical vocabulary","present tense","process"],
    hinge: [
      { q: "What is the main purpose of an explanation text?", opts: ["To tell an exciting story","To explain how or why something happens","To persuade the reader"], ans: 1 },
      { q: "Which connective shows cause and effect?", opts: ["Meanwhile","However","As a result"], ans: 2 },
      { q: "What tense is mainly used in explanation texts?", opts: ["Past","Present","Future"], ans: 1 },
    ],
    exit: "Write one sentence explaining how something works. Use a cause/effect connective.",
  },
  {
    id: 2,
    title: "Sequencing and Cause & Effect",
    li: "I can use time connectives and cause/effect language to sequence my explanation.",
    sc: ["I can use time connectives to order the stages of a process.", "I can use cause/effect connectives.", "I can write at least three linked steps in the correct order."],
    model: `How does rain form?\n\nFirst, the sun heats the surface of rivers, lakes and the sea. This causes water to evaporate and rise into the air as water vapour. Next, as the vapour rises, it cools down. Consequently, it condenses and forms tiny water droplets, which gather to make clouds. Eventually, the droplets become heavy enough to fall as rain.`,
    task_support: "Cut and sequence the stages of the water cycle. Stick them in order. Write a time connective before each stage.",
    task_core: "Write 4 sequenced stages explaining how rain forms. Begin each step with a time connective. Include at least two cause/effect phrases.",
    task_challenge: "Write a full sequenced explanation (5+ steps) of a process of your choice. Use a range of time connectives and cause/effect language. Vary your sentence starters.",
    word_bank: [...WORD_BANKS.time_connectives, ...WORD_BANKS.cause_effect],
    hinge: [
      { q: "Which sentence best shows cause and effect?", opts: ["It rained a lot last week.","The water evaporates because the sun heats it.","Rain is water that falls from clouds."], ans: 1 },
      { q: "Which time connective best links two stages of a process?", opts: ["On the other hand","Subsequently","In my opinion"], ans: 1 },
      { q: "Why do we number or use connectives in an explanation?", opts: ["To add opinions","To help the reader follow the stages in order","To make it more exciting"], ans: 1 },
    ],
    exit: "Write three stages of a process using a different time connective for each one.",
  },
  {
    id: 3,
    title: "Improve with Better Vocabulary and Connectives",
    li: "I can improve an explanation by upgrading vocabulary and using a wider range of connectives.",
    sc: ["I can replace weak words with precise technical or descriptive vocabulary.", "I can use a range of connectives (not just 'then' and 'next').", "I can improve a given paragraph and write my own improved version."],
    model: `Weak version:\n'The sun heats the water and it goes up and makes clouds and then it rains.'\n\nImproved version:\n'Solar energy heats the surface water, causing it to evaporate and rise as water vapour. As a result, the vapour condenses at higher altitudes, forming dense clouds. Eventually, precipitation falls back to Earth as rain.'`,
    task_support: "Take the weak sentence. Change one word to make it better. Use the word bank. Then copy the improved sentence.",
    task_core: "Improve the three weak explanation sentences on the board. Replace at least one word in each and add a connective. Write the improved version.",
    task_challenge: "Take your explanation from last lesson. Upgrade at least five vocabulary choices and swap any repeated connectives for a wider range. Write the improved version.",
    word_bank: ["evaporate","condense","precipitation","solar energy","atmosphere","absorb","release","transform","consequently","subsequently","therefore","furthermore"],
    hinge: [
      { q: "Which is the best upgrade for 'it goes up'?", opts: ["it moves","it rises rapidly","it does stuff"], ans: 1 },
      { q: "What does 'precise vocabulary' mean?", opts: ["Long words to impress","Exact, specific words that mean exactly what you want to say","Any word from the word bank"], ans: 1 },
      { q: "Which sentence uses a better connective than 'and then'?", opts: ["Water goes up and then clouds form.","Following evaporation, water vapour condenses into clouds.","Next water goes up and clouds happen."], ans: 1 },
    ],
    exit: "Write one sentence from today's improved explanation. Star the word or connective you are most proud of and say why you chose it.",
  },
];

const REPORT_CHECKLIST = [
  "Title is clear and tells the reader the topic.",
  "Written in the third person (he/she/it/they — not I/we).",
  "Written in the present tense.",
  "Has an introduction that sets up the topic.",
  "Has sub-headings to organise sections.",
  "Each paragraph has a topic sentence.",
  "Facts are included (no opinions).",
  "Formal language is used throughout.",
  "Connectives link ideas within and between paragraphs.",
  "Capital letters and full stops are correct.",
  "Spelling has been checked.",
];

const EXPLANATION_CHECKLIST = [
  "Title is a question (How…? / Why…?).",
  "Written in the present tense.",
  "Stages are in the correct order.",
  "Time connectives are used to sequence stages.",
  "Cause/effect language is used (because, as a result, therefore…).",
  "Technical vocabulary is included.",
  "Each stage is clearly explained.",
  "Capital letters and full stops are correct.",
  "Spelling has been checked.",
];

// ─── COMPONENTS ──────────────────────────────────────────────

function NavButton({ label, active, onClick, color, icon }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: active ? color : "white",
        color: active ? "white" : "#1E1B4B",
        border: `3px solid ${color}`,
        borderRadius: 16,
        padding: "10px 18px",
        fontFamily: "'Fredoka One', cursive",
        fontSize: 15,
        cursor: "pointer",
        transition: "all 0.2s",
        boxShadow: active ? `0 4px 16px ${color}66` : "0 2px 8px #0001",
        display: "flex",
        alignItems: "center",
        gap: 6,
        whiteSpace: "nowrap",
      }}
    >
      <span>{icon}</span> {label}
    </button>
  );
}

function Card({ children, color = C.purple, style = {} }) {
  return (
    <div className="fadeIn" style={{
      background: "white",
      borderRadius: 20,
      border: `3px solid ${color}33`,
      boxShadow: `0 4px 24px ${color}22`,
      padding: 24,
      ...style,
    }}>
      {children}
    </div>
  );
}

function SectionTitle({ title, color = C.purple, icon = "" }) {
  return (
    <h2 className="fredoka" style={{
      color,
      fontSize: 28,
      marginBottom: 16,
      display: "flex",
      alignItems: "center",
      gap: 10,
    }}>
      <span style={{ fontSize: 32 }}>{icon}</span> {title}
    </h2>
  );
}

function LevelTabs({ level, setLevel }) {
  const levels = [
    { key: "support",   label: "Support 🌱",   color: C.green  },
    { key: "core",      label: "Core ⭐",       color: C.blue   },
    { key: "challenge", label: "Challenge 🚀",  color: C.purple },
  ];
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
      {levels.map(l => (
        <button key={l.key} onClick={() => setLevel(l.key)} style={{
          background: level === l.key ? l.color : "white",
          color: level === l.key ? "white" : l.color,
          border: `2.5px solid ${l.color}`,
          borderRadius: 12,
          padding: "8px 18px",
          fontFamily: "'Fredoka One', cursive",
          fontSize: 15,
          cursor: "pointer",
          transition: "all 0.2s",
        }}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

function RevealButton({ label, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginTop: 10 }}>
      <button onClick={() => setOpen(o => !o)} style={{
        background: open ? C.coral : "#FFF0F0",
        color: open ? "white" : C.coral,
        border: `2px solid ${C.coral}`,
        borderRadius: 10,
        padding: "7px 16px",
        fontFamily: "'Fredoka One', cursive",
        fontSize: 14,
        cursor: "pointer",
      }}>
        👁 {open ? "Hide" : label}
      </button>
      {open && (
        <div className="fadeIn" style={{
          background: "#FFF8F8",
          border: `2px solid ${C.coral}44`,
          borderRadius: 12,
          padding: 14,
          marginTop: 8,
          fontSize: 15,
          lineHeight: 1.7,
          whiteSpace: "pre-wrap",
        }}>
          {children}
        </div>
      )}
    </div>
  );
}

function Timer() {
  const [seconds, setSeconds] = useState(300);
  const [running, setRunning] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (running) {
      ref.current = setInterval(() => setSeconds(s => s > 0 ? s - 1 : 0), 1000);
    } else clearInterval(ref.current);
    return () => clearInterval(ref.current);
  }, [running]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const pct = seconds / 300;
  const color = pct > 0.5 ? C.green : pct > 0.2 ? C.yellow : C.coral;

  return (
    <div style={{
      background: "white",
      border: `3px solid ${color}`,
      borderRadius: 16,
      padding: "10px 18px",
      display: "flex",
      alignItems: "center",
      gap: 10,
      boxShadow: `0 2px 12px ${color}44`,
    }}>
      <span className="fredoka" style={{ fontSize: 26, color, minWidth: 72 }}>⏱ {mm}:{ss}</span>
      <div style={{ display: "flex", gap: 6 }}>
        {[1,2,3,5,10].map(m => (
          <button key={m} onClick={() => { setSeconds(m*60); setRunning(false); }} style={{
            background: C.light, border: `1.5px solid #ccc`, borderRadius: 8,
            padding: "4px 8px", fontSize: 12, cursor: "pointer", fontFamily: "'Nunito', sans-serif", fontWeight: 700,
          }}>{m}m</button>
        ))}
        <button onClick={() => setRunning(r => !r)} style={{
          background: running ? C.coral : C.green, color: "white", border: "none",
          borderRadius: 8, padding: "4px 12px", fontFamily: "'Fredoka One', cursive", fontSize: 14, cursor: "pointer",
        }}>
          {running ? "⏸" : "▶"}
        </button>
      </div>
    </div>
  );
}

// ─── LESSON DISPLAY (Report & Explanation) ───────────────────

function LessonView({ lesson, color }) {
  const [level, setLevel] = useState("core");
  const [revealed, setRevealed] = useState({});
  const [notes, setNotes] = useState("");

  const task = level === "support" ? lesson.task_support : level === "core" ? lesson.task_core : lesson.task_challenge;

  const scaffold = {
    support: "📝 Sentence stems and paragraph frames are available. Focus on completing with support.",
    core:    "⭐ Use the model and word bank to help you. Aim for 2–3 paragraphs.",
    challenge: "🚀 Work independently. Challenge yourself to vary sentence structure and vocabulary.",
  };

  return (
    <div className="fadeIn print-area" style={{ display: "grid", gap: 16 }}>
      {/* LI / SC */}
      <Card color={color}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
          <div>
            <p style={{ fontSize: 12, color: "#999", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Learning Intention</p>
            <p className="fredoka" style={{ fontSize: 20, color: color, marginTop: 4 }}>{lesson.li}</p>
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <p style={{ fontSize: 12, color: "#999", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>Success Criteria</p>
          {lesson.sc.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginTop: 6 }}>
              <span style={{ color: color, fontWeight: 800, minWidth: 20 }}>✓</span>
              <p style={{ fontSize: 15, lineHeight: 1.6 }}>{s}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Model Text */}
      <Card color={color} style={{ background: `${color}0A` }}>
        <p className="fredoka" style={{ color, fontSize: 16, marginBottom: 8 }}>📖 Model Text (Teacher-Led)</p>
        <pre style={{ whiteSpace: "pre-wrap", fontFamily: "'Nunito', sans-serif", fontSize: 15, lineHeight: 1.8 }}>
          {lesson.model}
        </pre>
      </Card>

      {/* Task */}
      <Card color={color}>
        <p className="fredoka" style={{ color, fontSize: 16, marginBottom: 10 }}>📝 Your Task</p>
        <LevelTabs level={level} setLevel={setLevel} />
        <div style={{
          background: C.light, borderRadius: 12, padding: 16,
          borderLeft: `4px solid ${color}`, fontSize: 15, lineHeight: 1.7,
        }}>
          {task}
          <div style={{ marginTop: 10, fontSize: 13, color: "#777", fontStyle: "italic" }}>
            {scaffold[level]}
          </div>
        </div>
      </Card>

      {/* Word Bank */}
      <Card color={C.yellow}>
        <p className="fredoka" style={{ color: "#92400E", fontSize: 16, marginBottom: 10 }}>📚 Word Bank</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {lesson.word_bank.map((w, i) => (
            <span key={i} style={{
              background: C.yellow, color: "#78350F", padding: "4px 12px",
              borderRadius: 20, fontSize: 14, fontWeight: 700,
            }}>{w}</span>
          ))}
        </div>
      </Card>

      {/* Hinge Questions */}
      <Card color={C.teal}>
        <p className="fredoka" style={{ color: C.teal, fontSize: 16, marginBottom: 12 }}>❓ Hinge Questions (Check for Understanding)</p>
        {lesson.hinge.map((h, i) => (
          <div key={i} style={{ marginBottom: 14, background: "#F0FFFE", borderRadius: 12, padding: 12 }}>
            <p style={{ fontWeight: 700, marginBottom: 8 }}>{i + 1}. {h.q}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {h.opts.map((o, j) => (
                <span key={j} style={{
                  background: "white", border: "2px solid #00BFA5",
                  borderRadius: 8, padding: "4px 12px", fontSize: 14,
                }}>{String.fromCharCode(65 + j)}) {o}</span>
              ))}
            </div>
            <RevealButton label={`Show Answer`}>
              ✅ Answer: {String.fromCharCode(65 + h.ans)}) {h.opts[h.ans]}
            </RevealButton>
          </div>
        ))}
      </Card>

      {/* Exit Ticket */}
      <Card color={C.pink}>
        <p className="fredoka" style={{ color: C.pink, fontSize: 16, marginBottom: 8 }}>🎟 Exit Ticket</p>
        <p style={{ fontSize: 15, lineHeight: 1.7, marginBottom: 12 }}>{lesson.exit}</p>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Teacher notes / student responses..."
          style={{
            width: "100%", minHeight: 80, border: `2px solid ${C.pink}44`,
            borderRadius: 10, padding: 10, fontSize: 14, resize: "vertical",
          }}
        />
      </Card>
    </div>
  );
}

// ─── MODULE: HAVE A GO ───────────────────────────────────────

function HaveAGo() {
  const [genre, setGenre] = useState("recount");
  const [picked, setPicked] = useState(null);
  const [level, setLevel] = useState("core");

  const genres = [
    { key: "recount",       label: "Recount",      icon: "📖", color: C.blue   },
    { key: "description",   label: "Description",  icon: "🎨", color: C.purple },
    { key: "story_starter", label: "Story Starter",icon: "✨", color: C.coral  },
    { key: "opinion",       label: "Opinion",      icon: "💬", color: C.teal   },
  ];

  const prompts = HAVE_A_GO_PROMPTS[genre] || [];
  const current = genres.find(g => g.key === genre);

  const frames = {
    support: [
      "First, I will write about...",
      "Then, I want to say...",
      "Finally, I think...",
      "The most important thing is...",
    ],
    core: [
      "Use a time connective to start your second paragraph.",
      "Include at least one adjective in each sentence.",
      "Try to vary your sentence openers.",
    ],
    challenge: [
      "Vary your sentence structures (short for effect, longer for detail).",
      "Use a range of connectives.",
      "Include a rhetorical question or direct address.",
      "Challenge yourself with ambitious vocabulary.",
    ],
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <SectionTitle title="Have-a-Go Writing" icon="✍️" color={C.coral} />

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {genres.map(g => (
          <button key={g.key} onClick={() => { setGenre(g.key); setPicked(null); }} style={{
            background: genre === g.key ? g.color : "white",
            color: genre === g.key ? "white" : g.color,
            border: `2.5px solid ${g.color}`,
            borderRadius: 14, padding: "10px 20px",
            fontFamily: "'Fredoka One', cursive", fontSize: 16, cursor: "pointer",
          }}>
            {g.icon} {g.label}
          </button>
        ))}
      </div>

      <Card color={current.color}>
        <p className="fredoka" style={{ color: current.color, fontSize: 18, marginBottom: 14 }}>
          {current.icon} {current.label} Prompts
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px,1fr))", gap: 10 }}>
          {prompts.map((p, i) => (
            <button key={i} onClick={() => setPicked(i)} style={{
              background: picked === i ? current.color : "#FAFAFA",
              color: picked === i ? "white" : "#1E1B4B",
              border: `2px solid ${picked === i ? current.color : "#E5E7EB"}`,
              borderRadius: 12, padding: 12, textAlign: "left", cursor: "pointer",
              fontSize: 14, lineHeight: 1.5, fontFamily: "'Nunito', sans-serif",
              transition: "all 0.18s",
            }}>
              <span style={{ fontWeight: 800, opacity: 0.6 }}>{i + 1}. </span>{p}
            </button>
          ))}
        </div>
      </Card>

      {picked !== null && (
        <Card color={current.color} className="fadeIn" style={{ background: `${current.color}0D` }}>
          <p className="fredoka" style={{ color: current.color, fontSize: 20, marginBottom: 8 }}>📌 Today's Prompt</p>
          <p style={{ fontSize: 18, lineHeight: 1.8, marginBottom: 16, fontWeight: 700 }}>{prompts[picked]}</p>
          <LevelTabs level={level} setLevel={setLevel} />
          <div style={{ background: "white", borderRadius: 12, padding: 14, marginTop: 4 }}>
            <p className="fredoka" style={{ fontSize: 15, color: "#555", marginBottom: 8 }}>Writing Tips ({level})</p>
            {frames[level].map((f, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 6 }}>
                <span style={{ color: current.color, fontWeight: 800 }}>→</span>
                <p style={{ fontSize: 14, lineHeight: 1.6 }}>{f}</p>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <p className="fredoka" style={{ color: current.color, fontSize: 14, marginBottom: 6 }}>Useful connectives:</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {WORD_BANKS.general_connectives.slice(0, 10).map((w, i) => (
                <span key={i} style={{
                  background: `${current.color}22`, color: "#1E1B4B",
                  border: `1.5px solid ${current.color}55`,
                  padding: "3px 10px", borderRadius: 16, fontSize: 13, fontWeight: 700,
                }}>{w}</span>
              ))}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── MODULE: REPORT WRITING ──────────────────────────────────

function ReportWriting() {
  const [lessonIdx, setLessonIdx] = useState(0);

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <SectionTitle title="Report Writing" icon="📋" color={C.blue} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {REPORT_LESSONS.map((l, i) => (
          <button key={i} onClick={() => setLessonIdx(i)} style={{
            background: lessonIdx === i ? C.blue : "white",
            color: lessonIdx === i ? "white" : C.blue,
            border: `2.5px solid ${C.blue}`, borderRadius: 12,
            padding: "8px 16px", fontFamily: "'Fredoka One', cursive", fontSize: 14, cursor: "pointer",
          }}>
            Lesson {l.id}: {l.title.split(" ").slice(0,3).join(" ")}…
          </button>
        ))}
      </div>
      <LessonView lesson={REPORT_LESSONS[lessonIdx]} color={C.blue} />

      {/* Checklist */}
      <Card color={C.green}>
        <p className="fredoka" style={{ color: C.green, fontSize: 18, marginBottom: 12 }}>✅ Report Writing Checklist</p>
        {REPORT_CHECKLIST.map((item, i) => (
          <CheckItem key={i} text={item} />
        ))}
      </Card>
    </div>
  );
}

function CheckItem({ text }) {
  const [checked, setChecked] = useState(false);
  return (
    <div onClick={() => setChecked(c => !c)} style={{
      display: "flex", alignItems: "center", gap: 10, padding: "8px 4px",
      cursor: "pointer", borderBottom: "1px solid #F0F4FF",
    }}>
      <div style={{
        width: 24, height: 24, borderRadius: 6,
        border: `2.5px solid ${checked ? C.green : "#ccc"}`,
        background: checked ? C.green : "white",
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0, transition: "all 0.15s",
      }}>
        {checked && <span style={{ color: "white", fontWeight: 900, fontSize: 14 }}>✓</span>}
      </div>
      <p style={{ fontSize: 15, lineHeight: 1.5, textDecoration: checked ? "line-through" : "none", color: checked ? "#999" : "#1E1B4B" }}>
        {text}
      </p>
    </div>
  );
}

// ─── MODULE: EXPLANATION WRITING ─────────────────────────────

function ExplanationWriting() {
  const [lessonIdx, setLessonIdx] = useState(0);

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <SectionTitle title="Explanation Writing" icon="🔍" color={C.teal} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {EXPLANATION_LESSONS.map((l, i) => (
          <button key={i} onClick={() => setLessonIdx(i)} style={{
            background: lessonIdx === i ? C.teal : "white",
            color: lessonIdx === i ? "white" : C.teal,
            border: `2.5px solid ${C.teal}`, borderRadius: 12,
            padding: "8px 16px", fontFamily: "'Fredoka One', cursive", fontSize: 14, cursor: "pointer",
          }}>
            Lesson {l.id}: {l.title.split(" ").slice(0,3).join(" ")}…
          </button>
        ))}
      </div>
      <LessonView lesson={EXPLANATION_LESSONS[lessonIdx]} color={C.teal} />

      <Card color={C.green}>
        <p className="fredoka" style={{ color: C.green, fontSize: 18, marginBottom: 12 }}>✅ Explanation Writing Checklist</p>
        {EXPLANATION_CHECKLIST.map((item, i) => (
          <CheckItem key={i} text={item} />
        ))}
      </Card>
    </div>
  );
}

// ─── MODULE: SENTENCE BUILDER ────────────────────────────────

const SENTENCE_PARTS = {
  adjectives:   ["enormous","tiny","mysterious","sparkling","ancient","ferocious","delicate","gloomy"],
  prepositions: ["under the dark sky","beside the old river","through the twisted trees","beyond the iron gate","across the frozen field"],
  connectives:  ["because","but","so","although","however","unless","until","whenever"],
  time_openers: ["Early in the morning,","Just as the sun set,","Without warning,","Later that day,","As the clock struck midnight,"],
};

function SentenceBuilder() {
  const [kernel, setKernel] = useState("The dog ran.");
  const [parts, setParts] = useState([]);
  const [level, setLevel] = useState("core");

  const addPart = useCallback((type) => {
    const arr = SENTENCE_PARTS[type];
    const choice = arr[Math.floor(Math.random() * arr.length)];
    setParts(p => [...p, { type, text: choice }]);
  }, []);

  const buildSentence = () => {
    const opener = parts.find(p => p.type === "time_openers")?.text || "";
    const adj    = parts.find(p => p.type === "adjectives")?.text || "";
    const prep   = parts.find(p => p.type === "prepositions")?.text || "";
    const conn   = parts.find(p => p.type === "connectives")?.text || "";
    const base   = kernel.replace(".", "");
    let sentence = "";
    if (opener) sentence += opener + " ";
    sentence += base;
    if (adj) sentence += `, looking ${adj},`;
    if (prep) sentence += " " + prep;
    if (conn) sentence += " " + conn + " [continue...]";
    return sentence.trim().replace(/,,/g, ",") + ".";
  };

  const supportSentence = kernel;
  const coreSentence = buildSentence();
  const challengeSentence = coreSentence + " [Add a relative clause or extra detail here.]";

  const versions = {
    support:   supportSentence,
    core:      coreSentence,
    challenge: challengeSentence,
  };

  const colors = { support: C.green, core: C.blue, challenge: C.purple };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <SectionTitle title="Sentence Builder" icon="🧩" color={C.purple} />
      <Card color={C.purple}>
        <p className="fredoka" style={{ color: C.purple, fontSize: 18, marginBottom: 12 }}>1. Start with a kernel sentence</p>
        <input
          value={kernel}
          onChange={e => setKernel(e.target.value)}
          style={{
            width: "100%", border: `2px solid ${C.purple}55`, borderRadius: 10,
            padding: "10px 14px", fontSize: 18, fontFamily: "'Nunito', sans-serif", fontWeight: 700,
          }}
          placeholder="e.g. The dog ran."
        />
      </Card>

      <Card color={C.lavender}>
        <p className="fredoka" style={{ color: C.purple, fontSize: 18, marginBottom: 12 }}>2. Tap to add ingredients ✨</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
          {[
            { key: "adjectives",   label: "🎨 Add Adjective",    color: C.pink   },
            { key: "prepositions", label: "📍 Add Prepositional Phrase", color: C.orange },
            { key: "connectives",  label: "🔗 Add Connective",   color: C.teal   },
            { key: "time_openers", label: "⏰ Add Time Opener",  color: C.blue   },
          ].map(b => (
            <button key={b.key} onClick={() => addPart(b.key)} style={{
              background: b.color, color: "white", border: "none",
              borderRadius: 12, padding: "10px 16px",
              fontFamily: "'Fredoka One', cursive", fontSize: 15, cursor: "pointer",
              boxShadow: `0 3px 10px ${b.color}55`,
            }}>
              {b.label}
            </button>
          ))}
          <button onClick={() => setParts([])} style={{
            background: "#fee2e2", color: C.coral, border: `2px solid ${C.coral}`,
            borderRadius: 12, padding: "10px 14px",
            fontFamily: "'Fredoka One', cursive", fontSize: 14, cursor: "pointer",
          }}>
            🔄 Reset
          </button>
        </div>
        {parts.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
            {parts.map((p, i) => (
              <span key={i} style={{
                background: C.light, border: "1.5px solid #C4B5FD",
                borderRadius: 8, padding: "4px 10px", fontSize: 13, fontWeight: 700,
              }}>
                {p.text}
                <button onClick={() => setParts(prev => prev.filter((_, j) => j !== i))}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#999", marginLeft: 4, fontSize: 12 }}>✕</button>
              </span>
            ))}
          </div>
        )}
      </Card>

      <Card color={C.purple} style={{ background: `${C.purple}08` }}>
        <p className="fredoka" style={{ color: C.purple, fontSize: 18, marginBottom: 14 }}>3. See it at each level</p>
        <LevelTabs level={level} setLevel={setLevel} />
        <div style={{
          background: "white", borderRadius: 14, padding: 18,
          border: `3px solid ${colors[level]}44`,
          fontSize: 20, lineHeight: 1.8, fontWeight: 700,
          color: "#1E1B4B", minHeight: 60,
        }}>
          {versions[level]}
        </div>
        <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
          {(["support","core","challenge"] ).filter(l => l !== level).map(l => (
            <div key={l} style={{ background: `${colors[l]}11`, borderRadius: 10, padding: 10 }}>
              <p style={{ fontSize: 12, color: colors[l], fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>
                {l === "support" ? "🌱 Support" : l === "core" ? "⭐ Core" : "🚀 Challenge"}
              </p>
              <p style={{ fontSize: 15, lineHeight: 1.6 }}>{versions[l]}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─── MODULE: WORD BANKS ──────────────────────────────────────

function WordBanks() {
  const banks = [
    { key: "general_connectives", label: "General Connectives",   color: C.blue,   icon: "🔗" },
    { key: "time_connectives",    label: "Time Connectives",      color: C.teal,   icon: "⏰" },
    { key: "cause_effect",        label: "Cause & Effect",        color: C.purple, icon: "⚡" },
    { key: "report_openers",      label: "Report Openers",        color: C.orange, icon: "📋" },
    { key: "explanation_openers", label: "Explanation Openers",   color: C.coral,  icon: "🔍" },
  ];

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <SectionTitle title="Word Banks & Connectives" icon="📚" color={C.yellow} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px,1fr))", gap: 16 }}>
        {banks.map(b => (
          <Card key={b.key} color={b.color}>
            <p className="fredoka" style={{ color: b.color, fontSize: 18, marginBottom: 12 }}>
              {b.icon} {b.label}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {(WORD_BANKS[b.key] || []).map((w, i) => (
                <span key={i} style={{
                  background: `${b.color}18`, color: "#1E1B4B",
                  border: `1.5px solid ${b.color}55`,
                  padding: "4px 12px", borderRadius: 20, fontSize: 14, fontWeight: 700,
                }}>{w}</span>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── MODULE: SAVED LESSONS ───────────────────────────────────

function SavedLessons() {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem("p4_saved") || "[]"); } catch { return []; }
  });

  const save = () => {
    if (!name.trim()) return;
    const entry = { id: Date.now(), name, note, date: new Date().toLocaleDateString("en-GB") };
    const next = [entry, ...saved];
    setSaved(next);
    localStorage.setItem("p4_saved", JSON.stringify(next));
    setName(""); setNote("");
  };

  const remove = (id) => {
    const next = saved.filter(s => s.id !== id);
    setSaved(next);
    localStorage.setItem("p4_saved", JSON.stringify(next));
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <SectionTitle title="Saved Lessons & Export" icon="💾" color={C.navy} />
      <Card color={C.blue}>
        <p className="fredoka" style={{ color: C.blue, fontSize: 18, marginBottom: 12 }}>Save a Note</p>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Lesson name…"
          style={{ width: "100%", border: `2px solid ${C.blue}44`, borderRadius: 10, padding: "8px 12px", fontSize: 16, marginBottom: 10, fontFamily: "'Nunito', sans-serif" }} />
        <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Notes, reflections, next steps…"
          style={{ width: "100%", minHeight: 80, border: `2px solid ${C.blue}44`, borderRadius: 10, padding: 10, fontSize: 14, resize: "vertical" }} />
        <button onClick={save} style={{
          marginTop: 10, background: C.blue, color: "white", border: "none",
          borderRadius: 10, padding: "10px 24px", fontFamily: "'Fredoka One', cursive", fontSize: 16, cursor: "pointer",
        }}>💾 Save</button>
      </Card>

      <Card color={C.blue}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <p className="fredoka" style={{ color: C.blue, fontSize: 18 }}>Saved Lessons ({saved.length})</p>
          <button onClick={() => window.print()} style={{
            background: C.teal, color: "white", border: "none",
            borderRadius: 10, padding: "8px 18px", fontFamily: "'Fredoka One', cursive", fontSize: 14, cursor: "pointer",
          }}>🖨 Print Page</button>
        </div>
        {saved.length === 0 && <p style={{ color: "#999", fontSize: 15 }}>No saved lessons yet.</p>}
        {saved.map(s => (
          <div key={s.id} style={{
            background: C.light, borderRadius: 12, padding: 14, marginBottom: 10,
            display: "flex", justifyContent: "space-between", alignItems: "flex-start",
          }}>
            <div>
              <p style={{ fontWeight: 800, fontSize: 16 }}>{s.name}</p>
              <p style={{ fontSize: 13, color: "#888", marginBottom: 6 }}>{s.date}</p>
              {s.note && <p style={{ fontSize: 14, lineHeight: 1.6 }}>{s.note}</p>}
            </div>
            <button onClick={() => remove(s.id)} style={{
              background: "#FEE2E2", color: C.coral, border: "none",
              borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontWeight: 700, fontSize: 13,
            }}>✕</button>
          </div>
        ))}
      </Card>
    </div>
  );
}

// ─── TOPIC IMAGE SEARCH (Wikipedia) ─────────────────────────

function TopicImageSearch() {
  const [query, setQuery]   = useState("");
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState("");

  const search = async () => {
    if (!query.trim()) return;
    setLoading(true); setError(""); setImages([]);
    try {
      const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&prop=pageimages|pageterms&pithumbsize=300&format=json&origin=*`;
      const res = await fetch(url);
      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {});
      const imgs = pages.filter(p => p.thumbnail).map(p => ({
        src: p.thumbnail.source,
        title: p.title,
      }));
      setImages(imgs);
      if (imgs.length === 0) setError("No images found. Try a different search term.");
    } catch {
      setError("Could not reach Wikipedia. Check your internet connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card color={C.orange} style={{ marginTop: 16 }}>
      <p className="fredoka" style={{ color: C.orange, fontSize: 18, marginBottom: 12 }}>🌐 Topic Image Search (Wikipedia)</p>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === "Enter" && search()}
          placeholder="Search e.g. Glasgow Subway, rainforest…"
          style={{ flex: 1, border: `2px solid ${C.orange}55`, borderRadius: 10, padding: "8px 12px", fontSize: 15, fontFamily: "'Nunito', sans-serif" }}
        />
        <button onClick={search} style={{
          background: C.orange, color: "white", border: "none",
          borderRadius: 10, padding: "8px 20px", fontFamily: "'Fredoka One', cursive", fontSize: 15, cursor: "pointer",
        }}>🔍 Search</button>
      </div>
      {loading && <p style={{ color: "#999", fontSize: 14 }}>Searching Wikipedia…</p>}
      {error   && <p style={{ color: C.coral, fontSize: 14 }}>{error}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {images.map((img, i) => (
          <div key={i} style={{ borderRadius: 12, overflow: "hidden", border: `2px solid ${C.orange}33`, width: 140 }}>
            <img src={img.src} alt={img.title} style={{ width: "100%", height: 110, objectFit: "cover", display: "block" }} />
            <p style={{ fontSize: 11, padding: "4px 6px", color: "#555", lineHeight: 1.3 }}>{img.title}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ─── ROOT APP ────────────────────────────────────────────────

const MODULES = [
  { key: "havego",      label: "Have-a-Go",     icon: "✍️", color: C.coral   },
  { key: "report",      label: "Report Writing", icon: "📋", color: C.blue   },
  { key: "explanation", label: "Explanation",    icon: "🔍", color: C.teal   },
  { key: "sentence",    label: "Sentence Builder",icon: "🧩",color: C.purple },
  { key: "wordbanks",   label: "Word Banks",     icon: "📚", color: C.yellow },
  { key: "saved",       label: "Saved / Export", icon: "💾", color: C.navy   },
];

export default function App() {
  const [active, setActive] = useState("havego");
  const today = new Date().toLocaleDateString("en-GB", { weekday:"long", year:"numeric", month:"long", day:"numeric" });

  const renderModule = () => {
    switch (active) {
      case "havego":      return <HaveAGo />;
      case "report":      return <ReportWriting />;
      case "explanation": return <ExplanationWriting />;
      case "sentence":    return <SentenceBuilder />;
      case "wordbanks":   return <WordBanks />;
      case "saved":       return <SavedLessons />;
      default:            return null;
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: C.light, fontFamily: "'Nunito', sans-serif" }}>
      {/* Header */}
      <div style={{
        background: `linear-gradient(135deg, ${C.navy} 0%, #3730A3 100%)`,
        padding: "0 24px",
        boxShadow: "0 4px 20px #0003",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0 8px", flexWrap: "wrap", gap: 10 }}>
            <div>
              <h1 className="fredoka" style={{ color: "white", fontSize: 28, lineHeight: 1 }}>
                ✏️ P4 Writing Whiteboard
              </h1>
              <p style={{ color: "#A5B4FC", fontSize: 13, marginTop: 2 }}>{today}</p>
            </div>
            <div className="no-print">
              <Timer />
            </div>
          </div>
          <div className="no-print" style={{ display: "flex", gap: 8, paddingBottom: 12, overflowX: "auto", flexWrap: "wrap" }}>
            {MODULES.map(m => (
              <NavButton key={m.key} label={m.label} icon={m.icon} active={active === m.key}
                color={m.color} onClick={() => setActive(m.key)} />
            ))}
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "28px 20px 60px" }}>
        {renderModule()}
        {/* Image search always visible at bottom */}
        {active !== "saved" && <TopicImageSearch />}
      </div>
    </div>
  );
}
