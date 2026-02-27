import { useState, useMemo, useEffect, useRef } from "react";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";
import { Link } from "wouter";
import { ArrowLeft, Settings, Info, Volume2, ChevronLeft, ChevronRight } from "lucide-react";

const DATA = {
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
  { key:"ss", name:"Super Spellers", emoji:"⭐", col: "#7C3AED" },
  { key:"mm", name:"Masterminds",   emoji:"🧠", col: "#0369A1" },
  { key:"gg", name:"Genius Gems",   emoji:"💎", col: "#B45309" },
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

const memImageCache = new Map();

async function wikiSummaryThumb(title, signal) {
  try {
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { signal });
    if (!res.ok) return null;
    const d = await res.json();
    return d?.thumbnail?.source || d?.originalimage?.source || null;
  } catch (e) { return null; }
}

async function commonsSearch(query, offset, signal) {
  try {
    const api = "https://commons.wikimedia.org/w/api.php?origin=*&action=query&format=json&generator=search"
      + `&gsrsearch=${encodeURIComponent(query+" filetype:bitmap")}&gsrlimit=1&gsroffset=${offset||0}`
      + "&prop=imageinfo&iiprop=url&iiurlwidth=420";
    const res = await fetch(api, { signal });
    if (!res.ok) return null;
    const d = await res.json();
    const pages = d?.query?.pages;
    if (!pages) return null;
    const p = pages[Object.keys(pages)[0]];
    return p?.imageinfo?.[0]?.thumburl || p?.imageinfo?.[0]?.url || null;
  } catch (e) { return null; }
}

async function fetchCandidateImage(word, offset, signal) {
  const t = word.trim();
  const T = t.charAt(0).toUpperCase() + t.slice(1);
  let url = null;
  if (!offset) {
    url = await wikiSummaryThumb(t, signal);
    if (!url && T !== t) url = await wikiSummaryThumb(T, signal);
  }
  if (!url) url = await commonsSearch(word, offset||0, signal);
  return url;
}

function autoSyllables(word) {
  const w = word.toLowerCase();
  const vowels = "aeiouy";
  const parts = [];
  let cur = "";
  let prevVowel = false;
  for (let i=0; i<w.length; i++) {
    const ch = w[i];
    const isV = vowels.includes(ch);
    if (cur && !prevVowel && isV) { parts.push(cur); cur=ch; }
    else { cur+=ch; }
    prevVowel = isV;
  }
  if (cur) parts.push(cur);
  let idx=0;
  return parts.map(p=>{ const s=word.slice(idx,idx+p.length); idx+=p.length; return s; });
}

