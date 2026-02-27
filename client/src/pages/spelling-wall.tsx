import { useState, useMemo, useEffect, useRef } from "react";
import { ArrowLeft, Settings, Info, Volume2, Printer, ChevronLeft, ChevronRight, Eye, EyeOff, CheckCircle2, AlertCircle, HelpCircle, Trophy } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";

// ─────────────────────────────────────────────────────────────────
// DATA
// ─────────────────────────────────────────────────────────────────
const DATA: Record<number, any> = {
  4: {
    ss: { set:"Set 14", pattern:"ti = /sh/", hl:"ti", words:["patient","station","position","fraction","national"], mistakes:["payshent","stashon","poshition","frackshon","nashonal"], dictation:"I was patient at the busy station." },
    mm: { set:"Set 14", pattern:"ti = /sh/", hl:"ti", words:["nation","action","option","mention","section"], mistakes:["nashon","acshon","opshon","menshon","secshon"], dictation:"The best option was to take action." },
    gg: { set:"Set 14", pattern:"ou/ow = /ow/", hl:["ou","ow"], words:["out","shout","cloud","down","town"], mistakes:["owt","showt","clowd","doun","toun"], dictation:"A big cloud came down over the town." },
  },
  5: {
    ss: { set:"Set 15", pattern:"si = /sh//zh/", hl:"si", words:["mansion","expansion","dimension","television","occasion"], mistakes:["manshon","expanshon","dimenshon","televishon","ocashon"], dictation:"We watched television on a special occasion." },
    mm: { set:"Set 15", pattern:"si = /sh//zh/", hl:"si", words:["session","mission","vision","pension","tension"], mistakes:["seshon","mishon","vishon","penshon","tenshon"], dictation:"The team felt tension during the long session." },
    gg: { set:"Set 15", pattern:"Silent Letters", hl:null, words:["know","knock","wrap","lamb","sign"], mistakes:["no","nock","rap","lam","sine"], dictation:"I know how to wrap a gift." },
  },
  6: {
    ss: { set:"Set 16", pattern:"ei/eigh = /ai/", hl:["eigh","ei"], words:["neighbour","freight","reindeer","eighteen","eighty"], mistakes:["naybour","frayt","rayndeer","ayteen","ayty"], dictation:"My neighbour is eighty years old." },
    mm: { set:"Set 16", pattern:"ei/eigh = /ai/", hl:["eigh","ei"], words:["eight","weigh","sleigh","neigh","weight"], mistakes:["ayt","way","slay","nay","wayt"], dictation:"The horse began to neigh when it felt the weight." },
    gg: { set:"Set 16", pattern:"tch = /ch/", hl:"tch", words:["catch","match","fetch","witch","hutch"], mistakes:["cach","mach","fech","wich","huch"], dictation:"I had to fetch the ball to catch it." },
  },
  8: {
    ss: { set:"Set 18", pattern:"ture = /chə/", hl:"ture", words:["adventure","temperature","architecture","manufacture","literature"], mistakes:["adventcher","tempercher","arkitekcher","manufacher","literacher"], dictation:"We read some literature about a big adventure." },
    mm: { set:"Set 18", pattern:"ture = /chə/", hl:"ture", words:["picture","nature","creature","mixture","capture"], mistakes:["pikcher","naicher","creacher","mixcher","capcher"], dictation:"I took a picture of the creature in nature." },
    gg: { set:"Set 17", pattern:"wr = /r/", hl:"wr", words:["write","wrong","wrap","wrist","wrote"], mistakes:["rite","rong","rap","rist","rote"], dictation:"She wrote the wrong word on her wrist." },
  },
  9: {
    ss: { set:"Set 17", pattern:"o = /u/", hl:"o", words:["stomach","accomplish","comfort","frontier","government"], mistakes:["stumack","acumplish","cumfort","frunteer","guvurnment"], dictation:"The government worked hard to comfort the people." },
    mm: { set:"Set 17", pattern:"o = /u/", hl:"o", words:["come","some","mother","other","brother"], mistakes:["cum","sum","muther","uther","bruther"], dictation:"My mother asked my brother and some others to come in." },
    gg: { set:"Set 18", pattern:"ea = /e/", hl:"ea", words:["head","bread","dead","ready","heavy"], mistakes:["hed","bred","ded","reddy","hevy"], dictation:"The heavy bread was ready to eat." },
  },
  10: {
    ss: { set:"Set 19", pattern:"ie = /ee/", hl:"ie", words:["achieve","retrieve","believe","relieve","grief"], mistakes:["acheeve","retreeve","beleeve","releeve","greef"], dictation:"I believe we can achieve great things." },
    mm: { set:"Set 19", pattern:"ie = /ee/", hl:"ie", words:["chief","field","shield","yield","brief"], mistakes:["cheef","feeld","sheeld","yeeld","breef"], dictation:"The chief held a brief talk in the field." },
    gg: { set:"Set 19", pattern:"wa = /wo/", hl:"wa", words:["want","wash","water","watch","wasp"], mistakes:["wont","wosh","woter","wotch","wosp"], dictation:"I want to watch the wasp near the water." },
  },
  11: {
    ss: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null, words:["station","dimension","neighbour","adventure","achieve"], mistakes:["stashon","dimenshon","naybour","adventcher","acheeve"], dictation:"My neighbour went on an adventure to achieve something great." },
    mm: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null, words:["nation","session","eight","picture","chief"], mistakes:["nashon","seshon","ayt","pikcher","cheef"], dictation:"The chief held a session and drew a picture for eight people." },
    gg: { set:"Set 20", pattern:"ve = /v/", hl:"ve", words:["have","give","live","love","move"], mistakes:["hav","giv","liv","luv","muv"], dictation:"I love to give and live in a nice place." },
  },
  12: {
    ss: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null, words:["position","expansion","freight","manufacture","retrieve"], mistakes:["poshition","expanshon","frayt","manufacher","retreeve"], dictation:"We had to retrieve the freight from a new position." },
    mm: { set:"Consolidation", pattern:"ti·si·eigh·ture·ie", hl:null, words:["action","vision","weight","nature","field"], mistakes:["acshon","vishon","wayt","naicher","feeld"], dictation:"His vision was to take action in the field." },
    gg: { set:"Set 21", pattern:"Soft g", hl:["ge","gi"], words:["gem","giraffe","gentle","general","giant"], mistakes:["jem","jiraff","jentle","jeneral","jiant"], dictation:"The gentle giant found a shiny gem." },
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
  { id:"look",      label:"👁️ Look & Learn",   sub:"Mon · Tue", col:"#10B981" },
  { id:"sentence",  label:"✍️ Sentences",       sub:"Wednesday", col:"#A855F7" },
  { id:"dictation", label:"🎤 Dictation",       sub:"Thursday",  col:"#F59E0B" },
  { id:"test",      label:"📋 Test",            sub:"Friday",    col:"#EF4444" },
];
const BONUS_MODES = [
  { id:"build",     label:"🧩 Build the Word",  sub:"Fill the Gap",   col:"#06B6D4" },
  { id:"spot",      label:"🔍 Spot the Mistake",sub:"Find & Fix",     col:"#F43F5E" },
  { id:"sort",      label:"🔀 Word Sort",        sub:"Which Group?",   col:"#84CC16" },
  { id:"syllables", label:"👏 Syllable Clap",   sub:"Say & Split",    col:"#22C55E" },
];

