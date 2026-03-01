import { useState, useEffect, useCallback, useRef } from "react";

const DEFAULT_FIND_IT_FAST = {
  round_types: ["Noun", "Verb", "Describing word", "Connective", "Fact"],
  texts: [
    {
      id: "t1", title: "The Red Kite",
      body: "The red kite soared gracefully above the misty Scottish hills. It swooped and dived, searching carefully for food below. Red kites are magnificent birds of prey because they have a distinctive forked tail. However, they almost disappeared from Scotland. Fortunately, they were reintroduced and their numbers are slowly growing.",
      targets: {
        Noun: ["kite","hills","food","birds","prey","tail","Scotland","numbers"],
        Verb: ["soared","swooped","dived","searching","disappeared","reintroduced","growing"],
        "Describing word": ["red","gracefully","misty","Scottish","carefully","magnificent","distinctive","forked","slowly"],
        Connective: ["because","However","Fortunately","and"],
        Fact: ["red kites are birds of prey","they have a forked tail","they were reintroduced to Scotland"]
      }
    },
    {
      id: "t2", title: "Loch Ness",
      body: "Loch Ness is a deep, dark lake in the Scottish Highlands. It contains more water than all the lakes in England and Wales combined. Many tourists visit every year because they hope to spot the famous Nessie monster. Although no one has found proof, the legend continues to fascinate people worldwide.",
      targets: {
        Noun: ["Loch","lake","Highlands","water","lakes","tourists","monster","proof","legend","people"],
        Verb: ["contains","visit","hope","spot","found","continues","fascinate"],
        "Describing word": ["deep","dark","Scottish","famous","worldwide"],
        Connective: ["because","Although","and"],
        Fact: ["Loch Ness is in the Scottish Highlands","it contains more water than English and Welsh lakes combined"]
      }
    },
    {
      id: "t3", title: "Recycling Matters",
      body: "Every day, families throw away huge amounts of rubbish. If we recycle paper, plastic and glass, we can protect our planet. Recycling saves energy because it uses fewer raw materials. Moreover, it reduces the amount of waste sent to landfill. Small actions can make a big difference when everyone joins in.",
      targets: {
        Noun: ["families","amounts","rubbish","paper","plastic","glass","planet","energy","materials","waste","landfill","actions","difference"],
        Verb: ["throw","recycle","protect","saves","uses","reduces","sent","make","joins"],
        "Describing word": ["huge","raw","big","Small"],
        Connective: ["If","because","Moreover","when"],
        Fact: ["recycling saves energy","it reduces waste to landfill"]
      }
    }
  ]
};

const DEFAULT_FEELINGS = {
  scenarios: [
    { id:"s1", title:"Left Out at Lunch", text:"Your friends started a new game at lunch but didn't ask you to join. You're standing alone on the playground.", suggested_levels:[3,4], good_strategy_ids:["str1","str3"] },
    { id:"s2", title:"The Tricky Test", text:"You've studied hard but when you see the maths test, your mind goes blank and you can't remember anything.", suggested_levels:[3,4,5], good_strategy_ids:["str2","str4"] },
    { id:"s3", title:"Argument with a Friend", text:"You and your best friend had a big argument. Now they're not speaking to you and you don't know what to do.", suggested_levels:[3,4], good_strategy_ids:["str1","str3","str5"] },
    { id:"s4", title:"Something Exciting!", text:"You've just found out you're going on a school trip to Dynamic Earth next week. You can hardly wait!", suggested_levels:[1,2], good_strategy_ids:["str5"] },
    { id:"s5", title:"Nervous Performance", text:"You have to read your story aloud in front of the whole school at assembly tomorrow.", suggested_levels:[3,4], good_strategy_ids:["str2","str4"] }
  ],
  strategies: [
    { id:"str1", label:"Talk to Someone", emoji:"💬", steps:["Find a trusted person (friend, teacher, parent)","Tell them how you're feeling","Listen to their advice","Say thank you for listening"] },
    { id:"str2", label:"Breathe & Calm", emoji:"🌬️", steps:["Breathe in slowly for 4 counts","Hold for 4 counts","Breathe out for 4 counts","Repeat 3 times until calm"] },
    { id:"str3", label:"Take a Break", emoji:"☕", steps:["Move away from the situation","Do something you enjoy for a few minutes","Think about what happened calmly","Decide what to do next"] },
    { id:"str4", label:"Positive Self-Talk", emoji:"⭐", steps:["Notice your negative thought","Challenge it — is it really true?","Replace it with something kinder","Remind yourself of your strengths"] },
    { id:"str5", label:"Write or Draw", emoji:"✏️", steps:["Get a piece of paper","Write or draw how you feel","You don't have to show anyone","Notice how you feel after"] }
  ],
  friend_stems: {
    support: ["I can see you're feeling… and that's okay.","It sounds really hard. I'm here for you.","You don't have to go through this alone."],
    core: ["When this happens to me, I try to…","Have you thought about talking to…?","One thing that might help is…"],
    challenge: ["I wonder if there's another way to look at this…","What do you think might happen if you tried…?","Could you look at it from their point of view?"]
  }
};

const KEYS = { fif:"p4_find_it_fast_v1", feels:"p4_feelings_thermometer_v1" };
function loadPack(key, def) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; } }
function savePack(key, data) { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} }

// Colour per round type
const ROUND_COLORS = {
  "Noun":           { bg:"#fde68a", text:"#92400e", border:"#f59e0b" },
  "Verb":           { bg:"#bbf7d0", text:"#14532d", border:"#22c55e" },
  "Describing word":{ bg:"#ddd6fe", text:"#3b0764", border:"#a855f7" },
  "Connective":     { bg:"#fed7aa", text:"#7c2d12", border:"#f97316" },
  "Fact":           { bg:"#bfdbfe", text:"#1e3a8a", border:"#3b82f6" },
};
const DEFAULT_ROUND_COLOR = { bg:"#e2e8f0", text:"#1e293b", border:"#94a3b8" };

const inputStyle = { background:"#0f172a", border:"1px solid #334155", borderRadius:8, color:"white", padding:"0.5rem 0.75rem", width:"100%", fontSize:"0.9rem", boxSizing:"border-box" };

function btn(bg, extra = {}) {
  return { background:bg, border:"none", color:"white", padding:"0.4rem 0.9rem", borderRadius:9999, cursor:"pointer", fontWeight:700, fontSize:"0.82rem", fontFamily:"inherit", ...extra };
}

function Toggle({ on, onToggle, color }) {
  return (
    <div onClick={onToggle} style={{ width:36, height:20, borderRadius:10, background:on?color:"#475569", cursor:"pointer", position:"relative", transition:"background 0.3s", flexShrink:0 }}>
      <div style={{ position:"absolute", top:2, left:on?18:2, width:16, height:16, borderRadius:"50%", background:"white", transition:"left 0.3s" }} />
    </div>
  );
}

