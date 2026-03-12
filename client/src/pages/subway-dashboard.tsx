import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import type { Pupil, SubwayProgress } from "@shared/schema";

// ── Constants ──────────────────────────────────────────────────────────────

const PIN = "1234";

const SUBWAY_IMAGES = [
  { src:"/subway/platform-train.jpg",    label:"Platform — new train" },
  { src:"/subway/train-arriving.jpg",    label:"Train arriving" },
  { src:"/subway/new-train.jpg",         label:"New SPT train" },
  { src:"/subway/old-train.jpg",         label:"Old SPT train" },
  { src:"/subway/interior-new.jpg",      label:"New interior" },
  { src:"/subway/interior-old.jpg",      label:"Old interior" },
  { src:"/subway/mint-station.jpg",      label:"Station walls" },
  { src:"/subway/west-street.jpg",       label:"West Street" },
  { src:"/subway/subway-map.png",        label:"Route map" },
  { src:"/subway/interiors-compare.jpg", label:"Old vs new" },
];

const SESSION_STEPS = {
  1: [
    { icon:"🖼️", title:"Look at reference photos together", time:"10 min", desc:"Show the class the Glasgow Subway photos — orange tiles, the roundel, the platform. Ask: what do you notice? What might go in your box?" },
    { icon:"📐", title:"Sketch the box layout on the board", time:"5 min", desc:"Draw a quick box outline and point out where the background goes, where the car sits, and where passengers will stand." },
    { icon:"📍", title:"Choose your station", time:"3 min", desc:"Pupils pick one of the 15 Glasgow Subway stations on their iPad and tap Next." },
    { icon:"🎨", title:"Choose wall and platform colours", time:"5 min", desc:"Pupils pick their wall colour and platform floor colour from the swatch grid. Look at real photos to guide choices — cream or orange tiles are iconic!" },
    { icon:"✏️", title:"Sketch your design", time:"12 min", desc:"Pupils draw their box plan on the iPad canvas using their finger. The dashed box outlines the shoebox interior — they draw what goes where." },
    { icon:"✅", title:"Save and review", time:"5 min", desc:"Pupils check their choices and tap Save Plan. You can see everyone's progress on the Pupils tab." },
  ],
  2: [
    { icon:"🎨", title:"Collect materials", time:"5 min", desc:"Each pupil needs their shoebox, the paints in their chosen colours, brushes, and a pencil. Put a sheet of paper under the box." },
    { icon:"🖌️", title:"Paint the background wall first", time:"15 min", desc:"Paint the back inside wall first — this is the biggest area. Use a thick brush for the base coat. Leave the sides for now." },
    { icon:"📏", title:"Draw the tile grid (when dry)", time:"8 min", desc:"When the wall is a bit dry, use a ruler and pencil to draw light lines making tile shapes. Each tile should be about thumb-size." },
    { icon:"🟧", title:"Paint the tiles and add the stripe", time:"10 min", desc:"Paint alternate tiles or add an SPT orange stripe across the top of the wall — just like the real stations. Keep a thin unpainted line between tiles." },
    { icon:"🏷️", title:"Add the station sign", time:"5 min", desc:"Write the station name on a strip of card. Cut it out and glue it to the wall. You could add the SPT roundel circle too!" },
    { icon:"👥", title:"Make passengers (optional)", time:"8 min", desc:"Draw 2–3 small people (thumb height) on card, colour them in, cut them out, and fold a small tab at the bottom so they stand up." },
    { icon:"🚇", title:"Place the subway car", time:"3 min", desc:"Put your model subway car on the platform floor. Does it look right? Does it match the photos?" },
  ],
  3: [
    { icon:"🔍", title:"Final details", time:"10 min", desc:"Add any last touches — a clock, a bench, or more passengers. Look at the reference photos for inspiration." },
    { icon:"📸", title:"Photograph your diorama", time:"3 min", desc:"Take a photo of the finished diorama to keep as evidence." },
    { icon:"⭐", title:"Rate your model on iPad", time:"2 min", desc:"Pupils open Session 3 on their iPad and tap the stars to rate their model." },
    { icon:"✍️", title:"Write your reflections", time:"10 min", desc:"Pupils fill in the four sentence starters on their iPad: something that went well, something tricky, if I did it again, and what I learned." },
    { icon:"🎉", title:"Celebrate and share", time:"5 min", desc:"Share finished dioramas with the class. Check the Pupils tab to see everyone's write-ups and use them as evidence." },
  ],
};

