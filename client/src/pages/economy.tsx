import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRightLeft,
  Check,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Banknote,
  Lock,
  PiggyBank,
  Plus,
  Settings,
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  Trash2,
  Users,
  X,
  Zap,
  BarChart3,
  TrendingUp,
} from "lucide-react";
import { useEconomy } from "@/modules/economy/context";
import { useHubSettings } from "@/modules/hub-settings/context";
import {
  approveSpend,
  getAccount,
  getPendingApprovals,
  getPupilPinCredential,
  getTransactions,
  resetClassJar,
  teacherResetPupilPin,
  teacherBoostClassJar,
  voidTransaction,
} from "@/modules/economy/api";
import type {
  EconomyAutomationRule,
  EconomyConfig,
  EconomyTransaction,
  EarnPreset,
  SavingsJar,
  ShopItem,
  EconomyToolKey,
  EconomyRewardMode,
} from "@/modules/economy/types";
import { DEFAULT_EARN_PRESETS, DEFAULT_ECONOMY_AUTOMATION_RULES, DEFAULT_SHOP_ITEMS } from "@/modules/economy/types";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Pupil = { id: string; firstName: string; active: boolean; sortOrder: number };

function usePupils() {
  return useQuery<Pupil[]>({
    queryKey: ["/api/pupils"],
    queryFn: () => fetch("/api/pupils", { credentials: "include" }).then((r) => r.json()),
  });
}

const PUPIL_COLOURS = [
  "#7c3aed","#db2777","#0d9488","#d97706","#2563eb","#dc2626","#059669","#7c3aed",
];

function getColour(idx: number) { return PUPIL_COLOURS[idx % PUPIL_COLOURS.length]; }

function heatmapClass(bal: number, max: number): string {
  if (max <= 0) return "";
  const pct = bal / max;
  if (pct >= 0.75) return "bankv2-tile--rich";
  if (pct >= 0.45) return "bankv2-tile--hot";
  if (pct >= 0.15) return "bankv2-tile--warm";
  return "bankv2-tile--cold";
}

const EMOJI_LIST = [
  "\u{1F3AF}", "\u{1F31F}", "\u{1F4A1}", "\u{1F4DA}", "\u{1F3C6}",
  "\u{1F3A8}", "\u{1F3B5}", "\u{1F355}", "\u{26BD}", "\u{1F3AE}",
  "\u{1F381}", "\u{1F308}", "\u{1F981}", "\u{1F984}", "\u{1F418}",
  "\u{1F366}", "\u{1F3AA}", "\u{1F3AD}", "\u{1F3AC}", "\u{1F52E}",
];

function BankCrest({ size = 28, colour = "#0f2d5c" }: { size?: number; colour?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L3 6v6c0 5.25 3.75 10.15 9 11.35C17.25 22.15 21 17.25 21 12V6L12 2z"
        stroke={colour} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
      <circle cx="12" cy="11" r="2.5" stroke={colour} strokeWidth="1.4" />
      <path d="M8.5 15.5c0-1.93 1.57-3.5 3.5-3.5s3.5 1.57 3.5 3.5" stroke={colour} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function WaitBadge({ timestamp }: { timestamp: string }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const t0 = Date.parse(timestamp);
    const tick = () => setElapsed(Math.floor((Date.now() - t0) / 60000));
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [timestamp]);
  const label = elapsed < 1 ? "Just now" : elapsed === 1 ? "1 min ago" : `${elapsed} mins ago`;
  return <span className="bankv2-wait-badge">{label}</span>;
}

function ordinalShort(date: Date) {
  return date.toLocaleDateString("en-GB", { weekday: "short" });
}

function startOfDayKey(ts: string) {
  return new Date(ts).toISOString().slice(0, 10);
}

function GlassTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ color: string; name: string; value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "rgba(255,255,255,0.96)", backdropFilter: "blur(12px)", borderRadius: 16, border: "1px solid rgba(148,163,184,0.2)", padding: "10px 12px", boxShadow: "0 10px 30px -16px rgba(15,23,42,0.35)" }}>
      {label ? <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 4 }}>{label}</div> : null}
      {payload.map((entry) => (
        <div key={entry.name} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700, color: "#0f2d5c" }}>
          <span style={{ width: 8, height: 8, borderRadius: 999, background: entry.color }} />
          <span>{entry.name}: {entry.value}</span>
        </div>
      ))}
    </div>
  );
}

const AUTOMATION_TOOL_DEFS: Array<{
  key: EconomyToolKey;
  label: string;
  description: string;
  eventLabel: string;
  completionOnly?: boolean;
}> = [
  { key: "manual", label: "Manual quick award", description: "Teacher recognition overlay available anywhere in the app.", eventLabel: "teacher_recognition" },
  { key: "checkin", label: "Emotional check-in", description: "Completion-only check-in reward. Never award for the emotion itself.", eventLabel: "session_completed", completionOnly: true },
  { key: "flash-recall", label: "Flash & Recall", description: "Reward a completed round or session from the activity screen.", eventLabel: "session_completed" },
  { key: "class-jobs", label: "Class jobs", description: "Weekly wages or role completion pay for classroom responsibilities.", eventLabel: "job_completed" },
  { key: "quick-check", label: "Quick Check", description: "Reward a completed exit ticket or traffic-light check once per pupil.", eventLabel: "task_completed" },
  { key: "reading", label: "Reading", description: "Optional reward for completed reading practice sessions.", eventLabel: "session_completed" },
  { key: "newsround", label: "Newsround Reporter", description: "Reward a completed reporter note or report once per story.", eventLabel: "task_completed" },
  { key: "spelling", label: "Spelling", description: "Optional reward for completed spelling practice sessions.", eventLabel: "session_completed" },
  { key: "numeracy", label: "Numeracy", description: "Optional reward for completed numeracy practice sessions.", eventLabel: "session_completed" },
  { key: "morning-meeting", label: "Morning meeting", description: "Optional reward for participation or completed class meeting routines.", eventLabel: "session_completed" },
  { key: "inquiry", label: "Inquiry Studio", description: "Completion reward for investigation sessions when the teacher wants it.", eventLabel: "session_completed", completionOnly: true },
];

function defaultToolRule(toolKey: EconomyToolKey): EconomyAutomationRule {
  return DEFAULT_ECONOMY_AUTOMATION_RULES.tools[toolKey] ?? DEFAULT_ECONOMY_AUTOMATION_RULES.tools.manual!;
}