function Confetti({ active }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!active || !ref.current) return;
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const pieces = Array.from({length:120}, () => ({ x:Math.random()*canvas.width, y:Math.random()*-canvas.height, r:Math.random()*7+3, d:Math.random()*3+1, color:`hsl(${Math.random()*360},80%,60%)`, tilt:Math.random()*10-5 }));
    let frame;
    const draw = () => {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      pieces.forEach(p => { ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fillStyle=p.color; ctx.fill(); p.y+=p.d; p.x+=Math.sin(p.tilt)*0.5; if(p.y>canvas.height){p.y=-10;p.x=Math.random()*canvas.width;} });
      frame = requestAnimationFrame(draw);
    };
    draw();
    const t = setTimeout(() => cancelAnimationFrame(frame), 4000);
    return () => { cancelAnimationFrame(frame); clearTimeout(t); };
  }, [active]);
  if (!active) return null;
  return <canvas ref={ref} style={{ position:"fixed", top:0, left:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:9999 }} />;
}

function BreathingOverlay({ onClose }) {
  const [phase, setPhase] = useState("in");
  const [count, setCount] = useState(4);
  useEffect(() => {
    const seq = [{ph:"in",secs:4},{ph:"hold",secs:4},{ph:"out",secs:4}];
    let idx=0, timer;
    const next = () => {
      const s = seq[idx%3]; setPhase(s.ph); setCount(s.secs); let c=s.secs;
      timer = setInterval(() => { c--; setCount(c); if(c<=0){clearInterval(timer); idx++; if(idx>=9){onClose();}else next();} }, 1000);
    };
    next(); return () => clearInterval(timer);
  }, []);
  const labels = { in:"Breathe In 🌬️", hold:"Hold... 🤫", out:"Breathe Out 😌" };
  const big = phase !== "out";
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(15,23,42,0.93)", zIndex:500, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:"2rem" }}>
      <p style={{ color:"#a5f3fc", fontSize:"1.5rem", fontWeight:700 }}>{labels[phase]}</p>
      <div style={{ width:160, height:160, borderRadius:"50%", background:"radial-gradient(circle, #67e8f9, #0e7490)", boxShadow:"0 0 60px #67e8f9aa", display:"flex", alignItems:"center", justifyContent:"center", transform:big?"scale(1.5)":"scale(1)", transition:"transform 1s ease-in-out" }}>
        <span style={{ fontSize:"3rem", color:"white", fontWeight:700 }}>{count}</span>
      </div>
      <p style={{ color:"#94a3b8" }}>Close your eyes and follow along…</p>
      <button onClick={onClose} style={btn("#334155", { padding:"0.6rem 1.5rem" })}>Skip</button>
    </div>
  );
}

// ── COUNTDOWN CLOCK ───────────────────────────────────────────────────────────
const TIMER_PRESETS = [30, 60, 90, 120];

