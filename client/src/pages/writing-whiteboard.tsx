import { useState, useRef, useCallback } from "react";
import { ArrowLeft, Book, MessageSquare, PenTool, Lightbulb, CheckCircle2, ChevronRight, ChevronLeft, Eye, EyeOff, RotateCcw, Highlighter, LayoutTemplate, Monitor } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";

// ─── DATA ────────────────────────────────────────────────────────────────────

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

const CONNECTIVES_BANK = ["however","although","furthermore","in addition","on the other hand","therefore","as a result","because","despite","moreover","first","next","then","after that","finally","eventually","consequently","for example","in conclusion","since","which means that","due to"];

const FEATURE_TAGS = [
  { id: "topic",     label: "Topic sentence",   color: "bg-blue-500",   text: "text-blue-700",   bg: "bg-blue-100",   border: "border-blue-400" },
  { id: "connective",label: "Connective",        color: "bg-purple-500", text: "text-purple-700", bg: "bg-purple-100", border: "border-purple-400" },
  { id: "third",     label: "Third person",      color: "bg-emerald-500",text: "text-emerald-700",bg: "bg-emerald-100",border: "border-emerald-400" },
  { id: "formal",    label: "Formal language",   color: "bg-amber-500",  text: "text-amber-700",  bg: "bg-amber-100",  border: "border-amber-400" },
  { id: "present",   label: "Present tense",     color: "bg-rose-500",   text: "text-rose-700",   bg: "bg-rose-100",   border: "border-rose-400" },
  { id: "causal",    label: "Causal connective", color: "bg-cyan-500",   text: "text-cyan-700",   bg: "bg-cyan-100",   border: "border-cyan-400" },
];

const REPORT_LESSONS = [
  {
    id: 1,
    title: "Purpose, Audience & Features",
    li: "I can identify the purpose and key features of a non-chronological report.",
    sc: [
      "I can say what a report is for and who reads it.",
      "I can spot at least 3 features of a report.",
      "I can write a topic sentence for a section heading.",
    ],
    sections: [
      { title: "Introduction", text: "Glasgow is a city in the west of Scotland. It is one of the largest cities in the United Kingdom." },
      { title: "Landmarks", text: "Glasgow has many famous landmarks. The Kelvingrove Art Gallery and Museum is visited by millions of people every year. The Riverside Museum is home to hundreds of vehicles from Glasgow's history." },
      { title: "Transport", text: "Glasgow is well known for its transport links. The city has an underground railway called the Subway. Buses and trains connect Glasgow to the rest of Scotland." },
    ],
    frame: [
      { label: "Introduction", placeholder: "Start with a general statement about what the report is about. Who? What? Where?" },
      { label: "Section 1 – [Choose a sub-heading]", placeholder: "Begin with a topic sentence. Then add 2–3 facts about this aspect." },
      { label: "Section 2 – [Choose a sub-heading]", placeholder: "Begin with a topic sentence. Then add 2–3 facts about this aspect." },
      { label: "Section 3 – [Choose a sub-heading]", placeholder: "Begin with a topic sentence. Then add 2–3 facts about this aspect." },
    ],
    word_bank: ["fact","heading","sub-heading","introduction","present tense","third person","topic sentence","formal language"],
  },
  {
    id: 2,
    title: "Note-Taking Under Headings",
    li: "I can take notes under headings to gather information for my report.",
    sc: [
      "I can use sub-headings to organise my notes.",
      "I can write notes in my own words (not copy).",
      "I can include at least two facts under each heading.",
    ],
    sections: [
      { title: "Topic", text: "Topic: The Glasgow Subway" },
      { title: "History", text: "History\n- Opened 1896\n- One of the oldest underground railways in the world\n- Called 'The Clockwork Orange' because of bright orange trains" },
      { title: "Route", text: "Route\n- 15 stations in a circle\n- Inner and outer circle routes\n- Journey around whole circle takes about 24 minutes" },
      { title: "Facts", text: "Facts\n- Runs under the River Clyde\n- Used by thousands of passengers every day" },
    ],
    frame: [
      { label: "Topic / Title", placeholder: "Write the name of your subject as a heading." },
      { label: "Sub-heading 1: [e.g. History]", placeholder: "• Note 1\n• Note 2\n• Note 3" },
      { label: "Sub-heading 2: [e.g. What / Where]", placeholder: "• Note 1\n• Note 2\n• Note 3" },
      { label: "Sub-heading 3: [e.g. Interesting facts]", placeholder: "• Note 1\n• Note 2\n• Note 3" },
    ],
    word_bank: ["note","bullet point","sub-heading","key word","paraphrase","organise","section","fact"],
  },
  {
    id: 3,
    title: "Plan and First Draft",
    li: "I can use my notes to write a planned first draft of my report.",
    sc: [
      "I can turn my bullet-point notes into full sentences.",
      "I can use a topic sentence to begin each paragraph.",
      "I can write in the third person and present tense.",
    ],
    sections: [
      { title: "Introduction", text: "The Glasgow Subway is a famous underground railway. It is one of the oldest in the world." },
      { title: "History", text: "The Subway first opened in 1896. It was powered by a cable system before it became electric. People call it 'The Clockwork Orange' because of its bright orange trains." },
      { title: "Route", text: "The Subway follows a circular route with 15 stations. Passengers can travel on the inner or outer circle. It takes approximately 24 minutes to complete the full route." },
    ],
    frame: [
      { label: "Introduction", placeholder: "Write 1–2 sentences introducing the topic. Use the present tense.\ne.g. 'The ___ is a ___. It is located in ___...'" },
      { label: "Paragraph 1 – [Sub-heading]", placeholder: "Topic sentence: [Aspect] is...\nFact 1:\nFact 2:\nConnective + extra detail:" },
      { label: "Paragraph 2 – [Sub-heading]", placeholder: "Topic sentence: [Aspect] is...\nFact 1:\nFact 2:\nConnective + extra detail:" },
      { label: "Paragraph 3 – [Sub-heading]", placeholder: "Topic sentence: [Aspect] is...\nFact 1:\nFact 2:\nConnective + extra detail:" },
    ],
    word_bank: ["however","although","furthermore","in addition","on the other hand","paragraph","draft","topic sentence","third person","present tense"],
  },
];

