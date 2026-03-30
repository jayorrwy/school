/**
 * LegacyModules — verbatim extraction of the 4 complex interactive modules
 * from the original numeracy.tsx. Inline styles are preserved intentionally;
 * these modules are complex interactive tools and will be migrated incrementally.
 *
 * Exports: ArraysModule, FractionsLabModule, TimeLabModule, CalendarModule
 */

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MARKERS, TERM_RANGES, QUESTIONS_2026 } from "@/content/calendarQuestions2026";
import type { Marker } from "@/content/calendarQuestions2026";
import type { Level } from "../types";
import { pickFrom, shuffleArr } from "../data/dailyStarterSets";

// ---------------------------------------------------------------------------
// Shared theme tokens (kept local — not exported)
// ---------------------------------------------------------------------------

const T = {
  bg: "#f0f4f8", surface: "#fff", border: "#d4dae3", accent: "#4f46e5",
  text: "#1e2a3a", muted: "#6b7a95", green: "#16a34a", red: "#dc2626",
  blue: "#0284c7", amber: "#d97706", purple: "#7c3aed", teal: "#0d9488",
  rose: "#e11d48",
};

const WALL_COLS = ["#4f46e5","#e11d48","#d97706","#16a34a","#0284c7","#7c3aed","#ea580c","#0d9488"];

function Btn({ children, onClick, color = T.accent, outline = false, sm = false, disabled = false }: { children: React.ReactNode; onClick?: () => void; color?: string; outline?: boolean; sm?: boolean; disabled?: boolean }) {
  const bg = outline ? "transparent" : (disabled ? "#ccc" : color);
  const textCol = outline ? color : (color === T.amber || color === "#fde68a" ? "#000" : "#fff");
  return (
    <button onClick={onClick} disabled={disabled} style={{ background: bg, color: textCol, border: `2px solid ${disabled ? "#ccc" : color}`, borderRadius: 50, padding: sm ? "5px 14px" : "12px 28px", fontFamily: "'Fredoka One',cursive", fontWeight: 900, fontSize: sm ? ".82rem" : "1.1rem", cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? .5 : 1, transition: "transform .15s" }}
      onMouseEnter={e => { if (!disabled) (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.04)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)"; }}>
      {children}
    </button>
  );
}

function PillTab({ label, active, onClick, color }: { label: string; active: boolean; onClick: () => void; color?: string }) {
  const c = color || T.accent;
  return (
    <button onClick={onClick} style={{ padding: "6px 16px", borderRadius: 50, border: `2px solid ${active ? c : T.border}`, background: active ? c : "transparent", color: active ? "#fff" : T.muted, fontFamily: "'Fredoka One',cursive", fontWeight: 900, fontSize: ".85rem", cursor: "pointer", transition: "all .2s" }}>{label}</button>
  );
}

// ---------------------------------------------------------------------------
// MODULE — ARRAYS + INVERSE
// ---------------------------------------------------------------------------

export function ArraysModule({ level }: { level: Level }) {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(4);
  const [flipped, setFlipped] = useState(false);
  const [showInverse, setShowInverse] = useState(false);
  const [divMode, setDivMode] = useState<"sharing"|"grouping">("sharing");

  const r = flipped ? cols : rows, c = flipped ? rows : cols;
  const total = r * c;

  const DotGrid = ({ rs, cs, groupColors }: { rs: number; cs: number; groupColors?: string[] }) => (
    <svg width={cs * 36} height={rs * 36} viewBox={`0 0 ${cs * 36} ${rs * 36}`} style={{ display: "block", maxWidth: "100%", maxHeight: 320 }}>
      {Array.from({ length: rs }, (_, ri) =>
        Array.from({ length: cs }, (_, ci) => {
          const groupIdx = groupColors ? Math.floor(ri * cs / (rs * cs / groupColors.length)) : 0;
          const fill = groupColors ? groupColors[groupIdx % groupColors.length] : T.accent;
          return <circle key={`${ri}-${ci}`} cx={ci * 36 + 18} cy={ri * 36 + 18} r={13} fill={fill} opacity={0.85} />;
        })
      )}
    </svg>
  );

  const GROUP_COLORS = ["#818cf8","#f472b6","#34d399","#fbbf24","#60a5fa","#a78bfa","#fb923c","#2dd4bf"];
  const sharingColors = Array.from({ length: total }, (_, i) => GROUP_COLORS[i % r]);
  const repeatAddition = Array(r).fill(c).join(" + ") + ` = ${total}`;
  const facts = [`${r} × ${c} = ${total}`, `${c} × ${r} = ${total}`, `${total} ÷ ${r} = ${c}`, `${total} ÷ ${c} = ${r}`];

  return (
    <div style={{ display: "flex", gap: 16, height: "100%", padding: "12px 20px" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, width: 200, flexShrink: 0 }}>
        {[["Rows", rows, setRows], ["Cols", cols, setCols]].map(([label, val, setter]: any) => (
          <div key={label} style={{ background: T.surface, borderRadius: 14, border: `2px solid ${T.border}`, padding: "10px 14px" }}>
            <div style={{ fontFamily: "'Fredoka One',cursive", fontWeight: 900, fontSize: ".85rem", color: T.muted, marginBottom: 6 }}>{label}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button onClick={() => setter((v: number) => Math.max(1, v - 1))} style={{ width: 32, height: 32, borderRadius: "50%", border: `2px solid ${T.border}`, background: T.bg, fontWeight: 900, fontSize: "1.1rem", cursor: "pointer" }}>−</button>
              <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.8rem", color: T.accent, minWidth: 36, textAlign: "center" }}>{val}</span>
              <button onClick={() => setter((v: number) => Math.min(12, v + 1))} style={{ width: 32, height: 32, borderRadius: "50%", border: `2px solid ${T.border}`, background: T.bg, fontWeight: 900, fontSize: "1.1rem", cursor: "pointer" }}>+</button>
            </div>
          </div>
        ))}
        <Btn onClick={() => setFlipped(f => !f)} outline color={T.accent} sm>⇄ Commutative</Btn>
        <Btn onClick={() => setShowInverse(s => !s)} outline color={T.purple} sm>{showInverse ? "Hide" : "Show"} Fact Family</Btn>
        <div style={{ display: "flex", gap: 6 }}>
          <PillTab label="Sharing" active={divMode === "sharing"} onClick={() => setDivMode("sharing")} color={T.teal} />
          <PillTab label="Grouping" active={divMode === "grouping"} onClick={() => setDivMode("grouping")} color={T.teal} />
        </div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12, alignItems: "center", overflowY: "auto", minHeight: 0 }}>
        <div style={{ background: T.surface, borderRadius: 20, border: `2px solid ${T.border}`, padding: "20px", display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          <DotGrid rs={r} cs={c} />
          <div style={{ textAlign: "center" }}>
            <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "2rem", color: T.accent, margin: 0 }}>{r} × {c} = {total}</p>
            <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: T.muted, fontSize: ".9rem", margin: 0 }}>{repeatAddition}</p>
          </div>
        </div>

        {showInverse && (
          <div style={{ background: `${T.purple}08`, border: `2px solid ${T.purple}30`, borderRadius: 16, padding: "14px 20px", width: "100%", maxWidth: 500 }}>
            <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, color: T.purple, margin: "0 0 10px", fontSize: ".85rem", textTransform: "uppercase", letterSpacing: 1 }}>Fact Family</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {facts.map(f => (
                <div key={f} style={{ background: T.surface, borderRadius: 12, border: `2px solid ${T.purple}30`, padding: "12px", textAlign: "center" }}>
                  <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.4rem", color: T.purple }}>{f}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ background: T.surface, borderRadius: 16, border: `2px solid ${T.teal}30`, padding: "14px 20px", width: "100%", maxWidth: 500 }}>
          <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, color: T.teal, margin: "0 0 8px", fontSize: ".85rem", textTransform: "uppercase" }}>
            {divMode === "sharing" ? `Sharing: ${total} shared between ${r} groups` : `Grouping: How many groups of ${c} in ${total}?`}
          </p>
          <DotGrid rs={divMode === "sharing" ? 1 : c} cs={divMode === "sharing" ? total : r} groupColors={GROUP_COLORS.slice(0, r)} />
          <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: T.teal, margin: "8px 0 0", textAlign: "center" }}>
            {divMode === "sharing" ? `${total} ÷ ${r} = ${c}` : `${total} ÷ ${c} = ${r}`}
          </p>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// MODULE — FRACTIONS LAB
