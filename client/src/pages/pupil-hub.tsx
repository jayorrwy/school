import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  FlaskConical,
  Gamepad2,
  Heart,
  Layers,
  LogOut,
  Paintbrush,
  Sparkles,
  Star,
  Wallet,
  Zap,
} from "lucide-react";
import {
  getAccount,
  getPupilPinCredential,
  setPupilPinCredential,
  verifyPupilPin,
} from "@/modules/economy/api";
import type { EconomyAccount } from "@/modules/economy/types";
import { useEconomy } from "@/modules/economy/context";
import {
  DEFAULT_PROFILE,
  fetchPupilProfile,
  getTheme,
  type PupilProfile,
} from "./pupil-hub-profiles";
import { CompanionSVG, CustomisePanel } from "./pupil-hub-customise";

/* ─────────────────────────────────────────────
   Types
───────────────────────────────────────────── */
type Pupil = { id: string; firstName: string; active: boolean; sortOrder: number };
type Stage = "pick" | "pin-setup" | "pin-login" | "hub";
type PinMode = "setup" | "setup-confirm" | "login";

/* ─────────────────────────────────────────────
   Palettes (mirrored from checkin.tsx)
───────────────────────────────────────────── */
const NAME_PALETTES = [
  { from: "#fef08a", to: "#facc15", text: "#713f12" },
  { from: "#bfdbfe", to: "#3b82f6", text: "#ffffff" },
  { from: "#fecaca", to: "#dc2626", text: "#ffffff" },
  { from: "#e9d5ff", to: "#9333ea", text: "#ffffff" },
  { from: "#bbf7d0", to: "#16a34a", text: "#ffffff" },
  { from: "#fed7aa", to: "#f97316", text: "#ffffff" },
  { from: "#99f6e4", to: "#0d9488", text: "#ffffff" },
  { from: "#fda4af", to: "#e11d48", text: "#ffffff" },
  { from: "#bfdbfe", to: "#1e40af", text: "#ffffff" },
  { from: "#fef08a", to: "#d97706", text: "#78350f" },
];

/* ─────────────────────────────────────────────
   Hub cards
───────────────────────────────────────────── */
const PIN_KEYS = ["1","2","3","4","5","6","7","8","9","","0","⌫"];

const ORBS = [
  { cx: "-10%", cy: "-20%", r: "55vmin", c: "rgba(250,204,21,0.18)" },
  { cx: "90%",  cy: "10%",  r: "45vmin", c: "rgba(59,130,246,0.18)" },
  { cx: "60%",  cy: "85%",  r: "50vmin", c: "rgba(139,92,246,0.18)" },
  { cx: "-5%",  cy: "75%",  r: "40vmin", c: "rgba(16,185,129,0.15)" },
];

type HubCard = {
  id: string;
  title: string;
  blurb: string;
  icon: React.ComponentType<{ className?: string }>;
  grad: string;
  glow: string;
  path: (pupilId: string) => string;
  alwaysShow?: boolean;
};

const HUB_CARDS: HubCard[] = [
  {
    id: "feelings",
    title: "My Feelings",
    blurb: "Check in with how you feel",
    icon: Heart,
    grad: "linear-gradient(145deg,#f59e0b,#ef4444)",
    glow: "rgba(245,158,11,0.5)",
    path: () => "/checkin",
    alwaysShow: true,
  },
  {
    id: "bank",
    title: "Class Bank",
    blurb: "Your coins and savings",
    icon: Wallet,
    grad: "linear-gradient(145deg,#d97706,#92400e)",
    glow: "rgba(217,119,6,0.5)",
    path: (id) => `/economy/pupil?pupilId=${id}`,
    alwaysShow: true,
  },
  {
    id: "spelling",
    title: "Spelling Wall",
    blurb: "Look, say, cover, write",
    icon: Layers,
    grad: "linear-gradient(145deg,#0d9488,#0369a1)",
    glow: "rgba(13,148,136,0.5)",
    path: () => "/spelling-wall",
    alwaysShow: true,
  },
  {
    id: "games",
    title: "Games Hub",
    blurb: "Wordle, number games and more",
    icon: Gamepad2,
    grad: "linear-gradient(145deg,#7c3aed,#db2777)",
    glow: "rgba(124,58,237,0.5)",
    path: () => "/games",
    alwaysShow: true,
  },
  {
    id: "flash",
    title: "Flash & Recall",
    blurb: "Quick-fire word flashcards",
    icon: Zap,
    grad: "linear-gradient(145deg,#06b6d4,#3b82f6)",
    glow: "rgba(6,182,212,0.5)",
    path: () => "/flash-recall",
    alwaysShow: true,
  },
  {
    id: "reading",
    title: "Reading",
    blurb: "Comprehension challenges",
    icon: BookOpen,
    grad: "linear-gradient(145deg,#16a34a,#0d9488)",
    glow: "rgba(22,163,74,0.5)",
    path: () => "/reading",
    alwaysShow: true,
  },
  {
    id: "inquiry",
    title: "Inquiry Kiosk",
    blurb: "Join the live investigation",
    icon: FlaskConical,
    grad: "linear-gradient(145deg,#84cc16,#16a34a)",
    glow: "rgba(132,204,22,0.5)",
    path: () => "/inquiry",
    alwaysShow: false,
  },
  {
    id: "spelling-bee",
    title: "Spelling Wheel",
    blurb: "Spin and spell!",
    icon: Star,
    grad: "linear-gradient(145deg,#e11d48,#9333ea)",
    glow: "rgba(225,29,72,0.5)",
    path: () => "/spelling-wheel",
    alwaysShow: true,
  },
];