function WordImage({ word, size, teacherMode, approvedImages, setApprovedImages, imageOffsets, setImageOffsets }) {
  const key = String(word).toLowerCase().trim();
  const pinned = approvedImages[key]||null;
  const [imgUrl, setImgUrl] = useState(pinned||(memImageCache.has(key)&&memImageCache.get(key)!=="loading"?memImageCache.get(key):null));
  const [loading, setLoading] = useState(!pinned&&!imgUrl);
  const mounted = useRef(true);

  useEffect(()=>{
    mounted.current=true;
    if (pinned) { setImgUrl(pinned); setLoading(false); return; }
    const cached = memImageCache.get(key);
    if (cached && cached!=="loading") { setImgUrl(cached); setLoading(false); return; }
    const ctrl = new AbortController();
    setLoading(true);
    memImageCache.set(key,"loading");
    fetchCandidateImage(word, imageOffsets[key]||0, ctrl.signal)
      .then(url=>{ if(mounted.current){ memImageCache.set(key,url||null); setImgUrl(url||null); }})
      .catch(()=>{ if(mounted.current){ memImageCache.set(key,null); setImgUrl(null); }})
      .finally(()=>{ if(mounted.current) setLoading(false); });
    return ()=>{ mounted.current=false; ctrl.abort(); };
  },[word, pinned, imageOffsets[key]]);

  const pin = ()=>{ if(!imgUrl) return; setApprovedImages(p=>({...p,[key]:imgUrl})); };
  const tryAnother = ()=>{
    setImageOffsets(p=>({...p,[key]:(p[key]||0)+1}));
    memImageCache.delete(key);
  };

  const boxStyle = { width:size, height:size, borderRadius:16, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", overflow: "hidden" };

  if (loading) return (
    <div style={{...boxStyle, background:"rgba(255,255,255,0.05)", border: "2px solid rgba(255,255,255,0.1)"}} className="animate-pulse">
      <span style={{fontSize:size/4,opacity:0.2}}>🖼️</span>
    </div>
  );
  if (!imgUrl) return (
    <div style={{...boxStyle, background:"rgba(255,255,255,0.03)", border: "2px solid rgba(255,255,255,0.05)"}}>
      <span style={{fontSize:size/4, opacity: 0.3}}>📖</span>
    </div>
  );

  return (
    <div style={{...boxStyle, position:"relative", border: "2px solid rgba(255,255,255,0.2)"}}>
      <img src={imgUrl} alt={word} style={{width:"100%",height:"100%",objectFit:"cover"}} onError={()=>setImgUrl(null)}/>
      {teacherMode && !pinned && (
        <div className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button onClick={pin} className="bg-green-500 text-white px-2 py-1 rounded text-[10px] font-bold">✅ Pin</button>
          <button onClick={tryAnother} className="bg-white/20 text-white px-2 py-1 rounded text-[10px] font-bold">🔄 Next</button>
        </div>
      )}
    </div>
  );
}

function HL({ word, hl, size=52 }) {
  if (!hl) return <span style={{fontSize:size}} className="font-fredoka text-white">{word}</span>;
  const pats = Array.isArray(hl)?hl:[hl];
  const lw = String(word).toLowerCase();
  for (const p of pats) {
    const pat = String(p).toLowerCase();
    const idx = lw.indexOf(pat);
    if (idx!==-1) return (
      <span style={{fontSize:size}} className="font-fredoka text-white">
        {word.slice(0,idx)}
        <span className="text-yellow-300 underline underline-offset-8 decoration-4">{word.slice(idx,idx+pat.length)}</span>
        {word.slice(idx+pat.length)}
      </span>
    );
  }
  return <span style={{fontSize:size}} className="font-fredoka text-white">{word}</span>;
}

export default function SpellingWall() {
  const [week, setWeek] = useState(8);
  const [mode, setMode] = useState("look");
  const [wordIdx, setWordIdx] = useState(0);
  const [teacherMode, setTeacherMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  
  const [approvedImages, setApprovedImages] = useState({});
  const [imageOffsets, setImageOffsets] = useState({});
  const [notes, setNotes] = useState({});

  const wd = DATA[week] || DATA[8];
  const currentGroup = wordIdx < 5 ? "ss" : wordIdx < 10 ? "mm" : "gg";
  const localIdx = wordIdx % 5;
  const word = wd[currentGroup].words[localIdx];
  const wordData = wd[currentGroup];

  const speak = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="h-screen bg-[#0F0A2E] text-white flex overflow-hidden font-nunito relative">
      <BackgroundBlobs />
      
      {/* Sidebar */}
      <div className="w-72 bg-black/30 border-r border-white/10 z-20 flex flex-col p-6 backdrop-blur-md">
        <Link href="/">
          <button className="flex items-center gap-2 text-white/50 hover:text-white transition-colors mb-8 group">
            <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
            <span className="font-bold">Teaching Hub</span>
          </button>
        </Link>

        <div className="mb-8">
          <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-3">Term Week</div>
          <div className="grid grid-cols-2 gap-2">
            {WEEKS.map(w => (
              <button key={w.id} onClick={() => { setWeek(w.id); setWordIdx(0); }}
                className={`py-2 rounded-xl border-2 transition-all font-fredoka text-sm ${week === w.id ? 'border-purple-500 bg-purple-500/20 text-white' : 'border-white/5 bg-white/5 text-white/30 hover:bg-white/10'}`}>
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
          <div>
            <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-3">Lesson Path</div>
            <div className="space-y-2">
              {LESSON_MODES.map(m => (
                <button key={m.id} onClick={() => setMode(m.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl border-2 transition-all ${mode === m.id ? 'border-green-500/50 bg-green-500/10 text-white' : 'border-white/5 bg-white/5 text-white/40 hover:bg-white/10'}`}>
                  <span className="text-xl">{m.label.split(' ')[0]}</span>
                  <div className="text-left">
                    <div className="text-xs font-black">{m.label.split(' ').slice(1).join(' ')}</div>
                    <div className="text-[9px] opacity-50 uppercase tracking-wider">{m.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-3">Activities</div>
            <div className="space-y-2">
              {BONUS_MODES.map(m => (
                <button key={m.id} onClick={() => setMode(m.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl border-2 transition-all ${mode === m.id ? 'border-blue-500/50 bg-blue-500/10 text-white' : 'border-white/5 bg-white/5 text-white/40 hover:bg-white/10'}`}>
                  <span className="text-xl">{m.label.split(' ')[0]}</span>
                  <div className="text-left">
                    <div className="text-xs font-black">{m.label.split(' ').slice(1).join(' ')}</div>
                    <div className="text-[9px] opacity-50 uppercase tracking-wider">{m.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-white/10 space-y-3">
          <button onClick={() => setTeacherMode(!teacherMode)}
            className={`w-full py-3 rounded-2xl border-2 transition-all font-bold text-xs ${teacherMode ? 'border-yellow-500 bg-yellow-500/20 text-yellow-300' : 'border-white/10 bg-white/5 text-white/30 hover:bg-white/10'}`}>
            {teacherMode ? '🔐 TEACHER MODE ON' : '🎓 STUDENT VIEW'}
          </button>
          <button onClick={() => setSettingsOpen(true)} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/5 border-2 border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-all font-bold text-xs">
            <Settings size={14} /> SETTINGS
          </button>
        </div>
      </div>

      {/* Main Area */}
      <div className="flex-1 flex flex-col relative z-10 p-10 overflow-hidden">
        <header className="flex items-center justify-between mb-12">
          <div>
            <div className="flex items-center gap-4 mb-2">
              <span className="px-4 py-1.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px] font-black uppercase tracking-widest border border-purple-500/30">
                Week {week} — {GROUPS.find(g => g.key === currentGroup).name}
              </span>
              <span className="text-white/40 text-[10px] font-black uppercase tracking-widest">{wordIdx + 1} / 15</span>
            </div>
            <h2 className="text-3xl font-fredoka">{wordData.pattern}</h2>
          </div>
          
          <div className="flex items-center gap-3 bg-white/5 p-2 rounded-2xl border border-white/10">
            {LESSON_MODES.concat(BONUS_MODES).map(m => (
              <div key={m.id} className={`w-2.5 h-2.5 rounded-full transition-all ${mode === m.id ? 'scale-125' : 'opacity-20'}`} style={{backgroundColor: m.col}} />
            ))}
          </div>
        </header>

        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-4xl flex flex-col items-center">
            {/* Main Word Card */}
            <div className="w-full bg-white/5 backdrop-blur-xl rounded-[40px] border-2 border-white/10 p-16 flex flex-col items-center shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent opacity-50" />
              
              <div className="mb-12 transform group-hover:scale-105 transition-transform duration-500">
                <WordImage 
                  word={word} size={280} teacherMode={teacherMode} 
                  approvedImages={approvedImages} setApprovedImages={setApprovedImages} 
                  imageOffsets={imageOffsets} setImageOffsets={setImageOffsets} 
                />
              </div>

              <div className="mb-12">
                <HL word={word} hl={wordData.hl} size={110} />
              </div>

              <div className="flex gap-4">
                <button onClick={() => speak(word)} className="flex items-center gap-3 px-8 py-4 rounded-3xl bg-white/10 border-2 border-white/20 hover:bg-white/20 transition-all font-black group">
                  <Volume2 size={24} className="group-hover:scale-110 transition-transform" />
                  SAY WORD
                </button>
                <button onClick={() => setInfoOpen(true)} className="flex items-center gap-3 px-8 py-4 rounded-3xl bg-purple-500/20 border-2 border-purple-500/30 hover:bg-purple-500/30 text-purple-300 transition-all font-black">
                  <Info size={24} />
                  WORD INFO
                </button>
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="absolute top-1/2 -translate-y-1/2 -left-20">
               <button onClick={() => setWordIdx(Math.max(0, wordIdx - 1))} className="p-5 rounded-full bg-white/5 border-2 border-white/10 hover:bg-white/20 hover:border-white/30 transition-all group active:scale-90">
                 <ChevronLeft size={32} className="group-hover:-translate-x-1 transition-transform" />
               </button>
            </div>
            <div className="absolute top-1/2 -translate-y-1/2 -right-20">
               <button onClick={() => setWordIdx(Math.min(14, wordIdx + 1))} className="p-5 rounded-full bg-purple-600 border-2 border-purple-400 hover:bg-purple-500 hover:scale-105 transition-all group shadow-lg active:scale-90">
                 <ChevronRight size={32} className="group-hover:translate-x-1 transition-transform" />
               </button>
            </div>
          </div>
        </div>
        
        <footer className="mt-auto flex justify-center gap-2">
          {Array.from({length: 15}).map((_, i) => (
            <div key={i} className={`h-1.5 transition-all rounded-full ${i === wordIdx ? 'w-12 bg-purple-500' : 'w-4 bg-white/10'}`} />
          ))}
        </footer>
      </div>

      {/* Modals */}
      {infoOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-md bg-black/60" onClick={() => setInfoOpen(false)}>
          <div className="w-full max-w-3xl bg-[#1A153D] border-2 border-white/10 rounded-[40px] shadow-2xl overflow-hidden p-10 animate-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-10">
              <h3 className="text-4xl font-fredoka text-white">Word Detail: {word}</h3>
              <button onClick={() => setInfoOpen(false)} className="text-white/40 hover:text-white transition-colors p-2">✕</button>
            </div>

            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                  <div className="text-[10px] font-black text-purple-400 uppercase tracking-widest mb-3">Dictionary Meaning</div>
                  {teacherMode ? (
                    <textarea value={notes[word.toLowerCase()]?.meaning || ""} onChange={e => setNotes(p => ({...p, [word.toLowerCase()]: {...(p[word.toLowerCase()]||{}), meaning: e.target.value}}))}
                      placeholder="Type a child-friendly definition..." className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl text-sm focus:outline-none focus:border-purple-500" rows={3} />
                  ) : (
                    <p className="text-lg font-bold leading-relaxed">{notes[word.toLowerCase()]?.meaning || "The definition for this word will be discussed in class."}</p>
                  )}
                </div>
                <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                  <div className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-3">Spelling Trap</div>
                  {teacherMode ? (
                    <input value={notes[word.toLowerCase()]?.trap || ""} onChange={e => setNotes(p => ({...p, [word.toLowerCase()]: {...(p[word.toLowerCase()]||{}), trap: e.target.value}}))}
                      placeholder="Common mistake to avoid..." className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl text-sm focus:outline-none focus:border-red-500" />
                  ) : (
                    <p className="text-lg font-bold text-red-300">{notes[word.toLowerCase()]?.trap || "Watch out for the tricky bits!"}</p>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                  <div className="text-[10px] font-black text-green-400 uppercase tracking-widest mb-3">Syllable Split</div>
                  <div className="flex gap-3">
                    {autoSyllables(word).map((s, i) => (
                      <span key={i} className="px-6 py-4 rounded-2xl bg-green-500/10 border-2 border-green-500/20 text-3xl font-fredoka text-green-300">{s}</span>
                    ))}
                  </div>
                </div>
                <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                  <div className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-3">Sentence Stem</div>
                  <p className="italic text-white/60 text-lg leading-relaxed">"{wordData.dictation}"</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {settingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-md bg-black/60" onClick={() => setSettingsOpen(false)}>
          <div className="w-full max-w-xl bg-[#1A153D] border-2 border-white/10 rounded-[40px] shadow-2xl p-10 animate-in fade-in duration-300" onClick={e => e.stopPropagation()}>
            <h3 className="text-3xl font-fredoka text-white mb-8">Hub Settings</h3>
            <div className="space-y-4">
               <div className="flex items-center justify-between p-6 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all cursor-pointer" onClick={() => setTeacherMode(!teacherMode)}>
                  <div>
                    <div className="font-bold">Teacher Dashboard</div>
                    <div className="text-xs text-white/40">Enable pinning and manual data overrides</div>
                  </div>
                  <div className={`w-14 h-8 rounded-full p-1 transition-all ${teacherMode ? 'bg-green-500' : 'bg-white/10'}`}>
                    <div className={`w-6 h-6 rounded-full bg-white transition-all transform ${teacherMode ? 'translate-x-6' : 'translate-x-0'}`} />
                  </div>
               </div>
            </div>
            <button onClick={() => setSettingsOpen(false)} className="w-full mt-8 py-4 rounded-2xl bg-purple-600 font-black hover:bg-purple-500 transition-all">CLOSE SETTINGS</button>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .font-fredoka { font-family: 'Fredoka One', cursive; }
      `}</style>
    </div>
  );
}