const EXPLANATION_LESSONS = [
  {
    id: 1,
    title: "Structure & Features",
    li: "I can identify the structure and features of an explanation text.",
    sc: [
      "I can explain the purpose of an explanation text.",
      "I can identify the title, opening statement, and logical steps.",
      "I can use causal connectives to link ideas.",
    ],
    sections: [
      { title: "Title + Opening", text: "How a Rainbow is Formed\n\nA rainbow is a beautiful natural phenomenon that appears in the sky when it is both sunny and raining at the same time." },
      { title: "Step 1", text: "First, sunlight shines through raindrops in the air. As the light enters the droplet, it slows down and bends. This is called refraction." },
      { title: "Step 2 + Conclusion", text: "Next, the light reflects off the back of the raindrop. Finally, as the light leaves the droplet, it spreads out into its seven different colours: red, orange, yellow, green, blue, indigo, and violet. This creates the colourful arc we see in the sky." },
    ],
    frame: [
      { label: "Title", placeholder: "How/Why does ___ happen?" },
      { label: "Opening Statement", placeholder: "Write 1–2 sentences explaining what this is and when/where it happens.\ne.g. 'A rainbow is a ___ that appears when ___...'" },
      { label: "Step 1 – First cause", placeholder: "First, ___.\nThis causes ___.\n[Add a scientific detail]" },
      { label: "Step 2 – What happens next", placeholder: "Next/As a result, ___.\nThis means that ___." },
      { label: "Step 3 – Final outcome", placeholder: "Finally, ___.\nThis is why we see/get ___." },
    ],
    word_bank: ["cause","effect","process","phenomenon","refraction","reflection","logical","sequence","first","next","finally","as a result"],
  },
  {
    id: 2,
    title: "Using Causal Connectives",
    li: "I can use causal connectives to explain how and why things happen.",
    sc: [
      "I can identify causal connectives in a text.",
      "I can use 'because', 'as a result', and 'therefore' correctly.",
      "I can explain a simple process using these words.",
    ],
    sections: [
      { title: "Title + Opening", text: "Why Do Leaves Change Colour?\n\nIn autumn, the days become shorter and there is less sunlight. Because of this, trees stop making food through their leaves." },
      { title: "Middle – The process", text: "The green colour in leaves comes from chlorophyll. When the tree stops making food, the chlorophyll breaks down. As a result, the hidden yellow and orange colours start to show through." },
      { title: "Conclusion", text: "Eventually, the leaves become dry and brittle. Therefore, they fall off the tree so that the tree can save energy for the winter." },
    ],
    frame: [
      { label: "Title + Opening", placeholder: "Why does ___ happen?\n\n___ occurs because ___. This means that ___." },
      { label: "Middle – Cause 1", placeholder: "Because of this, ___.\n[Explain the first part of the process]" },
      { label: "Middle – Cause 2", placeholder: "As a result, ___.\n[Continue explaining. Use 'which means that' or 'this leads to']" },
      { label: "Conclusion", placeholder: "Therefore / Eventually, ___.\nThis is why ___." },
    ],
    word_bank: ["because","as a result","therefore","consequently","due to","since","this leads to","which means","eventually","furthermore"],
  },
];

