import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest } from "@/lib/queryClient";
import { AREA_CONFIG, SKILL_TAG_LABELS, MASTERY_CONFIG, LEVEL_CONFIG, LEVEL_ORDER } from "@/modules/literacy/constants";
import type { OverviewData, PupilSummary, PupilDetail, AreaSummary } from "@/modules/literacy/types";

// ── Shared helpers ─────────────────────────────────────────────────────────
const WHY_CONFIG: Record<string, { colour: string; bg: string; icon: string }> = {
  "Sure+Wrong":    { colour: "#dc2626", bg: "#fee2e2", icon: "⚡" },
  "Slow+Correct":  { colour: "#d97706", bg: "#fef3c7", icon: "🐢" },
  "Guessing":      { colour: "#6b7280", bg: "#f3f4f6", icon: "🎲" },
  "Not assessed":  { colour: "#2563eb", bg: "#dbeafe", icon: "⏳" },
  "Low accuracy":  { colour: "#7c3aed", bg: "#ede9fe", icon: "📉" },
  "Misconception": { colour: "#be185d", bg: "#fce7f3", icon: "🔁" },
};

function WhyChip({ label }: { label: string }) {
  const c = WHY_CONFIG[label] ?? { colour: "#374151", bg: "#f3f4f6", icon: "•" };
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
      style={{ backgroundColor: c.bg, color: c.colour }}>
      {c.icon} {label}
    </span>
  );
}

function MasteryDot({ mastery }: { mastery: string }) {
  const cfg = MASTERY_CONFIG[mastery as keyof typeof MASTERY_CONFIG] ?? MASTERY_CONFIG.not_assessed;
  return (
    <span className="inline-block w-4 h-4 rounded-full border-2 border-white shadow-sm"
      style={{ backgroundColor: cfg.colour }} title={cfg.label} />
  );
}

function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const colours = ["#7c3aed","#dc2626","#2563eb","#16a34a","#d97706","#db2777"];
  const bg = colours[name.charCodeAt(0) % colours.length];
  const cls = size === "sm" ? "w-6 h-6 text-xs" : size === "lg" ? "w-10 h-10 text-lg" : "w-8 h-8 text-sm";
  return (
    <div className={`${cls} rounded-full flex items-center justify-center font-display text-white shrink-0`} style={{ backgroundColor: bg }}>
      {name[0]}
    </div>
  );
}

// ── PIN gate ───────────────────────────────────────────────────────────────
const CORRECT_PIN = "1234";
const MAX_ATTEMPTS = 3;
const LOCKOUT_MS = 30000;

