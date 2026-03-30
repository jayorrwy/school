import { useState, useRef, useEffect, type ReactNode } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Download, Printer, CheckCircle, XCircle, ChevronLeft, ChevronRight,
  Trash2, BarChart2, Calendar, Settings, RefreshCw,
  ChevronDown, ChevronUp, User, Upload, X, FileImage, HeartPulse,
  Pencil, Check, Eye, Users, PieChart, MessageSquare,
} from "lucide-react";
import {
  BarChart, Bar, LineChart, Line, PieChart as RechartsPieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid, ReferenceLine, LabelList,
} from "recharts";
import { apiRequest } from "@/lib/queryClient";
import {
  EMOTIONS, PERIODS, CONTEXT_OPTIONS, CONCERN_EMOTIONS, HIGH_CONCERN,
  CHECKIN_THEMES, FOLLOW_UP_STATUSES, loadSettings, saveSettings, getPeriodKey, hashPin,
  type ThemeName, type CheckinSettings, type FollowUpStatusKey,
} from "@/modules/checkin/constants";
import type { Checkin } from "@shared/schema";

type CheckinWithName = Checkin & { firstName: string };
type SummaryRow = { periodKey: string; emotionKey: string; count: number };
type Tab = "today" | "wellbeing" | "byperiod" | "trends" | "profiles" | "export" | "settings" | "setup";
type TrendSubView = "timeline" | "overview" | "context" | "heatmap";

const ALL_PERIOD_KEYS = [...PERIODS.map((p) => p.key), "OTHER"] as const;
const POSITIVE_EMOTIONS = new Set(["joy", "nostalgia"]);

function moodScore(emotionKey: string): number {
  if (["joy", "nostalgia"].includes(emotionKey)) return 2;
  if (["envy", "embarrassment", "ennui", "disgust"].includes(emotionKey)) return -1;
  if (["sadness", "anger", "fear", "anxiety"].includes(emotionKey)) return -2;
  return 0;
}

function todayStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
}
function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(d);
}
function emotionInfo(key: string) { return EMOTIONS.find((e) => e.key === key); }
function contextInfo(key: string) { return CONTEXT_OPTIONS.find((c) => c.key === key); }
function followUpInfo(key: string | null | undefined) {
  return FOLLOW_UP_STATUSES.find((status) => status.key === key) ?? FOLLOW_UP_STATUSES[0];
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
  return new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}
function fmtDateShort(s: string) {
  return new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
function fmtDateTick(s: string) {
  return new Date(s + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });
}
function trunc(s: string | null | undefined, n: number) {
  if (!s) return "—";
  return s.length > n ? s.slice(0, n) + "…" : s;
}
function getDaysInRange(from: string, to: string): string[] {
  const days: string[] = [];
  const cur = new Date(from + "T12:00:00Z");
  const end = new Date(to + "T12:00:00Z");
  while (cur <= end) { days.push(cur.toISOString().slice(0, 10)); cur.setDate(cur.getDate() + 1); }
  return days;
}
function topEntry<T extends string>(map: Record<T, number>): T | null {
  let best: T | null = null; let max = 0;
  for (const [k, v] of Object.entries(map) as [T, number][]) { if (v > max) { max = v; best = k; } }
  return best;
}

function intensityLabel(value: number | null | undefined): string {
  if (value === 3) return "Big";
  if (value === 2) return "Medium";
  if (value === 1) return "Small";
  return "Unrated";
}

function intensityTone(value: number | null | undefined) {
  if (value === 3) return { color: "#dc2626", bg: "rgba(220,38,38,0.14)" };
  if (value === 2) return { color: "#d97706", bg: "rgba(217,119,6,0.14)" };
  if (value === 1) return { color: "#2563eb", bg: "rgba(37,99,235,0.14)" };
  return { color: "#64748b", bg: "rgba(100,116,139,0.14)" };
}

function IntensityMeter({ value }: { value: number | null | undefined }) {
  const tone = intensityTone(value);
  return (
    <div className="inline-flex items-center gap-2">
      <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: tone.bg, color: tone.color }}>
        {intensityLabel(value)}
      </span>
      <span className="inline-flex items-end gap-1 rounded-full px-2 py-1" style={{ background: "rgba(255,255,255,0.04)" }}>
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className="w-2 rounded-full"
            style={{
              height: `${7 + step * 4}px`,
              background: (value ?? 0) >= step ? tone.color : "rgba(148,163,184,0.28)",
            }}
          />
        ))}
      </span>
    </div>
  );
}

function EmotionImagePanel({
  emotion,
  className = "",
  fallbackInitial,
}: {
  emotion: ReturnType<typeof emotionInfo>;
  className?: string;
  fallbackInitial?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  if (!emotion) {
    return (
      <div className={`relative overflow-hidden ${className}`} style={{ background: "linear-gradient(135deg, rgba(148,163,184,0.24), rgba(71,85,105,0.22))" }}>
        <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/10" />
        <div className="relative z-10 flex h-full items-center justify-center text-2xl font-black text-slate-200">
          {fallbackInitial ?? "?"}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, ${emotion.bgFrom}, ${emotion.bgTo})` }}>
      {!imgFailed ? (
        <>
          <img
            src={`/api/insideout/${emotion.key}`}
            alt={emotion.label}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgFailed(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${imgLoaded ? "opacity-100" : "opacity-0"}`}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/12 to-transparent" />
        </>
      ) : null}
      {imgFailed ? (
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-white/10 to-transparent" />
      ) : null}
      <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/30 to-transparent" />
      <div className="relative z-10 flex h-full items-end p-3">
        <div className="rounded-2xl px-2.5 py-1.5 text-white shadow-sm" style={{ background: "rgba(15,23,42,0.46)", backdropFilter: "blur(4px)" }}>
          <div className="text-lg font-black leading-none">{emotion.emoji}</div>
        </div>
      </div>
    </div>
  );
}

function EmotionTextBlock({
  emotion,
  dateText,
  extra,
  theme,
}: {
  emotion: ReturnType<typeof emotionInfo>;
  dateText?: string;
  extra?: ReactNode;
  theme: ThemeObj;
}) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-black leading-tight" style={{ color: theme.text }}>{emotion?.label ?? "Emotion"}</p>
          <p className="mt-1 text-sm font-semibold opacity-80" style={{ color: theme.text }}>{emotion?.childLabel ?? "Feeling"}</p>
        </div>
        {dateText ? <span className="text-xs font-semibold opacity-45 shrink-0" style={{ color: theme.text }}>{dateText}</span> : null}
      </div>
      {emotion?.helperText ? (
        <div className="mt-2 rounded-2xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.06)" }}>
          <p className="text-sm leading-relaxed font-medium" style={{ color: theme.text }}>{emotion.helperText}</p>
        </div>
      ) : null}
      {extra ? <div className="mt-3">{extra}</div> : null}
    </div>
  );
}

// ── Shared prop types for note-editing sub-components ────────────────────────
type ThemeObj = (typeof CHECKIN_THEMES)[keyof typeof CHECKIN_THEMES];

interface NoteHandlerProps {
  theme: ThemeObj;
  editingNoteId: string | null;
  teacherNoteInput: string;
  setEditingNoteId: (id: string | null) => void;
  setTeacherNoteInput: (v: string) => void;
  updateTeacherNoteMutation: { mutate: (args: { id: string; teacherNote: string }) => void; isPending: boolean };
}

// ── Module-level sub-components (must NOT be defined inside the parent) ───────

function TeacherNoteSection({
  checkin, theme, editingNoteId, teacherNoteInput,
  setEditingNoteId, setTeacherNoteInput, updateTeacherNoteMutation,
}: { checkin: CheckinWithName } & NoteHandlerProps) {
  const isEditing = editingNoteId === checkin.id;
  return (
    <div className="mt-2 pt-2 border-t" style={{ borderColor: theme.soft }}>
      <div className="flex items-start gap-2">
        <span className="text-xs font-bold opacity-50 shrink-0 mt-0.5" style={{ color: theme.text }}>📝 Teacher:</span>
        {isEditing ? (
          <div className="flex-1 space-y-1.5">
            <textarea
              autoFocus
              value={teacherNoteInput}
              onChange={(e) => setTeacherNoteInput(e.target.value)}
              rows={2}
              className="w-full rounded-xl px-3 py-2 text-sm resize-none outline-none"
              style={{ background: theme.soft, color: theme.text, fontFamily: "inherit" }}
              placeholder="Add your observation here..."
            />
            <div className="flex gap-2">
              <button
                onClick={() => updateTeacherNoteMutation.mutate({ id: checkin.id, teacherNote: teacherNoteInput })}
                disabled={updateTeacherNoteMutation.isPending}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white"
                style={{ background: "#16a34a" }}>
                <Check size={12} /> Save
              </button>
              <button
                onClick={() => { setEditingNoteId(null); setTeacherNoteInput(""); }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold opacity-60"
                style={{ color: theme.text }}>
                Cancel
              </button>
            </div>
          </div>
        ) : checkin.teacherNote ? (
          <div className="flex-1 flex items-start gap-2">
            <span className="text-xs italic flex-1" style={{ color: theme.text }}>{checkin.teacherNote}</span>
            <button
              onClick={() => { setEditingNoteId(checkin.id); setTeacherNoteInput(checkin.teacherNote ?? ""); }}
              className="p-1 rounded-lg opacity-40 hover:opacity-80 shrink-0"
              style={{ color: theme.text }}>
              <Pencil size={12} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => { setEditingNoteId(checkin.id); setTeacherNoteInput(checkin.teacherNote ?? ""); }}
            className="text-xs font-semibold opacity-40 hover:opacity-80 flex items-center gap-1"
            style={{ color: theme.text }}>
            <Pencil size={11} /> Add note
          </button>
        )}
      </div>
    </div>
  );
}

function ContextNoteBadges({
  checkin, theme, compact = false,
}: { checkin: CheckinWithName; theme: ThemeObj; compact?: boolean }) {
  const ctx = checkin.contextKey ? contextInfo(checkin.contextKey) : null;
  if (!ctx && !checkin.note && !checkin.teacherNote) return null;
  return (
    <div className={`flex flex-col gap-0.5 ${compact ? "mt-0.5" : "mt-1"}`}>
      {ctx && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold w-fit"
          style={{ background: ctx.bgTo, color: "#1e1b4b" }}>{ctx.emoji} {ctx.label}</span>
      )}
      {checkin.note && <span className="text-xs italic opacity-70" style={{ color: theme.text }}>💬 "{checkin.note}"</span>}
      {!compact && checkin.teacherNote && <span className="text-xs italic opacity-60 mt-0.5" style={{ color: theme.text }}>📝 {checkin.teacherNote}</span>}
    </div>
  );
}

function SpeechBubbleNote({
  checkin, theme, editingNoteId, teacherNoteInput,
  setEditingNoteId, setTeacherNoteInput, updateTeacherNoteMutation,
}: { checkin: CheckinWithName } & NoteHandlerProps) {
  const e = emotionInfo(checkin.emotionKey);
  const ctx = checkin.contextKey ? contextInfo(checkin.contextKey) : null;
  const noteHandlers: NoteHandlerProps = { theme, editingNoteId, teacherNoteInput, setEditingNoteId, setTeacherNoteInput, updateTeacherNoteMutation };
  return (
    <div className="rounded-2xl p-4 shadow-sm border" style={{ background: theme.card, borderColor: `${theme.soft}88` }}>
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0" style={{ background: theme.btn }}>
          {checkin.firstName.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className="font-bold text-sm" style={{ color: theme.text }}>{checkin.firstName}</span>
            {e && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: e.bgTo, color: "#1e1b4b" }}>{e.emoji} {e.label}</span>}
            {ctx && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: ctx.bgTo, color: "#1e1b4b" }}>{ctx.emoji} {ctx.label}</span>}
            <span className="text-xs opacity-40 font-semibold ml-auto" style={{ color: theme.text }}>{fmtDateShort(checkin.dateLocal)} · {periodInfo(checkin.periodKey).label}</span>
          </div>
          <div className="rounded-xl px-4 py-3 relative" style={{ background: theme.soft }}>
            <span className="absolute top-1 left-2 text-2xl opacity-20" style={{ color: theme.text, lineHeight: 1 }}>"</span>
            <p className="text-sm pl-3 leading-relaxed" style={{ color: theme.text, fontStyle: "italic" }}>{checkin.note}</p>
            <span className="absolute bottom-0 right-3 text-2xl opacity-20" style={{ color: theme.text, lineHeight: 1 }}>"</span>
          </div>
          <div className="mt-2">
            <TeacherNoteSection checkin={checkin} {...noteHandlers} />
          </div>
        </div>
      </div>
    </div>
  );
}