export default function EconomyDashboard() {
  const [, setLocation] = useLocation();
  const { config, shop, templates, classKey, activeTemplateId, saveConfig, saveShop, saveTemplate, awardCoins, refresh, applyTemplate } = useEconomy();
  const { schoolName } = useHubSettings();
  const { data: pupils = [] } = usePupils();
  const activePupils = pupils.filter((p) => p.active);

  const [tab, setTab] = useState<"overview"|"award"|"spends"|"shop"|"team"|"ledger"|"settings">("overview");
  const [selectedPupilIds, setSelectedPupilIds] = useState<Set<string>>(new Set());
  const [awardAmount, setAwardAmount] = useState(1);
  const [awardReason, setAwardReason] = useState(config.earnPresets?.[0]?.title ?? "Great work");
  const [customReason, setCustomReason] = useState("");
  const [awarding, setAwarding] = useState(false);
  const [awardSuccess, setAwardSuccess] = useState(false);

  const [pendingApprovals, setPendingApprovals] = useState<EconomyTransaction[]>([]);
  const [balances, setBalances] = useState<Record<string, number>>({});

  const [draftConfig, setDraftConfig] = useState<EconomyConfig>(config);
  const [draftShop, setDraftShop] = useState<ShopItem[]>(shop);
  const [templateName, setTemplateName] = useState("Custom bank template");
  const [newItem, setNewItem] = useState<Partial<ShopItem>>({ requiresApproval: true });
  const [newItemEmoji, setNewItemEmoji] = useState("🎁");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [luckyMsg, setLuckyMsg] = useState<string | null>(null);
  const [matchAmt, setMatchAmt] = useState<Record<string, string>>({});
  const [newJar, setNewJar] = useState({ label: "", targetAmount: 30, emoji: "" });

  const [recentAwards, setRecentAwards] = useState<Array<{name:string,amount:number,reason:string,time:Date}>>([]);
  const [allTxns, setAllTxns] = useState<EconomyTransaction[]>([]);
  const [ledgerFilter, setLedgerFilter] = useState<"all"|"earn"|"spend"|"give">("all");
  const [batchApproving, setBatchApproving] = useState(false);

  const [draftPresets, setDraftPresets] = useState<EarnPreset[]>(config.earnPresets ?? DEFAULT_EARN_PRESETS);
  const [pinTargetId, setPinTargetId] = useState<string>("");
  const [tempPin, setTempPin] = useState("");
  const [pinResetBusy, setPinResetBusy] = useState(false);
  const [pinResetMsg, setPinResetMsg] = useState<string | null>(null);
  const [pinAudit, setPinAudit] = useState<Array<{
    pupilId: string;
    firstName: string;
    updatedAt: string;
    mustChange: boolean;
    resetBy?: string;
  }>>([]);

  const sym = config.currency.symbol;
  const presets = config.earnPresets ?? DEFAULT_EARN_PRESETS;
  const bankName = `Bank of ${schoolName}`;
  const currentTemplate = templates.find((t) => t.id === activeTemplateId);

  const refreshData = useCallback(async () => {
    const approvals = await getPendingApprovals();
    setPendingApprovals(approvals);
    const ids = activePupils.map((p) => p.id);
    const accs = await Promise.all(ids.map((id) => getAccount(id)));
    const map: Record<string, number> = {};
    accs.forEach((a, i) => { map[ids[i]] = a.balance; });
    setBalances(map);
    const txns = await getTransactions();
    setAllTxns(txns.filter((t) => t.status === "committed").sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)));
  }, [activePupils]);

  useEffect(() => { refreshData(); }, [refreshData]);
  useEffect(() => { setDraftConfig(config); }, [config]);
  useEffect(() => { setDraftShop(shop); }, [shop]);
  useEffect(() => { setDraftPresets(config.earnPresets ?? DEFAULT_EARN_PRESETS); }, [config]);
  useEffect(() => { setTemplateName(currentTemplate?.name ?? "Custom bank template"); }, [currentTemplate?.name]);
  useEffect(() => {
    if (tab === "settings") {
      void loadPinAudit();
    }
  }, [tab, activePupils]);
  useEffect(() => {
    if (!pinTargetId && activePupils.length > 0) {
      setPinTargetId(activePupils[0].id);
    }
  }, [pinTargetId, activePupils]);

  const maxBal = Math.max(1, ...Object.values(balances));

  function togglePupil(id: string) {
    setSelectedPupilIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function selectAll() { setSelectedPupilIds(new Set(activePupils.map((p) => p.id))); }

  async function handleAward() {
    if (!config.enabled || !config.integrations.manualQuickAwardEnabled || selectedPupilIds.size === 0) return;
    setAwarding(true);
    try {
      const reason = customReason.trim() || awardReason;
      await awardCoins({
        pupilIds: Array.from(selectedPupilIds),
        amount: awardAmount,
        reason: { title: reason, category: "earn" },
      });
      setAwardSuccess(true);
      // push to ticker
      Array.from(selectedPupilIds).forEach((pid) => {
        const p = activePupils.find((x) => x.id === pid);
        if (p) setRecentAwards((prev) => [{ name: p.firstName, amount: awardAmount, reason, time: new Date() }, ...prev].slice(0, 5));
      });
      setTimeout(() => setAwardSuccess(false), 1800);
      setSelectedPupilIds(new Set());
      refreshData();
      refresh();
    } finally {
      setAwarding(false);
    }
  }

  async function handleWholeclassBonus() {
    if (!config.enabled || !config.integrations.manualQuickAwardEnabled || activePupils.length === 0) return;
    setAwarding(true);
    try {
      await awardCoins({
        pupilIds: activePupils.map((p) => p.id),
        amount: 1,
        reason: { title: "Whole-class bonus", category: "earn" },
      });
      setAwardSuccess(true);
      activePupils.forEach((p) => setRecentAwards((prev) => [{ name: p.firstName, amount: 1, reason: "Whole-class bonus", time: new Date() }, ...prev].slice(0, 5)));
      setTimeout(() => setAwardSuccess(false), 1800);
      refreshData(); refresh();
    } finally { setAwarding(false); }
  }

  async function handleApproveTransaction(txnId: string) {
    await approveSpend(txnId);
    refreshData();
  }

  async function handleBatchApprove() {
    setBatchApproving(true);
    try {
      await Promise.all(pendingApprovals.map((t) => approveSpend(t.id)));
      refreshData();
    } finally { setBatchApproving(false); }
  }

  async function handleVoidSpend(txnId: string) {
    await voidTransaction(txnId);
    refreshData();
  }

  function addShopItem() {
    if (!newItem.title || !newItem.price) return;
    const item: ShopItem = {
      id: `si_${Date.now()}`,
      title: newItem.title,
      price: Number(newItem.price),
      requiresApproval: newItem.requiresApproval ?? true,
      stock: newItem.stock ? Number(newItem.stock) : undefined,
      iconKey: newItemEmoji,
    };
    setDraftShop((prev) => [...prev, item]);
    setNewItem({ requiresApproval: true });
    setNewItemEmoji("🎁");
    setShowEmojiPicker(false);
  }

  function removeShopItem(id: string) { setDraftShop((prev) => prev.filter((i) => i.id !== id)); }

  async function handleLuckyDip() {
    if (!config.enabled || !config.integrations.manualQuickAwardEnabled || activePupils.length === 0) return;
    const pick = activePupils[Math.floor(Math.random() * activePupils.length)]!;
    await awardCoins({
      pupilIds: [pick.id],
      amount: 1,
      reason: { title: "Lucky dip winner!", category: "earn" },
    });
    setLuckyMsg(`${pick.firstName} won +1 ${sym} - Lucky dip!`);
    setRecentAwards((prev) => [{ name: pick.firstName, amount: 1, reason: "Lucky dip!", time: new Date() }, ...prev].slice(0, 5));
    setTimeout(() => setLuckyMsg(null), 4000);
    refreshData(); refresh();
  }

  function addJarRow() {
    const jars = draftConfig.savingsJars ?? [];
    if (!newJar.label.trim() || jars.length >= 3) return;
    const jar: SavingsJar = {
      id: `jar_${Date.now()}`,
      label: newJar.label.trim(),
      targetAmount: Math.max(1, Number(newJar.targetAmount) || 30),
      currentAmount: 0,
      emoji: newJar.emoji.trim() || undefined,
    };
    setDraftConfig((c) => ({ ...c, savingsJars: [...(c.savingsJars ?? []), jar] }));
    setNewJar({ label: "", targetAmount: 30, emoji: "" });
  }

  function removeJarRow(id: string) {
    setDraftConfig((c) => ({ ...c, savingsJars: (c.savingsJars ?? []).filter((j) => j.id !== id) }));
  }

  function updateAutomationRule(toolKey: EconomyToolKey, patch: Partial<EconomyAutomationRule>) {
    setDraftConfig((current) => {
      const existing = current.integrations.tools[toolKey] ?? defaultToolRule(toolKey);
      return {
        ...current,
        integrations: {
          ...current.integrations,
          tools: {
            ...current.integrations.tools,
            [toolKey]: {
              ...existing,
              ...patch,
              eventTypes: {
                ...existing.eventTypes,
                ...(patch.eventTypes ?? {}),
              },
            },
          },
        },
      };
    });
  }

  function toggleAutomation(toolKey: EconomyToolKey, enabled: boolean) {
    updateAutomationRule(toolKey, { enabled, mode: enabled ? (draftConfig.integrations.tools[toolKey]?.mode ?? defaultToolRule(toolKey).mode) : "off" });
  }

  function setAutomationMode(toolKey: EconomyToolKey, mode: EconomyRewardMode) {
    updateAutomationRule(toolKey, { mode, enabled: mode !== "off" });
  }

  function setAutomationAmount(toolKey: EconomyToolKey, amount: number) {
    updateAutomationRule(toolKey, { amount: Math.max(1, amount) });
  }

  function setAutomationCap(toolKey: EconomyToolKey, value: number | undefined) {
    updateAutomationRule(toolKey, { maxPerPupilPerDay: value });
  }

  function setAutomationSessionCap(toolKey: EconomyToolKey, value: number | undefined) {
    updateAutomationRule(toolKey, { maxPerSession: value });
  }

  function setAutomationCooldown(toolKey: EconomyToolKey, value: number | undefined) {
    updateAutomationRule(toolKey, { cooldownHours: value });
  }

  function setEconomyEnabled(enabled: boolean) {
    setDraftConfig((current) => ({ ...current, enabled }));
  }

  function setManualQuickAwardEnabled(enabled: boolean) {
    setDraftConfig((current) => ({
      ...current,
      integrations: {
        ...current.integrations,
        manualQuickAwardEnabled: enabled,
      },
    }));
  }

  function applyEconomyPreset(preset: "off" | "jobsOnly" | "checkinJobs" | "full") {
    setDraftConfig((current) => {
      const nextTools: Partial<Record<EconomyToolKey, EconomyAutomationRule>> = { ...current.integrations.tools };
      const apply = (toolKey: EconomyToolKey, patch: Partial<EconomyAutomationRule>) => {
        const base = defaultToolRule(toolKey);
        const existing = nextTools[toolKey] ?? base;
        nextTools[toolKey] = {
          ...base,
          ...existing,
          ...patch,
          eventTypes: {
            ...base.eventTypes,
            ...existing.eventTypes,
            ...(patch.eventTypes ?? {}),
          },
        };
      };

      AUTOMATION_TOOL_DEFS.forEach((tool) => apply(tool.key, { enabled: false, mode: "off" }));

      let enabled = preset !== "off";
      let manualQuickAwardEnabled = preset !== "jobsOnly" && preset !== "off";

      if (preset === "off") {
        manualQuickAwardEnabled = false;
      } else {
        apply("class-jobs", { enabled: true, mode: "auto_award", amount: defaultToolRule("class-jobs").amount });
        if (preset !== "jobsOnly") {
          apply("checkin", { enabled: true, mode: "auto_award", amount: defaultToolRule("checkin").amount });
        }
        if (preset === "full") {
          apply("flash-recall", { enabled: true, mode: "teacher_confirm", amount: defaultToolRule("flash-recall").amount });
          apply("reading", { enabled: true, mode: "teacher_confirm", amount: defaultToolRule("reading").amount });
          apply("spelling", { enabled: true, mode: "teacher_confirm", amount: defaultToolRule("spelling").amount });
          apply("numeracy", { enabled: true, mode: "teacher_confirm", amount: defaultToolRule("numeracy").amount });
          apply("morning-meeting", { enabled: true, mode: "teacher_confirm", amount: defaultToolRule("morning-meeting").amount });
          apply("inquiry", { enabled: true, mode: "teacher_confirm", amount: defaultToolRule("inquiry").amount });
        }
      }

      return {
        ...current,
        enabled,
        integrations: {
          ...current.integrations,
          manualQuickAwardEnabled,
          tools: nextTools,
        },
      };
    });
  }

  async function handleBoostJar(jarId: string) {
    const raw = matchAmt[jarId] ?? "5";
    const n = Math.max(1, parseInt(raw, 10) || 5);
    await teacherBoostClassJar(jarId, n);
    refresh(); refreshData();
  }

  async function handleResetJar(jarId: string) {
    await resetClassJar(jarId);
    refresh(); refreshData();
  }

  function generateTempPin() {
    const pin = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
    setTempPin(pin);
  }

  async function loadPinAudit() {
    const creds = await Promise.all(
      activePupils.map(async (p) => {
        const credential = await getPupilPinCredential(p.id);
        if (!credential) return null;
        return {
          pupilId: p.id,
          firstName: p.firstName,
          updatedAt: credential.updatedAt,
          mustChange: credential.mustChange,
          resetBy: credential.resetBy,
        };
      }),
    );
    setPinAudit(creds.filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)));
  }

  async function handleTeacherResetPin() {
    if (!pinTargetId || !/^\d{4}$/.test(tempPin)) {
      setPinResetMsg("Choose a pupil and enter a 4-digit temporary PIN.");
      return;
    }
    setPinResetBusy(true);
    setPinResetMsg(null);
    try {
      await teacherResetPupilPin(pinTargetId, tempPin, "teacher");
      const pupil = activePupils.find((p) => p.id === pinTargetId);
      setPinResetMsg(`Temporary PIN reset for ${pupil?.firstName ?? "pupil"}: ${tempPin}`);
      setTempPin("");
      await loadPinAudit();
    } catch {
      setPinResetMsg("PIN reset failed. Please try again.");
    } finally {
      setPinResetBusy(false);
    }
  }

  function downloadLedgerCSV() {
    const rows = [["Date","Pupil","Type","Amount","Reference"]];
    allTxns.forEach((t) => {
      const pupil = activePupils.find((p) => p.id === t.target?.pupilId);
      rows.push([
        new Date(t.timestamp).toLocaleString("en-GB"),
        pupil?.firstName ?? t.target?.pupilId ?? "class",
        t.type,
        String(t.type === "earn" ? `+${t.amount}` : `-${t.amount}`),
        t.reason.title,
      ]);
    });
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g,'""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${bankName}-ledger.csv`;
    a.click();
  }

  const classTotal = Object.values(balances).reduce((a, b) => a + b, 0);
  const todayTxns = allTxns.filter((t) => {
    const d = new Date(t.timestamp);
    const now = new Date();
    return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const awardsByReason = allTxns
    .filter((t) => t.type === "earn")
    .reduce<Record<string, number>>((acc, txn) => {
      acc[txn.reason.title] = (acc[txn.reason.title] ?? 0) + 1;
      return acc;
    }, {});
  const fairnessCheck = activePupils
    .map((p) => ({
      pupil: p,
      lastAward: allTxns.find((t) => t.type === "earn" && t.target?.pupilId === p.id),
    }))
    .sort((a, b) => {
      const aTime = a.lastAward ? Date.parse(a.lastAward.timestamp) : 0;
      const bTime = b.lastAward ? Date.parse(b.lastAward.timestamp) : 0;
      return aTime - bTime;
    })
    .slice(0, 5);

  const selectedPupils = activePupils.filter((p) => selectedPupilIds.has(p.id));
  const activeSavingsJars = draftConfig.savingsJars ?? [];
  const weeklyFlow = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      return {
        key,
        label: ordinalShort(d),
        earns: 0,
        spends: 0,
        net: 0,
      };
    });
    const index = new Map(days.map((d) => [d.key, d]));
    allTxns.forEach((txn) => {
      const bucket = index.get(startOfDayKey(txn.timestamp));
      if (!bucket) return;
      if (txn.type === "earn") bucket.earns += txn.amount;
      if (txn.type === "spend") bucket.spends += txn.amount;
    });
    let running = 0;
    days.forEach((d) => {
      running += d.earns - d.spends;
      d.net = running;
    });
    return days;
  }, [allTxns]);

  const reasonChartData = useMemo(() => {
    return Object.entries(awardsByReason)
      .map(([reason, value]) => ({ reason, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [awardsByReason]);

  const savingsChartData = useMemo(() => {
    return activeSavingsJars.map((jar) => {
      const pct = jar.targetAmount > 0 ? Math.min(100, Math.round((jar.currentAmount / jar.targetAmount) * 100)) : 0;
      return { ...jar, pct };
    });
  }, [activeSavingsJars]);

  const activeAutomationCount = useMemo(() => {
    return AUTOMATION_TOOL_DEFS.reduce((count, tool) => {
      if (tool.key === "manual") {
        return count + ((config.enabled && config.integrations.manualQuickAwardEnabled && (config.integrations.tools.manual?.enabled ?? true) && (config.integrations.tools.manual?.mode ?? "teacher_confirm") !== "off") ? 1 : 0);
      }
      const rule = config.integrations.tools[tool.key];
      return count + (config.enabled && !!rule?.enabled && rule.mode !== "off" ? 1 : 0);
    }, 0);
  }, [config]);

  const NAV_TABS = [
    { id: "overview" as const, label: "Overview", icon: <Sparkles size={14} /> },
    { id: "award" as const,    label: "Awards",               icon: <Users size={14} /> },
    { id: "spends" as const,   label: "Approvals",            icon: <Lock size={14} />, badge: pendingApprovals.length },
    { id: "shop" as const,     label: "Shop",                 icon: <ShoppingBag size={14} /> },
    { id: "team" as const,     label: "Savings",              icon: <PiggyBank size={14} /> },
    { id: "ledger" as const,   label: "Ledger",               icon: <Clock size={14} /> },
    { id: "settings" as const, label: "Settings",             icon: <Settings size={14} /> },
  ];

  const filteredTxns = ledgerFilter === "all"
    ? allTxns
    : allTxns.filter((t) =>
        ledgerFilter === "earn" ? t.type === "earn" :
        ledgerFilter === "give" ? t.reason.category === "give" :
        t.type === "spend"
      );

  return (
    <div className="bank-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Fredoka+One&family=Inter:wght@400;500;600;700&display=swap');
        .bank-root { min-height:100vh; background:linear-gradient(135deg,#4c1d95,#6d28d9,#7c3aed,#db2777,#d97706); background-size:300% 300%; animation:bankGrad 14s ease infinite; font-family:'Inter',system-ui,sans-serif; }
        @keyframes bankGrad { 0%,100%{background-position:0% 50%} 50%{background-position:100% 50%} }
        .bank-masthead { position:sticky;top:0;z-index:50;background:rgba(255,255,255,0.97);backdrop-filter:blur(16px);border-bottom:1px solid rgba(0,0,0,0.08);box-shadow:0 2px 16px rgba(0,0,0,0.1); }
        .bank-masthead__inner { display:flex;align-items:center;gap:14px;padding:12px 28px;flex-wrap:wrap; }
        .bank-masthead__wordmark { display:flex;flex-direction:column; }
        .bank-masthead__sub { font-size:11px;color:#64748b;font-weight:500;letter-spacing:0.04em;text-transform:uppercase; }
        .bank-masthead__right { margin-left:auto;display:flex;align-items:center;gap:12px;flex-wrap:wrap; }
        .bank-rainbow-stripe { height:3px;background:linear-gradient(90deg,#7c3aed,#6366f1,#0891b2,#059669,#d97706,#db2777,#7c3aed);background-size:280% 100%;animation:bankStripe 6s linear infinite; }
        @keyframes bankStripe { 0%{background-position:0% 50%} 100%{background-position:300% 50%} }
        .bank-nav { background:rgba(255,255,255,0.95);border-bottom:1px solid rgba(0,0,0,0.06);display:flex;align-items:stretch;padding:0 28px;gap:0;position:sticky;top:78px;z-index:40;overflow-x:auto; }
        .bank-nav__tab { display:inline-flex;align-items:center;gap:7px;padding:14px 16px;font-size:13px;font-weight:600;color:#64748b;border:none;background:transparent;cursor:pointer;border-bottom:3px solid transparent;transition:color 0.15s,border-color 0.15s;white-space:nowrap; }
        .bank-nav__tab:hover { color:#0f2d5c; }
        .bank-nav__tab.active { color:#7c3aed;border-bottom-color:#7c3aed; }
        .bank-nav__badge { background:#dc2626;color:#fff;font-size:10px;font-weight:700;border-radius:999px;padding:1px 6px;min-width:18px;text-align:center; }
        .bank-content { padding:28px 32px;max-width:1100px;margin:0 auto; }
        .bank-section-title { font-size:22px;font-weight:700;color:#fff;margin-bottom:6px;text-shadow:0 1px 8px rgba(0,0,0,0.25); }
        .bank-section-sub { font-size:13px;color:rgba(255,255,255,0.75);margin-bottom:20px; }
        .bank-card { background:#fff;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.1);padding:24px; }
        .bank-card-title { font-size:14px;font-weight:700;color:#0f2d5c;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:16px;display:flex;align-items:center;gap:8px; }
        .bank-card-title::before { content:'';display:block;width:3px;height:16px;border-radius:2px;background:linear-gradient(to bottom,#7c3aed,#db2777); }
        .bank-account-tile { position:relative;width:130px;flex-shrink:0;border-radius:12px;background:#fff;border:2px solid #e5e7eb;padding:14px 12px 10px;cursor:pointer;transition:all 0.15s;box-shadow:0 2px 8px rgba(0,0,0,0.07);text-align:center; }
        .bank-account-tile:hover { transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,0.12); }
        .bank-account-tile.selected { border-color:#7c3aed;box-shadow:0 0 0 3px rgba(124,58,237,0.18); }
        .bank-account-tile__check { position:absolute;top:6px;right:6px;width:18px;height:18px;border-radius:50%;background:#7c3aed;display:flex;align-items:center;justify-content:center; }
        .bank-account-tile__avatar { width:38px;height:38px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:17px;color:#fff;margin-bottom:8px; }
        .bank-account-tile__name { font-size:13px;font-weight:600;color:#0f2d5c; }
        .bank-account-tile__bal { font-size:12px;color:#7c3aed;font-weight:700;margin-top:3px; }
        .bank-denom { padding:8px 14px;border-radius:8px;border:2px solid #e5e7eb;background:#fff;font-size:14px;font-weight:700;color:#374151;cursor:pointer;transition:all 0.15s; }
        .bank-denom.active { background:#7c3aed;border-color:#7c3aed;color:#fff; }
        .bank-denom:hover:not(.active) { border-color:#7c3aed;color:#7c3aed; }
        .bank-reason-chip { padding:6px 14px;border-radius:8px;border:1.5px solid #e5e7eb;background:#f8fafc;font-size:13px;font-weight:600;color:#374151;cursor:pointer;transition:all 0.15s; }
        .bank-reason-chip.active { background:#7c3aed14;border-color:#7c3aed;color:#7c3aed; }
        .bank-reason-chip:hover:not(.active) { border-color:#7c3aed; }
        .bank-authorise-btn { display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:14px 36px;border-radius:10px;border:none;background:#0f2d5c;color:#fff;font-size:16px;font-weight:700;cursor:pointer;transition:all 0.15s;letter-spacing:0.01em; }
        .bank-authorise-btn:hover { background:#1a3f75;transform:translateY(-1px);box-shadow:0 6px 20px rgba(15,45,92,0.3); }
        .bank-authorise-btn:disabled { opacity:0.45;cursor:not-allowed;transform:none;box-shadow:none; }
        .bank-authorise-btn.success { background:#059669; }
        .bank-auth-row { display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:12px;border:1px solid #e5e7eb;background:#f8fafc;transition:background 0.15s; }
        .bank-auth-row:hover { background:#f1f5f9; }
        .bank-auth-row__name { font-size:15px;font-weight:700;color:#0f2d5c; }
        .bank-auth-row__ref { font-size:13px;color:#64748b; }
        .bank-auth-row__amount { font-size:16px;font-weight:700;color:#7c3aed;margin-left:auto;min-width:80px;text-align:right; }
        .bank-catalogue-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px; }
        .bank-catalogue-card { position:relative;background:#fff;border-radius:14px;padding:20px;box-shadow:0 2px 12px rgba(0,0,0,0.08);border:1px solid #e5e7eb; }
        .bank-catalogue-card__price { position:absolute;top:12px;right:12px;background:linear-gradient(135deg,#7c3aed,#db2777);color:#fff;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px; }
        .bank-catalogue-card__title { font-size:15px;font-weight:700;color:#0f2d5c;margin-top:8px; }
        .bank-catalogue-card__meta { font-size:12px;color:#64748b;margin-top:4px; }
        .bank-catalogue-card__remove { position:absolute;bottom:10px;right:10px;width:28px;height:28px;border-radius:8px;border:none;background:rgba(220,38,38,0.08);color:#dc2626;cursor:pointer;display:inline-flex;align-items:center;justify-content:center; }
        .bank-field-label { font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;display:block; }
        .bank-text-input { padding:10px 14px;border-radius:8px;border:1.5px solid #e5e7eb;font-family:'Inter',sans-serif;font-size:14px;color:#0f2d5c;width:100%;transition:border-color 0.15s;box-sizing:border-box; }
        .bank-text-input:focus { outline:none;border-color:#7c3aed; }
        .bank-save-btn { padding:10px 24px;border-radius:8px;border:none;background:#0f2d5c;color:#fff;font-size:14px;font-weight:700;cursor:pointer;transition:all 0.15s; }
        .bank-save-btn:hover { background:#1a3f75; }
        .bank-pupil-btn { display:inline-flex;align-items:center;gap:7px;padding:8px 18px;border-radius:8px;border:2px solid #7c3aed;background:transparent;color:#7c3aed;font-size:13px;font-weight:700;cursor:pointer;transition:all 0.15s; }
        .bank-pupil-btn:hover { background:#7c3aed;color:#fff; }
        .bank-ledger-row { display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid #f1f5f9;font-size:14px; }
        .bank-ledger-row:last-child { border-bottom:none; }
        .bank-ledger-row__rank { font-weight:700;color:#94a3b8;width:28px; }
        .bank-ledger-row__name { flex:1;font-weight:600;color:#0f2d5c; }
        .bank-ledger-row__amount { font-weight:700;color:#7c3aed;font-variant-numeric:tabular-nums; }
        @media (max-width:720px) {
          .bank-masthead__inner { padding:10px 16px; }
          .bank-nav { padding:0 8px; top:70px; }
          .bank-nav__tab { padding:12px 10px;font-size:12px; }
          .bank-content { padding:16px; }
        }
      `}</style>

      {/* Masthead */}
      <div className="bank-masthead">
        <div className="bank-masthead__inner">
          <BankCrest size={34} colour="#0f2d5c" />
          <div className="bank-masthead__wordmark">
            <span className="bankv2-masthead__name">{bankName}</span>
            <div className="bankv2-gold-rule" style={{ width: 180, marginBottom: 2 }} />
            <span className="bank-masthead__sub">Class Banking &middot; Teacher Portal</span>
          </div>
          <div className="bank-masthead__right">
            <span className="bankv2-stat-pill">
              Template: <strong>&nbsp;{currentTemplate?.name ?? "Class Bank Starter"}</strong>
            </span>
            <span className="bankv2-stat-pill">
              Total in circulation: <strong>&nbsp;{classTotal} {sym}</strong>
            </span>
            <span className="bankv2-stat-pill">
              Today: <strong>&nbsp;{todayTxns.length} txns</strong>
            </span>
            <button className="bank-pupil-btn" onClick={() => setLocation("/economy/pupil")}>
              <Users size={13} /> Pupil View <ChevronRight size={12} />
            </button>
          </div>
        </div>
        <div className="bank-rainbow-stripe" />
      </div>

      {/* Nav */}
      <nav className="bank-nav">
        {NAV_TABS.map((t) => (
          <button key={t.id} className={`bank-nav__tab${tab === t.id ? " active" : ""}`}
            onClick={() => setTab(t.id)}>
            {t.icon}
            {t.label}
            {t.badge ? <span className="bank-nav__badge">{t.badge}</span> : null}
          </button>
        ))}
        <button onClick={() => setLocation("/")}
          style={{ marginLeft:"auto",display:"inline-flex",alignItems:"center",gap:6,padding:"8px 16px",fontSize:12,fontWeight:600,color:"#64748b",background:"transparent",border:"none",cursor:"pointer" }}>
          &#8592; Hub
        </button>
      </nav>

      <style>{`
        .bank-content--overview {
          max-width: none;
          width: 100%;
          height: calc(100vh - 146px);
          overflow: hidden;
          padding: 20px 24px 24px;
        }
        .bankv2-masthead__name {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: 26px;
          line-height: 1;
          letter-spacing: -0.04em;
          color: #0f2d5c;
        }
        .bank-section-title {
          font-family: 'Playfair Display', Georgia, serif;
          letter-spacing: -0.03em;
        }
        .bank-overview {
          height: 100%;
          display: grid;
          grid-template-rows: auto minmax(0, 1fr);
          gap: 14px;
          min-height: 0;
        }
        .bank-overview__hero {
          display: flex;
          justify-content: space-between;
          gap: 14px;
          padding: 18px 20px;
          border-radius: 28px;
          background: linear-gradient(135deg, rgba(255,255,255,0.92), rgba(255,248,240,0.95));
          border: 1px solid rgba(255,255,255,0.78);
          box-shadow: 0 28px 68px -42px rgba(15,23,42,0.5);
          backdrop-filter: blur(18px);
        }
        .bank-overview__title {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: clamp(28px, 3vw, 42px);
          line-height: 0.94;
          letter-spacing: -0.04em;
          color: #0f2d5c;
          margin: 0;
        }
        .bank-overview__lede {
          max-width: 58ch;
          color: #64748b;
          font-size: 13px;
          line-height: 1.45;
          margin: 4px 0 0;
        }
        .bank-overview__grid {
          display: grid;
          grid-template-columns: minmax(320px, 1.05fr) minmax(380px, 1.25fr) minmax(300px, 0.95fr);
          gap: 14px;
          min-height: 0;
          height: 100%;
        }
        .bank-overview__col {
          display: flex;
          flex-direction: column;
          gap: 14px;
          min-height: 0;
        }
        .bank-overview-panel {
          min-height: 0;
          border-radius: 26px;
          overflow: hidden;
        }
        .bank-overview-panel--hero { min-height: 318px; display: flex; flex-direction: column; justify-content: space-between; }
        .bank-overview-panel--chart { min-height: 206px; }
        .bank-overview-panel--tight { min-height: 166px; }
        .bank-overview-chiprow { display: flex; flex-wrap: wrap; gap: 8px; }
        .bank-overview-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 10px;
          border-radius: 999px;
          border: 1px solid rgba(124,58,237,0.14);
          background: rgba(124,58,237,0.05);
          color: #0f2d5c;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }
        .bank-overview-chip.active {
          background: linear-gradient(135deg, rgba(124,58,237,0.18), rgba(219,39,119,0.14));
          border-color: rgba(124,58,237,0.28);
        }
        .bank-overview-chip--ghost {
          background: rgba(255,255,255,0.92);
          border-color: rgba(148,163,184,0.2);
          color: #64748b;
        }
        .bank-overview-mini {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        .bank-overview-mini__tile {
          border-radius: 18px;
          padding: 12px 14px;
          background: linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,250,245,0.95));
          border: 1px solid rgba(124,58,237,0.12);
        }
        .bank-overview-mini__label {
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          color: #64748b;
        }
        .bank-overview-mini__value {
          margin-top: 4px;
          font-size: 18px;
          font-weight: 900;
          letter-spacing: -0.04em;
          color: #0f2d5c;
        }
        .bank-overview-mini__sub {
          margin-top: 2px;
          font-size: 12px;
          color: #64748b;
        }
        .bank-overview-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .bank-overview-list__row {
          display: grid;
          grid-template-columns: auto 1fr auto;
          gap: 10px;
          align-items: center;
          padding: 10px 12px;
          border-radius: 16px;
          background: rgba(255,255,255,0.86);
          border: 1px solid rgba(148,163,184,0.16);
        }
        .bank-overview-list__name {
          font-size: 13px;
          font-weight: 800;
          color: #0f2d5c;
        }
        .bank-overview-list__meta {
          font-size: 11px;
          color: #64748b;
        }
        .bank-overview-chart { height: 150px; margin-top: 8px; }
        .bank-overview-progress {
          margin-top: 8px;
          height: 10px;
          border-radius: 999px;
          background: rgba(148,163,184,0.12);
          overflow: hidden;
        }
        .bank-overview-progress > span {
          display: block;
          height: 100%;
          border-radius: inherit;
          background: linear-gradient(90deg, #7c3aed, #db2777, #d97706);
        }
        .bank-overview-savings { display: flex; flex-direction: column; gap: 12px; }
        .bank-overview-savings__row { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; }
        .bank-overview-savings__icon {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          background: rgba(124,58,237,0.08);
        }
        .bank-overview-savings__title { font-size: 13px; font-weight: 900; color: #0f2d5c; }
        .bank-overview-savings__sub { font-size: 12px; color: #64748b; }
        .bank-overview-savings__actions { display: flex; gap: 6px; }
        .bank-overview-savings__btn {
          padding: 6px 10px;
          border-radius: 999px;
          border: 1px solid rgba(124,58,237,0.16);
          background: rgba(124,58,237,0.06);
          color: #7c3aed;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }
        .bank-overview-empty {
          padding: 14px 12px;
          border-radius: 18px;
          background: rgba(255,255,255,0.8);
          border: 1px dashed rgba(148,163,184,0.3);
          color: #64748b;
          font-size: 12px;
          line-height: 1.45;
        }
        .bank-overview-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 10px;
          border-radius: 999px;
          background: rgba(255,255,255,0.88);
          border: 1px solid rgba(148,163,184,0.16);
          font-size: 12px;
          font-weight: 800;
          color: #0f2d5c;
        }
        .bank-overview-divider { height: 1px; background: linear-gradient(90deg, transparent, rgba(124,58,237,0.18), transparent); margin: 14px 0; }
        .bank-overview-wait {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 6px 9px;
          border-radius: 999px;
          background: rgba(124,58,237,0.08);
          color: #7c3aed;
          font-size: 11px;
          font-weight: 800;
          white-space: nowrap;
        }
        @media (max-width: 1380px) {
          .bank-overview__grid { grid-template-columns: minmax(300px, 1fr) minmax(360px, 1.08fr) minmax(280px, 0.9fr); }
        }
        @media (max-width: 1180px) {
          .bank-content--overview { height: auto; overflow: visible; }
          .bank-overview { height: auto; }
          .bank-overview__hero { flex-direction: column; }
          .bank-overview__grid { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Content */}
      <div className={`bank-content${tab === "overview" ? " bank-content--overview" : ""}`}>

        {tab === "overview" && (
          <div className="bank-overview">
            <section className="bank-overview__hero">
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.18em", textTransform: "uppercase", color: "#7c3aed" }}>
                  Bank of {schoolName}
                </div>
                <h2 className="bank-overview__title">Teacher command centre</h2>
                <p className="bank-overview__lede">
                  Overview first. Awards, approvals, savings and settings stay one tap away.
                </p>
                <div className="bank-overview-chiprow" style={{ marginTop: 10 }}>
                  <span className="bank-overview-chip"><Banknote size={12} /> {classTotal} {sym} in circulation</span>
                  <span className="bank-overview-chip"><Clock size={12} /> {todayTxns.length} txns today</span>
                  <span className="bank-overview-chip"><ShieldCheck size={12} /> {pendingApprovals.length} approvals</span>
                  <span className="bank-overview-chip"><Zap size={12} /> {activeAutomationCount} automations live</span>
                  <span className="bank-overview-chip bank-overview-chip--ghost">{config.enabled ? "Economy on" : "Economy off"}</span>
                  <span className="bank-overview-chip bank-overview-chip--ghost"><FileText size={12} /> {currentTemplate?.name ?? "Class Bank Starter"}</span>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-end", minWidth: 0 }}>
                <div className="bank-overview__grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10, width: "100%" }}>
                  <div className="bank-overview-mini__tile">
                    <div className="bank-overview-mini__label">Active pupils</div>
                    <div className="bank-overview-mini__value">{activePupils.length}</div>
                    <div className="bank-overview-mini__sub">Accounts in this class</div>
                  </div>
                  <div className="bank-overview-mini__tile">
                    <div className="bank-overview-mini__label">Top balance</div>
                    <div className="bank-overview-mini__value">{maxBal} {sym}</div>
                    <div className="bank-overview-mini__sub">Highest wallet right now</div>
                  </div>
                  <div className="bank-overview-mini__tile">
                    <div className="bank-overview-mini__label">Allowance</div>
                    <div className="bank-overview-mini__value">{config.weeklyAllowance?.enabled ? config.weeklyAllowance.amount : "Off"}</div>
                    <div className="bank-overview-mini__sub">{config.weeklyAllowance?.enabled ? `${config.weeklyAllowance.cadence}ly drip` : "Teacher controlled"}</div>
                  </div>
                  <div className="bank-overview-mini__tile">
                    <div className="bank-overview-mini__label">Job roles</div>
                    <div className="bank-overview-mini__value">{config.jobWages?.enabled ? config.jobWages.roles.length : 0}</div>
                    <div className="bank-overview-mini__sub">{config.jobWages?.enabled ? "Paid classroom roles" : "Optional policy"}</div>
                  </div>
                </div>
                <div className="bank-overview-chiprow" style={{ justifyContent: "flex-end" }}>
                  <button className="bank-overview__action" onClick={() => setTab("award")}><Users size={14} /> Awards</button>
                  <button className="bank-overview__action" onClick={() => setTab("spends")}><Lock size={14} /> Approvals</button>
                  <button className="bank-overview__action" onClick={() => setTab("team")}><PiggyBank size={14} /> Savings</button>
                  <button className="bank-overview__action" onClick={() => setTab("ledger")}><BarChart3 size={14} /> Ledger</button>
                </div>
              </div>
            </section>

            <div className="bank-overview__grid">
              <div className="bank-overview__col">
                <section className={`bank-card bank-overview-panel bank-overview-panel--hero`}>
                  <div className="bank-card-title" style={{ marginBottom: 10 }}><ArrowRightLeft size={14} /> Issue currency</div>
                  <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>Pick pupils, set the amount, and authorise a payment.</p>
                  <div className="bank-overview-chiprow" style={{ marginTop: 12 }}>
                    {activePupils.slice(0, 6).map((p, i) => (
                      <button key={p.id} className={`bank-overview-chip${selectedPupilIds.has(p.id) ? " active" : ""}`} onClick={() => togglePupil(p.id)}>
                        <span style={{ width: 18, height: 18, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", background: getColour(i), color: "#fff", fontSize: 10, fontWeight: 900 }}>
                          {p.firstName.charAt(0).toUpperCase()}
                        </span>
                        {p.firstName}
                      </button>
                    ))}
                    <button className="bank-overview-chip bank-overview-chip--ghost" onClick={() => setTab("award")}>Open full roster</button>
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <div className="bank-field-label" style={{ marginBottom: 8 }}>Amount</div>
                    <div className="bank-overview-chiprow">
                      {[1, 2, 5, 10, 20].map((n) => (
                        <button key={n} className={`bank-overview-chip${awardAmount === n ? " active" : ""}`} onClick={() => setAwardAmount(n)}>
                          +{n} {sym}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <div className="bank-field-label" style={{ marginBottom: 8 }}>Reason</div>
                    <div className="bank-overview-chiprow">
                      {presets.slice(0, 4).map((pr) => (
                        <button
                          key={pr.title}
                          className={`bank-overview-chip${awardReason === pr.title && !customReason ? " active" : ""}`}
                          onClick={() => { setAwardReason(pr.title); setAwardAmount(pr.amount); setCustomReason(""); }}
                        >
                          {pr.title}
                        </button>
                      ))}
                      <button className="bank-overview-chip bank-overview-chip--ghost" onClick={() => setTab("award")}>More reasons</button>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 16 }}>
                    <span className="bank-overview-badge">
                      {selectedPupils.length > 0 ? `${selectedPupils.length} selected` : "No pupils selected"}
                    </span>
                    <button className="bank-authorise-btn" style={{ padding: "10px 18px", fontSize: 14 }} disabled={selectedPupilIds.size === 0 || awarding || !config.enabled || !config.integrations.manualQuickAwardEnabled} onClick={handleAward}>
                      {awardSuccess ? <><Sparkles size={16} /> Authorised</> : awarding ? "Processing..." : <><Lock size={16} /> Authorise +{awardAmount} {sym}</>}
                    </button>
                  </div>
                </section>

                <section className="bank-card bank-overview-panel bank-overview-panel--tight">
                  <div className="bank-card-title" style={{ marginBottom: 10 }}><FileText size={14} /> Bank policy</div>
                  <div className="bank-overview-mini">
                    <div className="bank-overview-mini__tile">
                      <div className="bank-overview-mini__label">Template</div>
                      <div className="bank-overview-mini__value" style={{ fontSize: 16 }}>{currentTemplate?.name ?? "Class Bank Starter"}</div>
                      <div className="bank-overview-mini__sub">{currentTemplate?.stageLabel ?? "All classes"}</div>
                    </div>
                    <div className="bank-overview-mini__tile">
                      <div className="bank-overview-mini__label">Privacy</div>
                      <div className="bank-overview-mini__value" style={{ fontSize: 16 }}>{config.privacy.showLeaderboards ? "Shared" : "Private"}</div>
                      <div className="bank-overview-mini__sub">Balances stay classroom safe</div>
                    </div>
                    <div className="bank-overview-mini__tile">
                      <div className="bank-overview-mini__label">Spends</div>
                      <div className="bank-overview-mini__value" style={{ fontSize: 16 }}>{config.rules.requireTeacherApprovalForSpends ? "Authorised" : "Instant"}</div>
                      <div className="bank-overview-mini__sub">Redemption policy</div>
                    </div>
                    <div className="bank-overview-mini__tile">
                      <div className="bank-overview-mini__label">Currency</div>
                      <div className="bank-overview-mini__value" style={{ fontSize: 16 }}>{config.currency.name}</div>
                      <div className="bank-overview-mini__sub">{sym} symbol in use</div>
                    </div>
                  </div>
                </section>
              </div>

              <div className="bank-overview__col">
                <section className={`bank-card bank-overview-panel bank-overview-panel--chart`}>
                  <div className="bank-card-title" style={{ marginBottom: 10 }}><TrendingUp size={14} /> Weekly movement</div>
                  <div style={{ height: 152 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={weeklyFlow} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(148,163,184,0.18)" strokeDasharray="4 8" vertical={false} />
                        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }} />
                        <YAxis tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }} />
                        <Tooltip content={<GlassTooltip />} />
                        <Line type="monotone" dataKey="net" name="Net movement" stroke="#7c3aed" strokeWidth={3} dot={{ r: 3, strokeWidth: 2, fill: "#fff" }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section className={`bank-card bank-overview-panel bank-overview-panel--chart`}>
                  <div className="bank-card-title" style={{ marginBottom: 10 }}><BarChart3 size={14} /> Awards by reason</div>
                  <div style={{ height: 152 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={reasonChartData} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(148,163,184,0.18)" strokeDasharray="4 8" vertical={false} />
                        <XAxis dataKey="reason" tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 10, fontWeight: 700 }} interval={0} height={48} />
                        <YAxis tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }} allowDecimals={false} />
                        <Tooltip content={<GlassTooltip />} />
                        <Bar dataKey="value" name="Awards" fill="#db2777" radius={[10, 10, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              <div className="bank-overview__col">
                <section className="bank-card bank-overview-panel">
                  <div className="bank-card-title" style={{ marginBottom: 10 }}><Lock size={14} /> Pending authorisations</div>
                  <div className="bank-overview-list">
                    {pendingApprovals.slice(0, 3).map((txn, idx) => {
                      const pupil = activePupils.find((p) => p.id === txn.target?.pupilId);
                      const pupilBal = txn.target?.pupilId ? (balances[txn.target.pupilId] ?? 0) : 0;
                      return (
                        <div key={txn.id} className="bank-overview-list__row">
                          <div className="bank-account-tile__avatar" style={{ background: getColour(idx), width: 32, height: 32, fontSize: 13 }}>
                            {(pupil?.firstName ?? "?").charAt(0)}
                          </div>
                          <div>
                            <div className="bank-overview-list__name">{pupil?.firstName ?? "Unknown"}</div>
                            <div className="bank-overview-list__meta">{txn.reason.title} · {txn.amount} {sym} · balance {pupilBal} {sym}</div>
                          </div>
                          <WaitBadge timestamp={txn.timestamp} />
                        </div>
                      );
                    })}
                    {pendingApprovals.length === 0 ? <div className="bank-overview-empty">No pending authorisations. The teller desk is clear.</div> : null}
                  </div>
                  <div className="bank-overview-divider" />
                  <div className="bank-overview-chiprow" style={{ justifyContent: "space-between" }}>
                    <button className="bank-overview-chip" onClick={() => void handleBatchApprove()} disabled={pendingApprovals.length === 0 || batchApproving}>
                      {batchApproving ? "Approving..." : `Approve all (${pendingApprovals.length})`}
                    </button>
                    <button className="bank-overview-chip bank-overview-chip--ghost" onClick={() => setTab("spends")}>Open desk</button>
                  </div>
                </section>

                <section className="bank-card bank-overview-panel">
                  <div className="bank-card-title" style={{ marginBottom: 10 }}><PiggyBank size={14} /> Savings pots</div>
                  <div className="bank-overview-savings">
                    {savingsChartData.slice(0, 3).map((jar) => (
                      <div key={jar.id} className="bank-overview-savings__row">
                        <div className="bank-overview-savings__icon">{jar.emoji ?? "💰"}</div>
                        <div>
                          <div className="bank-overview-savings__title">{jar.label}</div>
                          <div className="bank-overview-savings__sub">{jar.currentAmount} / {jar.targetAmount} {sym}</div>
                          <div className="bank-overview-progress"><span style={{ width: `${jar.pct}%` }} /></div>
                        </div>
                        <div className="bank-overview-savings__actions">
                          <button className="bank-overview-savings__btn" onClick={() => handleBoostJar(jar.id)}>+5</button>
                          <button className="bank-overview-savings__btn" onClick={() => handleResetJar(jar.id)}>Reset</button>
                        </div>
                      </div>
                    ))}
                    {savingsChartData.length === 0 ? <div className="bank-overview-empty">No savings pots yet. Add one in Team Savings.</div> : null}
                  </div>
                  <div className="bank-overview-divider" />
                  <button className="bank-overview-chip bank-overview-chip--ghost" onClick={() => setTab("team")}>Open savings manager</button>
                </section>

                <section className="bank-card bank-overview-panel">
                  <div className="bank-card-title" style={{ marginBottom: 10 }}><ShieldCheck size={14} /> Fairness check</div>
                  <div className="bank-overview-list">
                    {fairnessCheck.map(({ pupil, lastAward }) => (
                      <div key={pupil.id} className="bank-overview-list__row">
                        <div className="bank-account-tile__avatar" style={{ background: getColour(activePupils.findIndex((p) => p.id === pupil.id)), width: 32, height: 32, fontSize: 13 }}>
                          {pupil.firstName.charAt(0)}
                        </div>
                        <div>
                          <div className="bank-overview-list__name">{pupil.firstName}</div>
                          <div className="bank-overview-list__meta">{lastAward ? `Last award ${new Date(lastAward.timestamp).toLocaleDateString("en-GB",{ day:"2-digit", month:"short" })}` : "Not awarded yet"}</div>
                        </div>
                        <span className="bank-overview-badge" style={{ fontSize: 11 }}>{lastAward ? "Reviewed" : "Needs a look"}</span>
                      </div>
                    ))}
                    {fairnessCheck.length === 0 ? <div className="bank-overview-empty">No pupils to review yet.</div> : null}
                  </div>
                  <div className="bank-overview-divider" />
                  <button className="bank-overview-chip bank-overview-chip--ghost" onClick={() => setTab("ledger")}>Open ledger</button>
                </section>
              </div>
            </div>
          </div>
        )}

        {/* ISSUE CURRENCY */}
        {tab === "award" && (
          <div style={{ display:"flex",flexDirection:"column",gap:20 }}>
            <div>
              <h2 className="bank-section-title">Issue Currency</h2>
              <p className="bank-section-sub">Select account holders and authorise a payment to their accounts.</p>
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12 }}>
              <div className="bank-card" style={{ padding:16 }}>
                <div className="bank-card-title">Template</div>
                <div style={{ fontSize:18,fontWeight:800,color:"#0f2d5c" }}>{currentTemplate?.name ?? "Class Bank Starter"}</div>
                <div style={{ fontSize:12,color:"#64748b",marginTop:4 }}>{currentTemplate?.description ?? "Bank defaults for this class."}</div>
              </div>
              <div className="bank-card" style={{ padding:16 }}>
                <div className="bank-card-title">Allowance</div>
                <div style={{ fontSize:18,fontWeight:800,color:"#0f2d5c" }}>
                  {config.weeklyAllowance?.enabled ? `${config.weeklyAllowance.amount} ${sym}` : "Off"}
                </div>
                <div style={{ fontSize:12,color:"#64748b",marginTop:4 }}>Weekly or daily balance top-up</div>
              </div>
              <div className="bank-card" style={{ padding:16 }}>
                <div className="bank-card-title">Job wages</div>
                <div style={{ fontSize:18,fontWeight:800,color:"#0f2d5c" }}>
                  {config.jobWages?.enabled ? `${config.jobWages.roles.length} roles` : "Off"}
                </div>
                <div style={{ fontSize:12,color:"#64748b",marginTop:4 }}>Role payments for classroom jobs</div>
              </div>
              <div className="bank-card" style={{ padding:16 }}>
                <div className="bank-card-title">Fairness check</div>
                <div style={{ fontSize:18,fontWeight:800,color:"#0f2d5c" }}>{fairnessCheck[0]?.pupil.firstName ?? "All recent"}</div>
                <div style={{ fontSize:12,color:"#64748b",marginTop:4 }}>Oldest recent award</div>
              </div>
            </div>

            {/* Earn Presets Editor */}
            <div className="bank-card">
              <div className="bank-card-title">Earn Presets</div>
              <div className="bankv2-ticker" style={{ marginBottom:12 }}>
                {draftPresets.map((pr, i) => (
                  <div key={i} className="bankv2-preset-row">
                    <input className="bank-text-input" style={{ width:"auto",flex:1,padding:"6px 10px" }}
                      value={pr.title}
                      onChange={(e) => setDraftPresets((prev) => prev.map((x,j) => j===i ? {...x,title:e.target.value} : x))} />
                    <span className="bankv2-preset-row__amt">+{pr.amount} {sym}</span>
                    <input type="number" min={1} max={100} className="bank-text-input" style={{ width:64,padding:"6px 8px" }}
                      value={pr.amount}
                      onChange={(e) => setDraftPresets((prev) => prev.map((x,j) => j===i ? {...x,amount:Number(e.target.value)||1} : x))} />
                    <button onClick={() => setDraftPresets((prev) => prev.filter((_,j) => j!==i))}
                      style={{ padding:"6px",borderRadius:6,border:"none",background:"rgba(220,38,38,0.1)",color:"#dc2626",cursor:"pointer",display:"inline-flex" }}>
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <div style={{ display:"flex",gap:10,flexWrap:"wrap" }}>
                <button onClick={() => setDraftPresets((prev) => [...prev, { title:"Custom reason", amount:1 }])}
                  style={{ padding:"6px 14px",borderRadius:8,border:"1.5px dashed #7c3aed",background:"rgba(124,58,237,0.05)",color:"#7c3aed",fontSize:13,fontWeight:700,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:5 }}>
                  <Plus size={13} /> Add preset
                </button>
                <button className="bank-save-btn" style={{ padding:"7px 18px",fontSize:13 }}
                  onClick={() => { saveConfig({ ...config, earnPresets: draftPresets }); }}>
                  Save presets
                </button>
                <button onClick={() => setDraftPresets(DEFAULT_EARN_PRESETS)}
                  style={{ padding:"7px 14px",borderRadius:8,border:"1.5px solid #e5e7eb",background:"transparent",color:"#94a3b8",fontSize:13,fontWeight:600,cursor:"pointer" }}>
                  Reset
                </button>
              </div>
            </div>

            {/* Account holder selector */}
            <div className="bank-card">
              <div className="bank-card-title">Account Holders</div>
              <div style={{ display:"flex",gap:8,marginBottom:14,flexWrap:"wrap" }}>
                <button onClick={selectAll} style={{ padding:"5px 12px",borderRadius:6,border:"1.5px solid #7c3aed",background:"rgba(124,58,237,0.06)",color:"#7c3aed",fontSize:12,fontWeight:700,cursor:"pointer" }}>Select All</button>
                <button onClick={() => setSelectedPupilIds(new Set())} style={{ padding:"5px 12px",borderRadius:6,border:"1.5px solid #e5e7eb",background:"transparent",color:"#94a3b8",fontSize:12,fontWeight:700,cursor:"pointer" }}>Clear</button>
                  <button onClick={() => void handleWholeclassBonus()}
                  disabled={awarding || activePupils.length === 0 || !config.enabled || !config.integrations.manualQuickAwardEnabled}
                  style={{ padding:"5px 14px",borderRadius:6,border:"none",background:"linear-gradient(90deg,#059669,#0d9488)",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:5,opacity:awarding?0.5:1 }}>
                  <Zap size={12} /> Whole-class +1 {sym}
                </button>
                <span style={{ marginLeft:"auto",fontSize:13,fontWeight:600,color:"#64748b" }}>{selectedPupilIds.size} selected</span>
              </div>
              <div style={{ display:"flex",flexWrap:"wrap",gap:10 }}>
                {activePupils.map((p, i) => {
                  const bal = balances[p.id] ?? 0;
                  return (
                    <button key={p.id} className={`bank-account-tile${selectedPupilIds.has(p.id) ? " selected" : ""} ${heatmapClass(bal, maxBal)}`}
                      onClick={() => togglePupil(p.id)}>
                      {selectedPupilIds.has(p.id) && (
                        <div className="bank-account-tile__check"><Check size={10} color="#fff" /></div>
                      )}
                      <div className="bank-account-tile__avatar" style={{ background: getColour(i) }}>
                        {p.firstName.charAt(0).toUpperCase()}
                      </div>
                      <div className="bank-account-tile__name">{p.firstName}</div>
                      <div className="bank-account-tile__bal">{bal} {sym}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Amount + Reason */}
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16 }}>
              <div className="bank-card">
                <div className="bank-card-title">Transaction Amount</div>
                <div style={{ display:"flex",gap:8,flexWrap:"wrap",marginBottom:14 }}>
                  {[1,2,5,10,20].map((n) => (
                    <button key={n} className={`bank-denom${awardAmount === n ? " active" : ""}`}
                      onClick={() => setAwardAmount(n)}>+{n} {sym}</button>
                  ))}
                </div>
                <input type="number" min={1} max={500} value={awardAmount}
                  className="bank-text-input" style={{ width:110 }}
                  onChange={(e) => setAwardAmount(Math.max(1, Number(e.target.value)))} />
              </div>
              <div className="bank-card">
                <div className="bank-card-title">Reference</div>
                <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginBottom:12 }}>
                  {presets.map((pr) => (
                    <button key={pr.title} className={`bank-reason-chip${awardReason === pr.title && !customReason ? " active" : ""}`}
                      onClick={() => { setAwardReason(pr.title); setAwardAmount(pr.amount); setCustomReason(""); }}>
                      {pr.title}
                    </button>
                  ))}
                </div>
                <input className="bank-text-input" placeholder="Or enter a custom reference..."
                  value={customReason} onChange={(e) => setCustomReason(e.target.value)} />
              </div>
            </div>

            {/* Authorise */}
            <div style={{ textAlign:"center" }}>
              <button className={`bank-authorise-btn${awardSuccess ? " success" : ""}`}
                disabled={selectedPupilIds.size === 0 || awarding || !config.enabled || !config.integrations.manualQuickAwardEnabled}
                onClick={handleAward}>
                {awardSuccess
                  ? <><Check size={16} /> Payment Authorised</>
                  : awarding ? "Processing..."
                  : <><Lock size={16} /> Authorise Payment of +{awardAmount} {sym} to {selectedPupilIds.size || "?"} account{selectedPupilIds.size !== 1 ? "s" : ""}</>}
              </button>
            </div>

            {/* Recent awards ticker */}
            {recentAwards.length > 0 && (
              <div className="bank-card">
                <div className="bank-card-title">Recent Issues</div>
                <div className="bankv2-ticker">
                  {recentAwards.map((r, i) => (
                    <div key={i} className="bankv2-ticker__row">
                      <span className="bankv2-ticker__name">{r.name}</span>
                      <span className="bankv2-ticker__ref">{r.reason}</span>
                      <span className="bankv2-ticker__amount">+{r.amount} {sym}</span>
                      <span className="bankv2-ticker__time">{r.time.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Lucky dip */}
            <div className="bank-card" style={{ textAlign:"center" }}>
              <div className="bank-card-title" style={{ justifyContent:"center" }}>Lucky Dip</div>
              <p style={{ fontSize:14,color:"#64748b",marginBottom:12 }}>Pick one random pupil for a surprise +1 {sym}.</p>
              <button type="button" onClick={() => void handleLuckyDip()} disabled={activePupils.length === 0 || !config.enabled || !config.integrations.manualQuickAwardEnabled}
                style={{ display:"inline-flex",alignItems:"center",gap:8,padding:"12px 22px",borderRadius:10,border:"none",background:"linear-gradient(135deg,#7c3aed,#db2777)",color:"#fff",fontSize:15,fontWeight:700,cursor:(activePupils.length===0 || !config.enabled || !config.integrations.manualQuickAwardEnabled)?"not-allowed":"pointer",opacity:(activePupils.length===0 || !config.enabled || !config.integrations.manualQuickAwardEnabled)?0.5:1 }}>
                <Sparkles size={18} /> Run lucky dip (+1 {sym})
              </button>
              {luckyMsg ? <p style={{ marginTop:14,fontSize:16,fontWeight:700,color:"#059669" }}>{luckyMsg}</p> : null}
            </div>

            {/* Balance register (if leaderboards on) */}
            {config.privacy.showLeaderboards && (
              <div className="bank-card">
                <div className="bank-card-title">Account Register</div>
                {activePupils.slice().sort((a,b) => (balances[b.id]??0)-(balances[a.id]??0)).map((p,i) => (
                  <div key={p.id} className="bank-ledger-row">
                    <span className="bank-ledger-row__rank">#{i+1}</span>
                    <div className="bank-account-tile__avatar" style={{ background:getColour(i),width:28,height:28,fontSize:13,flexShrink:0,display:"inline-flex",alignItems:"center",justifyContent:"center",borderRadius:"50%",color:"#fff",fontWeight:700 }}>
                      {p.firstName.charAt(0)}
                    </div>
                    <span className="bank-ledger-row__name">{p.firstName}</span>
                    <span className="bank-ledger-row__amount">{balances[p.id]??0} {sym}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PENDING AUTHORISATIONS */}
        {tab === "spends" && (
          <div style={{ display:"flex",flexDirection:"column",gap:20 }}>
            <div>
              <h2 className="bank-section-title">Pending Authorisations</h2>
              <p className="bank-section-sub">Review and approve or decline pupil redemption requests.</p>
            </div>
            <div className="bank-card">
              {pendingApprovals.length > 1 && (
                <div style={{ marginBottom:16 }}>
                  <button onClick={() => void handleBatchApprove()} disabled={batchApproving}
                    style={{ padding:"9px 20px",borderRadius:8,border:"none",background:"#059669",color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:7,opacity:batchApproving?0.5:1 }}>
                    <Check size={15} /> {batchApproving ? "Approving all..." : `Approve all ${pendingApprovals.length}`}
                  </button>
                </div>
              )}
              {pendingApprovals.length === 0 ? (
                <div style={{ textAlign:"center",padding:"48px 0",color:"#94a3b8",fontSize:15,fontWeight:500 }}>
                  No pending authorisation requests
                </div>
              ) : (
                <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
                  {pendingApprovals.map((txn, idx) => {
                    const pupil = activePupils.find((p) => p.id === txn.target?.pupilId);
                    const pupilBal = txn.target?.pupilId ? (balances[txn.target.pupilId] ?? 0) : 0;
                    const isEarnApproval = txn.type === "earn";
                    const canAfford = isEarnApproval ? true : pupilBal >= txn.amount;
                    const amountLabel = `${isEarnApproval ? "+" : "−"}${txn.amount} ${sym}`;
                    return (
                      <div key={txn.id} className="bank-auth-row">
                        <div className="bank-account-tile__avatar" style={{ background:getColour(idx),width:36,height:36,fontSize:15,flexShrink:0,display:"inline-flex",alignItems:"center",justifyContent:"center",borderRadius:"50%",color:"#fff",fontWeight:700 }}>
                          {(pupil?.firstName ?? "?").charAt(0)}
                        </div>
                        <div style={{ flex:1 }}>
                          <div className="bank-auth-row__name">{pupil?.firstName ?? "Unknown"}
                            <span style={{ marginLeft:8,fontSize:12,color:"#94a3b8",fontWeight:500 }}>Balance: {pupilBal} {sym}</span>
                            {!canAfford && <span style={{ marginLeft:6,fontSize:11,color:"#dc2626",fontWeight:700 }}>Insufficient funds</span>}
                          </div>
                          <div className="bank-auth-row__ref" style={{ display:"flex",alignItems:"center",gap:8 }}>
                            <span style={{ textTransform:"capitalize" }}>{isEarnApproval ? "Reward" : "Spend"}:</span> {txn.reason.title}
                            <WaitBadge timestamp={txn.timestamp} />
                          </div>
                        </div>
                        <div className="bank-auth-row__amount">{amountLabel}</div>
                        <button onClick={() => handleApproveTransaction(txn.id)} disabled={!canAfford}
                          style={{ padding:"7px 16px",borderRadius:8,border:"none",background:canAfford?"#059669":"#94a3b8",color:"#fff",fontSize:13,fontWeight:700,cursor:canAfford?"pointer":"not-allowed",display:"inline-flex",alignItems:"center",gap:5 }}>
                          <Check size={13} /> Approve
                        </button>
                        <button onClick={() => handleVoidSpend(txn.id)}
                          style={{ padding:"7px 12px",borderRadius:8,border:"2px solid #dc2626",background:"transparent",color:"#dc2626",fontSize:13,fontWeight:700,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:5 }}>
                          <X size={13} /> Decline
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* REDEMPTION CATALOGUE */}
        {tab === "shop" && (
          <div style={{ display:"flex",flexDirection:"column",gap:20 }}>
            <div>
              <h2 className="bank-section-title">Redemption Catalogue</h2>
              <p className="bank-section-sub">Define the items pupils can redeem with their {config.currency.name}.</p>
            </div>
            <div className="bank-card">
              <div className="bank-catalogue-grid">
                {draftShop.map((item) => {
                  const stockBadgeClass = item.stock == null ? "" : item.stock === 0 ? "bankv2-stock--gone" : item.stock <= 2 ? "bankv2-stock--red" : item.stock <= 5 ? "bankv2-stock--amber" : "bankv2-stock--green";
                  const stockLabel = item.stock == null ? null : item.stock === 0 ? "Out of stock" : item.stock <= 2 ? `Only ${item.stock} left!` : item.stock <= 5 ? `${item.stock} left` : `${item.stock} in stock`;
                  return (
                    <div key={item.id} className="bank-catalogue-card">
                      <div className="bank-catalogue-card__price">{item.price} {sym}</div>
                      <div style={{ fontSize:28,textAlign:"center",marginBottom:4 }}>{item.iconKey ?? "🎁"}</div>
                      <div className="bank-catalogue-card__title">{item.title}</div>
                      <div className="bank-catalogue-card__meta">{item.requiresApproval ? "Requires authorisation" : "Instant"}</div>
                      {stockLabel && <span className={`bankv2-stock ${stockBadgeClass}`} style={{ marginTop:6 }}>{stockLabel}</span>}
                      <button className="bank-catalogue-card__remove" onClick={() => removeShopItem(item.id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add item */}
              <div style={{ marginTop:20,padding:16,borderRadius:12,background:"#f8fafc",border:"2px dashed #e5e7eb" }}>
                <div className="bank-card-title">Add Item</div>
                <div style={{ display:"grid",gridTemplateColumns:"1fr 90px 90px auto",gap:10,alignItems:"end",marginBottom:12 }}>
                  <div>
                    <label className="bank-field-label">Item Name</label>
                    <input className="bank-text-input" placeholder="e.g. Sit beside a friend"
                      value={newItem.title ?? ""} onChange={(e) => setNewItem((n) => ({ ...n, title: e.target.value }))} />
                  </div>
                  <div>
                    <label className="bank-field-label">Price ({sym})</label>
                    <input type="number" className="bank-text-input" placeholder="10" min={1}
                      value={newItem.price ?? ""} onChange={(e) => setNewItem((n) => ({ ...n, price: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label className="bank-field-label">Stock</label>
                    <input type="number" className="bank-text-input" placeholder="&#8734;" min={1}
                      value={newItem.stock ?? ""} onChange={(e) => setNewItem((n) => ({ ...n, stock: Number(e.target.value) || undefined }))} />
                  </div>
                  <div>
                    <label className="bank-field-label">Approval</label>
                    <label style={{ display:"flex",alignItems:"center",gap:6,fontSize:13,fontWeight:600,color:"#374151",cursor:"pointer",marginTop:4 }}>
                      <input type="checkbox" checked={newItem.requiresApproval ?? true}
                        onChange={(e) => setNewItem((n) => ({ ...n, requiresApproval: e.target.checked }))} />
                      Required
                    </label>
                  </div>
                </div>
                {/* Emoji picker */}
                <div style={{ marginBottom:12 }}>
                  <label className="bank-field-label">Icon</label>
                  <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                    <button type="button" onClick={() => setShowEmojiPicker((v) => !v)}
                      style={{ fontSize:22,width:44,height:44,borderRadius:10,border:"1.5px solid #e5e7eb",background:"#fff",cursor:"pointer",display:"inline-flex",alignItems:"center",justifyContent:"center" }}>
                      {newItemEmoji}
                    </button>
                    <span style={{ fontSize:12,color:"#64748b" }}>Click to pick icon</span>
                  </div>
                  {showEmojiPicker && (
                    <div className="bankv2-emoji-picker" style={{ marginTop:8 }}>
                      {EMOJI_LIST.map((em) => (
                        <button key={em} type="button" className={`bankv2-emoji-picker__btn${newItemEmoji===em?" active":""}`}
                          onClick={() => { setNewItemEmoji(em); setShowEmojiPicker(false); }}>
                          {em}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button onClick={addShopItem}
                  style={{ padding:"10px 20px",borderRadius:8,border:"none",background:"#7c3aed",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:5 }}>
                  <Plus size={13} /> Add to catalogue
                </button>
              </div>

              <div style={{ display:"flex",gap:10,marginTop:16 }}>
                <button className="bank-save-btn" onClick={() => saveShop(draftShop)}>Save Catalogue</button>
                <button onClick={() => setDraftShop(DEFAULT_SHOP_ITEMS)}
                  style={{ padding:"10px 20px",borderRadius:8,border:"2px solid #e5e7eb",background:"transparent",color:"#94a3b8",fontSize:13,fontWeight:700,cursor:"pointer" }}>
                  Reset to Defaults
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TEAM SAVINGS */}
        {tab === "team" && (
          <div style={{ display:"flex",flexDirection:"column",gap:20 }}>
            <div>
              <h2 className="bank-section-title">Team Savings Pots</h2>
              <p className="bank-section-sub">Class goals pupils can donate to. Use the thermometer to track progress toward each goal.</p>
            </div>
            <div className="bank-card">
              <div style={{ display:"flex",flexWrap:"wrap",gap:32,marginBottom:24 }}>
                {(draftConfig.savingsJars ?? []).map((jar) => {
                  const pct = jar.targetAmount > 0 ? Math.min(100, Math.round((jar.currentAmount / jar.targetAmount) * 100)) : 0;
                  const full = pct >= 100;
                  return (
                    <div key={jar.id} style={{ display:"flex",gap:18,alignItems:"flex-start",paddingBottom:24,borderBottom:"1px solid #f1f5f9",width:"100%" }}>
                      {/* Thermometer */}
                      <div className={`bankv2-thermo${full?" bankv2-thermo--full":""}`} style={{ flexDirection:"column",alignItems:"center",gap:4 }}>
                        <span style={{ fontSize:11,fontWeight:700,color:"#64748b",marginBottom:4 }}>{pct}%</span>
                        <div className="bankv2-thermo__tube">
                          <div className="bankv2-thermo__fill" style={{ height:`${pct}%` }} />
                        </div>
                        <div className="bankv2-thermo__bulb" />
                      </div>
                      {/* Info */}
                      <div style={{ flex:1 }}>
                        <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:8 }}>
                          <span style={{ fontSize:28 }}>{jar.emoji ?? "💰"}</span>
                          <div style={{ flex:1 }}>
                            <div style={{ fontSize:16,fontWeight:700,color:"#0f2d5c" }}>{jar.label}</div>
                            <div style={{ fontSize:13,color:"#64748b" }}>
                              {jar.currentAmount} / {jar.targetAmount} {sym}
                              {full ? <span style={{ marginLeft:8,color:"#059669",fontWeight:700 }}>🎉 Goal reached!</span> : <span style={{ marginLeft:8 }}>({jar.targetAmount - jar.currentAmount} {sym} to go)</span>}
                            </div>
                          </div>
                          <button type="button" onClick={() => removeJarRow(jar.id)}
                            style={{ padding:"6px 10px",borderRadius:8,border:"1px solid #fecaca",background:"#fef2f2",color:"#dc2626",fontSize:12,fontWeight:700,cursor:"pointer" }}>Remove</button>
                        </div>
                        <div style={{ height:10,borderRadius:999,background:"#f1f5f9",overflow:"hidden",marginBottom:12 }}>
                          <div style={{ width:`${pct}%`,height:"100%",borderRadius:999,background:"linear-gradient(90deg,#7c3aed,#db2777)",transition:"width 0.4s ease" }} />
                        </div>
                        <div style={{ display:"flex",flexWrap:"wrap",gap:10,alignItems:"center" }}>
                          <label className="bank-field-label" style={{ marginBottom:0,marginRight:4 }}>Bank match</label>
                          <input className="bank-text-input" style={{ width:70 }}
                            value={matchAmt[jar.id] ?? "5"}
                            onChange={(e) => setMatchAmt((m) => ({ ...m, [jar.id]: e.target.value }))} />
                          <button type="button" className="bank-save-btn" style={{ padding:"8px 14px" }}
                            onClick={() => void handleBoostJar(jar.id)}>Add to pot</button>
                          <button type="button" onClick={() => void handleResetJar(jar.id)}
                            style={{ padding:"8px 14px",borderRadius:8,border:"1.5px solid #e5e7eb",background:"#fff",color:"#64748b",fontSize:13,fontWeight:700,cursor:"pointer" }}>Reset pot</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {(draftConfig.savingsJars ?? []).length === 0 ? (
                <p style={{ color:"#94a3b8",textAlign:"center",padding:"20px 0" }}>No savings pots yet — add up to three below.</p>
              ) : null}
              <div style={{ padding:16,borderRadius:12,background:"#f8fafc",border:"2px dashed #e5e7eb" }}>
                <div className="bank-card-title">New Pot (max 3)</div>
                <div style={{ display:"grid",gridTemplateColumns:"1fr 100px 80px auto",gap:10,alignItems:"end" }}>
                  <div>
                    <label className="bank-field-label">Label</label>
                    <input className="bank-text-input" placeholder="e.g. Movie afternoon"
                      value={newJar.label} onChange={(e) => setNewJar((n) => ({ ...n, label: e.target.value }))} />
                  </div>
                  <div>
                    <label className="bank-field-label">Target ({sym})</label>
                    <input type="number" className="bank-text-input" min={1}
                      value={newJar.targetAmount} onChange={(e) => setNewJar((n) => ({ ...n, targetAmount: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label className="bank-field-label">Emoji</label>
                    <input className="bank-text-input" placeholder="🎯"
                      value={newJar.emoji} onChange={(e) => setNewJar((n) => ({ ...n, emoji: e.target.value }))} />
                  </div>
                  <button type="button" onClick={addJarRow}
                    disabled={(draftConfig.savingsJars ?? []).length >= 3 || !newJar.label.trim()}
                    className="bank-save-btn" style={{ opacity:(draftConfig.savingsJars??[]).length>=3?0.4:1 }}>Add pot</button>
                </div>
              </div>
              <div style={{ marginTop:16 }}>
                <button type="button" className="bank-save-btn" onClick={() => void saveConfig(draftConfig)}>Save team savings</button>
              </div>
            </div>
          </div>
        )}

        {/* LEDGER */}
        {tab === "ledger" && (
          <div style={{ display:"flex",flexDirection:"column",gap:20 }}>
            <div>
              <h2 className="bank-section-title">Transaction Ledger</h2>
              <p className="bank-section-sub">Complete immutable record of all transactions for this class.</p>
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:12 }}>
              <div className="bank-card" style={{ padding:16 }}>
                <div className="bank-card-title">Awards by reason</div>
                <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
                  {Object.entries(awardsByReason).slice(0, 5).map(([reason, count]) => (
                    <div key={reason} style={{ display:"flex",justifyContent:"space-between",gap:10,fontSize:13 }}>
                      <span style={{ color:"#374151" }}>{reason}</span>
                      <strong style={{ color:"#7c3aed" }}>{count}</strong>
                    </div>
                  ))}
                  {Object.keys(awardsByReason).length === 0 ? <div style={{ color:"#94a3b8",fontSize:13 }}>No awards yet</div> : null}
                </div>
              </div>
              <div className="bank-card" style={{ padding:16 }}>
                <div className="bank-card-title">Needs a look</div>
                <div style={{ display:"flex",flexDirection:"column",gap:8 }}>
                  {fairnessCheck.map(({ pupil, lastAward }) => (
                    <div key={pupil.id} style={{ display:"flex",justifyContent:"space-between",gap:10,fontSize:13 }}>
                      <span style={{ color:"#374151" }}>{pupil.firstName}</span>
                      <strong style={{ color:"#7c3aed" }}>{lastAward ? new Date(lastAward.timestamp).toLocaleDateString("en-GB",{day:"2-digit",month:"short"}) : "Not yet"}</strong>
                    </div>
                  ))}
                  {fairnessCheck.length === 0 ? <div style={{ color:"#94a3b8",fontSize:13 }}>No pupils to review</div> : null}
                </div>
              </div>
            </div>
            <div className="bank-card">
              <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:16,flexWrap:"wrap" }}>
                {(["all","earn","spend","give"] as const).map((f) => (
                  <button key={f} onClick={() => setLedgerFilter(f)}
                    style={{ padding:"5px 14px",borderRadius:999,border:`1.5px solid ${ledgerFilter===f?"#7c3aed":"#e5e7eb"}`,background:ledgerFilter===f?"#7c3aed":"transparent",color:ledgerFilter===f?"#fff":"#64748b",fontSize:12,fontWeight:700,cursor:"pointer",textTransform:"capitalize" }}>
                    {f === "all" ? "All" : f === "earn" ? "⭐ Earned" : f === "spend" ? "🛒 Spent" : "💜 Donated"}
                  </button>
                ))}
                <button onClick={downloadLedgerCSV}
                  style={{ marginLeft:"auto",padding:"5px 14px",borderRadius:999,border:"1.5px solid #e5e7eb",background:"#fff",color:"#0f2d5c",fontSize:12,fontWeight:700,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:5 }}>
                  <Download size={12} /> Export CSV
                </button>
              </div>
              {filteredTxns.length === 0 ? (
                <div style={{ textAlign:"center",padding:"40px 0",color:"#94a3b8",fontSize:15 }}>No transactions yet</div>
              ) : (
                <div style={{ overflowX:"auto" }}>
                  <table className="bankv2-ledger-table">
                    <thead>
                      <tr>
                        <th>Date &amp; Time</th>
                        <th>Pupil</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Reference</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTxns.map((t) => {
                        const pupil = activePupils.find((p) => p.id === t.target?.pupilId);
                        const isEarn = t.type === "earn";
                        const isGive = t.reason.category === "give";
                        const rowClass = isEarn ? "bankv2-ledger--earn" : isGive ? "bankv2-ledger--give" : "bankv2-ledger--spend";
                        const amtText = isEarn ? `+${t.amount} ${sym}` : `-${t.amount} ${sym}`;
                        return (
                          <tr key={t.id} className={rowClass}>
                            <td>{new Date(t.timestamp).toLocaleString("en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"})}</td>
                            <td>{pupil?.firstName ?? t.target?.pupilId ?? "class"}</td>
                            <td style={{ textTransform:"capitalize" }}>{isGive ? "give" : t.type}</td>
                            <td className="bankv2-ledger-amt">{amtText}</td>
                            <td>{t.reason.title}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CONFIGURATION */}
        {tab === "settings" && (
          <div style={{ display:"flex",flexDirection:"column",gap:20 }}>
            <div>
              <h2 className="bank-section-title">Account Configuration</h2>
              <p className="bank-section-sub">Manage currency settings and privacy controls for {bankName}.</p>
            </div>
            <div className="bank-card" style={{ maxWidth:560 }}>
              <div style={{ display:"flex",flexDirection:"column",gap:18 }}>
                <div>
                  <label className="bank-field-label">Bank Template</label>
                  <select className="bank-text-input" value={activeTemplateId}
                    onChange={(e) => void applyTemplate(e.target.value)}>
                    {templates.map((template) => (
                      <option key={template.id} value={template.id}>
                        {template.name} - {template.stageLabel}
                      </option>
                    ))}
                  </select>
                  <div style={{ fontSize:12,color:"#64748b",marginTop:6 }}>
                    Applies the starter defaults for this class bank.
                  </div>
                  <div style={{ fontSize:11,color:"#94a3b8",marginTop:4 }}>Class key: {classKey}</div>
                  <div style={{ display:"flex",gap:10,alignItems:"end",marginTop:12,flexWrap:"wrap" }}>
                    <div style={{ flex:1,minWidth:220 }}>
                      <label className="bank-field-label">Save current setup as template</label>
                      <input className="bank-text-input" value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)} />
                    </div>
                    <button type="button" className="bank-save-btn"
                      onClick={() => void saveTemplate({
                        id: `template_${Date.now()}`,
                        name: templateName.trim() || "Custom bank template",
                        description: `Saved from ${bankName}`,
                        stageLabel: draftConfig.weeklyAllowance?.enabled ? "Allowance" : "Custom",
                        isStarter: false,
                        schemaVersion: 1,
                        updatedAt: new Date().toISOString(),
                        config: draftConfig,
                        shop: draftShop,
                      })}
                      style={{ padding:"10px 16px" }}>
                      Save as template
                    </button>
                  </div>
                </div>
                <div>
                  <label className="bank-field-label">Currency Name</label>
                  <input className="bank-text-input" value={draftConfig.currency.name}
                    onChange={(e) => setDraftConfig((c) => ({ ...c, currency: { ...c.currency, name: e.target.value } }))} />
                </div>
                <div>
                  <label className="bank-field-label">Symbol</label>
                  <input className="bank-text-input" value={draftConfig.currency.symbol} style={{ width:100 }}
                    onChange={(e) => setDraftConfig((c) => ({ ...c, currency: { ...c.currency, symbol: e.target.value } }))} />
                </div>
                <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
                  {[
                    { key:"requireTeacherApprovalForSpends", label:"Require teacher authorisation for all spend requests", path:"rules" as const },
                    { key:"showLeaderboards", label:"Show account register / balance leaderboard to teacher", path:"privacy" as const },
                    { key:"pupilCanSeeOwnBalance", label:"Pupils can view their own balance on the wallet screen", path:"privacy" as const },
                  ].map((item) => {
                    const val = item.path === "rules"
                      ? (draftConfig.rules as Record<string,boolean>)[item.key]
                      : (draftConfig.privacy as Record<string,boolean>)[item.key];
                    return (
                      <label key={item.key} style={{ display:"flex",alignItems:"center",gap:10,fontSize:14,fontWeight:500,color:"#374151",cursor:"pointer" }}>
                        <input type="checkbox" checked={val ?? false}
                          onChange={(e) => {
                            if (item.path === "rules") {
                              setDraftConfig((c) => ({ ...c, rules: { ...c.rules, [item.key]: e.target.checked } }));
                            } else {
                              setDraftConfig((c) => ({ ...c, privacy: { ...c.privacy, [item.key]: e.target.checked } }));
                            }
                          }} />
                        {item.label}
                          </label>
                        );
                      })}
                </div>
                <div style={{ padding:14,borderRadius:16,border:"1px solid #e5e7eb",background:"linear-gradient(180deg,#fff,#faf5ff)" }}>
                  <div className="bank-card-title">Economy automations</div>
                  <p style={{ margin:"0 0 12px",fontSize:13,color:"#64748b" }}>
                    Turn any part of the classroom economy on or off. The teacher is always in control.
                  </p>
                  <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginBottom:12 }}>
                    {[
                      { label: "Off", preset: "off" as const },
                      { label: "Jobs only", preset: "jobsOnly" as const },
                      { label: "Check-in + jobs", preset: "checkinJobs" as const },
                      { label: "Full economy", preset: "full" as const },
                    ].map((preset) => (
                      <button
                        key={preset.preset}
                        type="button"
                        onClick={() => applyEconomyPreset(preset.preset)}
                        style={{ padding:"7px 12px",borderRadius:999,border:"1.5px solid #e5e7eb",background:"#fff",color:"#0f2d5c",fontSize:12,fontWeight:800,cursor:"pointer" }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:10,marginBottom:12 }}>
                    <label style={{ display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"10px 12px",borderRadius:12,border:"1px solid #e5e7eb",background:"#fff",fontSize:14,fontWeight:700,color:"#0f2d5c" }}>
                      <span>Class economy active</span>
                      <input type="checkbox" checked={draftConfig.enabled} onChange={(e) => setEconomyEnabled(e.target.checked)} />
                    </label>
                    <label style={{ display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"10px 12px",borderRadius:12,border:"1px solid #e5e7eb",background:"#fff",fontSize:14,fontWeight:700,color:"#0f2d5c" }}>
                      <span>Manual quick award</span>
                      <input type="checkbox" checked={draftConfig.integrations.manualQuickAwardEnabled} onChange={(e) => setManualQuickAwardEnabled(e.target.checked)} />
                    </label>
                  </div>
                  <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(300px,1fr))",gap:12 }}>
                    {AUTOMATION_TOOL_DEFS.filter((tool) => tool.key !== "manual").map((tool) => {
                      const rule = draftConfig.integrations.tools[tool.key] ?? defaultToolRule(tool.key);
                      return (
                        <div key={tool.key} style={{ padding:12,borderRadius:16,border:`1px solid ${rule.enabled ? "rgba(124,58,237,0.2)" : "#e5e7eb"}`,background:rule.enabled ? "linear-gradient(180deg,rgba(124,58,237,0.05),#fff)" : "#fff" }}>
                          <div style={{ display:"flex",alignItems:"start",justifyContent:"space-between",gap:10 }}>
                            <div>
                              <div style={{ fontSize:15,fontWeight:900,color:"#0f2d5c" }}>{tool.label}</div>
                              <div style={{ fontSize:12,color:"#64748b",marginTop:4,lineHeight:1.45 }}>{tool.description}</div>
                              <div style={{ fontSize:11,color:"#94a3b8",marginTop:4 }}>{tool.completionOnly ? "Completion only. Never award for the emotion or answer itself." : `Event: ${tool.eventLabel}`}</div>
                            </div>
                            <label style={{ display:"flex",alignItems:"center",gap:8,fontSize:12,fontWeight:800,color:"#0f2d5c",whiteSpace:"nowrap" }}>
                              On
                              <input type="checkbox" checked={rule.enabled} onChange={(e) => toggleAutomation(tool.key, e.target.checked)} />
                            </label>
                          </div>
                          <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginTop:10 }}>
                            {(["off", "teacher_confirm", "auto_award"] as EconomyRewardMode[]).map((mode) => (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => setAutomationMode(tool.key, mode)}
                                style={{
                                  padding:"6px 10px",
                                  borderRadius:999,
                                  border:`1.5px solid ${rule.mode === mode ? "#7c3aed" : "#e5e7eb"}`,
                                  background:rule.mode === mode ? "rgba(124,58,237,0.08)" : "#fff",
                                  color:rule.mode === mode ? "#7c3aed" : "#64748b",
                                  fontSize:12,
                                  fontWeight:800,
                                  cursor:"pointer",
                                }}
                              >
                                {mode === "off" ? "Off" : mode === "teacher_confirm" ? "Teacher confirm" : "Auto-award"}
                              </button>
                            ))}
                          </div>
                          <div style={{ display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:8,marginTop:10 }}>
                            <div>
                              <label className="bank-field-label">Amount</label>
                              <input
                                type="number"
                                min={1}
                                className="bank-text-input"
                                value={rule.amount}
                                onChange={(e) => setAutomationAmount(tool.key, Number(e.target.value) || 1)}
                              />
                            </div>
                            <div>
                              <label className="bank-field-label">Day cap</label>
                              <input
                                type="number"
                                min={0}
                                className="bank-text-input"
                                value={rule.maxPerPupilPerDay ?? ""}
                                placeholder="None"
                                onChange={(e) => setAutomationCap(tool.key, e.target.value === "" ? undefined : Math.max(0, Number(e.target.value) || 0))}
                              />
                            </div>
                            <div>
                              <label className="bank-field-label">Session cap</label>
                              <input
                                type="number"
                                min={0}
                                className="bank-text-input"
                                value={rule.maxPerSession ?? ""}
                                placeholder="None"
                                onChange={(e) => setAutomationSessionCap(tool.key, e.target.value === "" ? undefined : Math.max(0, Number(e.target.value) || 0))}
                              />
                            </div>
                            <div>
                              <label className="bank-field-label">Cooldown (hrs)</label>
                              <input
                                type="number"
                                min={0}
                                className="bank-text-input"
                                value={rule.cooldownHours ?? ""}
                                placeholder="None"
                                onChange={(e) => setAutomationCooldown(tool.key, e.target.value === "" ? undefined : Math.max(0, Number(e.target.value) || 0))}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div style={{ padding:14,borderRadius:12,border:"1px solid #e5e7eb",background:"#f8fafc" }}>
                  <div className="bank-card-title">Allowance and wages</div>
                  <div style={{ display:"grid",gridTemplateColumns:"1fr 100px 100px",gap:10,alignItems:"end",marginBottom:14 }}>
                    <div>
                      <label className="bank-field-label">Weekly allowance</label>
                      <label style={{ display:"flex",alignItems:"center",gap:8,fontSize:14,fontWeight:500,color:"#374151",cursor:"pointer" }}>
                        <input type="checkbox" checked={draftConfig.weeklyAllowance?.enabled ?? false}
                          onChange={(e) => setDraftConfig((c) => ({
                            ...c,
                            weeklyAllowance: {
                              enabled: e.target.checked,
                              amount: c.weeklyAllowance?.amount ?? 1,
                              cadence: c.weeklyAllowance?.cadence ?? "weekly",
                            },
                          }))} />
                        Enable weekly allowance
                      </label>
                    </div>
                    <div>
                      <label className="bank-field-label">Amount ({sym})</label>
                      <input type="number" min={1} className="bank-text-input" value={draftConfig.weeklyAllowance?.amount ?? 1}
                        onChange={(e) => setDraftConfig((c) => ({
                          ...c,
                          weeklyAllowance: {
                            enabled: c.weeklyAllowance?.enabled ?? false,
                            amount: Math.max(1, Number(e.target.value) || 1),
                            cadence: c.weeklyAllowance?.cadence ?? "weekly",
                          },
                        }))} />
                    </div>
                    <div>
                      <label className="bank-field-label">Cadence</label>
                      <select className="bank-text-input" value={draftConfig.weeklyAllowance?.cadence ?? "weekly"}
                        onChange={(e) => setDraftConfig((c) => ({
                          ...c,
                          weeklyAllowance: {
                            enabled: c.weeklyAllowance?.enabled ?? false,
                            amount: c.weeklyAllowance?.amount ?? 1,
                            cadence: e.target.value === "daily" ? "daily" : "weekly",
                          },
                        }))}>
                        <option value="weekly">Weekly</option>
                        <option value="daily">Daily</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
                    <label style={{ display:"flex",alignItems:"center",gap:8,fontSize:14,fontWeight:500,color:"#374151",cursor:"pointer" }}>
                      <input type="checkbox" checked={draftConfig.jobWages?.enabled ?? false}
                        onChange={(e) => setDraftConfig((c) => ({
                          ...c,
                          jobWages: {
                            enabled: e.target.checked,
                            roles: c.jobWages?.roles ?? [],
                          },
                        }))} />
                      Enable job wages for classroom roles
                    </label>
                    {(draftConfig.jobWages?.roles ?? []).map((role, idx) => (
                      <div key={role.id} style={{ display:"grid",gridTemplateColumns:"1fr 90px auto",gap:8 }}>
                        <input className="bank-text-input" value={role.title}
                          onChange={(e) => setDraftConfig((c) => ({
                            ...c,
                            jobWages: {
                              enabled: c.jobWages?.enabled ?? false,
                              roles: (c.jobWages?.roles ?? []).map((r, i) => i === idx ? { ...r, title: e.target.value } : r),
                            },
                          }))} />
                        <input type="number" min={1} className="bank-text-input" value={role.amount}
                          onChange={(e) => setDraftConfig((c) => ({
                            ...c,
                            jobWages: {
                              enabled: c.jobWages?.enabled ?? false,
                              roles: (c.jobWages?.roles ?? []).map((r, i) => i === idx ? { ...r, amount: Math.max(1, Number(e.target.value) || 1) } : r),
                            },
                          }))} />
                        <button type="button" onClick={() => setDraftConfig((c) => ({
                          ...c,
                          jobWages: {
                            enabled: c.jobWages?.enabled ?? false,
                            roles: (c.jobWages?.roles ?? []).filter((_, i) => i !== idx),
                          },
                        }))}
                          style={{ padding:"8px 10px",borderRadius:8,border:"1px solid #fecaca",background:"#fef2f2",color:"#dc2626",fontWeight:700 }}>
                          Remove
                        </button>
                      </div>
                    ))}
                    <button type="button" className="bank-save-btn" style={{ alignSelf:"flex-start", padding:"8px 14px" }}
                      onClick={() => setDraftConfig((c) => ({
                        ...c,
                        jobWages: {
                          enabled: c.jobWages?.enabled ?? false,
                          roles: [...(c.jobWages?.roles ?? []), { id: `role_${Date.now()}`, title: "New role", amount: 1 }],
                        },
                      }))}>
                      Add role
                    </button>
                  </div>
                </div>
                <div style={{ padding:14,borderRadius:12,border:"1px solid #e5e7eb",background:"#f8fafc" }}>
                  <div className="bank-card-title">Pupil PIN Security</div>
                  <p style={{ margin:"0 0 12px",fontSize:13,color:"#64748b" }}>
                    Reset a pupil's PIN if they forget it. They will be forced to choose a new PIN when they next sign in.
                  </p>
                  <div style={{ display:"grid",gridTemplateColumns:"1fr 130px auto",gap:10,alignItems:"end",marginBottom:12 }}>
                    <div>
                      <label className="bank-field-label">Pupil</label>
                      <select
                        className="bank-text-input"
                        value={pinTargetId}
                        onChange={(e) => setPinTargetId(e.target.value)}
                      >
                        {activePupils.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.firstName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="bank-field-label">Temporary PIN</label>
                      <input
                        className="bank-text-input"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="0000"
                        value={tempPin}
                        onChange={(e) => setTempPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      />
                    </div>
                    <div style={{ display:"flex",gap:8 }}>
                      <button
                        type="button"
                        onClick={generateTempPin}
                        style={{ padding:"10px 12px",borderRadius:8,border:"1.5px solid #e5e7eb",background:"#fff",color:"#64748b",fontSize:13,fontWeight:700,cursor:"pointer" }}
                      >
                        Generate
                      </button>
                      <button
                        type="button"
                        className="bank-save-btn"
                        disabled={pinResetBusy}
                        style={{ padding:"10px 14px" }}
                        onClick={() => void handleTeacherResetPin()}
                      >
                        {pinResetBusy ? "Resetting..." : "Reset PIN"}
                      </button>
                    </div>
                  </div>
                  {pinResetMsg ? (
                    <div style={{ marginBottom:12,padding:"9px 12px",borderRadius:10,background:"#eefcf5",border:"1px solid #a7f3d0",fontSize:13,color:"#065f46",fontWeight:700 }}>
                      {pinResetMsg}
                    </div>
                  ) : null}
                  <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8 }}>
                    <strong style={{ fontSize:12,color:"#0f2d5c",letterSpacing:"0.08em",textTransform:"uppercase" }}>Recent PIN updates</strong>
                    <button
                      type="button"
                      onClick={() => void loadPinAudit()}
                      style={{ padding:"4px 9px",borderRadius:8,border:"1.5px solid #e5e7eb",background:"#fff",color:"#64748b",fontSize:11,fontWeight:700,cursor:"pointer" }}
                    >
                      Refresh
                    </button>
                  </div>
                  <div style={{ display:"flex",flexDirection:"column",gap:6,maxHeight:180,overflow:"auto" }}>
                    {pinAudit.length === 0 ? (
                      <div style={{ fontSize:12,color:"#94a3b8" }}>No PINs set yet.</div>
                    ) : pinAudit.map((entry) => (
                      <div key={entry.pupilId} style={{ display:"grid",gridTemplateColumns:"1fr auto auto",gap:10,alignItems:"center",padding:"8px 10px",borderRadius:10,background:"#fff",border:"1px solid #e5e7eb" }}>
                        <span style={{ fontSize:13,fontWeight:700,color:"#0f2d5c" }}>{entry.firstName}</span>
                        <span style={{ fontSize:11,color:"#64748b" }}>
                          {new Date(entry.updatedAt).toLocaleString("en-GB",{ day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit" })}
                        </span>
                        <span style={{ fontSize:11,fontWeight:800,color:entry.mustChange?"#dc2626":"#059669",textTransform:"uppercase",letterSpacing:"0.06em" }}>
                          {entry.mustChange ? "Needs change" : "Active"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <button className="bank-save-btn" style={{ alignSelf:"flex-start" }} onClick={() => saveConfig(draftConfig)}>
                  Save Configuration
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
