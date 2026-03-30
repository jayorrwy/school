import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CreditCard, Heart, LockKeyhole, PiggyBank, ShieldCheck, ShoppingBag, Wifi } from "lucide-react";
import { useEconomy } from "@/modules/economy/context";
import { useHubSettings } from "@/modules/hub-settings/context";
import {
  changePupilPin,
  donateToClassJar,
  getAccount,
  getPupilPinCredential,
  getTransactions,
  requestSpend,
  setPupilPinCredential,
  verifyPupilPin,
} from "@/modules/economy/api";
import type { EconomyAccount, EconomyTransaction } from "@/modules/economy/types";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

type Pupil = { id: string; firstName: string; active: boolean; sortOrder: number };

function usePupils() {
  return useQuery<Pupil[]>({
    queryKey: ["/api/pupils"],
    queryFn: () => fetch("/api/pupils", { credentials: "include" }).then((r) => r.json()),
  });
}

const CARD_COLOURS = [
  ["#0f2d5c","#2563eb"],
  ["#4c1d95","#7c3aed"],
  ["#9d174d","#db2777"],
  ["#065f46","#059669"],
  ["#92400e","#d97706"],
  ["#7c2d12","#ea580c"],
];

function getCardGrad(idx: number) {
  const [a, b] = CARD_COLOURS[idx % CARD_COLOURS.length];
  return `linear-gradient(135deg,${a},${b})`;
}

function bankDetailsFromPupilId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = Math.imul(31, h) + id.charCodeAt(i);
    h >>>= 0;
  }
  const last4 = String(10000 + (h % 10000)).slice(1);
  const p2 = (h >> 8) % 100;
  const p3 = (h >> 16) % 100;
  const last3 = String(1000 + (h >> 4) % 1000).slice(1);
  return {
    sortCode: `20-${String(p2).padStart(2, "0")}-${String(p3).padStart(2, "0")}`,
    accountNum: `\u25CF\u25CF\u25CF\u25CF ${last4}`,
    cardNum: `\u25CF\u25CF\u25CF\u25CF  \u25CF\u25CF\u25CF\u25CF  \u25CF\u25CF\u25CF\u25CF  ${last4}`,
  };
}