// ---------------------------------------------------------------------------

const WALL_ROWS = [
  { n: 1, d: 1, label: "1 whole" },
  { n: 1, d: 2, label: "½" },
  { n: 1, d: 3, label: "⅓" },
  { n: 1, d: 4, label: "¼" },
  { n: 1, d: 5, label: "⅕" },
  { n: 1, d: 6, label: "⅙" },
  { n: 1, d: 8, label: "⅛" },
  { n: 1, d: 10, label: "1/10" },
];

function FractionWall({ level }: { level: Level }) {
  const [selected, setSelected] = useState<{ row: number; piece: number } | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showEquiv, setShowEquiv] = useState(false);
  const [challenge, setChallenge] = useState<{ n: number; d: number } | null>(null);
  const [challengeResult, setChallengeResult] = useState<"correct"|"wrong"|null>(null);

  const W = 600, H = 380, PIECE_H = 40, PAD = 4;

  function newChallenge() {
    const r = WALL_ROWS[Math.floor(Math.random() * (WALL_ROWS.length - 1)) + 1];
    const n = Math.floor(Math.random() * r.d) + 1;
    setChallenge({ n, d: r.d }); setChallengeResult(null); setSelected(null);
  }
  function handleClick(rowIdx: number, pieceIdx: number) {
    setSelected({ row: rowIdx, piece: pieceIdx });
    if (challenge) {
      const row = WALL_ROWS[rowIdx];
      if (row.d === challenge.d && pieceIdx + 1 === challenge.n) { setChallengeResult("correct"); }
      else { setChallengeResult("wrong"); }
    }
  }

  const selectedFrac = selected ? WALL_ROWS[selected.row] : null;
  const equivX = selected ? (selected.piece + 1) / WALL_ROWS[selected.row].d * W : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", padding: "10px 20px", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <PillTab label="Show Labels" active={showLabels} onClick={() => setShowLabels(s => !s)} color={T.accent} />
        <PillTab label="Show Equivalences" active={showEquiv} onClick={() => setShowEquiv(s => !s)} color={T.teal} />
        <Btn sm onClick={newChallenge} color={T.purple}>🎯 Challenge!</Btn>
        {challenge && <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "1rem", color: challengeResult === "correct" ? T.green : challengeResult === "wrong" ? T.red : T.purple }}>
          {challengeResult === "correct" ? "✅ Correct!" : challengeResult === "wrong" ? "❌ Try again!" : `Find ${challenge.n}/${challenge.d} — tap the right piece!`}
        </span>}
      </div>
      <div style={{ flex: 1, display: "flex", gap: 12, minHeight: 0 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ flex: 1, height: "100%", maxHeight: 380, border: `2px solid ${T.border}`, borderRadius: 14, background: T.surface }}>
          {WALL_ROWS.map((row, ri) => {
            const y = ri * (PIECE_H + PAD);
            const pieceW = (W - PAD) / row.d - PAD / row.d;
            return Array.from({ length: row.d }, (_, pi) => {
              const x = pi * (W / row.d) + PAD / 2;
              const isSelected = selected?.row === ri && selected?.piece === pi;
              const fill = WALL_COLS[ri % WALL_COLS.length];
              const isEquivHighlight = showEquiv && equivX !== null && equivX >= x && equivX <= x + W / row.d;
              return (
                <g key={`${ri}-${pi}`} onClick={() => handleClick(ri, pi)} style={{ cursor: "pointer" }}>
                  <rect x={x} y={y} width={W / row.d - PAD / row.d} height={PIECE_H - 2} rx={4} fill={fill} opacity={isEquivHighlight ? 1 : 0.7} stroke={isSelected ? "#fff" : "transparent"} strokeWidth={isSelected ? 3 : 0} />
                  {showLabels && pi === 0 && row.d > 1 && (
                    <text x={x + 8} y={y + PIECE_H / 2 + 5} fill="#fff" fontSize={11} fontFamily="Nunito" fontWeight={700}>{row.label}</text>
                  )}
                  {showLabels && row.d === 1 && (
                    <text x={W / 2} y={y + PIECE_H / 2 + 5} textAnchor="middle" fill="#fff" fontSize={13} fontFamily="Nunito" fontWeight={900}>whole</text>
                  )}
                </g>
              );
            });
          })}
          {showEquiv && equivX !== null && (
            <line x1={equivX} y1={0} x2={equivX} y2={H} stroke="rgba(0,0,0,0.6)" strokeWidth={2} strokeDasharray="4 3" />
          )}
        </svg>
        <div style={{ width: 180, background: T.surface, border: `2px solid ${T.border}`, borderRadius: 14, padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
          {selectedFrac ? (
            <>
              <div style={{ fontFamily: "'Fredoka One',cursive", fontSize: "2.5rem", color: WALL_COLS[selected!.row % WALL_COLS.length], textAlign: "center" }}>{selectedFrac.label}</div>
              <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: ".85rem", color: T.muted, textAlign: "center" }}>
                {selected!.piece + 1} out of {selectedFrac.d} equal part{selectedFrac.d !== 1 ? "s" : ""}
              </div>
              <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: ".9rem", color: T.text, textAlign: "center", marginTop: 4 }}>
                = {selected!.piece + 1}/{selectedFrac.d}
              </div>
            </>
          ) : (
            <p style={{ fontFamily: "Nunito,sans-serif", color: T.muted, fontSize: ".85rem", textAlign: "center", marginTop: 20 }}>Tap a fraction piece to see its value</p>
          )}
        </div>
      </div>
    </div>
  );
}