// ── Animated Train ─────────────────────────────────────────────────────────

function HeaderTrain() {
  return (
    <div className="absolute bottom-0 left-0 right-0 h-8 overflow-hidden pointer-events-none">
      <div className="absolute bottom-2 left-0 right-0 h-px opacity-30" style={{ background:"#F47920" }} />
      <motion.svg
        viewBox="0 0 200 40"
        className="absolute bottom-0 h-8 w-40"
        initial={{ x: "-150px" }}
        animate={{ x: "110vw" }}
        transition={{ duration: 12, repeat: Infinity, repeatDelay: 4, ease: "linear" }}
      >
        <rect x="2" y="5" width="196" height="28" rx="5" fill="#F47920" />
        <rect x="2" y="5" width="196" height="10" rx="3" fill="#FF9A45" />
        {[8,32,56,80,104,128,152].map(x => (
          <rect key={x} x={x} y="8" width="18" height="6" rx="1.5" fill="#0a0e1a" opacity="0.65" />
        ))}
        {[20,70,130,178].map(cx => (
          <circle key={cx} cx={cx} cy="36" r="4" fill="#1c2538" stroke="#F47920" strokeWidth="1.5" />
        ))}
      </motion.svg>
    </div>
  );
}

// ── SPT Roundel ────────────────────────────────────────────────────────────

function Roundel({ size = 80 }: { size?: number }) {
  return (
    <motion.svg viewBox="0 0 100 100" width={size} height={size} animate={{ rotate: 360 }} transition={{ duration: 25, repeat: Infinity, ease: "linear" }}>
      <circle cx="50" cy="50" r="46" fill="none" stroke="#F47920" strokeWidth="9" />
      <rect x="4" y="39" width="92" height="22" rx="0" fill="#F47920" />
      <text x="50" y="55" textAnchor="middle" fontSize="13" fontWeight="bold" fontFamily="'Fredoka One', cursive" fill="white">SPT 🚇</text>
    </motion.svg>
  );
}

// ── Diorama SVG Diagram ────────────────────────────────────────────────────