function CountdownClock({ calmMode }) {
  const [duration, setDuration] = useState(60);
  const [timeLeft, setTimeLeft] = useState(60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) { clearInterval(intervalRef.current); setRunning(false); return 0; }
          return t - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const reset = (d) => { const v = d ?? duration; setDuration(v); setTimeLeft(v); setRunning(false); };
  const pct = timeLeft / duration;
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const urgent = timeLeft <= 10 && timeLeft > 0;
  const done = timeLeft === 0;

  // Arc math
  const R = 44, cx = 50, cy = 50;
  const circumference = 2 * Math.PI * R;
  const dash = circumference * pct;

  const arcColor = done ? "#ef4444" : urgent ? "#f97316" : pct > 0.5 ? "#22c55e" : "#eab308";

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:"0.4rem", background:"rgba(0,0,0,0.3)", borderRadius:18, padding:"0.75rem 1rem", minWidth:140 }}>
      {/* SVG clock face */}
      <div style={{ position:"relative", width:100, height:100 }}>
        <svg width="100" height="100" style={{ transform:"rotate(-90deg)" }}>
          <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
          <circle cx={cx} cy={cy} r={R} fill="none" stroke={arcColor}
            strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference}`}
            style={{ transition: calmMode ? "none" : "stroke-dasharray 0.9s linear, stroke 0.4s" }} />
        </svg>
        <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column" }}>
          <span style={{ fontSize:done?"1rem":"1.5rem", fontWeight:800, color: done?"#ef4444": urgent?"#fb923c":"white", fontFamily:"inherit", animation: urgent&&!calmMode?"pulse 0.5s infinite alternate":"none" }}>
            {done ? "⏰" : `${mins}:${secs.toString().padStart(2,"0")}`}
          </span>
        </div>
      </div>
      {/* Controls */}
      <div style={{ display:"flex", gap:"0.3rem" }}>
        <button onClick={()=>setRunning(v=>!v)} style={btn(running?"#dc2626":"#059669",{fontSize:"0.8rem",padding:"0.3rem 0.7rem"})}>
          {running ? "⏸ Pause" : done ? "↺ Done" : "▶ Start"}
        </button>
        <button onClick={()=>reset()} style={btn("#475569",{fontSize:"0.8rem",padding:"0.3rem 0.5rem"})}>↺</button>
      </div>
      {/* Presets */}
      <div style={{ display:"flex", gap:"0.25rem", flexWrap:"wrap", justifyContent:"center" }}>
        {TIMER_PRESETS.map(p => (
          <button key={p} onClick={()=>reset(p)} style={btn(duration===p?"#6366f1":"#334155",{fontSize:"0.72rem",padding:"0.2rem 0.45rem"})}>
            {p < 60 ? `${p}s` : `${p/60}m`}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── APP ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("home");
  const [calmMode, setCalmMode] = useState(false);
  const [confettiOn, setConfettiOn] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);
  const fire = useCallback(() => { if(confettiOn){setConfettiActive(true); setTimeout(()=>setConfettiActive(false),4200);} }, [confettiOn]);

  return (
    <div style={{ height:"100vh", overflow:"hidden", background:"linear-gradient(135deg,#1e1b4b,#312e81,#1e3a5f)", fontFamily:"'Comic Sans MS', 'Chalkboard SE', 'Comic Neue', cursive", color:"white", display:"flex", flexDirection:"column" }}>
      <style>{`@keyframes pulse{from{opacity:1}to{opacity:0.4}}`}</style>
      <Confetti active={confettiActive} />
      {/* Toolbar */}
      <div style={{ display:"flex", alignItems:"center", gap:"0.6rem", padding:"0.55rem 1rem", background:"rgba(0,0,0,0.3)", flexShrink:0, flexWrap:"wrap" }}>
        {screen!=="home" && <button onClick={()=>setScreen("home")} style={btn("#475569")}>← Back</button>}
        <span style={{ fontWeight:800, fontSize:"1rem", flex:1 }}>✨ Quick Classroom Games</span>
        <label style={{ display:"flex", alignItems:"center", gap:"0.35rem", fontSize:"0.8rem", cursor:"pointer" }}>
          <Toggle on={calmMode} onToggle={()=>setCalmMode(v=>!v)} color="#38bdf8" /> 🧘 Calm
        </label>
        <label style={{ display:"flex", alignItems:"center", gap:"0.35rem", fontSize:"0.8rem", cursor:"pointer" }}>
          <Toggle on={confettiOn} onToggle={()=>setConfettiOn(v=>!v)} color="#f472b6" /> 🎉 Confetti
        </label>
      </div>
      <div style={{ flex:1, overflow:"hidden" }}>
        {screen==="home" && <HomePage setScreen={setScreen} />}
        {screen==="fif" && <FindItFast calmMode={calmMode} fireConfetti={fire} />}
        {screen==="feels" && <FeelingsThermometer calmMode={calmMode} fireConfetti={fire} />}
      </div>
    </div>
  );
}

function HomePage({ setScreen }) {
  const cards = [
    { id:"fif", emoji:"🔍", title:"Find It Fast", desc:"Spot nouns, verbs, connectives and more. Tap to highlight!", grad:"linear-gradient(135deg,#6366f1,#8b5cf6)" },
    { id:"feels", emoji:"🌡️", title:"Feelings Thermometer", desc:"Explore emotions and coping strategies through scenarios.", grad:"linear-gradient(135deg,#f43f5e,#fb923c)" }
  ];
  return (
    <div style={{ height:"100%", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"2rem", gap:"2rem" }}>
      <h1 style={{ fontSize:"clamp(1.6rem,4vw,2.8rem)", fontWeight:800, margin:0 }}>Choose a Game! 🎮</h1>
      <p style={{ color:"#94a3b8", margin:0, fontSize:"1.1rem" }}>P4a · Whole-class activities</p>
      <div style={{ display:"flex", gap:"1.5rem", flexWrap:"wrap", justifyContent:"center", width:"100%", maxWidth:820 }}>
        {cards.map(c => (
          <div key={c.id} onClick={()=>setScreen(c.id)}
            style={{ background:c.grad, borderRadius:24, padding:"2.5rem 2rem", cursor:"pointer", flex:"1 1 280px", maxWidth:360, boxShadow:"0 8px 32px rgba(0,0,0,0.4)", transition:"transform 0.2s,box-shadow 0.2s" }}
            onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-6px)";e.currentTarget.style.boxShadow="0 16px 48px rgba(0,0,0,0.5)";}}
            onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="0 8px 32px rgba(0,0,0,0.4)";}}>
            <div style={{ fontSize:"3.5rem" }}>{c.emoji}</div>
            <h2 style={{ margin:"0.5rem 0 0.5rem", fontSize:"1.7rem", fontWeight:800 }}>{c.title}</h2>
            <p style={{ margin:0, opacity:0.88, lineHeight:1.5, fontSize:"1.05rem" }}>{c.desc}</p>
            <div style={{ marginTop:"1.5rem", display:"inline-block", background:"rgba(255,255,255,0.2)", borderRadius:9999, padding:"0.5rem 1.25rem", fontWeight:700 }}>Play →</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── FIND IT FAST ──────────────────────────────────────────────────────────────
function FindItFast({ calmMode, fireConfetti }) {
  const [pack, setPack] = useState(()=>loadPack(KEYS.fif, DEFAULT_FIND_IT_FAST));
  const [textIdx, setTextIdx] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [highlights, setHighlights] = useState({}); // word -> roundType
  const [revealed, setRevealed] = useState(false);
  const [checkResult, setCheckResult] = useState(null);
  const [superSimple, setSuperSimple] = useState(false);
  const [favs, setFavs] = useState(()=>{try{return JSON.parse(localStorage.getItem("fif_favs")||"[]");}catch{return [];}});
  const [favOnly, setFavOnly] = useState(false);
  const [showEditor, setShowEditor] = useState(false);

  const allRounds = superSimple ? ["Noun","Verb","Connective"] : pack.round_types;
  const currentRound = allRounds[roundIdx % allRounds.length];
  const rc = ROUND_COLORS[currentRound] || DEFAULT_ROUND_COLOR;
  const visibleTexts = favOnly ? pack.texts.filter(t=>favs.includes(t.id)) : pack.texts;
  const text = visibleTexts[textIdx % Math.max(1,visibleTexts.length)] || pack.texts[0];
  const targets = text?.targets?.[currentRound] || [];

  const saveFavs = f => { setFavs(f); localStorage.setItem("fif_favs", JSON.stringify(f)); };
  const toggleFav = () => saveFavs(favs.includes(text.id) ? favs.filter(x=>x!==text.id) : [...favs, text.id]);

  const words = text?.body?.split(/(\s+)/) || [];
  const toggleWord = w => {
    const clean = w.replace(/[^a-zA-Z''-]/g,"").toLowerCase();
    if(!clean) return;
    const next = { ...highlights };
    if (next[clean]) { delete next[clean]; } else { next[clean] = currentRound; }
    setHighlights(next); setCheckResult(null);
  };

  const doCheck = () => {
    const tLower = targets.map(t=>t.toLowerCase().replace(/[^a-zA-Z' -]/g,""));
    const hArr = Object.keys(highlights);
    const correct = hArr.filter(h=>tLower.some(t=>t.includes(h)||h.includes(t)));
    const missed = tLower.filter(t=>!hArr.some(h=>t.includes(h)||h.includes(t)));
    const extra = hArr.filter(h=>!tLower.some(t=>t.includes(h)||h.includes(t)));
    setCheckResult({correct:correct.length, missed, extra});
    if(missed.length===0&&extra.length===0) fireConfetti();
  };

  const nextText = () => { setTextIdx(i=>(i+1)%visibleTexts.length); setHighlights({}); setCheckResult(null); setRevealed(false); };
  const randText = () => { setTextIdx(Math.floor(Math.random()*visibleTexts.length)); setHighlights({}); setCheckResult(null); setRevealed(false); };
  const nextRound = () => { setRoundIdx(i=>(i+1)%allRounds.length); setCheckResult(null); };

  return (
    <div style={{ height:"100%", display:"flex", flexDirection:"column", padding:"0.65rem 0.9rem", gap:"0.5rem" }}>
      {showEditor && <FifEditor pack={pack} onSave={p=>{setPack(p);savePack(KEYS.fif,p);setShowEditor(false);}} onClose={()=>setShowEditor(false)} onReset={()=>{savePack(KEYS.fif,DEFAULT_FIND_IT_FAST);setPack(DEFAULT_FIND_IT_FAST);setShowEditor(false);}} />}

      {/* Controls */}
      <div style={{ display:"flex", gap:"0.4rem", flexWrap:"wrap", alignItems:"center", flexShrink:0 }}>
        <button onClick={nextText} style={btn("#4f46e5")}>Next Text</button>
        <button onClick={randText} style={btn("#7c3aed")}>🎲 Random</button>
        <button onClick={()=>{setHighlights({});setCheckResult(null);}} style={btn("#475569")}>Clear</button>
        <button onClick={doCheck} style={btn("#059669")}>✔ Check</button>
        <button onClick={()=>setRevealed(v=>!v)} style={btn(revealed?"#b45309":"#92400e")}>{revealed?"Hide":"Reveal"} Answers</button>
        <button onClick={toggleFav} style={btn(favs.includes(text?.id)?"#b45309":"#334155")}>{favs.includes(text?.id)?"★":"☆"}</button>
        <button onClick={()=>setFavOnly(v=>!v)} style={btn(favOnly?"#b45309":"#334155")}>Favs {favOnly?"ON":"OFF"}</button>
        <label style={{ display:"flex", alignItems:"center", gap:"0.35rem", fontSize:"0.8rem", cursor:"pointer" }}>
          <Toggle on={superSimple} onToggle={()=>setSuperSimple(v=>!v)} color="#6366f1" /> Simple
        </label>
        <button onClick={()=>setShowEditor(true)} style={btn("#334155",{marginLeft:"auto"})}>✏️ Edit</button>
      </div>

      {/* Round pills */}
      <div style={{ display:"flex", gap:"0.5rem", flexWrap:"wrap", flexShrink:0, alignItems:"center" }}>
        <span style={{ fontSize:"0.82rem", color:"#94a3b8", fontWeight:700 }}>Find the:</span>
        {allRounds.map((r,i)=>{
          const rc2 = ROUND_COLORS[r] || DEFAULT_ROUND_COLOR;
          const active = i===roundIdx%allRounds.length;
          return (
            <div key={r} onClick={()=>{setRoundIdx(i); setCheckResult(null);}}
              style={{ padding:"0.3rem 0.9rem", borderRadius:9999, cursor:"pointer", fontWeight:800, fontSize:"0.9rem",
                background: active ? rc2.bg : "rgba(255,255,255,0.1)",
                color: active ? rc2.text : "white",
                border: `2px solid ${active ? rc2.border : "transparent"}`,
                boxShadow: active ? `0 0 12px ${rc2.border}88` : "none",
                transition:"all 0.2s" }}>
              {r}
            </div>
          );
        })}
      </div>

      {/* Colour legend */}
      <div style={{ display:"flex", gap:"0.5rem", flexWrap:"wrap", flexShrink:0, alignItems:"center" }}>
        <span style={{ fontSize:"0.75rem", color:"#94a3b8" }}>Highlighted:</span>
        {Object.entries(ROUND_COLORS).map(([name, c]) => (
          <span key={name} style={{ fontSize:"0.72rem", background:c.bg, color:c.text, borderRadius:6, padding:"0.15rem 0.5rem", fontWeight:700, border:`1.5px solid ${c.border}` }}>{name}</span>
        ))}
      </div>

      {/* Main area */}
      <div style={{ flex:1, display:"flex", gap:"0.75rem", overflow:"hidden", minHeight:0 }}>
        {/* Text card */}
        <div style={{ flex:1, background:"rgba(255,255,255,0.07)", borderRadius:18, padding:"1.1rem 1.4rem", overflow:"auto" }}>
          <h2 style={{ margin:"0 0 0.8rem", fontSize:"clamp(1.2rem,2.5vw,1.6rem)", fontWeight:800 }}>{text?.title}</h2>
          <div style={{ fontSize:"clamp(1.15rem,2.5vw,1.5rem)", lineHeight:2.3 }}>
            {words.map((w,i)=>{
              const clean = w.replace(/[^a-zA-Z''-]/g,"").toLowerCase();
              const hlRound = clean && highlights[clean];
              const hc = hlRound ? (ROUND_COLORS[hlRound] || DEFAULT_ROUND_COLOR) : null;
              const isTarget = revealed && targets.some(t => t.toLowerCase().includes(clean) || clean.includes(t.toLowerCase().replace(/[^a-zA-Z' -]/g,"")));
              return (
                <span key={i} onClick={()=>toggleWord(w)}
                  style={{
                    background: hlRound ? hc.bg : isTarget ? "rgba(255,255,255,0.15)" : "transparent",
                    color: hlRound ? hc.text : "white",
                    borderRadius: 7,
                    padding: clean ? "0.1rem 0.25rem" : 0,
                    cursor: clean ? "pointer" : "default",
                    transition: calmMode ? "none" : "background 0.15s",
                    fontWeight: hlRound ? 800 : 400,
                    border: hlRound ? `2px solid ${hc.border}` : isTarget ? "2px dashed rgba(255,255,255,0.4)" : "2px solid transparent",
                    display:"inline",
                    userSelect:"none"
                  }}>
                  {w}
                </span>
              );
            })}
          </div>
        </div>

        {/* Sidebar: clock + results + answers */}
        <div style={{ width:170, display:"flex", flexDirection:"column", gap:"0.6rem", overflow:"auto", flexShrink:0 }}>
          <CountdownClock calmMode={calmMode} />

          {checkResult && (
            <div style={{ background:"rgba(0,0,0,0.4)", borderRadius:14, padding:"0.85rem", fontSize:"0.88rem" }}>
              <div style={{ color:"#34d399", fontWeight:700 }}>✔ Correct: {checkResult.correct}</div>
              {checkResult.missed.length>0 && <div style={{ color:"#f87171", marginTop:"0.4rem" }}>Missed:<br/>{checkResult.missed.join(", ")}</div>}
              {checkResult.extra.length>0 && <div style={{ color:"#fbbf24", marginTop:"0.4rem" }}>Extra:<br/>{checkResult.extra.join(", ")}</div>}
              {checkResult.missed.length===0&&checkResult.extra.length===0 && <div style={{ color:"#fde047", fontWeight:800, marginTop:"0.4rem" }}>🌟 Perfect!</div>}
            </div>
          )}

          {revealed && (
            <div style={{ background:"rgba(0,0,0,0.35)", borderRadius:14, padding:"0.85rem", flex:1, overflow:"auto" }}>
              <div style={{ fontWeight:800, marginBottom:"0.4rem", color: rc.bg, fontSize:"0.85rem" }}>Answers — {currentRound}</div>
              {targets.map((t,i)=>(
                <div key={i} style={{ fontSize:"0.82rem", padding:"0.2rem 0.4rem", marginBottom:"0.2rem", borderRadius:6, background:rc.bg, color:rc.text, fontWeight:700 }}>{t}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FifEditor({ pack, onSave, onClose, onReset }) {
  const [local, setLocal] = useState(JSON.parse(JSON.stringify(pack)));
  const [selIdx, setSelIdx] = useState(0);
  const text = local.texts[selIdx];
  const update = (f,v) => { const t=[...local.texts]; t[selIdx]={...t[selIdx],[f]:v}; setLocal({...local,texts:t}); };
  const updateTarget = (key,v) => { const t=[...local.texts]; t[selIdx]={...t[selIdx],targets:{...t[selIdx].targets,[key]:v.split(",").map(s=>s.trim())}}; setLocal({...local,texts:t}); };
  const addText = () => { const id="t"+Date.now(); const blank={id,title:"New Text",body:"Type your text here.",targets:{Noun:[],Verb:[],["Describing word"]:[],Connective:[],Fact:[]}}; setLocal({...local,texts:[...local.texts,blank]}); setSelIdx(local.texts.length); };
  const delText = () => { if(local.texts.length<=1) return; const t=local.texts.filter((_,i)=>i!==selIdx); setLocal({...local,texts:t}); setSelIdx(Math.max(0,selIdx-1)); };
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.82)", zIndex:400, display:"flex", alignItems:"center", justifyContent:"center", padding:"1rem" }}>
      <div style={{ background:"#1e293b", borderRadius:20, width:"100%", maxWidth:680, maxHeight:"90vh", overflow:"auto", padding:"1.25rem", color:"white", fontFamily:"inherit" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"0.9rem" }}>
          <h2 style={{ margin:0 }}>✏️ Edit Find It Fast</h2>
          <div style={{ display:"flex", gap:"0.4rem" }}>
            <button onClick={onReset} style={btn("#7f1d1d")}>Reset</button>
            <button onClick={onClose} style={btn("#475569")}>Cancel</button>
            <button onClick={()=>onSave(local)} style={btn("#059669")}>Save</button>
          </div>
        </div>
        <div style={{ display:"flex", gap:"0.4rem", flexWrap:"wrap", marginBottom:"0.9rem" }}>
          {local.texts.map((t,i)=><button key={t.id} onClick={()=>setSelIdx(i)} style={btn(i===selIdx?"#4f46e5":"#334155")}>{t.title}</button>)}
          <button onClick={addText} style={btn("#059669")}>+ Add</button>
          <button onClick={delText} style={btn("#991b1b")}>🗑</button>
        </div>
        {text && <>
          <label style={{ display:"block", marginBottom:"0.2rem", fontSize:"0.82rem", color:"#94a3b8" }}>Title</label>
          <input value={text.title} onChange={e=>update("title",e.target.value)} style={inputStyle} />
          <label style={{ display:"block", margin:"0.6rem 0 0.2rem", fontSize:"0.82rem", color:"#94a3b8" }}>Body text</label>
          <textarea value={text.body} onChange={e=>update("body",e.target.value)} rows={4} style={{...inputStyle,resize:"vertical"}} />
          {["Noun","Verb","Describing word","Connective","Fact"].map(k=>(
            <div key={k}>
              <label style={{ display:"block", margin:"0.45rem 0 0.15rem", fontSize:"0.78rem", color:"#94a3b8" }}>{k}s (comma-separated)</label>
              <input value={(text.targets?.[k]||[]).join(", ")} onChange={e=>updateTarget(k,e.target.value)} style={inputStyle} />
            </div>
          ))}
        </>}
      </div>
    </div>
  );
}

// ── FEELINGS THERMOMETER ──────────────────────────────────────────────────────
const LEVEL_COLORS = ["","#22c55e","#84cc16","#eab308","#f97316","#ef4444"];
const LEVEL_EMOJIS = ["","😊","😐","😟","😢","😰"];
const LEVEL_LABELS = ["","Really good","Okay","A bit upset","Quite upset","Very upset"];
const STRAT_GRADS = ["linear-gradient(135deg,#3b82f6,#1d4ed8)","linear-gradient(135deg,#14b8a6,#0f766e)","linear-gradient(135deg,#f59e0b,#b45309)","linear-gradient(135deg,#a855f7,#7e22ce)","linear-gradient(135deg,#ec4899,#be185d)"];

function FeelingsThermometer({ calmMode, fireConfetti }) {
  const [pack, setPack] = useState(()=>loadPack(KEYS.feels, DEFAULT_FEELINGS));
  const [scIdx, setScIdx] = useState(0);
  const [step, setStep] = useState(1);
  const [level, setLevel] = useState(null);
  const [stratId, setStratId] = useState(null);
  const [expandedStrat, setExpandedStrat] = useState(null);
  const [stemTab, setStemTab] = useState("core");
  const [bestSentence, setBestSentence] = useState("");
  const [savedSentence, setSavedSentence] = useState("");
  const [revealLevels, setRevealLevels] = useState(false);
  const [revealStrats, setRevealStrats] = useState(false);
  const [showBreathing, setShowBreathing] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [favs, setFavs] = useState(()=>{try{return JSON.parse(localStorage.getItem("feels_favs")||"[]");}catch{return [];}});

  const scenario = pack.scenarios[scIdx];
  const steps = ["📖 Scenario","🌡️ Feeling","🛟 Strategy","💬 Support"];
  const prog = ((step-1)/3)*100;

  const resetRound = () => { setStep(1); setLevel(null); setStratId(null); setExpandedStrat(null); setBestSentence(""); setSavedSentence(""); setRevealLevels(false); setRevealStrats(false); };
  const nextSc = () => { setScIdx(i=>(i+1)%pack.scenarios.length); resetRound(); };
  const randSc = () => { setScIdx(Math.floor(Math.random()*pack.scenarios.length)); resetRound(); };
  const toggleFav = () => { const f=favs.includes(scenario.id)?favs.filter(x=>x!==scenario.id):[...favs,scenario.id]; setFavs(f); localStorage.setItem("feels_favs",JSON.stringify(f)); };

  return (
    <div style={{ height:"100%", display:"flex", flexDirection:"column", padding:"0.65rem 0.9rem", gap:"0.45rem", overflow:"hidden" }}>
      {showBreathing && <BreathingOverlay onClose={()=>setShowBreathing(false)} />}
      {showEditor && <FeelsEditor pack={pack} onSave={p=>{setPack(p);savePack(KEYS.feels,p);setShowEditor(false);}} onClose={()=>setShowEditor(false)} onReset={()=>{savePack(KEYS.feels,DEFAULT_FEELINGS);setPack(DEFAULT_FEELINGS);setShowEditor(false);}} />}

      <div style={{ display:"flex", gap:"0.4rem", flexWrap:"wrap", alignItems:"center", flexShrink:0 }}>
        <button onClick={nextSc} style={btn("#4f46e5")}>Next Scenario</button>
        <button onClick={randSc} style={btn("#7c3aed")}>🎲 Random</button>
        <button onClick={resetRound} style={btn("#475569")}>↺ Reset</button>
        <button onClick={()=>setRevealLevels(v=>!v)} style={btn(revealLevels?"#b45309":"#78350f")}>{revealLevels?"Hide":"Show"} Levels</button>
        <button onClick={()=>setRevealStrats(v=>!v)} style={btn(revealStrats?"#1e40af":"#1e3a5f")}>{revealStrats?"Hide":"Show"} Strategies</button>
        <button onClick={()=>setShowBreathing(true)} style={btn("#0e7490")}>🌬️ Calm</button>
        <button onClick={toggleFav} style={btn(favs.includes(scenario?.id)?"#b45309":"#334155")}>{favs.includes(scenario?.id)?"★":"☆"}</button>
        <button onClick={()=>setShowEditor(true)} style={btn("#334155",{marginLeft:"auto"})}>✏️ Edit</button>
      </div>

      <div style={{ flexShrink:0 }}>
        <div style={{ background:"rgba(255,255,255,0.1)", borderRadius:999, height:5, marginBottom:"0.35rem" }}>
          <div style={{ height:"100%", width:`${prog}%`, background:"linear-gradient(90deg,#6366f1,#f43f5e)", borderRadius:999, transition:calmMode?"none":"width 0.5s" }} />
        </div>
        <div style={{ display:"flex", gap:"0.35rem" }}>
          {steps.map((s,i)=>(
            <button key={i} onClick={()=>setStep(i+1)} style={btn(step===i+1?"#f43f5e":step>i+1?"#065f46":"#334155",{fontSize:"0.78rem",padding:"0.3rem 0.7rem",whiteSpace:"nowrap"})}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {step>1 && (
        <div style={{ background:"linear-gradient(135deg,rgba(244,63,94,0.22),rgba(99,102,241,0.22))", border:"2px solid rgba(244,63,94,0.45)", borderRadius:14, padding:"0.6rem 1rem", display:"flex", alignItems:"flex-start", gap:"0.6rem", flexShrink:0 }}>
          <span style={{ fontSize:"1.2rem", flexShrink:0 }}>📖</span>
          <div>
            <div style={{ fontSize:"0.7rem", color:"#f9a8d4", fontWeight:800, letterSpacing:"0.08em", textTransform:"uppercase", marginBottom:"0.1rem" }}>{scenario?.title}</div>
            <div style={{ fontSize:"clamp(0.95rem,1.9vw,1.2rem)", lineHeight:1.45, color:"white", fontWeight:600 }}>{scenario?.text}</div>
          </div>
        </div>
      )}

      <div style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>
        {step===1 && (
          <div style={{ flex:1, background:"linear-gradient(135deg,rgba(244,63,94,0.15),rgba(99,102,241,0.15))", borderRadius:20, padding:"1.5rem 2rem", display:"flex", flexDirection:"column", justifyContent:"center" }}>
            <div style={{ fontSize:"0.85rem", color:"#94a3b8", marginBottom:"0.4rem", fontWeight:600 }}>Scenario {scIdx+1} of {pack.scenarios.length}</div>
            <h2 style={{ margin:"0 0 0.75rem", fontSize:"clamp(1.4rem,3vw,2.2rem)", fontWeight:800 }}>{scenario?.title}</h2>
            <p style={{ fontSize:"clamp(1.1rem,2.8vw,1.7rem)", lineHeight:1.65, margin:"0 0 1.5rem" }}>{scenario?.text}</p>
            <button onClick={()=>setStep(2)} style={btn("linear-gradient(90deg,#f43f5e,#fb923c)",{fontSize:"1.1rem",padding:"0.85rem 2.25rem",alignSelf:"flex-start"})}>How do you feel? →</button>
          </div>
        )}

        {step===2 && (
          <div style={{ flex:1, display:"flex", gap:"1.5rem", alignItems:"center", overflow:"hidden" }}>
            <div style={{ display:"flex", alignItems:"flex-end", gap:"0.75rem", flexShrink:0 }}>
              <div style={{ position:"relative", display:"flex", flexDirection:"column", alignItems:"center" }}>
                <div style={{ width:42, height:220, borderRadius:"21px 21px 0 0", background:"rgba(255,255,255,0.08)", border:"3px solid rgba(255,255,255,0.2)", position:"relative", overflow:"hidden", boxShadow:"inset 0 0 20px rgba(0,0,0,0.4)" }}>
                  <div style={{ position:"absolute", bottom:0, left:0, right:0, height:`${level?(level/5)*100:3}%`, background:level?`linear-gradient(180deg,${LEVEL_COLORS[level]},${LEVEL_COLORS[Math.max(1,level-1)]})`:"rgba(255,255,255,0.15)", transition:calmMode?"none":"height 0.6s cubic-bezier(0.34,1.56,0.64,1),background 0.4s", borderRadius:level&&level>=5?"18px 18px 0 0":"0" }} />
                  <div style={{ position:"absolute", top:0, left:6, width:7, height:"100%", background:"linear-gradient(180deg,rgba(255,255,255,0.18),transparent)", borderRadius:999, pointerEvents:"none" }} />
                  {[1,2,3,4,5].map(lv=><div key={lv} style={{ position:"absolute", right:4, bottom:`${((lv-0.5)/5)*100}%`, width:11, height:2, background:"rgba(255,255,255,0.3)", borderRadius:1 }} />)}
                </div>
                <div style={{ width:58, height:58, borderRadius:"50%", background:level?`radial-gradient(circle at 35% 35%,${LEVEL_COLORS[level]}cc,${LEVEL_COLORS[level]})`:"radial-gradient(circle at 35% 35%,rgba(255,255,255,0.3),rgba(255,255,255,0.1))", border:"3px solid rgba(255,255,255,0.2)", boxShadow:level?`0 0 24px ${LEVEL_COLORS[level]}88`:"none", transition:calmMode?"none":"all 0.5s", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.4rem", marginTop:-3 }}>
                  {level?LEVEL_EMOJIS[level]:"🌡️"}
                </div>
              </div>
              <div style={{ display:"flex", flexDirection:"column-reverse", height:220, justifyContent:"space-around" }}>
                {[1,2,3,4,5].map(lv=>{
                  const isSug = revealLevels&&scenario?.suggested_levels?.includes(lv);
                  const isSel = level===lv;
                  return (
                    <div key={lv} onClick={()=>setLevel(lv)} style={{ display:"flex", alignItems:"center", gap:"0.5rem", cursor:"pointer", padding:"0.3rem 0.65rem", borderRadius:10, background:isSel?LEVEL_COLORS[lv]+"33":isSug?LEVEL_COLORS[lv]+"18":"rgba(255,255,255,0.04)", border:`2px solid ${isSel?LEVEL_COLORS[lv]:isSug?LEVEL_COLORS[lv]+"99":"rgba(255,255,255,0.08)"}`, boxShadow:isSel?`0 0 12px ${LEVEL_COLORS[lv]}55`:"none", transition:calmMode?"none":"all 0.2s", minWidth:170 }}>
                      <div style={{ width:22, height:22, borderRadius:"50%", background:LEVEL_COLORS[lv], display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.72rem", fontWeight:800, color:"white", flexShrink:0 }}>{lv}</div>
                      <span style={{ fontSize:"1.15rem" }}>{LEVEL_EMOJIS[lv]}</span>
                      <div style={{ fontWeight:700, fontSize:"0.88rem", color:isSel?LEVEL_COLORS[lv]:"white" }}>{LEVEL_LABELS[lv]}</div>
                      {isSug && <span style={{ fontSize:"0.65rem", background:LEVEL_COLORS[lv], color:"white", borderRadius:999, padding:"0.1rem 0.35rem", fontWeight:800, marginLeft:"auto" }}>✓</span>}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ flex:1 }}>
              <h3 style={{ margin:"0 0 0.75rem", fontSize:"clamp(1.1rem,2.2vw,1.5rem)" }}>How intense is the feeling?</h3>
              {!level && <p style={{ color:"#94a3b8", fontSize:"1.1rem" }}>Tap a level on the thermometer…</p>}
              {level && <>
                <div style={{ background:LEVEL_COLORS[level]+"22", border:`3px solid ${LEVEL_COLORS[level]}`, borderRadius:18, padding:"1rem 1.25rem", marginBottom:"1rem", boxShadow:`0 0 20px ${LEVEL_COLORS[level]}44` }}>
                  <div style={{ fontSize:"3rem" }}>{LEVEL_EMOJIS[level]}</div>
                  <div style={{ fontWeight:800, fontSize:"clamp(1.2rem,2.5vw,1.8rem)", color:LEVEL_COLORS[level] }}>Level {level}</div>
                  <div style={{ color:"white", fontWeight:700, fontSize:"1.1rem" }}>{LEVEL_LABELS[level]}</div>
                </div>
                <button onClick={()=>setStep(3)} style={btn("linear-gradient(90deg,#6366f1,#8b5cf6)",{fontSize:"1.1rem",padding:"0.85rem 2.25rem"})}>Pick a strategy →</button>
              </>}
            </div>
          </div>
        )}

        {step===3 && (
          <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
            <h3 style={{ margin:"0 0 0.5rem", fontSize:"clamp(1rem,2vw,1.3rem)", flexShrink:0 }}>Choose a coping strategy</h3>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:"0.55rem", flex:1, overflow:"hidden" }}>
              {pack.strategies.map((s,si)=>{
                const isSug = revealStrats&&scenario?.good_strategy_ids?.includes(s.id);
                const isSel = stratId===s.id;
                return (
                  <div key={s.id} style={{ display:"flex", flexDirection:"column", overflow:"hidden" }}>
                    <div onClick={()=>{setStratId(s.id); setExpandedStrat(expandedStrat===s.id?null:s.id);}}
                      style={{ borderRadius:14, padding:"0.85rem 0.7rem", cursor:"pointer", border:`3px solid ${isSel?"white":isSug?"#fde047":"transparent"}`, boxShadow:isSel?"0 0 18px rgba(255,255,255,0.28)":"none", transition:calmMode?"none":"all 0.2s", position:"relative", background:STRAT_GRADS[si%STRAT_GRADS.length], textAlign:"center", flexShrink:0 }}>
                      {isSug && <span style={{ position:"absolute", top:5, right:5, fontSize:"0.65rem", background:"#fde047", color:"#1a1a1a", borderRadius:999, padding:"0.1rem 0.35rem", fontWeight:800 }}>✓</span>}
                      <div style={{ fontSize:"2rem" }}>{s.emoji}</div>
                      <div style={{ fontWeight:800, marginTop:"0.25rem", fontSize:"0.95rem" }}>{s.label}</div>
                    </div>
                    {expandedStrat===s.id && (
                      <div style={{ background:"rgba(255,255,255,0.09)", borderRadius:"0 0 12px 12px", padding:"0.55rem 0.65rem", flex:1, overflow:"hidden" }}>
                        {s.steps.map((st,i)=><div key={i} style={{ display:"flex", gap:"0.35rem", padding:"0.22rem 0", fontSize:"0.82rem", lineHeight:1.35, borderBottom:i<s.steps.length-1?"1px solid rgba(255,255,255,0.08)":"none" }}><span style={{ color:"#a5b4fc", fontWeight:800, flexShrink:0 }}>{i+1}.</span>{st}</div>)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {stratId && <button onClick={()=>setStep(4)} style={btn("linear-gradient(90deg,#f43f5e,#fb923c)",{fontSize:"1.05rem",padding:"0.7rem 1.75rem",marginTop:"0.6rem",flexShrink:0,alignSelf:"flex-start"})}>Help a friend →</button>}
          </div>
        )}

        {step===4 && (
          <div style={{ flex:1, display:"flex", flexDirection:"column", gap:"0.55rem", overflow:"hidden" }}>
            <h3 style={{ margin:0, fontSize:"clamp(1rem,2vw,1.35rem)", flexShrink:0 }}>💬 What would you say to a friend?</h3>
            <div style={{ display:"flex", gap:"0.4rem", flexShrink:0 }}>
              {["support","core","challenge"].map(t=>(
                <button key={t} onClick={()=>setStemTab(t)} style={btn(stemTab===t?"#6366f1":"#334155",{fontSize:"0.88rem"})}>{t==="support"?"💛 Support":t==="core"?"🗣 Core":"🔍 Challenge"}</button>
              ))}
            </div>
            <div style={{ background:"rgba(255,255,255,0.07)", borderRadius:14, padding:"0.65rem", display:"flex", flexDirection:"column", gap:"0.4rem", flexShrink:0 }}>
              {(pack.friend_stems?.[stemTab]||[]).map((stem,i)=>(
                <div key={i} onClick={()=>setBestSentence(stem)} style={{ padding:"0.65rem 0.9rem", borderRadius:10, background:bestSentence===stem?"#6366f1":"rgba(255,255,255,0.05)", cursor:"pointer", transition:calmMode?"none":"background 0.2s", lineHeight:1.45, fontSize:"clamp(0.95rem,1.9vw,1.2rem)", fontWeight:bestSentence===stem?700:400 }}>{stem}</div>
              ))}
            </div>
            <textarea value={bestSentence} onChange={e=>setBestSentence(e.target.value)} rows={2} style={{...inputStyle,fontSize:"1.05rem",flexShrink:0}} placeholder="Type or edit the class's best sentence…" />
            <div style={{ display:"flex", gap:"0.6rem", alignItems:"center", flexShrink:0, flexWrap:"wrap" }}>
              <button onClick={()=>{setSavedSentence(bestSentence); fireConfetti();}} style={btn("#059669",{fontSize:"0.95rem"})}>💾 Save Best Sentence</button>
              {savedSentence && (
                <div style={{ background:"linear-gradient(135deg,rgba(16,185,129,0.2),rgba(99,102,241,0.2))", border:"2px solid #10b981", borderRadius:14, padding:"0.6rem 1rem", flex:1 }}>
                  <div style={{ fontSize:"0.72rem", color:"#6ee7b7", fontWeight:700, marginBottom:"0.15rem" }}>⭐ Class Best Sentence</div>
                  <div style={{ fontSize:"clamp(0.95rem,2vw,1.2rem)", fontWeight:700 }}>{savedSentence}</div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FeelsEditor({ pack, onSave, onClose, onReset }) {
  const [local, setLocal] = useState(JSON.parse(JSON.stringify(pack)));
  const [tab, setTab] = useState("scenarios");
  const [selIdx, setSelIdx] = useState(0);
  const sc = local.scenarios[selIdx];
  const st = local.strategies[selIdx]||local.strategies[0];
  const updSc=(f,v)=>{const s=[...local.scenarios];s[selIdx]={...s[selIdx],[f]:v};setLocal({...local,scenarios:s});};
  const updSt=(f,v)=>{const s=[...local.strategies];s[selIdx]={...s[selIdx],[f]:v};setLocal({...local,strategies:s});};
  const addSc=()=>{const id="s"+Date.now();setLocal({...local,scenarios:[...local.scenarios,{id,title:"New Scenario",text:"",suggested_levels:[3],good_strategy_ids:[]}]});setSelIdx(local.scenarios.length);};
  const delSc=()=>{if(local.scenarios.length<=1)return;const s=local.scenarios.filter((_,i)=>i!==selIdx);setLocal({...local,scenarios:s});setSelIdx(Math.max(0,selIdx-1));};
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.82)", zIndex:400, display:"flex", alignItems:"center", justifyContent:"center", padding:"1rem" }}>
      <div style={{ background:"#1e293b", borderRadius:20, width:"100%", maxWidth:680, maxHeight:"90vh", overflow:"auto", padding:"1.25rem", color:"white", fontFamily:"inherit" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"0.9rem" }}>
          <h2 style={{ margin:0 }}>✏️ Edit Feelings Thermometer</h2>
          <div style={{ display:"flex", gap:"0.4rem" }}>
            <button onClick={onReset} style={btn("#7f1d1d")}>Reset</button>
            <button onClick={onClose} style={btn("#475569")}>Cancel</button>
            <button onClick={()=>onSave(local)} style={btn("#059669")}>Save</button>
          </div>
        </div>
        <div style={{ display:"flex", gap:"0.4rem", marginBottom:"0.9rem" }}>
          {["scenarios","strategies"].map(t=><button key={t} onClick={()=>{setTab(t);setSelIdx(0);}} style={btn(tab===t?"#6366f1":"#334155")}>{t}</button>)}
        </div>
        {tab==="scenarios" && <>
          <div style={{ display:"flex", gap:"0.4rem", flexWrap:"wrap", marginBottom:"0.9rem" }}>
            {local.scenarios.map((s,i)=><button key={s.id} onClick={()=>setSelIdx(i)} style={btn(i===selIdx?"#f43f5e":"#334155")}>{s.title}</button>)}
            <button onClick={addSc} style={btn("#059669")}>+</button>
            <button onClick={delSc} style={btn("#991b1b")}>🗑</button>
          </div>
          {sc && <>
            <label style={{ fontSize:"0.82rem", color:"#94a3b8" }}>Title</label>
            <input value={sc.title} onChange={e=>updSc("title",e.target.value)} style={inputStyle} />
            <label style={{ display:"block", margin:"0.6rem 0 0.2rem", fontSize:"0.82rem", color:"#94a3b8" }}>Scenario text</label>
            <textarea value={sc.text} onChange={e=>updSc("text",e.target.value)} rows={4} style={{...inputStyle,resize:"vertical"}} />
            <label style={{ display:"block", margin:"0.5rem 0 0.2rem", fontSize:"0.82rem", color:"#94a3b8" }}>Suggested levels (comma-separated 1–5)</label>
            <input value={(sc.suggested_levels||[]).join(",")} onChange={e=>updSc("suggested_levels",e.target.value.split(",").map(Number).filter(Boolean))} style={inputStyle} />
          </>}
        </>}
        {tab==="strategies" && <>
          <div style={{ display:"flex", gap:"0.4rem", flexWrap:"wrap", marginBottom:"0.9rem" }}>
            {local.strategies.map((s,i)=><button key={s.id} onClick={()=>setSelIdx(i)} style={btn(i===selIdx?"#6366f1":"#334155")}>{s.label}</button>)}
          </div>
          {st && <>
            <label style={{ fontSize:"0.82rem", color:"#94a3b8" }}>Label</label>
            <input value={st.label} onChange={e=>updSt("label",e.target.value)} style={inputStyle} />
            <label style={{ display:"block", margin:"0.5rem 0 0.2rem", fontSize:"0.82rem", color:"#94a3b8" }}>Emoji</label>
            <input value={st.emoji} onChange={e=>updSt("emoji",e.target.value)} style={{...inputStyle,width:80}} />
            <label style={{ display:"block", margin:"0.5rem 0 0.2rem", fontSize:"0.82rem", color:"#94a3b8" }}>Steps (one per line)</label>
            <textarea value={(st.steps||[]).join("\n")} onChange={e=>updSt("steps",e.target.value.split("\n"))} rows={5} style={{...inputStyle,resize:"vertical"}} />
          </>}
        </>}
      </div>
    </div>
  );
}