function FractionPizzas({ level }: { level: Level }) {
  const DENOMS = [2, 3, 4, 6, 8];
  const [den, setDen] = useState(4);
  const [mode, setMode] = useState<"shade"|"read">("shade");
  const [target, setTarget] = useState(1);
  const [shaded, setShaded] = useState<Set<number>>(new Set());
  const [preShaded, setPreShaded] = useState<Set<number>>(new Set());
  const [answered, setAnswered] = useState<"correct"|"wrong"|null>(null);
  const [opts, setOpts] = useState<string[]>([]);
  const [showSentence, setShowSentence] = useState(false);

  function newShadeQ() {
    const t = Math.floor(Math.random() * den) + 1;
    setTarget(t); setShaded(new Set()); setAnswered(null);
  }
  function newReadQ(d = den) {
    const t = Math.floor(Math.random() * d) + 1;
    const ps = new Set<number>();
    const indices = shuffleArr(Array.from({ length: d }, (_, i) => i));
    for (let i = 0; i < t; i++) ps.add(indices[i]);
    setPreShaded(ps); setTarget(t);
    const correct = `${t}/${d}`;
    const wrong = shuffleArr(DENOMS.flatMap(dd => Array.from({length:dd},(_,i) => `${i+1}/${dd}`)).filter(s => s !== correct)).slice(0,3);
    setOpts(shuffleArr([correct, ...wrong])); setAnswered(null);
  }

  useEffect(() => { if (mode === "shade") newShadeQ(); else newReadQ(); }, [den, mode]);

  const CX = 100, CY = 100, R = 85;
  function slicePath(i: number, total: number) {
    const startAngle = (i / total) * 2 * Math.PI - Math.PI / 2;
    const endAngle = ((i + 1) / total) * 2 * Math.PI - Math.PI / 2;
    const x1 = CX + R * Math.cos(startAngle), y1 = CY + R * Math.sin(startAngle);
    const x2 = CX + R * Math.cos(endAngle), y2 = CY + R * Math.sin(endAngle);
    const large = 1 / total > 0.5 ? 1 : 0;
    return total === 1 ? `M ${CX} ${CY} m ${-R} 0 a ${R} ${R} 0 1 0 ${2*R} 0 a ${R} ${R} 0 1 0 ${-2*R} 0` :
      `M ${CX} ${CY} L ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} Z`;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", padding: "10px 20px", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <PillTab label="Shade the Fraction" active={mode === "shade"} onClick={() => setMode("shade")} color={T.rose} />
        <PillTab label="Read the Pizza" active={mode === "read"} onClick={() => setMode("read")} color={T.blue} />
        <div style={{ display: "flex", gap: 6 }}>
          {DENOMS.map(d => <PillTab key={d} label={`/${d}`} active={den === d} onClick={() => setDen(d)} color={T.teal} />)}
        </div>
        <PillTab label="Fraction sentence" active={showSentence} onClick={() => setShowSentence(s => !s)} color={T.amber} />
      </div>
      <div style={{ display: "flex", gap: 20, flex: 1, alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
          {mode === "shade" && (
            <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.6rem", color: T.rose, margin: 0, textAlign: "center" }}>Shade {target}/{den}</p>
          )}
          <svg width={200} height={200} viewBox="0 0 200 200">
            <circle cx={CX} cy={CY} r={R} fill="#f3f4f6" stroke={T.border} strokeWidth={2} />
            {Array.from({ length: den }, (_, i) => {
              const isShaded = mode === "shade" ? shaded.has(i) : preShaded.has(i);
              return (
                <path key={i} d={slicePath(i, den)} fill={isShaded ? T.rose : "#f3f4f6"} stroke={T.border} strokeWidth={1.5}
                  onClick={() => { if (mode === "shade") setShaded(s => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; }); }}
                  style={{ cursor: mode === "shade" ? "pointer" : "default", opacity: isShaded ? 0.85 : 0.5 }} />
              );
            })}
            <circle cx={CX} cy={CY} r={3} fill={T.text} />
          </svg>
          {showSentence && (
            <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, color: T.muted, margin: 0, fontSize: ".9rem", textAlign: "center" }}>
              {mode === "shade" ? `${target} out of ${den} equal slices = ${target}/${den}` : `${preShaded.size} out of ${den} equal slices = ${preShaded.size}/${den}`}
            </p>
          )}
        </div>
        {mode === "shade" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Btn onClick={() => { if (shaded.size === target) setAnswered("correct"); else setAnswered("wrong"); }} color={T.rose}>Check ✓</Btn>
            <Btn onClick={newShadeQ} sm outline color={T.rose}>New Question</Btn>
            {answered && <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, color: answered === "correct" ? T.green : T.red, fontSize: "1.1rem" }}>
              {answered === "correct" ? "✅ Correct!" : `❌ You need ${target} slices!`}
            </div>}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, color: T.text, margin: 0 }}>What fraction is shaded?</p>
            {opts.map(o => (
              <button key={o} onClick={() => { if (!answered) setAnswered(o === `${target}/${den}` ? "correct" : "wrong"); }}
                style={{ padding: "10px 20px", borderRadius: 12, border: `2px solid ${T.border}`, background: T.surface, fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "1rem", cursor: "pointer" }}>
                {o}
              </button>
            ))}
            <Btn onClick={() => newReadQ()} sm outline color={T.blue}>New Question</Btn>
            {answered && <div style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, color: answered === "correct" ? T.green : T.red }}>
              {answered === "correct" ? "✅ Correct!" : `❌ The answer is ${target}/${den}!`}
            </div>}
          </div>
        )}
      </div>
    </div>
  );
}

const FRACS_OF_QTY = [
  { frac: "½", num: 1, den: 2 }, { frac: "¼", num: 1, den: 4 }, { frac: "¾", num: 3, den: 4 },
  { frac: "⅓", num: 1, den: 3 }, { frac: "⅔", num: 2, den: 3 },
];

