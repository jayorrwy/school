import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowLeft, Copy, Download, FileJson, KeyRound, Lock, MoveDown, MoveUp, Plus, Save, ShieldCheck, Trash2, Upload, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useHubSettings } from "@/modules/hub-settings/context";
import { isFlashRecallTeacherAuthed, setFlashRecallTeacherAuthed } from "@/modules/flash-recall/auth";
import {
  blankListRecord,
  defaultFlashRecallSettings,
  deleteFlashRecallList,
  downloadText,
  exportListToCsv,
  fetchFlashRecallLists,
  fetchFlashRecallSettings,
  normalizeListRecord,
  parseCsvWordEntries,
  reorderFlashRecallLists,
  saveFlashRecallList,
  saveFlashRecallSettings,
  STARTER_LISTS,
  type FlashRecallListRecord,
  type FlashRecallSettings,
} from "@/modules/flash-recall/store";

export default function FlashRecallDashboardPage() {
  const queryClient = useQueryClient();
  const { schoolName, classYear } = useHubSettings();
  const listsQuery = useQuery({ queryKey: ["flash-recall-lists"], queryFn: fetchFlashRecallLists });
  const settingsQuery = useQuery({ queryKey: ["flash-recall-settings"], queryFn: fetchFlashRecallSettings });
  const lists = listsQuery.data ?? [];
  const settings = settingsQuery.data ?? defaultFlashRecallSettings();

  const [pinValue, setPinValue] = useState("");
  const [pinError, setPinError] = useState("");
  const [selectedListId, setSelectedListId] = useState("");
  const [draft, setDraft] = useState<FlashRecallListRecord | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<FlashRecallSettings>(settings);
  const [search, setSearch] = useState("");
  const [bulkPaste, setBulkPaste] = useState("");
  const [jsonImport, setJsonImport] = useState("");
  const [saveFlash, setSaveFlash] = useState("");

  useEffect(() => setSettingsDraft(settings), [settings]);
  useEffect(() => {
    if (!selectedListId && lists[0]) setSelectedListId(lists[0].id);
  }, [lists, selectedListId]);
  useEffect(() => {
    const selected = lists.find((list) => list.id === selectedListId) ?? null;
    setDraft(selected ? JSON.parse(JSON.stringify(selected)) as FlashRecallListRecord : null);
  }, [lists, selectedListId]);

  const filteredLists = useMemo(() => {
    const query = search.trim().toLowerCase();
    return lists.filter((list) => !query || [list.title, list.subtitle, list.description, list.stageLabel, ...list.tags].join(" ").toLowerCase().includes(query));
  }, [lists, search]);

  function flashSaved(text: string) {
    setSaveFlash(text);
    window.setTimeout(() => setSaveFlash(""), 1400);
  }

  async function persistDraft(nextDraft = draft) {
    if (!nextDraft) return;
    const saved = await saveFlashRecallList(nextDraft, lists);
    await queryClient.invalidateQueries({ queryKey: ["flash-recall-lists"] });
    setSelectedListId(saved.id);
    flashSaved("List saved");
  }

  async function persistSettings() {
    await saveFlashRecallSettings(settingsDraft);
    queryClient.setQueryData(["flash-recall-settings"], settingsDraft);
    flashSaved("Defaults saved");
  }

  async function removeList(listId: string) {
    await deleteFlashRecallList(listId, lists);
    await queryClient.invalidateQueries({ queryKey: ["flash-recall-lists"] });
    setSelectedListId((prev) => (prev === listId ? lists.find((list) => list.id !== listId)?.id ?? "" : prev));
    flashSaved("List removed");
  }

  async function moveList(listId: string, direction: -1 | 1) {
    const index = lists.findIndex((list) => list.id === listId);
    if (index < 0) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= lists.length) return;
    const ids = lists.map((list) => list.id);
    [ids[index], ids[nextIndex]] = [ids[nextIndex], ids[index]];
    await reorderFlashRecallLists(ids, lists);
    await queryClient.invalidateQueries({ queryKey: ["flash-recall-lists"] });
  }

  function parseBulkPaste(text: string) {
    return text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const [word, ...rest] = line.includes("|") ? line.split("|") : line.split(",");
        return {
          id: `bulk-${Date.now()}-${index}`,
          word: word.trim(),
          sentence: rest.join(line.includes("|") ? "|" : ",").trim() || `${word.trim()} is used in this example sentence.`,
          phonicsClue: "",
          note: "",
        };
      })
      .filter((entry) => entry.word && entry.sentence);
  }

  function handleJsonImport() {
    try {
      const parsed = JSON.parse(jsonImport) as unknown;
      if (Array.isArray(parsed)) {
        Promise.all(parsed.map((item, index) => saveFlashRecallList(normalizeListRecord(item, STARTER_LISTS[index] ?? blankListRecord()), lists))).then(async () => {
          await queryClient.invalidateQueries({ queryKey: ["flash-recall-lists"] });
          setJsonImport("");
          flashSaved("JSON imported");
        });
        return;
      }
      void saveFlashRecallList(normalizeListRecord(parsed, blankListRecord()), lists).then(async (saved) => {
        await queryClient.invalidateQueries({ queryKey: ["flash-recall-lists"] });
        setSelectedListId(saved.id);
        setJsonImport("");
        flashSaved("JSON imported");
      });
    } catch {
      flashSaved("Import failed");
    }
  }

  if (!isFlashRecallTeacherAuthed()) {
    return (
      <div className="min-h-screen bg-[#f8f5ff] px-4 py-16">
        <div className="mx-auto max-w-md rounded-[32px] border border-white/80 bg-white/85 p-8 text-center shadow-[0_30px_80px_rgba(124,58,237,0.14)]">
          <ShieldCheck className="mx-auto h-10 w-10 text-violet-500" />
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900">Teacher dashboard PIN</h1>
          <p className="mt-3 text-sm font-semibold text-slate-500">Enter the Flash &amp; Recall PIN to manage lists and defaults.</p>
          <Input value={pinValue} onChange={(event) => setPinValue(event.target.value)} type="password" className="mt-5 h-12 rounded-full border-violet-100" />
          {pinError ? <p className="mt-3 text-sm font-semibold text-rose-600">{pinError}</p> : null}
          <div className="mt-6 flex justify-center gap-3">
            <Button type="button" variant="outline" className="rounded-full border-violet-100" asChild><Link href="/flash-recall">Back</Link></Button>
            <Button type="button" className="rounded-full bg-slate-900 text-white hover:bg-slate-800" onClick={() => {
              if (pinValue.trim() === settings.pin) {
                setFlashRecallTeacherAuthed(true);
                queryClient.invalidateQueries({ queryKey: ["flash-recall-settings"] });
                return;
              }
              setPinError("Incorrect PIN");
            }}><Lock className="mr-2 h-4 w-4" /> Enter</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f5ff] px-4 py-5 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-[1600px]">
        <header className="mb-6 rounded-[36px] border border-white/80 bg-white/82 px-6 py-5 shadow-[0_30px_80px_rgba(124,58,237,0.12)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href="/flash-recall" className="inline-flex h-12 items-center rounded-full border border-violet-100 bg-white px-4 font-bold text-violet-700 hover:bg-violet-50"><ArrowLeft className="mr-2 h-4 w-4" /> Flash &amp; Recall</Link>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-violet-400">Teacher dashboard</p>
                <h1 className="text-4xl font-black tracking-tight">Flash &amp; Recall Studio</h1>
                <p className="mt-1 text-sm font-semibold text-slate-500">{schoolName} · {classYear} · lists, imports and session defaults</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {saveFlash ? <span className="rounded-full bg-emerald-300 px-4 py-2 text-sm font-black text-emerald-950">{saveFlash}</span> : null}
              <Button type="button" variant="outline" className="rounded-full border-violet-100" onClick={() => { setFlashRecallTeacherAuthed(false); window.location.reload(); }}><KeyRound className="mr-2 h-4 w-4" /> Lock dashboard</Button>
            </div>
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[0.78fr_1.22fr_0.9fr]">
          <div className="rounded-[32px] border border-white/80 bg-white/82 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.12)]">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-xs font-black uppercase tracking-[0.22em] text-violet-400">List library</p><h2 className="mt-1 text-2xl font-black">Reusable word banks</h2></div>
              <Button type="button" className="rounded-full bg-violet-500 text-white hover:bg-violet-400" onClick={() => { const fresh = blankListRecord(); setDraft(fresh); setSelectedListId(fresh.id); }}><Plus className="mr-2 h-4 w-4" /> New list</Button>
            </div>
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search lists" className="mt-4 h-11 rounded-full border-violet-100" />
            <div className="mt-4 space-y-3">
              {filteredLists.map((list) => (
                <div key={list.id} className={`rounded-[24px] border p-4 ${selectedListId === list.id ? "border-violet-300 bg-violet-50 shadow-lg" : "border-slate-100 bg-white"}`}>
                  <button type="button" className="w-full text-left" onClick={() => setSelectedListId(list.id)}>
                    <span className="rounded-full border border-violet-200 bg-white px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-violet-500">{list.stageLabel}</span>
                    <h3 className="mt-3 text-xl font-black text-slate-900">{list.title}</h3>
                    <p className="mt-1 text-sm font-semibold text-slate-500">{list.wordCount} words · {list.subtitle}</p>
                  </button>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <TinyButton onClick={() => moveList(list.id, -1)} icon={<MoveUp className="h-4 w-4" />} />
                    <TinyButton onClick={() => moveList(list.id, 1)} icon={<MoveDown className="h-4 w-4" />} />
                    <TinyButton onClick={() => {
                      const copy: FlashRecallListRecord = {
                        ...list,
                        id: `${list.id}-copy-${Date.now()}`,
                        title: `${list.title} Copy`,
                        isStarter: false,
                        updatedAt: new Date().toISOString(),
                        words: list.words.map((entry, index) => ({ ...entry, id: `${entry.id}-${Date.now()}-${index}` })),
                      };
                      void saveFlashRecallList(copy, lists).then(async () => {
                        await queryClient.invalidateQueries({ queryKey: ["flash-recall-lists"] });
                        flashSaved("List duplicated");
                      });
                    }} icon={<Copy className="h-4 w-4" />} />
                    <TinyButton onClick={() => void removeList(list.id)} icon={<Trash2 className="h-4 w-4" />} danger />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[32px] border border-white/80 bg-white/82 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.12)]">
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-xs font-black uppercase tracking-[0.22em] text-violet-400">Create / edit list</p><h2 className="mt-1 text-2xl font-black">List editor</h2></div>
                <Button type="button" className="rounded-full bg-slate-900 text-white hover:bg-slate-800" onClick={() => void persistDraft()}><Save className="mr-2 h-4 w-4" /> Save list</Button>
              </div>

              {draft ? (
                <div className="mt-5 space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Title"><Input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                    <Field label="Subtitle"><Input value={draft.subtitle} onChange={(event) => setDraft({ ...draft, subtitle: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                    <Field label="Stage label"><Input value={draft.stageLabel} onChange={(event) => setDraft({ ...draft, stageLabel: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                    <Field label="Tags (comma separated)"><Input value={draft.tags.join(", ")} onChange={(event) => setDraft({ ...draft, tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean) })} className="rounded-2xl border-violet-100" /></Field>
                  </div>
                  <Field label="Description"><Textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="min-h-[84px] rounded-[22px] border-violet-100" /></Field>

                  <div className="rounded-[28px] border border-violet-100 bg-violet-50/60 p-4">
                    <div className="flex items-center justify-between"><p className="text-sm font-black uppercase tracking-[0.16em] text-violet-500">Words</p><Button type="button" variant="outline" className="rounded-full border-violet-100" onClick={() => setDraft({ ...draft, words: [...draft.words, { id: `word-${Date.now()}`, word: "", sentence: "", phonicsClue: "", note: "" }], wordCount: draft.words.length + 1 })}><Plus className="mr-2 h-4 w-4" /> Add word</Button></div>
                    <div className="mt-4 max-h-[520px] space-y-3 overflow-y-auto pr-1">
                      {draft.words.map((entry, index) => (
                        <div key={entry.id} className="rounded-[24px] border border-white bg-white p-4 shadow-sm">
                          <div className="grid gap-3 md:grid-cols-[0.85fr_1.3fr]">
                            <Input value={entry.word} onChange={(event) => { const next = [...draft.words]; next[index] = { ...entry, word: event.target.value }; setDraft({ ...draft, words: next, wordCount: next.length }); }} placeholder="Word" className="rounded-2xl border-violet-100" />
                            <Input value={entry.sentence} onChange={(event) => { const next = [...draft.words]; next[index] = { ...entry, sentence: event.target.value }; setDraft({ ...draft, words: next, wordCount: next.length }); }} placeholder="Sentence" className="rounded-2xl border-violet-100" />
                          </div>
                          <div className="mt-3 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
                            <Input value={entry.phonicsClue ?? ""} onChange={(event) => { const next = [...draft.words]; next[index] = { ...entry, phonicsClue: event.target.value }; setDraft({ ...draft, words: next, wordCount: next.length }); }} placeholder="Optional phonics clue" className="rounded-2xl border-violet-100" />
                            <Input value={entry.note ?? ""} onChange={(event) => { const next = [...draft.words]; next[index] = { ...entry, note: event.target.value }; setDraft({ ...draft, words: next, wordCount: next.length }); }} placeholder="Optional note" className="rounded-2xl border-violet-100" />
                            <Button type="button" variant="outline" className="rounded-2xl border-rose-100 text-rose-600 hover:bg-rose-50" onClick={() => { const next = draft.words.filter((_, itemIndex) => itemIndex !== index); setDraft({ ...draft, words: next, wordCount: next.length }); }}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : <p className="mt-5 text-sm font-semibold text-slate-500">Choose a list from the library or create a new one.</p>}
            </div>

            <div className="rounded-[32px] border border-white/80 bg-white/82 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.12)]">
              <div className="flex items-center gap-2"><WandSparkles className="h-5 w-5 text-fuchsia-500" /><h2 className="text-2xl font-black">Import / export</h2></div>
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div className="rounded-[24px] border border-violet-100 bg-violet-50/60 p-4">
                  <p className="text-sm font-black uppercase tracking-[0.16em] text-violet-500">Bulk paste</p>
                  <p className="mt-1 text-sm font-medium text-slate-500">Use one line per word. Format: <code>word | sentence</code> or <code>word,sentence</code>.</p>
                  <Textarea value={bulkPaste} onChange={(event) => setBulkPaste(event.target.value)} className="mt-3 min-h-[160px] rounded-[22px] border-violet-100 bg-white" />
                  <Button type="button" className="mt-3 rounded-full bg-violet-500 text-white hover:bg-violet-400" onClick={() => { if (!draft) return; const words = parseBulkPaste(bulkPaste); setDraft({ ...draft, words, wordCount: words.length }); flashSaved("Bulk paste loaded"); }}><Upload className="mr-2 h-4 w-4" /> Load into editor</Button>
                </div>
                <div className="rounded-[24px] border border-sky-100 bg-sky-50/60 p-4">
                  <p className="text-sm font-black uppercase tracking-[0.16em] text-sky-500">CSV and JSON</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <label className="inline-flex cursor-pointer items-center rounded-full border border-sky-100 bg-white px-4 py-2 text-sm font-black text-sky-700">
                      <Upload className="mr-2 h-4 w-4" /> Upload CSV
                      <input type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (!file || !draft) return; file.text().then((text) => { const words = parseCsvWordEntries(text); setDraft({ ...draft, words, wordCount: words.length }); flashSaved("CSV loaded into editor"); }); }} />
                    </label>
                    {draft ? <Button type="button" variant="outline" className="rounded-full border-sky-100" onClick={() => downloadText(`${draft.id}.csv`, exportListToCsv(draft), "text/csv;charset=utf-8")}><Download className="mr-2 h-4 w-4" /> Export CSV</Button> : null}
                    {draft ? <Button type="button" variant="outline" className="rounded-full border-sky-100" onClick={() => downloadText(`${draft.id}.json`, JSON.stringify(draft, null, 2), "application/json;charset=utf-8")}><FileJson className="mr-2 h-4 w-4" /> Export selected JSON</Button> : null}
                    <Button type="button" variant="outline" className="rounded-full border-sky-100" onClick={() => downloadText("flash-recall-lists.json", JSON.stringify(lists, null, 2), "application/json;charset=utf-8")}><Download className="mr-2 h-4 w-4" /> Export all JSON</Button>
                  </div>
                  <Textarea value={jsonImport} onChange={(event) => setJsonImport(event.target.value)} className="mt-4 min-h-[160px] rounded-[22px] border-sky-100 bg-white" placeholder="Paste one exported list object or an array of lists." />
                  <Button type="button" className="mt-3 rounded-full bg-sky-500 text-white hover:bg-sky-400" onClick={handleJsonImport}><Upload className="mr-2 h-4 w-4" /> Import JSON</Button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[32px] border border-white/80 bg-white/82 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.12)]">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-violet-400">Session defaults</p>
              <h2 className="mt-1 text-2xl font-black">What opens for the class</h2>
              <div className="mt-5 space-y-4">
                <Field label="Teacher PIN"><Input value={settingsDraft.pin} onChange={(event) => setSettingsDraft({ ...settingsDraft, pin: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                <Field label="Default list ID"><Input value={settingsDraft.defaultListId} onChange={(event) => setSettingsDraft({ ...settingsDraft, defaultListId: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                <Field label="Default word count"><Input type="number" min={5} max={20} value={settingsDraft.defaultCount} onChange={(event) => setSettingsDraft({ ...settingsDraft, defaultCount: Number(event.target.value) || 10 })} className="rounded-2xl border-violet-100" /></Field>
                <Field label="Default timer"><div className="flex flex-wrap gap-2">{(["hold", 2, 3, 5, 10] as const).map((timer) => <button key={String(timer)} type="button" onClick={() => setSettingsDraft({ ...settingsDraft, defaultTimer: timer })} className={`rounded-full border px-4 py-2 text-sm font-black ${settingsDraft.defaultTimer === timer ? "border-violet-400 bg-violet-500 text-white" : "border-violet-100 bg-violet-50 text-violet-700"}`}>{timer === "hold" ? "Hold" : `${timer}s`}</button>)}</div></Field>
                <label className="flex items-center justify-between rounded-[24px] border border-violet-100 bg-violet-50/60 px-4 py-3"><span className="text-sm font-bold text-slate-700">Show sentences by default</span><input type="checkbox" checked={settingsDraft.showSentencesByDefault} onChange={(event) => setSettingsDraft({ ...settingsDraft, showSentencesByDefault: event.target.checked })} /></label>
                <Button type="button" className="w-full rounded-full bg-slate-900 text-white hover:bg-slate-800" onClick={() => void persistSettings()}><Save className="mr-2 h-4 w-4" /> Save defaults</Button>
              </div>
            </div>

            <div className="rounded-[32px] border border-white/10 bg-gradient-to-br from-slate-900 via-violet-950 to-fuchsia-900 p-5 text-white shadow-[0_30px_80px_rgba(76,29,149,0.36)]">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-200/80">Studio notes</p>
              <h2 className="mt-1 text-2xl font-black">What changed in v1</h2>
              <ul className="mt-4 space-y-3 text-sm font-medium leading-6 text-white/75">
                <li>Starter P3 and P4 lists seed into the shared app store on first load.</li>
                <li>Custom lists now save through the same generic store pattern used elsewhere in the hub.</li>
                <li>The pupil route now ends with a real teacher-led recall stage instead of stopping after the flash cards.</li>
                <li>Rotation stays local per device so the board can keep moving without new backend schema work.</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function TinyButton({ onClick, icon, danger = false }: { onClick: () => void; icon: ReactNode; danger?: boolean }) {
  return <Button type="button" size="sm" variant="outline" className={`rounded-full ${danger ? "border-rose-100 text-rose-600 hover:bg-rose-50" : "border-violet-100"}`} onClick={onClick}>{icon}</Button>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-2"><span className="text-sm font-black uppercase tracking-[0.16em] text-slate-500">{label}</span>{children}</label>;
}