// Chip SVG (gold contact pads)
function ChipSVG() {
  return (
    <svg width="42" height="32" viewBox="0 0 42 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="0.5" y="0.5" width="41" height="31" rx="5.5" fill="#c9a227" stroke="#a07816"/>
      <rect x="0.5" y="0.5" width="41" height="31" rx="5.5" fill="url(#chip-grad)" stroke="#a07816"/>
      <line x1="14" y1="0" x2="14" y2="32" stroke="#a07816" strokeWidth="1"/>
      <line x1="28" y1="0" x2="28" y2="32" stroke="#a07816" strokeWidth="1"/>
      <line x1="0" y1="11" x2="42" y2="11" stroke="#a07816" strokeWidth="1"/>
      <line x1="0" y1="21" x2="42" y2="21" stroke="#a07816" strokeWidth="1"/>
      <rect x="14.5" y="11.5" width="13" height="9" rx="2" fill="#e8c84a" stroke="#a07816"/>
      <defs>
        <linearGradient id="chip-grad" x1="0" y1="0" x2="42" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e8c84a"/>
          <stop offset="1" stopColor="#c9a227"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

// Contactless wave SVG
function ContactlessSVG({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 6 C14.8 6 17.4 7.2 19.2 9.2" stroke="rgba(255,255,255,0.7)" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M12 9.5 C13.6 9.5 15 10.2 16 11.3" stroke="rgba(255,255,255,0.7)" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M12 13 C12.8 13 13.5 13.3 14 13.8" stroke="rgba(255,255,255,0.7)" strokeWidth="1.8" strokeLinecap="round"/>
      <circle cx="12" cy="16.5" r="1.5" fill="rgba(255,255,255,0.75)"/>
    </svg>
  );
}

function BankCrest({ size = 22, colour = "#0f2d5c" }: { size?: number; colour?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L3 6v6c0 5.25 3.75 10.15 9 11.35C17.25 22.15 21 17.25 21 12V6L12 2z"
        stroke={colour} strokeWidth="1.8" fill="none" strokeLinejoin="round" />
      <circle cx="12" cy="11" r="2.5" stroke={colour} strokeWidth="1.4" />
      <path d="M8.5 15.5c0-1.93 1.57-3.5 3.5-3.5s3.5 1.57 3.5 3.5" stroke={colour} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

const MILESTONES = [
  { n: 10,  icon: "\u{1F949}", title: "Bronze Saver!",   sub: "You saved 10 coins" },
  { n: 25,  icon: "\u{1F948}", title: "Silver Saver!",   sub: "25 coins in the bank" },
  { n: 50,  icon: "\u{1F947}", title: "Gold Saver!",     sub: "Amazing - 50 coins!" },
  { n: 100, icon: "\u{1F48E}", title: "Diamond Saver!",  sub: "Legendary - 100 coins!" },
];

const ATM_KEYS = ["1","2","3","4","5","6","7","8","9","*","0","#"];
const PIN_KEYS = ["1","2","3","4","5","6","7","8","9","","0","⌫"];
type AuthStage = "pick" | "setup" | "login" | "unlocked";

export default function EconomyPupil() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const { config, shop, refresh } = useEconomy();
  const { schoolName } = useHubSettings();
  const { data: pupils = [] } = usePupils();
  const activePupils = pupils.filter((p) => p.active);
  const reduceMotion = useReducedMotion();

  // Pre-select pupil from ?pupilId= query param (passed by pupil hub after PIN unlock)
  const queryPupilId = useMemo(() => new URLSearchParams(searchString).get("pupilId"), [searchString]);

  const [selectedPupilId, setSelectedPupilId] = useState<string | null>(null);
  const [authStage, setAuthStage] = useState<AuthStage>("pick");
  const [pinDraft, setPinDraft] = useState("");
  const [setupPin, setSetupPin] = useState("");
  const [setupConfirmPin, setSetupConfirmPin] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLockedUntil, setAuthLockedUntil] = useState<string | null>(null);
  const [forcePinChange, setForcePinChange] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmNewPin, setConfirmNewPin] = useState("");
  const [pinModalBusy, setPinModalBusy] = useState(false);
  const [pinModalError, setPinModalError] = useState<string | null>(null);
  const [account, setAccount] = useState<EconomyAccount | null>(null);
  const [transactions, setTransactions] = useState<EconomyTransaction[]>([]);
  const [allTransactions, setAllTransactions] = useState<EconomyTransaction[]>([]);
  const [showFullStmt, setShowFullStmt] = useState(false);
  const [shopView, setShopView] = useState(false);
  const [spending, setSpending] = useState<string | null>(null);
  const [spendResult, setSpendResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [atmOpen, setAtmOpen] = useState(false);
  const [atmPhase, setAtmPhase] = useState(0);
  const [jarDonating, setJarDonating] = useState<string | null>(null);
  const [jarCelebrate, setJarCelebrate] = useState<string | null>(null);
  const [milestone, setMilestone] = useState<typeof MILESTONES[0] | null>(null);
  const [balanceRevealed, setBalanceRevealed] = useState(false);
  const prevBal = useRef<number | null>(null);

  const sym = config.currency.symbol;
  const currencyName = config.currency.name;
  const bankName = `Bank of ${schoolName}`;
  const canSeeBalance = config.privacy.pupilCanSeeOwnBalance;
  const activeGoal = (config.savingsJars ?? [])[0] ?? null;

  const selectedPupil = activePupils.find((p) => p.id === selectedPupilId);
  const selectedIdx = activePupils.findIndex((p) => p.id === selectedPupilId);

  const loadPupilData = useCallback(async (pupilId: string) => {
    const [acc, txns] = await Promise.all([
      getAccount(pupilId),
      getTransactions(pupilId, 50),
    ]);
    setAccount(acc);
    setAllTransactions(txns);
    setTransactions(txns.slice(0, 6));
  }, []);

  useEffect(() => {
    if (selectedPupilId && authStage === "unlocked") loadPupilData(selectedPupilId);
  }, [selectedPupilId, authStage, loadPupilData]);

  // Auto-unlock when arriving from pupil hub with ?pupilId= (pupil already PIN-verified there)
  const queryAutoRan = useRef(false);
  useEffect(() => {
    if (queryAutoRan.current || !queryPupilId || activePupils.length === 0) return;
    const match = activePupils.find((p) => p.id === queryPupilId);
    if (!match) return;
    queryAutoRan.current = true;
    setSelectedPupilId(queryPupilId);
    setAuthStage("unlocked");
    void loadPupilData(queryPupilId);
  }, [queryPupilId, activePupils, loadPupilData]);

  function resetAuthState() {
    setAuthStage("pick");
    setPinDraft("");
    setSetupPin("");
    setSetupConfirmPin("");
    setAuthError(null);
    setAuthLockedUntil(null);
    setAuthBusy(false);
    setForcePinChange(false);
    setShowPinModal(false);
    setOldPin("");
    setNewPin("");
    setConfirmNewPin("");
    setPinModalError(null);
  }

  async function handlePickPupil(pupilId: string) {
    setSelectedPupilId(pupilId);
    setAuthBusy(true);
    setAuthError(null);
    setAuthLockedUntil(null);
    setPinDraft("");
    setSetupPin("");
    setSetupConfirmPin("");
    try {
      const credential = await getPupilPinCredential(pupilId);
      if (!credential) {
        setAuthStage("setup");
      } else {
        if (credential.lockedUntil && Date.parse(credential.lockedUntil) > Date.now()) {
          setAuthLockedUntil(credential.lockedUntil);
        }
        setAuthStage("login");
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleCreatePin() {
    if (!selectedPupilId) return;
    if (!/^\d{4}$/.test(setupPin)) {
      setAuthError("Choose a 4-digit PIN.");
      return;
    }
    if (setupPin !== setupConfirmPin) {
      setAuthError("PINs do not match yet.");
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      await setPupilPinCredential(selectedPupilId, setupPin);
      setAuthStage("unlocked");
      await loadPupilData(selectedPupilId);
      setSpendResult({ ok: true, msg: "PIN created. Welcome to your account!" });
      setTimeout(() => setSpendResult(null), 2200);
      setSetupPin("");
      setSetupConfirmPin("");
    } catch {
      setAuthError("Couldn't save PIN. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleVerifyPin(submittedPin?: string) {
    if (!selectedPupilId) return;
    const candidate = submittedPin ?? pinDraft;
    if (!/^\d{4}$/.test(candidate)) {
      setAuthError("Enter your 4-digit PIN.");
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      const result = await verifyPupilPin(selectedPupilId, candidate);
      if (!result.ok) {
        if (result.reason === "missing") {
          setAuthStage("setup");
          setAuthError("Set your PIN to start.");
          return;
        }
        if (result.reason === "locked") {
          setAuthLockedUntil(result.lockedUntil ?? null);
          setAuthError("This account is locked for a short time.");
          return;
        }
        setAuthError(`PIN not correct. ${result.remainingAttempts} tries left.`);
        return;
      }
      setAuthStage("unlocked");
      await loadPupilData(selectedPupilId);
      setPinDraft("");
      setAuthLockedUntil(null);
      if (result.mustChange) {
        setForcePinChange(true);
        setShowPinModal(true);
        setPinModalError("Your teacher reset this PIN. Set a new one now.");
      }
    } finally {
      setAuthBusy(false);
    }
  }

  function appendPinDigit(digit: string) {
    setPinDraft((prev) => {
      if (digit === "⌫") return prev.slice(0, -1);
      if (!digit) return prev;
      if (prev.length >= 4) return prev;
      return `${prev}${digit}`;
    });
  }

  async function handleChangePin() {
    if (!selectedPupilId) return;
    if (!/^\d{4}$/.test(oldPin) || !/^\d{4}$/.test(newPin) || !/^\d{4}$/.test(confirmNewPin)) {
      setPinModalError("All PIN fields must be 4 digits.");
      return;
    }
    if (newPin !== confirmNewPin) {
      setPinModalError("New PIN and confirm PIN do not match.");
      return;
    }
    if (newPin === oldPin) {
      setPinModalError("Choose a new PIN that's different.");
      return;
    }
    setPinModalBusy(true);
    setPinModalError(null);
    try {
      const result = await changePupilPin(selectedPupilId, oldPin, newPin);
      if (!result.ok) {
        setPinModalError(result.reason === "locked" ? "Account is temporarily locked." : "Current PIN is incorrect.");
        return;
      }
      setForcePinChange(false);
      setShowPinModal(false);
      setOldPin("");
      setNewPin("");
      setConfirmNewPin("");
      setSpendResult({ ok: true, msg: "PIN changed successfully." });
      setTimeout(() => setSpendResult(null), 2200);
    } finally {
      setPinModalBusy(false);
    }
  }

  async function handleSpend(itemId: string) {
    if (!selectedPupilId) return;
    const item = shop.find((s) => s.id === itemId);
    if (!item) return;
    if ((account?.balance ?? 0) < item.price) {
      setSpendResult({ ok: false, msg: `Not enough ${currencyName} — you need ${item.price} ${sym}` });
      setTimeout(() => setSpendResult(null), 2500);
      return;
    }
    setSpending(itemId);
    try {
      await requestSpend({
        pupilId: selectedPupilId,
        item,
        requiresApproval: config.rules.requireTeacherApprovalForSpends || (item.requiresApproval ?? true),
      });
      const msg = (config.rules.requireTeacherApprovalForSpends || item.requiresApproval)
        ? "Request sent \u2014 your teacher will authorise it!"
        : `Enjoy your ${item.title}!`;
      setSpendResult({ ok: true, msg });
      setTimeout(() => setSpendResult(null), 2500);
      loadPupilData(selectedPupilId);
    } catch {
      setSpendResult({ ok: false, msg: "Something went wrong." });
      setTimeout(() => setSpendResult(null), 2500);
    } finally {
      setSpending(null);
    }
  }

  async function handleDonateJar(jarId: string, amount: number) {
    if (!selectedPupilId) return;
    const jar = (config.savingsJars ?? []).find((j) => j.id === jarId);
    setJarDonating(jarId);
    try {
      await donateToClassJar({ pupilId: selectedPupilId, jarId, amount });
      refresh();
      await loadPupilData(selectedPupilId);
      setSpendResult({ ok: true, msg: `You gave ${amount} ${sym} to the class team pot!` });
      setTimeout(() => setSpendResult(null), 2800);
      // Check if jar just completed
      if (jar) {
        const newAmt = jar.currentAmount + amount;
        if (newAmt >= jar.targetAmount) {
          setJarCelebrate(jarId);
          setTimeout(() => setJarCelebrate(null), 3000);
        }
      }
    } catch {
      setSpendResult({ ok: false, msg: "Could not donate — check you have enough in your wallet." });
      setTimeout(() => setSpendResult(null), 2800);
    } finally {
      setJarDonating(null);
    }
  }

  const balance = account?.balance ?? 0;
  const balanceVisible = canSeeBalance || balanceRevealed;
  const selectedBankDetails = selectedPupilId ? bankDetailsFromPupilId(selectedPupilId) : null;
  const savingsJars = config.savingsJars ?? [];
  const vaultRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { prevBal.current = null; }, [selectedPupilId]);

  useEffect(() => {
    if (!atmOpen) { setAtmPhase(0); return; }
    setAtmPhase(1);
    const t2 = window.setTimeout(() => setAtmPhase(2), 1400);
    const t3 = window.setTimeout(() => setAtmPhase(3), 2800);
    return () => { window.clearTimeout(t2); window.clearTimeout(t3); };
  }, [atmOpen]);

  useEffect(() => {
    if (prevBal.current !== null && balance > prevBal.current) {
      for (const ms of MILESTONES) {
        if (prevBal.current < ms.n && balance >= ms.n) {
          setMilestone(ms);
          setTimeout(() => setMilestone(null), 4000);
          break;
        }
      }
    }
    prevBal.current = balance;
  }, [balance]);

  // running balance computation
  const txnsWithRunBal = (() => {
    const stmtTxns = showFullStmt ? allTransactions : allTransactions.slice(0, 6);
    let running = balance;
    return stmtTxns.map((t) => {
      const entry = { ...t, runningBal: running };
      if (t.type === "earn") running -= t.amount;
      else running += t.amount;
      return entry;
    });
  })();

  function handleChangePupil() {
    setShopView(false);
    setSelectedPupilId(null);
    setAccount(null);
    setTransactions([]);
    setAllTransactions([]);
    setShowFullStmt(false);
    setBalanceRevealed(false);
    setSpendResult(null);
    resetAuthState();
  }

  function goToVault() {
    vaultRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  const bankChoiceCards = [
    {
      title: "Spend",
      text: "Open the shop and choose a reward.",
      cta: "Open shop",
      icon: ShoppingBag,
      tone: "#7c3aed",
      bg: "linear-gradient(135deg, rgba(124,58,237,0.12), rgba(219,39,119,0.08))",
      onClick: () => setShopView(true),
    },
    {
      title: "Save",
      text: `Move coins into ${activeGoal ? activeGoal.label : "the class goal"}.`,
      cta: "Go to vault",
      icon: PiggyBank,
      tone: "#0f766e",
      bg: "linear-gradient(135deg, rgba(15,118,110,0.12), rgba(16,185,129,0.08))",
      onClick: goToVault,
    },
    {
      title: "Give",
      text: "Help the class goal grow.",
      cta: "See vault",
      icon: Heart,
      tone: "#db2777",
      bg: "linear-gradient(135deg, rgba(219,39,119,0.12), rgba(249,168,212,0.12))",
      onClick: goToVault,
    },
  ] as const;

  return (
    <div style={{ minHeight:"100vh",background:"linear-gradient(135deg,#4c1d95,#6d28d9,#7c3aed,#db2777,#d97706)",backgroundSize:"300% 300%",animation:"bankGrad 14s ease infinite",fontFamily:"'Inter',system-ui,sans-serif",display:"flex",flexDirection:"column" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Fredoka+One&family=Inter:wght@400;500;600;700&display=swap');
        @keyframes bankGrad { 0%,100%{background-position:0% 50%} 50%{background-position:100% 50%} }
        @keyframes bankStripe { 0%{background-position:0% 50%} 100%{background-position:300% 50%} }
        @keyframes shimmerBorder { 0%,100%{background-position:0% 50%} 50%{background-position:100% 50%} }
        @keyframes rainbowBal { 0%,100%{background-position:0% 50%} 50%{background-position:100% 50%} }
        @keyframes atmLoadBar { from{width:0} to{width:100%} }
        @keyframes jarBurst { 0%{transform:scale(1)} 30%{transform:scale(1.15)} 60%{transform:scale(0.97)} 100%{transform:scale(1)} }
        @keyframes milestoneIn { from{transform:translateX(110%);opacity:0} to{transform:translateX(0);opacity:1} }

        .epupil-masthead { background:rgba(255,255,255,0.97);backdrop-filter:blur(16px);border-bottom:1px solid rgba(0,0,0,0.08);box-shadow:0 2px 16px rgba(0,0,0,0.1); }
        .epupil-masthead__inner { display:flex;align-items:center;gap:14px;padding:12px 28px;flex-wrap:wrap; }
        .epupil-masthead__sub { font-size:11px;color:#64748b;font-weight:500;letter-spacing:0.04em;text-transform:uppercase; }
        .epupil-rainbow-stripe { height:3px;background:linear-gradient(90deg,#7c3aed,#6366f1,#0891b2,#059669,#d97706,#db2777,#7c3aed);background-size:280% 100%;animation:bankStripe 6s linear infinite; }

        .epupil-lobby { width:min(1600px, calc(100vw - 28px)); min-height:calc(100vh - 118px); margin:0 auto; padding:24px 0 40px; display:grid; grid-template-columns:minmax(300px, 1fr) minmax(460px, 1.25fr) minmax(300px, 0.95fr); grid-template-areas:"card choices vault" "card statement vault" "card statement shop"; gap:18px; align-items:stretch; }
        .epupil-lobby-panel--card { grid-area:card; }
        .epupil-lobby-panel--choices { grid-area:choices; }
        .epupil-lobby-panel--vault { grid-area:vault; }
        .epupil-lobby-panel--statement { grid-area:statement; }
        .epupil-lobby-panel--shop { grid-area:shop; }
        .epupil-lobby-banner { grid-column:1 / -1; display:flex; align-items:center; justify-content:space-between; gap:18px; padding:20px 22px; border-radius:28px; background:rgba(255,255,255,0.9); border:1px solid rgba(255,255,255,0.6); box-shadow:0 18px 50px rgba(30,10,60,0.2); backdrop-filter:blur(18px); position:relative; overflow:hidden; }
        .epupil-lobby-banner::after { content:''; position:absolute; left:0; right:0; bottom:0; height:4px; background:linear-gradient(90deg,#7c3aed,#6366f1,#0891b2,#059669,#d97706,#db2777,#7c3aed); background-size:300% 100%; animation:bankStripe 7s linear infinite; pointer-events:none; }
        .epupil-lobby-banner__brand { display:flex; align-items:center; gap:16px; min-width:0; }
        .epupil-lobby-banner__mark { width:58px; height:58px; border-radius:18px; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, rgba(124,58,237,0.14), rgba(219,39,119,0.14)); border:1px solid rgba(15,45,92,0.08); flex-shrink:0; }
        .epupil-lobby-banner__kicker { font-size:11px; text-transform:uppercase; letter-spacing:0.14em; color:#7c3aed; font-weight:800; margin-bottom:4px; }
        .epupil-lobby-banner__title { font-family:'Playfair Display',Georgia,serif; font-size:clamp(28px, 3vw, 46px); color:#0f2d5c; font-weight:800; line-height:1.05; margin:0 0 6px; }
        .epupil-lobby-banner__desc { font-size:14px; color:#5b6476; max-width:640px; line-height:1.45; }
        .epupil-lobby-banner__chips { display:flex; flex-wrap:wrap; gap:10px; justify-content:flex-end; }
        .epupil-lobby-chip { display:inline-flex; align-items:center; gap:8px; padding:10px 14px; border-radius:999px; background:linear-gradient(135deg, rgba(124,58,237,0.12), rgba(219,39,119,0.08)); border:1px solid rgba(124,58,237,0.16); color:#0f2d5c; font-size:12px; font-weight:800; box-shadow:0 8px 22px rgba(124,58,237,0.08); }
        .epupil-column { display:flex; flex-direction:column; gap:18px; min-width:0; }
        .epupil-panel { background:rgba(255,255,255,0.94); border-radius:26px; border:1px solid rgba(255,255,255,0.56); box-shadow:0 16px 44px rgba(31,10,68,0.16); backdrop-filter:blur(18px); overflow:hidden; position:relative; }
        .epupil-panel::before { content:''; position:absolute; left:0; right:0; top:0; height:4px; background:linear-gradient(90deg,#7c3aed,#db2777,#d97706,#10b981); background-size:300% 100%; animation:bankStripe 8s linear infinite; pointer-events:none; }
        .epupil-panel__head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:18px 20px 16px; border-bottom:1px solid rgba(148,163,184,0.18); }
        .epupil-panel__title { font-size:13px; text-transform:uppercase; letter-spacing:0.1em; color:#0f2d5c; font-weight:800; }
        .epupil-panel__sub { margin-top:4px; font-size:13px; color:#64748b; line-height:1.4; }
        .epupil-panel__body { padding:18px 20px 20px; }
        .epupil-panel__badge { padding:8px 12px; border-radius:999px; background:rgba(124,58,237,0.1); color:#7c3aed; font-size:11px; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; }
        .epupil-debit-card { position:relative; width:100%; max-width:none; aspect-ratio:1.62; min-height:360px; border-radius:30px; padding:22px 24px 18px; color:#fff; overflow:hidden; box-shadow:0 24px 70px rgba(0,0,0,0.32); cursor:pointer; user-select:none; display:flex; flex-direction:column; }
        .epupil-debit-card::after { content:''; position:absolute; inset:14px; border-radius:24px; background:radial-gradient(circle at 18% 16%, rgba(255,255,255,0.22), transparent 28%), radial-gradient(circle at 82% 12%, rgba(255,255,255,0.16), transparent 22%), radial-gradient(circle at 50% 86%, rgba(255,255,255,0.14), transparent 30%); pointer-events:none; z-index:0; }
        .epupil-debit-card--lobby { min-height:372px; }
        .epupil-card-face { position:relative; z-index:1; height:100%; display:flex; flex-direction:column; gap:0; }
        .epupil-card-top { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
        .epupil-card-bankname { font-family:'Playfair Display',Georgia,serif; font-size:13px; font-weight:700; letter-spacing:0.04em; opacity:0.94; display:flex; align-items:center; gap:6px; }
        .epupil-card-balance-lg { font-family:'Fredoka One',cursive; font-size:clamp(54px,8vw,96px); background:linear-gradient(90deg,#fde68a,#f9a8d4,#a5b4fc,#6ee7b7,#fde68a); -webkit-background-clip:text; background-clip:text; color:transparent; background-size:300%; animation:rainbowBal 5s ease infinite; line-height:1; display:block; text-align:center; margin:auto 0; padding:4px 0; }
        .epupil-card-dots { font-family:'Courier New',monospace; font-size:32px; letter-spacing:0.1em; color:rgba(255,255,255,0.6); text-align:center; margin:auto 0; padding:4px 0; }
        .epupil-card-tap { font-size:11px; color:rgba(255,255,255,0.58); text-align:center; letter-spacing:0.05em; margin-top:2px; }
        .epupil-card-number { font-family:'Courier New',ui-monospace,monospace; font-size:clamp(12px,2vw,15px); letter-spacing:0.18em; opacity:0.85; margin-top:auto; }
        .epupil-card-bottom { display:flex; justify-content:space-between; align-items:flex-end; gap:12px; margin-top:8px; }
        .epupil-card-holder { font-size:clamp(13px,1.8vw,16px); font-weight:700; letter-spacing:0.08em; text-transform:uppercase; text-shadow:0 1px 4px rgba(0,0,0,0.3); }
        .epupil-card-wordmark { font-style:italic; font-weight:800; font-size:12px; letter-spacing:0.06em; opacity:0.85; text-align:right; }
        .epupil-card-codes { display:flex; justify-content:space-between; font-family:'Courier New',monospace; font-size:10px; opacity:0.68; margin-top:4px; letter-spacing:0.04em; gap:10px; }
        .epupil-bank-meta { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
        .epupil-bank-meta__item { padding:12px 14px; border-radius:18px; background:#fafbff; border:1px solid rgba(226,232,240,0.9); }
        .epupil-bank-meta__label { font-size:11px; text-transform:uppercase; letter-spacing:0.12em; color:#94a3b8; margin-bottom:6px; }
        .epupil-bank-meta__value { font-size:14px; font-weight:700; color:#0f2d5c; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .epupil-bank-actions { display:flex; flex-wrap:wrap; gap:10px; margin-top:14px; }
        .epupil-bank-action { display:inline-flex; align-items:center; gap:8px; padding:11px 14px; border-radius:14px; border:1px solid rgba(124,58,237,0.16); background:#fff; color:#0f2d5c; font-size:13px; font-weight:800; cursor:pointer; box-shadow:0 6px 18px rgba(15,45,92,0.08); transition:transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease; }
        .epupil-bank-action:hover { transform:translateY(-2px); box-shadow:0 12px 26px rgba(15,45,92,0.13); border-color:rgba(124,58,237,0.3); }
        .epupil-bank-action--teal { color:#0f766e; }
        .epupil-bank-action--purple { color:#7c3aed; }
        .epupil-bank-action--slate { color:#475569; }
        .epupil-money-strip { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; }
        .epupil-money-card { display:flex; flex-direction:column; gap:12px; padding:18px; border-radius:22px; border:1px solid rgba(226,232,240,0.95); background:#fff; box-shadow:inset 0 1px 0 rgba(255,255,255,0.9); cursor:pointer; transition:transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease; text-align:left; }
        .epupil-money-card:hover { transform:translateY(-2px); box-shadow:0 14px 30px rgba(31,10,68,0.12); border-color:rgba(124,58,237,0.28); }
        .epupil-money-card__top { display:flex; align-items:center; gap:12px; }
        .epupil-money-card__icon { width:46px; height:46px; border-radius:16px; display:flex; align-items:center; justify-content:center; color:#fff; flex-shrink:0; box-shadow:0 10px 24px rgba(0,0,0,0.14); }
        .epupil-money-card__title { font-family:'Fredoka One',cursive; font-size:18px; color:#0f2d5c; }
        .epupil-money-card__text { font-size:13px; color:#64748b; line-height:1.45; }
        .epupil-money-card__cta { font-size:11px; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; }
        .epupil-vault-summary { padding:14px 16px; border-radius:18px; background:linear-gradient(135deg, rgba(124,58,237,0.1), rgba(219,39,119,0.08)); border:1px solid rgba(124,58,237,0.12); color:#0f2d5c; margin-bottom:14px; font-size:13px; line-height:1.45; }
        .epupil-vault-list { display:flex; flex-direction:column; gap:14px; }
        .epupil-vault-item { padding:14px 16px 16px; border-radius:18px; border:1px solid rgba(226,232,240,0.95); background:#fafbff; }
        .epupil-vault-item__top { display:flex; align-items:center; gap:10px; margin-bottom:8px; }
        .epupil-vault-item__emoji { width:36px; height:36px; border-radius:12px; display:flex; align-items:center; justify-content:center; background:rgba(124,58,237,0.08); font-size:18px; flex-shrink:0; }
        .epupil-vault-item__title { font-weight:800; color:#0f2d5c; }
        .epupil-vault-item__meta { font-size:12px; color:#94a3b8; }
        .epupil-vault-progress { height:10px; border-radius:999px; background:#eef2f7; overflow:hidden; margin:10px 0 12px; }
        .epupil-vault-progress__fill { height:100%; border-radius:999px; background:linear-gradient(90deg,#7c3aed,#db2777); transition:width 0.5s cubic-bezier(.34,1.56,.64,1); }
        .epupil-vault-actions { display:flex; flex-wrap:wrap; gap:8px; }
        .epupil-vault-btn { padding:8px 14px; border-radius:12px; border:1.5px solid #7c3aed; background:#fff; color:#7c3aed; font-size:13px; font-weight:700; cursor:pointer; }
        .epupil-vault-btn--alt { border-color:#059669; color:#047857; background:rgba(5,150,105,0.08); }
        .epupil-shop-launch__preview { display:flex; flex-direction:column; gap:10px; }
        .epupil-shop-preview { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 14px; border-radius:16px; background:#fafbff; border:1px solid rgba(226,232,240,0.95); }
        .epupil-shop-preview__title { font-size:13px; font-weight:800; color:#0f2d5c; }
        .epupil-shop-preview__meta { font-size:11px; color:#94a3b8; }
        .epupil-shop-launch__button { display:inline-flex; align-items:center; gap:8px; padding:12px 18px; border-radius:14px; border:1px solid rgba(124,58,237,0.22); background:linear-gradient(135deg, rgba(124,58,237,0.1), rgba(219,39,119,0.08)); color:#7c3aed; font-size:14px; font-weight:800; cursor:pointer; box-shadow:0 8px 24px rgba(124,58,237,0.12); transition:transform 0.18s ease, box-shadow 0.18s ease; }
        .epupil-shop-launch__button:hover { transform:translateY(-2px); box-shadow:0 12px 28px rgba(124,58,237,0.16); }

        /* Pupil picker tiles */
        .epupil-tile { display:flex;flex-direction:column;align-items:center;gap:8px;padding:20px 16px;border-radius:20px;border:2px solid rgba(255,255,255,0.25);background:rgba(255,255,255,0.14);cursor:pointer;color:#fff;transition:all 0.18s;min-width:100px;backdrop-filter:blur(10px); }
        .epupil-tile:hover { background:rgba(255,255,255,0.28);transform:translateY(-3px);box-shadow:0 8px 28px rgba(0,0,0,0.2); }
        .epupil-tile__initial { width:52px;height:52px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-family:'Fredoka One',cursive;font-size:26px;color:#fff; }
        .epupil-tile__name { font-family:'Fredoka One',cursive;font-size:16px; }
        .epupil-auth-shell { flex:1; display:flex; align-items:center; justify-content:center; padding:28px 20px; }
        .epupil-auth-panel { width:min(620px, 94vw); border-radius:28px; background:rgba(255,255,255,0.94); border:1px solid rgba(255,255,255,0.58); box-shadow:0 18px 54px rgba(31,10,68,0.22); backdrop-filter:blur(14px); overflow:hidden; position:relative; }
        .epupil-auth-panel::before { content:''; position:absolute; left:0; right:0; top:0; height:4px; background:linear-gradient(90deg,#7c3aed,#db2777,#0891b2,#059669,#d97706); background-size:260% 100%; animation:bankStripe 6s linear infinite; }
        .epupil-auth-head { padding:20px 22px 16px; border-bottom:1px solid rgba(148,163,184,0.2); }
        .epupil-auth-kicker { font-size:11px; text-transform:uppercase; letter-spacing:0.14em; color:#7c3aed; font-weight:800; }
        .epupil-auth-title { margin-top:6px; font-family:'Playfair Display',serif; font-size:30px; line-height:1.08; color:#0f2d5c; font-weight:800; }
        .epupil-auth-sub { margin-top:8px; font-size:14px; color:#64748b; line-height:1.45; }
        .epupil-auth-body { padding:18px 22px 24px; display:flex; flex-direction:column; gap:14px; }
        .epupil-pin-dots { display:flex; justify-content:center; gap:12px; margin-bottom:4px; }
        .epupil-pin-dot { width:14px; height:14px; border-radius:999px; background:#e2e8f0; box-shadow:inset 0 0 0 1px rgba(148,163,184,0.5); }
        .epupil-pin-dot.filled { background:linear-gradient(135deg,#7c3aed,#db2777); box-shadow:0 6px 14px rgba(124,58,237,0.35); }
        .epupil-pin-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; }
        .epupil-pin-key { min-height:54px; border-radius:14px; border:1px solid rgba(124,58,237,0.2); background:#fff; color:#0f2d5c; font-family:'Fredoka One',cursive; font-size:22px; cursor:pointer; transition:transform .16s ease, box-shadow .16s ease, border-color .16s ease; box-shadow:0 8px 20px rgba(15,45,92,0.08); }
        .epupil-pin-key:hover { transform:translateY(-2px); border-color:rgba(124,58,237,0.4); box-shadow:0 12px 24px rgba(124,58,237,0.16); }
        .epupil-pin-key:active { transform:translateY(0) scale(0.98); }
        .epupil-pin-key.blank { cursor:default; background:transparent; border:1px dashed rgba(148,163,184,0.3); box-shadow:none; }
        .epupil-auth-error { padding:10px 12px; border-radius:12px; background:#fef2f2; border:1px solid #fecaca; color:#b91c1c; font-size:13px; font-weight:700; }
        .epupil-auth-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
        .epupil-auth-field { display:flex; flex-direction:column; gap:6px; }
        .epupil-auth-field label { font-size:11px; font-weight:800; text-transform:uppercase; letter-spacing:0.11em; color:#64748b; }
        .epupil-auth-field input { height:46px; border-radius:12px; border:1px solid #dbe2ee; padding:0 14px; font-size:20px; letter-spacing:0.18em; font-family:'Fredoka One',cursive; color:#0f2d5c; background:#fff; text-align:center; }
        .epupil-auth-field input:focus { outline:none; border-color:#7c3aed; box-shadow:0 0 0 3px rgba(124,58,237,0.12); }
        .epupil-auth-actions { display:flex; flex-wrap:wrap; gap:10px; justify-content:center; }
        .epupil-auth-btn { min-height:50px; padding:0 20px; border-radius:14px; border:1px solid rgba(124,58,237,0.18); background:#fff; color:#0f2d5c; font-size:14px; font-weight:800; letter-spacing:0.02em; cursor:pointer; transition:transform .16s ease, box-shadow .16s ease, background .16s ease; box-shadow:0 10px 24px rgba(15,45,92,0.08); }
        .epupil-auth-btn:hover { transform:translateY(-2px); box-shadow:0 16px 30px rgba(15,45,92,0.16); }
        .epupil-auth-btn.primary { background:linear-gradient(135deg,#7c3aed,#db2777); color:#fff; border:none; }
        .epupil-auth-btn:disabled { opacity:0.55; cursor:not-allowed; transform:none; box-shadow:none; }

        /* Debit card v2 */
        .epupil-card-wrap { position:relative;height:100%;display:flex;flex-direction:column;gap:18px; }
        .epupil-debit-card { position:relative;width:100%;max-width:none;height:100%;min-height:360px;aspect-ratio:auto;border-radius:30px;padding:22px 24px 18px;color:#fff;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,0.32);cursor:pointer;user-select:none;display:flex;flex-direction:column; }
        .epupil-debit-card::before { content:'';position:absolute;inset:-3px;border-radius:33px;background:linear-gradient(90deg,#7c3aed,#db2777,#c9a227,#0891b2,#7c3aed);background-size:300% 100%;animation:shimmerBorder 5s linear infinite;z-index:0; }
        .epupil-card-face { position:relative;z-index:1;height:100%;display:flex;flex-direction:column;gap:0; }
        .epupil-card-top { display:flex;align-items:flex-start;justify-content:space-between;gap:12px; }
        .epupil-card-bankname { font-family:'Playfair Display',Georgia,serif;font-size:13px;font-weight:700;letter-spacing:0.04em;opacity:0.94;display:flex;align-items:center;gap:6px; }
        .epupil-card-balance-lg { font-family:'Fredoka One',cursive;font-size:clamp(54px,8vw,96px);background:linear-gradient(90deg,#fde68a,#f9a8d4,#a5b4fc,#6ee7b7,#fde68a);-webkit-background-clip:text;background-clip:text;color:transparent;background-size:300%;animation:rainbowBal 5s ease infinite;line-height:1;display:block;text-align:center;margin:auto 0;padding:4px 0; }
        .epupil-card-dots { font-family:'Courier New',monospace;font-size:32px;letter-spacing:0.1em;color:rgba(255,255,255,0.6);text-align:center;margin:auto 0;padding:4px 0; }
        .epupil-card-tap { font-size:11px;color:rgba(255,255,255,0.58);text-align:center;letter-spacing:0.05em;margin-top:2px; }
        .epupil-card-number { font-family:'Courier New',ui-monospace,monospace;font-size:clamp(12px,2vw,15px);letter-spacing:0.18em;opacity:0.85;margin-top:auto; }
        .epupil-card-bottom { display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-top:8px; }
        .epupil-card-holder { font-size:clamp(13px,1.8vw,16px);font-weight:700;letter-spacing:0.08em;text-transform:uppercase;text-shadow:0 1px 4px rgba(0,0,0,0.3); }
        .epupil-card-wordmark { font-style:italic;font-weight:800;font-size:12px;letter-spacing:0.06em;opacity:0.85;text-align:right; }
        .epupil-card-codes { display:flex;justify-content:space-between;font-family:'Courier New',monospace;font-size:10px;opacity:0.68;margin-top:4px;letter-spacing:0.04em;gap:10px; }

        /* Statement */
        .epupil-statement { background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.1); }
        .epupil-statement__header { display:flex;align-items:center;gap:10px;padding:16px 20px;border-bottom:1px solid #f1f5f9;font-size:14px;font-weight:700;color:#0f2d5c;text-transform:uppercase;letter-spacing:0.05em; }
        .epupil-stmt-row { display:flex;align-items:center;gap:12px;padding:13px 20px;border-bottom:1px solid #f8fafc;font-size:14px;transition:background 0.12s; }
        .epupil-stmt-row:last-child { border-bottom:none; }
        .epupil-stmt-row:hover { background:#fafbff; }
        .epupil-stmt-row__icon { width:32px;height:32px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0; }
        .epupil-stmt-row__ref { flex:1;font-weight:500;color:#374151;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
        .epupil-stmt-row__date { font-size:11px;color:#94a3b8;white-space:nowrap; }
        .epupil-stmt-row__amount { font-weight:700;font-variant-numeric:tabular-nums;min-width:64px;text-align:right;white-space:nowrap; }
        .epupil-stmt-row__runbal { font-size:11px;color:#94a3b8;min-width:52px;text-align:right;white-space:nowrap; }
        .earn { color:#059669; }
        .spend { color:#dc2626; }
        .give { color:#7c3aed; }

        /* Shop */
        .epupil-shop-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px; }
        .epupil-shop-card { position:relative;background:#fff;border-radius:16px;padding:20px 16px 16px;box-shadow:0 4px 16px rgba(0,0,0,0.1);border:1px solid #e5e7eb;display:flex;flex-direction:column;align-items:center;gap:8px;transition:all 0.18s; }
        .epupil-shop-card:hover { transform:translateY(-3px);box-shadow:0 8px 28px rgba(0,0,0,0.15); }
        .epupil-shop-card__price { position:absolute;top:10px;right:10px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:linear-gradient(135deg,#7c3aed,#db2777);color:#fff; }
        .epupil-shop-card__icon { font-size:36px; }
        .epupil-shop-card__title { font-family:'Fredoka One',cursive;font-size:17px;color:#0f2d5c;text-align:center; }
        .epupil-shop-card__meta { font-size:11px;color:#94a3b8; }
        .epupil-shop-card__btn { padding:9px 22px;border-radius:10px;border:2px solid;font-size:14px;font-weight:700;cursor:pointer;transition:all 0.15s;font-family:'Inter',sans-serif; }

        /* ATM v2 */
        .epupil-atm { width:min(360px,94vw);border-radius:20px;background:#0d1117;border:6px solid #1a1a2e;box-shadow:0 0 0 2px #c9a227, 0 24px 80px rgba(0,0,0,0.6);overflow:hidden; }
        .epupil-atm__brand { background:#0f2d5c;padding:10px 16px;display:flex;align-items:center;gap:8px; }
        .epupil-atm__brand-name { font-family:'Playfair Display',serif;font-size:15px;font-weight:800;color:#c9a227;letter-spacing:0.02em; }
        .epupil-atm__screen { position:relative;background:#0a1a0a;min-height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;overflow:hidden; }
        .epupil-atm__scanlines { position:absolute;inset:0;background:repeating-linear-gradient(to bottom,transparent,transparent 3px,rgba(0,255,0,0.03) 3px,rgba(0,255,0,0.03) 4px);pointer-events:none; }
        .epupil-atm__text { position:relative;z-index:1;color:#00ff88;font-family:'Courier New',monospace;text-align:center; }
        .epupil-atm__label { font-size:11px;letter-spacing:0.12em;opacity:0.7;text-transform:uppercase; }
        .epupil-atm__balance { font-family:'Fredoka One',cursive;font-size:52px;color:#00ff88;line-height:1;margin:8px 0; }
        .epupil-atm__loading { height:4px;width:80%;border-radius:2px;background:#1a2a1a;overflow:hidden;margin-top:12px; }
        .epupil-atm__loading-bar { height:100%;background:#00ff88;border-radius:2px;animation:atmLoadBar 1.4s ease forwards; }
        .epupil-atm__keypad { background:#111;padding:12px 16px 16px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px; }
        .epupil-atm__key { background:#1e293b;border:1px solid #334155;border-radius:8px;color:#94a3b8;font-size:15px;font-weight:700;padding:10px;text-align:center;cursor:default;user-select:none; }

        /* Milestone slide-in */
        .epupil-milestone { position:fixed;right:24px;top:100px;z-index:300;width:240px;padding:16px 18px;border-radius:16px;background:#fff;box-shadow:0 12px 40px rgba(0,0,0,0.2);border-left:4px solid #c9a227;display:flex;align-items:center;gap:12px;animation:milestoneIn 0.45s cubic-bezier(.34,1.56,.64,1) forwards; }

        /* Jar celebration burst */
        .jar-celebrate { animation:jarBurst 0.6s ease; }

        @media (max-width:1280px) {
          .epupil-lobby { width:min(1280px, calc(100vw - 24px)); grid-template-columns:minmax(300px, 1fr) minmax(0, 1fr); grid-template-areas:"card choices" "card vault" "card statement" "card shop"; }
          .epupil-lobby-banner { grid-column:1 / -1; }
          .epupil-money-strip { grid-template-columns:1fr; }
        }
        @media (max-width:920px) {
          .epupil-lobby { grid-template-columns:1fr; width:calc(100vw - 20px); grid-template-areas:"card" "choices" "vault" "statement" "shop"; }
          .epupil-lobby-banner { flex-direction:column; align-items:flex-start; }
          .epupil-money-strip { grid-template-columns:1fr; }
          .epupil-bank-meta { grid-template-columns:1fr; }
        }
        @media (max-width:640px) {
          .epupil-masthead__inner { padding:10px 14px; }
          .epupil-lobby { gap:14px; padding:18px 0 28px; }
          .epupil-panel__head { flex-direction:column; align-items:flex-start; }
          .epupil-bank-actions { flex-direction:column; align-items:stretch; }
          .epupil-bank-action, .epupil-shop-launch__button, .epupil-vault-btn { width:100%; justify-content:center; }
        }

        @media (prefers-reduced-motion: reduce) {
          .epupil-debit-card::before, .epupil-card-balance-lg { animation: none !important; }
          .epupil-atm__loading-bar { animation: none !important; width:100%; }
          .epupil-milestone { animation: none !important; }
          .jar-celebrate { animation: none !important; }
        }
      `}</style>

      {/* Masthead */}
      <div className="epupil-masthead">
        <div className="epupil-masthead__inner">
          <BankCrest size={28} colour="#0f2d5c" />
          <div style={{ display:"flex",flexDirection:"column" }}>
            <span style={{ fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:800,color:"#0f2d5c",letterSpacing:"-0.01em" }}>{bankName}</span>
            <div style={{ height:2,background:"linear-gradient(90deg,#c9a227,#e8c84a,#c9a227)",borderRadius:1,marginBottom:2,width:160 }} />
            <span className="epupil-masthead__sub">Pupil Wallet</span>
          </div>
          <div style={{ marginLeft:"auto",display:"flex",alignItems:"center",gap:10,flexWrap:"wrap" }}>
            {selectedPupilId && account && !shopView && (
              <>
                <button type="button" onClick={() => setAtmOpen(true)}
                  style={{ display:"inline-flex",alignItems:"center",gap:7,padding:"7px 16px",borderRadius:8,border:"2px solid #0f766e",background:"rgba(15,118,110,0.08)",color:"#0f766e",fontSize:13,fontWeight:700,cursor:"pointer" }}>
                  <CreditCard size={13} /> Cash Machine
                </button>
                <button type="button" onClick={() => setShopView(true)}
                  style={{ display:"inline-flex",alignItems:"center",gap:7,padding:"7px 16px",borderRadius:8,border:"2px solid #7c3aed",background:"rgba(124,58,237,0.06)",color:"#7c3aed",fontSize:13,fontWeight:700,cursor:"pointer" }}>
                  <ShoppingBag size={13} /> Visit Shop
                </button>
                <button type="button" onClick={() => { setShowPinModal(true); setPinModalError(null); }}
                  style={{ display:"inline-flex",alignItems:"center",gap:7,padding:"7px 16px",borderRadius:8,border:"2px solid #0f2d5c",background:"rgba(15,45,92,0.06)",color:"#0f2d5c",fontSize:13,fontWeight:700,cursor:"pointer" }}>
                  <ShieldCheck size={13} /> Change PIN
                </button>
              </>
            )}
            <button onClick={() => {
              if (shopView) { setShopView(false); return; }
              if (selectedPupilId) { handleChangePupil(); return; }
              setLocation("/economy");
            }}
              style={{ display:"inline-flex",alignItems:"center",gap:6,padding:"7px 14px",borderRadius:8,border:"1.5px solid #e5e7eb",background:"transparent",color:"#64748b",fontSize:12,fontWeight:700,cursor:"pointer" }}>
              <ArrowLeft size={13} />
              {shopView ? "Wallet" : selectedPupilId ? "Change pupil" : "Teacher portal"}
            </button>
          </div>
        </div>
        <div className="epupil-rainbow-stripe" />
      </div>

      {/* Toast */}
      <AnimatePresence>
        {spendResult && (
          <motion.div initial={{ opacity:0,y:-20 }} animate={{ opacity:1,y:0 }} exit={{ opacity:0 }}
            style={{ position:"fixed",top:90,left:"50%",transform:"translateX(-50%)",zIndex:100,padding:"12px 28px",borderRadius:12,background:spendResult.ok?"#059669":"#dc2626",color:"#fff",fontSize:15,fontWeight:700,boxShadow:"0 8px 32px rgba(0,0,0,0.3)",fontFamily:"'Inter',sans-serif",whiteSpace:"nowrap",maxWidth:"92vw",textAlign:"center" }}>
            {spendResult.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Milestone slide-in */}
      <AnimatePresence>
        {milestone && (
          <div className="epupil-milestone" role="status">
            <span style={{ fontSize:30 }}>{milestone.icon}</span>
            <div>
              <div style={{ fontFamily:"'Inter',sans-serif",fontSize:14,fontWeight:700,color:"#0f2d5c" }}>{milestone.title}</div>
              <div style={{ fontSize:12,color:"#64748b" }}>{milestone.sub}</div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* PUPIL PICKER */}
      {authStage === "pick" && (
        <div style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:32,padding:"32px 20px" }}>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontFamily:"'Playfair Display',serif",fontSize:"clamp(24px,5vw,44px)",color:"#fff",textShadow:"0 2px 16px rgba(0,0,0,0.3)",marginBottom:6,fontWeight:800 }}>
              {bankName}
            </div>
            <div style={{ fontFamily:"'Fredoka One',cursive",fontSize:"clamp(16px,2.5vw,22px)",color:"rgba(255,255,255,0.8)" }}>
              Please identify yourself to access your account
            </div>
          </div>
          <div style={{ display:"flex",flexWrap:"wrap",gap:12,justifyContent:"center",maxWidth:840 }}>
            {activePupils.map((p, i) => (
              <motion.button key={p.id} className="epupil-tile"
                whileHover={reduceMotion ? {} : { scale:1.05 }}
                whileTap={reduceMotion ? {} : { scale:0.97 }}
                onClick={() => void handlePickPupil(p.id)}>
                <div className="epupil-tile__initial" style={{ background: getCardGrad(i) }}>
                  {p.firstName.charAt(0).toUpperCase()}
                </div>
                <span className="epupil-tile__name">{p.firstName}</span>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {(selectedPupilId && (authStage === "setup" || authStage === "login")) && (
        <div className="epupil-auth-shell">
          <div className="epupil-auth-panel bankpin-panel">
            <div className="epupil-auth-head">
              <div className="epupil-auth-kicker">{bankName}</div>
              <div className="epupil-auth-title bankpin-title">
                {authStage === "setup" ? "Create Your PIN" : `Welcome back, ${selectedPupil?.firstName}`}
              </div>
              <div className="epupil-auth-sub">
                {authStage === "setup"
                  ? "Set a 4-digit banking PIN to protect your account."
                  : "Enter your 4-digit PIN to unlock your Bank of School wallet."}
              </div>
            </div>
            <div className="epupil-auth-body">
              {authError ? <div className="epupil-auth-error">{authError}</div> : null}
              {authLockedUntil ? (
                <div className="epupil-auth-error">
                  Locked until {new Date(authLockedUntil).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.
                </div>
              ) : null}

              {authStage === "setup" ? (
                <>
                  <div className="epupil-auth-row">
                    <div className="epupil-auth-field">
                      <label>Choose PIN</label>
                      <input
                        inputMode="numeric"
                        maxLength={4}
                        value={setupPin}
                        onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        placeholder="••••"
                      />
                    </div>
                    <div className="epupil-auth-field">
                      <label>Confirm PIN</label>
                      <input
                        inputMode="numeric"
                        maxLength={4}
                        value={setupConfirmPin}
                        onChange={(e) => setSetupConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        placeholder="••••"
                      />
                    </div>
                  </div>
                  <div className="epupil-auth-actions">
                    <button className="epupil-auth-btn" onClick={handleChangePupil}>Back</button>
                    <button className="epupil-auth-btn primary" disabled={authBusy} onClick={() => void handleCreatePin()}>
                      {authBusy ? "Saving..." : "Create PIN and enter bank"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="epupil-pin-dots">
                    {[0, 1, 2, 3].map((i) => (
                      <span key={i} className={`epupil-pin-dot${pinDraft.length > i ? " filled" : ""}`} />
                    ))}
                  </div>
                  <div className="epupil-pin-grid">
                    {PIN_KEYS.map((k, idx) => (
                      <button
                        key={`${k}-${idx}`}
                        className={`epupil-pin-key bankpin-key${k ? "" : " blank"}`}
                        onClick={() => appendPinDigit(k)}
                        disabled={!k}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                  <div className="epupil-auth-actions">
                    <button className="epupil-auth-btn" onClick={() => setPinDraft("")}>Clear</button>
                    <button className="epupil-auth-btn" onClick={handleChangePupil}>Change pupil</button>
                    <button
                      className="epupil-auth-btn primary"
                      disabled={authBusy || pinDraft.length !== 4}
                      onClick={() => void handleVerifyPin()}
                    >
                      {authBusy ? "Checking..." : "Unlock wallet"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* WALLET VIEW */}
      {selectedPupilId && authStage === "unlocked" && !shopView && (
        <div className="epupil-lobby" style={{ flex:1,overflowY:"auto" }}>

          {/* Debit Card v2 */}
          <motion.div
            initial={{ opacity:0,scale:0.88,y:30 }}
            animate={{ opacity:1,scale:1,y:0 }}
            transition={{ type:"spring",stiffness:260,damping:22 }}
            className="epupil-card-wrap epupil-lobby-panel epupil-lobby-panel--card">
            <div className="epupil-debit-card" style={{ background: getCardGrad(selectedIdx) }}
              onClick={() => setBalanceRevealed((v) => !v)}>
              <div className="epupil-card-face">
                {/* Top row: bank name + contactless */}
                <div className="epupil-card-top">
                  <div className="epupil-card-bankname">
                    <BankCrest size={14} colour="rgba(255,255,255,0.85)" />
                    {" "}{bankName}
                  </div>
                  <div className="epupil-contactless"><ContactlessSVG size={26} /></div>
                </div>

                {/* Chip */}
                <div style={{ marginTop:10, marginBottom:4 }}>
                  <ChipSVG />
                </div>

                {/* Balance / dots */}
                {(canSeeBalance || balanceRevealed) ? (
                  <>
                    <div style={{ fontSize:11,color:"rgba(255,255,255,0.6)",textTransform:"uppercase",letterSpacing:"0.08em",marginTop:4 }}>Current Balance</div>
                    <span className="epupil-card-balance-lg">{balance}</span>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize:11,color:"rgba(255,255,255,0.6)",textTransform:"uppercase",letterSpacing:"0.08em",marginTop:4 }}>Current Balance</div>
                    <span className="epupil-card-dots">\u25CF\u25CF\u25CF\u25CF</span>
                    <span className="epupil-card-tap">(tap card to reveal)</span>
                  </>
                )}

                {/* Card number */}
                {selectedBankDetails && (
                  <>
                    <div className="epupil-card-number">{selectedBankDetails.cardNum}</div>
                    <div className="epupil-card-codes">
                      <span>Sort {selectedBankDetails.sortCode}</span>
                      <span>{selectedBankDetails.accountNum}</span>
                    </div>
                  </>
                )}

                {/* Bottom: holder + TC BANK wordmark */}
                <div className="epupil-card-bottom">
                  <div>
                    <div style={{ fontSize:9,opacity:0.55,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:2 }}>Account Holder</div>
                    <div className="epupil-card-holder">{selectedPupil?.firstName}</div>
                  </div>
                  <div className="epupil-card-wordmark">
                    TC BANK
                    <div style={{ fontSize:9,opacity:0.6,fontStyle:"normal",fontWeight:400,marginTop:1 }}>{sym} · {currencyName}</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ delay:0.04 }}
            className="epupil-panel epupil-lobby-panel epupil-lobby-panel--choices" style={{ width:"100%" }}>
            <div className="epupil-statement__header">Money choices</div>
                <div style={{ padding:"18px 20px 20px",display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:12 }}>
                  {[
                    { label:"Spend", text:"Open the shop and choose a reward." },
                    { label:"Save", text:"Add coins to your class goal." },
                    { label:"Give", text:"Help your class goal grow." },
                  ].map((item) => (
                <div key={item.label} style={{ padding:16,borderRadius:18,border:"1px solid rgba(226,232,240,0.95)",background:"linear-gradient(180deg,#fff,#fafbff)",minHeight:118,display:"flex",flexDirection:"column",justifyContent:"space-between",boxShadow:"0 8px 24px rgba(31,10,68,0.05)" }}>
                  <div style={{ fontWeight:800,color:"#0f2d5c",marginBottom:4 }}>{item.label}</div>
                  <div style={{ fontSize:12,color:"#64748b",lineHeight:1.35 }}>{item.text}</div>
                </div>
              ))}
            </div>
            {activeGoal ? (
              <div style={{ padding:"0 20px 16px",fontSize:13,color:"#64748b" }}>
                Your class goal: <strong style={{ color:"#0f2d5c" }}>{activeGoal.label}</strong> ({activeGoal.currentAmount} / {activeGoal.targetAmount} {sym})
              </div>
            ) : (
              <div style={{ padding:"0 20px 16px",fontSize:13,color:"#64748b" }}>No class goal is set yet.</div>
            )}
          </motion.div>

          {/* Team savings */}
          <motion.div ref={vaultRef} initial={{ opacity:0,y:16 }} animate={{ opacity:1,y:0 }} transition={{ delay:0.06 }}
            className="epupil-panel epupil-lobby-panel epupil-lobby-panel--vault" style={{ width:"100%" }}>
              <div className="epupil-statement__header">Save and give</div>
              <p style={{ padding:"4px 20px 12px",margin:0,fontSize:13,color:"#64748b" }}>Help your class reach a shared goal.</p>
              {savingsJars.length > 0 ? savingsJars.map((jar) => {
                const pct = jar.targetAmount > 0 ? Math.min(100, Math.round((jar.currentAmount / jar.targetAmount) * 100)) : 0;
                const full = pct >= 100;
                return (
                  <div key={jar.id} style={{ padding:"14px 20px",borderBottom:"1px solid #f8fafc" }}
                    className={jarCelebrate === jar.id ? "jar-celebrate" : ""}>
                    <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:8 }}>
                      <span style={{ fontSize:26 }}>{jar.emoji ?? "💰"}</span>
                      <div style={{ flex:1 }}>
                        <div style={{ fontWeight:700,color:"#0f2d5c" }}>{jar.label}</div>
                        <div style={{ fontSize:12,color:"#94a3b8" }}>
                          {jar.currentAmount} / {jar.targetAmount} {sym}
                          {full && <span style={{ marginLeft:6,color:"#059669",fontWeight:700 }}> 🎉 Goal reached!</span>}
                        </div>
                      </div>
                      <span style={{ fontSize:13,fontWeight:700,color: pct>=100?"#059669":"#7c3aed" }}>{pct}%</span>
                    </div>
                    <div style={{ height:10,borderRadius:999,background:"#f1f5f9",overflow:"hidden",marginBottom:10,position:"relative" }}>
                      <div style={{ width:`${pct}%`,height:"100%",borderRadius:999,background:full?"linear-gradient(90deg,#059669,#10b981)":"linear-gradient(90deg,#7c3aed,#db2777)",transition:"width 0.5s cubic-bezier(.34,1.56,.64,1)" }} />
                    </div>
                    {!full && (
                      <div style={{ display:"flex",gap:8,flexWrap:"wrap" }}>
                        <button type="button" disabled={balance < 1 || jarDonating === jar.id}
                          onClick={() => void handleDonateJar(jar.id, 1)}
                          style={{ padding:"8px 16px",borderRadius:8,border:"2px solid #7c3aed",background:"#fff",color:"#7c3aed",fontWeight:700,fontSize:13,cursor:balance<1?"not-allowed":"pointer",opacity:balance<1?0.45:1 }}>
                          {jarDonating===jar.id ? "..." : `+1 ${sym}`}
                        </button>
                        <button type="button" disabled={balance < 3 || jarDonating === jar.id}
                          onClick={() => void handleDonateJar(jar.id, 3)}
                          style={{ padding:"8px 16px",borderRadius:8,border:"2px solid #059669",background:"rgba(5,150,105,0.08)",color:"#047857",fontWeight:700,fontSize:13,cursor:balance<3?"not-allowed":"pointer",opacity:balance<3?0.45:1 }}>
                          {jarDonating===jar.id ? "..." : `+3 ${sym}`}
                        </button>
                      </div>
                    )}
                  </div>
                );
              }) : (
                <div style={{ padding:"12px 2px",fontSize:13,color:"#64748b" }}>No savings pots are set yet.</div>
              )}
            </motion.div>

          {/* Statement */}
          <motion.div initial={{ opacity:0,y:20 }} animate={{ opacity:1,y:0 }} transition={{ delay:0.1 }}
            className="epupil-panel epupil-lobby-panel epupil-lobby-panel--statement" style={{ width:"100%" }}>
              <div className="epupil-statement__header" style={{ justifyContent:"space-between" }}>
                <span>My statement</span>
                <button onClick={() => setShowFullStmt((v) => !v)}
                  style={{ fontSize:12,fontWeight:600,color:"#7c3aed",background:"transparent",border:"none",cursor:"pointer",textTransform:"none",letterSpacing:"normal" }}>
                  {showFullStmt ? "Show less" : "Full statement"}
                </button>
              </div>
              {/* Opening balance row */}
              <div className="epupil-stmt-row" style={{ background:"#f8fafc" }}>
                <div className="epupil-stmt-row__icon" style={{ background:"#f1f5f9" }}>🏦</div>
                <div style={{ flex:1 }}>
                  <div className="epupil-stmt-row__ref">Opening balance</div>
                </div>
                <div className="epupil-stmt-row__amount" style={{ color:"#64748b" }}>0 {sym}</div>
                <div className="epupil-stmt-row__runbal" style={{ display:"none" }} />
              </div>
              {txnsWithRunBal.length > 0 ? txnsWithRunBal.map((t) => {
                const isEarn = t.type === "earn";
                const isGive = t.reason.category === "give";
                const dt = new Date(t.timestamp);
                const dateStr = dt.toLocaleDateString("en-GB", { day:"2-digit",month:"short" });
                const iconBg = isEarn ? "#d1fae5" : isGive ? "#ede9fe" : "#fee2e2";
                const iconChar = isEarn ? "⭐" : isGive ? "💜" : t.reason.title.toLowerCase().includes("lucky") ? "🎉" : "🛒";
                const amtClass = isEarn ? "earn" : isGive ? "give" : "spend";
                return (
                  <div key={t.id} className="epupil-stmt-row">
                    <div className="epupil-stmt-row__icon" style={{ background: iconBg }}>{iconChar}</div>
                    <div style={{ flex:1,minWidth:0 }}>
                      <div className="epupil-stmt-row__ref">{t.reason.title}</div>
                      <div className="epupil-stmt-row__date">{dateStr}</div>
                    </div>
                    <div className={`epupil-stmt-row__amount ${amtClass}`}>
                      {isEarn ? "+" : "\u2212"}{t.amount} {sym}
                    </div>
                    <div className="epupil-stmt-row__runbal">{t.runningBal} {sym}</div>
                  </div>
                );
              }) : (
                <div style={{ padding:"16px 20px 20px",fontSize:13,color:"#64748b" }}>No transactions yet. Your statement will show deposits, spends, and giving here.</div>
              )}
              {!showFullStmt && allTransactions.length > 6 && (
                <div style={{ textAlign:"center",padding:"10px",fontSize:13,color:"#94a3b8" }}>
                  + {allTransactions.length - 6} more — <button onClick={() => setShowFullStmt(true)} style={{ color:"#7c3aed",fontWeight:600,background:"none",border:"none",cursor:"pointer" }}>show all</button>
                </div>
              )}
            </motion.div>

          {/* Shop CTA */}
          <motion.button initial={{ opacity:0,y:20 }} animate={{ opacity:1,y:0 }} transition={{ delay:0.18 }}
            onClick={() => setShopView(true)}
            className="epupil-panel epupil-lobby-panel epupil-lobby-panel--shop"
            style={{ display:"flex",flexDirection:"column",alignItems:"stretch",justifyContent:"center",gap:12,padding:"20px 22px",border:"none",background:"rgba(255,255,255,0.92)",backdropFilter:"blur(16px)",color:"#0f2d5c",fontFamily:"'Inter',sans-serif",cursor:"pointer",boxShadow:"0 16px 44px rgba(31,10,68,0.14)",transition:"all 0.18s",width:"100%",textAlign:"left" }}
            whileHover={reduceMotion ? {} : { scale:1.04,background:"rgba(255,255,255,0.25)" }}
            whileTap={reduceMotion ? {} : { scale:0.97 }}>
            <div style={{ display:"flex",alignItems:"center",gap:12 }}>
              <div style={{ width:46,height:46,borderRadius:16,display:"flex",alignItems:"center",justifyContent:"center",background:"linear-gradient(135deg,rgba(124,58,237,0.14),rgba(219,39,119,0.1))",color:"#7c3aed",flexShrink:0,boxShadow:"0 10px 24px rgba(124,58,237,0.12)" }}>
                <ShoppingBag size={20} />
              </div>
              <div style={{ minWidth:0 }}>
                <div style={{ fontSize:18,fontWeight:800,color:"#0f2d5c",marginBottom:3 }}>Spend in the shop</div>
                <div style={{ fontSize:13,color:"#64748b",lineHeight:1.4 }}>
                  {shop.length > 0 ? `${shop.length} rewards waiting in the catalogue.` : "The shop is waiting for new rewards."}
                </div>
              </div>
            </div>
          </motion.button>
        </div>
      )}

      {/* SHOP VIEW */}
      {selectedPupilId && authStage === "unlocked" && shopView && (
        <div style={{ flex:1,overflow:"auto",padding:"24px 28px" }}>
          <div style={{ display:"flex",alignItems:"center",gap:12,padding:"14px 20px",background:"rgba(255,255,255,0.9)",backdropFilter:"blur(12px)",borderRadius:14,marginBottom:20,boxShadow:"0 2px 12px rgba(0,0,0,0.1)" }}>
            <ShoppingBag size={18} color="#7c3aed" />
            <span style={{ font:"700 16px 'Inter',sans-serif",color:"#0f2d5c",flex:1 }}>
                {bankName} &mdash; Spend in the shop
            </span>
            <span style={{ font:"700 15px 'Fredoka One',cursive",color:"#7c3aed" }}>
              Balance: {balance} {sym}
            </span>
          </div>
          <div className="epupil-shop-grid">
            {shop.map((item) => {
              const canAfford = balance >= item.price;
              return (
                <motion.div key={item.id} className="epupil-shop-card"
                  style={{ opacity: canAfford ? 1 : 0.55 }}
                  whileHover={canAfford && !reduceMotion ? { scale:1.03 } : {}}>
                  <div className="epupil-shop-card__price">{item.price} {sym}</div>
                  <div className="epupil-shop-card__icon">{item.iconKey ?? "🎁"}</div>
                  <div className="epupil-shop-card__title">{item.title}</div>
                  {item.requiresApproval && <div className="epupil-shop-card__meta">Teacher authorises</div>}
                  {item.stock != null && <div className="epupil-shop-card__meta">{item.stock === 0 ? "Out of stock" : `${item.stock} available`}</div>}
                  <button className="epupil-shop-card__btn"
                    disabled={!canAfford || spending === item.id || item.stock === 0}
                    onClick={() => handleSpend(item.id)}
                    style={{ borderColor:canAfford&&item.stock!==0?"#7c3aed":"#e5e7eb",color:canAfford&&item.stock!==0?"#7c3aed":"#9ca3af",background:"transparent",cursor:canAfford&&item.stock!==0?"pointer":"not-allowed" }}>
                    {spending === item.id ? "Sending..." : !canAfford ? "Not enough" : item.stock === 0 ? "Out of stock" : "Request"}
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Change PIN modal */}
      <AnimatePresence>
        {showPinModal && selectedPupilId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ position:"fixed",inset:0,zIndex:240,background:"rgba(15,23,42,0.7)",display:"flex",alignItems:"center",justifyContent:"center",padding:18 }}
            onClick={() => { if (!forcePinChange) setShowPinModal(false); }}
          >
            <motion.div
              initial={{ y: 24, scale: 0.96, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 24, scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{ width:"min(500px, 96vw)",borderRadius:22,background:"#fff",boxShadow:"0 20px 64px rgba(0,0,0,0.35)",overflow:"hidden" }}
            >
              <div style={{ padding:"18px 20px",borderBottom:"1px solid #e2e8f0",background:"linear-gradient(135deg, rgba(124,58,237,0.08), rgba(219,39,119,0.08))" }}>
                <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                  <LockKeyhole size={18} color="#7c3aed" />
                  <div style={{ fontFamily:"'Playfair Display',serif",fontSize:24,color:"#0f2d5c",fontWeight:800 }}>
                    {forcePinChange ? "Set New PIN" : "Change PIN"}
                  </div>
                </div>
                <div style={{ marginTop:6,fontSize:13,color:"#64748b" }}>
                  {forcePinChange
                    ? "Your teacher reset your PIN. Choose a new 4-digit PIN now."
                    : "Update your 4-digit banking PIN for better security."}
                </div>
              </div>
              <div style={{ padding:"18px 20px 20px",display:"flex",flexDirection:"column",gap:12 }}>
                {pinModalError ? <div className="epupil-auth-error">{pinModalError}</div> : null}
                <div className="epupil-auth-field">
                  <label>Current PIN</label>
                  <input
                    inputMode="numeric"
                    maxLength={4}
                    value={oldPin}
                    onChange={(e) => setOldPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="••••"
                  />
                </div>
                <div className="epupil-auth-row">
                  <div className="epupil-auth-field">
                    <label>New PIN</label>
                    <input
                      inputMode="numeric"
                      maxLength={4}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="••••"
                    />
                  </div>
                  <div className="epupil-auth-field">
                    <label>Confirm New PIN</label>
                    <input
                      inputMode="numeric"
                      maxLength={4}
                      value={confirmNewPin}
                      onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="••••"
                    />
                  </div>
                </div>
                <div className="epupil-auth-actions" style={{ justifyContent: "flex-end" }}>
                  {!forcePinChange && (
                    <button className="epupil-auth-btn" onClick={() => setShowPinModal(false)}>Cancel</button>
                  )}
                  <button className="epupil-auth-btn primary" disabled={pinModalBusy} onClick={() => void handleChangePin()}>
                    {pinModalBusy ? "Saving..." : "Save new PIN"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ATM Modal v2 */}
      <AnimatePresence>
        {atmOpen && (
          <motion.div
            initial={{ opacity:0 }}
            animate={{ opacity:1 }}
            exit={{ opacity:0 }}
            style={{ position:"fixed",inset:0,zIndex:200,background:"rgba(15,23,42,0.75)",display:"flex",alignItems:"center",justifyContent:"center",padding:20 }}
            onClick={() => { setAtmOpen(false); }}>
            <motion.div
              initial={{ scale:0.88,y:24 }}
              animate={{ scale:1,y:0 }}
              exit={{ scale:0.88,y:24 }}
              className="epupil-atm"
              onClick={(e) => e.stopPropagation()}>
              {/* ATM Brand bar */}
              <div className="epupil-atm__brand">
                <BankCrest size={18} colour="#c9a227" />
                <span className="epupil-atm__brand-name">{bankName}</span>
                <Wifi size={14} color="#c9a227" style={{ marginLeft:"auto" }} />
              </div>

              {/* Screen */}
              <div className="epupil-atm__screen">
                <div className="epupil-atm__scanlines" />
                <div className="epupil-atm__text">
                  {atmPhase === 1 && (
                    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
                      <div style={{ fontSize:36,marginBottom:8 }}>💳</div>
                      <div className="epupil-atm__label">Insert card</div>
                      <div style={{ fontSize:15,marginTop:8,color:"#00cc66" }}>Welcome, {selectedPupil?.firstName}!</div>
                      <div className="epupil-atm__loading">
                        <div className="epupil-atm__loading-bar" />
                      </div>
                    </motion.div>
                  )}
                  {atmPhase === 2 && (
                    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
                      <div style={{ fontSize:28,marginBottom:8 }}>⏳</div>
                      <div className="epupil-atm__label">Authorising...</div>
                      <div style={{ fontSize:13,marginTop:8,color:"#00aa55" }}>Checking account</div>
                      <div className="epupil-atm__loading" style={{ marginTop:12 }}>
                        <div className="epupil-atm__loading-bar" />
                      </div>
                    </motion.div>
                  )}
                  {atmPhase >= 3 && (
                    <motion.div initial={{ opacity:0,scale:0.95 }} animate={{ opacity:1,scale:1 }}>
                      <div style={{ fontSize:11,letterSpacing:"0.14em",color:"#00ff88",textTransform:"uppercase",marginBottom:4 }}>✓ BALANCE APPROVED</div>
                      <div className="epupil-atm__label">Available balance</div>
                      <div className="epupil-atm__balance">{balance}</div>
                      <div style={{ fontSize:13,opacity:0.7 }}>{sym} {currencyName}</div>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Keypad */}
              <div className="epupil-atm__keypad">
                {ATM_KEYS.map((k) => (
                  <div key={k} className="epupil-atm__key">{k}</div>
                ))}
              </div>

              {/* Close */}
              <div style={{ padding:"12px 16px",background:"#111",display:"flex",justifyContent:"center" }}>
                <button type="button" onClick={() => setAtmOpen(false)}
                  style={{ padding:"10px 32px",borderRadius:8,border:"1px solid #334155",background:"#1e293b",color:"#94a3b8",fontWeight:700,cursor:"pointer",fontSize:13 }}>
                  CANCEL / EJECT
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