const SESSION_KEY = "ph_session";

/* ─────────────────────────────────────────────
   Helpers
───────────────────────────────────────────── */
function initials(name: string) {
  return name.slice(0, 2).toUpperCase();
}

/* ─────────────────────────────────────────────
   Component
───────────────────────────────────────────── */
export default function PupilHub() {
  const [, setLocation] = useLocation();
  const reduced = useReducedMotion() ?? false;
  const { config } = useEconomy();

  const { data: pupils = [] } = useQuery<Pupil[]>({
    queryKey: ["/api/pupils"],
    queryFn: () => fetch("/api/pupils", { credentials: "include" }).then((r) => r.json() as Promise<Pupil[]>),
  });

  const activePupils = useMemo(
    () => [...pupils].filter((p) => p.active).sort((a, b) => a.sortOrder - b.sortOrder || a.firstName.localeCompare(b.firstName)),
    [pupils],
  );

  // Live inquiry session detection
  const { data: inquirySessions = [] } = useQuery<{ key: string; value: { status?: string; sessionId?: string } }[]>({
    queryKey: ["inquiry-sessions-live"],
    queryFn: () => fetch(`/api/store?prefix=${encodeURIComponent("inquiry:session:")}`, { credentials: "include" }).then((r) => r.json() as Promise<{ key: string; value: { status?: string; sessionId?: string } }[]>),
    refetchInterval: 5_000,
  });

  const liveSession = useMemo(
    () => inquirySessions.find((s) => s.value?.status === "live"),
    [inquirySessions],
  );

  /* ── State ── */
  const [stage, setStage] = useState<Stage>("pick");
  const [selectedPupil, setSelectedPupil] = useState<Pupil | null>(null);
  const [account, setAccount] = useState<EconomyAccount | null>(null);
  const [profile, setProfile] = useState<PupilProfile>(DEFAULT_PROFILE);
  const [showCustomise, setShowCustomise] = useState(false);
  const sessionRestored = useRef(false);

  const activeTheme = getTheme(profile.themeId);

  /* PIN state */
  const [pinMode, setPinMode] = useState<PinMode>("login");
  const [pinDraft, setPinDraft] = useState("");
  const [setupFirstPin, setSetupFirstPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);
  const [pinShake, setPinShake] = useState(false);
  const [confetti, setConfetti] = useState(false);

  /* ── Restore session from sessionStorage once pupils load ── */
  useEffect(() => {
    if (sessionRestored.current || activePupils.length === 0) return;
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) { sessionRestored.current = true; return; }
    try {
      const saved = JSON.parse(raw) as { pupilId: string };
      const match = activePupils.find((p) => p.id === saved.pupilId);
      if (match) {
        sessionRestored.current = true;
        setSelectedPupil(match);
        setStage("hub");
        void Promise.all([
          getAccount(match.id).then(setAccount).catch(() => null),
          fetchPupilProfile(match.id).then((p) => setProfile(p ?? DEFAULT_PROFILE)).catch(() => null),
        ]);
      }
    } catch { /* ignore corrupt data */ }
    sessionRestored.current = true;
  }, [activePupils]);

  /* ── Pick a name ── */
  const handlePickPupil = useCallback(async (pupil: Pupil) => {
    setSelectedPupil(pupil);
    setPinDraft("");
    setSetupFirstPin("");
    setPinError(null);
    const cred = await getPupilPinCredential(pupil.id);
    if (!cred) {
      setPinMode("setup");
      setStage("pin-setup");
    } else {
      setPinMode("login");
      setStage("pin-login");
    }
  }, []);

  /* ── PIN keypad press ── */
  const handlePinKey = useCallback((key: string) => {
    if (pinBusy) return;
    if (key === "⌫") {
      setPinDraft((d) => d.slice(0, -1));
      return;
    }
    if (key === "" || !/^\d$/.test(key)) return;
    setPinDraft((d) => (d.length < 4 ? d + key : d));
  }, [pinBusy]);

  /* auto-submit when 4 digits entered */
  const pinDraftRef = useRef(pinDraft);
  pinDraftRef.current = pinDraft;

  useEffect(() => {
    if (pinDraft.length !== 4) return;
    const timeout = window.setTimeout(() => void handlePinSubmit(), 180);
    return () => clearTimeout(timeout);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinDraft]);

  async function handlePinSubmit() {
    if (!selectedPupil || pinBusy) return;
    const current = pinDraftRef.current;
    if (current.length !== 4) return;

    setPinBusy(true);
    setPinError(null);

    try {
      if (pinMode === "setup") {
        // First-time: save first entry, advance to confirm
        setSetupFirstPin(current);
        setPinDraft("");
        setPinMode("setup-confirm");
        setPinBusy(false);
        return;
      }

      if (pinMode === "setup-confirm") {
        if (current !== setupFirstPin) {
          triggerShake("PINs don't match. Try again.");
          setSetupFirstPin("");
          setPinMode("setup");
          setPinBusy(false);
          return;
        }
        await setPupilPinCredential(selectedPupil.id, current);
        await unlockHub(selectedPupil.id);
        return;
      }

      // login mode
      const result = await verifyPupilPin(selectedPupil.id, current);
      if (result.ok) {
        await unlockHub(selectedPupil.id);
      } else if (result.reason === "missing") {
        setPinMode("setup");
        setStage("pin-setup");
        setPinDraft("");
      } else if (result.reason === "locked") {
        triggerShake(`Locked – try again in a moment.`);
      } else {
        const attemptsLeft = result.remainingAttempts ?? 0;
        triggerShake(attemptsLeft > 0 ? `Wrong PIN. ${attemptsLeft} tr${attemptsLeft === 1 ? "y" : "ies"} left.` : "Too many tries. Wait a moment.");
      }
    } catch {
      setPinError("Something went wrong. Try again.");
    } finally {
      setPinBusy(false);
    }
  }

  async function unlockHub(pupilId: string) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ pupilId }));
    setConfetti(true);
    window.setTimeout(() => setConfetti(false), 2000);
    void Promise.all([
      getAccount(pupilId).then(setAccount).catch(() => null),
      fetchPupilProfile(pupilId).then((p) => setProfile(p ?? DEFAULT_PROFILE)).catch(() => null),
    ]);
    window.setTimeout(() => setStage("hub"), 620);
  }

  function triggerShake(msg: string) {
    setPinDraft("");
    setPinError(msg);
    setPinShake(true);
    window.setTimeout(() => setPinShake(false), 520);
  }

  function handleSignOut() {
    sessionStorage.removeItem(SESSION_KEY);
    setStage("pick");
    setSelectedPupil(null);
    setPinDraft("");
    setSetupFirstPin("");
    setPinError(null);
    setAccount(null);
    setProfile(DEFAULT_PROFILE);
    setShowCustomise(false);
  }

  const balance = account ? account.balance : 0;
  const currencyName = config.currency.name ?? "Coins";
  const currencySymbol = config.currency.symbol ?? "🪙";

  const visibleCards = HUB_CARDS.filter((c) => {
    if (!c.alwaysShow) {
      if (c.id === "inquiry") return Boolean(liveSession);
      return false;
    }
    return true;
  });

  const baseVariants = {
    hidden: { opacity: 0 },
    show: (i: number) => ({
      opacity: 1,
      transition: { delay: reduced ? 0 : i * 0.055, duration: 0.38, ease: "easeOut" },
    }),
  };

  const stageVariants = {
    initial: { opacity: 0, y: reduced ? 0 : 40 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
    exit: { opacity: 0, y: reduced ? 0 : -30, transition: { duration: 0.3 } },
  };

  const themedOrbs = ORBS.map((orb, i) => ({
    ...orb,
    c: activeTheme.orbs[i] ?? orb.c,
  }));

  return (
    <div className="ph-root" style={{ background: activeTheme.bg }}>
      <style>{`
        @import url("https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&family=Nunito:wght@400;600;700;800&display=swap");
        .ph-root { font-family: "Nunito", sans-serif; }
        .ph-display { font-family: "Fredoka", sans-serif; }
      `}</style>

      {/* Atmospheric orbs */}
      <div className="ph-bg" aria-hidden>
        {themedOrbs.map((orb, i) => (
          <div
            key={i}
            className="ph-orb"
            style={{ left: orb.cx, top: orb.cy, width: orb.r, height: orb.r, background: `radial-gradient(circle, ${orb.c} 0%, transparent 70%)` }}
          />
        ))}
      </div>

      {/* Confetti burst on unlock */}
      <AnimatePresence>
        {confetti && (
          <motion.div
            key="confetti"
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.8 }}
            className="ph-confetti-layer"
            aria-hidden
          >
            {Array.from({ length: 40 }).map((_, i) => (
              <div
                key={i}
                className="ph-confetti-piece"
                style={{
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 0.5}s`,
                  background: ["#facc15","#3b82f6","#9333ea","#ef4444","#16a34a","#f97316","#06b6d4"][i % 7],
                }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── STAGE: PICK ── */}
      <AnimatePresence mode="wait">
        {stage === "pick" && (
          <motion.div
            key="pick"
            variants={stageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="ph-stage"
          >
            <header className="ph-header">
              <button type="button" className="ph-back-btn" onClick={() => setLocation("/")}>
                <ArrowLeft size={18} aria-hidden />
                <span>Hub</span>
              </button>
            </header>

            <div className="ph-pick-hero">
              <div className="ph-pick-hero__badge">
                <Sparkles size={14} aria-hidden />
                Pupil Portal
              </div>
              <h1 className="ph-display ph-pick-hero__title">Choose your name</h1>
              <p className="ph-pick-hero__sub">Pick a card, any card!</p>
            </div>

            <div className="ph-name-grid">
              {activePupils.map((pupil, i) => {
                const pal = NAME_PALETTES[i % NAME_PALETTES.length];
                return (
                  <motion.button
                    key={pupil.id}
                    type="button"
                    custom={i}
                    variants={baseVariants}
                    initial="hidden"
                    animate="show"
                    whileHover={reduced ? {} : { scale: 1.06, rotate: 1 }}
                    whileTap={reduced ? {} : { scale: 0.93 }}
                    className="ph-name-tile"
                    style={{
                      background: `linear-gradient(145deg, ${pal.from}, ${pal.to})`,
                      boxShadow: `0 14px 38px ${pal.to}66`,
                      color: pal.text,
                    }}
                    onClick={() => void handlePickPupil(pupil)}
                  >
                    <span className="ph-name-tile__initial">{initials(pupil.firstName)}</span>
                    <span className="ph-name-tile__name">{pupil.firstName}</span>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ── STAGE: PIN ── */}
        {(stage === "pin-setup" || stage === "pin-login") && selectedPupil && (
          <motion.div
            key="pin"
            variants={stageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="ph-stage ph-pin-stage"
          >
            {/* Back */}
            <button type="button" className="ph-back-btn ph-back-btn--abs" onClick={() => setStage("pick")}>
              <ArrowLeft size={18} aria-hidden />
              <span>Back</span>
            </button>

            {/* Avatar */}
            {(() => {
              const idx = activePupils.findIndex((p) => p.id === selectedPupil.id);
              const pal = NAME_PALETTES[(idx < 0 ? 0 : idx) % NAME_PALETTES.length];
              return (
                <div className="ph-pin-avatar" style={{ background: `linear-gradient(145deg, ${pal.from}, ${pal.to})`, boxShadow: `0 18px 50px ${pal.to}55`, color: pal.text }}>
                  <span className="ph-display" style={{ fontSize: "2.2rem", fontWeight: 700, lineHeight: 1 }}>{initials(selectedPupil.firstName)}</span>
                </div>
              );
            })()}

            <h2 className="ph-display ph-pin-name">{selectedPupil.firstName}</h2>
            <p className="ph-pin-prompt">
              {pinMode === "setup" && "Choose a 4-digit PIN for your account"}
              {pinMode === "setup-confirm" && "Enter your PIN again to confirm"}
              {pinMode === "login" && "Enter your 4-digit PIN"}
            </p>

            {/* PIN dots */}
            <motion.div
              className="ph-pin-dots"
              animate={pinShake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : { x: 0 }}
              transition={{ duration: 0.42 }}
            >
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="ph-pin-dot"
                  style={{
                    background: i < pinDraft.length ? "#fff" : "rgba(255,255,255,0.18)",
                    boxShadow: i < pinDraft.length ? "0 0 14px rgba(255,255,255,0.6)" : "none",
                  }}
                />
              ))}
            </motion.div>

            {pinError && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="ph-pin-error"
              >
                {pinError}
              </motion.p>
            )}

            {/* Keypad */}
            <div className="ph-keypad">
              {PIN_KEYS.map((key, i) => (
                <motion.button
                  key={i}
                  type="button"
                  className={`ph-key ${key === "" ? "ph-key--empty" : ""} ${key === "⌫" ? "ph-key--del" : ""}`}
                  whileTap={reduced || key === "" ? {} : { scale: 0.88 }}
                  onClick={() => key !== "" && handlePinKey(key)}
                  disabled={key === "" || pinBusy}
                  aria-label={key === "⌫" ? "Delete" : key}
                >
                  {key}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── STAGE: HUB ── */}
        {stage === "hub" && selectedPupil && (
          <motion.div
            key="hub"
            variants={stageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="ph-stage ph-hub-stage"
          >
            {/* Header */}
            <div className="ph-hub-header">
              <div className="ph-hub-header__left">
                {profile.companionId !== "none" && (
                  <div className="ph-hub-companion">
                    <CompanionSVG id={profile.companionId} size={52} />
                  </div>
                )}
                <div>
                  <h1 className="ph-display ph-hub-welcome">
                    Hi,{" "}
                    <span className="ph-hub-welcome__name">{selectedPupil.firstName}</span>!
                  </h1>
                  {config.enabled && (
                    <div className="ph-hub-balance">
                      <span className="ph-hub-balance__sym">{currencySymbol}</span>
                      <span className="ph-hub-balance__amt">{balance}</span>
                      <span className="ph-hub-balance__label">{currencyName}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="ph-hub-header__actions">
                <button
                  type="button"
                  className="ph-hub-customise-btn"
                  onClick={() => setShowCustomise(true)}
                  aria-label="Customise your hub"
                >
                  <Paintbrush size={15} aria-hidden />
                  <span>Customise</span>
                </button>
                <button type="button" className="ph-hub-signout" onClick={handleSignOut} aria-label="Sign out">
                  <LogOut size={16} aria-hidden />
                  <span>Switch</span>
                </button>
              </div>
            </div>

            {/* Cards */}
            <div className="ph-hub-grid">
              {visibleCards.map((card, i) => {
                const dest = card.id === "inquiry" && liveSession?.value?.sessionId
                  ? `/inquiry/pupil/${encodeURIComponent(liveSession.value.sessionId)}`
                  : card.path(selectedPupil.id);
                const IconComponent = card.icon;
                return (
                  <motion.button
                    key={card.id}
                    type="button"
                    custom={i}
                    variants={baseVariants}
                    initial="hidden"
                    animate="show"
                    whileHover={reduced ? {} : { scale: 1.04, y: -6 }}
                    whileTap={reduced ? {} : { scale: 0.96 }}
                    className="ph-hub-card"
                    style={{
                      background: card.grad,
                      boxShadow: `0 20px 55px ${card.glow}`,
                    }}
                    onClick={() => setLocation(dest)}
                  >
                    <div className="ph-hub-card__icon">
                      <IconComponent className="ph-hub-card__icon-svg" />
                    </div>
                    <div className="ph-hub-card__copy">
                      <p className="ph-display ph-hub-card__title">{card.title}</p>
                      <p className="ph-hub-card__blurb">{card.blurb}</p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── CUSTOMISE OVERLAY ── */}
      <AnimatePresence>
        {showCustomise && selectedPupil && (
          <CustomisePanel
            key="customise"
            pupilId={selectedPupil.id}
            profile={profile}
            onSave={(saved) => setProfile(saved)}
            onClose={() => setShowCustomise(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