function DioramaDiagram() {
  return (
    <svg viewBox="0 0 580 260" className="w-full" style={{ maxHeight: 220 }}>
      {/* Shoebox outline */}
      <rect x="60" y="30" width="460" height="200" rx="6" fill="#1a1f2e" stroke="#F47920" strokeWidth="3" strokeDasharray="0" />

      {/* Back wall (tiled) */}
      <rect x="60" y="30" width="460" height="120" fill="#C1663A" opacity="0.35" />
      {[80,120,160,200,240,280,320,360,400,440,480].map(x => (
        <line key={x} x1={x} y1="30" x2={x} y2="150" stroke="#F47920" strokeWidth="1" opacity="0.4" />
      ))}
      {[70,110,150].map(y => (
        <line key={y} x1="60" y1={y} x2="520" y2={y} stroke="#F47920" strokeWidth="1" opacity="0.4" />
      ))}

      {/* Orange stripe */}
      <rect x="60" y="30" width="460" height="22" fill="#F47920" opacity="0.7" />

      {/* Platform floor */}
      <rect x="60" y="190" width="460" height="40" rx="0" fill="#D4A017" opacity="0.55" />

      {/* Station sign */}
      <rect x="180" y="60" width="220" height="26" rx="4" fill="#F47920" />
      <text x="290" y="78" textAnchor="middle" fontSize="13" fontWeight="bold" fontFamily="'Fredoka One', cursive" fill="white">HILLHEAD</text>

      {/* Passengers */}
      <g opacity="0.8">
        <rect x="130" y="150" width="14" height="38" rx="3" fill="#3b82f6" />
        <circle cx="137" cy="145" r="8" fill="#F5E6A0" />
        <rect x="175" y="155" width="12" height="33" rx="3" fill="#22c55e" />
        <circle cx="181" cy="150" r="7" fill="#F5E6A0" />
      </g>

      {/* Subway car */}
      <g transform="translate(290, 168)">
        <rect x="0" y="0" width="140" height="36" rx="5" fill="#F47920" />
        <rect x="0" y="0" width="140" height="11" rx="3" fill="#FF9A45" />
        {[8,34,60,86,112].map(x => <rect key={x} x={x} y="3" width="18" height="6" rx="1" fill="#0a0e1a" opacity="0.7" />)}
        {[14,50,96,130].map(cx => <circle key={cx} cx={cx} cy="37" r="5" fill="#1c2538" stroke="#F47920" strokeWidth="1.5" />)}
      </g>

      {/* Callout labels */}
      {/* Back wall label */}
      <line x1="290" y1="30" x2="290" y2="10" stroke="#8899bb" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="230" y="0" width="120" height="14" rx="3" fill="#1c2538" />
      <text x="290" y="11" textAnchor="middle" fontSize="9" fill="#8899bb" fontFamily="sans-serif">🟧 Tiled back wall</text>

      {/* Station sign label */}
      <line x1="400" y1="73" x2="440" y2="55" stroke="#8899bb" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="440" y="46" width="100" height="14" rx="3" fill="#1c2538" />
      <text x="490" y="57" textAnchor="middle" fontSize="9" fill="#8899bb" fontFamily="sans-serif">🏷️ Station sign</text>

      {/* Passengers label */}
      <line x1="137" y1="150" x2="90" y2="130" stroke="#8899bb" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="20" y="118" width="100" height="14" rx="3" fill="#1c2538" />
      <text x="70" y="129" textAnchor="middle" fontSize="9" fill="#8899bb" fontFamily="sans-serif">👥 Standing passengers</text>

      {/* Train label */}
      <line x1="360" y1="186" x2="360" y2="250" stroke="#8899bb" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="300" y="248" width="120" height="14" rx="3" fill="#1c2538" />
      <text x="360" y="259" textAnchor="middle" fontSize="9" fill="#8899bb" fontFamily="sans-serif">🚇 Subway car model</text>

      {/* Platform label */}
      <line x1="100" y1="210" x2="60" y2="240" stroke="#8899bb" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="0" y="233" width="90" height="14" rx="3" fill="#1c2538" />
      <text x="45" y="244" textAnchor="middle" fontSize="9" fill="#8899bb" fontFamily="sans-serif">🟨 Platform floor</text>
    </svg>
  );
}

// ── Step Card ──────────────────────────────────────────────────────────────

function StepCard({ step, index, ticked, onTick }: { step: { icon:string; title:string; time:string; desc:string }; index:number; ticked:boolean; onTick:()=>void }) {
  return (
    <motion.div
      className="rounded-2xl p-4 flex gap-4 items-start cursor-pointer transition-all border-2"
      style={{ background:ticked ? "#0a1a0a" : "#141929", borderColor:ticked ? "#22c55e" : "transparent", opacity:ticked ? 0.55 : 1 }}
      initial={{ opacity:0, y:12 }}
      animate={{ opacity:ticked ? 0.55 : 1, y:0 }}
      transition={{ delay:0.05*index }}
      onClick={onTick}
      whileHover={{ scale:1.01 }}
      whileTap={{ scale:0.99 }}
    >
      <div className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ background:"#1c2538" }}>
        {step.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <h4 className="font-black text-base" style={{ fontFamily:"'Fredoka One', cursive", textDecoration:ticked ? "line-through" : "none", color:ticked ? "#4b5563" : "#f0f4ff" }}>{step.title}</h4>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold flex-shrink-0" style={{ background:"#F47920", color:"#fff" }}>~{step.time}</span>
        </div>
        <p className="text-sm leading-relaxed" style={{ color:ticked ? "#4b5563" : "#8899bb" }}>{step.desc}</p>
      </div>
      <div className="flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-sm transition-all" style={{ borderColor:ticked ? "#22c55e" : "#2a3550", background:ticked ? "#22c55e" : "transparent", color:"#fff" }}>
        {ticked && "✓"}
      </div>
    </motion.div>
  );
}