function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const locked = lockedUntil !== null && now < lockedUntil;
  const secsLeft = locked ? Math.ceil((lockedUntil! - now) / 1000) : 0;

  const tryPin = (p: string) => {
    if (p === CORRECT_PIN) { onUnlock(); return; }
    const next = attempts + 1;
    setAttempts(next);
    setPin("");
    if (next >= MAX_ATTEMPTS) { setLockedUntil(Date.now() + LOCKOUT_MS); setAttempts(0); }
  };

  const handleKey = (k: string) => {
    if (locked) return;
    if (k === "DEL") { setPin((p) => p.slice(0, -1)); return; }
    const next = pin + k;
    setPin(next);
    if (next.length === 4) { setTimeout(() => tryPin(next), 150); }
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="bg-slate-800 rounded-3xl p-8 shadow-2xl border border-white/10 w-80 flex flex-col items-center gap-6">
        <div className="text-5xl">📚</div>
        <h1 className="font-display text-2xl text-white">Literacy Dashboard</h1>
        <p className="text-slate-400 text-sm text-center">Enter teacher PIN to continue</p>

        <div className="flex gap-3">
          {[0,1,2,3].map((i) => (
            <div key={i} className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center text-xl ${pin.length > i ? "border-emerald-400 bg-emerald-400/20" : "border-white/20 bg-white/5"}`}>
              {pin.length > i ? "●" : ""}
            </div>
          ))}
        </div>

        {locked ? (
          <p className="text-red-400 text-sm font-bold">Locked — try again in {secsLeft}s</p>
        ) : attempts > 0 ? (
          <p className="text-red-400 text-sm">Incorrect PIN ({MAX_ATTEMPTS - attempts} left)</p>
        ) : null}

        <div className="grid grid-cols-3 gap-2 w-full">
          {["1","2","3","4","5","6","7","8","9","DEL","0","→"].map((k) => (
            <button key={k} onClick={() => k === "→" ? (pin.length === 4 && tryPin(pin)) : handleKey(k)}
              data-testid={`btn-pin-${k}`}
              className={`h-12 rounded-xl font-display text-lg transition-all
                ${k === "→" ? "bg-emerald-600 text-white hover:bg-emerald-500" : "bg-white/10 text-white hover:bg-white/20"}
                ${locked ? "opacity-30 cursor-not-allowed" : ""}`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Date range ─────────────────────────────────────────────────────────────
type DateRange = { from: string; to: string };
const todayStr  = () => new Date().toISOString().slice(0, 10);
const daysAgo   = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const mondayStr = () => { const d = new Date(); d.setDate(d.getDate() - d.getDay() + 1); return d.toISOString().slice(0, 10); };

const RANGE_PRESETS = [
  { label: "Today",      range: (): DateRange => ({ from: todayStr(), to: todayStr() }) },
  { label: "This Week",  range: (): DateRange => ({ from: mondayStr(), to: todayStr() }) },
  { label: "Last 7 Days",range: (): DateRange => ({ from: daysAgo(6), to: todayStr() }) },
  { label: "Last 28 Days",range: (): DateRange => ({ from: daysAgo(27), to: todayStr() }) },
];

// ── Area summary card ──────────────────────────────────────────────────────
function AreaCard({ area }: { area: AreaSummary }) {
  const cfg = AREA_CONFIG[area.area];
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="px-4 py-3 flex items-center gap-2" style={{ backgroundColor: cfg?.colour ?? "#6b7280" }}>
        <span className="text-xl">{cfg?.emoji}</span>
        <h3 className="font-display text-white text-sm flex-1">{area.area}</h3>
        <span className="text-white/70 text-xs">{area.assessed}/{area.total} assessed</span>
      </div>
      <div className="px-4 py-3 flex flex-col gap-2">
        {area.assessed === 0 ? (
          <p className="text-slate-400 text-sm italic text-center py-2">No sessions in range</p>
        ) : (
          <>
            <div className="flex rounded-full overflow-hidden h-3">
              <div style={{ width: `${area.pctSecure}%`, backgroundColor: "#16a34a" }} />
              <div style={{ width: `${area.pctDeveloping}%`, backgroundColor: "#d97706" }} />
              <div style={{ width: `${area.pctNotYet}%`, backgroundColor: "#dc2626" }} />
            </div>
            <div className="flex gap-3 text-xs font-semibold flex-wrap">
              <span className="text-green-700">🟢 {area.pctSecure}% Secure</span>
              <span className="text-amber-700">🟡 {area.pctDeveloping}% Developing</span>
              <span className="text-red-700">🔴 {area.pctNotYet}% Not yet</span>
            </div>
            <div className="flex gap-3 text-xs text-slate-500 flex-wrap">
              <span>⚡ {area.sureWrongCount} sure+wrong</span>
              <span>🎲 {area.guessingCount} guessing</span>
              <span>🐢 {area.slowCount} slow</span>
            </div>
            <div className="flex flex-col gap-1 mt-1">
              {(["Support","Core","Challenge"] as const).map((lvl) => {
                const pct = lvl === "Support" ? area.supportSecurePct : lvl === "Core" ? area.coreSecurePct : null;
                const attempted = lvl === "Challenge" ? area.challengeAttempted : null;
                return (
                  <div key={lvl} className="flex items-center gap-2">
                    <span className="text-[9px] font-bold w-16 shrink-0" style={{ color: LEVEL_CONFIG[lvl].colour }}>{lvl}</span>
                    {pct !== null ? (
                      <>
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: LEVEL_CONFIG[lvl].colour }} />
                        </div>
                        <span className="text-[9px] text-slate-500 w-8 text-right">{pct}%</span>
                      </>
                    ) : (
                      <span className="text-[9px] text-slate-400">{attempted} attempted</span>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Main dashboard ─────────────────────────────────────────────────────────
type Tab = "overview" | "profiles" | "heatmap" | "misconceptions" | "groups" | "snapshot";

export default function LiteracyDashboard() {
  const [, setLocation] = useLocation();
  const [unlocked, setUnlocked] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [dateRange, setDateRange] = useState<DateRange>({ from: daysAgo(6), to: todayStr() });
  const [customFrom, setCustomFrom] = useState(daysAgo(6));
  const [customTo, setCustomTo]   = useState(todayStr());
  const [showCustom, setShowCustom] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState("Last 7 Days");
  const [selectedPupilId, setSelectedPupilId] = useState<string | null>(null);
  const [profileSearch, setProfileSearch] = useState("");
  const [queueFilter, setQueueFilter] = useState<string>("All");
  const [miscArea, setMiscArea] = useState<string>("All");
  const [miscSkill, setMiscSkill] = useState<string>("All");
  const [expandedMisc, setExpandedMisc] = useState<string | null>(null);
  const qc = useQueryClient();

  const ovUrl     = `/api/literacy/dashboard/overview?from=${dateRange.from}&to=${dateRange.to}`;
  const pupilsUrl = `/api/literacy/dashboard/pupils?from=${dateRange.from}&to=${dateRange.to}`;
  const detailUrl = selectedPupilId ? `/api/literacy/dashboard/pupil/${selectedPupilId}?from=${dateRange.from}&to=${dateRange.to}` : null;

  const { data: overview, isLoading: loadingOv } = useQuery<OverviewData>({
    queryKey: [ovUrl],
    enabled: unlocked,
  });

  const { data: allPupils = [], isLoading: loadingPupils } = useQuery<PupilSummary[]>({
    queryKey: [pupilsUrl],
    enabled: unlocked,
  });

  const { data: pupilDetail, isLoading: loadingDetail } = useQuery<PupilDetail>({
    queryKey: [detailUrl!],
    enabled: unlocked && !!selectedPupilId,
  });

  const noteMut = useMutation({
    mutationFn: ({ sessionId, note }: { sessionId: string; note: string }) =>
      apiRequest("PATCH", `/api/literacy/sessions/${sessionId}`, { note }),
    onSuccess: () => { if (detailUrl) qc.invalidateQueries({ queryKey: [detailUrl] }); },
  });

  const [noteText, setNoteText] = useState("");
  useEffect(() => { setNoteText(pupilDetail?.teacherNote ?? ""); }, [pupilDetail?.teacherNote]);

  if (!unlocked) return <PinGate onUnlock={() => setUnlocked(true)} />;

  const areas = overview?.areaSummaries.map((a) => a.area) ?? [];

  // ── Overview intervention queue filter ─────────────────────────────────
  const queueData = (overview?.interventionQueue ?? []).filter((p) => {
    if (queueFilter === "All") return true;
    if (queueFilter === "Sure+Wrong") return p.hasSureWrong;
    if (queueFilter === "Not assessed") return !p.hasData;
    if (queueFilter === "High impact") return p.priorityScore >= 25;
    return true;
  }).slice(0, 10);

  // ── Misconceptions ─────────────────────────────────────────────────────
  type MiscEntry = { key: string; skillTag: string; area: string; wrongAnswer: string; count: number; pupils: string[] };
  const misconceptions: MiscEntry[] = (() => {
    const map: Record<string, { skillTag: string; area: string; wrongAnswers: Record<string, number>; pupils: Set<string> }> = {};
    for (const p of allPupils) {
      for (const chip of p.whyChips ?? []) {
        if (chip === "Misconception") {
          const key = p.pupilId + "_misc";
          if (!map[key]) map[key] = { skillTag: "unknown", area: "unknown", wrongAnswers: {}, pupils: new Set() };
          map[key].pupils.add(p.firstName);
        }
      }
    }
    return Object.entries(map).map(([k, v]) => ({
      key: k,
      skillTag: v.skillTag, area: v.area,
      wrongAnswer: Object.entries(v.wrongAnswers).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—",
      count: v.pupils.size, pupils: Array.from(v.pupils),
    })).sort((a, b) => b.count - a.count);
  })();

  // ── Filtered profiles ──────────────────────────────────────────────────
  const profilePupils = allPupils.filter((p) => p.firstName.toLowerCase().includes(profileSearch.toLowerCase()));

  // ─────────────────────────────────────────────────────────────────────
  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-50 font-body">

      {/* ── HEADER ─────────────────────────────────────────────────────── */}
      <div className="shrink-0 bg-gradient-to-r from-emerald-800 to-teal-700 px-5 py-2 shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-2xl">📚</span>
          <h1 className="font-display text-xl text-white flex-1">Literacy Check-In · Teacher Dashboard</h1>
          <button onClick={() => setLocation("/")} className="text-white/60 hover:text-white text-xs transition-colors" data-testid="btn-home">
            ← Hub
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 items-center">
          {RANGE_PRESETS.map((p) => (
            <button key={p.label}
              data-testid={`btn-range-${p.label}`}
              onClick={() => { const r = p.range(); setDateRange(r); setCustomFrom(r.from); setCustomTo(r.to); setSelectedPreset(p.label); setShowCustom(false); }}
              className={`text-xs px-2.5 py-1 rounded-full font-bold transition-colors ${selectedPreset === p.label && !showCustom ? "bg-white text-emerald-800" : "bg-white/20 text-white hover:bg-white/30"}`}
            >
              {p.label}
            </button>
          ))}
          <button onClick={() => { setShowCustom(!showCustom); setSelectedPreset(""); }}
            className={`text-xs px-2.5 py-1 rounded-full font-bold transition-colors ${showCustom ? "bg-white text-emerald-800" : "bg-white/20 text-white hover:bg-white/30"}`}>
            Custom
          </button>
          {showCustom && (
            <span className="flex items-center gap-1">
              <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)}
                className="text-xs rounded px-2 py-1 bg-white/20 text-white border border-white/30" />
              <span className="text-white/60 text-xs">→</span>
              <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)}
                className="text-xs rounded px-2 py-1 bg-white/20 text-white border border-white/30" />
              <button onClick={() => setDateRange({ from: customFrom, to: customTo })}
                className="text-xs bg-white text-emerald-800 px-2 py-1 rounded font-bold">Apply</button>
            </span>
          )}
          <span className="ml-auto text-white/50 text-xs">{dateRange.from} → {dateRange.to}</span>
        </div>
      </div>

      {/* ── TAB STRIP ──────────────────────────────────────────────────── */}
      <div className="shrink-0 flex border-b border-slate-200 bg-white overflow-x-auto">
        {(["overview","profiles","heatmap","misconceptions","groups","snapshot"] as Tab[]).map((t) => (
          <button key={t}
            data-testid={`tab-${t}`}
            onClick={() => setTab(t)}
            className={`shrink-0 px-4 py-2.5 text-xs font-bold transition-colors border-b-2 capitalize
              ${tab === t ? "border-emerald-600 text-emerald-700 bg-emerald-50" : "border-transparent text-slate-500 hover:text-slate-700"}
              ${(t === "groups" || t === "snapshot") ? "text-slate-400" : ""}`}
          >
            {t === "overview" ? "📊 Overview" : t === "profiles" ? "👤 Pupil Profiles" : t === "heatmap" ? "🟥 Heatmap" : t === "misconceptions" ? "🔁 Misconceptions" : t === "groups" ? "👥 Group Builder" : "📋 Weekly Snapshot"}
          </button>
        ))}
      </div>

      {/* ── TAB CONTENT ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">

          {/* ── OVERVIEW ─────────────────────────────────────────────── */}
          {tab === "overview" && (
            <motion.div key="overview" className="p-4 flex flex-col gap-4"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>

              {loadingOv ? (
                <div className="flex items-center justify-center py-16 text-slate-400">Loading overview…</div>
              ) : (
                <>
                  {/* Coverage bars */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                    <h2 className="font-display text-slate-700 text-sm mb-3">Coverage</h2>
                    <div className="flex flex-col gap-2">
                      {Object.entries(overview?.coverage ?? {}).map(([area, { assessed, total }]) => (
                        <div key={area} className="flex items-center gap-3">
                          <span className="text-xs font-bold text-slate-600 w-44 shrink-0">
                            {AREA_CONFIG[area]?.emoji} {area}
                          </span>
                          <div className="flex-1 h-3 rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width: `${total > 0 ? (assessed / total) * 100 : 0}%`, backgroundColor: AREA_CONFIG[area]?.colour ?? "#6b7280" }} />
                          </div>
                          <span className="text-xs text-slate-500 w-16 text-right shrink-0">{assessed}/{total}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Area cards */}
                  <div className="grid grid-cols-2 gap-3">
                    {(overview?.areaSummaries ?? []).map((a) => <AreaCard key={a.area} area={a} />)}
                  </div>

                  {/* Intervention queue */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 flex-wrap">
                      <h2 className="font-display text-slate-700 text-sm">🚨 Intervention Queue</h2>
                      <div className="flex gap-1.5 ml-auto flex-wrap">
                        {["All","Sure+Wrong","Not assessed","High impact"].map((f) => (
                          <button key={f} onClick={() => setQueueFilter(f)}
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold transition-colors ${queueFilter === f ? "bg-red-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="divide-y divide-slate-50">
                      {queueData.length === 0 ? (
                        <p className="text-slate-400 text-sm italic text-center py-6">No pupils match this filter</p>
                      ) : queueData.map((p) => (
                        <button key={p.pupilId}
                          data-testid={`queue-row-${p.pupilId}`}
                          onClick={() => { setSelectedPupilId(p.pupilId); setTab("profiles"); }}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-emerald-50 transition-colors text-left"
                        >
                          <Avatar name={p.firstName} />
                          <span className="font-bold text-slate-700 text-sm w-28 shrink-0">{p.firstName}</span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0
                            ${p.priorityScore >= 30 ? "bg-red-100 text-red-700" : p.priorityScore >= 15 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                            {p.priorityScore}
                          </span>
                          <div className="flex gap-1 flex-wrap flex-1">
                            {p.whyChips.map((c) => <WhyChip key={c} label={c} />)}
                          </div>
                          <span className="text-slate-300 shrink-0">→</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* ── PUPIL PROFILES ───────────────────────────────────────── */}
          {tab === "profiles" && (
            <motion.div key="profiles" className="flex h-full"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              style={{ height: "calc(100vh - 110px)" }}>

              {/* Left: pupil list */}
              <div className="w-64 shrink-0 border-r border-slate-200 bg-white flex flex-col">
                <div className="p-2 border-b border-slate-100">
                  <input type="text" value={profileSearch} onChange={(e) => setProfileSearch(e.target.value)}
                    placeholder="Search pupil..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-400" />
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
                  {profilePupils.map((p) => (
                    <button key={p.pupilId}
                      data-testid={`profile-row-${p.pupilId}`}
                      onClick={() => setSelectedPupilId(p.pupilId)}
                      className={`w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-emerald-50 transition-colors
                        ${selectedPupilId === p.pupilId ? "bg-emerald-50 border-l-2 border-emerald-600" : ""}`}
                    >
                      <Avatar name={p.firstName} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-700 truncate">{p.firstName}</p>
                        <div className="flex gap-0.5 mt-0.5">
                          {areas.map((a) => <MasteryDot key={a} mastery={p.areaMastery[a] ?? "not_assessed"} />)}
                        </div>
                      </div>
                      {p.priorityScore > 0 && (
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0
                          ${p.priorityScore >= 30 ? "bg-red-100 text-red-600" : p.priorityScore >= 15 ? "bg-amber-100 text-amber-600" : "bg-slate-100 text-slate-500"}`}>
                          {p.priorityScore}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right: pupil profile */}
              <div className="flex-1 overflow-y-auto bg-slate-50">
                {!selectedPupilId ? (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2">
                    <span className="text-4xl">👤</span>
                    <p className="text-sm">Select a pupil to view their profile</p>
                  </div>
                ) : loadingDetail ? (
                  <div className="flex items-center justify-center h-full text-slate-400">Loading…</div>
                ) : pupilDetail ? (
                  <div className="p-4 flex flex-col gap-4">
                    {/* Pupil header */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center gap-4">
                      <Avatar name={pupilDetail.firstName} size="lg" />
                      <div className="flex-1">
                        <h2 className="font-display text-xl text-slate-800">{pupilDetail.firstName}</h2>
                        <p className="text-xs text-slate-500">
                          {pupilDetail.lastSeenDays === null ? "Never assessed" : pupilDetail.lastSeenDays === 0 ? "Last assessed today" : `Last assessed ${pupilDetail.lastSeenDays}d ago`}
                        </p>
                        <div className="flex gap-1.5 mt-1.5">
                          {pupilDetail.whyChips.map((c) => <WhyChip key={c} label={c} />)}
                        </div>
                      </div>
                      <div className={`text-2xl font-black rounded-xl px-3 py-2 ${pupilDetail.priorityScore >= 30 ? "bg-red-100 text-red-700" : pupilDetail.priorityScore >= 15 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                        {pupilDetail.priorityScore}
                      </div>
                    </div>

                    {/* Area traffic lights */}
                    <div className="flex gap-3 flex-wrap">
                      {areas.map((area) => {
                        const m = pupilDetail.areaMastery[area] ?? "not_assessed";
                        const cfg = MASTERY_CONFIG[m as keyof typeof MASTERY_CONFIG];
                        const ac  = AREA_CONFIG[area];
                        return (
                          <div key={area} className="flex items-center gap-2 rounded-xl px-3 py-2 border"
                            style={{ backgroundColor: cfg.bg, borderColor: cfg.colour + "40" }}>
                            <span>{ac?.emoji}</span>
                            <div>
                              <p className="text-xs font-bold" style={{ color: cfg.colour }}>{area.split("-")[0]}</p>
                              <p className="text-[10px]" style={{ color: cfg.colour }}>{cfg.dot} {cfg.label}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Level ladders */}
                    {areas.filter((a) => pupilDetail.areaMastery[a] && pupilDetail.areaMastery[a] !== "not_assessed").map((area) => {
                      const skillStats = pupilDetail.skillStats.filter((s) => s.area === area);
                      if (!skillStats.length) return null;
                      return (
                        <div key={area} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                          <h3 className="font-display text-sm text-slate-700 mb-2">
                            {AREA_CONFIG[area]?.emoji} {area} — Level Ladder
                          </h3>
                          <div className="flex flex-col gap-1.5">
                            {LEVEL_ORDER.map((lvl) => {
                              const s = skillStats.filter((sk) => sk.level === lvl);
                              if (!s.length) return (
                                <div key={lvl} className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold w-16" style={{ color: LEVEL_CONFIG[lvl].colour }}>{lvl}</span>
                                  <span className="text-[10px] text-slate-400 italic">— Not attempted</span>
                                </div>
                              );
                              const correct = s.reduce((a, x) => a + x.correct, 0);
                              const total   = s.reduce((a, x) => a + x.total, 0);
                              const m = total >= 2 ? (correct / total >= 0.75 ? "secure" : correct / total >= 0.40 ? "developing" : "not_yet") : "not_assessed";
                              return (
                                <div key={lvl} className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold w-16 shrink-0" style={{ color: LEVEL_CONFIG[lvl].colour }}>{lvl}</span>
                                  <div className="flex gap-0.5">
                                    {Array.from({ length: Math.min(total, 6) }).map((_, i) => (
                                      <div key={i} className="w-3 h-3 rounded-full border"
                                        style={{ backgroundColor: i < correct ? MASTERY_CONFIG[m as keyof typeof MASTERY_CONFIG]?.colour : "transparent", borderColor: MASTERY_CONFIG[m as keyof typeof MASTERY_CONFIG]?.colour }} />
                                    ))}
                                  </div>
                                  <span className="text-[10px] font-bold" style={{ color: MASTERY_CONFIG[m as keyof typeof MASTERY_CONFIG]?.colour }}>
                                    {MASTERY_CONFIG[m as keyof typeof MASTERY_CONFIG]?.label} ({correct}/{total})
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {skillStats.sort((a, b) => (a.correct / (a.total || 1)) - (b.correct / (b.total || 1))).slice(0, 5).map((s) => (
                              <span key={s.skillTag + s.level}
                                className="text-[9px] font-bold px-2 py-0.5 rounded-full"
                                style={{ backgroundColor: MASTERY_CONFIG[s.mastery as keyof typeof MASTERY_CONFIG]?.bg, color: MASTERY_CONFIG[s.mastery as keyof typeof MASTERY_CONFIG]?.colour }}>
                                {SKILL_TAG_LABELS[s.skillTag] ?? s.skillTag}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}

                    {/* Item list */}
                    {pupilDetail.itemList.length > 0 && (
                      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <h3 className="font-display text-sm text-slate-700 px-4 py-3 border-b border-slate-100">Last Session Responses</h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead className="bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                              <tr>
                                <th className="px-3 py-2 text-left">Prompt</th>
                                <th className="px-3 py-2 text-left">Your answer</th>
                                <th className="px-2 py-2 text-center">✓</th>
                                <th className="px-2 py-2 text-center">Conf.</th>
                                <th className="px-2 py-2 text-center">Level</th>
                                <th className="px-2 py-2 text-right">Time</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                              {pupilDetail.itemList.slice(0, 20).map((item, i) => (
                                <tr key={i} className={item.isCorrect ? "" : "bg-red-50/30"}>
                                  <td className="px-3 py-1.5 max-w-[180px] truncate text-slate-600">{item.prompt}</td>
                                  <td className="px-3 py-1.5 text-slate-700 font-medium">{item.givenAnswer}</td>
                                  <td className="px-2 py-1.5 text-center">{item.isCorrect ? "✅" : "❌"}</td>
                                  <td className="px-2 py-1.5 text-center">{item.confidence === "sure" ? "😎" : item.confidence === "not_sure" ? "🤔" : item.confidence === "guess" ? "🙈" : "—"}</td>
                                  <td className="px-2 py-1.5 text-center">
                                    <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                                      style={{ backgroundColor: LEVEL_CONFIG[item.difficultyLevel as keyof typeof LEVEL_CONFIG]?.bg, color: LEVEL_CONFIG[item.difficultyLevel as keyof typeof LEVEL_CONFIG]?.colour }}>
                                      {item.difficultyLevel[0]}
                                    </span>
                                  </td>
                                  <td className="px-2 py-1.5 text-right text-slate-400">{item.timeMs ? `${(item.timeMs / 1000).toFixed(1)}s` : "—"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Teacher note */}
                    {pupilDetail.sessions.length > 0 && (
                      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                        <h3 className="font-display text-sm text-slate-700 mb-2">Teacher Note</h3>
                        <textarea
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Add a note about this pupil's literacy progress..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-400 resize-none"
                          rows={3}
                          data-testid="input-teacher-note"
                        />
                        <button onClick={() => { if (pupilDetail.sessions[0]) noteMut.mutate({ sessionId: pupilDetail.sessions[0].id, note: noteText }); }}
                          disabled={noteMut.isPending}
                          className="mt-2 bg-emerald-600 text-white text-xs font-bold px-4 py-1.5 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
                          data-testid="btn-save-note">
                          {noteMut.isPending ? "Saving…" : "Save Note"}
                        </button>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </motion.div>
          )}

          {/* ── HEATMAP ──────────────────────────────────────────────── */}
          {tab === "heatmap" && (
            <motion.div key="heatmap" className="p-4"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>

              {loadingPupils ? (
                <div className="flex items-center justify-center py-16 text-slate-400">Loading…</div>
              ) : allPupils.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <p className="text-4xl mb-2">🟥</p>
                  <p className="text-sm">No sessions recorded in this date range</p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3 text-left sticky left-0 bg-slate-50">Pupil</th>
                        {areas.map((a) => (
                          <th key={a} className="px-4 py-3 text-center min-w-[140px]">
                            {AREA_CONFIG[a]?.emoji} {a}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {[...allPupils].sort((a, b) => a.firstName.localeCompare(b.firstName)).map((p) => (
                        <tr key={p.pupilId} className="hover:bg-slate-50/50">
                          <td className="px-4 py-2.5 sticky left-0 bg-white font-bold text-slate-700 border-r border-slate-100">
                            {p.firstName}
                          </td>
                          {areas.map((area) => {
                            const m = p.areaMastery[area] ?? "not_assessed";
                            const cfg = MASTERY_CONFIG[m as keyof typeof MASTERY_CONFIG];
                            return (
                              <td key={area} className="px-4 py-2.5 text-center cursor-pointer hover:brightness-95 transition-all"
                                style={{ backgroundColor: cfg.bg }}
                                onClick={() => { setSelectedPupilId(p.pupilId); setTab("profiles"); }}
                                data-testid={`heatmap-cell-${p.pupilId}-${area}`}
                              >
                                <div className="flex items-center justify-center gap-1">
                                  <span style={{ color: cfg.colour }}>{cfg.dot}</span>
                                  {p.hasSureWrong && <span title="Sure+Wrong">⚡</span>}
                                  {p.isSlow && <span title="Slow correct">🐢</span>}
                                  {p.isGuessing && <span title="Guessing risk">🎲</span>}
                                  {!p.hasData && <span title="Not assessed">⏳</span>}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-3 flex gap-4 flex-wrap">
                {Object.entries(MASTERY_CONFIG).map(([k, v]) => (
                  <span key={k} className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: v.colour }}>
                    <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: v.colour }} />
                    {v.label}
                  </span>
                ))}
                <span className="text-xs text-slate-500">Click a cell to open pupil profile</span>
              </div>
            </motion.div>
          )}

          {/* ── MISCONCEPTIONS ───────────────────────────────────────── */}
          {tab === "misconceptions" && (
            <motion.div key="misc" className="p-4 flex flex-col gap-4"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>

              <div className="flex gap-3 flex-wrap">
                <select value={miscArea} onChange={(e) => { setMiscArea(e.target.value); setMiscSkill("All"); }}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-white">
                  <option value="All">All areas</option>
                  {areas.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>

              {loadingPupils ? (
                <div className="flex items-center justify-center py-12 text-slate-400">Loading…</div>
              ) : misconceptions.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                  <p className="text-4xl mb-2">🔁</p>
                  <p className="text-sm text-slate-500 font-semibold">
                    {allPupils.some((p) => p.hasData)
                      ? "No repeated misconceptions detected in this date range"
                      : "No session data in this date range — run some literacy check-ins first!"}
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-2 text-left">Skill Tag</th>
                        <th className="px-4 py-2 text-left">Common Error</th>
                        <th className="px-4 py-2 text-center">Pupils</th>
                        <th className="px-4 py-2 text-center">Class flag</th>
                        <th className="px-4 py-2" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {misconceptions.map((m) => {
                        const pct = allPupils.length > 0 ? Math.round((m.count / allPupils.length) * 100) : 0;
                        const reteach = pct >= 35;
                        return (
                          <>
                            <tr key={m.key} className="hover:bg-slate-50/50 cursor-pointer"
                              onClick={() => setExpandedMisc(expandedMisc === m.key ? null : m.key)}>
                              <td className="px-4 py-3 font-bold text-slate-700">
                                {SKILL_TAG_LABELS[m.skillTag] ?? m.skillTag}
                                <span className="ml-2 text-[9px] font-normal text-slate-400">{m.area}</span>
                              </td>
                              <td className="px-4 py-3 text-slate-600 font-mono">{m.wrongAnswer}</td>
                              <td className="px-4 py-3 text-center font-bold text-slate-700">{m.count}</td>
                              <td className="px-4 py-3 text-center">
                                {reteach && (
                                  <span className="bg-red-100 text-red-700 text-[9px] font-black px-2 py-0.5 rounded-full">
                                    🏫 Whole-class reteach ({pct}%)
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-3 text-slate-300">{expandedMisc === m.key ? "▲" : "▼"}</td>
                            </tr>
                            {expandedMisc === m.key && (
                              <tr key={m.key + "_expanded"}>
                                <td colSpan={5} className="px-4 py-3 bg-slate-50">
                                  <div className="flex flex-wrap gap-1.5">
                                    {m.pupils.map((name) => (
                                      <span key={name} className="bg-white border border-slate-200 rounded-full px-2 py-0.5 text-xs font-semibold text-slate-600">{name}</span>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}

          {/* ── STUBS ────────────────────────────────────────────────── */}
          {(tab === "groups" || tab === "snapshot") && (
            <motion.div key={tab} className="flex items-center justify-center h-full p-8"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-10 text-center max-w-md">
                <p className="text-5xl mb-4">{tab === "groups" ? "👥" : "📋"}</p>
                <h2 className="font-display text-xl text-slate-700 mb-2">
                  {tab === "groups" ? "Group Builder" : "Weekly Snapshot"}
                </h2>
                <p className="text-slate-500 text-sm mb-4">
                  {tab === "groups"
                    ? "Auto-generates targeted intervention groups from benchmark data. Produces printable group cards with recommended activities per group."
                    : "One-page A4 summary of class literacy progress. Shows week-on-week change, highlights who has moved up or down, and is print-to-PDF ready."}
                </p>
                <span className="inline-block bg-amber-100 text-amber-700 font-bold text-xs px-3 py-1.5 rounded-full">
                  🚧 Coming in Session 2
                </span>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
