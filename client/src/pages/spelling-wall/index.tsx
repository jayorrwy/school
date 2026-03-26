/**
 * Spelling Wall — main entry point.
 *
 * Responsibilities:
 *  1. Load class list from API; auto-select first class (or persisted choice)
 *  2. Load groups, weeks, and words for the active class/week
 *  3. Render the main SpellingWallApp with live data
 *  4. Provide Admin panel overlay
 */
import React, { useState, useEffect, createContext, useContext } from "react";
import SpellingWallApp from "../spelling-wall"; // existing component
import AdminPanel from "./components/admin";
import {
  useClasses, useGroups, useWeeks, useWordsByGroup,
  useActiveClassId, useActivateWeek,
} from "./hooks";
import type { SwClass, SwGroup, SwWeek, SwWord } from "./types";
import { SW_PALETTE } from "./constants";

// ─── Context ─────────────────────────────────────────────────────────────────

export interface SpellingWallData {
  classId: number;
  className: string;
  groups: SwGroup[];
  weeks: SwWeek[];
  activeWeek: SwWeek | null;
  wordsByGroup: Record<number, SwWord[]>;
  isLoading: boolean;
  onActivateWeek: (weekId: number) => void;
  onOpenAdmin: () => void;
}

export const SpellingWallContext = createContext<SpellingWallData | null>(null);

export function useSpellingWallData(): SpellingWallData | null {
  return useContext(SpellingWallContext);
}

// ─── Loading screen ───────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div style={{ height:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"linear-gradient(160deg,#FFF5F8 0%,#FFFBF0 35%,#F0FAF5 65%,#F5F0FF 100%)" }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:32, background:"linear-gradient(90deg,#F472B6,#FB923C,#FBBF24,#34D399,#38BDF8,#A78BFA)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", backgroundClip:"text" }}>
          Spelling Wall
        </div>
        <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:14, color:"#9CA3AF", marginTop:8 }}>Loading…</div>
      </div>
    </div>
  );
}

// ─── Class selector ───────────────────────────────────────────────────────────
function ClassSelector({ classes, onSelect, onOpenAdmin }: {
  classes: SwClass[];
  onSelect: (id: number) => void;
  onOpenAdmin: () => void;
}) {
  return (
    <div style={{ height:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"linear-gradient(160deg,#FFF5F8 0%,#FFFBF0 35%,#F0FAF5 65%,#F5F0FF 100%)", padding:32, gap:24 }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:42, background:"linear-gradient(90deg,#F472B6,#FB923C,#FBBF24,#34D399,#38BDF8,#A78BFA)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", backgroundClip:"text" }}>📚 Spelling Wall</div>
        <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:16, color:"#6B7280", marginTop:4 }}>Choose a class to continue</div>
      </div>

      <div style={{ display:"flex", flexWrap:"wrap", gap:16, justifyContent:"center", maxWidth:700 }}>
        {classes.map((cls, i) => {
          const p = SW_PALETTE[i % 6];
          return (
            <button key={cls.id} onClick={() => onSelect(cls.id)}
              style={{ padding:"18px 28px", borderRadius:16, border:`3px solid ${p.from}`, background:"white", boxShadow:`0 6px 28px ${p.glow}`, cursor:"pointer", textAlign:"center", minWidth:180, transition:"transform 0.15s" }}
              onMouseEnter={e => (e.currentTarget.style.transform = "scale(1.04)")}
              onMouseLeave={e => (e.currentTarget.style.transform = "scale(1)")}>
              <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:22, color:"#1E1B4B" }}>{cls.name}</div>
              {(cls.yearLabel || cls.termLabel) && (
                <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:12, color:"#9CA3AF", marginTop:2 }}>
                  {[cls.yearLabel, cls.termLabel].filter(Boolean).join(" · ")}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <button onClick={onOpenAdmin}
        style={{ padding:"10px 24px", borderRadius:12, border:"2px solid #E5E7EB", background:"white", color:"#6B7280", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:13, cursor:"pointer" }}>
        ⚙️ Manage Classes
      </button>
    </div>
  );
}

// ─── Data provider ─────────────────────────────────────────────────────────────

function SpellingWallProvider({ classId, onOpenAdmin }: { classId: number; onOpenAdmin: () => void }) {
  const { data: classes = [] } = useClasses();
  const { data: groups = [], isLoading: groupsLoading } = useGroups(classId);
  const { data: weeks = [], isLoading: weeksLoading } = useWeeks(classId);

  const activateWeek = useActivateWeek();

  const activeWeek = weeks.find(w => w.isActive) ?? weeks[0] ?? null;
  const { wordsByGroup, isLoading: wordsLoading } = useWordsByGroup(activeWeek?.id ?? null, groups);

  const isLoading = groupsLoading || weeksLoading || wordsLoading;

  if (isLoading && groups.length === 0) return <LoadingScreen />;

  const cls = classes.find(c => c.id === classId);

  const contextValue: SpellingWallData = {
    classId,
    className: cls?.name ?? "",
    groups,
    weeks,
    activeWeek,
    wordsByGroup,
    isLoading,
    onActivateWeek: (weekId) => activateWeek.mutate({ weekId, classId }),
    onOpenAdmin,
  };

  return (
    <SpellingWallContext.Provider value={contextValue}>
      <SpellingWallApp />
    </SpellingWallContext.Provider>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function SpellingWallPage() {
  const [activeClassId, setActiveClassId] = useActiveClassId();
  const [adminOpen, setAdminOpen] = useState(false);
  const { data: classes = [], isLoading: classesLoading } = useClasses();

  // Auto-select first class if none is persisted
  useEffect(() => {
    if (!classesLoading && classes.length > 0 && !activeClassId) {
      setActiveClassId(classes[0].id);
    }
  }, [classes, classesLoading, activeClassId]);

  if (classesLoading) return <LoadingScreen />;

  const resolvedClassId = activeClassId && classes.find(c => c.id === activeClassId) ? activeClassId : null;

  return (
    <>
      {resolvedClassId ? (
        <SpellingWallProvider classId={resolvedClassId} onOpenAdmin={() => setAdminOpen(true)} />
      ) : (
        <ClassSelector classes={classes} onSelect={id => { setActiveClassId(id); }} onOpenAdmin={() => setAdminOpen(true)} />
      )}

      <AdminPanel
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        activeClassId={activeClassId}
        onSetActiveClass={id => { setActiveClassId(id); setAdminOpen(false); }}
      />
    </>
  );
}