// ── Helper: pupil status ───────────────────────────────────────────────────

function getPupilStatus(progress: SubwayProgress | undefined) {
  if (!progress) return "none";
  if (progress.stuck) return "stuck";
  if (progress.session3?.complete) return "done";
  if (progress.session3?.step && progress.session3.step > 0) return "s3";
  if (progress.session2?.visited) return "s2";
  if (progress.session1?.complete) return "s1done";
  if (progress.session1?.station) return "s1";
  return "none";
}

const STATUS_INFO: Record<string, { label:string; tile:string; bar:string; text:string }> = {
  none:   { label:"Not started",  tile:"#1c2538",   bar:"#4b5563", text:"#6b7a99" },
  s1:     { label:"Planning",     tile:"#2a1f0a",   bar:"#F47920", text:"#F47920" },
  s1done: { label:"Plan done",    tile:"#2a1f0a",   bar:"#ff9a45", text:"#ff9a45" },
  s2:     { label:"Building",     tile:"#001333",   bar:"#3b82f6", text:"#3b82f6" },
  s3:     { label:"Reflecting",   tile:"#0f1a00",   bar:"#a3e635", text:"#a3e635" },
  done:   { label:"Done ✓",       tile:"#0a2010",   bar:"#22c55e", text:"#22c55e" },
  stuck:  { label:"Needs help!",  tile:"#1a0000",   bar:"#ef4444", text:"#ef4444" },
};

// ── Main Dashboard ─────────────────────────────────────────────────────────

