import { useState, useEffect } from "react";
import { ArrowLeft, Book, MessageSquare, PenTool, Lightbulb, CheckCircle2, ChevronRight, ChevronLeft, HelpCircle } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";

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
};

const REPORT_LESSONS = [
  {
    id: 1,
    title: "Purpose, Audience & Features",
    li: "I can identify the purpose and key features of a non-chronological report.",
    sc: ["I can say what a report is for and who reads it.", "I can spot at least 3 features of a report.", "I can write a topic sentence for a section heading."],
    model: "Glasgow is a city in the west of Scotland. It is one of the largest cities in the United Kingdom.\n\nGlasgow has many famous landmarks. The Kelvingrove Art Gallery and Museum is visited by millions of people every year. The Riverside Museum is home to hundreds of vehicles from Glasgow's history.\n\nGlasgow is well known for its transport links. The city has an underground railway called the Subway. Buses and trains connect Glasgow to the rest of Scotland.",
    word_bank: ["fact","heading","sub-heading","introduction","present tense","third person","topic sentence","formal language"],
  },
  {
    id: 2,
    title: "Note-Taking Under Headings",
    li: "I can take notes under headings to gather information for my report.",
    sc: ["I can use sub-headings to organise my notes.", "I can write notes in my own words (not copy).", "I can include at least two facts under each heading."],
    model: "Topic: The Glasgow Subway\n\nHistory\n- Opened 1896\n- One of the oldest underground railways in the world\n- Called 'The Clockwork Orange' because of bright orange trains\n\nRoute\n- 15 stations in a circle\n- Inner and outer circle routes\n- Journey around whole circle takes about 24 minutes\n\nFacts\n- Runs under the River Clyde\n- Used by thousands of passengers every day",
    word_bank: ["note","bullet point","sub-heading","key word","paraphrase","organise","section","fact"],
  },
  {
    id: 3,
    title: "Plan and First Draft",
    li: "I can use my notes to write a planned first draft of my report.",
    sc: ["I can turn my bullet-point notes into full sentences.", "I can use a topic sentence to begin each paragraph.", "I can write in the third person and present tense."],
    model: "Introduction\nThe Glasgow Subway is a famous underground railway. It is one of the oldest in the world.\n\nHistory\nThe Subway first opened in 1896. It was powered by a cable system before it became electric. People call it 'The Clockwork Orange' because of its bright orange trains.\n\nRoute\nThe Subway follows a circular route with 15 stations. Passengers can travel on the inner or outer circle. It takes approximately 24 minutes to complete the full route.",
    word_bank: ["however","although","furthermore","in addition","on the other hand","paragraph","draft","topic sentence","third person","present tense"],
  }
];

const EXPLANATION_LESSONS = [
  {
    id: 1,
    title: "Structure & Features",
    li: "I can identify the structure and features of an explanation text.",
    sc: ["I can explain the purpose of an explanation text.", "I can identify the title, opening statement, and logical steps.", "I can use causal connectives to link ideas."],
    model: "How a Rainbow is Formed\n\nA rainbow is a beautiful natural phenomenon that appears in the sky when it is both sunny and raining at the same time.\n\nFirst, sunlight shines through raindrops in the air. As the light enters the droplet, it slows down and bends. This is called refraction.\n\nNext, the light reflects off the back of the raindrop. Finally, as the light leaves the droplet, it spreads out into its seven different colours: red, orange, yellow, green, blue, indigo, and violet. This creates the colourful arc we see in the sky.",
    word_bank: ["cause","effect","process","phenomenon","refraction","reflection","logical","sequence"],
  },
  {
    id: 2,
    title: "Using Causal Connectives",
    li: "I can use causal connectives to explain how and why things happen.",
    sc: ["I can identify causal connectives in a text.", "I can use 'because', 'as a result', and 'therefore' correctly.", "I can explain a simple process using these words."],
    model: "Why Do Leaves Change Colour?\n\nIn autumn, the days become shorter and there is less sunlight. Because of this, trees stop making food through their leaves.\n\nThe green colour in leaves comes from chlorophyll. When the tree stops making food, the chlorophyll breaks down. As a result, the hidden yellow and orange colours start to show through.\n\nEventually, the leaves become dry and brittle. Therefore, they fall off the tree so that the tree can save energy for the winter.",
    word_bank: ["because","as a result","therefore","consequently","due to","since","this leads to","which means"],
  }
];