const REVEAL_STYLES = [
  { id:"dots",    label:"●●●" },
  { id:"first",   label:"First letter" },
  { id:"vowels",  label:"Vowels" },
  { id:"pattern", label:"Pattern" },
  { id:"full",    label:"Full word" },
];

// ─────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────
function todayLabel() {
  return new Date().toLocaleDateString("en-GB", { weekday:"short", day:"2-digit", month:"short" });
}

function speak(text: string, opts: any = {}) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = opts.rate ?? 1; u.pitch = opts.pitch ?? 1; u.volume = opts.volume ?? 1;
  window.speechSynthesis.speak(u);
}

function maskWord(word: string, hl: any, style: string) {
  if (style==="full") return word;
  if (style==="dots") return "● ".repeat(Math.min(7,Math.max(5,word.length))).trim();
  if (style==="first") return word[0]+"_".repeat(Math.max(0,word.length-1));
  if (style==="vowels") return word.split("").map(ch=>"aeiou".includes(ch.toLowerCase())?ch:"_").join("");
  if (style==="pattern" && hl) {
    const pats = Array.isArray(hl)?hl:[hl];
    const show = new Array(word.length).fill(false);
    const lw = word.toLowerCase();
    for (const p of pats) {
      const pat = String(p).toLowerCase();
      const idx = lw.indexOf(pat);
      if (idx!==-1) for (let i=0;i<pat.length;i++) show[idx+i]=true;
    }
    return word.split("").map((ch,i)=>show[i]?ch:"_").join("");
  }
  return "● ".repeat(Math.min(7,Math.max(5,word.length))).trim();
}