function FractionsOfQuantity({ level }: { level: Level }) {
  const [qty, setQty] = useState(12);
  const [fracIdx, setFracIdx] = useState(0);
  const [showCalc, setShowCalc] = useState(false);
  const frac = FRACS_OF_QTY[fracIdx];
  const answer = Math.round(qty / frac.den * frac.num);
  const problems = ["sweets","stickers","children","apples","books","pencils"];
  const problem = pickFrom(problems);
  const groupSize = qty / frac.den;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", padding: "10px 20px", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {FRACS_OF_QTY.map((f, i) => <PillTab key={i} label={f.frac} active={fracIdx === i} onClick={() => { setFracIdx(i); setShowCalc(false); }} color={T.teal} />)}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
          <button onClick={() => setQty(q => Math.max(4, q - 4))} style={{ width: 30, height: 30, borderRadius: "50%", border: `2px solid ${T.border}`, background: T.bg, fontWeight: 900, cursor: "pointer" }}>−</button>
          <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: T.accent, minWidth: 40, textAlign: "center" }}>{qty}</span>
          <button onClick={() => setQty(q => Math.min(60, q + 4))} style={{ width: 30, height: 30, borderRadius: "50%", border: `2px solid ${T.border}`, background: T.bg, fontWeight: 900, cursor: "pointer" }}>+</button>
          <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: T.muted, fontSize: ".9rem" }}>items</span>
        </div>
      </div>
      <div style={{ display: "flex", gap: 16, flex: 1, minHeight: 0 }}>
        <div style={{ flex: 1, background: T.surface, borderRadius: 16, border: `2px solid ${T.border}`, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
          <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: "1rem", color: T.text, margin: 0 }}>
            There are <strong style={{ color: T.accent }}>{qty}</strong> {problem}. <strong style={{ color: T.teal }}>{frac.frac}</strong> of them are blue. How many are blue?
          </p>
          {level === "support" && (
            <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: ".85rem", color: T.muted, margin: 0, fontStyle: "italic" }}>
              Hint: Divide {qty} into {frac.den} equal groups. Each group has {Math.round(groupSize)} {problem}.
            </p>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, flex: 1, alignContent: "flex-start" }}>
            {Array.from({ length: frac.den }, (_, g) => (
              <div key={g} style={{ display: "flex", flexWrap: "wrap", gap: 4, background: g < frac.num ? `${T.teal}15` : `${T.muted}10`, border: `2px solid ${g < frac.num ? T.teal : T.border}`, borderRadius: 10, padding: 6 }}>
                {Array.from({ length: Math.round(groupSize) }, (_, d) => (
                  <div key={d} style={{ width: 20, height: 20, borderRadius: "50%", background: g < frac.num ? T.teal : T.border }} />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div style={{ width: 200, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ background: T.surface, borderRadius: 14, border: `2px solid ${T.teal}30`, padding: 16 }}>
            <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "3rem", color: T.teal, margin: 0, textAlign: "center" }}>{frac.frac} of {qty}</p>
          </div>
          <Btn onClick={() => setShowCalc(s => !s)} color={T.teal}>{showCalc ? "Hide" : "Show"} Calculation</Btn>
          {showCalc && (
            <div style={{ background: `${T.teal}10`, border: `2px solid ${T.teal}30`, borderRadius: 12, padding: 12 }}>
              <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".9rem", color: T.text, margin: 0 }}>
                Step 1: {qty} ÷ {frac.den} = {Math.round(groupSize)}<br />
                {frac.num > 1 && <>Step 2: {Math.round(groupSize)} × {frac.num} = {answer}<br /></>}
                Answer: <strong style={{ color: T.teal, fontSize: "1.2rem" }}>{answer}</strong>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function FractionsLabModule({ level }: { level: Level }) {
  const [tab, setTab] = useState<"wall"|"pizza"|"qty">("wall");
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 0 }}>
      <div style={{ display: "flex", gap: 8, padding: "8px 20px", borderBottom: `2px solid ${T.border}`, background: T.bg, flexShrink: 0 }}>
        <PillTab label="🧱 Fraction Wall" active={tab === "wall"} onClick={() => setTab("wall")} color={T.accent} />
        <PillTab label="🍕 Fraction Pizzas" active={tab === "pizza"} onClick={() => setTab("pizza")} color={T.rose} />
        <PillTab label="🔵 Fractions of Qty" active={tab === "qty"} onClick={() => setTab("qty")} color={T.teal} />
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        {tab === "wall" && <FractionWall level={level} />}
        {tab === "pizza" && <FractionPizzas level={level} />}
        {tab === "qty" && <FractionsOfQuantity level={level} />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// MODULE — TIME LAB
// ---------------------------------------------------------------------------

function AnalogClock({ hours, minutes, size = 340, showOverlay = true, showDigital = false }: { hours: number; minutes: number; size?: number; showOverlay?: boolean; showDigital?: boolean }) {
  const cx = size / 2, cy = size / 2, r = size / 2 - 12;
  const toRad = (a: number) => a * Math.PI / 180;
  const hAngle = ((hours % 12) + minutes / 60) * 30 - 90;
  const mAngle = minutes * 6 - 90;
  const hx = cx + Math.cos(toRad(hAngle)) * r * 0.52, hy = cy + Math.sin(toRad(hAngle)) * r * 0.52;
  const mx = cx + Math.cos(toRad(mAngle)) * r * 0.78, my = cy + Math.sin(toRad(mAngle)) * r * 0.78;

  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = toRad(i * 6 - 90);
    const isMajor = i % 5 === 0;
    const ri = isMajor ? r - 14 : r - 7;
    return <line key={i} x1={cx + Math.cos(a) * ri} y1={cy + Math.sin(a) * ri} x2={cx + Math.cos(a) * (r - 2)} y2={cy + Math.sin(a) * (r - 2)} stroke={isMajor ? "#3b4a6b" : "#9baabf"} strokeWidth={isMajor ? 3 : 1} />;
  });

  const nums = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1; const a = toRad(n * 30 - 90);
    const nr = r - 28;
    return <text key={n} x={cx + Math.cos(a) * nr} y={cy + Math.sin(a) * nr + 6} textAnchor="middle" fill="#1e2a3a" fontSize={size < 250 ? 14 : 20} fontFamily="'Fredoka One',cursive" fontWeight={700}>{n}</text>;
  });

  const minLabels = [5,10,15,20,25,30,35,40,45,50,55].map(m => {
    const a = toRad(m * 6 - 90);
    const lr = r - 50;
    return <text key={m} x={cx + Math.cos(a) * lr} y={cy + Math.sin(a) * lr + 4} textAnchor="middle" fill="#9baabf" fontSize={11} fontFamily="Nunito" fontWeight={700}>{m}</text>;
  });

  const quarterLabels = [
    { m: 3, label: "quarter\npast", x: cx + r * 0.85, y: cy },
    { m: 9, label: "quarter\nto", x: cx - r * 0.85, y: cy },
    { m: 6, label: "half\npast", x: cx, y: cy + r * 0.88 },
    { m: 12, label: "o'clock", x: cx, y: cy - r * 0.88 },
  ];

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block" }}>
        {showOverlay && <>
          <path d={`M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} Z`} fill="#dcfce7" opacity={0.55} />
          <path d={`M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} Z`} fill="#e0f2fe" opacity={0.55} />
        </>}
        <circle cx={cx} cy={cy} r={r} fill="#fff" stroke="#d4dae3" strokeWidth={3} />
        {showOverlay && <>
          <text x={cx + r * 0.35} y={cy - r * 0.12} textAnchor="middle" fill="#16a34a" fontSize={14} fontFamily="Nunito" fontWeight={900} opacity={0.7}>PAST</text>
          <text x={cx - r * 0.35} y={cy - r * 0.12} textAnchor="middle" fill="#0284c7" fontSize={14} fontFamily="Nunito" fontWeight={900} opacity={0.7}>TO</text>
        </>}
        {ticks}
        {size > 200 && minLabels}
        {nums}
        {size > 200 && quarterLabels.map(ql => ql.label.split("\n").map((line, li) => (
          <text key={`${ql.m}-${li}`} x={ql.x} y={ql.y + li * 15 - 7} textAnchor="middle" fill="#94a3b8" fontSize={10} fontFamily="Nunito" fontWeight={700}>{line}</text>
        )))}
        <line x1={cx} y1={cy} x2={hx} y2={hy} stroke="#1e2a3a" strokeWidth={size > 200 ? 10 : 6} strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={mx} y2={my} stroke="#0284c7" strokeWidth={size > 200 ? 6 : 4} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={8} fill="#1e2a3a" />
        <circle cx={cx} cy={cy} r={4} fill="#0284c7" />
      </svg>
      {showDigital && (
        <div style={{ position: "absolute", bottom: 12, right: 12, background: "rgba(255,255,255,.9)", border: `2px solid ${T.blue}`, borderRadius: 10, padding: "4px 10px", fontFamily: "'Fredoka One',cursive", fontSize: "1.2rem", color: T.blue }}>
          {hours % 12 || 12}:{String(minutes).padStart(2, "0")}
        </div>
      )}
    </div>
  );
}

type TimeMode = "oclock"|"halfpast"|"quarter"|"5min"|"any";

