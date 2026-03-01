import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Download, Printer, CheckCircle, XCircle, ChevronLeft, ChevronRight,
  Trash2, BarChart2, Calendar, Settings, BookOpen, ImageIcon, RefreshCw,
  ChevronDown, ChevronUp, User, Upload, X, FileImage,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import {
  EMOTIONS, PERIODS, CHECKIN_THEMES, loadSettings, saveSettings,
  type ThemeName, type CheckinSettings,
} from "@/modules/checkin/constants";
import type { Checkin } from "@shared/schema";

type CheckinWithName = Checkin & { firstName: string };
type SummaryRow = { periodKey: string; emotionKey: string; count: number };
type Tab = "today" | "byperiod" | "trends" | "export" | "settings" | "setup";
type TrendView = "emotion" | "pupil";

const ALL_PERIOD_KEYS = [...PERIODS.map((p) => p.key), "OTHER"] as const;

function todayStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
}
function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(d);
}
function emotionInfo(key: string) {
  return EMOTIONS.find((e) => e.key === key);
}
function periodInfo(key: string) {
  return PERIODS.find((p) => p.key === key) ?? { key, label: key, time: "" };
}
function advanceDay(base: string, delta: number): string {
  const d = new Date(base + "T12:00:00Z");
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}
function fmtDate(s: string) {
  return new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function CheckInDashboard() {
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const [settings, setSettingsState] = useState<CheckinSettings>(loadSettings);
  const theme = CHECKIN_THEMES[settings.theme];

  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const wrongAttempts = useRef(0);

  const [tab, setTab] = useState<Tab>("today");

  const [todayDate, setTodayDate] = useState(todayStr());
  const [byPeriodDate, setByPeriodDate] = useState(todayStr());
  const [byPeriodSelected, setByPeriodSelected] = useState<string | null>(null);
  const [expandedPeriods, setExpandedPeriods] = useState<Set<string>>(new Set());

  const [trendView, setTrendView] = useState<TrendView>("emotion");
  const [trendFrom, setTrendFrom] = useState(daysAgo(6));
  const [trendTo, setTrendTo] = useState(todayStr());
  const [expandedPupil, setExpandedPupil] = useState<string | null>(null);

  const [exportFrom, setExportFrom] = useState(daysAgo(6));
  const [exportTo, setExportTo] = useState(todayStr());

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const { data: imageList = [], refetch: refetchImages } = useQuery<
    { emotionKey: string; mimeType: string; sizeBytes: number | null; updatedAt: string | null }[]
  >({
    queryKey: ["/api/insideout"],
    queryFn: () => fetch("/api/insideout").then((r) => r.json()),
    enabled: unlocked,
  });

  const uploadImageMutation = useMutation({
    mutationFn: ({ key, imageData, mimeType }: { key: string; imageData: string; mimeType: string }) =>
      apiRequest("POST", `/api/insideout/${key}`, { imageData, mimeType }),
    onSuccess: () => { refetchImages(); setUploadingKey(null); setUploadError(null); },
    onError: (err: Error) => { setUploadingKey(null); setUploadError(err.message || "Upload failed"); },
  });

  const deleteImageMutation = useMutation({
    mutationFn: (key: string) => apiRequest("DELETE", `/api/insideout/${key}`),
    onSuccess: () => refetchImages(),
  });

  function handleFileSelect(emotionKey: string, file: File) {
    const MAX_MB = 3;
    if (file.size > MAX_MB * 1024 * 1024) {
      setUploadError(`File too large — max ${MAX_MB} MB. (${(file.size / 1024 / 1024).toFixed(1)} MB selected)`);
      return;
    }
    const allowed = ["image/png", "image/jpeg", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      setUploadError("Unsupported file type. Use PNG, JPG, WEBP, or GIF.");
      return;
    }
    setUploadError(null);
    setUploadingKey(emotionKey);
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const base64 = dataUrl.split(",")[1];
      uploadImageMutation.mutate({ key: emotionKey, imageData: base64, mimeType: file.type });
    };
    reader.readAsDataURL(file);
  }

  const uploadedKeys = new Set(imageList.map((i) => i.emotionKey));

  const [newPinStep, setNewPinStep] = useState<"idle" | "current" | "new" | "confirm">("idle");
  const [pinChange, setPinChange] = useState({ current: "", new: "", confirm: "" });
  const [pinChangeMsg, setPinChangeMsg] = useState("");

  const { data: summaryData = [] } = useQuery<SummaryRow[]>({
    queryKey: ["/api/checkins/summary", todayDate],
    queryFn: () => fetch(`/api/checkins/summary?date=${todayDate}`).then((r) => r.json()),
    enabled: unlocked,
  });

  const { data: todayDetail = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins", todayDate],
    queryFn: () => fetch(`/api/checkins?date=${todayDate}`).then((r) => r.json()),
    enabled: unlocked,
  });

  const { data: byPeriodData = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins", byPeriodDate],
    queryFn: () => fetch(`/api/checkins?date=${byPeriodDate}`).then((r) => r.json()),
    enabled: unlocked && byPeriodDate !== todayDate,
  });

  const activePeriodData = byPeriodDate === todayDate ? todayDetail : byPeriodData;

  const { data: trendData = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins/range", trendFrom, trendTo],
    queryFn: () => fetch(`/api/checkins/range?from=${trendFrom}&to=${trendTo}`).then((r) => r.json()),
    enabled: unlocked,
  });

  const { data: exportData = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins/range", exportFrom, exportTo],
    queryFn: () => fetch(`/api/checkins/range?from=${exportFrom}&to=${exportTo}`).then((r) => r.json()),
    enabled: unlocked && tab === "export",
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/checkins/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/checkins"] });
      qc.invalidateQueries({ queryKey: ["/api/checkins/summary"] });
    },
  });

  function handlePin(digit: string) {
    if (lockoutUntil && Date.now() < lockoutUntil) {
      const secs = Math.ceil((lockoutUntil - Date.now()) / 1000);
      setPinError(`Too many attempts. Wait ${secs}s.`);
      return;
    }
    const next = pinInput + digit;
    setPinInput(next);
    setPinError("");
    if (next.length === 4) {
      if (next === settings.pin) {
        setUnlocked(true); setPinInput(""); wrongAttempts.current = 0;
      } else {
        wrongAttempts.current += 1;
        if (wrongAttempts.current >= 3) {
          setLockoutUntil(Date.now() + 30000);
          setPinError("3 wrong attempts. Locked for 30 seconds.");
          wrongAttempts.current = 0;
        } else {
          setPinError("Incorrect PIN. Try again.");
        }
        setPinInput("");
      }
    }
  }

  function updateSettings(patch: Partial<CheckinSettings>) {
    const next = { ...settings, ...patch };
    setSettingsState(next);
    saveSettings(next);
  }

  function exportCSV() {
    const rows = exportData;
    const lines = ["date,period,pupil_id,first_name,emotion,intensity,help,timestamp"];
    rows.forEach((r) => {
      lines.push([
        r.dateLocal, r.periodKey, r.pupilId ?? "", r.firstName,
        r.emotionKey, r.intensity ?? "", r.helpKey ?? "",
        r.timestampUtc ? new Date(r.timestampUtc).toISOString() : "",
      ].join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `checkins_${exportFrom}_to_${exportTo}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  function togglePeriodExpand(pkey: string) {
    setExpandedPeriods((prev) => {
      const next = new Set(prev);
      if (next.has(pkey)) next.delete(pkey);
      else next.add(pkey);
      return next;
    });
  }

  const periodSummary: Record<string, SummaryRow[]> = {};
  for (const row of summaryData) {
    if (!periodSummary[row.periodKey]) periodSummary[row.periodKey] = [];
    periodSummary[row.periodKey].push(row);
  }

  const periodDetail: Record<string, CheckinWithName[]> = {};
  for (const row of todayDetail) {
    if (!periodDetail[row.periodKey]) periodDetail[row.periodKey] = [];
    periodDetail[row.periodKey].push(row);
  }

  const emotionTotals: Record<string, number> = {};
  for (const row of trendData) {
    emotionTotals[row.emotionKey] = (emotionTotals[row.emotionKey] ?? 0) + 1;
  }
  const maxTrend = Math.max(1, ...Object.values(emotionTotals));

  const pupilTrendMap: Record<string, { firstName: string; checkins: CheckinWithName[] }> = {};
  for (const row of trendData) {
    const pid = row.pupilId ?? "unknown";
    if (!pupilTrendMap[pid]) pupilTrendMap[pid] = { firstName: row.firstName, checkins: [] };
    pupilTrendMap[pid].checkins.push(row);
  }
  const pupilTrendList = Object.entries(pupilTrendMap)
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => b.checkins.length - a.checkins.length || a.firstName.localeCompare(b.firstName));

  const byPeriodFiltered = byPeriodSelected
    ? activePeriodData.filter((r) => r.periodKey === byPeriodSelected)
    : activePeriodData;

  const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "today",    label: "Today",      icon: <Calendar size={15} /> },
    { key: "byperiod", label: "By Period",  icon: <BarChart2 size={15} /> },
    { key: "trends",   label: "Trends",     icon: <RefreshCw size={15} /> },
    { key: "export",   label: "Export",     icon: <Download size={15} /> },
    { key: "settings", label: "Settings",   icon: <Settings size={15} /> },
    { key: "setup",    label: "Setup Help", icon: <BookOpen size={15} /> },
  ];

  if (!unlocked) {
    return (
      <main
        className="h-screen w-screen overflow-hidden flex flex-col items-center justify-center gap-6"
        style={{ background: theme.bg, fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif" }}
      >
        <button onClick={() => setLocation("/checkin")} className="absolute top-4 left-4 flex items-center gap-1 text-sm font-semibold opacity-50 hover:opacity-80" style={{ color: theme.text }}>
          <ArrowLeft size={16} /> Back
        </button>
        <h1 className="text-3xl font-bold" style={{ color: theme.text }}>📊 Teacher Dashboard</h1>
        <p className="text-sm opacity-60" style={{ color: theme.text }}>Enter your 4-digit PIN</p>
        <div className="flex gap-3 mb-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl font-bold shadow-sm" style={{ background: theme.card, color: theme.text }}>
              {pinInput[i] ? "●" : "○"}
            </div>
          ))}
        </div>
        {pinError && <p className="text-sm font-semibold text-red-500">{pinError}</p>}
        <div className="grid grid-cols-3 gap-3" style={{ width: 220 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
            <button key={d} data-testid={`pin-${d}`} onClick={() => handlePin(String(d))}
              className="w-16 h-16 rounded-2xl text-2xl font-bold shadow-md transition-transform active:scale-95"
              style={{ background: theme.card, color: theme.text }}>
              {d}
            </button>
          ))}
          <div />
          <button data-testid="pin-0" onClick={() => handlePin("0")}
            className="w-16 h-16 rounded-2xl text-2xl font-bold shadow-md transition-transform active:scale-95"
            style={{ background: theme.card, color: theme.text }}>0</button>
          <button data-testid="pin-back" onClick={() => setPinInput((p) => p.slice(0, -1))}
            className="w-16 h-16 rounded-2xl text-xl font-bold shadow-md transition-transform active:scale-95"
            style={{ background: theme.card, color: theme.text }}>⌫</button>
        </div>
      </main>
    );
  }

  return (
    <main className="h-screen w-screen overflow-hidden flex flex-col"
      style={{ background: theme.bg, fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif" }}>
      <header className="shrink-0 flex items-center gap-2 px-4 py-2 overflow-x-auto" style={{ background: theme.soft }}>
        <button data-testid="dashboard-back" onClick={() => setLocation("/checkin")}
          className="flex items-center gap-1 text-sm font-semibold opacity-60 hover:opacity-100 shrink-0"
          style={{ color: theme.text }}>
          <ArrowLeft size={16} /> Kiosk
        </button>
        <div className="w-px h-5 bg-current opacity-20 shrink-0" />
        {TABS.map((t) => (
          <button key={t.key} data-testid={`tab-${t.key}`} onClick={() => setTab(t.key)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold shrink-0 transition-all"
            style={{ background: tab === t.key ? theme.btn : theme.card, color: tab === t.key ? "#fff" : theme.text }}>
            {t.icon} {t.label}
          </button>
        ))}
      </header>

      <div className="flex-1 overflow-y-auto p-4">

        {/* ── TODAY ──────────────────────────────────────────────── */}
        {tab === "today" && (
          <div className="space-y-3 max-w-4xl mx-auto">
            <div className="flex items-center gap-3 mb-3">
              <h2 className="text-xl font-bold" style={{ color: theme.text }}>Today's Overview</h2>
              <div className="flex items-center gap-1">
                <button onClick={() => setTodayDate(advanceDay(todayDate, -1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronLeft size={16} /></button>
                <span className="text-sm font-semibold px-2" style={{ color: theme.text }}>{todayDate}</span>
                <button onClick={() => setTodayDate(advanceDay(todayDate, 1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronRight size={16} /></button>
              </div>
              <span className="text-xs opacity-50 font-semibold" style={{ color: theme.text }}>
                {todayDetail.length} check-in{todayDetail.length !== 1 ? "s" : ""} total
              </span>
            </div>
            {ALL_PERIOD_KEYS.map((pkey) => {
              const pInfo = periodInfo(pkey);
              const summaryRows = periodSummary[pkey] ?? [];
              const detailRows = periodDetail[pkey] ?? [];
              const isExpanded = expandedPeriods.has(pkey);

              return (
                <div key={pkey} className="rounded-2xl shadow-sm overflow-hidden" style={{ background: theme.card }}>
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3 text-left hover:opacity-90 transition-opacity"
                    onClick={() => togglePeriodExpand(pkey)}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <h3 className="font-bold text-sm" style={{ color: theme.text }}>
                          {pInfo.label}
                        </h3>
                        {"time" in pInfo && pInfo.time
                          ? <span className="font-normal opacity-50 text-xs" style={{ color: theme.text }}>({pInfo.time})</span>
                          : null}
                        {detailRows.length > 0 && (
                          <span className="ml-1 text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ background: theme.btn }}>
                            {detailRows.length} pupil{detailRows.length !== 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      {summaryRows.length === 0 ? (
                        <p className="text-xs opacity-40 font-semibold" style={{ color: theme.text }}>No check-ins yet</p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {summaryRows.map((r) => {
                            const e = emotionInfo(r.emotionKey);
                            return (
                              <span key={r.emotionKey}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold shadow-sm"
                                style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>
                                {e?.emoji} {e?.label ?? r.emotionKey} × {r.count}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <div style={{ color: theme.text }} className="opacity-40 shrink-0">
                      {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </button>

                  <AnimatePresence>
                    {isExpanded && detailRows.length > 0 && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="border-t" style={{ borderColor: theme.soft }}>
                          {detailRows.map((r, i) => {
                            const e = emotionInfo(r.emotionKey);
                            return (
                              <div key={r.id}
                                className="flex items-center gap-3 px-4 py-2.5 border-b last:border-b-0"
                                style={{ borderColor: theme.soft, background: i % 2 === 0 ? "transparent" : `${theme.soft}55` }}>
                                <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white text-xs font-bold"
                                  style={{ background: theme.btn }}>
                                  {r.firstName.charAt(0)}
                                </div>
                                <span className="font-bold text-sm w-28 shrink-0" style={{ color: theme.text }}>{r.firstName}</span>
                                <span className="flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-full"
                                  style={{ background: e ? e.bgFrom : "#eee", color: "#1e1b4b" }}>
                                  {e?.emoji} {e?.label ?? r.emotionKey}
                                </span>
                                <span className="text-xs opacity-50 font-semibold" style={{ color: theme.text }}>{r.timeLocal}</span>
                                {r.helpKey && (
                                  <span className="text-xs opacity-70 font-semibold px-2 py-0.5 rounded-full"
                                    style={{ background: theme.soft, color: theme.text }}>
                                    💬 {r.helpKey.replace(/_/g, " ")}
                                  </span>
                                )}
                                <button data-testid={`delete-checkin-${r.id}`}
                                  onClick={() => deleteMutation.mutate(r.id)}
                                  className="ml-auto p-1 rounded-full opacity-30 hover:opacity-100 hover:text-red-500 transition-all"
                                  style={{ color: theme.text }}>
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}

        {/* ── BY PERIOD ──────────────────────────────────────────── */}
        {tab === "byperiod" && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center flex-wrap gap-3 mb-3">
              <h2 className="text-xl font-bold" style={{ color: theme.text }}>By Period</h2>
              <div className="flex items-center gap-1">
                <button onClick={() => setByPeriodDate(advanceDay(byPeriodDate, -1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronLeft size={16} /></button>
                <span className="text-sm font-semibold px-2" style={{ color: theme.text }}>{byPeriodDate}</span>
                <button onClick={() => setByPeriodDate(advanceDay(byPeriodDate, 1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronRight size={16} /></button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              <button onClick={() => setByPeriodSelected(null)}
                className="px-3 py-1 rounded-full text-sm font-bold"
                style={{ background: !byPeriodSelected ? theme.btn : theme.card, color: !byPeriodSelected ? "#fff" : theme.text }}>All</button>
              {ALL_PERIOD_KEYS.map((pkey) => (
                <button key={pkey} onClick={() => setByPeriodSelected(pkey)}
                  className="px-3 py-1 rounded-full text-sm font-bold"
                  style={{ background: byPeriodSelected === pkey ? theme.btn : theme.card, color: byPeriodSelected === pkey ? "#fff" : theme.text }}>
                  {periodInfo(pkey).label}
                </button>
              ))}
            </div>
            {byPeriodFiltered.length === 0 ? (
              <p className="opacity-50 text-sm" style={{ color: theme.text }}>No check-ins for this date/period.</p>
            ) : (
              <div className="rounded-2xl overflow-hidden shadow-sm" style={{ background: theme.card }}>
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: theme.soft }}>
                      <th className="text-left p-3 font-bold" style={{ color: theme.text }}>Name</th>
                      <th className="text-left p-3 font-bold" style={{ color: theme.text }}>Emotion</th>
                      <th className="text-left p-3 font-bold" style={{ color: theme.text }}>Period</th>
                      <th className="text-left p-3 font-bold" style={{ color: theme.text }}>Time</th>
                      <th className="text-left p-3 font-bold" style={{ color: theme.text }}>Help requested</th>
                      <th className="p-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {byPeriodFiltered.map((r, i) => {
                      const e = emotionInfo(r.emotionKey);
                      return (
                        <tr key={r.id} className="border-t" style={{ borderColor: theme.soft, background: i % 2 === 0 ? "transparent" : `${theme.soft}44` }}>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: theme.btn }}>{r.firstName.charAt(0)}</div>
                              <span className="font-bold" style={{ color: theme.text }}>{r.firstName}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>
                              {e?.emoji} {e?.label ?? r.emotionKey}
                            </span>
                          </td>
                          <td className="p-3 text-xs font-semibold opacity-70" style={{ color: theme.text }}>{periodInfo(r.periodKey).label}</td>
                          <td className="p-3 text-xs font-semibold opacity-70" style={{ color: theme.text }}>{r.timeLocal}</td>
                          <td className="p-3 text-xs font-semibold opacity-70" style={{ color: theme.text }}>
                            {r.helpKey ? r.helpKey.replace(/_/g, " ") : "—"}
                          </td>
                          <td className="p-3">
                            <button data-testid={`delete-checkin-${r.id}`} onClick={() => deleteMutation.mutate(r.id)}
                              className="p-1 rounded-full opacity-30 hover:opacity-100 hover:text-red-500 transition-all"
                              style={{ color: theme.text }}><Trash2 size={13} /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── TRENDS ─────────────────────────────────────────────── */}
        {tab === "trends" && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center flex-wrap gap-3 mb-3">
              <h2 className="text-xl font-bold" style={{ color: theme.text }}>Trends</h2>
              <div className="flex items-center gap-2 text-sm" style={{ color: theme.text }}>
                <label className="font-semibold">From</label>
                <input type="date" value={trendFrom} onChange={(e) => setTrendFrom(e.target.value)}
                  className="rounded-lg px-2 py-1 text-sm font-semibold border-0 shadow-sm"
                  style={{ background: theme.card, color: theme.text }} />
                <label className="font-semibold">To</label>
                <input type="date" value={trendTo} onChange={(e) => setTrendTo(e.target.value)}
                  className="rounded-lg px-2 py-1 text-sm font-semibold border-0 shadow-sm"
                  style={{ background: theme.card, color: theme.text }} />
              </div>
              <div className="flex rounded-xl overflow-hidden shadow-sm">
                <button
                  data-testid="trend-view-emotion"
                  onClick={() => setTrendView("emotion")}
                  className="px-3 py-1.5 text-sm font-bold transition-all"
                  style={{ background: trendView === "emotion" ? theme.btn : theme.card, color: trendView === "emotion" ? "#fff" : theme.text }}>
                  By Emotion
                </button>
                <button
                  data-testid="trend-view-pupil"
                  onClick={() => setTrendView("pupil")}
                  className="px-3 py-1.5 text-sm font-bold transition-all flex items-center gap-1"
                  style={{ background: trendView === "pupil" ? theme.btn : theme.card, color: trendView === "pupil" ? "#fff" : theme.text }}>
                  <User size={13} /> By Pupil
                </button>
              </div>
            </div>

            {trendView === "emotion" && (
              <div className="rounded-2xl p-4 shadow-sm space-y-3" style={{ background: theme.card }}>
                <p className="text-xs font-bold opacity-50 uppercase tracking-wide mb-3" style={{ color: theme.text }}>
                  All check-ins {trendFrom} → {trendTo} · {trendData.length} total
                </p>
                {EMOTIONS.map((e) => {
                  const count = emotionTotals[e.key] ?? 0;
                  if (!settings.showNostalgia && e.key === "nostalgia") return null;
                  return (
                    <div key={e.key} className="flex items-center gap-3">
                      <span className="w-32 text-sm font-bold shrink-0" style={{ color: theme.text }}>{e.emoji} {e.label}</span>
                      <div className="flex-1 rounded-full h-6 overflow-hidden" style={{ background: theme.soft }}>
                        <div className="h-full rounded-full flex items-center pl-2 transition-all duration-500"
                          style={{ width: `${(count / maxTrend) * 100}%`, background: e.border, minWidth: count > 0 ? 24 : 0 }}>
                          {count > 0 && <span className="text-white text-xs font-bold">{count}</span>}
                        </div>
                      </div>
                      <span className="w-8 text-sm font-bold text-right shrink-0" style={{ color: theme.text }}>{count}</span>
                    </div>
                  );
                })}
                {Object.keys(emotionTotals).length === 0 && (
                  <p className="opacity-50 text-sm" style={{ color: theme.text }}>No data for this date range.</p>
                )}
              </div>
            )}

            {trendView === "pupil" && (
              <div className="space-y-2">
                <p className="text-xs font-bold opacity-50 uppercase tracking-wide mb-3" style={{ color: theme.text }}>
                  {pupilTrendList.length} pupil{pupilTrendList.length !== 1 ? "s" : ""} checked in · {trendData.length} total check-ins
                </p>
                {pupilTrendList.length === 0 && (
                  <p className="opacity-50 text-sm" style={{ color: theme.text }}>No data for this date range.</p>
                )}
                {pupilTrendList.map(({ id, firstName, checkins }) => {
                  const isOpen = expandedPupil === id;
                  const pupilEmotionCounts: Record<string, number> = {};
                  for (const c of checkins) {
                    pupilEmotionCounts[c.emotionKey] = (pupilEmotionCounts[c.emotionKey] ?? 0) + 1;
                  }
                  const topEmotion = Object.entries(pupilEmotionCounts).sort((a, b) => b[1] - a[1])[0];
                  const topE = topEmotion ? emotionInfo(topEmotion[0]) : null;
                  const sortedCheckins = [...checkins].sort((a, b) =>
                    new Date(b.timestampUtc!).getTime() - new Date(a.timestampUtc!).getTime()
                  );

                  return (
                    <div key={id} className="rounded-2xl overflow-hidden shadow-sm" style={{ background: theme.card }}>
                      <button
                        data-testid={`pupil-trend-${id}`}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:opacity-90 transition-opacity"
                        onClick={() => setExpandedPupil(isOpen ? null : id)}
                      >
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                          style={{ background: theme.btn }}>
                          {firstName.charAt(0)}
                        </div>
                        <span className="font-bold w-28 shrink-0" style={{ color: theme.text }}>{firstName}</span>
                        <div className="flex flex-wrap gap-1.5 flex-1">
                          {Object.entries(pupilEmotionCounts)
                            .sort((a, b) => b[1] - a[1])
                            .map(([ekey, cnt]) => {
                              const e = emotionInfo(ekey);
                              return (
                                <span key={ekey}
                                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-bold"
                                  style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>
                                  {e?.emoji} {cnt}
                                </span>
                              );
                            })}
                        </div>
                        <span className="text-xs font-semibold opacity-50 shrink-0" style={{ color: theme.text }}>
                          {checkins.length} check-in{checkins.length !== 1 ? "s" : ""}
                        </span>
                        <div style={{ color: theme.text }} className="opacity-40 shrink-0">
                          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                      </button>

                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="border-t" style={{ borderColor: theme.soft }}>
                              {sortedCheckins.map((c, i) => {
                                const e = emotionInfo(c.emotionKey);
                                return (
                                  <div key={c.id}
                                    className="flex items-center gap-3 px-4 py-2 border-b last:border-b-0 text-sm"
                                    style={{ borderColor: theme.soft, background: i % 2 === 0 ? "transparent" : `${theme.soft}55` }}>
                                    <span className="w-20 font-semibold opacity-60 text-xs shrink-0" style={{ color: theme.text }}>
                                      {fmtDate(c.dateLocal)}
                                    </span>
                                    <span className="text-xs opacity-50 w-12 shrink-0" style={{ color: theme.text }}>{c.timeLocal}</span>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold"
                                      style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>
                                      {e?.emoji} {e?.label ?? c.emotionKey}
                                    </span>
                                    <span className="text-xs opacity-50 shrink-0" style={{ color: theme.text }}>
                                      {periodInfo(c.periodKey).label}
                                    </span>
                                    {c.helpKey && (
                                      <span className="text-xs opacity-60 px-2 py-0.5 rounded-full"
                                        style={{ background: theme.soft, color: theme.text }}>
                                        💬 {c.helpKey.replace(/_/g, " ")}
                                      </span>
                                    )}
                                    <button data-testid={`delete-checkin-${c.id}`} onClick={() => deleteMutation.mutate(c.id)}
                                      className="ml-auto p-1 rounded-full opacity-30 hover:opacity-100 hover:text-red-500 transition-all"
                                      style={{ color: theme.text }}><Trash2 size={12} /></button>
                                  </div>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── EXPORT ─────────────────────────────────────────────── */}
        {tab === "export" && (
          <div className="max-w-2xl mx-auto space-y-4">
            <h2 className="text-xl font-bold mb-4" style={{ color: theme.text }}>Export CSV</h2>
            <div className="rounded-2xl p-5 shadow-sm space-y-4" style={{ background: theme.card }}>
              <div className="flex flex-wrap gap-4 items-center text-sm" style={{ color: theme.text }}>
                <div className="flex items-center gap-2">
                  <label className="font-bold">From</label>
                  <input type="date" value={exportFrom} onChange={(e) => setExportFrom(e.target.value)}
                    className="rounded-lg px-2 py-1 border-0 shadow-sm font-semibold"
                    style={{ background: theme.soft, color: theme.text }} />
                </div>
                <div className="flex items-center gap-2">
                  <label className="font-bold">To</label>
                  <input type="date" value={exportTo} onChange={(e) => setExportTo(e.target.value)}
                    className="rounded-lg px-2 py-1 border-0 shadow-sm font-semibold"
                    style={{ background: theme.soft, color: theme.text }} />
                </div>
              </div>
              <p className="text-sm opacity-60" style={{ color: theme.text }}>
                {exportData.length > 0 ? `${exportData.length} check-ins found in this range.` : "Select a date range above."}
              </p>
              <button data-testid="export-csv-btn" onClick={exportCSV}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-white shadow transition-transform active:scale-95"
                style={{ background: theme.btn }}>
                <Download size={18} /> Download CSV
              </button>
              <p className="text-xs opacity-50" style={{ color: theme.text }}>
                Columns: date, period, pupil_id, first_name, emotion, intensity, help, timestamp
              </p>
            </div>
          </div>
        )}

        {/* ── SETTINGS ───────────────────────────────────────────── */}
        {tab === "settings" && (
          <div className="max-w-xl mx-auto space-y-4">
            <h2 className="text-xl font-bold mb-4" style={{ color: theme.text }}>Settings</h2>
            <div className="rounded-2xl p-5 shadow-sm space-y-4" style={{ background: theme.card }}>
              {[
                { key: "showHelp",      label: "Show 'What would help?' screen", desc: "Gives pupils an optional second step" },
                { key: "showNostalgia", label: "Show Nostalgia emotion",          desc: "Adds a 10th emotion card" },
                { key: "allowRecheck",  label: "Allow re-check in same period",   desc: "Lets pupils check in more than once per period" },
              ].map((opt) => (
                <div key={opt.key} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-sm" style={{ color: theme.text }}>{opt.label}</p>
                    <p className="text-xs opacity-60" style={{ color: theme.text }}>{opt.desc}</p>
                  </div>
                  <button data-testid={`setting-${opt.key}`}
                    onClick={() => updateSettings({ [opt.key]: !settings[opt.key as keyof CheckinSettings] } as Partial<CheckinSettings>)}
                    className="w-12 h-6 rounded-full transition-all shrink-0 relative"
                    style={{ background: settings[opt.key as keyof CheckinSettings] ? theme.btn : theme.soft }}>
                    <div className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all"
                      style={{ left: settings[opt.key as keyof CheckinSettings] ? "calc(100% - 22px)" : "2px" }} />
                  </button>
                </div>
              ))}
              <div className="border-t pt-4" style={{ borderColor: theme.soft }}>
                <p className="font-bold text-sm mb-2" style={{ color: theme.text }}>Theme</p>
                <div className="flex gap-3">
                  {Object.entries(CHECKIN_THEMES).map(([name, t]) => (
                    <button key={name}
                      data-testid={`theme-${name.replace(/\s+/g, "-").toLowerCase()}`}
                      onClick={() => updateSettings({ theme: name as ThemeName })}
                      className="w-10 h-10 rounded-full border-4 transition-all"
                      style={{ background: t.accent, borderColor: settings.theme === name ? t.text : "transparent" }}
                      title={name} />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: theme.soft }}>
                <div>
                  <p className="font-bold text-sm" style={{ color: theme.text }}>Reduce motion</p>
                  <p className="text-xs opacity-60" style={{ color: theme.text }}>Replaces animations with simple fades</p>
                </div>
                <button data-testid="setting-reduceMotion"
                  onClick={() => updateSettings({ reduceMotion: !settings.reduceMotion })}
                  className="w-12 h-6 rounded-full transition-all shrink-0 relative"
                  style={{ background: settings.reduceMotion ? theme.btn : theme.soft }}>
                  <div className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all"
                    style={{ left: settings.reduceMotion ? "calc(100% - 22px)" : "2px" }} />
                </button>
              </div>
            </div>
            <div className="rounded-2xl p-5 shadow-sm space-y-3" style={{ background: theme.card }}>
              <p className="font-bold text-sm" style={{ color: theme.text }}>Change PIN</p>
              {newPinStep === "idle" ? (
                <button data-testid="change-pin-btn"
                  onClick={() => { setNewPinStep("current"); setPinChange({ current: "", new: "", confirm: "" }); setPinChangeMsg(""); }}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-white"
                  style={{ background: theme.btn }}>Change PIN</button>
              ) : (
                <div className="space-y-2">
                  <input type="password" maxLength={4}
                    placeholder={newPinStep === "current" ? "Current PIN" : newPinStep === "new" ? "New PIN (4 digits)" : "Confirm new PIN"}
                    className="w-full rounded-lg px-3 py-2 text-sm font-bold border-0 shadow-sm"
                    style={{ background: theme.soft, color: theme.text }}
                    value={newPinStep === "current" ? pinChange.current : newPinStep === "new" ? pinChange.new : pinChange.confirm}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "").slice(0, 4);
                      if (newPinStep === "current") setPinChange((p) => ({ ...p, current: val }));
                      else if (newPinStep === "new") setPinChange((p) => ({ ...p, new: val }));
                      else setPinChange((p) => ({ ...p, confirm: val }));
                    }} />
                  <div className="flex gap-2">
                    <button onClick={() => {
                      if (newPinStep === "current") {
                        if (pinChange.current === settings.pin) setNewPinStep("new");
                        else setPinChangeMsg("Incorrect current PIN.");
                      } else if (newPinStep === "new") {
                        if (pinChange.new.length === 4) setNewPinStep("confirm");
                        else setPinChangeMsg("PIN must be 4 digits.");
                      } else {
                        if (pinChange.new === pinChange.confirm) {
                          updateSettings({ pin: pinChange.new });
                          setNewPinStep("idle");
                          setPinChangeMsg("PIN changed successfully.");
                        } else { setPinChangeMsg("PINs don't match."); }
                      }
                    }} className="px-3 py-1.5 rounded-lg text-sm font-bold text-white" style={{ background: theme.btn }}>Next</button>
                    <button onClick={() => { setNewPinStep("idle"); setPinChangeMsg(""); }}
                      className="px-3 py-1.5 rounded-lg text-sm font-bold opacity-60" style={{ color: theme.text }}>Cancel</button>
                  </div>
                  {pinChangeMsg && <p className="text-sm font-semibold" style={{ color: pinChangeMsg.includes("success") ? "#16a34a" : "#dc2626" }}>{pinChangeMsg}</p>}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── SETUP / IMAGE UPLOAD ──────────────────────────────── */}
        {tab === "setup" && (
          <div className="max-w-3xl mx-auto space-y-5">
            {/* Image Manager */}
            <div className="rounded-2xl overflow-hidden shadow-sm" style={{ background: theme.card }}>
              <div className="px-5 py-4 flex items-center justify-between" style={{ background: theme.soft }}>
                <div>
                  <h2 className="text-lg font-bold" style={{ color: theme.text }}>📸 Emotion Image Manager</h2>
                  <p className="text-xs opacity-60 mt-0.5" style={{ color: theme.text }}>
                    Images saved here are stored in the database — they survive publishing and redeployment.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: theme.btn + "33", color: theme.btn }}>
                    {uploadedKeys.size} / {EMOTIONS.length} uploaded
                  </span>
                  <button data-testid="refresh-images-btn" onClick={() => refetchImages()}
                    className="p-2 rounded-xl transition-all hover:opacity-70"
                    style={{ background: theme.card, color: theme.text }}>
                    <RefreshCw size={15} />
                  </button>
                </div>
              </div>

              {uploadError && (
                <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 bg-red-50 text-red-600">
                  <XCircle size={16} className="shrink-0" />
                  {uploadError}
                  <button onClick={() => setUploadError(null)} className="ml-auto"><X size={14} /></button>
                </div>
              )}

              <div className="p-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {EMOTIONS.map((e) => {
                  const isUploaded = uploadedKeys.has(e.key);
                  const meta = imageList.find((i) => i.emotionKey === e.key);
                  const isUploading = uploadingKey === e.key;

                  return (
                    <div key={e.key}
                      data-testid={`image-card-${e.key}`}
                      className="rounded-2xl overflow-hidden border-2 transition-all"
                      style={{
                        background: theme.soft,
                        borderColor: isUploaded ? "#22c55e" : theme.card,
                      }}>
                      <div className="relative aspect-square w-full overflow-hidden" style={{ background: `linear-gradient(135deg, ${e.bgFrom}, ${e.bgTo})` }}>
                        {isUploaded ? (
                          <img
                            src={`/api/insideout/${e.key}?t=${Date.now()}`}
                            alt={e.label}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1 opacity-50">
                            <FileImage size={32} style={{ color: e.border }} />
                            <span className="text-xs font-bold" style={{ color: e.border }}>No image</span>
                          </div>
                        )}
                        {isUploading && (
                          <div className="absolute inset-0 flex items-center justify-center" style={{ background: "#00000044" }}>
                            <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
                          </div>
                        )}
                        {isUploaded && !isUploading && (
                          <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-green-500 flex items-center justify-center shadow">
                            <CheckCircle size={14} className="text-white" />
                          </div>
                        )}
                      </div>

                      <div className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-base">{e.emoji}</span>
                          <span className="font-bold text-sm" style={{ color: theme.text }}>{e.label}</span>
                        </div>
                        {meta && (
                          <p className="text-xs opacity-50 mb-2" style={{ color: theme.text }}>
                            {meta.sizeBytes ? `${(meta.sizeBytes / 1024).toFixed(0)} KB` : ""}
                            {meta.updatedAt ? ` · ${new Date(meta.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
                          </p>
                        )}
                        <div className="flex gap-1.5 mt-1.5">
                          <button
                            data-testid={`upload-btn-${e.key}`}
                            disabled={isUploading}
                            onClick={() => fileInputRefs.current[e.key]?.click()}
                            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl text-xs font-bold text-white transition-all active:scale-95 disabled:opacity-50"
                            style={{ background: theme.btn }}>
                            <Upload size={12} /> {isUploaded ? "Replace" : "Upload"}
                          </button>
                          {isUploaded && (
                            <button
                              data-testid={`remove-btn-${e.key}`}
                              disabled={deleteImageMutation.isPending}
                              onClick={() => deleteImageMutation.mutate(e.key)}
                              className="p-1.5 rounded-xl text-xs font-bold transition-all active:scale-95 disabled:opacity-50"
                              style={{ background: "#fee2e2", color: "#dc2626" }}>
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                        <input
                          ref={(el) => { fileInputRefs.current[e.key] = el; }}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={(ev) => {
                            const file = ev.target.files?.[0];
                            if (file) handleFileSelect(e.key, file);
                            ev.target.value = "";
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-5 pb-4">
                <p className="text-xs opacity-50 font-semibold" style={{ color: theme.text }}>
                  Accepted formats: PNG · JPG · WEBP · GIF · Max 3 MB per image
                </p>
              </div>
            </div>

            {/* Print guide */}
            <div className="rounded-2xl p-5 shadow-sm print-area" style={{ background: theme.card }}>
              <style>{`@media print { body > *:not(.print-area) { display: none !important; } .no-print { display: none !important; } }`}</style>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-base" style={{ color: theme.text }}>📋 Quick Setup Guide</h3>
                <button data-testid="print-setup-btn" onClick={() => window.print()}
                  className="no-print flex items-center gap-2 px-3 py-1.5 rounded-xl font-bold text-white text-sm shadow"
                  style={{ background: theme.btn }}>
                  <Printer size={14} /> Print
                </button>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-sm" style={{ color: theme.text }}>
                <li>Open <strong>Teacher Dashboard → Setup Help</strong> tab.</li>
                <li>For each Inside Out character, tap <strong>Upload</strong> and pick the image from your computer.</li>
                <li>The image is saved to the database — it will appear on the kiosk immediately and persist after publishing.</li>
                <li>If you need to swap an image, tap <strong>Replace</strong>. To remove it, tap the <Trash2 size={11} className="inline" /> bin icon.</li>
              </ol>
              <div className="mt-4 p-3 rounded-xl text-xs font-semibold space-y-1" style={{ background: theme.soft, color: theme.text }}>
                <p className="font-bold opacity-70 uppercase tracking-wide text-xs mb-1">Character → Emotion key</p>
                <div className="grid grid-cols-2 gap-x-4">
                  {EMOTIONS.map((e) => (
                    <span key={e.key}>{e.emoji} {e.label} → <code>{e.key}</code></span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