function WellbeingCard({
  r, muted = false, isRepeated = false, theme, editingNoteId, teacherNoteInput,
  setEditingNoteId, setTeacherNoteInput, updateTeacherNoteMutation,
  reviewMutation, deleteMutation, followUpStatus, followUpMutation,
}: {
  r: CheckinWithName;
  muted?: boolean;
  isRepeated?: boolean;
  reviewMutation: { mutate: (args: { id: string; reviewed: boolean }) => void; isPending: boolean };
  deleteMutation: { mutate: (id: string) => void };
  followUpStatus: FollowUpStatusKey;
  followUpMutation: { mutate: (args: { id: string; status: FollowUpStatusKey }) => void; isPending: boolean };
} & NoteHandlerProps) {
  const e = emotionInfo(r.emotionKey);
  const isHigh = HIGH_CONCERN.has(r.emotionKey);
  const ctx = r.contextKey ? contextInfo(r.contextKey) : null;
  const followUp = followUpInfo(followUpStatus);
  const noteHandlers: NoteHandlerProps = { theme, editingNoteId, teacherNoteInput, setEditingNoteId, setTeacherNoteInput, updateTeacherNoteMutation };
  return (
    <div className="rounded-2xl shadow-sm overflow-hidden transition-opacity" style={{ background: theme.card, opacity: muted ? 0.6 : 1 }}>
      <div className="flex items-stretch border-b" style={{ borderColor: theme.soft }}>
        <EmotionImagePanel emotion={e} fallbackInitial={r.firstName.charAt(0)} className="w-28 shrink-0" />
        <div className="flex-1 p-4">
          <EmotionTextBlock
            emotion={e}
            dateText={`${r.timeLocal} - ${periodInfo(r.periodKey).label}`}
            theme={theme}
            extra={
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-base" style={{ color: theme.text }}>{r.firstName}</span>
                <IntensityMeter value={r.intensity} />
                {isRepeated ? <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">Repeated concern</span> : null}
                {ctx ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: ctx.bgTo, color: "#1e1b4b" }}>{ctx.label}</span> : null}
              </div>
            }
          />
        </div>
      </div>
      <div className="px-4 pt-3 pb-1">
        <div className="flex items-center gap-3 flex-wrap">
          {!muted && <div className={`w-3 h-3 rounded-full shrink-0 ${isHigh ? "bg-red-500" : "bg-amber-400"}`} />}
          {muted && <Eye size={14} className="opacity-40 shrink-0" style={{ color: theme.text }} />}
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ background: theme.btn }}>{r.firstName.charAt(0)}</div>
          <span className="font-bold text-base" style={{ color: theme.text }}>{r.firstName}</span>
          {isRepeated && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">🔁 Repeated concern</span>}
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-bold" style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>{e?.emoji} {e?.label ?? r.emotionKey}</span>
          {r.intensity ? <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: `${theme.btn}18`, color: theme.text }}>{intensityLabel(r.intensity)}</span> : null}
          <span className="text-xs opacity-50 font-semibold" style={{ color: theme.text }}>{r.timeLocal}</span>
          <span className="text-xs opacity-50 font-semibold" style={{ color: theme.text }}>{periodInfo(r.periodKey).label}</span>
          <div className="ml-auto flex items-center gap-1">
            {!muted ? (
              <button
                data-testid={`mark-seen-${r.id}`}
                onClick={() => reviewMutation.mutate({ id: r.id, reviewed: true })}
                disabled={reviewMutation.isPending}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95"
                style={{ background: "#dcfce7", color: "#16a34a" }}>
                <Check size={12} /> Mark as seen
              </button>
            ) : (
              <button
                onClick={() => reviewMutation.mutate({ id: r.id, reviewed: false })}
                className="text-xs opacity-40 hover:opacity-70 px-2 py-1 rounded-full font-semibold"
                style={{ color: theme.text }}>
                Undo
              </button>
            )}
            <button
              onClick={() => deleteMutation.mutate(r.id)}
              className="p-1 rounded-full opacity-20 hover:opacity-80 hover:text-red-500 transition-all"
              style={{ color: theme.text }}>
              <Trash2 size={13} />
            </button>
          </div>
        </div>
        {(ctx || r.note) && (
          <div className="pl-11 mt-1.5 flex flex-col gap-1">
            {ctx && <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold w-fit" style={{ background: ctx.bgTo, color: "#1e1b4b" }}>{ctx.emoji} {ctx.label}</span>}
            {r.note && <span className="text-sm italic opacity-80" style={{ color: theme.text }}>💬 "{r.note}"</span>}
          </div>
        )}
        {r.helpKey && (
          <div className="pl-11 mt-1">
            <span className="text-xs px-2 py-0.5 rounded-full font-semibold opacity-70" style={{ background: theme.soft, color: theme.text }}>🤝 {r.helpKey.replace(/_/g, " ")}</span>
          </div>
        )}
        {!muted && (
          <div className="pl-11 mt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold opacity-60" style={{ color: theme.text }}>Follow-up:</span>
            {FOLLOW_UP_STATUSES.map((status) => (
              <button
                key={status.key}
                onClick={() => followUpMutation.mutate({ id: r.id, status: status.key })}
                disabled={followUpMutation.isPending}
                className="px-2.5 py-1 rounded-full text-xs font-bold border transition-all"
                style={{
                  background: followUpStatus === status.key ? status.bg : "transparent",
                  borderColor: followUpStatus === status.key ? status.color : theme.soft,
                  color: followUpStatus === status.key ? status.color : theme.text,
                }}
              >
                {status.shortLabel}
              </button>
            ))}
            <span className="text-xs font-semibold px-2 py-1 rounded-full" style={{ background: followUp.bg, color: followUp.color }}>
              {followUp.label}
            </span>
          </div>
        )}
        {!muted && (
          <div className="pl-11 mt-2 mb-2">
            <TeacherNoteSection checkin={r} {...noteHandlers} />
          </div>
        )}
      </div>
    </div>
  );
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
  // PIN hash loaded from server (app_store key: checkin:pin_hash). null = not yet loaded.
  const [storedPinHash, setStoredPinHash] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("today");

  const [todayDate, setTodayDate] = useState(todayStr());
  const [todayNotesOpen, setTodayNotesOpen] = useState(true);
  const [wellbeingDate, setWellbeingDate] = useState(todayStr());
  const [wellbeingPatternOpen, setWellbeingPatternOpen] = useState(true);
  const [byPeriodDate, setByPeriodDate] = useState(todayStr());
  const [byPeriodSelected, setByPeriodSelected] = useState<string | null>(null);
  const [expandedPeriods, setExpandedPeriods] = useState<Set<string>>(new Set());
  const [allPeriodsExpanded, setAllPeriodsExpanded] = useState(false);
  const [showClassView, setShowClassView] = useState(false);
  const [classViewPeriod, setClassViewPeriod] = useState<string | null>(null);

  const [trendSubView, setTrendSubView] = useState<TrendSubView>("timeline");
  const [trendFrom, setTrendFrom] = useState(daysAgo(6));
  const [trendTo, setTrendTo] = useState(todayStr());
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  const [selectedPupilId, setSelectedPupilId] = useState<string | null>(null);
  const [profileHistoryOpen, setProfileHistoryOpen] = useState(false);
  const [profileSearchQuery, setProfileSearchQuery] = useState("");

  const [exportFrom, setExportFrom] = useState(daysAgo(6));
  const [exportTo, setExportTo] = useState(todayStr());

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [teacherNoteInput, setTeacherNoteInput] = useState("");

  const [reviewedSectionOpen, setReviewedSectionOpen] = useState(false);

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const [newPinStep, setNewPinStep] = useState<"idle" | "current" | "new" | "confirm">("idle");
  const [pinChange, setPinChange] = useState({ current: "", new: "", confirm: "" });
  const [pinChangeMsg, setPinChangeMsg] = useState("");

  const [sseToast, setSseToast] = useState<{ message: string; type: "info" | "warn" } | null>(null);

  // ── PIN hash: load from server, migrate legacy plain-text PIN ────────────
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/store/checkin:pin_hash");
        if (res.ok) {
          const data = await res.json() as { value: string };
          setStoredPinHash(data.value);
        } else if (res.status === 404) {
          // First run or no hash stored yet — check for legacy plain-text PIN
          const legacyPin = (settings as CheckinSettings & { pin?: string }).pin;
          const pinToHash = legacyPin?.length === 4 ? legacyPin : "1234";
          const hash = await hashPin(pinToHash);
          await fetch("/api/store/checkin:pin_hash", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ value: hash }),
          });
          setStoredPinHash(hash);
          // Remove legacy plain-text pin from settings
          if (legacyPin) {
            const { pin: _legacy, ...rest } = settings as CheckinSettings & { pin?: string };
            setSettingsState(rest as CheckinSettings);
            saveSettings(rest as CheckinSettings);
          }
        }
      } catch {
        // Store unreachable — fall back to checking against default hash
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── SSE: real-time check-in updates ──────────────────────────────────────
  useEffect(() => {
    if (!unlocked) return;
    const es = new EventSource("/api/checkins/stream");
    es.onmessage = (ev) => {
      try {
        const payload = JSON.parse(ev.data) as { type: string; firstName?: string; emotionKey?: string; dateLocal?: string };
        if (payload.type === "connected") return;
        qc.invalidateQueries({ queryKey: ["/api/checkins"] });
        qc.invalidateQueries({ queryKey: ["/api/checkins/summary"] });
        if (payload.type === "high_concern") {
          setSseToast({ message: `⚠️ ${payload.firstName ?? "Pupil"} reported a high-concern emotion`, type: "warn" });
          // Browser notification
          if (settings.notifyHighConcern && "Notification" in window && Notification.permission === "granted") {
            new Notification(`⚠️ ${payload.firstName ?? "Pupil"} — emotional check-in alert`, {
              body: `High-concern emotion reported. Check in with them today.`,
              icon: "/favicon.ico",
            });
          }
        } else {
          setSseToast({ message: `New check-in from ${payload.firstName ?? "a pupil"}`, type: "info" });
        }
        window.setTimeout(() => setSseToast(null), 5000);
      } catch { /* ignore malformed events */ }
    };
    return () => es.close();
  }, [unlocked, settings.notifyHighConcern, qc]);

  // ── Queries ───────────────────────────────────────────────────────────────
  const { data: allPupils = [] } = useQuery<{ id: string; firstName: string }[]>({
    queryKey: ["/api/pupils"],
    enabled: unlocked,
  });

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
  const { data: wellbeingRaw = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins", wellbeingDate],
    queryFn: () => fetch(`/api/checkins?date=${wellbeingDate}`).then((r) => r.json()),
    enabled: unlocked && tab === "wellbeing",
  });
  const { data: wellbeingWeek = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins/range", daysAgo(6), wellbeingDate],
    queryFn: () => fetch(`/api/checkins/range?from=${daysAgo(6)}&to=${wellbeingDate}`).then((r) => r.json()),
    enabled: unlocked && tab === "wellbeing",
  });
  const { data: byPeriodData = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins", byPeriodDate],
    queryFn: () => fetch(`/api/checkins?date=${byPeriodDate}`).then((r) => r.json()),
    enabled: unlocked && tab === "byperiod",
  });
  const { data: trendData = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins/range", trendFrom, trendTo],
    queryFn: () => fetch(`/api/checkins/range?from=${trendFrom}&to=${trendTo}`).then((r) => r.json()),
    enabled: unlocked && (tab === "trends" || tab === "profiles"),
  });
  const { data: exportData = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins/range", exportFrom, exportTo],
    queryFn: () => fetch(`/api/checkins/range?from=${exportFrom}&to=${exportTo}`).then((r) => r.json()),
    enabled: unlocked && tab === "export",
  });
  const { data: imageList = [], refetch: refetchImages } = useQuery<
    { emotionKey: string; mimeType: string; sizeBytes: number | null; updatedAt: string | null }[]
  >({
    queryKey: ["/api/insideout"],
    queryFn: () => fetch("/api/insideout").then((r) => r.json()),
    enabled: unlocked,
  });
  // followUpStore is now kept as a fallback for legacy data; primary source is checkin.followUpStatus
  const { data: followUpStore = [] } = useQuery<{ key: string; value: { status?: FollowUpStatusKey } }[]>({
    queryKey: ["/api/store", "checkin_followup"],
    queryFn: () => fetch("/api/store?prefix=checkin_followup:").then((r) => r.json()),
    enabled: unlocked,
  });
  const { data: todaySupportWindow = [] } = useQuery<CheckinWithName[]>({
    queryKey: ["/api/checkins/range", advanceDay(todayDate, -6), todayDate, "support-window"],
    queryFn: () => fetch(`/api/checkins/range?from=${advanceDay(todayDate, -6)}&to=${todayDate}`).then((r) => r.json()),
    enabled: unlocked,
  });

  // ── Derived: wellbeing ─────────────────────────────────────────────────────
  const concerningCheckins = [...wellbeingRaw]
    .filter((r) => CONCERN_EMOTIONS.has(r.emotionKey))
    .sort((a, b) => {
      const aH = HIGH_CONCERN.has(a.emotionKey) ? 0 : 1;
      const bH = HIGH_CONCERN.has(b.emotionKey) ? 0 : 1;
      if (aH !== bH) return aH - bH;
      return new Date(b.timestampUtc!).getTime() - new Date(a.timestampUtc!).getTime();
    });
  const unreviewedConcern = concerningCheckins.filter((r) => !r.reviewed);
  const reviewedConcern   = concerningCheckins.filter((r) =>  r.reviewed);

  // 7-day concern pattern
  const wellbeingWeekDays = getDaysInRange(daysAgo(6), wellbeingDate);
  const wellbeingWeekChartData = wellbeingWeekDays.map((day) => {
    const rows = wellbeingWeek.filter((r) => r.dateLocal === day);
    const concerning = rows.filter((r) => CONCERN_EMOTIONS.has(r.emotionKey)).length;
    const positive = rows.filter((r) => POSITIVE_EMOTIONS.has(r.emotionKey)).length;
    const other = rows.length - concerning - positive;
    return { day: fmtDateTick(day), concerning, positive, other };
  });
  const repeatedConcernPupils = (() => {
    const byPupil: Record<string, { firstName: string; days: Set<string>; checkins: CheckinWithName[] }> = {};
    for (const c of wellbeingWeek) {
      if (!CONCERN_EMOTIONS.has(c.emotionKey)) continue;
      const pid = c.pupilId ?? "unknown";
      if (!byPupil[pid]) byPupil[pid] = { firstName: c.firstName, days: new Set(), checkins: [] };
      byPupil[pid].days.add(c.dateLocal);
      byPupil[pid].checkins.push(c);
    }
    return Object.entries(byPupil)
      .filter(([, d]) => d.days.size >= 2)
      .map(([, d]) => {
        const last = [...d.checkins].sort((a, b) => new Date(b.timestampUtc!).getTime() - new Date(a.timestampUtc!).getTime())[0];
        return { firstName: d.firstName, dayCount: d.days.size, lastCheckin: last };
      })
      .sort((a, b) => b.dayCount - a.dayCount);
  })();

  // ── Derived: today ─────────────────────────────────────────────────────────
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
  const todayNotes = todayDetail.filter((r) => r.note);
  const todayPositive = todayDetail.filter((r) => POSITIVE_EMOTIONS.has(r.emotionKey)).length;
  const todayHighConcern = todayDetail.filter((r) => HIGH_CONCERN.has(r.emotionKey)).length;
  const todayPositivePct = todayDetail.length > 0 ? Math.round((todayPositive / todayDetail.length) * 100) : null;

  // ── Derived: by period ─────────────────────────────────────────────────────
  const activePeriodData = byPeriodDate === todayDate ? todayDetail : byPeriodData;
  const byPeriodFiltered = byPeriodSelected
    ? activePeriodData.filter((r) => r.periodKey === byPeriodSelected)
    : activePeriodData;

  // ── Derived: trends ────────────────────────────────────────────────────────
  const daysInRange = getDaysInRange(trendFrom, trendTo);
  const dayMap: Record<string, CheckinWithName[]> = {};
  for (const c of trendData) {
    if (!dayMap[c.dateLocal]) dayMap[c.dateLocal] = [];
    dayMap[c.dateLocal].push(c);
  }

  // Stacked bar chart data for timeline
  const timelineChartData = daysInRange.map((day) => {
    const rows = dayMap[day] ?? [];
    const obj: Record<string, unknown> = { day: fmtDateTick(day) };
    for (const e of EMOTIONS) {
      obj[e.key] = rows.filter((r) => r.emotionKey === e.key).length;
    }
    const pos = rows.filter((r) => POSITIVE_EMOTIONS.has(r.emotionKey)).length;
    obj.positivePct = rows.length > 0 ? Math.round((pos / rows.length) * 100) : null;
    return obj;
  });

  // Radar chart data: class emotion profile
  const radarData = EMOTIONS.map((e) => {
    const count = trendData.filter((c) => c.emotionKey === e.key).length;
    const pct = trendData.length > 0 ? Math.round((count / trendData.length) * 100) : 0;
    return { emotion: e.emoji + " " + e.label, value: pct, count };
  }).filter((d) => d.count > 0);

  // Context bar chart data
  const contextChartData = [
    ...CONTEXT_OPTIONS.map((c) => ({
      label: c.emoji + " " + c.label,
      count: trendData.filter((r) => r.contextKey === c.key).length,
      fill: c.bgTo,
    })),
    { label: "❓ No context", count: trendData.filter((r) => !r.contextKey).length, fill: "#e5e7eb" },
  ].filter((d) => d.count > 0);

  // Notes feed (all notes in trend range)
  const allNotesInRange = [...trendData]
    .filter((r) => r.note)
    .sort((a, b) => new Date(b.timestampUtc!).getTime() - new Date(a.timestampUtc!).getTime());

  // By pupil
  const pupilMap: Record<string, { firstName: string; checkins: CheckinWithName[] }> = {};
  for (const c of trendData) {
    const pid = c.pupilId ?? "unknown";
    if (!pupilMap[pid]) pupilMap[pid] = { firstName: c.firstName, checkins: [] };
    pupilMap[pid].checkins.push(c);
  }
  const pupilList = Object.entries(pupilMap)
    .map(([id, d]) => {
      const emotionCounts: Record<string, number> = {};
      const contextCounts: Record<string, number> = {};
      let concernCount = 0;
      for (const c of d.checkins) {
        emotionCounts[c.emotionKey] = (emotionCounts[c.emotionKey] ?? 0) + 1;
        if (c.contextKey) contextCounts[c.contextKey] = (contextCounts[c.contextKey] ?? 0) + 1;
        if (CONCERN_EMOTIONS.has(c.emotionKey)) concernCount++;
      }
      const lastCheckin = [...d.checkins].sort((a, b) =>
        new Date(b.timestampUtc!).getTime() - new Date(a.timestampUtc!).getTime()
      )[0];
      return { id, firstName: d.firstName, checkins: d.checkins, emotionCounts, contextCounts, concernCount, lastCheckin };
    })
    .sort((a, b) => b.concernCount - a.concernCount || a.firstName.localeCompare(b.firstName));

  const selectedPupil = selectedPupilId ? pupilList.find((p) => p.id === selectedPupilId) ?? null : null;

  // Context breakdown
  const contextBuckets: Record<string, CheckinWithName[]> = { home: [], school: [], friends: [], other: [], none: [] };
  for (const c of trendData) {
    const k = c.contextKey && contextBuckets[c.contextKey] ? c.contextKey : "none";
    contextBuckets[k].push(c);
  }

  const uploadedKeys = new Set(imageList.map((i) => i.emotionKey));
  // Build followUpMap: prefer new DB column on checkin row, fall back to legacy app_store entries
  const legacyFollowUpMap = Object.fromEntries(
    followUpStore.map((entry) => [entry.key.replace("checkin_followup:", ""), entry.value?.status ?? "none"]),
  ) as Record<string, FollowUpStatusKey>;
  const followUpMap: Record<string, FollowUpStatusKey> = { ...legacyFollowUpMap };
  for (const r of [...todayDetail, ...todaySupportWindow, ...wellbeingRaw]) {
    const dbStatus = (r as Checkin & { followUpStatus?: string }).followUpStatus;
    if (dbStatus && !followUpMap[r.id]) followUpMap[r.id] = dbStatus as FollowUpStatusKey;
  }

  const todayRepeatedConcernIds = (() => {
    const byPupil: Record<string, Set<string>> = {};
    for (const row of todaySupportWindow) {
      if (!CONCERN_EMOTIONS.has(row.emotionKey)) continue;
      const pupilId = row.pupilId ?? "unknown";
      if (!byPupil[pupilId]) byPupil[pupilId] = new Set();
      byPupil[pupilId].add(row.dateLocal);
    }
    return new Set(
      Object.entries(byPupil)
        .filter(([, days]) => days.size >= 2)
        .map(([pupilId]) => pupilId),
    );
  })();

  function getConcernStreak(pupilId: string, recentCheckins: CheckinWithName[]): number {
    const days = Array.from(new Set(recentCheckins.filter((c) => c.pupilId === pupilId).map((c) => c.dateLocal))).sort().reverse();
    let streak = 0;
    for (const day of days) {
      const dayCk = recentCheckins.filter((c) => c.pupilId === pupilId && c.dateLocal === day);
      if (dayCk.some((c) => CONCERN_EMOTIONS.has(c.emotionKey))) streak++;
      else break;
    }
    return streak;
  }

  const needsAttentionNow = [...todayDetail]
    .filter((row) => CONCERN_EMOTIONS.has(row.emotionKey))
    .map((row) => {
      const streak = getConcernStreak(row.pupilId ?? "unknown", todaySupportWindow);
      const score =
        (HIGH_CONCERN.has(row.emotionKey) ? 40 : 20) +
        ((row.intensity ?? 1) * 12) +
        (row.note ? 10 : 0) +
        (!row.reviewed ? 16 : 0) +
        (todayRepeatedConcernIds.has(row.pupilId ?? "unknown") ? 18 : 0) +
        (streak >= 3 ? 25 : streak >= 2 ? 10 : 0);
      return { row, score, repeated: todayRepeatedConcernIds.has(row.pupilId ?? "unknown"), followUp: followUpMap[row.id] ?? "none", streak };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  // ── Mutations ─────────────────────────────────────────────────────────────
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/checkins/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/checkins"] });
      qc.invalidateQueries({ queryKey: ["/api/checkins/summary"] });
      qc.invalidateQueries({ queryKey: ["/api/checkins/range"] });
    },
  });
  const updateTeacherNoteMutation = useMutation({
    mutationFn: ({ id, teacherNote }: { id: string; teacherNote: string }) =>
      apiRequest("PATCH", `/api/checkins/${id}`, { teacherNote }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/checkins"] });
      qc.invalidateQueries({ queryKey: ["/api/checkins/range"] });
      setEditingNoteId(null); setTeacherNoteInput("");
    },
  });
  const reviewMutation = useMutation({
    mutationFn: ({ id, reviewed }: { id: string; reviewed: boolean }) =>
      apiRequest("PATCH", `/api/checkins/${id}`, { reviewed }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/checkins"] }),
  });
  const followUpMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: FollowUpStatusKey }) =>
      apiRequest("PATCH", `/api/checkins/${id}`, { followUpStatus: status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/checkins"] });
      qc.invalidateQueries({ queryKey: ["/api/checkins/range"] });
    },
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

  // ── Handlers ──────────────────────────────────────────────────────────────
  function handlePin(digit: string) {
    if (lockoutUntil && Date.now() < lockoutUntil) {
      const secs = Math.ceil((lockoutUntil - Date.now()) / 1000);
      setPinError(`Too many attempts. Wait ${secs}s.`); return;
    }
    const next = pinInput + digit;
    setPinInput(next); setPinError("");
    if (next.length === 4) {
      (async () => {
        const inputHash = await hashPin(next);
        const expectedHash = storedPinHash;
        if (expectedHash !== null && inputHash === expectedHash) {
          setUnlocked(true); setPinInput(""); wrongAttempts.current = 0;
        } else {
          wrongAttempts.current += 1;
          if (wrongAttempts.current >= 3) { setLockoutUntil(Date.now() + 30000); setPinError("3 wrong attempts. Locked for 30s."); wrongAttempts.current = 0; }
          else setPinError(expectedHash === null ? "PIN not loaded yet, please wait." : "Incorrect PIN. Try again.");
          setPinInput("");
        }
      })();
    }
  }

  function updateSettings(patch: Partial<CheckinSettings>) {
    const next = { ...settings, ...patch };
    setSettingsState(next); saveSettings(next);
  }

  function exportCSV() {
    const lines = ["date,period,pupil_id,first_name,emotion,intensity,help,context,note,teacher_note,reviewed,follow_up,timestamp"];
    exportData.forEach((r) => {
      lines.push([
        r.dateLocal, r.periodKey, r.pupilId ?? "", r.firstName,
        r.emotionKey, r.intensity ?? "", r.helpKey ?? "",
        r.contextKey ?? "", r.note ?? "", r.teacherNote ?? "",
        r.reviewed ? "yes" : "no",
        followUpMap[r.id] ?? "none",
        r.timestampUtc ? new Date(r.timestampUtc).toISOString() : "",
      ].map((v) => (String(v).includes(",") ? `"${v}"` : v)).join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `checkins_${exportFrom}_to_${exportTo}.csv`; a.click();
    URL.revokeObjectURL(url);
  }

  function handleFileSelect(emotionKey: string, file: File) {
    if (file.size > 3 * 1024 * 1024) { setUploadError("File too large — max 3 MB."); return; }
    const allowed = ["image/png", "image/jpeg", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) { setUploadError("Unsupported file type."); return; }
    setUploadError(null); setUploadingKey(emotionKey);
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      uploadImageMutation.mutate({ key: emotionKey, imageData: dataUrl.split(",")[1], mimeType: file.type });
    };
    reader.readAsDataURL(file);
  }

  function togglePeriodExpand(pkey: string) {
    setExpandedPeriods((prev) => { const n = new Set(prev); if (n.has(pkey)) n.delete(pkey); else n.add(pkey); return n; });
  }

  function toggleAllPeriods() {
    if (allPeriodsExpanded) {
      setExpandedPeriods(new Set());
      setAllPeriodsExpanded(false);
    } else {
      setExpandedPeriods(new Set(ALL_PERIOD_KEYS));
      setAllPeriodsExpanded(true);
    }
  }

  const noteHandlers: NoteHandlerProps = {
    theme, editingNoteId, teacherNoteInput,
    setEditingNoteId, setTeacherNoteInput, updateTeacherNoteMutation,
  };

  const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "today",     label: "Today",     icon: <Calendar size={14} /> },
    { key: "wellbeing", label: "Wellbeing", icon: <HeartPulse size={14} /> },
    { key: "byperiod",  label: "By Period", icon: <BarChart2 size={14} /> },
    { key: "trends",    label: "Trends",    icon: <PieChart size={14} /> },
    { key: "profiles",  label: "Profiles",  icon: <User size={14} /> },
    { key: "export",    label: "Export",    icon: <Download size={14} /> },
    { key: "settings",  label: "Settings",  icon: <Settings size={14} /> },
    { key: "setup",     label: "Images",    icon: <FileImage size={14} /> },
  ];

  // ── PIN screen ─────────────────────────────────────────────────────────────
  if (!unlocked) {
    return (
      <main className="h-screen w-screen overflow-hidden flex flex-col items-center justify-center gap-6"
        style={{ background: theme.bg, fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif" }}>
        <button onClick={() => setLocation("/checkin")} className="absolute top-4 left-4 flex items-center gap-1 text-sm font-semibold opacity-50 hover:opacity-80" style={{ color: theme.text }}>
          <ArrowLeft size={16} /> Back
        </button>
        <h1 className="text-3xl font-bold" style={{ color: theme.text }}>📊 Teacher Dashboard</h1>
        <p className="text-sm opacity-60" style={{ color: theme.text }}>Enter your 4-digit PIN</p>
        <div className="flex gap-3 mb-2">
          {[0,1,2,3].map((i) => (
            <div key={i} className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl font-bold shadow-sm" style={{ background: theme.card, color: theme.text }}>
              {pinInput[i] ? "●" : "○"}
            </div>
          ))}
        </div>
        {pinError && <p className="text-sm font-semibold text-red-500">{pinError}</p>}
        <div className="grid grid-cols-3 gap-3" style={{ width: 220 }}>
          {[1,2,3,4,5,6,7,8,9].map((d) => (
            <button key={d} data-testid={`pin-${d}`} onClick={() => handlePin(String(d))}
              className="w-16 h-16 rounded-2xl text-2xl font-bold shadow-md transition-transform active:scale-95"
              style={{ background: theme.card, color: theme.text }}>{d}</button>
          ))}
          <div />
          <button data-testid="pin-0" onClick={() => handlePin("0")} className="w-16 h-16 rounded-2xl text-2xl font-bold shadow-md transition-transform active:scale-95" style={{ background: theme.card, color: theme.text }}>0</button>
          <button data-testid="pin-back" onClick={() => setPinInput((p) => p.slice(0, -1))} className="w-16 h-16 rounded-2xl text-xl font-bold shadow-md transition-transform active:scale-95" style={{ background: theme.card, color: theme.text }}>⌫</button>
        </div>
      </main>
    );
  }

  return (
    <main className="checkin-root h-screen w-screen overflow-hidden flex flex-col"
      style={{ background: theme.bg, fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif" }}>
      {/* SSE Toast Notification */}
      <AnimatePresence>
        {sseToast && (
          <motion.div
            key="sse-toast"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-3 left-1/2 z-50 -translate-x-1/2 px-4 py-2.5 rounded-2xl text-sm font-bold text-white shadow-lg flex items-center gap-2"
            style={{ background: sseToast.type === "warn" ? "#dc2626" : "#2563eb" }}
          >
            {sseToast.message}
            <button onClick={() => setSseToast(null)} className="opacity-70 hover:opacity-100 ml-1"><X size={14} /></button>
          </motion.div>
        )}
      </AnimatePresence>
      <header className="shrink-0 flex items-center gap-1.5 px-3 py-2 overflow-x-auto" style={{ background: theme.soft }}>
        <button data-testid="dashboard-back" onClick={() => setLocation("/checkin")}
          className="flex items-center gap-1 text-sm font-semibold opacity-50 hover:opacity-80 shrink-0" style={{ color: theme.text }}>
          <ArrowLeft size={15} /> Kiosk
        </button>
        <div className="w-px h-4 bg-current opacity-20 shrink-0" />
        {TABS.map((t) => (
          <button key={t.key} data-testid={`tab-${t.key}`} onClick={() => setTab(t.key)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all"
            style={{
              background: tab === t.key ? (t.key === "wellbeing" ? "#dc2626" : theme.btn) : theme.card,
              color: tab === t.key ? "#fff" : theme.text,
            }}>
            {t.icon} {t.label}
            {t.key === "wellbeing" && unreviewedConcern.length > 0 && tab !== "wellbeing" && (
              <span className="ml-0.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">
                {unreviewedConcern.length}
              </span>
            )}
          </button>
        ))}
      </header>

      <div className="flex-1 overflow-y-auto p-4">

        {/* ── TODAY ──────────────────────────────────────────────── */}
        {tab === "today" && (
          <div className="space-y-3 max-w-4xl mx-auto">
            <div className="flex items-center gap-3 mb-3 flex-wrap">
              <h2 className="text-xl font-bold" style={{ color: theme.text }}>Today's Overview</h2>
              <div className="flex items-center gap-1">
                <button onClick={() => setTodayDate(advanceDay(todayDate, -1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronLeft size={15} /></button>
                <span className="text-sm font-semibold px-2" style={{ color: theme.text }}>{todayDate}</span>
                <button onClick={() => setTodayDate(advanceDay(todayDate, 1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronRight size={15} /></button>
                {todayDate !== todayStr() && (
                  <button
                    data-testid="btn-today-reset"
                    onClick={() => setTodayDate(todayStr())}
                    className="px-2 py-1 rounded-full text-xs font-bold ml-1"
                    style={{ background: theme.btn, color: "#fff" }}
                  >↩ Today</button>
                )}
              </div>
              <div className="flex items-center gap-2 ml-auto flex-wrap">
                <button
                  data-testid="btn-expand-all"
                  onClick={toggleAllPeriods}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold"
                  style={{ background: theme.card, color: theme.text }}
                >
                  {allPeriodsExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  {allPeriodsExpanded ? "Collapse all" : "Expand all"}
                </button>
                <button
                  data-testid="btn-class-view"
                  onClick={() => { setClassViewPeriod(getPeriodKey()); setShowClassView(true); }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white"
                  style={{ background: theme.btn }}
                >
                  📺 Class View
                </button>
              </div>
            </div>

            {/* Monday morning summary card */}
            {new Date().getDay() === 1 && todaySupportWindow.length > 0 && (() => {
              const lastWeek = todaySupportWindow.filter((c) => c.dateLocal >= daysAgo(13) && c.dateLocal <= daysAgo(7));
              const prevWeek = todaySupportWindow.filter((c) => c.dateLocal >= daysAgo(20) && c.dateLocal <= daysAgo(14));
              const avgLast = lastWeek.length > 0 ? lastWeek.reduce((s, c) => s + moodScore(c.emotionKey), 0) / lastWeek.length : null;
              const avgPrev = prevWeek.length > 0 ? prevWeek.reduce((s, c) => s + moodScore(c.emotionKey), 0) / prevWeek.length : null;
              const trend = avgLast !== null && avgPrev !== null ? avgLast - avgPrev : null;
              const trendIcon = trend === null ? "—" : trend > 0.2 ? "↑" : trend < -0.2 ? "↓" : "→";
              const trendColor = trend === null ? "#64748b" : trend > 0.2 ? "#16a34a" : trend < -0.2 ? "#dc2626" : "#d97706";
              const trendLabel = trend === null ? "No comparison data" : trend > 0.2 ? "Improving vs last week" : trend < -0.2 ? "Dipped vs last week" : "Stable vs last week";
              return (
                <div className="rounded-3xl p-4 shadow-sm flex items-start gap-4" style={{ background: theme.card, borderLeft: "4px solid #7c3aed" }}>
                  <div className="text-3xl shrink-0 mt-1">☀️</div>
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] mb-1" style={{ color: "#7c3aed" }}>Monday Overview</p>
                    <p className="text-base font-bold" style={{ color: theme.text }}>Class wellbeing last week</p>
                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      <span className="text-2xl font-black" style={{ color: trendColor }}>{trendIcon}</span>
                      <span className="text-sm font-semibold" style={{ color: trendColor }}>{trendLabel}</span>
                    </div>
                    {lastWeek.filter((c) => HIGH_CONCERN.has(c.emotionKey)).length > 0 && (
                      <p className="text-sm mt-2 opacity-70" style={{ color: theme.text }}>
                        {lastWeek.filter((c) => HIGH_CONCERN.has(c.emotionKey)).length} high-concern check-ins last week — check Profiles for trends.
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}

            {needsAttentionNow.length > 0 && (
              <div className="rounded-3xl p-4 shadow-sm" style={{ background: theme.card, borderLeft: "4px solid #ef4444" }}>
                <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: "#ef4444" }}>Needs Attention Now</p>
                    <p className="text-sm opacity-70 mt-1" style={{ color: theme.text }}>These pupils are most likely to need a quick check-in from you.</p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold text-white bg-red-500">{needsAttentionNow.length} priority</span>
                </div>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {needsAttentionNow.map(({ row, repeated, followUp, streak }) => {
                    const e = emotionInfo(row.emotionKey);
                    const status = followUpInfo(followUp);
                    return (
                      <div key={row.id} className="rounded-[28px] border overflow-hidden" style={{ background: theme.bg, borderColor: theme.soft }}>
                        {streak >= 3 && (
                          <div className="px-4 py-2 text-xs font-bold text-white bg-red-500 flex items-center gap-1.5">
                            ⚠️ {streak}-day concern streak — check in with {row.firstName} today
                          </div>
                        )}
                        {streak === 2 && (
                          <div className="px-4 py-2 text-xs font-bold" style={{ background: "#fff7ed", color: "#c2410c" }}>
                            🔁 Concern reported 2 days in a row
                          </div>
                        )}
                        <div className="flex min-h-[190px]">
                          <EmotionImagePanel emotion={e} fallbackInitial={row.firstName.charAt(0)} className="w-28 shrink-0" />
                          <div className="flex-1 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-lg font-black leading-tight" style={{ color: theme.text }}>{row.firstName}</p>
                                <p className="text-sm font-bold mt-1" style={{ color: e?.border ?? theme.btn }}>{e?.label ?? row.emotionKey}</p>
                              </div>
                              <span className="text-xs font-semibold opacity-45" style={{ color: theme.text }}>{row.timeLocal}</span>
                            </div>
                            <p className="text-sm font-semibold mt-2 opacity-80" style={{ color: theme.text }}>{e?.childLabel ?? "Feeling"}</p>
                            <div className="mt-2 rounded-2xl px-3 py-2.5" style={{ background: "rgba(255,255,255,0.06)" }}>
                              <p className="text-sm leading-relaxed" style={{ color: theme.text }}>{e?.helperText ?? "No explanation available."}</p>
                            </div>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <IntensityMeter value={row.intensity} />
                              <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: status.bg, color: status.color }}>{status.label}</span>
                              {repeated ? <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-700">Repeated concern</span> : null}
                              {row.note ? <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "rgba(37,99,235,0.14)", color: "#2563eb" }}>Has note</span> : null}
                            </div>
                            <div className="mt-3 flex items-center gap-2 flex-wrap text-xs" style={{ color: theme.text }}>
                              <span className="opacity-60">{periodInfo(row.periodKey).label}</span>
                              {row.contextKey ? <span className="px-2 py-0.5 rounded-full font-bold" style={{ background: contextInfo(row.contextKey)?.bgTo ?? theme.soft, color: "#1e1b4b" }}>{contextInfo(row.contextKey)?.label}</span> : null}
                            </div>
                            <div className="mt-4 flex items-center gap-2 flex-wrap">
                              <button
                                onClick={() => reviewMutation.mutate({ id: row.id, reviewed: true })}
                                className="px-3 py-1.5 rounded-full text-xs font-bold"
                                style={{ background: "#dcfce7", color: "#166534" }}
                              >
                                Mark seen
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stat cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                <div className="flex items-center gap-2 mb-1"><Users size={18} className="opacity-40" style={{ color: theme.text }} /></div>
                <p className="text-3xl font-bold" style={{ color: theme.text }}>
                  {todayDetail.length}{allPupils.length > 0 ? <span className="text-lg opacity-40"> / {allPupils.length}</span> : null}
                </p>
                <p className="text-xs opacity-50 mt-1" style={{ color: theme.text }}>{allPupils.length > 0 ? `of ${allPupils.length} pupils` : "check-ins today"}</p>
              </div>
              <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                <p className="text-xs font-bold opacity-50 mb-1" style={{ color: theme.text }}>Class mood</p>
                {todayDetail.length === 0 ? (
                  <p className="text-2xl font-bold opacity-30" style={{ color: theme.text }}>—</p>
                ) : todayPositivePct !== null && todayPositivePct >= 60 ? (
                  <>
                    <p className="text-2xl font-bold text-green-600">😊 {todayPositivePct}%</p>
                    <p className="text-xs text-green-600 font-semibold mt-1">Positive</p>
                  </>
                ) : todayPositivePct !== null && todayPositivePct >= 40 ? (
                  <>
                    <p className="text-2xl font-bold text-amber-600">😐 {todayPositivePct}%</p>
                    <p className="text-xs text-amber-600 font-semibold mt-1">Mixed</p>
                  </>
                ) : (
                  <>
                    <p className="text-2xl font-bold text-red-600">😟 {todayPositivePct}%</p>
                    <p className="text-xs text-red-600 font-semibold mt-1">Needs care</p>
                  </>
                )}
              </div>
              <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                <p className="text-xs font-bold opacity-50 mb-1" style={{ color: theme.text }}>Attention</p>
                {todayHighConcern > 0 ? (
                  <>
                    <p className="text-3xl font-bold text-red-600">{todayHighConcern}</p>
                    <p className="text-xs text-red-500 font-semibold mt-1">high concern</p>
                  </>
                ) : (
                  <>
                    <p className="text-2xl font-bold text-green-600">✓</p>
                    <p className="text-xs text-green-600 font-semibold mt-1">All good</p>
                  </>
                )}
              </div>
              <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                <div className="flex items-center gap-2 mb-1"><MessageSquare size={16} className="opacity-40" style={{ color: theme.text }} /></div>
                <p className="text-3xl font-bold" style={{ color: theme.text, opacity: todayNotes.length === 0 ? 0.3 : 1 }}>{todayNotes.length}</p>
                <p className="text-xs opacity-50 mt-1" style={{ color: theme.text }}>pupil messages</p>
              </div>
            </div>

            {/* Emotion distribution bar */}
            {todayDetail.length > 0 && (() => {
              const emotionCounts: Record<string, number> = {};
              for (const r of todayDetail) {
                emotionCounts[r.emotionKey] = (emotionCounts[r.emotionKey] ?? 0) + 1;
              }
              const sorted = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1]);
              return (
                <div data-testid="emotion-dist-bar" className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                  <p className="text-xs font-bold opacity-50 mb-3 uppercase tracking-wide" style={{ color: theme.text }}>Emotion breakdown — today</p>
                  <div className="flex w-full h-6 rounded-full overflow-hidden gap-0.5 mb-3">
                    {sorted.map(([ekey, cnt]) => {
                      const e = emotionInfo(ekey);
                      const pct = (cnt / todayDetail.length) * 100;
                      return (
                        <div
                          key={ekey}
                          title={`${e?.label ?? ekey}: ${cnt}`}
                          style={{ width: `${pct}%`, background: e?.border ?? "#ccc", minWidth: 4 }}
                        />
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sorted.map(([ekey, cnt]) => {
                      const e = emotionInfo(ekey);
                      return (
                        <span key={ekey} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold"
                          style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>
                          {e?.emoji} {e?.label ?? ekey} · {cnt}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Period accordion */}
            {ALL_PERIOD_KEYS.map((pkey) => {
              const pInfo = periodInfo(pkey);
              const summaryRows = periodSummary[pkey] ?? [];
              const detailRows  = periodDetail[pkey] ?? [];
              const isExpanded  = expandedPeriods.has(pkey);
              return (
                <div key={pkey} className="rounded-2xl shadow-sm overflow-hidden" style={{ background: theme.card }}>
                  <button className="w-full flex items-center gap-3 px-4 py-3 text-left hover:opacity-90" onClick={() => togglePeriodExpand(pkey)}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <h3 className="font-bold text-sm" style={{ color: theme.text }}>{pInfo.label}</h3>
                        {"time" in pInfo && pInfo.time ? <span className="opacity-40 text-xs" style={{ color: theme.text }}>({pInfo.time})</span> : null}
                        {detailRows.length > 0 && <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ background: theme.btn }}>{detailRows.length} pupil{detailRows.length !== 1 ? "s" : ""}</span>}
                      </div>
                      {summaryRows.length === 0
                        ? <p className="text-xs opacity-30 font-semibold" style={{ color: theme.text }}>No check-ins yet</p>
                        : <div className="flex flex-wrap gap-1.5">{summaryRows.map((r) => { const e = emotionInfo(r.emotionKey); return <span key={r.emotionKey} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold shadow-sm" style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>{e?.emoji} {e?.label ?? r.emotionKey} × {r.count}</span>; })}</div>
                      }
                    </div>
                    <div style={{ color: theme.text }} className="opacity-40 shrink-0">{isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</div>
                  </button>
                  <AnimatePresence>
                    {isExpanded && detailRows.length > 0 && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                        <div className="border-t" style={{ borderColor: theme.soft }}>
                          {detailRows.map((r, i) => {
                            const e = emotionInfo(r.emotionKey);
                            const isHigh = HIGH_CONCERN.has(r.emotionKey);
                            return (
                              <div key={r.id} className="px-4 py-2.5 border-b last:border-b-0" style={{ borderColor: theme.soft, background: i % 2 === 0 ? "transparent" : `${theme.soft}44` }}>
                                <div className="flex items-center gap-3 flex-wrap">
                                  {CONCERN_EMOTIONS.has(r.emotionKey) && <div className={`w-2 h-2 rounded-full shrink-0 ${isHigh ? "bg-red-500" : "bg-amber-400"}`} />}
                                  <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white text-xs font-bold" style={{ background: theme.btn }}>{r.firstName.charAt(0)}</div>
                                  <span className="font-bold text-sm w-24 shrink-0" style={{ color: theme.text }}>{r.firstName}</span>
                                  <span className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: e ? e.bgFrom : "#eee", color: "#1e1b4b" }}>{e?.emoji} {e?.label ?? r.emotionKey}</span>
                                  <span className="text-xs opacity-40 font-semibold" style={{ color: theme.text }}>{r.timeLocal}</span>
                                  {r.helpKey && <span className="text-xs px-2 py-0.5 rounded-full opacity-70 font-semibold" style={{ background: theme.soft, color: theme.text }}>💬 {r.helpKey.replace(/_/g, " ")}</span>}
                                  <button onClick={() => deleteMutation.mutate(r.id)} className="ml-auto p-1 rounded-full opacity-30 hover:opacity-100 hover:text-red-500 transition-all" style={{ color: theme.text }}><Trash2 size={12} /></button>
                                </div>
                                <div className="pl-12"><ContextNoteBadges checkin={r} theme={theme} compact /></div>
                                <div className="pl-12"><TeacherNoteSection checkin={r} {...noteHandlers} /></div>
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

            {/* Pupil messages feed */}
            {todayNotes.length > 0 && (
              <div className="mt-2">
                <button onClick={() => setTodayNotesOpen((o) => !o)}
                  className="flex items-center gap-2 text-sm font-bold px-3 py-2 rounded-xl w-full text-left mb-2"
                  style={{ background: theme.card, color: theme.text }}>
                  <MessageSquare size={15} />
                  📝 Pupil messages today
                  <span className="px-2 py-0.5 rounded-full text-white text-xs font-bold" style={{ background: theme.btn }}>{todayNotes.length}</span>
                  {todayNotesOpen ? <ChevronUp size={14} className="ml-auto opacity-50" /> : <ChevronDown size={14} className="ml-auto opacity-50" />}
                </button>
                <AnimatePresence>
                  {todayNotesOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden space-y-3">
                      {todayNotes.map((r) => <SpeechBubbleNote key={r.id} checkin={r} {...noteHandlers} />)}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

        {/* ── WELLBEING ──────────────────────────────────────────── */}
        {tab === "wellbeing" && (
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="flex items-center gap-3 mb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <HeartPulse size={20} className="text-red-500 shrink-0" />
                <h2 className="text-xl font-bold" style={{ color: theme.text }}>Wellbeing</h2>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setWellbeingDate(advanceDay(wellbeingDate, -1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronLeft size={15} /></button>
                <span className="text-sm font-semibold px-2" style={{ color: theme.text }}>{wellbeingDate}</span>
                <button onClick={() => setWellbeingDate(advanceDay(wellbeingDate, 1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronRight size={15} /></button>
              </div>
              {unreviewedConcern.length > 0 && (
                <>
                  <span className="text-xs font-bold px-3 py-1 rounded-full text-white bg-red-500">{unreviewedConcern.length} to review</span>
                  {unreviewedConcern.length > 1 && (
                    <button onClick={() => unreviewedConcern.forEach((r) => reviewMutation.mutate({ id: r.id, reviewed: true }))}
                      className="text-xs font-bold px-3 py-1 rounded-full border-2 transition-all"
                      style={{ borderColor: "#16a34a", color: "#16a34a" }}>
                      ✓ Mark all as seen
                    </button>
                  )}
                </>
              )}
            </div>

            {concerningCheckins.length === 0 ? (
              <div className="rounded-2xl p-6 text-center shadow-sm" style={{ background: theme.card }}>
                <div className="text-4xl mb-3">🌟</div>
                <p className="font-bold text-base" style={{ color: theme.text }}>All looking good today!</p>
                <p className="text-sm opacity-60 mt-1" style={{ color: theme.text }}>No concerning emotions recorded for this date.</p>
              </div>
            ) : unreviewedConcern.length === 0 ? (
              <div className="rounded-2xl p-6 text-center shadow-sm" style={{ background: "#dcfce7" }}>
                <div className="text-4xl mb-3">✅</div>
                <p className="font-bold text-base text-green-800">All caught up!</p>
                <p className="text-sm text-green-700 mt-1">You've reviewed all flagged check-ins for this date.</p>
              </div>
            ) : (
              unreviewedConcern.map((r) => (
                <WellbeingCard
                  key={r.id} r={r} {...noteHandlers}
                  isRepeated={repeatedConcernPupils.some((p) => p.firstName === r.firstName)}
                  reviewMutation={reviewMutation} deleteMutation={deleteMutation}
                  followUpStatus={followUpMap[r.id] ?? "none"}
                  followUpMutation={followUpMutation}
                />
              ))
            )}

            {reviewedConcern.length > 0 && (
              <div>
                <button onClick={() => setReviewedSectionOpen((o) => !o)}
                  className="flex items-center gap-2 text-sm font-bold px-3 py-2 rounded-xl w-full text-left"
                  style={{ background: theme.card, color: theme.text }}>
                  <Eye size={14} />
                  Reviewed ({reviewedConcern.length})
                  {reviewedSectionOpen ? <ChevronUp size={14} className="ml-auto opacity-50" /> : <ChevronDown size={14} className="ml-auto opacity-50" />}
                </button>
                <AnimatePresence>
                  {reviewedSectionOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden space-y-2 mt-2">
                      {reviewedConcern.map((r) => (
                        <WellbeingCard
                          key={r.id} r={r} muted {...noteHandlers}
                          isRepeated={repeatedConcernPupils.some((p) => p.firstName === r.firstName)}
                          reviewMutation={reviewMutation} deleteMutation={deleteMutation}
                          followUpStatus={followUpMap[r.id] ?? "none"}
                          followUpMutation={followUpMutation}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Repeated concern pupils — always visible when present */}
            {repeatedConcernPupils.length > 0 && (
              <div data-testid="repeated-concern-panel" className="rounded-2xl p-4 shadow-sm space-y-2" style={{ background: theme.card, borderLeft: "4px solid #f97316" }}>
                <p className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color: "#ea580c" }}>🔁 Repeated concern — last 7 days</p>
                {repeatedConcernPupils.map(({ firstName, dayCount, lastCheckin }) => {
                  const e = emotionInfo(lastCheckin.emotionKey);
                  return (
                    <div key={firstName} className="flex items-center gap-3 flex-wrap p-3 rounded-xl" style={{ background: theme.soft }}>
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0" style={{ background: "#dc2626" }}>{firstName.charAt(0)}</div>
                      <span className="font-bold text-sm" style={{ color: theme.text }}>{firstName}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">{dayCount} days of concern</span>
                      {e && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: e.bgTo, color: "#1e1b4b" }}>{e.emoji} {e.label}</span>}
                      {lastCheckin.note && <span className="text-xs italic opacity-70 flex-1" style={{ color: theme.text }}>"{lastCheckin.note}"</span>}
                    </div>
                  );
                })}
              </div>
            )}

            {/* 7-day pattern */}
            <div className="mt-4">
              <button onClick={() => setWellbeingPatternOpen((o) => !o)}
                className="flex items-center gap-2 text-sm font-bold px-3 py-2 rounded-xl w-full text-left"
                style={{ background: theme.card, color: theme.text }}>
                <BarChart2 size={14} />
                7-day concern pattern
                {wellbeingPatternOpen ? <ChevronUp size={14} className="ml-auto opacity-50" /> : <ChevronDown size={14} className="ml-auto opacity-50" />}
              </button>
              <AnimatePresence>
                {wellbeingPatternOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                    <div className="mt-3 rounded-2xl p-4 shadow-sm space-y-4" style={{ background: theme.card }}>
                      {wellbeingWeek.length === 0 ? (
                        <p className="text-sm opacity-50 text-center py-4" style={{ color: theme.text }}>No data for the last 7 days.</p>
                      ) : (
                        <>
                          <p className="text-xs font-bold opacity-40 uppercase tracking-wide" style={{ color: theme.text }}>Check-ins by day — last 7 days</p>
                          <ResponsiveContainer width="100%" height={120}>
                            <BarChart data={wellbeingWeekChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                              <XAxis dataKey="day" tick={{ fontSize: 10, fill: theme.text }} />
                              <YAxis tick={{ fontSize: 10, fill: theme.text }} />
                              <Tooltip contentStyle={{ background: theme.card, border: "none", borderRadius: 12, fontSize: 12 }} />
                              <Bar dataKey="positive" stackId="a" fill="#16a34a" name="Positive" radius={[0,0,0,0]} />
                              <Bar dataKey="other" stackId="a" fill="#f59e0b" name="Other" />
                              <Bar dataKey="concerning" stackId="a" fill="#ef4444" name="Concerning" radius={[4,4,0,0]} />
                            </BarChart>
                          </ResponsiveContainer>
                          <div className="text-center py-2">
                            <p className="text-xs opacity-50" style={{ color: theme.text }}>
                              {repeatedConcernPupils.length > 0
                                ? `${repeatedConcernPupils.length} pupil${repeatedConcernPupils.length !== 1 ? "s" : ""} with repeated concerns — shown above`
                                : "No repeated concern patterns in the last 7 days 🌟"}
                            </p>
                          </div>
                          {/* Context insight chips */}
                          {(() => {
                            const concernInRange = wellbeingWeek.filter((c) => CONCERN_EMOTIONS.has(c.emotionKey) && c.contextKey);
                            if (concernInRange.length < 3) return null;
                            const ctxCounts: Record<string, number> = {};
                            for (const c of concernInRange) if (c.contextKey) ctxCounts[c.contextKey] = (ctxCounts[c.contextKey] ?? 0) + 1;
                            const insights: { emoji: string; message: string; color: string }[] = [];
                            for (const [key, count] of Object.entries(ctxCounts)) {
                              const pct = count / concernInRange.length;
                              if (pct >= 0.4) {
                                const ctx = CONTEXT_OPTIONS.find((c) => c.key === key);
                                if (!ctx) continue;
                                const messages: Record<string, string> = {
                                  school: "Most concerns linked to school / learning — consider reviewing challenge levels or workload.",
                                  home: "Many concerns linked to home / family — pastoral check-in may help.",
                                  friends: "Social concerns are prominent — consider a circle time or friendship group activity.",
                                  other: "Several concerns don't fit a clear category — individual conversations may help.",
                                };
                                insights.push({ emoji: ctx.emoji, message: messages[key] ?? `${ctx.label} is the top context.`, color: ctx.border });
                              }
                            }
                            if (insights.length === 0) return null;
                            return (
                              <div className="space-y-2 mt-2">
                                <p className="text-xs font-bold opacity-50 uppercase tracking-wide" style={{ color: theme.text }}>Context insights</p>
                                {insights.map((ins, i) => (
                                  <div key={i} className="flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold" style={{ background: ins.color + "18", color: theme.text }}>
                                    <span>{ins.emoji}</span>
                                    <span>{ins.message}</span>
                                  </div>
                                ))}
                              </div>
                            );
                          })()}
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* ── BY PERIOD ──────────────────────────────────────────── */}
        {tab === "byperiod" && (
          <div className="max-w-5xl mx-auto space-y-4">
            <div className="flex items-center flex-wrap gap-3 mb-3">
              <h2 className="text-xl font-bold" style={{ color: theme.text }}>By Period</h2>
              <div className="flex items-center gap-1">
                <button onClick={() => setByPeriodDate(advanceDay(byPeriodDate, -1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronLeft size={15} /></button>
                <span className="text-sm font-semibold px-2" style={{ color: theme.text }}>{byPeriodDate}</span>
                <button onClick={() => setByPeriodDate(advanceDay(byPeriodDate, 1))} className="p-1 rounded-full" style={{ background: theme.card }}><ChevronRight size={15} /></button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              <button onClick={() => setByPeriodSelected(null)} className="px-3 py-1 rounded-full text-sm font-bold" style={{ background: !byPeriodSelected ? theme.btn : theme.card, color: !byPeriodSelected ? "#fff" : theme.text }}>All</button>
              {ALL_PERIOD_KEYS.map((pkey) => (
                <button key={pkey} onClick={() => setByPeriodSelected(pkey)} className="px-3 py-1 rounded-full text-sm font-bold" style={{ background: byPeriodSelected === pkey ? theme.btn : theme.card, color: byPeriodSelected === pkey ? "#fff" : theme.text }}>{periodInfo(pkey).label}</button>
              ))}
            </div>
            {/* Mood score by period line chart */}
            {activePeriodData.length > 0 && (() => {
              const periodScores = ALL_PERIOD_KEYS.map((pkey) => {
                const rows = activePeriodData.filter((r) => r.periodKey === pkey);
                if (rows.length === 0) return null;
                return { period: periodInfo(pkey).label, score: rows.reduce((s, r) => s + moodScore(r.emotionKey), 0) / rows.length, count: rows.length };
              }).filter(Boolean) as { period: string; score: number; count: number }[];
              if (periodScores.length < 2) return null;
              return (
                <div className="rounded-2xl p-4 shadow-sm mb-4" style={{ background: theme.card }}>
                  <p className="text-xs font-bold opacity-50 mb-3 uppercase tracking-wide" style={{ color: theme.text }}>Mood score by period</p>
                  <ResponsiveContainer width="100%" height={120}>
                    <LineChart data={periodScores} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                      <XAxis dataKey="period" tick={{ fontSize: 10, fill: theme.text }} />
                      <YAxis domain={[-2.5, 2.5]} tick={{ fontSize: 10, fill: theme.text }} />
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.soft} />
                      <ReferenceLine y={0} stroke={`${theme.text}44`} strokeDasharray="3 3" />
                      <Tooltip contentStyle={{ background: theme.card, border: "none", borderRadius: 12, fontSize: 12 }} formatter={(v: number) => v.toFixed(2)} />
                      <Line type="monotone" dataKey="score" stroke={theme.btn} strokeWidth={2} dot={{ fill: theme.btn, r: 4 }} name="Avg mood score" />
                    </LineChart>
                  </ResponsiveContainer>
                  <p className="text-xs opacity-40 mt-1 text-center" style={{ color: theme.text }}>+2 = positive · 0 = neutral · −2 = high concern</p>
                </div>
              );
            })()}

            {byPeriodFiltered.length === 0
              ? <p className="opacity-50 text-sm" style={{ color: theme.text }}>No check-ins for this date/period.</p>
              : (
                <div className="rounded-2xl overflow-auto shadow-sm" style={{ background: theme.card }}>
                  <table className="w-full text-sm min-w-[800px]">
                    <thead>
                      <tr style={{ background: theme.soft }}>
                        {["Name","Emotion","Period","Time","Help","Context","Note","Teacher Note",""].map((h) => (
                          <th key={h} className="text-left p-2.5 font-bold text-xs" style={{ color: theme.text }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {byPeriodFiltered.map((r, i) => {
                        const e = emotionInfo(r.emotionKey);
                        const ctx = r.contextKey ? contextInfo(r.contextKey) : null;
                        return (
                          <tr key={r.id} className="border-t" style={{ borderColor: theme.soft, background: i % 2 === 0 ? "transparent" : `${theme.soft}44` }}>
                            <td className="p-2.5"><div className="flex items-center gap-2"><div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: theme.btn }}>{r.firstName.charAt(0)}</div><span className="font-bold" style={{ color: theme.text }}>{r.firstName}</span></div></td>
                            <td className="p-2.5"><span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>{e?.emoji} {e?.label ?? r.emotionKey}</span></td>
                            <td className="p-2.5 text-xs font-semibold opacity-60" style={{ color: theme.text }}>{periodInfo(r.periodKey).label}</td>
                            <td className="p-2.5 text-xs font-semibold opacity-60" style={{ color: theme.text }}>{r.timeLocal}</td>
                            <td className="p-2.5 text-xs opacity-60" style={{ color: theme.text }}>{r.helpKey ? r.helpKey.replace(/_/g, " ") : "—"}</td>
                            <td className="p-2.5">{ctx ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: ctx.bgTo, color: "#1e1b4b" }}>{ctx.emoji} {ctx.label}</span> : <span className="opacity-30 text-xs" style={{ color: theme.text }}>—</span>}</td>
                            <td className="p-2.5 text-xs italic opacity-70 max-w-[140px]" style={{ color: theme.text }}>{trunc(r.note, 35)}</td>
                            <td className="p-2.5 text-xs italic opacity-60 max-w-[140px]" style={{ color: theme.text }}>{trunc(r.teacherNote, 35)}</td>
                            <td className="p-2.5"><button onClick={() => deleteMutation.mutate(r.id)} className="p-1 rounded-full opacity-30 hover:opacity-100 hover:text-red-500 transition-all" style={{ color: theme.text }}><Trash2 size={12} /></button></td>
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
            <div className="flex items-center flex-wrap gap-3 mb-1">
              <h2 className="text-xl font-bold" style={{ color: theme.text }}>Trends</h2>
              <div className="flex items-center gap-2 text-sm" style={{ color: theme.text }}>
                <label className="font-semibold">From</label>
                <input type="date" value={trendFrom} onChange={(e) => setTrendFrom(e.target.value)} className="rounded-lg px-2 py-1 text-sm font-semibold border-0 shadow-sm" style={{ background: theme.card, color: theme.text }} />
                <label className="font-semibold">To</label>
                <input type="date" value={trendTo} onChange={(e) => setTrendTo(e.target.value)} className="rounded-lg px-2 py-1 text-sm font-semibold border-0 shadow-sm" style={{ background: theme.card, color: theme.text }} />
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              {[
                { key: "timeline" as TrendSubView, label: "Class Timeline",   icon: <Calendar size={13} /> },
                { key: "overview" as TrendSubView, label: "Class Overview",   icon: <PieChart size={13} /> },
                { key: "context"  as TrendSubView, label: "Context & Notes",  icon: <MessageSquare size={13} /> },
                { key: "heatmap"  as TrendSubView, label: "Mood Heatmap",     icon: <BarChart2 size={13} /> },
              ].map((sv) => (
                <button key={sv.key} onClick={() => {
                  setTrendSubView(sv.key);
                  if (sv.key === "heatmap") setTrendFrom(daysAgo(27));
                  else if (trendFrom === daysAgo(27)) setTrendFrom(daysAgo(6));
                }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold transition-all"
                  style={{ background: trendSubView === sv.key ? theme.btn : theme.card, color: trendSubView === sv.key ? "#fff" : theme.text }}>
                  {sv.icon} {sv.label}
                </button>
              ))}
            </div>

            {/* ── A: Class Timeline ────────────────────────────── */}
            {trendSubView === "timeline" && (
              <div className="space-y-4">
                <p className="text-xs font-bold opacity-40 uppercase tracking-wide" style={{ color: theme.text }}>
                  {daysInRange.length} days · {trendData.length} total check-ins
                </p>

                {trendData.length > 0 && (
                  <>
                    {/* Stacked bar chart */}
                    <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                      <p className="text-xs font-bold opacity-50 mb-3 uppercase tracking-wide" style={{ color: theme.text }}>Emotions per day</p>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={timelineChartData} margin={{ top: 0, right: 8, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={`${theme.soft}`} />
                          <XAxis dataKey="day" tick={{ fontSize: 10, fill: theme.text }} />
                          <YAxis tick={{ fontSize: 10, fill: theme.text }} allowDecimals={false} />
                          <Tooltip contentStyle={{ background: theme.card, border: "none", borderRadius: 12, fontSize: 12 }} />
                          {EMOTIONS.map((e) => (
                            <Bar key={e.key} dataKey={e.key} stackId="a" fill={e.border} name={`${e.emoji} ${e.label}`} />
                          ))}
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Mood % line chart */}
                    <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                      <p className="text-xs font-bold opacity-50 mb-3 uppercase tracking-wide" style={{ color: theme.text }}>Positive emotion % per day</p>
                      <ResponsiveContainer width="100%" height={140}>
                        <LineChart data={timelineChartData} margin={{ top: 0, right: 8, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={`${theme.soft}`} />
                          <XAxis dataKey="day" tick={{ fontSize: 10, fill: theme.text }} />
                          <YAxis tick={{ fontSize: 10, fill: theme.text }} domain={[0, 100]} unit="%" />
                          <Tooltip formatter={(v) => [`${v}%`, "Positive"]} contentStyle={{ background: theme.card, border: "none", borderRadius: 12, fontSize: 12 }} />
                          <Line type="monotone" dataKey="positivePct" stroke="#16a34a" strokeWidth={2.5} dot={{ fill: "#16a34a", r: 4 }} name="Positive %" connectNulls />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                )}

                {/* Day detail rows */}
                <div className="space-y-2">
                  {daysInRange.length === 0 && <p className="opacity-40 text-sm" style={{ color: theme.text }}>Select a valid date range.</p>}
                  {daysInRange.map((day) => {
                    const rows = dayMap[day] ?? [];
                    const emotionCounts: Record<string, number> = {};
                    let highCount = 0; let concernCount = 0; let positiveCount = 0;
                    for (const c of rows) {
                      emotionCounts[c.emotionKey] = (emotionCounts[c.emotionKey] ?? 0) + 1;
                      if (HIGH_CONCERN.has(c.emotionKey)) highCount++;
                      else if (CONCERN_EMOTIONS.has(c.emotionKey)) concernCount++;
                      else positiveCount++;
                    }
                    const isOpen = expandedDay === day;
                    const concernIndicator = highCount > 0 ? "🔴" : concernCount > 0 ? "🟡" : rows.length > 0 ? "🟢" : null;
                    const pctPositive = rows.length > 0 ? Math.round((positiveCount / rows.length) * 100) : null;

                    return (
                      <div key={day} className="rounded-2xl overflow-hidden shadow-sm" style={{ background: theme.card }}>
                        <button className="w-full flex items-center gap-3 px-4 py-3 text-left hover:opacity-90" onClick={() => setExpandedDay(isOpen ? null : day)}>
                          <div className="w-24 shrink-0">
                            <p className="font-bold text-sm" style={{ color: theme.text }}>{fmtDate(day)}</p>
                            {pctPositive !== null && (
                              <p className="text-xs opacity-50 mt-0.5" style={{ color: theme.text }}>{pctPositive}% positive</p>
                            )}
                          </div>
                          {rows.length === 0
                            ? <p className="text-xs opacity-30 flex-1 font-semibold" style={{ color: theme.text }}>No check-ins</p>
                            : (
                              <div className="flex flex-wrap gap-1.5 flex-1">
                                {Object.entries(emotionCounts).sort((a, b) => b[1] - a[1]).map(([ekey, cnt]) => {
                                  const e = emotionInfo(ekey);
                                  return (
                                    <span key={ekey} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>
                                      {e?.emoji} {cnt}
                                    </span>
                                  );
                                })}
                              </div>
                            )
                          }
                          <div className="flex items-center gap-2 shrink-0">
                            {concernIndicator && <span className="text-base">{concernIndicator}</span>}
                            {rows.length > 0 && <span className="text-xs opacity-40 font-semibold" style={{ color: theme.text }}>{rows.length}</span>}
                            <span className="opacity-40" style={{ color: theme.text }}>{isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
                          </div>
                        </button>
                        <AnimatePresence>
                          {isOpen && rows.length > 0 && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                              <div className="border-t px-4 py-2 space-y-1.5" style={{ borderColor: theme.soft }}>
                                {[...rows].sort((a, b) => new Date(a.timestampUtc!).getTime() - new Date(b.timestampUtc!).getTime()).map((c) => {
                                  const e = emotionInfo(c.emotionKey);
                                  const ctx = c.contextKey ? contextInfo(c.contextKey) : null;
                                  return (
                                    <div key={c.id} className="flex items-center gap-2 flex-wrap text-sm py-1 border-b last:border-b-0" style={{ borderColor: `${theme.soft}66` }}>
                                      <span className="text-xs opacity-40 w-10 shrink-0" style={{ color: theme.text }}>{c.timeLocal}</span>
                                      <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: theme.btn }}>{c.firstName.charAt(0)}</div>
                                      <span className="font-bold text-sm w-20 shrink-0" style={{ color: theme.text }}>{c.firstName}</span>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>{e?.emoji} {e?.label}</span>
                                      <span className="text-xs opacity-40 shrink-0" style={{ color: theme.text }}>{periodInfo(c.periodKey).label}</span>
                                      {ctx && <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs font-bold" style={{ background: ctx.bgTo, color: "#1e1b4b" }}>{ctx.emoji}</span>}
                                      {c.note && <span className="text-xs italic opacity-60 truncate max-w-[160px]" style={{ color: theme.text }}>💬 {c.note}</span>}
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
              </div>
            )}

            {/* ── B: Class Overview ──────────────────────────────── */}
            {trendSubView === "overview" && (
              <div className="space-y-4">
                <p className="text-xs font-bold opacity-40 uppercase tracking-wide" style={{ color: theme.text }}>
                  {trendData.length} check-ins · {trendFrom} → {trendTo}
                </p>
                {trendData.length === 0 ? (
                  <p className="opacity-40 text-sm" style={{ color: theme.text }}>No data for this date range.</p>
                ) : (
                  <>
                    {/* Radar chart */}
                    <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                      <p className="text-xs font-bold opacity-50 mb-3 uppercase tracking-wide" style={{ color: theme.text }}>Class emotion profile</p>
                      <ResponsiveContainer width="100%" height={300}>
                        <RadarChart data={radarData} margin={{ top: 10, right: 30, left: 30, bottom: 10 }}>
                          <PolarGrid stroke={theme.soft} />
                          <PolarAngleAxis dataKey="emotion" tick={{ fontSize: 11, fill: theme.text }} />
                          <Radar name="Class" dataKey="value" stroke={theme.btn} fill={theme.btn} fillOpacity={0.35} strokeWidth={2} />
                          <Tooltip formatter={(v) => [`${v}%`, "Share"]} contentStyle={{ background: theme.card, border: "none", borderRadius: 12, fontSize: 12 }} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Context cards */}
                    <div className="grid grid-cols-2 gap-3">
                      {CONTEXT_OPTIONS.map((c) => {
                        const rows = contextBuckets[c.key] ?? [];
                        const emotionCounts: Record<string, number> = {};
                        let concernCount = 0;
                        for (const r of rows) {
                          emotionCounts[r.emotionKey] = (emotionCounts[r.emotionKey] ?? 0) + 1;
                          if (CONCERN_EMOTIONS.has(r.emotionKey)) concernCount++;
                        }
                        const sortedEmotions = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1]);
                        const total = trendData.length;
                        const pct = total > 0 ? Math.round((rows.length / total) * 100) : 0;
                        return (
                          <div key={c.key} className="rounded-2xl p-4 shadow-sm" style={{ background: `linear-gradient(135deg, ${c.bgFrom}, ${c.bgTo})`, border: `2px solid ${c.border}` }}>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-3xl">{c.emoji}</span>
                              <div>
                                <p className="font-bold text-sm text-gray-800">{c.label}</p>
                                <p className="text-xs text-gray-600">{rows.length} check-in{rows.length !== 1 ? "s" : ""} ({pct}%)</p>
                              </div>
                              {concernCount > 0 && (
                                <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full bg-red-500 text-white">{concernCount} concern{concernCount !== 1 ? "s" : ""}</span>
                              )}
                            </div>
                            {sortedEmotions.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {sortedEmotions.slice(0, 6).map(([ekey, cnt]) => {
                                  const e = emotionInfo(ekey);
                                  return <span key={ekey} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs font-bold bg-white/60 text-gray-800">{e?.emoji} {cnt}</span>;
                                })}
                              </div>
                            ) : (
                              <p className="text-xs text-gray-500 italic">No check-ins for this context</p>
                            )}
                            {rows.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-black/10">
                                <p className="text-xs font-bold text-gray-600 mb-1">Pupils:</p>
                                <div className="flex flex-wrap gap-1">
                                  {Array.from(new Set(rows.map((r) => r.firstName))).slice(0, 8).map((name) => (
                                    <span key={name} className="text-xs px-1.5 py-0.5 rounded-full bg-white/50 text-gray-700 font-semibold">{name}</span>
                                  ))}
                                  {new Set(rows.map((r) => r.firstName)).size > 8 && (
                                    <span className="text-xs px-1.5 py-0.5 rounded-full bg-white/50 text-gray-500">+{new Set(rows.map((r) => r.firstName)).size - 8} more</span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {contextBuckets.none.length > 0 && (
                      <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-2xl">❓</span>
                          <div>
                            <p className="font-bold text-sm" style={{ color: theme.text }}>No context selected</p>
                            <p className="text-xs opacity-50" style={{ color: theme.text }}>{contextBuckets.none.length} check-in{contextBuckets.none.length !== 1 ? "s" : ""} — pupil chose to skip</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(contextBuckets.none.reduce((acc, r) => { acc[r.emotionKey] = (acc[r.emotionKey] ?? 0) + 1; return acc; }, {} as Record<string, number>))
                            .sort((a, b) => b[1] - a[1]).slice(0, 6).map(([ekey, cnt]) => {
                              const e = emotionInfo(ekey);
                              return <span key={ekey} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs font-bold" style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>{e?.emoji} {cnt}</span>;
                            })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* ── C: Context & Notes ────────────────────────────── */}
            {trendSubView === "context" && (
              <div className="space-y-4">
                <p className="text-xs font-bold opacity-40 uppercase tracking-wide" style={{ color: theme.text }}>
                  {trendData.length} check-ins · {trendFrom} → {trendTo}
                </p>

                {trendData.length === 0 ? (
                  <p className="opacity-40 text-sm" style={{ color: theme.text }}>No data for this date range.</p>
                ) : (
                  <>
                    {/* Horizontal bar chart for context frequency */}
                    <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                      <p className="text-xs font-bold opacity-50 mb-3 uppercase tracking-wide" style={{ color: theme.text }}>Context frequency</p>
                      <ResponsiveContainer width="100%" height={160}>
                        <BarChart data={contextChartData} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                          <XAxis type="number" tick={{ fontSize: 10, fill: theme.text }} allowDecimals={false} />
                          <YAxis type="category" dataKey="label" tick={{ fontSize: 11, fill: theme.text }} width={120} />
                          <Tooltip contentStyle={{ background: theme.card, border: "none", borderRadius: 12, fontSize: 12 }} />
                          <Bar dataKey="count" name="Check-ins" radius={[0, 6, 6, 0]}>
                            {contextChartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Notes feed */}
                    <div className="space-y-2">
                      <p className="text-xs font-bold opacity-50 uppercase tracking-wide" style={{ color: theme.text }}>
                        📝 What pupils have written ({allNotesInRange.length} note{allNotesInRange.length !== 1 ? "s" : ""})
                      </p>
                      {allNotesInRange.length === 0 ? (
                        <div className="rounded-2xl p-6 text-center shadow-sm" style={{ background: theme.card }}>
                          <p className="opacity-50 text-sm" style={{ color: theme.text }}>No notes written in this period.</p>
                        </div>
                      ) : (
                        allNotesInRange.map((r) => <SpeechBubbleNote key={r.id} checkin={r} {...noteHandlers} />)
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
            {/* ── D: Mood Heatmap ─────────────────────────────────── */}
            {trendSubView === "heatmap" && (() => {
              // Build 4-week × 5-weekday grid (Mon–Fri)
              const today = new Date(todayStr() + "T12:00:00Z");
              const cells: { date: string; dayLabel: string; score: number | null }[] = [];
              // Go back to find Monday of 4 weeks ago
              const dayOfWeek = today.getDay(); // 0=Sun, 1=Mon...
              const daysToLastMonday = (dayOfWeek === 0 ? 6 : dayOfWeek - 1);
              const startMonday = new Date(today);
              startMonday.setDate(today.getDate() - daysToLastMonday - 21); // 3 prior weeks back
              for (let w = 0; w < 4; w++) {
                for (let d = 0; d < 5; d++) { // Mon-Fri
                  const cellDate = new Date(startMonday);
                  cellDate.setDate(startMonday.getDate() + w * 7 + d);
                  const dateStr = cellDate.toISOString().slice(0, 10);
                  const dayCheckins = trendData.filter((c) => c.dateLocal === dateStr);
                  const score = dayCheckins.length === 0 ? null
                    : dayCheckins.reduce((s, c) => s + moodScore(c.emotionKey), 0) / dayCheckins.length;
                  cells.push({
                    date: dateStr,
                    dayLabel: cellDate.toLocaleDateString("en-GB", { weekday: "short" }),
                    score,
                  });
                }
              }
              const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
              const WEEK_LABELS = ["4 wks ago", "3 wks ago", "2 wks ago", "This week"];
              function heatColor(score: number | null): string {
                if (score === null) return "#e5e7eb";
                if (score >= 1.2) return "#22c55e";
                if (score >= 0.4) return "#86efac";
                if (score >= -0.4) return "#fde68a";
                if (score >= -1.2) return "#fca5a5";
                return "#ef4444";
              }
              return (
                <div className="space-y-4">
                  <p className="text-xs font-bold opacity-40 uppercase tracking-wide" style={{ color: theme.text }}>
                    Class mood heatmap — last 4 weeks (Mon–Fri) · Click a cell to view that day
                  </p>
                  <div className="rounded-2xl p-5 shadow-sm overflow-x-auto" style={{ background: theme.card }}>
                    <div className="grid gap-2" style={{ gridTemplateColumns: `80px repeat(5, 1fr)`, minWidth: 340 }}>
                      <div />
                      {WEEKDAYS.map((d) => (
                        <div key={d} className="text-center text-xs font-bold opacity-50" style={{ color: theme.text }}>{d}</div>
                      ))}
                      {WEEK_LABELS.map((weekLabel, wi) => (
                        <>
                          <div key={`wl-${wi}`} className="flex items-center text-xs font-semibold opacity-50 pr-2" style={{ color: theme.text }}>{weekLabel}</div>
                          {cells.slice(wi * 5, wi * 5 + 5).map((cell) => {
                            const isFuture = cell.date > todayStr();
                            return (
                              <button
                                key={cell.date}
                                title={`${cell.date} — ${cell.score === null ? "No data" : `Avg score: ${cell.score.toFixed(1)}`}`}
                                onClick={() => { if (!isFuture && cell.score !== null) { setTab("today"); setTodayDate(cell.date); } }}
                                className="rounded-xl h-12 flex flex-col items-center justify-center gap-0.5 transition-transform hover:scale-105"
                                style={{
                                  background: isFuture ? "#f3f4f6" : heatColor(cell.score),
                                  opacity: isFuture ? 0.3 : 1,
                                  cursor: isFuture || cell.score === null ? "default" : "pointer",
                                }}
                              >
                                <span className="text-xs font-bold" style={{ color: "#1e293b" }}>
                                  {new Date(cell.date + "T12:00:00Z").getDate()}
                                </span>
                              </button>
                            );
                          })}
                        </>
                      ))}
                    </div>
                    <div className="mt-4 flex items-center gap-3 flex-wrap text-xs font-semibold" style={{ color: theme.text }}>
                      <span className="opacity-50">Legend:</span>
                      {[["#22c55e", "Positive"], ["#86efac", "Mostly positive"], ["#fde68a", "Mixed"], ["#fca5a5", "Mostly concern"], ["#ef4444", "High concern"], ["#e5e7eb", "No data"]].map(([color, label]) => (
                        <span key={label} className="flex items-center gap-1">
                          <span className="inline-block w-4 h-4 rounded" style={{ background: color }} />
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs opacity-40" style={{ color: theme.text }}>
                    Scores are based on average emotion mood scores. Positive emotions = +2, mild concerns = −1, high concerns = −2.
                  </p>
                </div>
              );
            })()}
          </div>
        )}

        {/* ── PROFILES ────────────────────────────────────────────── */}
        {tab === "profiles" && (
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center flex-wrap gap-3 mb-4">
              <h2 className="text-xl font-bold" style={{ color: theme.text }}>Pupil Profiles</h2>
              <div className="flex items-center gap-2 text-sm" style={{ color: theme.text }}>
                <label className="font-semibold">From</label>
                <input type="date" value={trendFrom} onChange={(e) => setTrendFrom(e.target.value)} className="rounded-lg px-2 py-1 text-sm font-semibold border-0 shadow-sm" style={{ background: theme.card, color: theme.text }} />
                <label className="font-semibold">To</label>
                <input type="date" value={trendTo} onChange={(e) => setTrendTo(e.target.value)} className="rounded-lg px-2 py-1 text-sm font-semibold border-0 shadow-sm" style={{ background: theme.card, color: theme.text }} />
              </div>
            </div>

            <div className="flex gap-4 h-[calc(100vh-180px)]">
              {/* Left: pupil list */}
              <div className="w-64 shrink-0 overflow-y-auto space-y-1.5 pr-1 flex flex-col">
                {/* Search */}
                <input
                  type="text"
                  placeholder="Search pupils…"
                  value={profileSearchQuery}
                  onChange={(e) => setProfileSearchQuery(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-sm font-semibold border-0 shadow-sm mb-1 outline-none shrink-0"
                  style={{ background: theme.card, color: theme.text }}
                />
                {pupilList.length === 0 ? (
                  <p className="text-sm opacity-40 text-center mt-8" style={{ color: theme.text }}>No data in range</p>
                ) : (
                  pupilList
                    .filter(p => p.firstName.toLowerCase().includes(profileSearchQuery.toLowerCase()))
                    .map(({ id, firstName, checkins: pc, emotionCounts, concernCount }) => {
                      const topEmotion = topEntry(emotionCounts);
                      const topE = topEmotion ? emotionInfo(topEmotion) : null;
                      const isSelected = selectedPupilId === id;
                      const sorted = [...pc].sort((a, b) => new Date(a.timestampUtc!).getTime() - new Date(b.timestampUtc!).getTime());
                      let trendArrow: "up" | "down" | "stable" = "stable";
                      if (sorted.length >= 6) {
                        const recentAvg = sorted.slice(-3).reduce((s, c) => s + moodScore(c.emotionKey), 0) / 3;
                        const prevAvg = sorted.slice(-6, -3).reduce((s, c) => s + moodScore(c.emotionKey), 0) / 3;
                        if (recentAvg - prevAvg > 0.3) trendArrow = "up";
                        else if (prevAvg - recentAvg > 0.3) trendArrow = "down";
                      }
                      return (
                        <button
                          key={id}
                          data-testid={`profile-pupil-${id}`}
                          onClick={() => { setSelectedPupilId(id); setProfileHistoryOpen(false); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all"
                          style={{ background: isSelected ? theme.btn : theme.card, color: isSelected ? "#fff" : theme.text }}>
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                            style={{ background: isSelected ? "rgba(255,255,255,0.25)" : theme.btn, color: "#fff" }}>
                            {firstName.charAt(0)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm truncate">{firstName}</p>
                            <p className="text-xs opacity-60">{pc.length} check-in{pc.length !== 1 ? "s" : ""}</p>
                          </div>
                          <div className="flex flex-col items-end gap-0.5 shrink-0">
                            {trendArrow === "up" && <span className="text-xs font-black text-green-500">▲</span>}
                            {trendArrow === "down" && <span className="text-xs font-black text-red-500">▼</span>}
                            {trendArrow === "stable" && <span className="text-xs font-black opacity-30" style={{ color: theme.text }}>—</span>}
                            {concernCount > 0 && (
                              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full text-white ${concernCount >= 3 ? "bg-red-500" : "bg-amber-400"}`}>{concernCount}</span>
                            )}
                            {topE && <span className="text-sm">{topE.emoji}</span>}
                          </div>
                        </button>
                      );
                    })
                )}
              </div>

              {/* Right: profile */}
              <div className="flex-1 overflow-y-auto space-y-4 min-w-0">
                {!selectedPupil ? (
                  <div className="flex flex-col items-center justify-center h-48 opacity-40">
                    <User size={40} style={{ color: theme.text }} />
                    <p className="text-sm mt-3 font-semibold" style={{ color: theme.text }}>Select a pupil to view their profile</p>
                  </div>
                ) : (() => {
                  const { firstName, checkins: pc, emotionCounts, contextCounts, concernCount, lastCheckin } = selectedPupil;
                  const sortedCheckins = [...pc].sort((a, b) => new Date(a.timestampUtc!).getTime() - new Date(b.timestampUtc!).getTime());
                  const pupilNotes = [...pc].filter((c) => c.note).sort((a, b) => new Date(b.timestampUtc!).getTime() - new Date(a.timestampUtc!).getTime());

                  // ── Computed data ────────────────────────────────────────
                  const avgScore = pc.length > 0
                    ? pc.reduce((s, c) => s + moodScore(c.emotionKey), 0) / pc.length : 0;

                  // T004: Trend (last 7 days vs prev 7 days)
                  const last7Start = advanceDay(trendTo, -6);
                  const prev7Start = advanceDay(trendTo, -13);
                  const prev7End   = advanceDay(trendTo, -7);
                  const last7c = pc.filter(c => c.dateLocal >= last7Start && c.dateLocal <= trendTo);
                  const prev7c = pc.filter(c => c.dateLocal >= prev7Start && c.dateLocal <= prev7End);
                  const last7Avg = last7c.length > 0 ? last7c.reduce((s, c) => s + moodScore(c.emotionKey), 0) / last7c.length : null;
                  const prev7Avg = prev7c.length > 0 ? prev7c.reduce((s, c) => s + moodScore(c.emotionKey), 0) / prev7c.length : null;
                  let trendLabel = "✨ New"; let trendColour: string = theme.btn;
                  if (last7Avg !== null && prev7Avg !== null) {
                    const diff = last7Avg - prev7Avg;
                    if (diff > 0.3) { trendLabel = "📈 Improving"; trendColour = "#16a34a"; }
                    else if (diff < -0.3) { trendLabel = "📉 Declining"; trendColour = "#dc2626"; }
                    else { trendLabel = "➡️ Stable"; trendColour = "#6b7280"; }
                  }

                  // Participation stats
                  const daysParticipated = new Set(pc.map(c => c.dateLocal)).size;
                  const totalDaysInRange = getDaysInRange(trendFrom, trendTo).length;
                  const daysSinceLastSeen = lastCheckin
                    ? Math.round((new Date(trendTo + "T12:00:00Z").getTime() - new Date(lastCheckin.dateLocal + "T12:00:00Z").getTime()) / 86400000)
                    : null;

                  // Concern streak (consecutive days ending on trendTo with concern emotion)
                  let concernStreak = 0;
                  for (let di = 0; di >= -30; di--) {
                    const day = advanceDay(trendTo, di);
                    const dayCk = pc.filter(c => c.dateLocal === day);
                    if (dayCk.length === 0) continue;
                    if (dayCk.some(c => CONCERN_EMOTIONS.has(c.emotionKey))) concernStreak++;
                    else break;
                  }

                  // T005: 14-day heatmap
                  const heatmap14 = Array.from({ length: 14 }, (_, i) => {
                    const day = advanceDay(trendTo, -(13 - i));
                    const dayCk = pc.filter(c => c.dateLocal === day);
                    const avgMood = dayCk.length > 0
                      ? dayCk.reduce((s, c) => s + moodScore(c.emotionKey), 0) / dayCk.length : null;
                    const emos = Array.from(new Set(dayCk.map(c => emotionInfo(c.emotionKey)?.emoji ?? ""))).filter(Boolean);
                    const dd = new Date(day + "T12:00:00Z");
                    const label = dd.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
                    return { day, avgMood, emos, count: dayCk.length, label, dd: dd.getDate() };
                  });

                  const heatColour = (score: number | null) => {
                    if (score === null) return "rgba(0,0,0,0.06)";
                    if (score > 1)   return "#16a34a";
                    if (score > 0.3) return "#86efac";
                    if (score > -0.3) return "#e5e7eb";
                    if (score > -1)  return "#fcd34d";
                    return "#ef4444";
                  };

                  // T006: Emotion bar chart
                  const barData = Object.entries(emotionCounts)
                    .filter(([, cnt]) => cnt > 0)
                    .map(([ekey, cnt]) => {
                      const e = emotionInfo(ekey);
                      const pct = Math.round((cnt / pc.length) * 100);
                      return { name: `${e?.emoji ?? ""} ${e?.label ?? ekey}`, count: cnt, pct, fill: e?.border ?? "#ccc", labelText: `${cnt}  ${pct}%` };
                    })
                    .sort((a, b) => b.count - a.count);

                  // T007: Period × Emotion grid
                  const periodEmotionMatrix: Record<string, Record<string, number>> = {};
                  for (const c of pc) {
                    if (!periodEmotionMatrix[c.periodKey]) periodEmotionMatrix[c.periodKey] = {};
                    periodEmotionMatrix[c.periodKey][c.emotionKey] = (periodEmotionMatrix[c.periodKey][c.emotionKey] ?? 0) + 1;
                  }
                  const gridPeriods = PERIODS.filter(p => periodEmotionMatrix[p.key]);
                  const gridEmotions = EMOTIONS.filter(e => pc.some(c => c.emotionKey === e.key));
                  const cellOpacity = (cnt: number) => cnt === 0 ? 0 : cnt === 1 ? 0.3 : cnt === 2 ? 0.6 : 1;

                  // T008: Smart insights
                  const insights: string[] = [];
                  if (daysSinceLastSeen !== null && daysSinceLastSeen > 2)
                    insights.push(`📅 Hasn't checked in for ${daysSinceLastSeen} day${daysSinceLastSeen !== 1 ? "s" : ""}`);
                  const topPeriodEntry = Object.entries(pc.reduce((acc, c) => { acc[c.periodKey] = (acc[c.periodKey] ?? 0) + 1; return acc; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1])[0];
                  if (topPeriodEntry) insights.push(`📍 Most check-ins happen during ${periodInfo(topPeriodEntry[0]).label}`);
                  const topEmoKey2 = topEntry(emotionCounts);
                  if (topEmoKey2) { const e = emotionInfo(topEmoKey2); insights.push(`💙 Most common feeling is ${e?.emoji ?? ""} ${e?.label ?? topEmoKey2}`); }
                  const highConcernEntry = Object.entries(emotionCounts).find(([ekey, cnt]) => cnt >= 2 && HIGH_CONCERN.has(ekey));
                  if (highConcernEntry) { const e = emotionInfo(highConcernEntry[0]); insights.push(`⚠️ ${e?.emoji ?? ""} ${e?.label ?? highConcernEntry[0]} reported ${highConcernEntry[1]} times — worth a conversation`); }
                  const topCtxEntry = Object.entries(contextCounts ?? {}).sort((a, b) => b[1] - a[1])[0];
                  if (topCtxEntry && topCtxEntry[1] >= 2) { const ctx = contextInfo(topCtxEntry[0]); if (ctx) insights.push(`🌍 Often mentions ${ctx.emoji} ${ctx.label} as a trigger`); }
                  if (last7Avg !== null && prev7Avg !== null) {
                    const diff = last7Avg - prev7Avg;
                    if (diff > 0.3) insights.push(`📈 Mood has improved this week`);
                    else if (diff < -0.3) insights.push(`📉 Mood has declined this week`);
                  }

                  // Mood timeline data
                  const moodData = sortedCheckins.map((c) => ({
                    label: `${fmtDateShort(c.dateLocal)} ${periodInfo(c.periodKey).label}`,
                    score: moodScore(c.emotionKey),
                  }));

                  const scoreColour = avgScore > 0.5 ? "#16a34a" : avgScore < -0.5 ? "#dc2626" : "#d97706";

                  return (
                    <>
                      {/* T004: Wellbeing hero card */}
                      <div className="rounded-2xl p-5 shadow-sm overflow-hidden" style={{ background: theme.card }}>
                        {concernStreak >= 2 && (
                          <div className="mb-4 px-4 py-2.5 rounded-xl text-sm font-bold text-white flex items-center gap-2 bg-red-500">
                            ⚠️ Concern flagged {concernStreak} day{concernStreak !== 1 ? "s" : ""} in a row
                          </div>
                        )}
                        <div className="flex items-start gap-4 flex-wrap">
                          <div className="w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl font-bold shrink-0" style={{ background: theme.btn }}>{firstName.charAt(0)}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 flex-wrap mb-2">
                              <h3 className="text-2xl font-bold" style={{ color: theme.text }}>{firstName}</h3>
                              <span className="text-sm font-bold px-3 py-1 rounded-full text-white" style={{ background: trendColour }}>{trendLabel}</span>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs font-bold">
                              {[
                                `${pc.length} check-in${pc.length !== 1 ? "s" : ""}`,
                                `${concernCount} concern${concernCount !== 1 ? "s" : ""}`,
                                `${daysParticipated}/${totalDaysInRange} days`,
                                daysSinceLastSeen === 0 ? "Last seen: Today" : daysSinceLastSeen === 1 ? "Last seen: Yesterday" : daysSinceLastSeen !== null ? `Last seen: ${daysSinceLastSeen}d ago` : "No check-ins",
                              ].map(chip => (
                                <span key={chip} className="px-2.5 py-1 rounded-full font-bold" style={{ background: theme.soft, color: theme.text }}>{chip}</span>
                              ))}
                            </div>
                          </div>
                          <div className="flex flex-col items-center shrink-0">
                            <span className="text-4xl font-black" style={{ color: scoreColour, fontVariantNumeric: "tabular-nums" }}>
                              {avgScore > 0 ? "+" : ""}{avgScore.toFixed(1)}
                            </span>
                            <span className="text-xs opacity-50 font-semibold mt-0.5" style={{ color: theme.text }}>Wellbeing Score</span>
                            {lastCheckin && (
                              <span className="mt-1 text-2xl" title={emotionInfo(lastCheckin.emotionKey)?.label}>
                                {emotionInfo(lastCheckin.emotionKey)?.emoji}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* T005: 14-day mood heatmap */}
                      <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                        <p className="text-sm font-bold mb-3" style={{ color: theme.text }}>14-day mood calendar</p>
                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                          {heatmap14.map(({ day, avgMood, emos, count, label, dd }) => (
                            <div key={day} className="flex flex-col items-center gap-1 shrink-0" title={`${label}${count > 0 ? ` — ${emos.join(" ")}` : " — No check-in"}`}>
                              <div className="w-8 h-8 rounded-lg transition-all" style={{ background: heatColour(avgMood), opacity: count === 0 ? 0.35 : 1 }} />
                              <span className="text-xs font-semibold opacity-50" style={{ color: theme.text }}>{dd}</span>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-4 mt-2 text-xs opacity-50 font-semibold" style={{ color: theme.text }}>
                          <span>😊 Positive</span><span>· Neutral ·</span><span>😔 Negative</span><span>· No data</span>
                        </div>
                      </div>

                      {/* T006: Emotion bar chart */}
                      {barData.length > 0 && (
                        <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                          <p className="text-sm font-bold mb-3" style={{ color: theme.text }}>Emotion breakdown</p>
                          <ResponsiveContainer width="100%" height={Math.max(barData.length * 32, 80)}>
                            <BarChart data={barData} layout="vertical" margin={{ top: 0, right: 60, left: 0, bottom: 0 }}>
                              <XAxis type="number" hide />
                              <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: theme.text }} width={150} />
                              <Tooltip
                                formatter={(v: number, _name: string, props: { payload?: { pct?: number } }) => [`${v} (${props.payload?.pct ?? 0}%)`, "Check-ins"]}
                                contentStyle={{ background: theme.card, border: "none", borderRadius: 12, fontSize: 12 }}
                              />
                              <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                                {barData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                                <LabelList dataKey="labelText" position="right" style={{ fontSize: 11, fill: theme.text }} />
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}

                      {/* T007: Period × Emotion pattern grid */}
                      {gridPeriods.length > 0 && gridEmotions.length > 0 && (
                        <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                          <p className="text-sm font-bold mb-3" style={{ color: theme.text }}>When & What — emotion pattern</p>
                          <div className="overflow-x-auto">
                            <table className="text-xs border-collapse w-full">
                              <thead>
                                <tr>
                                  <th className="text-left py-1 pr-3 font-bold opacity-50 w-24" style={{ color: theme.text }}></th>
                                  {gridEmotions.map(e => (
                                    <th key={e.key} className="text-center px-1 py-1 font-bold" style={{ color: theme.text }} title={e.label}>
                                      <span className="text-base">{e.emoji}</span>
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {gridPeriods.map(period => (
                                  <tr key={period.key}>
                                    <td className="py-1 pr-3 font-bold text-xs opacity-60 whitespace-nowrap" style={{ color: theme.text }}>{period.label}</td>
                                    {gridEmotions.map(e => {
                                      const cnt = periodEmotionMatrix[period.key]?.[e.key] ?? 0;
                                      return (
                                        <td key={e.key} className="text-center px-1 py-0.5">
                                          {cnt > 0 ? (
                                            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black mx-auto"
                                              style={{ background: e.border, opacity: cellOpacity(cnt), color: "#fff" }}>
                                              {cnt}
                                            </div>
                                          ) : (
                                            <div className="w-7 h-7 mx-auto" />
                                          )}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* T008: Smart insights */}
                      {pc.length > 0 && (
                        <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                          <p className="text-sm font-bold mb-3" style={{ color: theme.text }}>Insights</p>
                          {insights.length === 0 ? (
                            <p className="text-sm font-semibold opacity-60" style={{ color: theme.text }}>✅ Nothing unusual to flag</p>
                          ) : (
                            <div className="flex flex-col gap-2">
                              {insights.map((ins, i) => (
                                <div key={i} className="px-3 py-2 rounded-xl text-sm font-semibold" style={{ background: theme.soft, color: theme.text }}>{ins}</div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Mood timeline */}
                      {moodData.length > 1 && (
                        <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                          <p className="text-sm font-bold mb-3" style={{ color: theme.text }}>Mood over time</p>
                          <ResponsiveContainer width="100%" height={160}>
                            <LineChart data={moodData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke={`${theme.soft}`} />
                              <XAxis dataKey="label" tick={{ fontSize: 9, fill: theme.text }} interval="preserveStartEnd" />
                              <YAxis tick={{ fontSize: 10, fill: theme.text }} domain={[-2.5, 2.5]} ticks={[-2, -1, 0, 1, 2]} />
                              <ReferenceLine y={0} stroke={theme.text} strokeDasharray="4 4" strokeOpacity={0.3} />
                              <Tooltip
                                formatter={(v: number) => [v > 0 ? `+${v}` : String(v), "Mood score"]}
                                contentStyle={{ background: theme.card, border: "none", borderRadius: 12, fontSize: 12 }}
                                labelStyle={{ fontSize: 10 }}
                              />
                              <Line type="monotone" dataKey="score" stroke={theme.btn} strokeWidth={2.5} dot={{ r: 4, fill: theme.btn }} connectNulls />
                            </LineChart>
                          </ResponsiveContainer>
                          <p className="text-xs opacity-30 mt-2" style={{ color: theme.text }}>Joy=+2, Nostalgia=+1, Envy/Ennui/Embarrassment/Disgust=−1, Sadness/Anger/Fear/Anxiety=−2</p>
                        </div>
                      )}

                      {/* Emotion snapshots */}
                      <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                        <p className="text-sm font-bold mb-3" style={{ color: theme.text }}>Emotion snapshots</p>
                        {pc.length === 0 ? (
                          <p className="text-sm opacity-40 italic" style={{ color: theme.text }}>No recent check-ins yet.</p>
                        ) : (
                          <div className="space-y-3">
                            {pc.slice(0, 3).map((c) => {
                              const e = emotionInfo(c.emotionKey);
                              const ctx = c.contextKey ? contextInfo(c.contextKey) : null;
                              return (
                                <div key={`snapshot-${c.id}`} className="rounded-3xl overflow-hidden border" style={{ borderColor: `${theme.soft}88`, background: theme.bg }}>
                                  <div className="flex items-stretch">
                                    <EmotionImagePanel emotion={e} fallbackInitial={selectedPupil?.firstName?.charAt(0)} className="w-24 shrink-0" />
                                    <div className="flex-1 p-4">
                                      <EmotionTextBlock
                                        emotion={e}
                                        dateText={`${fmtDateShort(c.dateLocal)} - ${periodInfo(c.periodKey).label}`}
                                        theme={theme}
                                        extra={
                                          <div className="flex flex-wrap items-center gap-2">
                                            <IntensityMeter value={c.intensity} />
                                            {ctx ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: ctx.bgTo, color: "#1e1b4b" }}>{ctx.label}</span> : null}
                                            {c.note ? <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "rgba(37,99,235,0.14)", color: "#2563eb" }}>Has note</span> : null}
                                          </div>
                                        }
                                      />
                                      {c.note ? (
                                        <div className="mt-3 rounded-2xl px-4 py-3" style={{ background: theme.soft }}>
                                          <p className="text-sm leading-relaxed italic" style={{ color: theme.text }}>{c.note}</p>
                                        </div>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Their words */}
                      <div className="rounded-2xl p-4 shadow-sm" style={{ background: theme.card }}>
                        <p className="text-sm font-bold mb-3" style={{ color: theme.text }}>📝 What they've written ({pupilNotes.length})</p>
                        {pupilNotes.length === 0 ? (
                          <p className="text-sm opacity-40 italic" style={{ color: theme.text }}>This pupil hasn't written any notes yet.</p>
                        ) : (
                          <div className="space-y-3">
                            {pupilNotes.map((c) => {
                              const e = emotionInfo(c.emotionKey);
                              const ctx = c.contextKey ? contextInfo(c.contextKey) : null;
                              return (
                                <div key={c.id} className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {e && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: e.bgTo, color: "#1e1b4b" }}>{e.emoji} {e.label}</span>}
                                    {ctx && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: ctx.bgTo, color: "#1e1b4b" }}>{ctx.emoji} {ctx.label}</span>}
                                    <span className="text-xs opacity-40 font-semibold" style={{ color: theme.text }}>{fmtDateShort(c.dateLocal)} · {periodInfo(c.periodKey).label}</span>
                                  </div>
                                  <div className="rounded-xl px-4 py-3 relative" style={{ background: theme.soft }}>
                                    <span className="absolute top-1 left-2 text-2xl opacity-20" style={{ color: theme.text, lineHeight: 1 }}>"</span>
                                    <p className="text-sm pl-3 leading-relaxed italic" style={{ color: theme.text }}>{c.note}</p>
                                    <span className="absolute bottom-0 right-3 text-2xl opacity-20" style={{ color: theme.text, lineHeight: 1 }}>"</span>
                                  </div>
                                  <TeacherNoteSection checkin={c} {...noteHandlers} />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Full history (collapsible) */}
                      <div>
                        <button onClick={() => setProfileHistoryOpen((o) => !o)}
                          className="flex items-center gap-2 text-sm font-bold px-3 py-2 rounded-xl w-full text-left"
                          style={{ background: theme.card, color: theme.text }}>
                          <Eye size={14} />
                          Show all {pc.length} check-ins
                          {profileHistoryOpen ? <ChevronUp size={14} className="ml-auto opacity-50" /> : <ChevronDown size={14} className="ml-auto opacity-50" />}
                        </button>
                        <AnimatePresence>
                          {profileHistoryOpen && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                              <div className="mt-2 space-y-1">
                                {[...sortedCheckins].reverse().map((c) => {
                                  const e = emotionInfo(c.emotionKey);
                                  const ctx = c.contextKey ? contextInfo(c.contextKey) : null;
                                  return (
                                    <div key={c.id} className="flex items-center gap-2 flex-wrap text-sm py-2 px-3 rounded-xl border" style={{ background: theme.card, borderColor: `${theme.soft}88` }}>
                                      <span className="text-xs opacity-40 w-20 shrink-0 font-semibold" style={{ color: theme.text }}>{fmtDateShort(c.dateLocal)}</span>
                                      <span className="text-xs opacity-40 w-10 shrink-0" style={{ color: theme.text }}>{c.timeLocal}</span>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: e ? e.bgTo : "#ddd", color: "#1e1b4b" }}>{e?.emoji} {e?.label ?? c.emotionKey}</span>
                                      <span className="text-xs opacity-40 shrink-0" style={{ color: theme.text }}>{periodInfo(c.periodKey).label}</span>
                                      {ctx && <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs font-bold" style={{ background: ctx.bgTo, color: "#1e1b4b" }}>{ctx.emoji} {ctx.label}</span>}
                                      {c.note && <span className="text-xs italic opacity-60 truncate max-w-[160px]" style={{ color: theme.text }}>💬 {c.note}</span>}
                                      {c.teacherNote && <span className="text-xs italic opacity-50 truncate max-w-[120px]" style={{ color: theme.text }}>📝 {c.teacherNote}</span>}
                                      <button onClick={() => deleteMutation.mutate(c.id)} className="ml-auto p-1 rounded-full opacity-20 hover:opacity-80 hover:text-red-500 transition-all" style={{ color: theme.text }}><Trash2 size={11} /></button>
                                    </div>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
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
                  <input type="date" value={exportFrom} onChange={(e) => setExportFrom(e.target.value)} className="rounded-lg px-2 py-1 border-0 shadow-sm font-semibold" style={{ background: theme.soft, color: theme.text }} />
                </div>
                <div className="flex items-center gap-2">
                  <label className="font-bold">To</label>
                  <input type="date" value={exportTo} onChange={(e) => setExportTo(e.target.value)} className="rounded-lg px-2 py-1 border-0 shadow-sm font-semibold" style={{ background: theme.soft, color: theme.text }} />
                </div>
              </div>
              <p className="text-sm opacity-50" style={{ color: theme.text }}>{exportData.length > 0 ? `${exportData.length} check-ins in range.` : "Select a date range above."}</p>
              <button data-testid="export-csv-btn" onClick={exportCSV}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-white shadow transition-transform active:scale-95"
                style={{ background: theme.btn }}>
                <Download size={18} /> Download CSV
              </button>
              <p className="text-xs opacity-40" style={{ color: theme.text }}>Columns: date, period, pupil_id, first_name, emotion, intensity, help, context, note, teacher_note, reviewed, timestamp</p>
            </div>
          </div>
        )}

        {/* ── SETTINGS ───────────────────────────────────────────── */}
        {tab === "settings" && (
          <div className="max-w-xl mx-auto space-y-4">
            <h2 className="text-xl font-bold mb-4" style={{ color: theme.text }}>Settings</h2>
            <div className="rounded-2xl p-5 shadow-sm space-y-4" style={{ background: theme.card }}>
              {[
                { key: "showHelp",      label: "Show 'What would help?' screen",     desc: "Only shown for negative emotions" },
                { key: "showContext",   label: "Show 'Where is this from?' screen",  desc: "Home / school / friends / other" },
                { key: "showNote",      label: "Show free-text note screen",          desc: "Let pupils optionally type a few words" },
                { key: "showNostalgia", label: "Show Nostalgia emotion",             desc: "Adds a 10th emotion card" },
                { key: "allowRecheck",  label: "Allow re-check in same period",      desc: "Lets pupils check in more than once" },
              ].map((opt) => (
                <div key={opt.key} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-sm" style={{ color: theme.text }}>{opt.label}</p>
                    <p className="text-xs opacity-50" style={{ color: theme.text }}>{opt.desc}</p>
                  </div>
                  <button data-testid={`setting-${opt.key}`}
                    onClick={() => updateSettings({ [opt.key]: !settings[opt.key as keyof CheckinSettings] } as Partial<CheckinSettings>)}
                    className="w-12 h-6 rounded-full transition-all shrink-0 relative"
                    style={{ background: settings[opt.key as keyof CheckinSettings] ? theme.btn : theme.soft }}>
                    <div className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all" style={{ left: settings[opt.key as keyof CheckinSettings] ? "calc(100% - 22px)" : "2px" }} />
                  </button>
                </div>
              ))}
              <div className="border-t pt-4" style={{ borderColor: theme.soft }}>
                <p className="font-bold text-sm mb-2" style={{ color: theme.text }}>Theme</p>
                <div className="flex gap-3">
                  {Object.entries(CHECKIN_THEMES).map(([name, t]) => (
                    <button key={name} onClick={() => updateSettings({ theme: name as ThemeName })}
                      className="w-10 h-10 rounded-full border-4 transition-all"
                      style={{ background: t.accent, borderColor: settings.theme === name ? t.text : "transparent" }} title={name} />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: theme.soft }}>
                <div>
                  <p className="font-bold text-sm" style={{ color: theme.text }}>Reduce motion</p>
                  <p className="text-xs opacity-50" style={{ color: theme.text }}>Replaces animations with simple fades</p>
                </div>
                <button data-testid="setting-reduceMotion" onClick={() => updateSettings({ reduceMotion: !settings.reduceMotion })}
                  className="w-12 h-6 rounded-full transition-all shrink-0 relative"
                  style={{ background: settings.reduceMotion ? theme.btn : theme.soft }}>
                  <div className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all" style={{ left: settings.reduceMotion ? "calc(100% - 22px)" : "2px" }} />
                </button>
              </div>
            </div>
            <div className="rounded-2xl p-5 shadow-sm space-y-3" style={{ background: theme.card }}>
              <p className="font-bold text-sm" style={{ color: theme.text }}>Change PIN</p>
              {newPinStep === "idle"
                ? <button onClick={() => { setNewPinStep("current"); setPinChange({ current: "", new: "", confirm: "" }); setPinChangeMsg(""); }}
                    className="px-4 py-2 rounded-xl text-sm font-bold text-white" style={{ background: theme.btn }}>Change PIN</button>
                : (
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
                        (async () => {
                          if (newPinStep === "current") {
                            const h = await hashPin(pinChange.current);
                            if (h === storedPinHash) setNewPinStep("new"); else setPinChangeMsg("Incorrect current PIN.");
                          } else if (newPinStep === "new") {
                            if (pinChange.new.length === 4) setNewPinStep("confirm"); else setPinChangeMsg("PIN must be 4 digits.");
                          } else {
                            if (pinChange.new === pinChange.confirm) {
                              const newHash = await hashPin(pinChange.new);
                              await fetch("/api/store/checkin:pin_hash", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value: newHash }) });
                              setStoredPinHash(newHash);
                              setNewPinStep("idle"); setPinChangeMsg("PIN changed successfully.");
                            } else setPinChangeMsg("PINs don't match.");
                          }
                        })();
                      }} className="px-3 py-1.5 rounded-lg text-sm font-bold text-white" style={{ background: theme.btn }}>Next</button>
                      <button onClick={() => { setNewPinStep("idle"); setPinChangeMsg(""); }} className="px-3 py-1.5 rounded-lg text-sm font-bold opacity-50" style={{ color: theme.text }}>Cancel</button>
                    </div>
                    {pinChangeMsg && <p className="text-sm font-semibold" style={{ color: pinChangeMsg.includes("success") ? "#16a34a" : "#dc2626" }}>{pinChangeMsg}</p>}
                  </div>
                )}
            </div>
          </div>
        )}

        {/* ── IMAGES ─────────────────────────────────────────────── */}
        {tab === "setup" && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="rounded-2xl overflow-hidden shadow-sm" style={{ background: theme.card }}>
              <div className="px-5 py-4 flex items-center justify-between" style={{ background: theme.soft }}>
                <div>
                  <h2 className="text-lg font-bold" style={{ color: theme.text }}>📸 Emotion Image Manager</h2>
                  <p className="text-xs opacity-50 mt-0.5" style={{ color: theme.text }}>Images are stored in the database — they persist after publishing.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: theme.btn + "33", color: theme.btn }}>{uploadedKeys.size} / {EMOTIONS.length} uploaded</span>
                  <button onClick={() => refetchImages()} className="p-2 rounded-xl hover:opacity-70" style={{ background: theme.card, color: theme.text }}><RefreshCw size={14} /></button>
                </div>
              </div>
              {uploadError && (
                <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 bg-red-50 text-red-600">
                  <XCircle size={15} className="shrink-0" />{uploadError}
                  <button onClick={() => setUploadError(null)} className="ml-auto"><X size={13} /></button>
                </div>
              )}
              <div className="p-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {EMOTIONS.map((e) => {
                  const isUploaded = uploadedKeys.has(e.key);
                  const meta = imageList.find((i) => i.emotionKey === e.key);
                  const isUploading = uploadingKey === e.key;
                  return (
                    <div key={e.key} className="rounded-2xl overflow-hidden border-2 transition-all" style={{ background: theme.soft, borderColor: isUploaded ? "#22c55e" : theme.card }}>
                      <div className="relative aspect-square w-full overflow-hidden" style={{ background: `linear-gradient(135deg, ${e.bgFrom}, ${e.bgTo})` }}>
                        {isUploaded
                          ? <img src={`/api/insideout/${e.key}?t=${Date.now()}`} alt={e.label} className="w-full h-full object-cover" />
                          : <div className="w-full h-full flex flex-col items-center justify-center gap-1 opacity-40"><FileImage size={28} style={{ color: e.border }} /><span className="text-xs font-bold" style={{ color: e.border }}>No image</span></div>
                        }
                        {isUploading && <div className="absolute inset-0 flex items-center justify-center" style={{ background: "#00000044" }}><div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" /></div>}
                        {isUploaded && !isUploading && <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-green-500 flex items-center justify-center shadow"><CheckCircle size={12} className="text-white" /></div>}
                      </div>
                      <div className="px-3 py-2.5">
                        <div className="flex items-center gap-1 mb-1"><span className="text-base">{e.emoji}</span><span className="font-bold text-sm" style={{ color: theme.text }}>{e.label}</span></div>
                        {meta && <p className="text-xs opacity-40 mb-1.5" style={{ color: theme.text }}>{meta.sizeBytes ? `${(meta.sizeBytes / 1024).toFixed(0)} KB` : ""}{meta.updatedAt ? ` · ${new Date(meta.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}</p>}
                        <div className="flex gap-1.5">
                          <button disabled={isUploading} onClick={() => fileInputRefs.current[e.key]?.click()}
                            className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl text-xs font-bold text-white active:scale-95 disabled:opacity-50"
                            style={{ background: theme.btn }}>
                            <Upload size={11} /> {isUploaded ? "Replace" : "Upload"}
                          </button>
                          {isUploaded && <button disabled={deleteImageMutation.isPending} onClick={() => deleteImageMutation.mutate(e.key)} className="p-1.5 rounded-xl active:scale-95 disabled:opacity-50" style={{ background: "#fee2e2", color: "#dc2626" }}><Trash2 size={11} /></button>}
                        </div>
                        <input ref={(el) => { fileInputRefs.current[e.key] = el; }} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden"
                          onChange={(ev) => { const f = ev.target.files?.[0]; if (f) handleFileSelect(e.key, f); ev.target.value = ""; }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="px-5 pb-4"><p className="text-xs opacity-40 font-semibold" style={{ color: theme.text }}>PNG · JPG · WEBP · GIF · Max 3 MB per image</p></div>
            </div>
            <div className="rounded-2xl p-5 shadow-sm" style={{ background: theme.card }}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-base" style={{ color: theme.text }}>📋 Quick Setup Guide</h3>
                <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-white text-sm shadow" style={{ background: theme.btn }}><Printer size={13} /> Print</button>
              </div>
              <ol className="list-decimal list-inside space-y-2 text-sm" style={{ color: theme.text }}>
                <li>Go to the <strong>Images</strong> tab in the dashboard.</li>
                <li>Tap <strong>Upload</strong> next to each Inside Out character.</li>
                <li>Images are saved to the database — they persist after publishing.</li>
                <li>To swap: tap <strong>Replace</strong>. To remove: tap the bin icon.</li>
              </ol>
            </div>
          </div>
        )}

      </div>

      {/* ── CLASS VIEW OVERLAY ─────────────────────────────────── */}
      <AnimatePresence>
        {showClassView && (() => {
          const filtered = classViewPeriod
            ? todayDetail.filter((r) => r.periodKey === classViewPeriod)
            : todayDetail;
          const emotionCounts: Record<string, number> = {};
          for (const r of filtered) {
            emotionCounts[r.emotionKey] = (emotionCounts[r.emotionKey] ?? 0) + 1;
          }
          const sorted = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1]);
          const posCount = filtered.filter((r) => !CONCERN_EMOTIONS.has(r.emotionKey)).length;
          const posPct = filtered.length > 0 ? Math.round((posCount / filtered.length) * 100) : null;
          const total = allPupils.length;
          const moodBadgeColour = posPct === null ? "#6b7280" : posPct >= 60 ? "#16a34a" : posPct >= 40 ? "#f59e0b" : "#dc2626";
          const periodLabel = classViewPeriod ? periodInfo(classViewPeriod).label : null;
          const heading = periodLabel
            ? `How did P4 feel during ${periodLabel}?`
            : "How is P4 feeling today?";

          // Rainbow arc geometry — SVG viewBox 1000×620, arcs centred at (500, 720)
          const CX = 500, CY = 720;
          const BASE_R = 160;
          const STEP_R = 95;
          const arcPath = (r: number) =>
            `M ${CX - r} ${CY} A ${r} ${r} 0 0 1 ${CX + r} ${CY}`;

          return (
            <motion.div
              key="class-view"
              data-testid="class-view-overlay"
              className="fixed inset-0 z-50 flex flex-col items-center justify-center outline-none overflow-hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              style={{ background: theme.bg }}
              onKeyDown={(e) => { if (e.key === "Escape") setShowClassView(false); }}
              tabIndex={-1}
            >
              {/* ── Rainbow SVG background ─────────────────────── */}
              <AnimatePresence mode="wait">
                <motion.svg
                  key={classViewPeriod ?? "all"}
                  className="absolute inset-0 w-full h-full"
                  viewBox="0 0 1000 620"
                  preserveAspectRatio="xMidYMax meet"
                  style={{ zIndex: 0 }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  {filtered.length === 0 ? (
                    /* Empty state: faint grey placeholder arcs */
                    [180, 275, 370, 465, 560].map((r, i) => (
                      <path
                        key={r}
                        d={arcPath(r)}
                        fill="none"
                        stroke="#aaaaaa"
                        strokeWidth="3"
                        strokeDasharray="12 10"
                        strokeLinecap="round"
                        opacity={0.18 - i * 0.02}
                      />
                    ))
                  ) : (
                    /* Real emotion arcs — most popular = innermost (rendered last = on top) */
                    [...sorted].reverse().map(([ekey, cnt], revIdx) => {
                      const fwdIdx = sorted.length - 1 - revIdx;
                      const r = BASE_R + fwdIdx * STEP_R;
                      const strokeW = Math.max(32, Math.min(120, (cnt / filtered.length) * 220));
                      const e = emotionInfo(ekey);
                      return (
                        <motion.path
                          key={ekey}
                          d={arcPath(r)}
                          fill="none"
                          stroke={e?.border ?? "#ccc"}
                          strokeWidth={strokeW}
                          strokeLinecap="round"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 0.62 }}
                          transition={{
                            delay: 0.35 + revIdx * 0.14,
                            duration: 0.9,
                            ease: "easeInOut",
                          }}
                        />
                      );
                    })
                  )}
                </motion.svg>
              </AnimatePresence>

              {/* ── Close button ───────────────────────────────── */}
              <motion.button
                data-testid="class-view-close"
                onClick={() => setShowClassView(false)}
                className="absolute top-6 right-8 text-4xl font-bold z-20"
                style={{ color: theme.text, opacity: 0.35 }}
                whileHover={{ scale: 1.2, rotate: 90, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >✕</motion.button>

              {/* ── Period selector pills ──────────────────────── */}
              <motion.div
                className="relative z-10 flex items-center gap-2 flex-wrap justify-center mb-5"
                initial={{ opacity: 0, y: -16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.4 }}
              >
                <button
                  onClick={() => setClassViewPeriod(null)}
                  className="px-3 py-1 rounded-full text-sm font-bold transition-all shadow-sm"
                  style={{ background: !classViewPeriod ? theme.btn : theme.card, color: !classViewPeriod ? "#fff" : theme.text }}
                >All day</button>
                {ALL_PERIOD_KEYS.map((pkey) => (
                  <button
                    key={pkey}
                    onClick={() => setClassViewPeriod(pkey)}
                    className="px-3 py-1 rounded-full text-sm font-bold transition-all shadow-sm"
                    style={{ background: classViewPeriod === pkey ? theme.btn : theme.card, color: classViewPeriod === pkey ? "#fff" : theme.text }}
                  >{periodInfo(pkey).label}</button>
                ))}
              </motion.div>

              {/* ── Main content (keyed to period → replays animations) ── */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={classViewPeriod ?? "all"}
                  className="relative z-10 flex flex-col items-center w-full px-10"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28 }}
                >
                  {/* Heading */}
                  <motion.h1
                    className="text-5xl font-black text-center mb-3"
                    style={{ color: theme.text, fontFamily: "'Nunito', sans-serif", textShadow: "0 2px 12px rgba(0,0,0,0.10)" }}
                    initial={{ opacity: 0, y: -24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.18, duration: 0.5, ease: "easeOut" }}
                  >{heading}</motion.h1>

                  {/* Participation subtitle */}
                  <motion.p
                    className="text-xl font-bold mb-6"
                    style={{ color: theme.text, opacity: 0.55, textShadow: "0 1px 6px rgba(0,0,0,0.08)" }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.55 }}
                    transition={{ delay: 0.36, duration: 0.4 }}
                  >
                    {filtered.length === 0
                      ? "No check-ins yet"
                      : total > 0
                        ? `${filtered.length} of ${total} pupils checked in`
                        : `${filtered.length} check-in${filtered.length !== 1 ? "s" : ""}`}
                  </motion.p>

                  {filtered.length === 0 ? (
                    <motion.div
                      className="text-center"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 0.45, scale: 1 }}
                      transition={{ delay: 0.45, duration: 0.4 }}
                    >
                      <p className="text-7xl mb-3">🌅</p>
                      <p className="text-2xl font-bold" style={{ color: theme.text }}>No check-ins yet for this period</p>
                    </motion.div>
                  ) : (
                    <>
                      {/* Emotion blocks — spring pop-up with stagger */}
                      <div className="flex items-end gap-4 mb-6 w-full max-w-4xl justify-center flex-wrap">
                        {sorted.map(([ekey, cnt], idx) => {
                          const e = emotionInfo(ekey);
                          const heightPct = Math.max(20, (cnt / filtered.length) * 100);
                          return (
                            <motion.div
                              key={ekey}
                              className="flex flex-col items-center gap-2"
                              initial={{ opacity: 0, y: 55, scale: 0.6 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ delay: 0.5 + idx * 0.11, type: "spring", stiffness: 230, damping: 19 }}
                              whileHover={{ scale: 1.1, y: -8 }}
                            >
                              <motion.span
                                className="text-4xl font-black"
                                style={{ color: theme.text, textShadow: "0 2px 8px rgba(0,0,0,0.1)" }}
                                initial={{ opacity: 0, scale: 0 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.58 + idx * 0.11, type: "spring", stiffness: 300 }}
                              >{cnt}</motion.span>
                              <motion.div
                                className="rounded-3xl flex items-center justify-center text-5xl shadow-lg"
                                style={{
                                  background: e?.bgTo ?? "#ddd",
                                  width: `${Math.max(88, heightPct * 1.4)}px`,
                                  height: `${Math.max(96, heightPct * 2)}px`,
                                }}
                              >{e?.emoji ?? "❓"}</motion.div>
                              <motion.span
                                className="text-sm font-bold text-center"
                                style={{ color: theme.text }}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.68 + idx * 0.11, duration: 0.3 }}
                              >{e?.label ?? ekey}</motion.span>
                            </motion.div>
                          );
                        })}
                      </div>

                      {/* Positive % badge */}
                      {posPct !== null && (
                        <motion.div
                          className="rounded-full font-black text-white shadow-2xl"
                          style={{ background: moodBadgeColour, fontSize: "1.75rem", padding: "0.85rem 2.2rem" }}
                          initial={{ opacity: 0, scale: 0.4 }}
                          animate={{ opacity: 1, scale: [0.4, 1.1, 1] }}
                          transition={{ delay: 1.35, duration: 0.75, times: [0, 0.6, 1], ease: "easeOut" }}
                        >
                          {posPct >= 60 ? "😊" : posPct >= 40 ? "😐" : "😟"} {posPct}% positive
                        </motion.div>
                      )}
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* ── Legend at bottom ───────────────────────────── */}
              {sorted.length > 0 && (
                <motion.div
                  className="absolute bottom-5 left-0 right-0 z-10 flex justify-center gap-2 flex-wrap px-8"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.3, duration: 0.5 }}
                >
                  {sorted.map(([ekey, cnt], idx) => {
                    const e = emotionInfo(ekey);
                    return (
                      <motion.span
                        key={ekey}
                        className="inline-flex items-center gap-1.5 text-sm font-bold px-3 py-1.5 rounded-full shadow-sm"
                        style={{ background: e?.bgTo ?? "#ddd", color: "#1e1b4b" }}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 1.35 + idx * 0.06 }}
                      >
                        {e?.emoji} {e?.label} · {cnt}
                      </motion.span>
                    );
                  })}
                </motion.div>
              )}
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </main>
  );
}
