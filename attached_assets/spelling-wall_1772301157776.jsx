import { useState, useMemo, useEffect, useRef } from "react";

// ─────────────────────────────────────────────────────────────────
// DATA
// ─────────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────────
// IMAGE CACHE (in-memory only)
// ─────────────────────────────────────────────────────────────────
const memImageCache = new Map();

async function wikiSummaryThumb(title, signal) {
  const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { signal });
  if (!res.ok) return null;
  const d = await res.json();
  return d?.thumbnail?.source || d?.originalimage?.source || null;
}

async function commonsSearch(query, offset, signal) {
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

// ─────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────
function todayLabel() {
  return new Date().toLocaleDateString("en-GB", { weekday:"short", day:"2-digit", month:"short" });
}

function getPatternSummary(wd) {
  const pats = [...new Set(Object.values(wd).map(g=>g.pattern).filter(Boolean))];
  return pats.length <= 1 ? pats[0]||"spelling" : pats[0];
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

function makeGap(word, hl) {
  if (!hl) return "_ _ _ _ _";
  const pats = Array.isArray(hl)?hl:[hl];
  const lw = word.toLowerCase();
  for (const p of pats) {
    const idx = lw.indexOf(String(p).toLowerCase());
    if (idx!==-1) {
      const blanks = "* ".repeat(String(p).length).trim();
      return word.slice(0,idx)+blanks+word.slice(idx+String(p).length);
    }
  }
  return word;
}

function maskWord(word, hl, style) {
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

function defaultStems(word) {
  return [`I can see the ${word}.`, `The ${word} was ________.`, `I went to the ${word} because ________.`];
}

function shuffle(arr) {
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}

function speak(text, opts={}) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = opts.rate??1; u.pitch = opts.pitch??1; u.volume = opts.volume??1;
  window.speechSynthesis.speak(u);
}

function speakSyllables(syls, rate=0.9) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  syls.forEach((s,i)=>{
    const u = new SpeechSynthesisUtterance(s);
    u.rate = rate;
    setTimeout(()=>window.speechSynthesis.speak(u), i*520);
  });
}

function openPrint(week, wd, notes) {
  const date = todayLabel();
  const rows = GROUPS.flatMap(g=>wd[g.key].words.map(w=>{
    const n = notes[w.toLowerCase()]||{};
    return `<tr><td>${g.name}</td><td><b>${w}</b></td><td>${n.meaning||""}</td><td>${n.trap||""}</td></tr>`;
  })).join("");
  const dict = GROUPS.map(g=>`<li><b>${g.name}:</b> ${wd[g.key].dictation}</li>`).join("");
  const html = `<html><head><meta charset="utf-8"/><title>Spelling Wall - Week ${week}</title>
    <style>body{font-family:Arial,sans-serif;padding:20px}h1{margin:0 0 8px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:8px;font-size:12px}th{background:#f3f3f3}@media print{button{display:none}}</style></head>
    <body><h1>Spelling Wall — Week ${week}</h1><p>${date}</p>
    <table><thead><tr><th>Group</th><th>Word</th><th>Meaning</th><th>Trap/Tip</th></tr></thead><tbody>${rows}</tbody></table>
    <h3>Dictation Sentences</h3><ul>${dict}</ul>
    <button onclick="window.print()">Print / Save PDF</button></body></html>`;
  const w = window.open("","_blank");
  if (!w) return;
  w.document.open(); w.document.write(html); w.document.close(); w.focus();
}

// ─────────────────────────────────────────────────────────────────
// WORD IMAGE COMPONENT
// ─────────────────────────────────────────────────────────────────
function WordImage({ word, size, teacherMode, calmMode, approvedImages, setApprovedImages, imageOffsets, setImageOffsets }) {
  const key = String(word).toLowerCase().trim();
  const pinned = approvedImages[key]||null;
  const [imgUrl, setImgUrl] = useState(pinned||(memImageCache.has(key)&&memImageCache.get(key)!=="loading"?memImageCache.get(key):null));
  const [loading, setLoading] = useState(!pinned&&!imgUrl);
  const mounted = useRef(true);

  useEffect(()=>{
    mounted.current=true;
    const p = approvedImages[key]||null;
    if (p) { setImgUrl(p); setLoading(false); return; }
    const cached = memImageCache.get(key);
    if (cached && cached!=="loading") { setImgUrl(cached); setLoading(false); return; }
    const ctrl = new AbortController();
    setLoading(true);
    memImageCache.set(key,"loading");
    const offset = imageOffsets[key]||0;
    fetchCandidateImage(String(word), offset, ctrl.signal)
      .then(url=>{ if(mounted.current){ memImageCache.set(key,url||null); setImgUrl(url||null); }})
      .catch(()=>{ if(mounted.current){ memImageCache.set(key,null); setImgUrl(null); }})
      .finally(()=>{ if(mounted.current) setLoading(false); });
    return ()=>{ mounted.current=false; ctrl.abort(); };
  },[word, JSON.stringify(approvedImages), JSON.stringify(imageOffsets)]);

  const pin = ()=>{ if(!imgUrl) return; setApprovedImages(p=>({...p,[key]:imgUrl})); };
  const tryAnother = ()=>{
    const next=(imageOffsets[key]||0)+1;
    setImageOffsets(p=>({...p,[key]:next}));
    memImageCache.delete(key);
  };

  const boxStyle = { width:size, height:size, borderRadius:12, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" };

  if (loading) return (
    <div style={{...boxStyle, background:"rgba(255,255,255,0.12)", animation:calmMode?"none":"shimmer 1.5s ease infinite"}}>
      <span style={{fontSize:22,opacity:0.4}}>🖼️</span>
    </div>
  );
  if (!imgUrl) return (
    <div style={{...boxStyle, background:"rgba(255,255,255,0.08)"}}>
      <span style={{fontSize:30}}>📖</span>
    </div>
  );

  return (
    <div style={{position:"relative",width:size,height:size,flexShrink:0}}>
      <img src={imgUrl} alt={word} loading="lazy" decoding="async" referrerPolicy="no-referrer"
        style={{width:size,height:size,borderRadius:12,objectFit:"cover",border:"2px solid rgba(255,255,255,0.3)",boxShadow:"0 4px 16px rgba(0,0,0,0.4)",animation:calmMode?"none":"popIn 0.35s cubic-bezier(0.34,1.56,0.64,1) forwards"}}
        onError={()=>setImgUrl(null)}/>
      {teacherMode && !pinned && (
        <div style={{position:"absolute",inset:0,borderRadius:12,background:"linear-gradient(180deg,rgba(0,0,0,0.05),rgba(0,0,0,0.6))",display:"flex",alignItems:"flex-end",justifyContent:"center",padding:6,gap:6}}>
          <button className="btn-h" onClick={pin} style={{padding:"3px 9px",borderRadius:999,border:"1.5px solid rgba(255,255,255,0.25)",background:"rgba(255,255,255,0.95)",color:"#111",fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:9}}>✅ Pin</button>
          <button className="btn-h" onClick={tryAnother} style={{padding:"3px 9px",borderRadius:999,border:"1.5px solid rgba(255,255,255,0.25)",background:"rgba(255,255,255,0.15)",color:"white",fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:9}}>🔄 Try another</button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// UI COMPONENTS
// ─────────────────────────────────────────────────────────────────
function Pill({ children, col="rgba(255,255,255,0.14)" }) {
  return (
    <span style={{display:"inline-flex",alignItems:"center",gap:6,background:col,padding:"3px 10px",borderRadius:999,fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:10,color:"rgba(255,255,255,0.92)"}}>
      {children}
    </span>
  );
}

function IBtn({ children, onClick, col="rgba(255,255,255,0.08)", border="rgba(255,255,255,0.18)", fg="white" }) {
  return (
    <button className="btn-h" onClick={onClick} style={{padding:"6px 12px",borderRadius:14,border:`2px solid ${border}`,background:col,color:fg,fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:11,cursor:"pointer"}}>
      {children}
    </button>
  );
}

function ModeBtn({ m, active, onClick, dense=false }) {
  return (
    <button className="btn-h" onClick={onClick} style={{padding:dense?"4px 10px":"5px 13px",borderRadius:40,border:`2.5px solid ${active?m.col:"rgba(255,255,255,0.1)"}`,background:active?`${m.col}22`:"rgba(255,255,255,0.04)",color:active?m.col:"rgba(255,255,255,0.3)",fontFamily:"'Fredoka One',cursive",fontSize:dense?12:13,display:"flex",flexDirection:"column",alignItems:"center",boxShadow:active?`0 0 18px ${m.col}55`:"none",cursor:"pointer"}}>
      {m.label}
      <span style={{fontFamily:"'Nunito',sans-serif",fontSize:9,fontWeight:700,opacity:0.65,marginTop:1}}>{m.sub}</span>
    </button>
  );
}

function HL({ word, hl, size=52, calm=false }) {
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
        <span style={{color:"#FDE047",textDecoration:"underline",textDecorationThickness:calm?3:4,textUnderlineOffset:calm?4:5}}>{word.slice(idx,idx+pat.length)}</span>
        {word.slice(idx+pat.length)}
      </span>
    );
  }
  return <span style={base}>{word}</span>;
}

function Modal({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.65)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9999,padding:16}}>
      <div onClick={e=>e.stopPropagation()} style={{width:"min(900px,96vw)",borderRadius:20,background:"rgba(15,10,46,0.98)",border:"2px solid rgba(255,255,255,0.12)",boxShadow:"0 20px 60px rgba(0,0,0,0.6)",overflow:"auto",maxHeight:"90vh"}}>
        <div style={{padding:"10px 16px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"1.5px solid rgba(255,255,255,0.1)",position:"sticky",top:0,background:"rgba(15,10,46,0.99)"}}>
          <div style={{fontFamily:"'Fredoka One',cursive",color:"white",fontSize:17}}>{title}</div>
          <button className="btn-h" onClick={onClose} style={{padding:"5px 10px",borderRadius:12,border:"2px solid rgba(255,255,255,0.18)",background:"rgba(255,255,255,0.06)",color:"white",fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:12}}>✕ Close</button>
        </div>
        <div style={{padding:16}}>{children}</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────
export default function SpellingWall() {
  // UI settings
  const [settingsOpen, setSettingsOpen]   = useState(false);
  const [teacherMode, setTeacherMode]     = useState(false);
  const [uiMode, setUiMode]               = useState("board"); // "board" | "ipad"
  const [calmMode, setCalmMode]           = useState(false);
  const [fontMode, setFontMode]           = useState("default"); // "default" | "hyper"
  const [revealStyle, setRevealStyle]     = useState("pattern");
  const [showImages, setShowImages]       = useState(true);

  // Core state
  const [week, setWeek]         = useState(8);
  const [mode, setMode]         = useState("look");
  const [wordIdx, setWordIdx]   = useState(0);
  const [direction, setDirection]= useState("next");

  // Mode states
  const [lcwc, setLcwc]           = useState({}); // look cycle per word: 0=show,1=cover,2=check
  const [dictRev, setDictRev]     = useState({});
  const [buildRev, setBuildRev]   = useState({});
  const [spotRev, setSpotRev]     = useState({});
  const [testRev, setTestRev]     = useState({});
  const [sortRevealed, setSortRevealed] = useState({});
  const [sortSeed, setSortSeed]   = useState(0);

  // Content (in-memory, per session)
  const [approvedImages, setApprovedImages] = useState({});
  const [imageOffsets, setImageOffsets]     = useState({});
  const [notes, setNotes]                   = useState({}); // word.lower → {meaning,trap,synonym,phrase,syllables,stems}

  // Modals
  const [infoOpen, setInfoOpen]       = useState(false);
  const [infoWord, setInfoWord]       = useState(null);
  const [infoGroupKey, setInfoGroupKey] = useState(null);

  // Stats
  const [stats, setStats] = useState({ sentences:0, mistakesFixed:0, tests:0, sorts:0, claps:0 });

  // Prefetch
  const [prefetching, setPrefetching] = useState(false);
  const [prefProg, setPrefProg]       = useState({ done:0, total:0 });

  const wd = DATA[week];
  const patternSummary = getPatternSummary(wd);

  const sizes = useMemo(()=>({
    headerTitle: uiMode==="board"?22:18,
    wordHL:      uiMode==="board"?40:34,
    wordImg:     uiMode==="board"?52:44,
    sentHL:      uiMode==="board"?52:46,
    sentImg:     uiMode==="board"?90:76,
    modalHL:     uiMode==="board"?56:48,
    tileWord:    uiMode==="board"?26:22,
  }),[uiMode]);

  const sortTiles = useMemo(()=>{
    const tiles=[];
    GROUPS.forEach(g=>wd[g.key].words.forEach(w=>tiles.push({word:w,groupKey:g.key})));
    return shuffle(tiles);
  },[week,sortSeed]);

  const baseFont = fontMode==="hyper"
    ? "'Atkinson Hyperlegible',system-ui,-apple-system,Segoe UI,Arial"
    : "system-ui,-apple-system,Segoe UI,Arial";

  const calmCSS = calmMode ? `
    *{transition:none!important;}
    .btn-h:hover{transform:none!important;filter:none!important;}
    .wc:hover{filter:none!important;}
  ` : "";

  const resetAll = (w,m) => {
    if (w!=null) setWeek(w);
    if (m!=null) setMode(m);
    setWordIdx(0); setDirection("next");
    setLcwc({}); setDictRev({}); setBuildRev({}); setSpotRev({});
    setTestRev({}); setSortRevealed({});
  };

  const getNote = word => notes[word.toLowerCase()]||{};
  const setNote = (word,patch) => setNotes(prev=>{
    const k=word.toLowerCase();
    return {...prev,[k]:{...(prev[k]||{}),...patch}};
  });

  const openInfo = (word,groupKey) => { setInfoWord(word); setInfoGroupKey(groupKey); setInfoOpen(true); };
  const goPrev = ()=>{ setDirection("prev"); setWordIdx(p=>Math.max(0,p-1)); };
  const goNext = ()=>{ setDirection("next"); setWordIdx(p=>Math.min(4,p+1)); };
  const randomWord = ()=>{ setDirection("next"); setWordIdx(Math.floor(Math.random()*5)); };

  const prefetchWeekImages = async () => {
    if (prefetching) return;
    setPrefetching(true);
    const words=[];
    GROUPS.forEach(g=>wd[g.key].words.forEach(w=>words.push(w)));
    setPrefProg({done:0,total:words.length});
    for (let i=0;i<words.length;i++) {
      const w=words[i];
      const key=w.toLowerCase();
      if (!approvedImages[key]) {
        try {
          const ctrl=new AbortController();
          const url=await fetchCandidateImage(w,imageOffsets[key]||0,ctrl.signal);
          memImageCache.set(key,url||null);
        } catch {}
      }
      setPrefProg(p=>({...p,done:i+1}));
    }
    setPrefetching(false);
  };

  // ─── RENDER ───────────────────────────────────────────────────
  return (
    <div style={{height:"100vh",width:"100vw",display:"flex",flexDirection:"column",background:"#0F0A2E",overflow:"hidden",userSelect:"none",fontFamily:baseFont}}>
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
        .tile:hover{transform:scale(1.05);}
        @keyframes slideInRight{0%{opacity:0;transform:translateX(70px) scale(0.88)}60%{transform:translateX(-5px) scale(1.04)}100%{opacity:1;transform:translateX(0) scale(1)}}
        @keyframes slideInLeft{0%{opacity:0;transform:translateX(-70px) scale(0.88)}60%{transform:translateX(5px) scale(1.04)}100%{opacity:1;transform:translateX(0) scale(1)}}
        @keyframes popIn{0%{opacity:0;transform:scale(0.6)}70%{transform:scale(1.1)}100%{opacity:1;transform:scale(1)}}
        @keyframes shimmer{0%,100%{opacity:0.3}50%{opacity:0.8}}
        @keyframes revealRow{0%{opacity:0;transform:translateY(-8px) scale(0.96)}100%{opacity:1;transform:translateY(0) scale(1)}}
        input,textarea{outline:none;font-family:inherit;}
        ${calmCSS}
      `}</style>

      {/* ══ ROUTINE STRIP ══ */}
      <div style={{padding:"5px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",background:"rgba(255,255,255,0.04)",borderBottom:"1px solid rgba(255,255,255,0.07)",flexShrink:0}}>
        <div style={{display:"flex",gap:7,alignItems:"center",flexWrap:"wrap"}}>
          <Pill>📅 {todayLabel()}</Pill>
          <Pill>🗓️ {WEEKS.find(w=>w.id===week)?.label}</Pill>
          <Pill>🎯 {mode}</Pill>
          <Pill>🧩 {patternSummary}</Pill>
        </div>
        <div style={{display:"flex",gap:7,alignItems:"center"}}>
          <Pill col="rgba(255,255,255,0.09)">✍️{stats.sentences} 🔍{stats.mistakesFixed} 📋{stats.tests} 🔀{stats.sorts} 👏{stats.claps}</Pill>
          <IBtn onClick={()=>setSettingsOpen(true)}>⚙️ Settings</IBtn>
        </div>
      </div>

      {/* ══ HEADER ══ */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"6px 14px 5px",background:"rgba(255,255,255,0.05)",borderBottom:"1.5px solid rgba(255,255,255,0.1)",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span style={{fontSize:26}}>📚</span>
          <div>
            <div style={{fontFamily:"'Fredoka One',cursive",fontSize:sizes.headerTitle,color:"white",lineHeight:1}}>P4a Spelling Wall</div>
            <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:700,fontSize:10,color:"rgba(255,255,255,0.35)"}}>Ashpark Primary School</div>
          </div>
        </div>
        <div style={{display:"flex",gap:5,alignItems:"center"}}>
          <span style={{fontFamily:"'Fredoka One',cursive",fontSize:11,color:"rgba(255,255,255,0.3)",marginRight:3}}>WEEK</span>
          {WEEKS.map(w=>(
            <button key={w.id} className="btn-h" onClick={()=>resetAll(w.id,null)} style={{padding:"3px 8px",borderRadius:10,border:`2px solid ${week===w.id?"#A855F7":"rgba(255,255,255,0.12)"}`,background:week===w.id?"#7C3AED":"rgba(255,255,255,0.06)",color:week===w.id?"white":"rgba(255,255,255,0.4)",fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:10,lineHeight:1.3,textAlign:"center",boxShadow:week===w.id?"0 0 14px #7C3AED80":"none"}}>
              <div>{w.label}</div>
              <div style={{fontSize:8,opacity:0.7}}>{w.dates}</div>
            </button>
          ))}
        </div>
      </div>

      {/* ══ MODE TABS ══ */}
      <div style={{flexShrink:0,padding:"4px 12px 3px",display:"flex",flexDirection:"column",gap:4}}>
        <div style={{display:"flex",justifyContent:"center",gap:5,alignItems:"center"}}>
          <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:9,color:"rgba(255,255,255,0.22)",letterSpacing:1,marginRight:2}}>DAILY</span>
          {LESSON_MODES.map(m=><ModeBtn key={m.id} m={m} active={mode===m.id} onClick={()=>resetAll(null,m.id)} dense={uiMode==="ipad"}/>)}
        </div>
        <div style={{display:"flex",justifyContent:"center",gap:5,alignItems:"center"}}>
          <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:9,color:"rgba(255,255,255,0.22)",letterSpacing:1,marginRight:2}}>BONUS</span>
          {BONUS_MODES.map(m=><ModeBtn key={m.id} m={m} active={mode===m.id} onClick={()=>resetAll(null,m.id)} dense={uiMode==="ipad"}/>)}
        </div>
      </div>

      {/* ══ LI BANNER ══ */}
      <div style={{margin:"2px 12px 3px",borderRadius:10,flexShrink:0,background:"rgba(255,255,255,0.06)",border:"1.5px solid rgba(255,255,255,0.12)",padding:"4px 14px",display:"flex",alignItems:"center",gap:10}}>
        <span style={{fontFamily:"'Fredoka One',cursive",fontSize:13,color:"#A855F7",whiteSpace:"nowrap"}}>📌 LI:</span>
        <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:12,color:"rgba(255,255,255,0.82)"}}>{LI_TEXT[mode](patternSummary)}</span>
      </div>

      {/* ══ WORD SORT ══ */}
      {mode==="sort" && (
        <div style={{flex:1,display:"flex",flexDirection:"column",padding:"4px 12px",overflow:"hidden"}}>
          <div style={{flex:1,display:"flex",flexWrap:"wrap",alignContent:"center",justifyContent:"center",gap:10,padding:"10px",borderRadius:20,background:"rgba(255,255,255,0.04)",border:"2px solid rgba(255,255,255,0.08)",overflow:"hidden"}}>
            {sortTiles.map((tile,i)=>{
              const grp=GROUPS.find(g=>g.key===tile.groupKey);
              const k=String(i);
              const isRev=!!sortRevealed[k];
              return (
                <div key={k} className="tile" onClick={()=>{setSortRevealed(p=>({...p,[k]:!p[k]}));if(!isRev)setStats(s=>({...s,sorts:s.sorts+1}));}}
                  style={{padding:"10px 20px",borderRadius:16,background:isRev?`linear-gradient(135deg,${grp.from},${grp.to})`:"rgba(255,255,255,0.1)",border:`2.5px solid ${isRev?"rgba(255,255,255,0.4)":"rgba(255,255,255,0.2)"}`,boxShadow:calmMode?"none":isRev?`0 4px 20px ${grp.glow}`:"none",display:"flex",flexDirection:"column",alignItems:"center",gap:3,minWidth:120,animation:calmMode?"none":isRev?"popIn 0.3s cubic-bezier(0.34,1.56,0.64,1) forwards":"none"}}>
                  <span style={{fontFamily:"'Fredoka One',cursive",fontSize:sizes.tileWord,color:"white",textAlign:"center"}}>{tile.word}</span>
                  {isRev&&<span style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:10,color:"rgba(255,255,255,0.9)"}}>{grp.emoji} {grp.name}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══ SYLLABLES MODE ══ */}
      {mode==="syllables" && (
        <div style={{flex:1,display:"flex",gap:10,padding:"4px 12px",overflow:"hidden"}}>
          {GROUPS.map(g=>{
            const gd=wd[g.key];
            return (
              <div key={g.key} style={{flex:1,borderRadius:22,background:`linear-gradient(155deg,${g.from},${g.to})`,display:"flex",flexDirection:"column",overflow:"hidden",boxShadow:calmMode?"none":`0 8px 40px ${g.glow},0 0 0 2px rgba(255,255,255,0.08)`}}>
                <div style={{padding:"7px 12px",textAlign:"center",borderBottom:"2px solid rgba(255,255,255,0.18)",background:"rgba(0,0,0,0.15)"}}>
                  <div style={{fontFamily:"'Fredoka One',cursive",color:"white",fontSize:18}}>{g.emoji} {g.name}</div>
                  <div style={{marginTop:3,fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:10,color:"rgba(255,255,255,0.75)"}}>👏 Clap &amp; split</div>
                </div>
                <div style={{flex:1,display:"flex",flexDirection:"column",gap:6,padding:"8px"}}>
                  {gd.words.map((wrd,idx)=>{
                    const note=getNote(wrd);
                    const syls=(Array.isArray(note.syllables)&&note.syllables.length)?note.syllables:autoSyllables(wrd);
                    return (
                      <div key={idx} className="wc" onClick={()=>{openInfo(wrd,g.key);setStats(s=>({...s,claps:s.claps+1}));}}
                        style={{flex:1,borderRadius:13,background:"rgba(255,255,255,0.16)",border:"2px solid rgba(255,255,255,0.28)",padding:"8px 12px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}>
                        <div style={{display:"flex",flexDirection:"column",gap:5}}>
                          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:28,color:"white"}}>{wrd}</div>
                          <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:13,color:"rgba(255,255,255,0.9)"}}>{syls.join("-")}</div>
                        </div>
                        <div style={{display:"flex",gap:6}}>
                          <IBtn onClick={e=>{e.stopPropagation();speak(wrd,{rate:0.9});}}>🔊 Word</IBtn>
                          <IBtn onClick={e=>{e.stopPropagation();speakSyllables(syls,0.85);}}>👏 Syllables</IBtn>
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

      {/* ══ THREE-COLUMN CARDS ══ */}
      {mode!=="sort" && mode!=="syllables" && (
        <div style={{flex:1,display:"flex",gap:10,padding:"2px 12px 6px",overflow:"hidden"}}>
          {GROUPS.map(g=>{
            const gd=wd[g.key];
            return (
              <div key={g.key} style={{flex:1,borderRadius:22,background:`linear-gradient(155deg,${g.from},${g.to})`,display:"flex",flexDirection:"column",overflow:"hidden",boxShadow:calmMode?"none":`0 8px 40px ${g.glow},0 0 0 2px rgba(255,255,255,0.08)`,position:"relative"}}>
                <div style={{position:"absolute",top:-25,right:-25,width:100,height:100,borderRadius:"50%",background:"rgba(255,255,255,0.07)",pointerEvents:"none"}}/>
                <div style={{position:"absolute",bottom:-15,left:-15,width:70,height:70,borderRadius:"50%",background:"rgba(255,255,255,0.05)",pointerEvents:"none"}}/>

                {/* Card header */}
                <div style={{padding:"7px 12px",textAlign:"center",flexShrink:0,borderBottom:"2px solid rgba(255,255,255,0.18)",background:"rgba(0,0,0,0.15)"}}>
                  <div style={{fontFamily:"'Fredoka One',cursive",color:"white",fontSize:18,textShadow:"0 2px 8px rgba(0,0,0,0.3)"}}>{g.emoji} {g.name}</div>
                  <div style={{marginTop:3,display:"flex",justifyContent:"center",gap:6,flexWrap:"wrap"}}>
                    <Pill>{gd.set}</Pill>
                    <Pill>{gd.pattern}</Pill>
                  </div>
                </div>

                {/* ── LOOK (LCWC) ── */}
                {mode==="look" && (
                  <div style={{flex:1,display:"flex",flexDirection:"column",padding:"5px 6px",gap:4}}>
                    {gd.words.map((word,idx)=>{
                      const rowKey=`${week}_${g.key}_${idx}`;
                      const step=lcwc[rowKey]??0;
                      const note=getNote(word);
                      const isCov=step===1;
                      const isCheck=step===2;
                      return (
                        <div key={rowKey} className="wc"
                          onClick={()=>setLcwc(p=>({...p,[rowKey]:p[rowKey]==null?1:(p[rowKey]+1)%3}))}
                          onDoubleClick={()=>openInfo(word,g.key)}
                          style={{flex:1,display:"flex",alignItems:"center",borderRadius:13,position:"relative",overflow:"hidden",background:isCov?"rgba(0,0,0,0.44)":"rgba(255,255,255,0.18)",border:`2px solid ${isCheck?"rgba(134,239,172,0.8)":isCov?"rgba(255,255,255,0.06)":"rgba(255,255,255,0.32)"}`,padding:"0 10px",gap:10}}>
                          <span style={{fontFamily:"'Fredoka One',cursive",fontSize:13,color:isCov?"rgba(255,255,255,0.22)":g.num,minWidth:18}}>{idx+1}</span>
                          {showImages && !isCov && <WordImage word={word} size={sizes.wordImg} teacherMode={teacherMode} calmMode={calmMode} approvedImages={approvedImages} setApprovedImages={setApprovedImages} imageOffsets={imageOffsets} setImageOffsets={setImageOffsets}/>}
                          <div style={{flex:1,display:"flex",flexDirection:"column",justifyContent:"center",gap:2}}>
                            <div style={{display:"flex",alignItems:"center",justifyContent:isCov?"center":"space-between",gap:8}}>
                              <div>
                                {isCov
                                  ? <span style={{fontFamily:"'Fredoka One',cursive",fontSize:sizes.wordHL,color:"rgba(255,255,255,0.88)",letterSpacing:2}}>{maskWord(word,gd.hl,revealStyle)}</span>
                                  : <HL word={word} hl={gd.hl} size={sizes.wordHL} calm={calmMode}/>
                                }
                              </div>
                              {!isCov && (
                                <div style={{display:"flex",gap:5,flexShrink:0}}>
                                  <button className="btn-h" onClick={e=>{e.stopPropagation();speak(word,{rate:0.9});}} style={{padding:"3px 8px",borderRadius:999,border:"1.5px solid rgba(255,255,255,0.22)",background:"rgba(255,255,255,0.10)",color:"white",fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:10}}>🔊</button>
                                  <button className="btn-h" onClick={e=>{e.stopPropagation();openInfo(word,g.key);}} style={{padding:"3px 8px",borderRadius:999,border:"1.5px solid rgba(255,255,255,0.22)",background:"rgba(255,255,255,0.10)",color:"white",fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:10}}>ℹ️</button>
                                </div>
                              )}
                            </div>
                            {note.meaning && !isCov && <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:10,color:"rgba(255,255,255,0.76)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>💡 {note.meaning}</div>}
                          </div>
                          <span style={{position:"absolute",bottom:3,right:8,fontFamily:"'Nunito',sans-serif",fontSize:8,fontWeight:800,color:"rgba(255,255,255,0.28)"}}>
                            {step===0?"tap: cover":step===1?"tap: check":"tap: show"} · dbl: info
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ── SENTENCE ── */}
                {mode==="sentence" && (
                  <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"8px 8px"}}>
                    <div style={{width:"100%",flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",borderRadius:18,background:"rgba(255,255,255,0.15)",border:"2px solid rgba(255,255,255,0.28)",padding:"10px",gap:10,overflow:"hidden"}}>
                      <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:11,color:"rgba(255,255,255,0.55)",letterSpacing:2,textTransform:"uppercase"}}>Word {wordIdx+1} of 5</div>
                      <div key={`${g.key}-s-${wordIdx}`} style={{animation:calmMode?"none":`${direction==="next"?"slideInRight":"slideInLeft"} 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards`,display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
                        {showImages && <WordImage word={gd.words[wordIdx]} size={sizes.sentImg} teacherMode={teacherMode} calmMode={calmMode} approvedImages={approvedImages} setApprovedImages={setApprovedImages} imageOffsets={imageOffsets} setImageOffsets={setImageOffsets}/>}
                        <HL word={gd.words[wordIdx]} hl={gd.hl} size={sizes.sentHL} calm={calmMode}/>
                      </div>
                      {(()=>{
                        const note=getNote(gd.words[wordIdx]);
                        const stems=(note.stems&&note.stems.length?note.stems:defaultStems(gd.words[wordIdx])).slice(0,3);
                        return (
                          <div style={{width:"94%",display:"flex",flexDirection:"column",gap:5}}>
                            {stems.map((s,i)=>(
                              <div key={i} style={{padding:"6px 10px",borderRadius:12,background:"rgba(255,255,255,0.10)",border:"2px solid rgba(255,255,255,0.16)",fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:11,color:"rgba(255,255,255,0.9)"}}>✍️ {s}</div>
                            ))}
                          </div>
                        );
                      })()}
                      <div style={{display:"flex",gap:7,flexWrap:"wrap",justifyContent:"center"}}>
                        <IBtn onClick={()=>speak(gd.words[wordIdx],{rate:0.85})}>🔊 Say</IBtn>
                        <IBtn onClick={()=>openInfo(gd.words[wordIdx],g.key)}>ℹ️ Info</IBtn>
                        <IBtn onClick={()=>setStats(s=>({...s,sentences:s.sentences+1}))} col="rgba(16,185,129,0.15)" border="rgba(16,185,129,0.35)" fg="#A7F3D0">✅ Done</IBtn>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── DICTATION ── */}
                {mode==="dictation" && (
                  <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"8px 8px"}}>
                    <div style={{width:"100%",flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",borderRadius:18,background:"rgba(255,255,255,0.15)",border:"2px solid rgba(255,255,255,0.28)",padding:"12px 10px",gap:14}}>
                      <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:10,color:"rgba(255,255,255,0.55)",letterSpacing:2,textTransform:"uppercase"}}>🎤 Dictation Sentence</div>
                      {dictRev[g.key]
                        ?<span style={{fontFamily:"'Fredoka One',cursive",fontSize:uiMode==="board"?24:21,color:"white",textAlign:"center",lineHeight:1.45,animation:calmMode?"none":"popIn 0.35s cubic-bezier(0.34,1.56,0.64,1) forwards"}}>{gd.dictation}</span>
                        :<div style={{display:"flex",flexDirection:"column",gap:9,alignItems:"center",width:"80%"}}>{[90,70,50].map((w,i)=>(<div key={i} style={{width:`${w}%`,height:4,borderRadius:4,background:"rgba(255,255,255,0.18)",animation:calmMode?"none":`shimmer 2s ease ${i*0.3}s infinite`}}/>))}</div>
                      }
                      <div style={{display:"flex",gap:7,flexWrap:"wrap",justifyContent:"center"}}>
                        <IBtn onClick={()=>speak(gd.dictation,{rate:0.9})}>🔊 Read</IBtn>
                        <IBtn onClick={()=>speak(gd.dictation,{rate:0.65})}>🐢 Slow</IBtn>
                        <IBtn onClick={()=>setDictRev(p=>({...p,[g.key]:!p[g.key]}))} col={dictRev[g.key]?"rgba(0,0,0,0.24)":"rgba(255,255,255,0.95)"} fg={dictRev[g.key]?"rgba(255,255,255,0.7)":g.from} border="transparent">
                          {dictRev[g.key]?"🙈 Hide":"✅ Reveal"}
                        </IBtn>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TEST — per-word reveal ── */}
                {mode==="test" && (
                  <div style={{flex:1,display:"flex",flexDirection:"column",padding:"5px 6px",gap:4}}>
                    {gd.words.map((word,idx)=>{
                      const k=`${g.key}_${idx}`;
                      const isRev=!!testRev[k];
                      return (
                        <div key={k} className="wc"
                          onClick={()=>{setTestRev(p=>({...p,[k]:!p[k]}));if(!isRev)setStats(s=>({...s,tests:s.tests+1}));}}
                          style={{flex:1,display:"flex",alignItems:"center",gap:10,borderRadius:13,padding:"0 12px",background:isRev?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.09)",border:`2px solid ${isRev?"rgba(255,255,255,0.45)":"rgba(255,255,255,0.15)"}`,boxShadow:calmMode?"none":isRev?"0 4px 18px rgba(0,0,0,0.3)":"none"}}>
                          <span style={{fontFamily:"'Fredoka One',cursive",fontSize:25,color:g.num,minWidth:30}}>{idx+1}.</span>
                          {isRev
                            ?<div style={{animation:calmMode?"none":"revealRow 0.35s cubic-bezier(0.34,1.56,0.64,1) forwards"}}><HL word={word} hl={gd.hl} size={sizes.wordHL} calm={calmMode}/></div>
                            :<div style={{flex:1,display:"flex",alignItems:"center",gap:8}}>
                               <div style={{flex:1,height:3,borderRadius:3,background:"rgba(255,255,255,0.18)",marginTop:4}}/>
                               <span style={{fontFamily:"'Nunito',sans-serif",fontSize:9,fontWeight:800,color:"rgba(255,255,255,0.25)"}}>tap to reveal</span>
                             </div>
                          }
                          <button className="btn-h" onClick={e=>{e.stopPropagation();speak(word,{rate:0.85});}} style={{padding:"4px 9px",borderRadius:12,border:"2px solid rgba(255,255,255,0.16)",background:"rgba(255,255,255,0.07)",color:"white",fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:10}}>🔊</button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ── BUILD THE WORD ── */}
                {mode==="build" && (
                  <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"8px"}}>
                    <div style={{width:"100%",flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",borderRadius:18,background:"rgba(255,255,255,0.15)",border:"2px solid rgba(255,255,255,0.28)",padding:"12px 10px",gap:10,overflow:"hidden"}}>
                      <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:11,color:"rgba(255,255,255,0.55)",letterSpacing:2,textTransform:"uppercase"}}>Word {wordIdx+1} of 5</div>
                      <div key={`${g.key}-b-${wordIdx}`} style={{animation:calmMode?"none":`${direction==="next"?"slideInRight":"slideInLeft"} 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards`,display:"flex",alignItems:"center",justifyContent:"center",minHeight:70}}>
                        {buildRev[`${g.key}_${wordIdx}`]
                          ?<div style={{animation:calmMode?"none":"popIn 0.35s cubic-bezier(0.34,1.56,0.64,1) forwards"}}><HL word={gd.words[wordIdx]} hl={gd.hl} size={uiMode==="board"?50:44} calm={calmMode}/></div>
                          :<span style={{fontFamily:"'Fredoka One',cursive",fontSize:uiMode==="board"?42:38,color:"white",letterSpacing:2,textAlign:"center"}}>{makeGap(gd.words[wordIdx],gd.hl)}</span>
                        }
                      </div>
                      <div style={{padding:"5px 14px",borderRadius:24,background:"rgba(0,0,0,0.22)",border:"2px dashed rgba(255,255,255,0.22)"}}>
                        <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:12,color:"rgba(255,255,255,0.9)",fontStyle:"italic"}}>🧩 Fill in the missing letters!</span>
                      </div>
                      <div style={{display:"flex",gap:7,flexWrap:"wrap",justifyContent:"center"}}>
                        <IBtn onClick={()=>setBuildRev(p=>({...p,[`${g.key}_${wordIdx}`]:!p[`${g.key}_${wordIdx}`]}))} col={buildRev[`${g.key}_${wordIdx}`]?"rgba(0,0,0,0.24)":"rgba(255,255,255,0.95)"} fg={buildRev[`${g.key}_${wordIdx}`]?"rgba(255,255,255,0.7)":g.from} border="transparent">
                          {buildRev[`${g.key}_${wordIdx}`]?"🙈 Hide":"✅ Reveal"}
                        </IBtn>
                        <IBtn onClick={()=>speak(gd.words[wordIdx],{rate:0.85})}>🔊 Say</IBtn>
                        <IBtn onClick={()=>openInfo(gd.words[wordIdx],g.key)}>ℹ️ Info</IBtn>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── SPOT THE MISTAKE ── */}
                {mode==="spot" && (
                  <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"8px"}}>
                    <div style={{width:"100%",flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",borderRadius:18,background:"rgba(255,255,255,0.15)",border:"2px solid rgba(255,255,255,0.28)",padding:"12px 10px",gap:10,overflow:"hidden"}}>
                      <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:11,color:"rgba(255,255,255,0.55)",letterSpacing:2,textTransform:"uppercase"}}>Word {wordIdx+1} of 5 · Spot the mistake!</div>
                      <div key={`${g.key}-sp-${wordIdx}`} style={{animation:calmMode?"none":`${direction==="next"?"slideInRight":"slideInLeft"} 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards`,display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
                        <span style={{fontFamily:"'Fredoka One',cursive",fontSize:uiMode==="board"?42:38,color:"#FCA5A5",textDecoration:"line-through",textDecorationColor:"#EF4444",textDecorationThickness:3,textAlign:"center"}}>{gd.mistakes[wordIdx]}</span>
                        {spotRev[`${g.key}_${wordIdx}`]&&(
                          <div style={{animation:calmMode?"none":"popIn 0.35s cubic-bezier(0.34,1.56,0.64,1) forwards",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                            <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:12,color:"#86EFAC"}}>✅ Correct spelling:</span>
                            <HL word={gd.words[wordIdx]} hl={gd.hl} size={uiMode==="board"?46:42} calm={calmMode}/>
                          </div>
                        )}
                      </div>
                      <div style={{padding:"5px 12px",borderRadius:24,background:"rgba(0,0,0,0.22)",border:"2px dashed rgba(255,255,255,0.22)"}}>
                        <span style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,fontSize:12,color:"rgba(255,255,255,0.9)",fontStyle:"italic"}}>🔍 Write the correct spelling in your jotter!</span>
                      </div>
                      <div style={{display:"flex",gap:7,flexWrap:"wrap",justifyContent:"center"}}>
                        <IBtn onClick={()=>{const k=`${g.key}_${wordIdx}`;const was=!!spotRev[k];setSpotRev(p=>({...p,[k]:!p[k]}));if(!was)setStats(s=>({...s,mistakesFixed:s.mistakesFixed+1}));}} col={spotRev[`${g.key}_${wordIdx}`]?"rgba(0,0,0,0.24)":"rgba(255,255,255,0.95)"} fg={spotRev[`${g.key}_${wordIdx}`]?"rgba(255,255,255,0.7)":g.from} border="transparent">
                          {spotRev[`${g.key}_${wordIdx}`]?"🙈 Hide":"✅ Reveal"}
                        </IBtn>
                        <IBtn onClick={()=>speak(gd.words[wordIdx],{rate:0.85})}>🔊 Say</IBtn>
                        <IBtn onClick={()=>openInfo(gd.words[wordIdx],g.key)}>ℹ️ Info</IBtn>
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
      <div style={{padding:"3px 12px 8px",display:"flex",alignItems:"center",justifyContent:"center",gap:10,flexShrink:0,borderTop:"1.5px solid rgba(255,255,255,0.07)"}}>
        {mode==="look" && <span style={{fontFamily:"'Nunito',sans-serif",fontSize:10,fontWeight:800,color:"rgba(255,255,255,0.28)"}}>LCWC: tap = cover → check → show again · double tap = word info</span>}
        {(mode==="sentence"||mode==="build"||mode==="spot") && (<>
          <span style={{fontFamily:"'Nunito',sans-serif",fontSize:10,fontWeight:800,color:"rgba(255,255,255,0.28)"}}>
            {mode==="sentence"?"✍️ Use a scaffold stem":mode==="build"?"🧩 Fill the gap then reveal":"🔍 Fix the spelling then reveal"}
          </span>
          <IBtn onClick={goPrev} col="rgba(255,255,255,0.08)" border="rgba(255,255,255,0.16)">◀ Prev</IBtn>
          <span style={{fontFamily:"'Fredoka One',cursive",fontSize:18,color:"white"}}>{wordIdx+1} / 5</span>
          <IBtn onClick={goNext} col="rgba(167,139,250,0.18)" border="rgba(167,139,250,0.45)" fg="#E9D5FF">Next ▶</IBtn>
          <IBtn onClick={randomWord} col="rgba(255,255,255,0.06)">🎲 Random</IBtn>
        </>)}
        {mode==="dictation" && <span style={{fontFamily:"'Nunito',sans-serif",fontSize:10,fontWeight:800,color:"rgba(255,255,255,0.28)"}}>🎤 Use Read or Slow · pupils write in jotters · reveal each group to check</span>}
        {mode==="test" && (<>
          <span style={{fontFamily:"'Nunito',sans-serif",fontSize:10,fontWeight:800,color:"rgba(255,255,255,0.28)"}}>🎤 Say each word · pupils write · tap word rows to reveal one at a time</span>
          <IBtn onClick={()=>{const r={};GROUPS.forEach(grp=>wd[grp.key].words.forEach((_,i)=>{r[`${grp.key}_${i}`]=true;}));setTestRev(r);}}>✅ Reveal All</IBtn>
          <IBtn onClick={()=>setTestRev({})} col="rgba(239,68,68,0.1)" border="rgba(239,68,68,0.35)" fg="#FCA5A5">🔄 Reset</IBtn>
        </>)}
        {mode==="sort" && (<>
          <span style={{fontFamily:"'Nunito',sans-serif",fontSize:10,fontWeight:800,color:"rgba(255,255,255,0.28)"}}>🔀 Tap tiles to reveal group</span>
          <IBtn onClick={()=>{setSortRevealed({});setSortSeed(s=>s+1);}} col="rgba(132,204,22,0.12)" border="rgba(132,204,22,0.45)" fg="#BEF264">🔀 Shuffle</IBtn>
          <IBtn onClick={()=>{const r={};sortTiles.forEach((_,i)=>{r[String(i)]=true;});setSortRevealed(r);}}>✅ Reveal All</IBtn>
          <IBtn onClick={()=>setSortRevealed({})} col="rgba(239,68,68,0.1)" border="rgba(239,68,68,0.35)" fg="#FCA5A5">🔄 Reset</IBtn>
        </>)}
        {mode==="syllables" && <span style={{fontFamily:"'Nunito',sans-serif",fontSize:10,fontWeight:800,color:"rgba(255,255,255,0.28)"}}>👏 Tap a word row for full info · use buttons to speak word or syllables</span>}
      </div>

      {/* ══ SETTINGS MODAL ══ */}
      <Modal open={settingsOpen} onClose={()=>setSettingsOpen(false)} title="⚙️ Settings">
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:12}}>
          {[
            { title:"Display", content:(
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <IBtn onClick={()=>setUiMode("board")} col={uiMode==="board"?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.06)"}>🖥️ Board</IBtn>
                <IBtn onClick={()=>setUiMode("ipad")} col={uiMode==="ipad"?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.06)"}>📱 iPad</IBtn>
                <IBtn onClick={()=>setCalmMode(v=>!v)} col={calmMode?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.06)"}>😌 Calm mode</IBtn>
                <IBtn onClick={()=>setShowImages(v=>!v)} col={showImages?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.06)"}>🖼️ {showImages?"Images on":"Images off"}</IBtn>
              </div>
            )},
            { title:"Accessibility", content:(
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <IBtn onClick={()=>setFontMode("default")} col={fontMode==="default"?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.06)"}>Aa Default</IBtn>
                <IBtn onClick={()=>setFontMode("hyper")} col={fontMode==="hyper"?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.06)"}>Aa Hyperlegible</IBtn>
              </div>
            )},
            { title:"Cover style (Look mode)", content:(
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                {REVEAL_STYLES.map(r=><IBtn key={r.id} onClick={()=>setRevealStyle(r.id)} col={revealStyle===r.id?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.06)"}>{r.label}</IBtn>)}
              </div>
            )},
            { title:"Teacher tools", content:(
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <IBtn onClick={()=>setTeacherMode(v=>!v)} col={teacherMode?"rgba(255,255,255,0.22)":"rgba(255,255,255,0.06)"}>🧑‍🏫 {teacherMode?"Teacher: ON":"Teacher: OFF"}</IBtn>
                <IBtn onClick={prefetchWeekImages} col="rgba(6,182,212,0.15)" border="rgba(6,182,212,0.35)" fg="#A5F3FC">
                  {prefetching?`⬇️ ${prefProg.done}/${prefProg.total}`:"⬇️ Download week images"}
                </IBtn>
                <IBtn onClick={()=>openPrint(week,wd,notes)} col="rgba(255,255,255,0.08)">🖨️ Print / PDF</IBtn>
              </div>
            )},
            { title:"Reset", content:(
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                <IBtn onClick={()=>setStats({sentences:0,mistakesFixed:0,tests:0,sorts:0,claps:0})} col="rgba(239,68,68,0.1)" border="rgba(239,68,68,0.35)" fg="#FCA5A5">🔄 Reset today's counters</IBtn>
                <IBtn onClick={()=>setApprovedImages({})} col="rgba(255,255,255,0.06)">🧹 Clear pinned images</IBtn>
              </div>
            )},
            { title:"Tip", content:(
              <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,color:"rgba(255,255,255,0.72)",fontSize:12,lineHeight:1.4}}>
                Teacher mode adds Pin / Try another on images, and unlocks editable meanings, traps, syllables and sentence stems in Word Info (ℹ️ on any word).
              </div>
            )},
          ].map(({ title, content })=>(
            <div key={title} style={{borderRadius:14,background:"rgba(255,255,255,0.06)",border:"1.5px solid rgba(255,255,255,0.12)",padding:12,display:"flex",flexDirection:"column",gap:10}}>
              <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,color:"white",fontSize:13}}>{title}</div>
              {content}
            </div>
          ))}
        </div>
      </Modal>

      {/* ══ WORD INFO MODAL ══ */}
      <Modal open={infoOpen} onClose={()=>setInfoOpen(false)} title={infoWord?`Word Info: ${infoWord}`:"Word Info"}>
        {infoWord && (()=>{
          const g = GROUPS.find(x=>x.key===infoGroupKey)||GROUPS[0];
          const gd = wd[infoGroupKey||g.key];
          const note = getNote(infoWord);
          const syls = (Array.isArray(note.syllables)&&note.syllables.length)?note.syllables:autoSyllables(infoWord);
          const stems = (note.stems&&note.stems.length?note.stems:defaultStems(infoWord)).slice(0,3);

          const inputStyle = { width:"100%", padding:"9px 10px", borderRadius:12, border:"2px solid rgba(255,255,255,0.14)", background:"rgba(0,0,0,0.2)", color:"white", fontFamily:"inherit", fontWeight:700, fontSize:13 };

          return (
            <div style={{display:"grid",gridTemplateColumns:"minmax(200px,1fr) 2fr",gap:14}}>
              <div style={{display:"flex",flexDirection:"column",gap:10,alignItems:"center"}}>
                {showImages && <WordImage word={infoWord} size={200} teacherMode={teacherMode} calmMode={calmMode} approvedImages={approvedImages} setApprovedImages={setApprovedImages} imageOffsets={imageOffsets} setImageOffsets={setImageOffsets}/>}
                <HL word={infoWord} hl={gd.hl} size={sizes.modalHL} calm={calmMode}/>
                <div style={{display:"flex",gap:8,flexWrap:"wrap",justifyContent:"center"}}>
                  <IBtn onClick={()=>speak(infoWord,{rate:0.85})}>🔊 Word</IBtn>
                  <IBtn onClick={()=>speakSyllables(syls,0.85)}>👏 Syllables</IBtn>
                </div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap",justifyContent:"center"}}>
                  <Pill>🔤 {gd.pattern}</Pill>
                  <Pill>👏 {syls.join("-")}</Pill>
                </div>
              </div>

              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {[
                  {
                    title:"Meaning",
                    content: teacherMode
                      ? <>
                          <input value={note.meaning||""} onChange={e=>setNote(infoWord,{meaning:e.target.value})} placeholder="Child-friendly meaning (one line)" style={inputStyle}/>
                          <div style={{display:"flex",gap:8,marginTop:6}}>
                            <input value={note.synonym||""} onChange={e=>setNote(infoWord,{synonym:e.target.value})} placeholder="Synonym (optional)" style={{...inputStyle,flex:1}}/>
                            <input value={note.phrase||""} onChange={e=>setNote(infoWord,{phrase:e.target.value})} placeholder="Phrase (optional)" style={{...inputStyle,flex:1}}/>
                          </div>
                        </>
                      : <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,color:"rgba(255,255,255,0.82)",fontSize:13,lineHeight:1.4}}>
                          {note.meaning?`💡 ${note.meaning}`:"(No meaning added yet)"}
                          {note.synonym&&<div style={{marginTop:5}}>🔁 Synonym: {note.synonym}</div>}
                          {note.phrase&&<div style={{marginTop:5}}>📝 Phrase: {note.phrase}</div>}
                        </div>
                  },
                  {
                    title:"Trap / Tip",
                    content: teacherMode
                      ? <input value={note.trap||""} onChange={e=>setNote(infoWord,{trap:e.target.value})} placeholder="Common spelling trap or tip" style={inputStyle}/>
                      : <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:800,color:"rgba(255,255,255,0.82)",fontSize:13}}>{note.trap?`⚠️ ${note.trap}`:"(No trap tip added yet)"}</div>
                  },
                  {
                    title:"Syllables",
                    content: teacherMode
                      ? <input value={syls.join("-")} onChange={e=>setNote(infoWord,{syllables:e.target.value.split("-").map(x=>x.trim()).filter(Boolean)})} placeholder="e.g. ad-ven-ture" style={inputStyle}/>
                      : <div style={{fontFamily:"'Fredoka One',cursive",fontSize:22,color:"white"}}>{syls.join(" - ")}</div>
                  },
                  {
                    title:"Sentence stems",
                    content: teacherMode
                      ? <textarea value={stems.join("\n")} onChange={e=>setNote(infoWord,{stems:e.target.value.split("\n").map(x=>x.trim()).filter(Boolean)})} rows={4} placeholder="One stem per line" style={{...inputStyle,resize:"vertical"}}/>
                      : <div style={{display:"flex",flexDirection:"column",gap:6}}>{stems.map((s,i)=>(<div key={i} style={{padding:"6px 10px",borderRadius:10,background:"rgba(255,255,255,0.08)",fontFamily:"'Nunito',sans-serif",fontWeight:800,fontSize:12,color:"rgba(255,255,255,0.88)"}}>✍️ {s}</div>))}</div>
                  },
                ].map(({title,content})=>(
                  <div key={title} style={{borderRadius:14,background:"rgba(255,255,255,0.06)",border:"1.5px solid rgba(255,255,255,0.12)",padding:12,display:"flex",flexDirection:"column",gap:8}}>
                    <div style={{fontFamily:"'Nunito',sans-serif",fontWeight:900,color:"white",fontSize:12}}>{title}</div>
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