export function TimeLabModule({ level }: { level: Level }) {
  const [tab, setTab] = useState<"clock"|"random"|"task">("clock");
  const [showOverlay, setShowOverlay] = useState(true);
  const [showDigital, setShowDigital] = useState(false);
  const [hours, setHours] = useState(3);
  const [minutes, setMinutes] = useState(0);
  const [timeMode, setTimeMode] = useState<TimeMode>("quarter");
  const [taskType, setTaskType] = useState<"read"|"set">("read");
  const [taskH, setTaskH] = useState(3); const [taskM, setTaskM] = useState(15);
  const [taskOpts, setTaskOpts] = useState<string[]>([]);
  const [taskResult, setTaskResult] = useState<"correct"|"wrong"|null>(null);
  const [setH, setSetH] = useState(0); const [setM, setSetM] = useState(0);
  const [setResult, setSetResult] = useState<string|null>(null);

  function timeLabel(h: number, m: number) {
    if (m === 0) return `${h} o'clock`;
    if (m === 30) return `half past ${h}`;
    if (m === 15) return `quarter past ${h}`;
    if (m === 45) return `quarter to ${(h % 12) + 1}`;
    return m < 30 ? `${m} past ${h}` : `${60 - m} to ${(h % 12) + 1}`;
  }
  function digitalLabel(h: number, m: number) { return `${h}:${String(m).padStart(2, "0")}`; }

  function randomTime() {
    const h = Math.floor(Math.random() * 12) + 1;
    let m = 0;
    if (timeMode === "oclock") m = 0;
    else if (timeMode === "halfpast") m = 30;
    else if (timeMode === "quarter") m = pickFrom([0, 15, 30, 45]);
    else if (timeMode === "5min") m = Math.floor(Math.random() * 12) * 5;
    else m = Math.floor(Math.random() * 60);
    setHours(h); setMinutes(m);
  }

  function newReadTask() {
    const h = Math.floor(Math.random() * 12) + 1;
    const modeMinutes: Record<Level, number[]> = {
      support: [0, 15, 30, 45],
      core: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55],
      challenge: Array.from({ length: 60 }, (_, i) => i),
    };
    const m = pickFrom(modeMinutes[level]);
    setTaskH(h); setTaskM(m); setTaskResult(null);
    const correct = timeLabel(h, m);
    const wrongs = [
      timeLabel((h % 12) + 1, m), timeLabel(h, (m + 15) % 60), timeLabel(h, m === 0 ? 30 : 0)
    ].filter(s => s !== correct);
    setTaskOpts(shuffleArr([correct, ...wrongs]).slice(0, 4));
  }

  useEffect(() => { newReadTask(); }, [level]);

  function adjustClock(part: "h"|"m", delta: number) {
    if (part === "h") setSetH(h => ((h + delta - 1 + 12) % 12) + 1);
    else setSetM(m => { const nm = m + delta; return nm < 0 ? 55 : nm > 55 ? 0 : nm; });
  }

  function checkSet() {
    if (setH === taskH && setM === taskM) setSetResult("correct");
    else {
      const hint = taskM === 45 ? "Quarter TO means the minute hand is on 9" : taskM === 15 ? "Quarter PAST means the minute hand is on 3" : taskM === 30 ? "Half past means the minute hand is on 6" : "";
      setSetResult(`wrong${hint ? ": " + hint : ""}`);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 0 }}>
      <div style={{ display: "flex", gap: 8, padding: "8px 20px", borderBottom: `2px solid ${T.border}`, background: T.bg, flexShrink: 0 }}>
        <PillTab label="🕐 Colour Clock" active={tab === "clock"} onClick={() => setTab("clock")} color={T.blue} />
        <PillTab label="🎲 Random Times" active={tab === "random"} onClick={() => setTab("random")} color={T.amber} />
        <PillTab label="✏️ Pupil Tasks" active={tab === "task"} onClick={() => setTab("task")} color={T.purple} />
      </div>

      {tab === "clock" && (
        <div style={{ flex: 1, display: "flex", gap: 20, padding: "16px 20px", alignItems: "center", justifyContent: "center", minHeight: 0, overflowY: "auto" }}>
          <AnalogClock hours={hours} minutes={minutes} size={480} showOverlay={showOverlay} showDigital={showDigital} />
          <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 20 }}>
            <PillTab label={showOverlay ? "Hide colour zones" : "Show colour zones"} active={showOverlay} onClick={() => setShowOverlay(s => !s)} color={T.green} />
            <PillTab label={showDigital ? "Hide digital time" : "Show digital time"} active={showDigital} onClick={() => setShowDigital(s => !s)} color={T.blue} />
            <div style={{ background: T.surface, border: `2px solid ${T.border}`, borderRadius: 14, padding: 14 }}>
              <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: ".8rem", color: T.muted, margin: "0 0 10px", textTransform: "uppercase" }}>Set the time</p>
              {[["Hours", hours, setHours, 12], ["Minutes", minutes, setMinutes, 59]].map(([label, val, setter, max]: any) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: ".85rem", color: T.muted, width: 56 }}>{label}</span>
                  <button onClick={() => setter((v: number) => v <= 1 ? max : v - 1)} style={{ width: 26, height: 26, borderRadius: "50%", border: `2px solid ${T.border}`, background: T.bg, cursor: "pointer", fontWeight: 900 }}>−</button>
                  <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.4rem", color: T.blue, minWidth: 36, textAlign: "center" }}>{String(val).padStart(2,"0")}</span>
                  <button onClick={() => setter((v: number) => v >= max ? 0 : v + 1)} style={{ width: 26, height: 26, borderRadius: "50%", border: `2px solid ${T.border}`, background: T.bg, cursor: "pointer", fontWeight: 900 }}>+</button>
                </div>
              ))}
            </div>
            <div style={{ background: `${T.amber}15`, border: `2px solid ${T.amber}30`, borderRadius: 12, padding: 12 }}>
              <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.3rem", color: T.amber, margin: 0 }}>{timeLabel(hours, minutes)}</p>
              <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: T.muted, fontSize: ".85rem", margin: "4px 0 0" }}>{digitalLabel(hours, minutes)}</p>
            </div>
          </div>
        </div>
      )}

      {tab === "random" && (
        <div style={{ flex: 1, display: "flex", gap: 20, padding: "16px 20px", alignItems: "center", justifyContent: "center", minHeight: 0, overflowY: "auto" }}>
          <AnalogClock hours={hours} minutes={minutes} size={400} showOverlay={showOverlay} showDigital={showDigital} />
          <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 10 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {(["oclock","halfpast","quarter","5min","any"] as TimeMode[]).map(m => (
                <PillTab key={m} label={{ oclock:"o'clock", halfpast:"half past", quarter:"quarters", "5min":"5-min", any:"any" }[m]} active={timeMode === m} onClick={() => setTimeMode(m)} color={T.amber} />
              ))}
            </div>
            <PillTab label={showOverlay ? "Hide colour zones" : "Show colour zones"} active={showOverlay} onClick={() => setShowOverlay(s => !s)} color={T.green} />
            <PillTab label={showDigital ? "Hide digital" : "Reveal digital"} active={showDigital} onClick={() => setShowDigital(s => !s)} color={T.blue} />
            <Btn onClick={randomTime} color={T.amber}>🎲 Random Time</Btn>
            {showDigital && (
              <div style={{ background: `${T.blue}10`, border: `2px solid ${T.blue}30`, borderRadius: 12, padding: 14, textAlign: "center" }}>
                <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "2rem", color: T.blue, margin: 0 }}>{digitalLabel(hours, minutes)}</p>
                <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, color: T.muted, fontSize: ".85rem", margin: "4px 0 0" }}>{timeLabel(hours, minutes)}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "task" && (
        <div style={{ flex: 1, display: "flex", gap: 20, padding: "12px 20px", alignItems: "flex-start", minHeight: 0, overflowY: "auto" }}>
          <div style={{ display: "flex", gap: 8, flexDirection: "column" }}>
            <div style={{ display: "flex", gap: 8 }}>
              <PillTab label="Read the Clock" active={taskType === "read"} onClick={() => setTaskType("read")} color={T.purple} />
              <PillTab label="Set the Clock" active={taskType === "set"} onClick={() => setTaskType("set")} color={T.rose} />
            </div>
            {taskType === "read" ? (
              <>
                <AnalogClock hours={taskH} minutes={taskM} size={300} showOverlay={showOverlay} />
                <PillTab label={showOverlay ? "Hide zones" : "Show zones"} active={showOverlay} onClick={() => setShowOverlay(s => !s)} color={T.green} />
              </>
            ) : (
              <>
                <div style={{ background: T.surface, border: `3px solid ${T.rose}30`, borderRadius: 16, padding: 14, textAlign: "center" }}>
                  <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.8rem", color: T.rose, margin: 0 }}>Set the clock to:</p>
                  <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "2rem", color: T.text, margin: "4px 0 0" }}>{timeLabel(taskH, taskM)}</p>
                </div>
                <AnalogClock hours={setH} minutes={setM} size={240} showOverlay />
                <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }}>
                    <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: ".8rem", color: T.muted }}>Hour</span>
                    <button onClick={() => adjustClock("h", 1)} style={{ padding: "4px 10px", borderRadius: 8, border: `2px solid ${T.border}`, background: T.bg, cursor: "pointer", fontWeight: 900 }}>▲</button>
                    <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: T.text }}>{setH}</span>
                    <button onClick={() => adjustClock("h", -1)} style={{ padding: "4px 10px", borderRadius: 8, border: `2px solid ${T.border}`, background: T.bg, cursor: "pointer", fontWeight: 900 }}>▼</button>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "center" }}>
                    <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: ".8rem", color: T.muted }}>Min</span>
                    <button onClick={() => adjustClock("m", 5)} style={{ padding: "4px 10px", borderRadius: 8, border: `2px solid ${T.border}`, background: T.bg, cursor: "pointer", fontWeight: 900 }}>▲</button>
                    <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: T.text }}>{String(setM).padStart(2,"0")}</span>
                    <button onClick={() => adjustClock("m", -5)} style={{ padding: "4px 10px", borderRadius: 8, border: `2px solid ${T.border}`, background: T.bg, cursor: "pointer", fontWeight: 900 }}>▼</button>
                  </div>
                </div>
                <Btn onClick={checkSet} color={T.rose}>Check ✓</Btn>
                {setResult && <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, color: setResult === "correct" ? T.green : T.red, fontSize: ".95rem", margin: 0 }}>
                  {setResult === "correct" ? "✅ Correct!" : `❌ ${setResult.replace("wrong", "Not quite!")}`}
                </p>}
              </>
            )}
          </div>
          {taskType === "read" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 10, flex: 1 }}>
              <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: T.text, margin: 0 }}>What time does this clock show?</p>
              {taskOpts.map(o => (
                <button key={o} onClick={() => { if (!taskResult) setTaskResult(o === timeLabel(taskH, taskM) ? "correct" : "wrong"); }}
                  style={{ padding: "14px 20px", borderRadius: 14, border: `2px solid ${taskResult && o === timeLabel(taskH, taskM) ? T.green : taskResult === "wrong" && taskOpts.indexOf(o) === taskOpts.indexOf(o) ? T.red : T.border}`, background: T.surface, fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "1.1rem", cursor: "pointer", textAlign: "left", color: T.text }}>
                  {o}
                </button>
              ))}
              {taskResult && <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, color: taskResult === "correct" ? T.green : T.red }}>
                {taskResult === "correct" ? "✅ Correct!" : `❌ The time is ${timeLabel(taskH, taskM)}`}
              </p>}
              <div style={{ display: "flex", gap: 8 }}>
                <Btn onClick={newReadTask} sm color={T.purple}>New Task</Btn>
                <PillTab label={showOverlay ? "Hide zones" : "Show zones"} active={showOverlay} onClick={() => setShowOverlay(s => !s)} color={T.green} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// MODULE — CALENDAR + TIMETABLE