function HL({ word, hl, size=52 }: { word: string, hl: any, size?: number }) {
  const base = { fontFamily:"'Fredoka One',cursive", fontSize:size, lineHeight:1.1, color:"white" };
  if (!hl) return <span style={base}>{word}</span>;
  const pats = Array.isArray(hl)?hl:[hl];
  const lw = String(word).toLowerCase();
  for (const p of pats) {
    const pat = String(p).toLowerCase();
    const idx = lw.indexOf(pat);
    if (idx!==-1) return (
      <span style={base}>
        {word.slice(0,idx)}
        <span style={{color:"#FDE047",textDecoration:"underline",textDecorationThickness:4,textUnderlineOffset:5}}>{word.slice(idx,idx+pat.length)}</span>
        {word.slice(idx+pat.length)}
      </span>
    );
  }
  return <span style={base}>{word}</span>;
}

// ─────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────
export default function SpellingWall() {
  const [week, setWeek] = useState(8);
  const [activeGroup, setActiveGroup] = useState('ss');
  const [mode, setMode] = useState('look');
  const [wordIdx, setWordIdx] = useState(0);
  const [revealStyle, setRevealStyle] = useState('pattern');
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});

  const wd = DATA[week];
  const groupData = wd[activeGroup];
  const currentPattern = groupData.pattern;
  const words = groupData.words;

  return (
    <main className="h-screen w-screen relative flex flex-col overflow-hidden bg-[#0F0A2E]">
      <BackgroundBlobs />
      
      {/* Header */}
      <div className="flex items-center justify-between p-6 bg-white/5 backdrop-blur-md border-b border-white/10 z-20 shrink-0">
        <div className="flex items-center gap-6">
          <Link href="/" className="inline-flex items-center px-5 py-2.5 bg-white/10 hover:bg-white/20 rounded-full font-bold text-white transition-all border border-white/10">
            <ArrowLeft className="w-5 h-5 mr-2" /> Hub
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white font-display leading-tight">Spelling Wall</h1>
            <p className="text-white/40 font-bold text-xs uppercase tracking-[0.2em]">{todayLabel()}</p>
          </div>
        </div>
        
        <div className="flex gap-2 bg-black/20 p-1.5 rounded-2xl border border-white/5">
          {WEEKS.map(w => (
            <button
              key={w.id}
              onClick={() => { setWeek(w.id); setWordIdx(0); setRevealed({}); }}
              className={`px-5 py-2 rounded-xl font-bold transition-all text-sm ${week === w.id ? 'bg-white text-[#0F0A2E] shadow-lg' : 'text-white/40 hover:text-white/70 hover:bg-white/5'}`}
            >
              {w.label}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <button className="p-3 bg-white/5 rounded-2xl border border-white/10 text-white/60 hover:text-white transition-all"><Settings className="w-6 h-6" /></button>
          <button className="p-3 bg-white/5 rounded-2xl border border-white/10 text-white/60 hover:text-white transition-all"><Printer className="w-6 h-6" /></button>
        </div>
      </div>

      <div className="flex-1 p-6 flex gap-6 min-h-0 relative z-10">
        {/* Left Sidebar: Groups & Modes */}
        <div className="w-80 flex flex-col gap-6 shrink-0 h-full">
          <div className="glass-panel p-5 rounded-[2.5rem] bg-white/5 border border-white/10 flex flex-col gap-3">
            <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.25em] px-2 mb-1">Spelling Groups</h3>
            {GROUPS.map(g => (
              <button
                key={g.key}
                onClick={() => { setActiveGroup(g.key); setWordIdx(0); setRevealed({}); }}
                className={`flex items-center gap-4 p-4 rounded-2xl font-bold transition-all border-2 ${
                  activeGroup === g.key 
                    ? `bg-gradient-to-br ${g.from} to-${g.to} text-white border-white/20 shadow-xl scale-[1.02]` 
                    : 'bg-white/5 text-white/50 border-white/5 hover:border-white/10 hover:bg-white/10'
                }`}
                style={activeGroup === g.key ? { background: `linear-gradient(135deg, ${g.from}, ${g.to})` } : {}}
              >
                <div className="w-12 h-12 rounded-xl bg-black/20 flex items-center justify-center text-2xl shadow-inner">{g.emoji}</div>
                <div className="text-left">
                  <div className="text-lg leading-tight">{g.name}</div>
                  <div className="text-[10px] opacity-60 font-black uppercase tracking-widest">{wd[g.key].set}</div>
                </div>
              </button>
            ))}
          </div>

          <div className="glass-panel p-5 rounded-[2.5rem] bg-white/5 border border-white/10 flex flex-col gap-2 flex-1 overflow-y-auto custom-scrollbar">
            <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.25em] px-2 mb-1">Lesson Mode</h3>
            {LESSON_MODES.map(m => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`flex flex-col gap-0 p-4 rounded-2xl font-bold transition-all border-2 text-left group ${
                  mode === m.id ? 'bg-white/10 border-white/20 text-white shadow-lg' : 'bg-transparent border-transparent text-white/40 hover:bg-white/5'
                }`}
              >
                <div className="text-lg flex items-center justify-between">
                  {m.label}
                  {mode === m.id && <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: m.col }} />}
                </div>
                <div className="text-[10px] uppercase opacity-40 font-black tracking-widest mt-0.5">{m.sub}</div>
              </button>
            ))}
            <div className="h-px bg-white/10 my-2" />
            <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.25em] px-2 mb-1">Practice Tools</h3>
            {BONUS_MODES.map(m => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`flex flex-col gap-0 p-4 rounded-2xl font-bold transition-all border-2 text-left ${
                  mode === m.id ? 'bg-white/10 border-white/20 text-white' : 'bg-transparent border-transparent text-white/40 hover:bg-white/5'
                }`}
              >
                <div className="text-base">{m.label}</div>
                <div className="text-[10px] uppercase opacity-40 font-black tracking-widest">{m.sub}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col gap-6 h-full min-w-0">
          <div className="glass-panel rounded-[3rem] bg-white/5 border border-white/10 flex-1 flex flex-col relative overflow-hidden shadow-2xl">
            {/* Group Accent Bar */}
            <div 
              className="absolute top-0 left-0 w-full h-3" 
              style={{ background: `linear-gradient(90deg, ${GROUPS.find(g => g.key === activeGroup)?.from}, ${GROUPS.find(g => g.key === activeGroup)?.to})` }} 
            />

            {/* Top Bar Info */}
            <div className="px-10 py-8 flex justify-between items-end shrink-0">
              <div>
                <div className="flex items-center gap-3 mb-2">
                   <div className="px-3 py-1 rounded-full bg-white/10 text-white/60 font-black text-[10px] uppercase tracking-widest border border-white/10">Pattern</div>
                   <h2 className="text-4xl font-display font-bold text-white tracking-tight">{currentPattern}</h2>
                </div>
                <p className="text-white/40 font-bold text-lg">Focus Group: <span className="text-white/80">{GROUPS.find(g => g.key === activeGroup)?.name}</span></p>
              </div>

              <div className="flex gap-4">
                <div className="flex bg-black/30 p-1.5 rounded-2xl border border-white/10">
                  {REVEAL_STYLES.map(s => (
                    <button
                      key={s.id}
                      onClick={() => setRevealStyle(s.id)}
                      className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${revealStyle === s.id ? 'bg-white text-slate-900 shadow-lg' : 'text-white/40 hover:text-white/60'}`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => setRevealed(Object.fromEntries(words.map((_: any, i: number) => [i, true])))}
                  className="px-8 py-3 bg-white text-slate-900 rounded-2xl font-black text-lg hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl"
                >
                  Reveal All
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 px-10 pb-10 overflow-hidden flex flex-col min-h-0">
               <AnimatePresence mode="wait">
                 {mode === 'look' && (
                   <motion.div 
                     key="look"
                     initial={{ opacity: 0, y: 20 }}
                     animate={{ opacity: 1, y: 0 }}
                     className="flex-1 flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-4"
                   >
                     {words.map((word: string, i: number) => (
                       <div key={i} className="flex items-center gap-6 group">
                         <div 
                          className={`w-16 h-16 rounded-2xl flex items-center justify-center font-black text-2xl border-2 transition-all ${
                            revealed[i] ? 'bg-white/10 border-white/20 text-white' : 'bg-transparent border-white/5 text-white/20'
                          }`}
                         >
                           {i + 1}
                         </div>
                         <div className="flex-1 flex items-center justify-between gap-8 bg-white/5 p-6 rounded-[2.5rem] border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all shadow-xl group/item">
                           <div className="flex flex-col">
                             <h3 className={`text-[8rem] font-display font-bold leading-none tracking-tight transition-all duration-500 ${revealed[i] ? 'text-white opacity-100 blur-0' : 'text-white/10 opacity-30 blur-2xl select-none'}`}>
                               {revealed[i] ? <HL word={word} hl={groupData.hl} size={120} /> : maskWord(word, groupData.hl, revealStyle)}
                             </h3>
                           </div>
                           
                           <div className="flex gap-4">
                             <button 
                               onClick={() => speak(word)}
                               className="w-20 h-20 bg-white/5 rounded-[1.5rem] flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all border border-white/10"
                             >
                               <Volume2 className="w-10 h-10" />
                             </button>
                             <button 
                               onClick={() => setRevealed(prev => ({ ...prev, [i]: !prev[i] }))}
                               className={`px-12 py-4 rounded-[1.5rem] font-black text-2xl transition-all border-2 flex items-center gap-3 ${
                                 revealed[i] ? 'bg-white text-slate-900 border-white shadow-inner' : 'bg-transparent border-white/20 text-white/40 hover:border-white/40 hover:text-white'
                               }`}
                             >
                               {revealed[i] ? <EyeOff className="w-8 h-8" /> : <Eye className="w-8 h-8" />}
                               {revealed[i] ? "Hide" : "Reveal"}
                             </button>
                           </div>
                         </div>
                       </div>
                     ))}
                   </motion.div>
                 )}

                 {mode === 'dictation' && (
                   <motion.div 
                     key="dictation"
                     initial={{ opacity: 0, scale: 0.95 }}
                     animate={{ opacity: 1, scale: 1 }}
                     className="flex-1 flex flex-col items-center justify-center text-center p-12 relative"
                   >
                     <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] bg-white/5 rounded-full blur-[100px] pointer-events-none" />
                     <div className="w-32 h-32 bg-white/10 rounded-[2.5rem] flex items-center justify-center mb-10 border border-white/20 shadow-2xl">
                       <Volume2 className="w-16 h-16 text-white" />
                     </div>
                     <h3 className="text-xl font-black text-white/30 uppercase tracking-[0.4em] mb-8">Ready for Dictation?</h3>
                     <p className="text-7xl font-display font-bold text-white leading-tight max-w-6xl drop-shadow-2xl">
                       {groupData.dictation}
                     </p>
                     <button 
                       onClick={() => speak(groupData.dictation)}
                       className="mt-12 px-12 py-6 bg-white text-slate-900 rounded-[2rem] font-black text-3xl hover:scale-105 active:scale-95 transition-all shadow-2xl flex items-center gap-4"
                     >
                       <Volume2 className="w-10 h-10" /> Read Sentence
                     </button>
                   </motion.div>
                 )}
               </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