// ─── TYPES ───────────────────────────────────────────────────────────────────

type TeachTab = "model" | "annotate" | "frame" | "canvas";

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function TabStrip({ tabs, active, onSelect, color }: {
  tabs: { id: TeachTab; icon: React.ReactNode; label: string }[];
  active: TeachTab;
  onSelect: (t: TeachTab) => void;
  color: string;
}) {
  return (
    <div className="flex gap-2 bg-white/60 backdrop-blur rounded-2xl p-1.5 border border-white/50 shrink-0 shadow-sm">
      {tabs.map(t => (
        <button
          key={t.id}
          onClick={() => onSelect(t.id)}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-base transition-all ${
            active === t.id ? `${color} text-white shadow-md` : "text-slate-500 hover:bg-white/60"
          }`}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}

function ModelReveal({ sections }: { sections: { title?: string; text: string }[] }) {
  const [revealed, setRevealed] = useState<number[]>([]);
  const revealNext = () => setRevealed(prev => {
    const next = sections.findIndex((_, i) => !prev.includes(i));
    return next === -1 ? prev : [...prev, next];
  });
  const reset = () => setRevealed([]);
  const allRevealed = revealed.length === sections.length;

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex gap-3 shrink-0">
        <button onClick={revealNext} disabled={allRevealed}
          className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 disabled:opacity-40 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-sm">
          <Eye className="w-5 h-5" /> Reveal next section
        </button>
        <button onClick={reset}
          className="flex items-center gap-2 px-6 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all">
          <RotateCcw className="w-5 h-5" /> Reset
        </button>
        {!allRevealed && (
          <button onClick={() => setRevealed(sections.map((_, i) => i))}
            className="flex items-center gap-2 px-6 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all">
            <EyeOff className="w-5 h-5" /> Reveal all
          </button>
        )}
      </div>
      <div className="flex-1 flex flex-col gap-3 overflow-y-auto pr-1">
        {sections.map((sec, i) => (
          <AnimatePresence key={i}>
            {revealed.includes(i) ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
              >
                {sec.title && (
                  <div className="bg-indigo-50 border-b border-indigo-100 px-6 py-2">
                    <span className="text-sm font-black text-indigo-600 uppercase tracking-wider">{sec.title}</span>
                  </div>
                )}
                <p className="px-6 py-4 text-xl leading-relaxed text-slate-700 font-medium whitespace-pre-wrap">{sec.text}</p>
              </motion.div>
            ) : (
              <div
                onClick={revealNext}
                className="bg-slate-100 border-2 border-dashed border-slate-300 rounded-2xl px-6 py-5 flex items-center gap-3 cursor-pointer hover:bg-slate-200 transition-all group"
              >
                {sec.title && <span className="text-sm font-black text-slate-400 uppercase tracking-wider">{sec.title}</span>}
                <span className="text-slate-300 font-bold text-lg flex-1">{"• • • • • • • • • • •"}</span>
                <span className="text-slate-400 text-sm font-bold group-hover:text-indigo-500 transition-colors">Tap to reveal →</span>
              </div>
            )}
          </AnimatePresence>
        ))}
      </div>
    </div>
  );
}

function AnnotateView({ sections, availableTags }: {
  sections: { title?: string; text: string }[];
  availableTags?: string[];
}) {
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [active, setActive] = useState<string | null>(null);
  const [popoverSentence, setPopoverSentence] = useState<string | null>(null);

  const allSentences = sections.flatMap(s =>
    s.text.split(/(?<=[.!?])\s+/).filter(Boolean).map(t => t.trim()).filter(t => t.length > 4)
  );

  const usedTags = availableTags
    ? FEATURE_TAGS.filter(t => availableTags.includes(t.id) || true)
    : FEATURE_TAGS;

  const getTag = (id: string) => FEATURE_TAGS.find(t => t.id === id);

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex flex-wrap gap-2 shrink-0">
        {usedTags.map(tag => (
          <button
            key={tag.id}
            onClick={() => setActive(active === tag.id ? null : tag.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all border-2 ${
              active === tag.id ? `${tag.color} text-white border-transparent shadow-md scale-105` : `${tag.bg} ${tag.text} ${tag.border}`
            }`}
          >
            <span className={`w-3 h-3 rounded-full ${tag.color}`} />
            {tag.label}
          </button>
        ))}
        <button onClick={() => { setLabels({}); setActive(null); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all border-2 border-slate-200 ml-2">
          <RotateCcw className="w-4 h-4" /> Clear all
        </button>
        {!active && (
          <span className="text-slate-400 text-sm font-semibold self-center ml-2">← Select a tag, then click any sentence</span>
        )}
        {active && (
          <span className="text-slate-600 text-sm font-bold self-center ml-2">
            Now click a sentence to label it as <span className={`px-2 py-0.5 rounded ${getTag(active)?.bg} ${getTag(active)?.text}`}>{getTag(active)?.label}</span>
          </span>
        )}
      </div>

      <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 overflow-y-auto">
        <div className="flex flex-col gap-3">
          {sections.map((sec, si) => (
            <div key={si}>
              {sec.title && (
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 mt-3 first:mt-0">{sec.title}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {sec.text.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 4).map((sentence, idx) => {
                  const key = `${si}-${idx}`;
                  const tagId = labels[key];
                  const tag = tagId ? getTag(tagId) : null;
                  return (
                    <div key={key} className="relative group">
                      {tag && (
                        <span className={`absolute -top-5 left-0 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${tag.bg} ${tag.text} whitespace-nowrap z-10`}>
                          {tag.label}
                        </span>
                      )}
                      <span
                        onClick={() => {
                          if (active) {
                            setLabels(prev => ({ ...prev, [key]: active }));
                          }
                        }}
                        className={`inline cursor-pointer text-xl leading-relaxed font-medium rounded-lg px-1 py-0.5 transition-all ${
                          tag ? `${tag.bg} ${tag.text} border-b-2 ${tag.border}` :
                          active ? "hover:bg-slate-100 text-slate-700" : "text-slate-700"
                        }`}
                      >
                        {sentence.trim()}{" "}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FrameView({ frame, wordBank, accentColor }: {
  frame: { label: string; placeholder: string }[];
  wordBank: string[];
  accentColor: string;
}) {
  const [texts, setTexts] = useState<string[]>(frame.map(() => ""));
  const textareaRefs = useRef<(HTMLTextAreaElement | null)[]>([]);

  const insertWord = (word: string, idx: number) => {
    const ta = textareaRefs.current[idx];
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const newText = texts[idx].slice(0, start) + word + " " + texts[idx].slice(end);
    const updated = [...texts];
    updated[idx] = newText;
    setTexts(updated);
    setTimeout(() => {
      ta.focus();
      ta.setSelectionRange(start + word.length + 1, start + word.length + 1);
    }, 0);
  };

  return (
    <div className="flex flex-col gap-3 h-full overflow-y-auto pr-1">
      {frame.map((box, i) => (
        <div key={i} className="bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
          <div className={`${accentColor} px-5 py-2 flex items-center justify-between`}>
            <span className="font-black text-white text-sm uppercase tracking-wider">{box.label}</span>
            <div className="flex gap-1.5 flex-wrap justify-end">
              {wordBank.slice(0, 5).map(w => (
                <button key={w} onClick={() => insertWord(w, i)}
                  className="px-2 py-0.5 bg-white/20 hover:bg-white/40 text-white text-xs font-bold rounded-lg transition-all">
                  +{w}
                </button>
              ))}
            </div>
          </div>
          <textarea
            ref={el => textareaRefs.current[i] = el}
            value={texts[i]}
            onChange={e => { const u = [...texts]; u[i] = e.target.value; setTexts(u); }}
            placeholder={box.placeholder}
            rows={3}
            className="w-full px-5 py-4 text-xl font-medium text-slate-700 placeholder-slate-300 resize-none focus:outline-none leading-relaxed"
          />
        </div>
      ))}
    </div>
  );
}

function CanvasView({ prompt, wordBank, accentColor }: {
  prompt?: string;
  wordBank: string[];
  accentColor: string;
}) {
  const [text, setText] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);

  const insertWord = (word: string) => {
    const ta = taRef.current;
    if (!ta) return;
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const newText = text.slice(0, s) + word + " " + text.slice(e);
    setText(newText);
    setTimeout(() => { ta.focus(); ta.setSelectionRange(s + word.length + 1, s + word.length + 1); }, 0);
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      {prompt && (
        <div className={`${accentColor} rounded-2xl px-6 py-3 shrink-0`}>
          <p className="text-white font-bold text-lg leading-snug">✍️ {prompt}</p>
        </div>
      )}
      <div className="flex-1 bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden flex flex-col relative" style={{
        backgroundImage: "repeating-linear-gradient(transparent, transparent 39px, #e2e8f0 39px, #e2e8f0 40px)",
        backgroundPositionY: "8px",
      }}>
        <textarea
          ref={taRef}
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Start typing to model writing here..."
          className="flex-1 w-full px-8 pt-2 text-2xl font-medium text-slate-800 placeholder-slate-300 resize-none focus:outline-none leading-[40px] bg-transparent"
          style={{ lineHeight: "40px" }}
        />
      </div>
      <div className="shrink-0 bg-slate-900 rounded-2xl p-4 flex flex-col gap-2">
        <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Word bank — click to insert</span>
        <div className="flex flex-wrap gap-2">
          {wordBank.map(w => (
            <button key={w} onClick={() => insertWord(w)}
              className="px-4 py-1.5 bg-white/10 hover:bg-white/25 text-white font-bold text-base rounded-xl transition-all">
              {w}
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-3 shrink-0">
        <button onClick={() => setText("")}
          className="flex items-center gap-2 px-5 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all text-sm">
          <RotateCcw className="w-4 h-4" /> Clear canvas
        </button>
      </div>
    </div>
  );
}

// ─── TEACHING PANEL (shared by Report + Explanation) ─────────────────────────

const TEACH_TABS = [
  { id: "model" as TeachTab,   icon: <Eye className="w-4 h-4" />,          label: "Model Text"    },
  { id: "annotate" as TeachTab,icon: <Highlighter className="w-4 h-4" />,  label: "Annotate"      },
  { id: "frame" as TeachTab,   icon: <LayoutTemplate className="w-4 h-4" />,label: "Writing Frame" },
  { id: "canvas" as TeachTab,  icon: <Monitor className="w-4 h-4" />,      label: "Live Canvas"   },
];

function TeachingPanel({
  lesson,
  accentClass,
  wordBankExtra,
}: {
  lesson: typeof REPORT_LESSONS[0] | typeof EXPLANATION_LESSONS[0];
  accentClass: string;
  wordBankExtra?: string[];
}) {
  const [tab, setTab] = useState<TeachTab>("model");
  const allWords = [...(lesson.word_bank || []), ...(wordBankExtra || CONNECTIVES_BANK)];

  return (
    <div className="flex-1 flex flex-col gap-4 min-h-0">
      <TabStrip tabs={TEACH_TABS} active={tab} onSelect={setTab} color={accentClass} />
      <div className="flex-1 min-h-0">
        {tab === "model" && <ModelReveal sections={lesson.sections} />}
        {tab === "annotate" && <AnnotateView sections={lesson.sections} />}
        {tab === "frame" && <FrameView frame={lesson.frame} wordBank={lesson.word_bank} accentColor={accentClass} />}
        {tab === "canvas" && <CanvasView wordBank={allWords} accentColor={accentClass} />}
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

export default function WritingWhiteboard() {
  const [mode, setMode] = useState<"menu" | "prompts" | "report" | "explanation">("menu");
  const [activeCategory, setActiveCategory] = useState<string>("recount");
  const [promptIndex, setPromptIndex] = useState(0);
  const [reportLessonIdx, setReportLessonIdx] = useState(0);
  const [explanationLessonIdx, setExplanationLessonIdx] = useState(0);
  const [promptTab, setPromptTab] = useState<"prompt" | "canvas">("prompt");

  const activeReport = REPORT_LESSONS[reportLessonIdx];
  const activeExplanation = EXPLANATION_LESSONS[explanationLessonIdx];
  const currentPrompt = HAVE_A_GO_PROMPTS[activeCategory as keyof typeof HAVE_A_GO_PROMPTS][promptIndex];

  return (
    <main className="h-screen w-screen relative flex flex-col overflow-hidden bg-slate-50">
      <BackgroundBlobs />

      {/* Header */}
      <div className="flex items-center justify-between p-5 bg-white/80 backdrop-blur shadow-sm z-10 shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex items-center px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-full font-bold text-slate-700 transition-all">
            <ArrowLeft className="w-5 h-5 mr-2" /> Hub
          </Link>
          <h1 className="text-3xl font-bold text-slate-800 font-display">Writing Whiteboard</h1>
        </div>
        {mode !== "menu" && (
          <button onClick={() => setMode("menu")}
            className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-md">
            Switch Tool
          </button>
        )}
      </div>

      <div className="flex-1 p-5 relative z-10 min-h-0 overflow-hidden">
        <AnimatePresence mode="wait">

          {/* ── MENU ── */}
          {mode === "menu" && (
            <motion.div key="menu" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="h-full flex items-center justify-center gap-8 max-w-6xl mx-auto w-full">
              <button onClick={() => setMode("prompts")}
                className="flex-1 aspect-square max-w-[360px] glass-panel rounded-[3rem] p-12 flex flex-col items-center justify-center text-center gap-6 hover:scale-105 transition-all group border-b-8 border-amber-400">
                <div className="w-24 h-24 bg-amber-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">💡</div>
                <h2 className="text-4xl font-bold font-display text-slate-800">Have-a-Go Prompts</h2>
                <p className="text-lg text-slate-500 font-medium">Quick-fire prompts + live canvas.</p>
              </button>
              <button onClick={() => setMode("report")}
                className="flex-1 aspect-square max-w-[320px] glass-panel rounded-[3rem] p-8 flex flex-col items-center justify-center text-center gap-4 hover:scale-105 transition-all group border-b-8 border-indigo-400">
                <div className="w-20 h-20 bg-indigo-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">📄</div>
                <h2 className="text-3xl font-bold font-display text-slate-800">Report Writing</h2>
                <p className="text-base text-slate-500 font-medium">Model · Annotate · Frame · Canvas</p>
              </button>
              <button onClick={() => setMode("explanation")}
                className="flex-1 aspect-square max-w-[320px] glass-panel rounded-[3rem] p-8 flex flex-col items-center justify-center text-center gap-4 hover:scale-105 transition-all group border-b-8 border-emerald-400">
                <div className="w-20 h-20 bg-emerald-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">⚙️</div>
                <h2 className="text-3xl font-bold font-display text-slate-800">Explanation</h2>
                <p className="text-base text-slate-500 font-medium">Model · Annotate · Frame · Canvas</p>
              </button>
            </motion.div>
          )}

          {/* ── PROMPTS ── */}
          {mode === "prompts" && (
            <motion.div key="prompts" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }}
              className="h-full flex flex-col gap-4">
              <div className="flex items-center justify-between shrink-0">
                <div className="flex gap-3">
                  {Object.keys(HAVE_A_GO_PROMPTS).map(cat => (
                    <button key={cat} onClick={() => { setActiveCategory(cat); setPromptIndex(0); }}
                      className={`px-6 py-2.5 rounded-2xl font-bold text-lg capitalize transition-all ${activeCategory === cat ? "bg-amber-500 text-white shadow-lg" : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-200"}`}>
                      {cat.replace("_", " ")}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2 bg-white/60 backdrop-blur rounded-2xl p-1.5 border border-white/50">
                  <button onClick={() => setPromptTab("prompt")}
                    className={`flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-base transition-all ${promptTab === "prompt" ? "bg-amber-500 text-white shadow-md" : "text-slate-500 hover:bg-white/60"}`}>
                    <Lightbulb className="w-4 h-4" /> Prompt
                  </button>
                  <button onClick={() => setPromptTab("canvas")}
                    className={`flex items-center gap-2 px-5 py-2 rounded-xl font-bold text-base transition-all ${promptTab === "canvas" ? "bg-amber-500 text-white shadow-md" : "text-slate-500 hover:bg-white/60"}`}>
                    <Monitor className="w-4 h-4" /> Live Canvas
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0">
                {promptTab === "prompt" && (
                  <div className="glass-panel rounded-[3rem] p-10 h-full flex flex-col items-center justify-center text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-4 bg-amber-400 rounded-t-[3rem]" />
                    <AnimatePresence mode="wait">
                      <motion.h3 key={`${activeCategory}-${promptIndex}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                        className="text-5xl md:text-6xl font-display font-bold text-slate-800 leading-tight max-w-4xl mb-10">
                        {currentPrompt}
                      </motion.h3>
                    </AnimatePresence>
                    <div className="flex gap-4">
                      <button onClick={() => setPromptIndex(p => Math.max(0, p - 1))} disabled={promptIndex === 0}
                        className="p-5 bg-white border-2 border-slate-200 rounded-3xl hover:bg-slate-50 disabled:opacity-30 transition-all shadow-sm">
                        <ChevronLeft className="w-8 h-8 text-slate-600" />
                      </button>
                      <button onClick={() => setPromptIndex(p => (p + 1) % HAVE_A_GO_PROMPTS[activeCategory as keyof typeof HAVE_A_GO_PROMPTS].length)}
                        className="px-10 py-4 bg-amber-500 text-white rounded-[2rem] font-bold text-2xl shadow-[0_6px_0_rgb(245,158,11)] hover:-translate-y-1 hover:shadow-[0_8px_0_rgb(245,158,11)] active:translate-y-1 active:shadow-none transition-all flex items-center gap-3">
                        <Lightbulb className="w-8 h-8" /> Next Idea
                      </button>
                      <button onClick={() => setPromptTab("canvas")}
                        className="px-10 py-4 bg-slate-700 text-white rounded-[2rem] font-bold text-2xl hover:bg-slate-800 transition-all flex items-center gap-3 shadow-sm">
                        <Monitor className="w-8 h-8" /> Model it →
                      </button>
                    </div>
                  </div>
                )}
                {promptTab === "canvas" && (
                  <div className="h-full glass-panel rounded-[3rem] p-8 overflow-hidden flex flex-col">
                    <CanvasView prompt={currentPrompt} wordBank={CONNECTIVES_BANK} accentColor="bg-amber-500" />
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ── REPORT ── */}
          {mode === "report" && (
            <motion.div key="report" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }}
              className="h-full flex flex-col gap-4">
              <div className="flex justify-between items-center bg-white/80 p-3 rounded-2xl shadow-sm border border-white/50 backdrop-blur shrink-0">
                <div className="flex gap-2">
                  {REPORT_LESSONS.map((l, i) => (
                    <button key={l.id} onClick={() => setReportLessonIdx(i)}
                      className={`px-5 py-2 rounded-xl font-bold transition-all ${reportLessonIdx === i ? "bg-indigo-600 text-white" : "bg-white text-slate-500 border border-slate-200"}`}>
                      Lesson {l.id}
                    </button>
                  ))}
                </div>
                <h3 className="text-xl font-bold font-display text-slate-800">{activeReport.title}</h3>
              </div>

              <div className="flex-1 flex gap-5 min-h-0">
                {/* Left: LI + SC */}
                <div className="w-72 flex flex-col gap-4 shrink-0">
                  <div className="glass-panel rounded-3xl p-6 border-l-8 border-indigo-500">
                    <div className="flex items-center gap-2 mb-3">
                      <Book className="w-5 h-5 text-indigo-500" />
                      <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest">Learning Intention</h3>
                    </div>
                    <p className="text-lg font-bold text-slate-800 leading-snug">{activeReport.li}</p>
                  </div>
                  <div className="glass-panel rounded-3xl p-6 border-l-8 border-emerald-500 flex-1 overflow-y-auto">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest">Success Criteria</h3>
                    </div>
                    <ul className="space-y-3">
                      {activeReport.sc.map((item, i) => (
                        <li key={i} className="flex gap-3 text-lg font-semibold text-slate-700">
                          <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 text-sm font-black">{i + 1}</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Right: Teaching panel */}
                <div className="flex-1 flex flex-col gap-4 min-h-0">
                  <TeachingPanel lesson={activeReport} accentClass="bg-indigo-600" />
                </div>
              </div>
            </motion.div>
          )}

          {/* ── EXPLANATION ── */}
          {mode === "explanation" && (
            <motion.div key="explanation" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }}
              className="h-full flex flex-col gap-4">
              <div className="flex justify-between items-center bg-white/80 p-3 rounded-2xl shadow-sm border border-white/50 backdrop-blur shrink-0">
                <div className="flex gap-2">
                  {EXPLANATION_LESSONS.map((l, i) => (
                    <button key={l.id} onClick={() => setExplanationLessonIdx(i)}
                      className={`px-5 py-2 rounded-xl font-bold transition-all ${explanationLessonIdx === i ? "bg-emerald-600 text-white" : "bg-white text-slate-500 border border-slate-200"}`}>
                      Lesson {l.id}
                    </button>
                  ))}
                </div>
                <h3 className="text-xl font-bold font-display text-slate-800">{activeExplanation.title}</h3>
              </div>

              <div className="flex-1 flex gap-5 min-h-0">
                <div className="w-72 flex flex-col gap-4 shrink-0">
                  <div className="glass-panel rounded-3xl p-6 border-l-8 border-emerald-500">
                    <div className="flex items-center gap-2 mb-3">
                      <Book className="w-5 h-5 text-emerald-500" />
                      <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest">Learning Intention</h3>
                    </div>
                    <p className="text-lg font-bold text-slate-800 leading-snug">{activeExplanation.li}</p>
                  </div>
                  <div className="glass-panel rounded-3xl p-6 border-l-8 border-indigo-500 flex-1 overflow-y-auto">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle2 className="w-5 h-5 text-indigo-500" />
                      <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest">Success Criteria</h3>
                    </div>
                    <ul className="space-y-3">
                      {activeExplanation.sc.map((item, i) => (
                        <li key={i} className="flex gap-3 text-lg font-semibold text-slate-700">
                          <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 text-sm font-black">{i + 1}</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex-1 flex flex-col gap-4 min-h-0">
                  <TeachingPanel lesson={activeExplanation} accentClass="bg-emerald-600" wordBankExtra={CONNECTIVES_BANK} />
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </main>
  );
}
