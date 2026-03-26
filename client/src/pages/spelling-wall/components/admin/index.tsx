import React, { useState, useRef } from "react";
import type { SwClass, SwGroup, SwWeek, SwWord, SwClassFull, SwImportPreview } from "../../types";
import { SW_PALETTE } from "../../constants";
import {
  useClasses, useCreateClass, useUpdateClass, useArchiveClass, useDuplicateClass,
  useGroups, useCreateGroup, useUpdateGroup, useDeleteGroup, useReorderGroups,
  useWeeks, useCreateWeek, useUpdateWeek, useDeleteWeek, useActivateWeek, useDuplicateWeek,
  useWords, useCreateWord, useUpdateWord, useDeleteWord,
  useParseCSV, useConfirmImport, exportCSV,
} from "../../hooks";

// ─── Palette colour picker ────────────────────────────────────────────────────
const EMOJIS = ["⭐","🧠","💎","🔥","🌟","💡","🎯","🦁","🐯","🦊","🐸","🦋"];

function ColorPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
      {SW_PALETTE.map((p, i) => (
        <button key={i} onClick={() => onChange(i)}
          style={{ width:28, height:28, borderRadius:8, background:`linear-gradient(135deg,${p.from},${p.to})`, border:value === i ? "3px solid #1E1B4B" : "3px solid transparent", cursor:"pointer", transition:"transform 0.1s", transform:value === i ? "scale(1.15)" : "scale(1)" }} />
      ))}
    </div>
  );
}

function EmojiPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
      {EMOJIS.map(e => (
        <button key={e} onClick={() => onChange(e)}
          style={{ fontSize:20, width:34, height:34, borderRadius:8, border:value === e ? "2px solid #A78BFA" : "2px solid #E5E7EB", background:value === e ? "#F5F3FF" : "white", cursor:"pointer" }}>
          {e}
        </button>
      ))}
    </div>
  );
}

