import { useState, useMemo, useEffect, useRef } from "react";
import { Link } from "wouter";
import { ArrowLeft, Volume2, Info } from "lucide-react";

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
  { key:"ss", name:"Super Spellers", emoji:"⭐", from:"#7C3AED", to:"#A855F7", glow:"#A855F780", num:"#C4B5FD" },
  { key:"mm", name:"Masterminds",   emoji:"🧠", from:"#0369A1", to:"#06B6D4", glow:"#06B6D480", num:"#67E8F9" },
  { key:"gg", name:"Genius Gems",   emoji:"💎", from:"#B45309", to:"#F59E0B", glow:"#F59E0B80", num:"#FCD34D" },
];

const LESSON_MODES = [
  { id:"look",      label:"👁️ Look & Learn",   sub:"Mon - Tue", col:"#10B981" },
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

const LI_TEXT = {
  look:      p=>`I can read and spell words with the ${p} pattern.`,
  sentence:  p=>`I can use words with the ${p} pattern in a sentence.`,
  dictation: p=>`I can write words with the ${p} pattern in a sentence.`,
  test:      p=>`I can spell words with the ${p} pattern correctly.`,
  build:     p=>`I can complete words by adding the ${p} pattern.`,
  spot:      p=>`I can spot and correct a mistake with the ${p} pattern.`,
  sort:      ()=>`I can sort words by their spelling group.`,
  syllables: ()=>`I can clap and split words into syllables.`,
};

const memImageCache = new Map();

async function fetchCandidateImage(word, offset, signal) {
  try {
    const t = word.trim();
    const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t)}`, { signal });
    if (res.ok) {
      const d = await res.json();
      const url = d?.thumbnail?.source || d?.originalimage?.source;
      if (url) return url;
    }
    const api = "https://commons.wikimedia.org/w/api.php?origin=*&action=query&format=json&generator=search"
      + `&gsrsearch=${encodeURIComponent(word+" filetype:bitmap")}&gsrlimit=1&gsroffset=${offset||0}`
      + "&prop=imageinfo&iiprop=url&iiurlwidth=420";
    const res2 = await fetch(api, { signal });
    if (res2.ok) {
      const d2 = await res2.json();
      const pages = d2?.query?.pages;
      if (pages) {
        const p = pages[Object.keys(pages)[0]];
        return p?.imageinfo?.[0]?.thumburl || p?.imageinfo?.[0]?.url;
      }
    }
  } catch (e) { }
  return null;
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
        <span className="text-yellow-300 underline underline-offset-4 decoration-[4px]">{word.slice(idx,idx+pat.length)}</span>
        {word.slice(idx+pat.length)}
      </span>
    );
  }
  return <span style={{fontSize:size}} className="font-fredoka text-white">{word}</span>;
}

function WordImage({ word, size, teacherMode, approvedImages, setApprovedImages, imageOffsets, setImageOffsets }) {
  const key = String(word).toLowerCase().trim();
  const pinned = approvedImages[key];
  const [imgUrl, setImgUrl] = useState(pinned || (memImageCache.get(key) !== "loading" ? memImageCache.get(key) : null));
  const [loading, setLoading] = useState(!pinned && !imgUrl);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    if (pinned) { setImgUrl(pinned); setLoading(false); return; }
    const cached = memImageCache.get(key);
    if (cached && cached !== "loading") { setImgUrl(cached); setLoading(false); return; }
    const ctrl = new AbortController();
    setLoading(true);
    memImageCache.set(key, "loading");
    fetchCandidateImage(word, imageOffsets[key]||0, ctrl.signal).then(url => {
      if (mounted.current) {
        memImageCache.set(key, url);
        setImgUrl(url);
        setLoading(false);
      }
    });
    return () => { mounted.current = false; ctrl.abort(); };
  }, [word, pinned, imageOffsets[key]]);

  const pin = () => { if (imgUrl) setApprovedImages(p => ({...p, [key]: imgUrl})); };
  const next = () => { setImageOffsets(p => ({...p, [key]: (p[key]||0) + 1})); memImageCache.delete(key); };

  const boxStyle = { width:size, height:size, borderRadius:12, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden", background:"rgba(255,255,255,0.05)", border: "2px solid rgba(255,255,255,0.1)" };

  if (loading) return <div style={boxStyle} className="animate-pulse"><span className="text-2xl opacity-20">🖼️</span></div>;
  if (!imgUrl) return <div style={boxStyle}><span className="text-2xl opacity-20">📖</span></div>;

  return (
    <div style={{...boxStyle, position:"relative", border:"2px solid rgba(255,255,255,0.2)"}}>
      <img src={imgUrl} alt={word} style={{width:"100%",height:"100%",objectFit:"cover"}} onError={() => setImgUrl(null)} />
      {teacherMode && !pinned && (
        <div className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button onClick={pin} className="bg-green-500 text-white px-2 py-1 rounded text-[10px] font-bold">✅ Pin</button>
          <button onClick={next} className="bg-white/20 text-white px-2 py-1 rounded text-[10px] font-bold">🔄 Next</button>
        </div>
      )}
    </div>
  );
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

export default function SpellingWall() {
  const [week, setWeek] = useState(8);
  const [mode, setMode] = useState("look");
  const [teacherMode, setTeacherMode] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoWord, setInfoWord] = useState(null);
  const [approvedImages, setApprovedImages] = useState({});
  const [imageOffsets, setImageOffsets] = useState({});
  const [notes, setNotes] = useState({});

  const wd = DATA[week] || DATA[8];
  const patternSummary = useMemo(() => {
    const pats = [...new Set(Object.values(wd).map(g => g.pattern).filter(Boolean))];
    return pats.length <= 1 ? pats[0] || "spelling" : pats[0];
  }, [wd]);

  const speakWord = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  const setNote = (word, update) => {
    const key = word.toLowerCase();
    setNotes(prev => ({ ...prev, [key]: { ...(prev[key] || {}), ...update } }));
  };

  return (
    <div className="fixed inset-0 bg-[#0F0A2E] text-white flex flex-col overflow-hidden font-nunito">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Nunito:wght@400;700;800;900&display=swap');
        .font-fredoka { font-family: 'Fredoka One', cursive; }
        .btn-h:hover { transform: translateY(-1px); filter: brightness(1.1); }
        .btn-h:active { transform: translateY(0) scale(0.98); }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
      `}</style>

      {/* HEADER */}
      <header className="flex items-center justify-between px-8 py-4 bg-black/20 border-b border-white/5 z-20">
        <div className="flex items-center gap-4">
          <Link href="/">
            <button className="flex items-center gap-3 group">
              <ArrowLeft size={28} className="text-white/40 group-hover:text-white transition-colors" />
              <div className="flex flex-col items-start leading-none text-left">
                <h1 className="font-fredoka text-4xl text-white">P4a Spelling Wall</h1>
                <span className="text-[12px] font-black uppercase tracking-wider opacity-40 mt-1">Ashpark Primary School</span>
              </div>
            </button>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[12px] font-black opacity-30 tracking-[0.2em] mr-4 uppercase">Week</span>
          {WEEKS.map(w => (
            <button key={w.id} onClick={() => setWeek(w.id)}
              className={`flex flex-col items-center justify-center w-[84px] h-[54px] rounded-xl border-2 transition-all font-fredoka text-[16px] ${week === w.id ? 'border-purple-500 bg-purple-500/30 text-white shadow-[0_0_25px_rgba(168,85,247,0.5)]' : 'border-white/5 bg-white/5 text-white/30 hover:bg-white/10'}`}>
              {w.label}
              <span className="text-[10px] opacity-60 font-nunito font-bold leading-none mt-1">{w.dates}</span>
            </button>
          ))}
        </div>
      </header>

      {/* SUB-HEADER MODES */}
      <div className="bg-black/10 px-10 py-8 border-b border-white/5 flex flex-col gap-6">
        <div className="flex items-center gap-14">
          <span className="text-[12px] font-black opacity-30 tracking-[0.2em] w-14">DAILY</span>
          <div className="flex gap-4">
            {LESSON_MODES.map(m => (
              <button key={m.id} onClick={() => setMode(m.id)}
                className={`flex flex-col items-center justify-center w-56 py-3.5 rounded-full border-[4px] transition-all btn-h ${mode === m.id ? 'border-current bg-current/10 shadow-[0_0_30px_rgba(0,0,0,0.3)]' : 'border-white/5 bg-white/5 opacity-40'}`}
                style={{ color: mode === m.id ? m.col : 'rgba(255,255,255,0.4)' }}>
                <span className="text-[18px] font-fredoka leading-none">{m.label}</span>
                <span className="text-[12px] font-bold opacity-60 font-nunito mt-1.5 uppercase tracking-wider">{m.sub}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-14">
          <span className="text-[12px] font-black opacity-30 tracking-[0.2em] w-14">BONUS</span>
          <div className="flex gap-4">
            {BONUS_MODES.map(m => (
              <button key={m.id} onClick={() => setMode(m.id)}
                className={`flex flex-col items-center justify-center w-56 py-3.5 rounded-full border-[4px] transition-all btn-h ${mode === m.id ? 'border-current bg-current/10 shadow-[0_0_30px_rgba(0,0,0,0.3)]' : 'border-white/5 bg-white/5 opacity-40'}`}
                style={{ color: mode === m.id ? m.col : 'rgba(255,255,255,0.4)' }}>
                <span className="text-[18px] font-fredoka leading-none">{m.label}</span>
                <span className="text-[12px] font-bold opacity-60 font-nunito mt-1.5 uppercase tracking-wider">{m.sub}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* LI BAR */}
      <div className="bg-purple-600/15 border-b border-white/10 px-10 py-3.5 flex items-center gap-4">
        <span className="text-2xl">📌</span>
        <span className="text-lg font-black text-purple-300">
          Li: <span className="font-bold text-white/95 tracking-wide uppercase text-[15px]">{LI_TEXT[mode]?.(patternSummary)}</span>
        </span>
      </div>

      {/* COLUMNS AREA */}
      <div className="flex-1 flex gap-6 p-8 overflow-hidden">
        {GROUPS.map(g => (
          <div key={g.key} className="flex-1 flex flex-col gap-6 rounded-[56px] border-[3px] border-white/10 p-9 shadow-2xl" style={{ background: `linear-gradient(180deg, ${g.from}30, ${g.to}15)` }}>
            <div className="flex items-center justify-center gap-4 mb-4">
              <span className="text-4xl">{g.emoji}</span>
              <div className="flex flex-col items-center leading-tight">
                <span className="font-fredoka text-3xl uppercase tracking-widest" style={{ color: g.num }}>{g.name}</span>
                <div className="flex gap-6 items-center opacity-60 text-[13px] font-black uppercase tracking-[0.25em] mt-2">
                   <span className="bg-white/10 px-4 py-1 rounded-full border border-white/10">{wd[g.key].set}</span>
                   <span>{wd[g.key].pattern}</span>
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-3 custom-scrollbar">
              {wd[g.key].words.map((w, i) => (
                <div key={w} className="flex items-center gap-7 bg-white/[0.06] border-[3px] border-white/5 rounded-[36px] p-5 group transition-all min-h-[135px] hover:bg-white/[0.09] hover:border-white/20 hover:scale-[1.02] shadow-xl">
                  <div className="font-fredoka text-3xl opacity-20 w-10 flex-shrink-0 text-center">{i + 1}</div>
                  <WordImage word={w} size={105} teacherMode={teacherMode} approvedImages={approvedImages} setApprovedImages={setApprovedImages} imageOffsets={imageOffsets} setImageOffsets={setImageOffsets} />
                  <div className="flex-1 flex flex-col">
                    <HL word={w} hl={wd[g.key].hl} size={68} />
                    <div className="text-[11px] font-black text-white/20 uppercase tracking-[0.3em] mt-3 font-nunito leading-none">tap: cover · dbl: info</div>
                  </div>
                  <div className="flex flex-col gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => speakWord(w)} className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all text-white/40 hover:text-white shadow-inner">
                      <Volume2 size={26} />
                    </button>
                    <button onClick={() => { setInfoWord(w); setInfoOpen(true); }} className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all text-white/40 hover:text-white shadow-inner">
                      <Info size={26} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* FOOTER */}
      <footer className="bg-black/60 border-t border-white/20 px-12 py-8 flex items-center justify-between z-20">
        <button onClick={() => setTeacherMode(!teacherMode)}
          className={`flex items-center gap-4 px-12 py-4.5 rounded-full border-2 transition-all font-black text-base tracking-widest shadow-2xl ${teacherMode ? 'bg-yellow-400 border-yellow-300 text-black shadow-[0_0_30px_rgba(250,204,21,0.5)] scale-105' : 'bg-white/5 border-white/5 text-white/30 hover:bg-white/10 hover:text-white'}`}>
          {teacherMode ? '👩‍🏫 TEACHER MODE ON' : '🎓 STUDENT VIEW'}
        </button>

        <div className="flex items-center gap-16">
           <div className="flex items-center gap-4">
             <span className="text-[14px] font-black opacity-30 tracking-[0.3em] uppercase">Tap:</span>
             <span className="text-[14px] font-black text-purple-400 tracking-[0.3em] uppercase border-b-2 border-purple-500/30 pb-1">Pattern Reveal</span>
           </div>
           <button onClick={() => window.print()} className="px-12 py-4.5 rounded-full bg-white/5 border-2 border-white/5 text-white/30 hover:text-white hover:bg-white/10 transition-all font-black text-base tracking-widest uppercase shadow-2xl">
             🖨️ Print Word Lists
           </button>
        </div>
      </footer>

      {/* MODAL */}
      {infoOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/80 backdrop-blur-md" onClick={() => setInfoOpen(false)}>
           <div className="w-full max-w-4xl bg-[#1A153D] border-[3px] border-white/10 rounded-[64px] shadow-3xl overflow-hidden p-14 animate-in zoom-in-95 duration-300 shadow-[0_0_100px_rgba(0,0,0,0.8)]" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-12">
                <h3 className="text-5xl font-fredoka text-white">Word Info: {infoWord}</h3>
                <button onClick={() => setInfoOpen(false)} className="text-white/20 hover:text-white text-4xl p-2 transition-colors">✕</button>
              </div>
              <div className="flex gap-12 mb-12">
                <WordImage word={infoWord} size={240} teacherMode={teacherMode} approvedImages={approvedImages} setApprovedImages={setApprovedImages} imageOffsets={imageOffsets} setImageOffsets={setImageOffsets} />
                <div className="flex-1 space-y-8">
                  <div className="p-8 rounded-[36px] bg-white/[0.04] border-2 border-white/10 shadow-inner text-left">
                    <div className="text-[12px] font-black opacity-40 tracking-[0.4em] mb-4 uppercase text-purple-400">Child-Friendly Meaning</div>
                    {teacherMode ? (
                      <textarea value={notes[infoWord.toLowerCase()]?.meaning || ""} onChange={e => setNote(infoWord, { meaning: e.target.value })} 
                        className="w-full bg-black/40 border-2 border-white/10 rounded-2xl p-5 text-lg focus:outline-none focus:border-purple-500 transition-all text-white" rows={3} />
                    ) : (
                      <p className="text-2xl font-bold text-white/95 leading-relaxed italic">"{notes[infoWord.toLowerCase()]?.meaning || "The definition for this word will be shared in class."}"</p>
                    )}
                  </div>
                  <div className="p-8 rounded-[36px] bg-white/[0.04] border-2 border-white/10 shadow-inner text-left">
                    <div className="text-[12px] font-black opacity-40 tracking-[0.4em] mb-4 uppercase text-green-400">Syllable Split</div>
                    <div className="flex gap-4">
                       {autoSyllables(infoWord).map((s, idx) => (
                         <span key={idx} className="font-fredoka text-5xl text-white drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">{s}</span>
                       ))}
                    </div>
                  </div>
                </div>
              </div>
              <button onClick={() => setInfoOpen(false)} className="w-full py-6 rounded-[32px] bg-purple-600 font-black text-2xl hover:bg-purple-500 transition-all shadow-2xl active:scale-[0.98] uppercase tracking-[0.1em]">Close Word Info</button>
           </div>
        </div>
      )}
    </div>
  );
}
