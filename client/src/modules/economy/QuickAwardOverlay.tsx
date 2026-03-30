import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Lock, Users, X, Zap } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEconomy } from "./context";
import { useHubSettings } from "@/modules/hub-settings/context";
import { getAccount } from "./api";
import { DEFAULT_EARN_PRESETS } from "./types";
import type { EconomyAccount } from "./types";

type Pupil = { id: string; firstName: string; active: boolean };

function usePupils() {
  return useQuery<Pupil[]>({
    queryKey: ["/api/pupils"],
    queryFn: () => fetch("/api/pupils", { credentials: "include" }).then((r) => r.json()),
  });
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

const CONFETTI_CHARS = ["✨","⭐","🎉","💜","🌟","🎊","💛","💚","💙","❤️"];
const CONFETTI_COLORS = ["#7c3aed","#db2777","#059669","#d97706","#2563eb","#dc2626","#f59e0b","#06b6d4"];

export function QuickAwardOverlay() {
  const { config, overlayOpen, closeOverlay, awardCoins, refresh, isEconomyEnabled, manualQuickAwardEnabled } = useEconomy();
  const { schoolName } = useHubSettings();
  const { data: pupils = [] } = usePupils();
  const activePupils = pupils.filter((p) => p.active);
  const canUseQuickAward = isEconomyEnabled && manualQuickAwardEnabled;

  const sym = config.currency.symbol;
  const presets = config.earnPresets ?? DEFAULT_EARN_PRESETS;
  const bankName = `Bank of ${schoolName}`;

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [amount, setAmount] = useState(1);
  const [reason, setReason] = useState(presets[0]?.title ?? "Great work");
  const [customReason, setCustomReason] = useState("");
  const [awarding, setAwarding] = useState(false);
  const [success, setSuccess] = useState(false);
  const [summaryMsg, setSummaryMsg] = useState<string | null>(null);
  const [wholeClass, setWholeClass] = useState(false);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const overlayRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  // Load balances when overlay opens
  useEffect(() => {
    if (!overlayOpen || activePupils.length === 0) return;
    Promise.all(activePupils.map((p) => getAccount(p.id))).then((accs) => {
      const map: Record<string, number> = {};
      accs.forEach((a: EconomyAccount, i) => { map[activePupils[i].id] = a.balance; });
      setBalances(map);
    }).catch(() => {/* non-fatal */});
  }, [overlayOpen, activePupils]);

  useEffect(() => {
    if (overlayOpen && !canUseQuickAward) closeOverlay();
  }, [overlayOpen, canUseQuickAward, closeOverlay]);

  useEffect(() => {
    if (!overlayOpen) return;
    setSelected(new Set());
    setAmount(1);
    setReason(presets[0]?.title ?? "Great work");
    setCustomReason("");
    setSuccess(false);
    setSummaryMsg(null);
    setWholeClass(false);
  }, [overlayOpen]);

  // Whole-class toggle: select/deselect all
  useEffect(() => {
    if (wholeClass) {
      setSelected(new Set(activePupils.map((p) => p.id)));
    } else {
      setSelected(new Set());
    }
  }, [wholeClass]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeOverlay();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [closeOverlay]);

  function toggle(id: string) {
    setWholeClass(false);
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const handleAward = useCallback(async () => {
    if (selected.size === 0) return;
    setAwarding(true);
    const finalReason = customReason.trim() || reason;
    const finalAmount = amount;
    const finalCount = selected.size;
    try {
      await awardCoins({
        pupilIds: Array.from(selected),
        amount: finalAmount,
        reason: { title: finalReason, category: "earn" },
      });
      refresh();
      setSuccess(true);
      const msg = `Awarded +${finalAmount} ${sym} to ${finalCount} pupil${finalCount !== 1 ? "s" : ""} — Ref: "${finalReason}"`;
      setSummaryMsg(msg);
      setTimeout(() => {
        setSuccess(false);
        setSummaryMsg(null);
        closeOverlay();
      }, 2000);
    } finally {
      setAwarding(false);
    }
  }, [selected, amount, reason, customReason, sym, awardCoins, closeOverlay, refresh]);

  return (
    <>
      {/* Summary toast (shown outside overlay so it persists briefly) */}
      <AnimatePresence>
        {summaryMsg && (
          <motion.div
            key="qa-toast"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{
              position:"fixed",top:80,left:"50%",transform:"translateX(-50%)",
              zIndex:1000,padding:"12px 24px",borderRadius:12,
              background:"#059669",color:"#fff",fontSize:14,fontWeight:700,
              boxShadow:"0 8px 32px rgba(0,0,0,0.3)",fontFamily:"'Inter',sans-serif",
              maxWidth:"92vw",textAlign:"center",whiteSpace:"pre-wrap",
            }}>
            <Check size={15} style={{ marginRight:6,display:"inline-block",verticalAlign:"middle" }} />
            {summaryMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {overlayOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="qa-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeOverlay}
              style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:990,backdropFilter:"blur(3px)" }}
            />

            {/* Panel */}
            <motion.div
              key="qa-panel"
              ref={overlayRef}
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type:"spring",stiffness:340,damping:30 }}
              style={{
                position:"fixed",bottom:0,left:0,right:0,zIndex:991,
                background:"#ffffff",
                borderRadius:"20px 20px 0 0",
                boxShadow:"0 -8px 48px rgba(0,0,0,0.2)",
                maxHeight:"85vh",overflow:"auto",
                fontFamily:"'Inter',system-ui,sans-serif",
              }}
            >
              {/* Rainbow top stripe */}
              <div style={{
                height:4,
                borderRadius:"20px 20px 0 0",
                background:"linear-gradient(90deg,#7c3aed,#6366f1,#0891b2,#059669,#d97706,#db2777,#7c3aed)",
                backgroundSize:"280% 100%",
                animation:"qaStripe 6s linear infinite",
              }} />

              <style>{`
                @keyframes qaStripe { 0%{background-position:0% 50%} 100%{background-position:300% 50%} }
                @keyframes qaConfettiFall {
                  0%  { transform: translateY(0) rotate(0deg) scale(1); opacity:1; }
                  80% { opacity: 0.8; }
                  100%{ transform: translateY(-160px) rotate(520deg) scale(0.7); opacity:0; }
                }
                .qa-pupil-pill { display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:8px;border:1.5px solid;cursor:pointer;font-size:13px;font-weight:600;transition:all 0.13s;font-family:'Inter',sans-serif; }
                .qa-denom { padding:8px 14px;border-radius:8px;border:2px solid;font-size:14px;font-weight:700;cursor:pointer;transition:all 0.13s;font-family:'Inter',sans-serif; }
                .qa-reason { padding:6px 13px;border-radius:7px;border:1.5px solid;font-size:13px;font-weight:600;cursor:pointer;transition:all 0.13s;font-family:'Inter',sans-serif; }
                .qa-field-label { display:block;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.07em;margin-bottom:7px; }
                .qa-text-input { padding:9px 13px;border-radius:8px;border:1.5px solid #e5e7eb;font-family:'Inter',sans-serif;font-size:14px;color:#0f2d5c;width:100%;box-sizing:border-box;transition:border-color 0.15s; }
                .qa-text-input:focus { outline:none;border-color:#7c3aed; }
                .qa-bal-badge { display:inline-block;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:700;background:#f1f5f9;color:#7c3aed;margin-left:4px; }
              `}</style>

              <div style={{ padding:"20px 24px 32px", position:"relative", overflow:"hidden" }}>
                {/* Confetti burst on success */}
                {success && !reduceMotion && (
                  <div style={{ position:"absolute",inset:0,pointerEvents:"none",overflow:"hidden" }} aria-hidden>
                    {[...Array(30)].map((_, i) => (
                      <span
                        key={i}
                        style={{
                          position:"absolute",
                          left:`${(i * 37 + 5) % 96}%`,
                          bottom:`${(i * 13) % 30}%`,
                          fontSize:14 + (i % 6) * 2,
                          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                          animation:`qaConfettiFall ${0.7 + (i % 5) * 0.18}s ease-out forwards`,
                          animationDelay:`${i * 0.025}s`,
                          zIndex:2,
                        }}
                      >
                        {CONFETTI_CHARS[i % CONFETTI_CHARS.length]}
                      </span>
                    ))}
                  </div>
                )}

                {/* Header */}
                <div style={{ display:"flex",alignItems:"center",gap:12,marginBottom:18 }}>
                  <BankCrest size={24} colour="#0f2d5c" />
                  <div>
                    <div style={{ fontSize:16,fontWeight:700,color:"#0f2d5c",lineHeight:1.1,fontFamily:"'Inter',sans-serif" }}>{bankName}</div>
                    <div style={{ fontSize:11,fontWeight:600,color:"#94a3b8",textTransform:"uppercase",letterSpacing:"0.06em" }}>Issue Currency</div>
                  </div>
                  <button onClick={closeOverlay}
                    style={{ marginLeft:"auto",width:34,height:34,borderRadius:8,border:"1.5px solid #e5e7eb",background:"#f8fafc",color:"#94a3b8",cursor:"pointer",display:"inline-flex",alignItems:"center",justifyContent:"center" }}>
                    <X size={15} />
                  </button>
                </div>

                {/* Whole-class toggle */}
                <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:14,padding:"10px 14px",borderRadius:10,background:"#f8fafc",border:"1.5px solid #e5e7eb" }}>
                  <Users size={15} color="#7c3aed" />
                  <span style={{ fontSize:14,fontWeight:600,color:"#374151",flex:1 }}>Whole class bonus</span>
                  <label style={{ display:"flex",alignItems:"center",gap:8,cursor:"pointer" }}>
                    <div
                      onClick={() => setWholeClass((v) => !v)}
                      style={{
                        width:44,height:24,borderRadius:999,
                        background: wholeClass ? "#7c3aed" : "#e5e7eb",
                        position:"relative",cursor:"pointer",transition:"background 0.2s",
                        flexShrink:0,
                      }}>
                      <div style={{
                        position:"absolute",top:3,left: wholeClass ? 22 : 3,
                        width:18,height:18,borderRadius:"50%",background:"#fff",
                        boxShadow:"0 1px 4px rgba(0,0,0,0.2)",transition:"left 0.2s",
                      }} />
                    </div>
                    <span style={{ fontSize:13,fontWeight:600,color: wholeClass?"#7c3aed":"#94a3b8" }}>
                      {wholeClass ? "All selected" : "Off"}
                    </span>
                  </label>
                  {wholeClass && (
                    <button onClick={() => void (async () => {
                      setAwarding(true);
                      const finalReason = customReason.trim() || reason;
                      try {
                        await awardCoins({ pupilIds: activePupils.map((p)=>p.id), amount, reason: { title: finalReason, category:"earn" } });
                        refresh();
                        setSuccess(true);
                        setSummaryMsg(`+${amount} ${sym} awarded to all ${activePupils.length} pupils — Ref: "${finalReason}"`);
                        setTimeout(()=>{ setSuccess(false); setSummaryMsg(null); closeOverlay(); }, 2000);
                      } finally { setAwarding(false); }
                    })()}
                      style={{ padding:"6px 14px",borderRadius:8,border:"none",background:"linear-gradient(90deg,#7c3aed,#db2777)",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",display:"inline-flex",alignItems:"center",gap:5 }}>
                      <Zap size={12} /> Award all
                    </button>
                  )}
                </div>

                {/* Account Holders with balance badges */}
                <label className="qa-field-label">Account Holders</label>
                <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginBottom:18 }}>
                  {activePupils.map((p) => {
                    const bal = balances[p.id];
                    return (
                      <button key={p.id} className="qa-pupil-pill"
                        onClick={() => toggle(p.id)}
                        style={{
                          borderColor: selected.has(p.id) ? "#7c3aed" : "#e5e7eb",
                          background: selected.has(p.id) ? "rgba(124,58,237,0.08)" : "#f8fafc",
                          color: selected.has(p.id) ? "#7c3aed" : "#374151",
                        }}>
                        {selected.has(p.id) && <Check size={11} />}
                        {p.firstName}
                        {bal != null && <span className="qa-bal-badge">{bal} {sym}</span>}
                      </button>
                    );
                  })}
                  <button onClick={() => { setWholeClass(false); setSelected(new Set(activePupils.map((p) => p.id))); }}
                    style={{ padding:"7px 14px",borderRadius:8,border:"1.5px solid #e5e7eb",background:"transparent",color:"#94a3b8",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"'Inter',sans-serif" }}>
                    Select All
                  </button>
                  <button onClick={() => { setWholeClass(false); setSelected(new Set()); }}
                    style={{ padding:"7px 14px",borderRadius:8,border:"1.5px solid #e5e7eb",background:"transparent",color:"#94a3b8",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"'Inter',sans-serif" }}>
                    Clear
                  </button>
                </div>

                {/* Amount */}
                <label className="qa-field-label">Transaction Amount</label>
                <div style={{ display:"flex",gap:8,marginBottom:6,flexWrap:"wrap" }}>
                  {[1,2,5,10,20].map((n) => (
                    <button key={n} className="qa-denom" onClick={() => setAmount(n)}
                      style={{
                        borderColor: amount === n ? "#7c3aed" : "#e5e7eb",
                        background: amount === n ? "#7c3aed" : "#fff",
                        color: amount === n ? "#fff" : "#374151",
                      }}>
                      +{n} {sym}
                    </button>
                  ))}
                  <input type="number" min={1} value={amount}
                    onChange={(e) => setAmount(Math.max(1, Number(e.target.value)))}
                    style={{ width:82,padding:"8px 10px",borderRadius:8,border:"1.5px solid #e5e7eb",fontFamily:"'Inter',sans-serif",fontSize:14,color:"#0f2d5c" }} />
                </div>

                {/* Reference */}
                <label className="qa-field-label" style={{ marginTop:14 }}>Reference</label>
                <div style={{ display:"flex",flexWrap:"wrap",gap:8,marginBottom:10 }}>
                  {presets.map((pr) => (
                    <button key={pr.title} className="qa-reason"
                      onClick={() => { setReason(pr.title); setAmount(pr.amount); setCustomReason(""); }}
                      style={{
                        borderColor: reason === pr.title && !customReason ? "#7c3aed" : "#e5e7eb",
                        background: reason === pr.title && !customReason ? "rgba(124,58,237,0.06)" : "#f8fafc",
                        color: reason === pr.title && !customReason ? "#7c3aed" : "#374151",
                      }}>
                      {pr.title}
                    </button>
                  ))}
                </div>
                <input className="qa-text-input" placeholder="Or enter a custom reference..."
                  value={customReason} onChange={(e) => setCustomReason(e.target.value)}
                  style={{ marginBottom:18 }} />

                {/* Authorise button */}
                <button
                  disabled={selected.size === 0 || awarding}
                  onClick={handleAward}
                  style={{
                    width:"100%",
                    padding:"15px",
                    borderRadius:12,
                    border:"none",
                    background: success ? "#059669" : selected.size === 0 ? "#e5e7eb" : "#0f2d5c",
                    color: selected.size === 0 ? "#94a3b8" : "#fff",
                    fontSize:16,
                    fontWeight:700,
                    cursor: selected.size === 0 || awarding ? "not-allowed" : "pointer",
                    transition:"all 0.2s",
                    display:"flex",
                    alignItems:"center",
                    justifyContent:"center",
                    gap:8,
                    fontFamily:"'Inter',sans-serif",
                    letterSpacing:"0.01em",
                  }}>
                  {success
                    ? <><Check size={17} /> Transfer Authorised!</>
                    : awarding
                      ? "Processing..."
                      : <><Lock size={15} /> Authorise Transfer of +{amount} {sym} to {selected.size || "?"} account{selected.size !== 1 ? "s" : ""}</>}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