// ─── Class tab ────────────────────────────────────────────────────────────────
function ClassTab({ activeClassId, onSetActiveClass }: { activeClassId: number | null; onSetActiveClass: (id: number) => void }) {
  const { data: classes = [], isLoading } = useClasses();
  const createClass = useCreateClass();
  const updateClass = useUpdateClass();
  const archiveClass = useArchiveClass();
  const duplicateClass = useDuplicateClass();
  const [newName, setNewName] = useState("");
  const [newYear, setNewYear] = useState("");
  const [newTerm, setNewTerm] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [dupId, setDupId] = useState<number | null>(null);
  const [dupName, setDupName] = useState("");

  const inputStyle: React.CSSProperties = { padding:"5px 10px", borderRadius:8, border:"1.5px solid #E5E7EB", fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:12, flex:1, minWidth:120 };
  const btnPrimary: React.CSSProperties = { padding:"5px 14px", borderRadius:8, border:"none", background:"#8B5CF6", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12, cursor:"pointer" };
  const btnDanger: React.CSSProperties = { ...btnPrimary, background:"#EF4444" };
  const btnSecondary: React.CSSProperties = { ...btnPrimary, background:"#F3F4F6", color:"#374151", border:"1.5px solid #E5E7EB" };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <h3 style={{ fontFamily:"'Fredoka One',cursive", color:"#1E1B4B", margin:0 }}>Classes</h3>

      {/* Create new */}
      <div style={{ background:"#F9FAFB", borderRadius:12, padding:12, border:"1.5px solid #E5E7EB" }}>
        <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12, color:"#374151", marginBottom:8 }}>New class</div>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
          <input style={inputStyle} placeholder="Class name (e.g. P4a)" value={newName} onChange={e => setNewName(e.target.value)} />
          <input style={{ ...inputStyle, maxWidth:110 }} placeholder="Year (2025/26)" value={newYear} onChange={e => setNewYear(e.target.value)} />
          <input style={{ ...inputStyle, maxWidth:110 }} placeholder="Term 2" value={newTerm} onChange={e => setNewTerm(e.target.value)} />
          <button style={btnPrimary} disabled={!newName.trim() || createClass.isPending}
            onClick={async () => {
              await createClass.mutateAsync({ name: newName.trim(), yearLabel: newYear.trim(), termLabel: newTerm.trim() });
              setNewName(""); setNewYear(""); setNewTerm("");
            }}>
            + Create
          </button>
        </div>
      </div>

      {/* List */}
      {isLoading ? <div style={{ color:"#9CA3AF" }}>Loading…</div> : (
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {classes.map(cls => (
            <div key={cls.id} style={{ background:activeClassId === cls.id ? "#F5F3FF" : "white", border:`2px solid ${activeClassId === cls.id ? "#A78BFA" : "#E5E7EB"}`, borderRadius:12, padding:"10px 14px", display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
              {editId === cls.id ? (
                <>
                  <input style={{ ...inputStyle, maxWidth:220 }} value={editName} onChange={e => setEditName(e.target.value)} autoFocus />
                  <button style={btnPrimary} disabled={updateClass.isPending}
                    onClick={async () => {
                      await updateClass.mutateAsync({ id: cls.id, patch: { name: editName.trim() } });
                      setEditId(null);
                    }}>Save</button>
                  <button style={btnSecondary} onClick={() => setEditId(null)}>Cancel</button>
                </>
              ) : (
                <>
                  <div style={{ flex:1 }}>
                    <div style={{ fontFamily:"'Fredoka One',cursive", color:"#1E1B4B", fontSize:16 }}>{cls.name}</div>
                    {(cls.yearLabel || cls.termLabel) && (
                      <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:11, color:"#9CA3AF" }}>{[cls.yearLabel, cls.termLabel].filter(Boolean).join(" · ")}</div>
                    )}
                  </div>
                  <button style={btnPrimary} onClick={() => onSetActiveClass(cls.id)}>
                    {activeClassId === cls.id ? "✓ Active" : "Set Active"}
                  </button>
                  <button style={btnSecondary} onClick={() => { setEditId(cls.id); setEditName(cls.name); }}>Rename</button>
                  {dupId === cls.id ? (
                    <>
                      <input style={{ ...inputStyle, maxWidth:180 }} value={dupName} onChange={e => setDupName(e.target.value)} placeholder="New class name" autoFocus />
                      <button style={btnPrimary} disabled={duplicateClass.isPending}
                        onClick={async () => {
                          const newCls = await duplicateClass.mutateAsync({ id: cls.id, name: dupName.trim() });
                          if (newCls) onSetActiveClass(newCls.id);
                          setDupId(null); setDupName("");
                        }}>Duplicate</button>
                      <button style={btnSecondary} onClick={() => setDupId(null)}>Cancel</button>
                    </>
                  ) : (
                    <button style={btnSecondary} onClick={() => { setDupId(cls.id); setDupName(cls.name + " (Copy)"); }}>Duplicate</button>
                  )}
                  <button style={btnDanger} disabled={archiveClass.isPending}
                    onClick={() => { if (confirm(`Archive "${cls.name}"? It won't appear in the active list.`)) archiveClass.mutate(cls.id); }}>
                    Archive
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Groups & Weeks tab ───────────────────────────────────────────────────────
function GroupsWeeksTab({ classId }: { classId: number }) {
  const { data: groups = [] } = useGroups(classId);
  const { data: weeks = [] } = useWeeks(classId);
  const createGroup = useCreateGroup();
  const updateGroup = useUpdateGroup();
  const deleteGroup = useDeleteGroup();
  const createWeek = useCreateWeek();
  const updateWeek = useUpdateWeek();
  const deleteWeek = useDeleteWeek();
  const activateWeek = useActivateWeek();
  const duplicateWeek = useDuplicateWeek();

  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupEmoji, setNewGroupEmoji] = useState("⭐");
  const [newGroupSlot, setNewGroupSlot] = useState(0);
  const [editGroupId, setEditGroupId] = useState<number | null>(null);
  const [editGroupData, setEditGroupData] = useState<Partial<SwGroup>>({});

  const [newWeekLabel, setNewWeekLabel] = useState("");
  const [newWeekDate, setNewWeekDate] = useState("");
  const [editWeekId, setEditWeekId] = useState<number | null>(null);
  const [editWeekData, setEditWeekData] = useState<Partial<SwWeek>>({});
  const [dupWeekId, setDupWeekId] = useState<number | null>(null);
  const [dupWeekLabel, setDupWeekLabel] = useState("");

  const inputStyle: React.CSSProperties = { padding:"5px 10px", borderRadius:8, border:"1.5px solid #E5E7EB", fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:12, width:"100%" };
  const btnPrimary: React.CSSProperties = { padding:"5px 14px", borderRadius:8, border:"none", background:"#8B5CF6", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12, cursor:"pointer", flexShrink:0 };
  const btnSecondary: React.CSSProperties = { ...btnPrimary, background:"#F3F4F6", color:"#374151", border:"1.5px solid #E5E7EB" };
  const btnDanger: React.CSSProperties = { ...btnPrimary, background:"#FEE2E2", color:"#DC2626", border:"1.5px solid #FECACA" };
  const btnGreen: React.CSSProperties = { ...btnPrimary, background:"#10B981", fontSize:11 };

  return (
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
      {/* Groups */}
      <div>
        <h3 style={{ fontFamily:"'Fredoka One',cursive", color:"#1E1B4B", margin:"0 0 10px" }}>Groups</h3>
        <div style={{ background:"#F9FAFB", borderRadius:12, padding:12, border:"1.5px solid #E5E7EB", marginBottom:12 }}>
          <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12, marginBottom:6 }}>New group</div>
          <input style={{ ...inputStyle, marginBottom:6 }} placeholder="Group name" value={newGroupName} onChange={e => setNewGroupName(e.target.value)} />
          <EmojiPicker value={newGroupEmoji} onChange={setNewGroupEmoji} />
          <div style={{ margin:"6px 0" }}><ColorPicker value={newGroupSlot} onChange={setNewGroupSlot} /></div>
          <button style={btnPrimary} disabled={!newGroupName.trim() || createGroup.isPending}
            onClick={async () => {
              await createGroup.mutateAsync({ classId, input: { name: newGroupName.trim(), emoji: newGroupEmoji, colorSlot: newGroupSlot, sortOrder: groups.length, description: "" } });
              setNewGroupName("");
            }}>
            + Add Group
          </button>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          {groups.map(g => {
            const p = SW_PALETTE[g.colorSlot] ?? SW_PALETTE[0];
            return (
              <div key={g.id} style={{ background:"white", border:"1.5px solid #E5E7EB", borderRadius:10, padding:"8px 10px", display:"flex", alignItems:"center", gap:8 }}>
                <div style={{ width:4, height:32, borderRadius:2, background:`linear-gradient(${p.from},${p.to})`, flexShrink:0 }} />
                {editGroupId === g.id ? (
                  <div style={{ flex:1, display:"flex", flexDirection:"column", gap:6 }}>
                    <input style={inputStyle} value={editGroupData.name ?? g.name} onChange={e => setEditGroupData(d => ({ ...d, name: e.target.value }))} />
                    <EmojiPicker value={editGroupData.emoji ?? g.emoji} onChange={v => setEditGroupData(d => ({ ...d, emoji: v }))} />
                    <ColorPicker value={editGroupData.colorSlot ?? g.colorSlot} onChange={v => setEditGroupData(d => ({ ...d, colorSlot: v }))} />
                    <div style={{ display:"flex", gap:6 }}>
                      <button style={btnPrimary} onClick={async () => {
                        await updateGroup.mutateAsync({ id: g.id, patch: editGroupData });
                        setEditGroupId(null); setEditGroupData({});
                      }}>Save</button>
                      <button style={btnSecondary} onClick={() => { setEditGroupId(null); setEditGroupData({}); }}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <span style={{ fontSize:18 }}>{g.emoji}</span>
                    <span style={{ flex:1, fontFamily:"'Fredoka One',cursive", fontSize:14 }}>{g.name}</span>
                    <button style={btnSecondary} onClick={() => { setEditGroupId(g.id); setEditGroupData({ name: g.name, emoji: g.emoji, colorSlot: g.colorSlot }); }}>Edit</button>
                    <button style={btnDanger} onClick={() => { if (confirm(`Delete group "${g.name}"? This will delete all its words.`)) deleteGroup.mutate(g.id); }}>✕</button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Weeks */}
      <div>
        <h3 style={{ fontFamily:"'Fredoka One',cursive", color:"#1E1B4B", margin:"0 0 10px" }}>Weeks</h3>
        <div style={{ background:"#F9FAFB", borderRadius:12, padding:12, border:"1.5px solid #E5E7EB", marginBottom:12 }}>
          <div style={{ fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12, marginBottom:6 }}>New week</div>
          <div style={{ display:"flex", gap:6, marginBottom:6 }}>
            <input style={inputStyle} placeholder="Label (e.g. Week 4)" value={newWeekLabel} onChange={e => setNewWeekLabel(e.target.value)} />
            <input style={{ ...inputStyle, maxWidth:110 }} placeholder="Dates" value={newWeekDate} onChange={e => setNewWeekDate(e.target.value)} />
          </div>
          <button style={btnPrimary} disabled={!newWeekLabel.trim() || createWeek.isPending}
            onClick={async () => {
              await createWeek.mutateAsync({ classId, input: { label: newWeekLabel.trim(), dateRange: newWeekDate.trim(), sortOrder: weeks.length, isActive: false } });
              setNewWeekLabel(""); setNewWeekDate("");
            }}>
            + Add Week
          </button>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          {weeks.map(w => (
            <div key={w.id} style={{ background: w.isActive ? "#F0FDF4" : "white", border:`1.5px solid ${w.isActive ? "#86EFAC" : "#E5E7EB"}`, borderRadius:10, padding:"8px 10px", display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
              {editWeekId === w.id ? (
                <div style={{ flex:1, display:"flex", gap:6, flexWrap:"wrap" }}>
                  <input style={{ ...inputStyle, flex:1, minWidth:100 }} value={editWeekData.label ?? w.label} onChange={e => setEditWeekData(d => ({ ...d, label: e.target.value }))} />
                  <input style={{ ...inputStyle, maxWidth:100 }} value={editWeekData.dateRange ?? w.dateRange} onChange={e => setEditWeekData(d => ({ ...d, dateRange: e.target.value }))} placeholder="Dates" />
                  <button style={btnPrimary} onClick={async () => {
                    await updateWeek.mutateAsync({ id: w.id, patch: editWeekData });
                    setEditWeekId(null); setEditWeekData({});
                  }}>Save</button>
                  <button style={btnSecondary} onClick={() => { setEditWeekId(null); setEditWeekData({}); }}>Cancel</button>
                </div>
              ) : dupWeekId === w.id ? (
                <div style={{ flex:1, display:"flex", gap:6 }}>
                  <input style={inputStyle} value={dupWeekLabel} onChange={e => setDupWeekLabel(e.target.value)} placeholder="New week label" autoFocus />
                  <button style={btnPrimary} onClick={async () => {
                    await duplicateWeek.mutateAsync({ id: w.id, label: dupWeekLabel.trim() });
                    setDupWeekId(null); setDupWeekLabel("");
                  }}>Duplicate</button>
                  <button style={btnSecondary} onClick={() => setDupWeekId(null)}>Cancel</button>
                </div>
              ) : (
                <>
                  <div style={{ flex:1 }}>
                    <div style={{ fontFamily:"'Fredoka One',cursive", fontSize:14 }}>{w.label}</div>
                    {w.dateRange && <div style={{ fontSize:10, color:"#9CA3AF" }}>{w.dateRange}</div>}
                  </div>
                  {w.isActive && <span style={{ background:"#10B981", color:"white", borderRadius:6, padding:"2px 8px", fontSize:10, fontWeight:700 }}>ACTIVE</span>}
                  <button style={btnGreen} onClick={() => activateWeek.mutate({ weekId: w.id, classId })}>Set Active</button>
                  <button style={btnSecondary} onClick={() => { setEditWeekId(w.id); setEditWeekData({ label: w.label, dateRange: w.dateRange }); }}>Edit</button>
                  <button style={btnSecondary} onClick={() => { setDupWeekId(w.id); setDupWeekLabel(w.label + " (copy)"); }}>Copy</button>
                  <button style={btnDanger} onClick={() => { if (confirm(`Delete week "${w.label}" and all its words?`)) deleteWeek.mutate(w.id); }}>✕</button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Word editor tab ──────────────────────────────────────────────────────────
function WordEditorTab({ classId }: { classId: number }) {
  const { data: groups = [] } = useGroups(classId);
  const { data: weeks = [] } = useWeeks(classId);
  const [selWeekId, setSelWeekId] = useState<number | null>(null);
  const [selGroupId, setSelGroupId] = useState<number | null>(null);
  const activeWeekId = selWeekId ?? weeks.find(w => w.isActive)?.id ?? weeks[0]?.id ?? null;
  const activeGroupId = selGroupId ?? groups[0]?.id ?? null;

  const { data: words = [] } = useWords(activeWeekId, activeGroupId ?? undefined);
  const createWord = useCreateWord();
  const updateWord = useUpdateWord();
  const deleteWord = useDeleteWord();

  const [editId, setEditId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<SwWord>>({});
  const [bulkText, setBulkText] = useState("");
  const [showBulk, setShowBulk] = useState(false);

  const inputStyle: React.CSSProperties = { padding:"4px 8px", borderRadius:6, border:"1.5px solid #E5E7EB", fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:11, width:"100%", boxSizing:"border-box" };
  const btnSmall: React.CSSProperties = { padding:"3px 10px", borderRadius:6, border:"none", background:"#8B5CF6", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:11, cursor:"pointer" };

  const groupedWords = words.filter(w => w.groupId === activeGroupId);
  const groupPattern = groupedWords[0]?.focusPattern ?? "";

  async function addBlankWord() {
    if (!activeWeekId || !activeGroupId) return;
    await createWord.mutateAsync({
      weekId: activeWeekId, groupId: activeGroupId,
      word: "", focusPattern: groupPattern,
      sortOrder: groupedWords.length,
    } as any);
  }

  async function handleBulkPaste() {
    if (!activeWeekId || !activeGroupId || !bulkText.trim()) return;
    const lines = bulkText.split("\n").map(l => l.trim()).filter(Boolean);
    for (let i = 0; i < lines.length; i++) {
      await createWord.mutateAsync({
        weekId: activeWeekId, groupId: activeGroupId,
        word: lines[i], focusPattern: groupPattern,
        sortOrder: groupedWords.length + i,
      } as any);
    }
    setBulkText(""); setShowBulk(false);
  }

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
      {/* Selectors */}
      <div style={{ display:"flex", gap:10, flexWrap:"wrap", alignItems:"center" }}>
        <select style={{ ...inputStyle, maxWidth:180 }} value={activeWeekId ?? ""} onChange={e => setSelWeekId(Number(e.target.value))}>
          {weeks.map(w => <option key={w.id} value={w.id}>{w.label}{w.isActive ? " ✓" : ""}</option>)}
        </select>
        <div style={{ display:"flex", gap:6 }}>
          {groups.map(g => {
            const p = SW_PALETTE[g.colorSlot] ?? SW_PALETTE[0];
            return (
              <button key={g.id} onClick={() => setSelGroupId(g.id)}
                style={{ padding:"5px 14px", borderRadius:20, border:`2px solid ${activeGroupId === g.id ? p.from : "#E5E7EB"}`, background:activeGroupId === g.id ? `linear-gradient(135deg,${p.from},${p.to})` : "white", color:activeGroupId === g.id ? "white" : "#374151", fontFamily:"'Fredoka One',cursive", fontSize:13, cursor:"pointer" }}>
                {g.emoji} {g.name}
              </button>
            );
          })}
        </div>
        <button style={{ ...btnSmall, marginLeft:"auto" }} onClick={addBlankWord}>+ Add word</button>
        <button style={{ ...btnSmall, background:"#F0F9FF", color:"#0EA5E9", border:"1.5px solid #BAE6FD" }} onClick={() => setShowBulk(v => !v)}>
          📋 Bulk paste
        </button>
      </div>

      {/* Bulk paste area */}
      {showBulk && (
        <div style={{ background:"#F9FAFB", border:"1.5px solid #E5E7EB", borderRadius:10, padding:10 }}>
          <div style={{ fontFamily:"'Nunito',sans-serif", fontSize:12, fontWeight:700, marginBottom:6, color:"#374151" }}>Paste words — one per line</div>
          <textarea rows={5} style={{ ...inputStyle, resize:"vertical", fontFamily:"monospace" }} value={bulkText} onChange={e => setBulkText(e.target.value)} placeholder={"patient\nstation\nposition\n..."} />
          <div style={{ display:"flex", gap:8, marginTop:6 }}>
            <button style={btnSmall} onClick={handleBulkPaste}>Add all</button>
            <button style={{ ...btnSmall, background:"#F3F4F6", color:"#374151" }} onClick={() => setShowBulk(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Shared pattern editor */}
      {groupedWords.length > 0 && (
        <div style={{ display:"flex", gap:8, alignItems:"center", background:"#F5F3FF", borderRadius:8, padding:"6px 10px" }}>
          <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:11, fontWeight:800, color:"#7C3AED", whiteSpace:"nowrap" }}>Group pattern:</span>
          <input style={{ ...inputStyle, maxWidth:200 }} defaultValue={groupPattern}
            onBlur={async e => {
              const val = e.target.value.trim();
              if (val !== groupPattern) {
                for (const w of groupedWords) await updateWord.mutateAsync({ id: w.id, patch: { focusPattern: val } });
              }
            }} placeholder="e.g. ti = /sh/" />
        </div>
      )}

      {/* Word table */}
      <div style={{ overflowX:"auto" }}>
        <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11 }}>
          <thead>
            <tr style={{ background:"#F9FAFB" }}>
              {["Word","HL Pattern","Meaning","Tip","Dictation","Incorrect form","Actions"].map(h => (
                <th key={h} style={{ padding:"5px 8px", textAlign:"left", fontFamily:"'Nunito',sans-serif", fontWeight:800, color:"#374151", borderBottom:"2px solid #E5E7EB", whiteSpace:"nowrap" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groupedWords.map(w => (
              <tr key={w.id} style={{ borderBottom:"1px solid #F3F4F6" }}>
                {editId === w.id ? (
                  <>
                    {["word","hlPattern","meaning","tip","dictationSentence","incorrectForm"].map(f => (
                      <td key={f} style={{ padding:"3px 4px" }}>
                        <input style={inputStyle} value={(editData as any)[f] ?? (w as any)[f] ?? ""} onChange={e => setEditData(d => ({ ...d, [f]: e.target.value || null }))} />
                      </td>
                    ))}
                    <td style={{ padding:"3px 4px", whiteSpace:"nowrap" }}>
                      <button style={btnSmall} onClick={async () => { await updateWord.mutateAsync({ id: w.id, patch: editData }); setEditId(null); setEditData({}); }}>Save</button>
                      {" "}
                      <button style={{ ...btnSmall, background:"#F3F4F6", color:"#374151" }} onClick={() => { setEditId(null); setEditData({}); }}>✕</button>
                    </td>
                  </>
                ) : (
                  <>
                    {[w.word, w.hlPattern, w.meaning, w.tip, w.dictationSentence, w.incorrectForm].map((val, ci) => (
                      <td key={ci} style={{ padding:"5px 8px", color: val ? "#1F2937" : "#D1D5DB", maxWidth:160, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                        {val || "—"}
                      </td>
                    ))}
                    <td style={{ padding:"3px 4px", whiteSpace:"nowrap" }}>
                      <button style={{ ...btnSmall, background:"#F0F9FF", color:"#0EA5E9" }} onClick={() => { setEditId(w.id); setEditData({}); }}>Edit</button>
                      {" "}
                      <button style={{ ...btnSmall, background:"#FEE2E2", color:"#DC2626" }} onClick={() => { if (confirm("Delete this word?")) deleteWord.mutate(w.id); }}>✕</button>
                    </td>
                  </>
                )}
              </tr>
            ))}
            {groupedWords.length === 0 && (
              <tr><td colSpan={7} style={{ padding:20, textAlign:"center", color:"#9CA3AF", fontFamily:"'Nunito',sans-serif", fontStyle:"italic" }}>No words yet. Add one above or use Import.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Import / Export tab ──────────────────────────────────────────────────────
function ImportExportTab({ classId }: { classId: number }) {
  const { data: weeks = [] } = useWeeks(classId);
  const parseCSV = useParseCSV();
  const confirmImport = useConfirmImport();

  const [csvText, setCsvText] = useState("");
  const [mode, setMode] = useState<"append" | "replace">("append");
  const [preview, setPreview] = useState<SwImportPreview | null>(null);
  const [importDone, setImportDone] = useState<{ inserted: number; created: { weeks: number; groups: number } } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const inputStyle: React.CSSProperties = { padding:"5px 10px", borderRadius:8, border:"1.5px solid #E5E7EB", fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:12, width:"100%" };
  const btnPrimary: React.CSSProperties = { padding:"6px 16px", borderRadius:8, border:"none", background:"#8B5CF6", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12, cursor:"pointer" };
  const btnSecondary: React.CSSProperties = { ...btnPrimary, background:"#F3F4F6", color:"#374151", border:"1.5px solid #E5E7EB" };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
      {/* Import */}
      <div>
        <h3 style={{ fontFamily:"'Fredoka One',cursive", color:"#1E1B4B", margin:"0 0 10px" }}>Import words</h3>

        <div style={{ background:"#F5F3FF", border:"1.5px solid #DDD6FE", borderRadius:12, padding:12, marginBottom:12, fontSize:11, fontFamily:"'Nunito',sans-serif", lineHeight:1.7 }}>
          <strong>Simple CSV format (minimum):</strong><br />
          <code style={{ background:"#EDE9FE", padding:"2px 6px", borderRadius:4 }}>week,group,word</code><br />
          <strong>Extended format:</strong><br />
          <code style={{ background:"#EDE9FE", padding:"2px 6px", borderRadius:4 }}>week,group,word,focusPattern,hlPattern,meaning,tip,syllables,stem1,stem2,stem3,dictation,incorrectForm,sortCategory</code><br />
          Syllables: use · or | separator (e.g. <code>pa·tient</code>). Missing groups/weeks are created automatically.
        </div>

        <div style={{ display:"flex", gap:8, marginBottom:8, flexWrap:"wrap" }}>
          <button style={btnSecondary} onClick={() => fileRef.current?.click()}>📂 Load file</button>
          <input ref={fileRef} type="file" accept=".csv,.txt" style={{ display:"none" }}
            onChange={e => {
              const f = e.target.files?.[0];
              if (!f) return;
              const reader = new FileReader();
              reader.onload = ev => setCsvText(String(ev.target?.result ?? ""));
              reader.readAsText(f);
            }} />
          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
            <span style={{ fontFamily:"'Nunito',sans-serif", fontSize:11, fontWeight:700 }}>Mode:</span>
            <select style={{ ...inputStyle, width:"auto" }} value={mode} onChange={e => setMode(e.target.value as "append" | "replace")}>
              <option value="append">Append (keep existing)</option>
              <option value="replace">Replace (overwrite by week+group)</option>
            </select>
          </div>
        </div>

        <textarea rows={8} style={{ ...inputStyle, fontFamily:"monospace", fontSize:11, resize:"vertical" }}
          placeholder={"week,group,word\nWeek 4,Super Spellers,patient\nWeek 4,Super Spellers,station\n..."}
          value={csvText} onChange={e => { setCsvText(e.target.value); setPreview(null); setImportDone(null); }} />

        <div style={{ display:"flex", gap:8, marginTop:8 }}>
          <button style={btnPrimary} disabled={!csvText.trim() || parseCSV.isPending}
            onClick={async () => {
              const result = await parseCSV.mutateAsync(csvText);
              setPreview(result as any); setImportDone(null);
            }}>
            🔍 Parse & Preview
          </button>
          {preview && preview.errors.length === 0 && (
            <button style={{ ...btnPrimary, background:"#10B981" }} disabled={confirmImport.isPending}
              onClick={async () => {
                const result = await confirmImport.mutateAsync({ classId, rows: (preview as any).rows, mode });
                setImportDone(result as any); setPreview(null); setCsvText("");
              }}>
              ✓ Confirm Import ({(preview as any).rows?.length} rows)
            </button>
          )}
        </div>

        {/* Preview */}
        {preview && (
          <div style={{ marginTop:12, borderRadius:10, border:"1.5px solid #E5E7EB", overflow:"hidden" }}>
            {(preview as any).errors?.length > 0 && (
              <div style={{ background:"#FEF2F2", padding:"8px 12px", borderBottom:"1.5px solid #FECACA" }}>
                <strong style={{ color:"#DC2626", fontSize:11 }}>Errors:</strong>
                <ul style={{ margin:"4px 0 0 16px", fontSize:11, color:"#DC2626" }}>
                  {(preview as any).errors.map((e: string, i: number) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            )}
            {(preview as any).newWeeks?.length > 0 && (
              <div style={{ background:"#F0FDF4", padding:"6px 12px", fontSize:11, color:"#15803D", borderBottom:"1px solid #BBF7D0" }}>
                Will create weeks: {(preview as any).newWeeks.join(", ")}
              </div>
            )}
            {(preview as any).newGroups?.length > 0 && (
              <div style={{ background:"#F0FDF4", padding:"6px 12px", fontSize:11, color:"#15803D", borderBottom:"1px solid #BBF7D0" }}>
                Will create groups: {(preview as any).newGroups.join(", ")}
              </div>
            )}
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11 }}>
              <thead>
                <tr style={{ background:"#F9FAFB" }}>
                  {["Week","Group","Word","Pattern","HL","Meaning","Dictation"].map(h => (
                    <th key={h} style={{ padding:"4px 8px", textAlign:"left", fontFamily:"'Nunito',sans-serif", fontWeight:800, color:"#374151", borderBottom:"2px solid #E5E7EB" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(preview as any).rows?.slice(0, 30).map((r: any, i: number) => (
                  <tr key={i} style={{ borderBottom:"1px solid #F3F4F6", background:r._error ? "#FEF2F2" : "white" }}>
                    <td style={{ padding:"3px 8px" }}>{r.weekLabel}</td>
                    <td style={{ padding:"3px 8px" }}>{r.groupName}</td>
                    <td style={{ padding:"3px 8px", fontWeight:700 }}>{r.word}</td>
                    <td style={{ padding:"3px 8px", color:"#6B7280" }}>{r.focusPattern || "—"}</td>
                    <td style={{ padding:"3px 8px", color:"#6B7280" }}>{r.hlPattern || "—"}</td>
                    <td style={{ padding:"3px 8px", color:"#6B7280" }}>{r.meaning || "—"}</td>
                    <td style={{ padding:"3px 8px", color:"#6B7280", maxWidth:160, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.dictationSentence || "—"}</td>
                  </tr>
                ))}
                {(preview as any).rows?.length > 30 && (
                  <tr><td colSpan={7} style={{ padding:"4px 8px", color:"#9CA3AF", fontStyle:"italic", textAlign:"center" }}>… and {(preview as any).rows.length - 30} more rows</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {importDone && (
          <div style={{ marginTop:10, background:"#F0FDF4", border:"1.5px solid #86EFAC", borderRadius:10, padding:"10px 14px", fontFamily:"'Nunito',sans-serif", fontSize:12, color:"#15803D" }}>
            ✓ Import complete — {importDone.inserted} words added.
            {importDone.created.weeks > 0 && ` Created ${importDone.created.weeks} new weeks.`}
            {importDone.created.groups > 0 && ` Created ${importDone.created.groups} new groups.`}
          </div>
        )}
      </div>

      {/* Export */}
      <div>
        <h3 style={{ fontFamily:"'Fredoka One',cursive", color:"#1E1B4B", margin:"0 0 10px" }}>Export</h3>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
          <button style={{ padding:"7px 16px", borderRadius:8, border:"1.5px solid #BBF7D0", background:"#F0FDF4", color:"#15803D", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12, cursor:"pointer" }}
            onClick={() => exportCSV(classId)}>
            ⬇️ Export all ({weeks.length} weeks)
          </button>
          {weeks.find(w => w.isActive) && (
            <button style={{ padding:"7px 16px", borderRadius:8, border:"1.5px solid #BAE6FD", background:"#F0F9FF", color:"#0284C7", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:12, cursor:"pointer" }}
              onClick={() => exportCSV(classId, weeks.find(w => w.isActive)!.id)}>
              ⬇️ Export current week only
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Admin Panel ─────────────────────────────────────────────────────────
export interface AdminPanelProps {
  open: boolean;
  onClose: () => void;
  activeClassId: number | null;
  onSetActiveClass: (id: number) => void;
}

export default function AdminPanel({ open, onClose, activeClassId, onSetActiveClass }: AdminPanelProps) {
  const [tab, setTab] = useState<"class" | "groups" | "words" | "import">("class");

  if (!open) return null;

  const tabStyle = (t: string): React.CSSProperties => ({
    padding:"8px 18px", borderRadius:"10px 10px 0 0", border:"none",
    background: tab === t ? "white" : "#F9FAFB",
    borderBottom: tab === t ? "2px solid white" : "2px solid #E5E7EB",
    fontFamily:"'Fredoka One',cursive", fontSize:14,
    color: tab === t ? "#1E1B4B" : "#6B7280",
    cursor:"pointer", marginBottom:-2,
  });

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"flex-start", justifyContent:"center", zIndex:9999, padding:"20px 16px", overflowY:"auto" }}>
      <div onClick={e => e.stopPropagation()} style={{ width:"min(1060px,98vw)", borderRadius:20, background:"white", border:"1px solid #E5E7EB", boxShadow:"0 24px 80px rgba(0,0,0,0.22)", minHeight:400 }}>
        {/* Header */}
        <div style={{ padding:"12px 18px", background:"linear-gradient(135deg,#A78BFA,#8B5CF6)", borderRadius:"20px 20px 0 0", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ fontFamily:"'Fredoka One',cursive", color:"white", fontSize:20 }}>⚙️ Admin Panel</div>
          <button onClick={onClose} style={{ padding:"5px 12px", borderRadius:10, border:"2px solid rgba(255,255,255,0.4)", background:"rgba(0,0,0,0.2)", color:"white", fontFamily:"'Nunito',sans-serif", fontWeight:900, fontSize:12, cursor:"pointer" }}>✕ Close</button>
        </div>

        {/* Tabs */}
        <div style={{ borderBottom:"2px solid #E5E7EB", padding:"0 18px", display:"flex", gap:4 }}>
          <button style={tabStyle("class")} onClick={() => setTab("class")}>📚 Classes</button>
          {activeClassId && <>
            <button style={tabStyle("groups")} onClick={() => setTab("groups")}>👥 Groups & Weeks</button>
            <button style={tabStyle("words")} onClick={() => setTab("words")}>📝 Words</button>
            <button style={tabStyle("import")} onClick={() => setTab("import")}>⬆️ Import / Export</button>
          </>}
        </div>

        {/* Tab content */}
        <div style={{ padding:18 }}>
          {tab === "class" && <ClassTab activeClassId={activeClassId} onSetActiveClass={id => { onSetActiveClass(id); setTab("groups"); }} />}
          {tab === "groups" && activeClassId && <GroupsWeeksTab classId={activeClassId} />}
          {tab === "words"  && activeClassId && <WordEditorTab classId={activeClassId} />}
          {tab === "import" && activeClassId && <ImportExportTab classId={activeClassId} />}
        </div>
      </div>
    </div>
  );
}
