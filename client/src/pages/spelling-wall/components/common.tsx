import React from "react";

// ─── Shared UI primitives (visual identical to the Phase-1 redesign) ─────────

export function Pill({
  children, col = "#F3F4F6", fg = "#374151", border = "#E5E7EB",
}: { children: React.ReactNode; col?: string; fg?: string; border?: string }) {
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, background:col, padding:"3px 9px", borderRadius:999, fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:10, color:fg, whiteSpace:"nowrap", border:`1px solid ${border}` }}>
      {children}
    </span>
  );
}

export function IBtn({
  children, onClick, col = "white", border = "#E5E7EB", fg = "#374151", style,
}: {
  children: React.ReactNode;
  onClick?: React.MouseEventHandler;
  col?: string; border?: string; fg?: string;
  style?: React.CSSProperties;
}) {
  return (
    <button className="btn-h" onClick={onClick}
      style={{ padding:"5px 11px", borderRadius:12, border:`2px solid ${border}`, background:col, color:fg, fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, cursor:"pointer", flexShrink:0, boxShadow:"0 1px 4px rgba(0,0,0,0.06)", ...style }}>
      {children}
    </button>
  );
}

export function ModeBtn({
  m, active, onClick, compact,
}: { m: { id: string; label: string; sub: string; col: string }; active: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <button className="btn-h" onClick={onClick}
      style={{ padding:"4px 10px", borderRadius:40, border:`2px solid ${active ? m.col : "#E5E7EB"}`, background:active ? m.col : "white", color:active ? "white" : "#6B7280", fontFamily:"'Fredoka One',cursive", fontSize:12, display:"flex", flexDirection:"column", alignItems:"center", boxShadow:active ? `0 2px 12px ${m.col}55` : "0 1px 3px rgba(0,0,0,0.06)", cursor:"pointer", gap:compact ? 0 : 1 }}>
      {m.label}
      {!compact && <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:9, fontWeight:700, opacity:active ? 0.85 : 0.65 }}>{m.sub}</span>}
    </button>
  );
}

export function HL({
  word, hl, size = 46, calm = false, fg = "white", hlColor,
}: { word: string; hl: string | string[] | null; size?: number; calm?: boolean; fg?: string; hlColor?: string }) {
  const resolvedHl = hlColor ?? (fg === "white" ? "#FDE047" : "#F59E0B");
  const base: React.CSSProperties = { fontFamily:"'Fredoka One',cursive", fontSize:size, lineHeight:1.1, color:fg };
  if (!hl) return <span style={base}>{word}</span>;
  const pats = Array.isArray(hl) ? hl : [hl];
  const lw = String(word).toLowerCase();
  for (const p of pats) {
    const pat = String(p).toLowerCase();
    const idx = lw.indexOf(pat);
    if (idx !== -1) return (
      <span style={base}>
        {word.slice(0, idx)}
        <span style={{ color: fg === "white" ? resolvedHl : fg, textDecoration:"underline", textDecorationColor:resolvedHl, textDecorationThickness:calm ? 3 : 4, textUnderlineOffset:calm ? 4 : 5 }}>
          {word.slice(idx, idx + pat.length)}
        </span>
        {word.slice(idx + pat.length)}
      </span>
    );
  }
  return <span style={base}>{word}</span>;
}

export function Modal({
  open, onClose, title, children, wide,
}: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:9999, padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ width:wide ? "min(1100px,98vw)" : "min(920px,96vw)", borderRadius:20, background:"white", border:"1px solid #E5E7EB", boxShadow:"0 20px 60px rgba(0,0,0,0.18)", overflow:"auto", maxHeight:"94vh", display:"flex", flexDirection:"column" }}>
        <div style={{ padding:"10px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", borderBottom:"1.5px solid #F3F4F6", position:"sticky", top:0, background:"white", zIndex:1, flexShrink:0 }}>
          <div style={{ fontFamily:"'Fredoka One',cursive", color:"#1E1B4B", fontSize:17 }}>{title}</div>
          <button className="btn-h" onClick={onClose} style={{ padding:"5px 10px", borderRadius:12, border:"2px solid #E5E7EB", background:"#F9FAFB", color:"#374151", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12 }}>✕ Close</button>
        </div>
        <div style={{ padding:16, overflow:"auto", flex:1 }}>{children}</div>
      </div>
    </div>
  );
}

export function ProgressBar({ pct, color }: { pct: number; color: string }) {
  return (
    <div style={{ height:7, borderRadius:99, background:"rgba(0,0,0,0.08)", overflow:"hidden", width:"100%" }}>
      <div style={{ height:"100%", borderRadius:99, background:color, width:`${pct}%`, transition:"width 0.4s ease" }} />
    </div>
  );
}