export default function WritingWhiteboard() {
  const [mode, setMode] = useState<'menu' | 'prompts' | 'report' | 'explanation'>('menu');
  const [activeCategory, setActiveCategory] = useState<string>('recount');
  const [promptIndex, setPromptIndex] = useState(0);
  const [reportLessonIdx, setReportLessonIdx] = useState(0);
  const [explanationLessonIdx, setExplanationLessonIdx] = useState(0);

  const activeReport = REPORT_LESSONS[reportLessonIdx];
  const activeExplanation = EXPLANATION_LESSONS[explanationLessonIdx];

  return (
    <main className="h-screen w-screen relative flex flex-col overflow-hidden bg-slate-50">
      <BackgroundBlobs />
      
      {/* Header */}
      <div className="flex items-center justify-between p-6 bg-white/80 backdrop-blur shadow-sm z-10">
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex items-center px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-full font-bold text-slate-700 transition-all">
            <ArrowLeft className="w-5 h-5 mr-2" /> Hub
          </Link>
          <h1 className="text-3xl font-bold text-slate-800 font-display">Writing Whiteboard</h1>
        </div>
        
        {mode !== 'menu' && (
          <button 
            onClick={() => setMode('menu')}
            className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-md"
          >
            Switch Tool
          </button>
        )}
      </div>

      <div className="flex-1 p-6 relative z-10 min-h-0">
        <AnimatePresence mode="wait">
          {mode === 'menu' && (
            <motion.div 
              key="menu"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="h-full flex items-center justify-center gap-8 max-w-6xl mx-auto w-full"
            >
              <button 
                onClick={() => setMode('prompts')}
                className="flex-1 aspect-square max-w-[400px] glass-panel rounded-[3rem] p-12 flex flex-col items-center justify-center text-center gap-6 hover:scale-105 transition-all group border-b-8 border-amber-400"
              >
                <div className="w-24 h-24 bg-amber-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">💡</div>
                <h2 className="text-4xl font-bold font-display text-slate-800">Have-a-Go Prompts</h2>
                <p className="text-lg text-slate-500 font-medium">Quick-fire writing ideas and starters.</p>
              </button>

              <button 
                onClick={() => setMode('report')}
                className="flex-1 aspect-square max-w-[320px] glass-panel rounded-[3rem] p-8 flex flex-col items-center justify-center text-center gap-4 hover:scale-105 transition-all group border-b-8 border-indigo-400"
              >
                <div className="w-20 h-20 bg-indigo-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">📄</div>
                <h2 className="text-3xl font-bold font-display text-slate-800">Report Writing</h2>
                <p className="text-base text-slate-500 font-medium">Structure, features and model texts.</p>
              </button>

              <button 
                onClick={() => setMode('explanation')}
                className="flex-1 aspect-square max-w-[320px] glass-panel rounded-[3rem] p-8 flex flex-col items-center justify-center text-center gap-4 hover:scale-105 transition-all group border-b-8 border-emerald-400"
              >
                <div className="w-20 h-20 bg-emerald-100 rounded-3xl flex items-center justify-center text-5xl group-hover:rotate-12 transition-transform">⚙️</div>
                <h2 className="text-3xl font-bold font-display text-slate-800">Explanation</h2>
                <p className="text-base text-slate-500 font-medium">How and why things happen.</p>
              </button>
            </motion.div>
          )}

          {mode === 'prompts' && (
            <motion.div 
              key="prompts"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              className="h-full flex flex-col gap-6"
            >
              <div className="flex gap-4">
                {Object.keys(HAVE_A_GO_PROMPTS).map(cat => (
                  <button
                    key={cat}
                    onClick={() => { setActiveCategory(cat); setPromptIndex(0); }}
                    className={`px-8 py-4 rounded-2xl font-bold text-xl capitalize transition-all ${
                      activeCategory === cat ? 'bg-amber-500 text-white shadow-lg' : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-200'
                    }`}
                  >
                    {cat.replace('_', ' ')}
                  </button>
                ))}
              </div>

              <div className="flex-1 glass-panel rounded-[3rem] p-12 flex flex-col items-center justify-center text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-4 bg-amber-400" />
                
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeCategory}-${promptIndex}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="max-w-4xl"
                  >
                    <h3 className="text-5xl md:text-6xl font-display font-bold text-slate-800 leading-tight mb-8">
                      {HAVE_A_GO_PROMPTS[activeCategory as keyof typeof HAVE_A_GO_PROMPTS][promptIndex]}
                    </h3>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-12 flex gap-6">
                  <button 
                    onClick={() => setPromptIndex(prev => Math.max(0, prev - 1))}
                    disabled={promptIndex === 0}
                    className="p-6 bg-white border-2 border-slate-200 rounded-3xl hover:bg-slate-50 disabled:opacity-30 transition-all shadow-sm"
                  >
                    <ChevronLeft className="w-10 h-10 text-slate-600" />
                  </button>
                  <button 
                    onClick={() => setPromptIndex(prev => (prev + 1) % HAVE_A_GO_PROMPTS[activeCategory as keyof typeof HAVE_A_GO_PROMPTS].length)}
                    className="px-12 py-6 bg-amber-500 text-white rounded-[2rem] font-bold text-3xl shadow-[0_8px_0_rgb(245,158,11)] hover:-translate-y-1 hover:shadow-[0_10px_0_rgb(245,158,11)] active:translate-y-2 active:shadow-none transition-all flex items-center gap-4"
                  >
                    <Lightbulb className="w-10 h-10" /> Next Idea
                  </button>
                  <button 
                    onClick={() => setPromptIndex(prev => Math.min(HAVE_A_GO_PROMPTS[activeCategory as keyof typeof HAVE_A_GO_PROMPTS].length - 1, prev + 1))}
                    disabled={promptIndex === HAVE_A_GO_PROMPTS[activeCategory as keyof typeof HAVE_A_GO_PROMPTS].length - 1}
                    className="p-6 bg-white border-2 border-slate-200 rounded-3xl hover:bg-slate-50 disabled:opacity-30 transition-all shadow-sm"
                  >
                    <ChevronRight className="w-10 h-10 text-slate-600" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {mode === 'report' && (
            <motion.div 
              key="report"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              className="h-full flex flex-col gap-6"
            >
              <div className="flex justify-between items-center bg-white/80 p-4 rounded-2xl shadow-sm border border-white/50 backdrop-blur shrink-0">
                <div className="flex gap-2">
                  {REPORT_LESSONS.map((l, i) => (
                    <button
                      key={l.id}
                      onClick={() => setReportLessonIdx(i)}
                      className={`px-6 py-2 rounded-xl font-bold transition-all ${reportLessonIdx === i ? 'bg-indigo-600 text-white' : 'bg-white text-slate-500 border border-slate-200'}`}
                    >
                      Lesson {l.id}
                    </button>
                  ))}
                </div>
                <h3 className="text-2xl font-bold font-display text-slate-800">{activeReport.title}</h3>
              </div>

              <div className="flex-1 flex gap-6 min-h-0">
                {/* Left Column: Lesson Info */}
                <div className="w-1/3 flex flex-col gap-6">
                  <div className="glass-panel rounded-3xl p-8 border-l-8 border-indigo-500 shrink-0">
                    <div className="flex items-center gap-3 mb-4">
                      <Book className="w-6 h-6 text-indigo-500" />
                      <h3 className="text-xl font-black text-slate-500 uppercase tracking-widest">Learning Intention</h3>
                    </div>
                    <p className="text-2xl font-bold text-slate-800">{activeReport.li}</p>
                  </div>

                  <div className="glass-panel rounded-3xl p-8 border-l-8 border-emerald-500 flex-1 overflow-y-auto custom-scrollbar">
                    <div className="flex items-center gap-3 mb-4">
                      <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                      <h3 className="text-xl font-black text-slate-500 uppercase tracking-widest">Success Criteria</h3>
                    </div>
                    <ul className="space-y-4">
                      {activeReport.sc.map((item, i) => (
                        <li key={i} className="flex gap-4 text-xl font-semibold text-slate-700">
                          <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 text-sm">{i+1}</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Right Column: Model Text & Word Bank */}
                <div className="flex-1 flex flex-col gap-6">
                  <div className="glass-panel rounded-[2rem] p-10 flex-1 flex flex-col">
                    <div className="flex items-center gap-3 mb-6">
                      <MessageSquare className="w-8 h-8 text-indigo-500" />
                      <h3 className="text-2xl font-bold font-display text-slate-800">Model Text</h3>
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-8 text-2xl leading-relaxed text-slate-700 font-medium whitespace-pre-wrap flex-1 overflow-y-auto border border-slate-200">
                      {activeReport.model}
                    </div>
                  </div>

                  <div className="glass-panel rounded-3xl p-6 bg-slate-900 text-white shrink-0">
                    <div className="flex items-center gap-2 mb-4">
                      <PenTool className="w-5 h-5 text-indigo-400" />
                      <span className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Word Bank</span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {activeReport.word_bank.map(word => (
                        <span key={word} className="px-4 py-2 bg-white/10 rounded-xl font-bold text-lg hover:bg-white/20 transition-all cursor-default">
                          {word}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {mode === 'explanation' && (
            <motion.div 
              key="explanation"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              className="h-full flex flex-col gap-6"
            >
              <div className="flex justify-between items-center bg-white/80 p-4 rounded-2xl shadow-sm border border-white/50 backdrop-blur shrink-0">
                <div className="flex gap-2">
                  {EXPLANATION_LESSONS.map((l, i) => (
                    <button
                      key={l.id}
                      onClick={() => setExplanationLessonIdx(i)}
                      className={`px-6 py-2 rounded-xl font-bold transition-all ${explanationLessonIdx === i ? 'bg-emerald-600 text-white' : 'bg-white text-slate-500 border border-slate-200'}`}
                    >
                      Lesson {l.id}
                    </button>
                  ))}
                </div>
                <h3 className="text-2xl font-bold font-display text-slate-800">{activeExplanation.title}</h3>
              </div>

              <div className="flex-1 flex gap-6 min-h-0">
                {/* Left Column: Lesson Info */}
                <div className="w-1/3 flex flex-col gap-6">
                  <div className="glass-panel rounded-3xl p-8 border-l-8 border-emerald-500 shrink-0">
                    <div className="flex items-center gap-3 mb-4">
                      <Book className="w-6 h-6 text-emerald-500" />
                      <h3 className="text-xl font-black text-slate-500 uppercase tracking-widest">Learning Intention</h3>
                    </div>
                    <p className="text-2xl font-bold text-slate-800">{activeExplanation.li}</p>
                  </div>

                  <div className="glass-panel rounded-3xl p-8 border-l-8 border-indigo-500 flex-1 overflow-y-auto custom-scrollbar">
                    <div className="flex items-center gap-3 mb-4">
                      <CheckCircle2 className="w-6 h-6 text-indigo-500" />
                      <h3 className="text-xl font-black text-slate-500 uppercase tracking-widest">Success Criteria</h3>
                    </div>
                    <ul className="space-y-4">
                      {activeExplanation.sc.map((item, i) => (
                        <li key={i} className="flex gap-4 text-xl font-semibold text-slate-700">
                          <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 text-sm">{i+1}</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Right Column: Model Text & Word Bank */}
                <div className="flex-1 flex flex-col gap-6">
                  <div className="glass-panel rounded-[2rem] p-10 flex-1 flex flex-col">
                    <div className="flex items-center gap-3 mb-6">
                      <MessageSquare className="w-8 h-8 text-emerald-500" />
                      <h3 className="text-2xl font-bold font-display text-slate-800">Model Text</h3>
                    </div>
                    <div className="bg-slate-50 rounded-2xl p-8 text-2xl leading-relaxed text-slate-700 font-medium whitespace-pre-wrap flex-1 overflow-y-auto border border-slate-200">
                      {activeExplanation.model}
                    </div>
                  </div>

                  <div className="glass-panel rounded-3xl p-6 bg-slate-900 text-white shrink-0">
                    <div className="flex items-center gap-2 mb-4">
                      <PenTool className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Word Bank</span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {activeExplanation.word_bank.map(word => (
                        <span key={word} className="px-4 py-2 bg-white/10 rounded-xl font-bold text-lg hover:bg-white/20 transition-all cursor-default">
                          {word}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