export default function SubwayDashboard() {
  const [, setLocation] = useLocation();
  const [pinEntry, setPinEntry] = useState("");
  const [pinError, setPinError] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [activeTab, setActiveTab] = useState<"guide"|"pupils">("guide");
  const [guideSession, setGuideSession] = useState<1|2|3>(1);
  const [imgZoom, setImgZoom] = useState<string|null>(null);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [selectedPupil, setSelectedPupil] = useState<string|null>(null);

  const { data: pupils = [] } = useQuery<Pupil[]>({ queryKey:["/api/pupils"], enabled:unlocked });
  const { data: allProgress = [], refetch } = useQuery<SubwayProgress[]>({ queryKey:["/api/subway/all"], enabled:unlocked, refetchInterval:30000 });

  const progressMap: Record<string, SubwayProgress> = {};
  allProgress.forEach(p => { progressMap[p.pupilId] = p; });

  // PIN
  const handlePin = (d: string) => {
    if (pinEntry.length >= 4) return;
    const next = pinEntry + d;
    setPinEntry(next);
    setPinError("");
    if (next.length === 4) {
      if (next === PIN) { setUnlocked(true); }
      else { setPinError("Wrong PIN. Try again."); setPinEntry(""); }
    }
  };

  const statusCounts = {
    stuck: allProgress.filter(p => p.stuck).length,
    s1: allProgress.filter(p => ["s1","s1done"].includes(getPupilStatus(p))).length,
    s2: allProgress.filter(p => getPupilStatus(p)==="s2").length,
    done: allProgress.filter(p => getPupilStatus(p)==="done").length,
  };

  const tickKey = (session: number, idx: number) => `s${session}-${idx}`;
  const toggleTick = (session: number, idx: number) => {
    const k = tickKey(session, idx);
    setTicked(prev => ({ ...prev, [k]: !prev[k] }));
  };

  const selectedProgress = selectedPupil ? progressMap[selectedPupil] : null;
  const selectedPupilData = selectedPupil ? pupils.find(p => p.id === selectedPupil) : null;

  // ── PIN screen ─────────────────────────────────────────────────────────
  if (!unlocked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-5" style={{ background:"#080d18", fontFamily:"'Nunito', sans-serif", color:"#f0f4ff" }}>
        <div className="w-full max-w-xs rounded-3xl p-10 text-center" style={{ background:"#111827" }}>
          <Roundel size={72} />
          <h1 className="text-2xl font-black mt-4 mb-1" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>Teacher View</h1>
          <p className="text-sm mb-6" style={{ color:"#6b7a99" }}>P4a Glasgow Subway Project</p>
          <div className="rounded-2xl py-4 px-4 font-black text-4xl tracking-[12px] mb-5 flex items-center justify-center min-h-16" style={{ background:"#1c2538", color:"#f0f4ff", letterSpacing:"12px" }}>
            {pinEntry.split("").map(() => "●").join(" ") || <span style={{ color:"#2a3550" }}>_ _ _ _</span>}
          </div>
          <div className="grid grid-cols-3 gap-2.5 mb-2">
            {["1","2","3","4","5","6","7","8","9","0","⌫"].map(d => (
              <button key={d} data-testid={`pin-btn-${d}`}
                onClick={() => d === "⌫" ? setPinEntry(p => p.slice(0,-1)) : handlePin(d)}
                className={`py-5 rounded-2xl font-black text-2xl transition-all hover:opacity-80 active:scale-95 ${d==="0" ? "col-span-2" : ""}`}
                style={{ fontFamily:"'Fredoka One', cursive", background:"#1c2538", color:"#f0f4ff" }}>
                {d}
              </button>
            ))}
          </div>
          {pinError && <p className="text-sm mt-3" style={{ color:"#ef4444" }}>{pinError}</p>}
        </div>
      </div>
    );
  }

  // ── Main dashboard ─────────────────────────────────────────────────────
  return (
    <div className="min-h-screen" style={{ background:"#080d18", fontFamily:"'Nunito', sans-serif", color:"#f0f4ff" }}>

      {/* Header */}
      <div className="relative overflow-hidden px-5 py-4" style={{ background:"#0a0e1a", borderBottom:"2px solid #F47920" }}>
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <button onClick={() => setLocation("/")} className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 transition-all hover:scale-105" style={{ background:"#1c2538", color:"#8899bb" }} title="Back to home">🏠</button>
            <Roundel size={52} />
            <div>
              <h1 className="font-black text-xl" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>P4a Subway Dashboard</h1>
              <p className="text-xs" style={{ color:"#8899bb" }}>Glasgow Subway Diorama Project</p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            <div className="flex gap-2 flex-wrap">
              {[
                { dot:"#ef4444", count:statusCounts.stuck,  label:"needs help" },
                { dot:"#F47920", count:statusCounts.s1,     label:"planning" },
                { dot:"#3b82f6", count:statusCounts.s2,     label:"building" },
                { dot:"#22c55e", count:statusCounts.done,   label:"done" },
              ].map(s => (
                <div key={s.label} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold" style={{ background:"#141929" }}>
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background:s.dot }} />
                  <span>{s.count} {s.label}</span>
                </div>
              ))}
            </div>
            <div className="flex rounded-xl overflow-hidden border border-[#1c2538]">
              {(["guide","pupils"] as const).map(t => (
                <button key={t} data-testid={`tab-${t}`} onClick={() => setActiveTab(t)} className="px-4 py-2 font-black text-sm capitalize transition-all" style={{ background:activeTab===t ? "#F47920" : "#1c2538", color:activeTab===t ? "#fff" : "#8899bb" }}>
                  {t === "guide" ? "📋 Guide" : "👥 Pupils"}
                </button>
              ))}
            </div>
          </div>
        </div>
        <HeaderTrain />
      </div>

      {/* ── GUIDE TAB ─────────────────────────────────────────────────── */}
      {activeTab === "guide" && (
        <div className="flex flex-col" style={{ height:"calc(100vh - 96px)" }}>
          {/* Session tabs */}
          <div className="flex gap-1 px-4 pt-4 pb-2">
            {([1,2,3] as const).map(s => (
              <button key={s} data-testid={`session-tab-${s}`} onClick={() => setGuideSession(s)}
                className="flex-1 py-2.5 rounded-xl font-black text-sm transition-all"
                style={{ background:guideSession===s ? "#F47920" : "#141929", color:guideSession===s ? "#fff" : "#8899bb" }}>
                Session {s} — {["Plan","Build & Paint","Finish & Reflect"][s-1]}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-6">
            <AnimatePresence mode="wait">
              <motion.div key={guideSession} className="grid grid-cols-2 gap-4 pt-2" initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-10 }} transition={{ duration:0.25 }}>

                {/* Left column: photos + diorama */}
                <div className="space-y-4">
                  <div>
                    <h3 className="font-black text-base mb-3" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>📸 Reference Photos</h3>
                    <div className="grid grid-cols-3 gap-2">
                      {SUBWAY_IMAGES.slice(0,6).map(img => (
                        <motion.button key={img.src} onClick={() => setImgZoom(img.src)} className="rounded-xl overflow-hidden relative group border border-[#1c2538]" whileHover={{ scale:1.04 }} whileTap={{ scale:0.96 }}>
                          <img src={img.src} alt={img.label} className="w-full h-24 object-cover transition-transform duration-700 group-hover:scale-110" />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                          <div className="absolute bottom-0 left-0 right-0 py-1 text-xs font-bold text-white text-center" style={{ background:"rgba(0,0,0,0.65)" }}>{img.label}</div>
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {guideSession === 1 && (
                    <div className="space-y-3">
                      <div>
                        <h3 className="font-black text-base mb-2" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>🗺️ Station Map</h3>
                        <motion.button onClick={() => setImgZoom("/subway/subway-map.png")} className="rounded-xl overflow-hidden w-full border border-[#1c2538] group" whileHover={{ scale:1.02 }}>
                          <img src="/subway/subway-map.png" alt="Glasgow Subway map" className="w-full object-contain" style={{ maxHeight:110 }} />
                        </motion.button>
                      </div>
                      <div>
                        <h3 className="font-black text-base mb-2" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>📦 What Goes Where</h3>
                        <div className="rounded-2xl p-3" style={{ background:"#141929" }}>
                          <DioramaDiagram />
                        </div>
                      </div>
                    </div>
                  )}

                  {guideSession === 2 && (
                    <div>
                      <h3 className="font-black text-base mb-3" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>🎨 Colour Guide</h3>
                      <div className="rounded-2xl p-4 space-y-2" style={{ background:"#141929" }}>
                        {[
                          { c:"#F47920", n:"SPT Orange — stripe & roundel" },
                          { c:"#F5F0DC", n:"Cream — classic wall tile" },
                          { c:"#C1663A", n:"Terracotta — older station walls" },
                          { c:"#6B7A8D", n:"Slate Grey — platform concrete" },
                          { c:"#1B2A4A", n:"Navy — tunnel and shadows" },
                        ].map(sw => (
                          <div key={sw.c} className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg flex-shrink-0 border-2 border-white/10" style={{ background:sw.c }} />
                            <span className="text-sm font-semibold" style={{ color:"#c0ccdd" }}>{sw.n}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {guideSession === 3 && (
                    <div>
                      <h3 className="font-black text-base mb-3" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>📝 CfE Outcomes</h3>
                      <div className="rounded-2xl p-4 space-y-2" style={{ background:"#141929" }}>
                        {[
                          { code:"EXA 1-02a", desc:"Uses materials and techniques in creative work" },
                          { code:"EXA 1-06a", desc:"Creates and presents 3D artworks" },
                          { code:"SOC 1-04a", desc:"Investigates local environment and places" },
                          { code:"LIT 1-28a", desc:"Writes to reflect and communicate learning" },
                        ].map(o => (
                          <div key={o.code} className="flex items-start gap-2">
                            <span className="px-2 py-0.5 rounded-lg text-xs font-black flex-shrink-0" style={{ background:"#F47920", color:"#fff" }}>{o.code}</span>
                            <span className="text-xs text-[#8899bb] leading-relaxed">{o.desc}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right column: step-by-step instructions */}
                <div>
                  <h3 className="font-black text-base mb-3" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>
                    📋 Session {guideSession} Steps
                    <span className="ml-2 text-xs font-bold text-[#8899bb]">(tap to tick off)</span>
                  </h3>
                  <div className="space-y-2">
                    {SESSION_STEPS[guideSession].map((step, i) => (
                      <StepCard key={i} step={step} index={i} ticked={!!ticked[tickKey(guideSession, i)]} onTick={() => toggleTick(guideSession, i)} />
                    ))}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* ── PUPILS TAB ────────────────────────────────────────────────── */}
      {activeTab === "pupils" && (
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-black text-lg" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>Pupil Progress</h2>
            <button onClick={() => refetch()} className="px-3 py-1.5 rounded-xl text-xs font-bold" style={{ background:"#1c2538", color:"#8899bb" }}>🔄 Refresh</button>
          </div>

          <div className="grid gap-2" style={{ gridTemplateColumns:"repeat(auto-fill, minmax(110px, 1fr))" }}>
            {pupils.map(pupil => {
              const progress = progressMap[pupil.id];
              const status = getPupilStatus(progress);
              const info = STATUS_INFO[status];
              const isStuck = progress?.stuck;
              return (
                <motion.button
                  key={pupil.id}
                  data-testid={`pupil-tile-${pupil.id}`}
                  onClick={() => setSelectedPupil(pupil.id)}
                  className="rounded-2xl p-3 text-center border-2 transition-all relative"
                  style={{ background:info.tile, borderColor:info.bar }}
                  animate={isStuck ? { borderColor:["#ef4444","transparent","#ef4444"] } : {}}
                  transition={isStuck ? { duration:1, repeat:Infinity } : {}}
                  whileHover={{ scale:1.04, y:-2 }}
                  whileTap={{ scale:0.97 }}
                >
                  <div className="h-1.5 rounded-full mb-2" style={{ background:info.bar }} />
                  <div className="font-black text-sm mb-1" style={{ fontFamily:"'Fredoka One', cursive", color:"#f0f4ff" }}>{pupil.firstName}</div>
                  <div className="text-xs font-bold px-2 py-0.5 rounded-full inline-block" style={{ background:info.tile, color:info.text, border:`1px solid ${info.bar}` }}>{info.label}</div>
                  {isStuck && <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 flex items-center justify-center text-xs">🙋</div>}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Image lightbox ─────────────────────────────────────────────── */}
      <AnimatePresence>
        {imgZoom && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-6" style={{ background:"rgba(0,0,0,0.93)" }} initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={() => setImgZoom(null)}>
            <motion.img src={imgZoom} alt="" className="max-w-full max-h-full rounded-2xl shadow-2xl" initial={{ scale:0.85 }} animate={{ scale:1 }} exit={{ scale:0.85 }} onClick={e => e.stopPropagation()} />
            <button onClick={() => setImgZoom(null)} className="absolute top-5 right-5 w-11 h-11 rounded-full font-bold text-xl flex items-center justify-center" style={{ background:"#1c2538", color:"#f0f4ff" }}>✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Pupil detail modal ─────────────────────────────────────────── */}
      <AnimatePresence>
        {selectedPupil && selectedPupilData && (
          <motion.div className="fixed inset-0 z-50 flex items-start justify-center p-5 overflow-y-auto" style={{ background:"rgba(0,0,0,0.88)" }} initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={() => setSelectedPupil(null)}>
            <motion.div className="w-full max-w-lg rounded-3xl p-6 relative my-8" style={{ background:"#111827" }} initial={{ scale:0.9, y:20 }} animate={{ scale:1, y:0 }} exit={{ scale:0.9, y:20 }} onClick={e => e.stopPropagation()}>
              <button onClick={() => setSelectedPupil(null)} className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-lg" style={{ background:"#1c2538", color:"#8899bb" }}>✕</button>

              <h2 className="font-black text-2xl mb-1" style={{ fontFamily:"'Fredoka One', cursive", color:"#F47920" }}>{selectedPupilData.firstName}</h2>
              <p className="text-sm mb-5" style={{ color:"#8899bb" }}>
                {selectedProgress?.session1?.station ? `📍 ${selectedProgress.session1.station}` : "Station not chosen yet"}
                {selectedProgress?.stuck && " · 🙋 Needs help!"}
              </p>

              {/* Session 1 info */}
              {selectedProgress?.session1 && (
                <div className="mb-5">
                  <h3 className="font-black text-sm uppercase tracking-wider mb-3" style={{ color:"#F47920" }}>Session 1 — Plan</h3>
                  <div className="flex gap-3 flex-wrap mb-3">
                    {selectedProgress.session1.wallColour && (
                      <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background:"#1c2538" }}>
                        <div className="w-7 h-7 rounded-lg border border-white/20" style={{ background:selectedProgress.session1.wallColour }} />
                        <div><div className="text-xs text-[#8899bb]">Wall</div><div className="text-sm font-bold">{selectedProgress.session1.wallColourName}</div></div>
                      </div>
                    )}
                    {selectedProgress.session1.platformColour && (
                      <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background:"#1c2538" }}>
                        <div className="w-7 h-7 rounded-lg border border-white/20" style={{ background:selectedProgress.session1.platformColour }} />
                        <div><div className="text-xs text-[#8899bb]">Platform</div><div className="text-sm font-bold">{selectedProgress.session1.platformColourName}</div></div>
                      </div>
                    )}
                  </div>
                  {selectedProgress.session1.drawingDataUrl && (
                    <div>
                      <p className="text-xs text-[#8899bb] mb-1">Design sketch:</p>
                      <img src={selectedProgress.session1.drawingDataUrl} alt="Design sketch" className="w-full rounded-xl border border-[#2a3550]" />
                    </div>
                  )}
                </div>
              )}

              {/* Session 3 write-up */}
              {selectedProgress?.session3 && (selectedProgress.session3.well || selectedProgress.session3.tricky) && (
                <div>
                  <h3 className="font-black text-sm uppercase tracking-wider mb-3" style={{ color:"#F47920" }}>Session 3 — Reflection</h3>
                  <div className="space-y-2">
                    {[
                      { q:"Something that went well was…", a:selectedProgress.session3.well },
                      { q:"I found it tricky when…", a:selectedProgress.session3.tricky },
                      { q:"If I did it again I would…", a:selectedProgress.session3.again },
                      { q:"I learned that…", a:selectedProgress.session3.learned },
                    ].filter(item => item.a).map(item => (
                      <div key={item.q} className="rounded-xl p-3" style={{ background:"#1c2538" }}>
                        <div className="text-xs text-[#8899bb] mb-1">{item.q}</div>
                        <div className="text-sm font-semibold leading-relaxed">{item.a}</div>
                      </div>
                    ))}
                  </div>
                  {selectedProgress.session3.stars > 0 && (
                    <p className="mt-3 text-sm font-bold" style={{ color:"#F47920" }}>{"⭐".repeat(selectedProgress.session3.stars)} {["","Not quite happy","Pretty happy","Very happy!"][selectedProgress.session3.stars]}</p>
                  )}
                  <p className="text-xs mt-4 text-[#4b5563]">CfE: EXA 1-02a · EXA 1-06a · SOC 1-04a · LIT 1-28a</p>
                </div>
              )}

              {!selectedProgress && (
                <div className="text-center py-8" style={{ color:"#4b5563" }}>
                  <p className="text-4xl mb-3">📭</p>
                  <p className="font-bold">No progress saved yet</p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