// ---------------------------------------------------------------------------

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAY_NAMES = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

const MARKER_DOT: Record<string, string> = {
  SCOT_BANK: "#fca5a5",
  GLASGOW_MIDTERM: "#fdba74",
  GLASGOW_PUBLIC: "#f9a8d4",
  EVENT: "#93c5fd",
  NOTE: "#d1d5db",
};

const HLPAL: Record<string, { bg: string; border: string }> = {
  weekends: { bg: "#ede9fe", border: "#a78bfa" },
  mult2:    { bg: "#fef9c3", border: "#fde047" },
  mult3:    { bg: "#dcfce7", border: "#4ade80" },
  mult5:    { bg: "#dbeafe", border: "#60a5fa" },
  breaks:   { bg: "#ffedd5", border: "#fb923c" },
  holidays: { bg: "#fee2e2", border: "#f87171" },
  "1": { bg: "#fce7f3", border: "#f472b6" }, "2": { bg: "#fce7f3", border: "#f472b6" },
  "3": { bg: "#fce7f3", border: "#f472b6" }, "4": { bg: "#fce7f3", border: "#f472b6" },
  "5": { bg: "#fce7f3", border: "#f472b6" }, "6": { bg: "#fce7f3", border: "#f472b6" },
  "7": { bg: "#fce7f3", border: "#f472b6" }, "8": { bg: "#fce7f3", border: "#f472b6" },
  "9": { bg: "#fce7f3", border: "#f472b6" },
};

const FULL_DAY_MAP: Record<string, string> = {
  Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday",
  Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday",
};
const FULL_DAY_LONG = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

const CAL_SLIDE = {
  enter: (d: number) => ({ x: d > 0 ? 300 : -300, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit:  (d: number) => ({ x: d > 0 ? -300 : 300, opacity: 0 }),
};

function ordSuffix(n: number) { return n===1?"st":n===2?"nd":n===3?"rd":"th"; }

export function CalendarModule({ level }: { level: Level }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [direction, setDirection] = useState(1);
  const [question, setQuestion] = useState<{ text: string; answer: string; hint?: string }|null>(null);
  const [showAns, setShowAns] = useState(false);
  const [calTab, setCalTab] = useState<"cal"|"tt">("cal");
  const [highlight, setHighlight] = useState<string|null>(null);
  const [selectedDay, setSelectedDay] = useState<number|null>(null);
  const [ttQuestion, setTTQuestion] = useState<{ text: string; answer: string }|null>(null);
  const [showTTAns, setShowTTAns] = useState(false);

  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array(offset).fill(null).concat(Array.from({ length: daysInMonth }, (_, i) => i + 1));

  function dowIdx(d: number) { return (new Date(year, month, d).getDay() + 6) % 7; }
  function dayName(d: number) { return DAY_NAMES[dowIdx(d)]; }
  function isWknd(d: number) { const i = dowIdx(d); return i === 5 || i === 6; }
  function isToday(d: number) { return d === now.getDate() && month === now.getMonth() && year === now.getFullYear(); }
  function dateStr(d: number) { return `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`; }
  function isTermTime(d: number) { const ds = dateStr(d); return TERM_RANGES.some(r => ds >= r.from && ds <= r.to); }
  function dayMarkers(d: number): Marker[] { const ds = dateStr(d); return MARKERS.filter(m => m.date === ds); }

  function isHighlighted(d: number): boolean {
    if (!highlight) return false;
    if (highlight === "weekends") return isWknd(d);
    if (highlight === "mult2") return d % 2 === 0;
    if (highlight === "mult3") return d % 3 === 0;
    if (highlight === "mult5") return d % 5 === 0;
    if (highlight === "breaks") { const ms = dayMarkers(d); return ms.some(x => x.type === "GLASGOW_MIDTERM" || x.type === "NOTE") || !isTermTime(d); }
    if (highlight === "holidays") { const ms = dayMarkers(d); return ms.some(x => x.type === "SCOT_BANK" || x.type === "GLASGOW_PUBLIC"); }
    return String(d).includes(highlight);
  }

  function getCellStyle(day: number, selected: boolean): React.CSSProperties {
    const weekend = isWknd(day);
    const term = isTermTime(day);
    const today = isToday(day);
    const hl = highlight ? isHighlighted(day) : null;
    let bg = "#ffffff";
    let border = "1.5px solid #e2e8f0";
    let opacity = 1;
    let boxShadow = "none";
    let outline = "none";
    if (weekend && !term) { bg = "#f5f3ff"; border = "1.5px solid #ddd6fe"; }
    if (term && !weekend) { bg = "#f0fdf4"; border = "1.5px solid #bbf7d0"; }
    if (term && weekend) { bg = "#f5f3ff"; border = "1.5px solid #c4b5fd"; }
    if (selected) { bg = "#eef2ff"; border = "2px solid #6366f1"; }
    if (today) { outline = "2.5px solid #6366f1"; boxShadow = "0 0 0 3px #c7d2fe55"; }
    if (highlight !== null) {
      if (hl) { bg = HLPAL[highlight]?.bg ?? bg; border = `2px solid ${HLPAL[highlight]?.border ?? "#6366f1"}`; }
      else { opacity = 0.32; }
    }
    return {
      position: "relative", textAlign: "center", padding: "5px 2px 3px",
      borderRadius: 10, fontFamily: "Nunito,sans-serif", fontWeight: 800,
      fontSize: "1rem", background: bg, border, outline, boxShadow, opacity,
      cursor: "pointer", minHeight: 62, display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "flex-start", transition: "opacity 0.15s",
    };
  }

  function prevMonth() { setDirection(-1); setSelectedDay(null); const d = new Date(year, month-1, 1); setMonth(d.getMonth()); setYear(d.getFullYear()); }
  function nextMonth() { setDirection(1); setSelectedDay(null); const d = new Date(year, month+1, 1); setMonth(d.getMonth()); setYear(d.getFullYear()); }

  function genQuestion() {
    setShowAns(false);
    if (year === 2026 && QUESTIONS_2026[month]?.length) { setQuestion(pickFrom(QUESTIONS_2026[month])); return; }
    const types = [
      () => { const d = Math.floor(Math.random()*daysInMonth)+1; return { text: `What day is the ${d}${ordSuffix(d)} of ${MONTH_NAMES[month]}?`, answer: dayName(d) }; },
      () => { const dow = DAY_NAMES[Math.floor(Math.random()*5)]; let count=0; for(let d2=1;d2<=daysInMonth;d2++){if(dayName(d2)===dow)count++;} return { text: `How many ${FULL_DAY_MAP[dow]}s are in ${MONTH_NAMES[month]} ${year}?`, answer: String(count) }; },
      () => { const nth=Math.floor(Math.random()*2)+2; const dow=DAY_NAMES[Math.floor(Math.random()*5)]; let count=0; for(let d2=1;d2<=daysInMonth;d2++){if(dayName(d2)===dow){count++;if(count===nth)return{text:`What is the ${nth}${ordSuffix(nth)} ${FULL_DAY_MAP[dow]} in ${MONTH_NAMES[month]}?`,answer:`${d2}th`};}} return{text:`How many days are in ${MONTH_NAMES[month]} ${year}?`,answer:String(daysInMonth)}; },
      () => ({ text: `How many days are in ${MONTH_NAMES[month]} ${year}?`, answer: String(daysInMonth) }),
      () => { let wk=0; for(let d2=1;d2<=daysInMonth;d2++){if(isWknd(d2))wk++;} return{text:`How many weekend days are in ${MONTH_NAMES[month]} ${year}?`,answer:String(wk)}; },
    ];
    setQuestion(pickFrom(types)());
  }

  const TIMETABLE = [
    { subject: "Registration", start: "8:50", end: "9:00" },
    { subject: "Literacy", start: "9:00", end: "10:00" },
    { subject: "Break", start: "10:00", end: "10:15" },
    { subject: "Numeracy", start: "10:15", end: "11:15" },
    { subject: "P.E.", start: "11:15", end: "12:00" },
    { subject: "Lunch", start: "12:00", end: "1:00" },
    { subject: "Art", start: "1:00", end: "2:00" },
    { subject: "Science", start: "2:00", end: "3:00" },
    { subject: "Home Time", start: "3:00", end: "3:10" },
  ];

  function genTTQuestion() {
    setShowTTAns(false);
    const row = pickFrom(TIMETABLE.filter(r => r.subject !== "Lunch" && r.subject !== "Break"));
    const types = [
      () => ({ text: `What time does ${row.subject} start?`, answer: row.start }),
      () => { const [sh,sm]=row.start.split(":").map(Number),[eh,em]=row.end.split(":").map(Number); return{text:`How long does ${row.subject} last?`,answer:`${(eh*60+em)-(sh*60+sm)} minutes`}; },
      () => ({ text: `What comes after ${row.subject}?`, answer: TIMETABLE[TIMETABLE.indexOf(row)+1]?.subject||"End of day" }),
    ];
    setTTQuestion(pickFrom(types)());
  }

  useEffect(() => { genQuestion(); genTTQuestion(); }, [month, year]);

  const HIGHLIGHT_BTNS: [string, string, string][] = [
    ["weekends","Weekends","#a78bfa"],["mult2","× 2","#fde047"],["mult3","× 3","#4ade80"],
    ["mult5","× 5","#60a5fa"],["breaks","Breaks","#fb923c"],["holidays","Holidays","#f87171"],
  ];
  const DIGIT_BTNS = ["2","3","4","5","6","7","8","9"];

  const LEGEND: [string, string, string][] = [
    ["#f0fdf4","#4ade80","Term time"],["#ffedd5","#fb923c","School break"],
    ["#fee2e2","#f87171","Bank holiday"],["#dbeafe","#60a5fa","Special event"],
    ["#f3f4f6","#9ca3af","Note"],
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 0 }}>
      <div style={{ display: "flex", gap: 8, padding: "8px 20px", borderBottom: `2px solid ${T.border}`, background: T.bg, flexShrink: 0 }}>
        <PillTab label="📅 Calendar" active={calTab === "cal"} onClick={() => setCalTab("cal")} color={T.accent} />
        <PillTab label="📋 Timetable" active={calTab === "tt"} onClick={() => setCalTab("tt")} color={T.purple} />
      </div>

      {calTab === "cal" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "8px 16px 6px", minHeight: 0, overflow: "hidden", gap: 5 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "linear-gradient(135deg,#eef2ff 0%,#f5f3ff 100%)", borderRadius: 12, padding: "6px 12px", flexShrink: 0, border: "1.5px solid #ddd6fe" }}>
            <button data-testid="cal-prev-month" onClick={prevMonth} style={{ padding: "5px 14px", borderRadius: 8, border: "1.5px solid #c7d2fe", background: "#fff", cursor: "pointer", fontWeight: 900, color: "#6366f1", fontSize: ".95rem" }}>◀</button>
            <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.6rem", color: "#4f46e5", flex: 1, textAlign: "center" }}>{MONTH_NAMES[month]} {year}</span>
            <button data-testid="cal-next-month" onClick={nextMonth} style={{ padding: "5px 14px", borderRadius: 8, border: "1.5px solid #c7d2fe", background: "#fff", cursor: "pointer", fontWeight: 900, color: "#6366f1", fontSize: ".95rem" }}>▶</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 3, flexShrink: 0 }}>
            {DAY_NAMES.map((d, i) => (
              <div key={d} style={{ textAlign: "center", fontWeight: 900, fontSize: ".8rem", color: i >= 5 ? "#6366f1" : "#475569", padding: "3px 0", letterSpacing: ".04em" }}>{d}</div>
            ))}
          </div>
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={`${year}-${month}`}
                custom={direction}
                variants={CAL_SLIDE}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.22, ease: "easeInOut" }}
                style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, position: "absolute", inset: 0, alignContent: "start" }}
              >
                {cells.map((day, i) => {
                  if (!day) return <div key={i} />;
                  const markers = dayMarkers(day);
                  const isSelected = selectedDay === day;
                  const tipText = markers.map(m => m.label).join(" · ");
                  return (
                    <div key={i} title={tipText || undefined} data-testid={`cal-day-${day}`} style={getCellStyle(day, isSelected)} onClick={() => setSelectedDay(isSelected ? null : day)}>
                      <span style={{ color: isToday(day) ? "#3730a3" : "#1e293b", fontWeight: isToday(day) ? 900 : 800 }}>{day}</span>
                      {markers.length > 0 && (
                        <div style={{ display: "flex", gap: 2, marginTop: 3, justifyContent: "center", flexWrap: "wrap" }}>
                          {markers.slice(0, 3).map((m, mi) => (
                            <div key={mi} style={{ width: 8, height: 8, borderRadius: "50%", background: MARKER_DOT[m.type] ?? "#d1d5db", flexShrink: 0 }} />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, gap: 8, borderTop: "1.5px solid #e2e8f0", paddingTop: 5 }}>
            <div style={{ display: "flex", gap: 3, alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: ".67rem", color: "#64748b", flexShrink: 0 }}>Highlight:</span>
              {HIGHLIGHT_BTNS.map(([key, label, color]) => {
                const active = highlight === key;
                const pal = HLPAL[key];
                return (
                  <button key={key} data-testid={`hl-${key}`} onClick={() => setHighlight(active ? null : key)} style={{ padding: "2px 7px", borderRadius: 20, fontSize: ".65rem", fontWeight: 800, fontFamily: "Nunito,sans-serif", background: active ? pal.bg : "#fff", border: active ? `2px solid ${color}` : "1.5px solid #e2e8f0", color: active ? "#1e293b" : "#64748b", cursor: "pointer" }}>{label}</button>
                );
              })}
              {DIGIT_BTNS.map(d => {
                const active = highlight === d;
                return (
                  <button key={d} data-testid={`hl-digit-${d}`} onClick={() => setHighlight(active ? null : d)} style={{ padding: "2px 6px", borderRadius: 20, fontSize: ".65rem", fontWeight: 800, fontFamily: "Nunito,sans-serif", background: active ? "#fce7f3" : "#fff", border: active ? "2px solid #f472b6" : "1.5px solid #e2e8f0", color: active ? "#be185d" : "#64748b", cursor: "pointer" }}>{d}</button>
                );
              })}
              {highlight && (
                <button data-testid="hl-clear" onClick={() => setHighlight(null)} style={{ padding: "2px 7px", borderRadius: 20, fontSize: ".65rem", fontWeight: 800, fontFamily: "Nunito,sans-serif", background: "#f1f5f9", border: "1.5px solid #cbd5e1", color: "#64748b", cursor: "pointer" }}>✕ Clear</button>
              )}
            </div>
            <div style={{ display: "flex", gap: 5, alignItems: "center", flexShrink: 0 }}>
              {LEGEND.map(([bg, border, label]) => (
                <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 7px", borderRadius: 20, fontSize: ".62rem", fontWeight: 800, fontFamily: "Nunito,sans-serif", background: bg, border: `1.5px solid ${border}`, color: "#374151", whiteSpace: "nowrap" }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: border, display: "inline-block", flexShrink: 0 }} />
                  {label}
                </span>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, flexShrink: 0, borderTop: "2px solid #e2e8f0", paddingTop: 8, maxHeight: 200, overflow: "hidden" }}>
            <div style={{ flex: "0 0 30%", display: "flex", flexDirection: "column", justifyContent: "center" }}>
              {selectedDay !== null ? (() => {
                const ms = dayMarkers(selectedDay);
                const fullDay = FULL_DAY_LONG[dowIdx(selectedDay)];
                const weekend = isWknd(selectedDay);
                return (
                  <div data-testid="day-info-card" style={{ background: "#fffbeb", border: "2px solid #fde68a", borderRadius: 14, padding: "10px 16px" }}>
                    <p style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.5rem", color: "#92400e", margin: "0 0 6px", lineHeight: 1.2 }}>
                      {fullDay}, {selectedDay}{ordSuffix(selectedDay)} {MONTH_NAMES[month]} {year}
                    </p>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span style={{ padding: "3px 12px", borderRadius: 20, fontSize: ".78rem", fontWeight: 800, fontFamily: "Nunito,sans-serif", background: weekend ? "#f5f3ff" : "#f0fdf4", border: `1.5px solid ${weekend ? "#a78bfa" : "#4ade80"}`, color: weekend ? "#5b21b6" : "#166534" }}>
                        {weekend ? "🏖 Weekend" : "🏫 Weekday"}
                      </span>
                      {ms.slice(0, 2).map((m, mi) => (
                        <span key={mi} style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 10px", borderRadius: 20, fontSize: ".72rem", fontWeight: 800, fontFamily: "Nunito,sans-serif", background: "#fff", border: `1.5px solid ${MARKER_DOT[m.type]}` }}>
                          <span style={{ width: 7, height: 7, borderRadius: "50%", background: MARKER_DOT[m.type], flexShrink: 0, display: "inline-block" }} />
                          {m.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })() : (
                <div style={{ background: "#f8fafc", border: "2px dashed #cbd5e1", borderRadius: 14, padding: "14px 20px", textAlign: "center" }}>
                  <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 700, fontSize: "1rem", color: "#94a3b8", margin: 0 }}>👆 Click any date to see details</p>
                </div>
              )}
            </div>
            <div style={{ flex: 1, display: "flex", gap: 10, alignItems: "stretch" }}>
              {question && (
                <div style={{ flex: 1, background: "#eef2ff", border: "2px solid #c7d2fe", borderRadius: 14, padding: "10px 20px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                  <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 900, fontSize: "1.55rem", color: "#1e2a3a", margin: "0 0 8px", lineHeight: 1.25 }}>{question.text}</p>
                  {question.hint && !showAns && (
                    <p style={{ fontFamily: "Nunito,sans-serif", fontSize: ".9rem", color: "#6366f1", margin: "0 0 6px", fontStyle: "italic" }}>💡 {question.hint}</p>
                  )}
                  {showAns && (
                    <div style={{ background: "#dcfce7", border: "2px solid #4ade80", borderRadius: 12, padding: "4px 20px", textAlign: "center", display: "inline-block", alignSelf: "flex-start" }}>
                      <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "2.6rem", color: "#166534" }}>{question.answer}</span>
                    </div>
                  )}
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: 8, justifyContent: "center", flexShrink: 0 }}>
                {!showAns && <Btn onClick={() => setShowAns(true)} color={T.green} sm>Reveal</Btn>}
                <Btn onClick={genQuestion} sm color={T.accent}>New Question</Btn>
              </div>
            </div>
          </div>
        </div>
      )}

      {calTab === "tt" && (
        <div style={{ flex: 1, display: "flex", gap: 16, padding: "12px 20px", minHeight: 0, overflowY: "auto" }}>
          <div style={{ flex: 1 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "Nunito,sans-serif" }}>
              <thead><tr>
                <th style={{ padding: "10px 14px", background: T.accent, color: "#fff", borderRadius: "8px 0 0 0", textAlign: "left", fontWeight: 900 }}>Subject</th>
                <th style={{ padding: "10px 14px", background: T.accent, color: "#fff", textAlign: "left", fontWeight: 900 }}>Start</th>
                <th style={{ padding: "10px 14px", background: T.accent, color: "#fff", borderRadius: "0 8px 0 0", textAlign: "left", fontWeight: 900 }}>End</th>
              </tr></thead>
              <tbody>
                {TIMETABLE.map((row, i) => (
                  <tr key={row.subject} style={{ background: i % 2 === 0 ? T.surface : T.bg }}>
                    <td style={{ padding: "10px 14px", fontWeight: 800, color: T.text }}>{row.subject}</td>
                    <td style={{ padding: "10px 14px", color: T.muted }}>{row.start}</td>
                    <td style={{ padding: "10px 14px", color: T.muted }}>{row.end}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ width: 280, display: "flex", flexDirection: "column", gap: 10 }}>
            {ttQuestion && (
              <div style={{ background: T.surface, border: `2px solid ${T.purple}30`, borderRadius: 16, padding: 16 }}>
                <p style={{ fontFamily: "Nunito,sans-serif", fontWeight: 800, fontSize: "1rem", color: T.text, margin: "0 0 10px" }}>{ttQuestion.text}</p>
                {showTTAns ? (
                  <div style={{ background: `${T.green}15`, border: `2px solid ${T.green}`, borderRadius: 10, padding: "8px 14px", textAlign: "center" }}>
                    <span style={{ fontFamily: "'Fredoka One',cursive", fontSize: "1.6rem", color: T.green }}>{ttQuestion.answer}</span>
                  </div>
                ) : (
                  <Btn onClick={() => setShowTTAns(true)} color={T.green} sm>Reveal Answer</Btn>
                )}
              </div>
            )}
            <Btn onClick={genTTQuestion} sm color={T.purple}>New Question</Btn>
          </div>
        </div>
      )}
    </div>
  );
}
