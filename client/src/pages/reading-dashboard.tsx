import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  ArrowLeft,
  Copy,
  Download,
  FileJson,
  KeyRound,
  Lock,
  MoveDown,
  MoveUp,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useHubSettings } from "@/modules/hub-settings/context";
import { isReadingTeacherAuthed, setReadingTeacherAuthed } from "@/modules/reading/auth";
import {
  blankReadingPack,
  defaultReadingHubSettings,
  deleteReadingPack,
  downloadText,
  fetchReadingPacks,
  fetchReadingSettings,
  normalizeReadingPack,
  parseReadingPackJson,
  reorderReadingPacks,
  saveReadingPack,
  saveReadingSettings,
  STARTER_PACKS,
  type ReadingCategory,
  type ReadingHubSettings,
  type ReadingPackRecord,
} from "@/modules/reading/store";

const GAME_OPTIONS = [
  { id: "fio", label: "Fact / Inference / Opinion" },
  { id: "evidence", label: "Evidence Hunt" },
  { id: "sequence", label: "Sequence Surgery" },
  { id: "missing", label: "Missing Sentence" },
  { id: "wordchoice", label: "Word Choice Zoom" },
  { id: "prediction", label: "Prediction With Proof" },
] as const;

export default function ReadingDashboardPage() {
  const queryClient = useQueryClient();
  const { schoolName, classYear } = useHubSettings();
  const packsQuery = useQuery({ queryKey: ["reading-packs"], queryFn: fetchReadingPacks });
  const settingsQuery = useQuery({ queryKey: ["reading-settings"], queryFn: fetchReadingSettings });
  const packs = packsQuery.data ?? [];
  const settings = settingsQuery.data ?? defaultReadingHubSettings();

  const [pinValue, setPinValue] = useState("");
  const [pinError, setPinError] = useState("");
  const [selectedPackId, setSelectedPackId] = useState("");
  const [draft, setDraft] = useState<ReadingPackRecord | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<ReadingHubSettings>(settings);
  const [search, setSearch] = useState("");
  const [jsonImport, setJsonImport] = useState("");
  const [saveFlash, setSaveFlash] = useState("");

  useEffect(() => setSettingsDraft(settings), [settings]);
  useEffect(() => {
    if (!selectedPackId && packs[0]) setSelectedPackId(packs[0].id);
  }, [packs, selectedPackId]);
  useEffect(() => {
    const selected = packs.find((pack) => pack.id === selectedPackId) ?? null;
    setDraft(selected ? JSON.parse(JSON.stringify(selected)) as ReadingPackRecord : null);
  }, [packs, selectedPackId]);

  const filteredPacks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return packs.filter(
      (pack) =>
        !query ||
        [pack.title, pack.subtitle, pack.description, pack.stageLabel, pack.genre, ...pack.tags]
          .join(" ")
          .toLowerCase()
          .includes(query),
    );
  }, [packs, search]);

  function flashSaved(text: string) {
    setSaveFlash(text);
    window.setTimeout(() => setSaveFlash(""), 1500);
  }

  async function persistDraft(nextDraft = draft) {
    if (!nextDraft) return;
    const saved = await saveReadingPack(nextDraft, packs);
    await queryClient.invalidateQueries({ queryKey: ["reading-packs"] });
    setSelectedPackId(saved.id);
    flashSaved("Pack saved");
  }

  async function persistSettings() {
    await saveReadingSettings(settingsDraft);
    queryClient.setQueryData(["reading-settings"], settingsDraft);
    flashSaved("Defaults saved");
  }

  async function removePack(packId: string) {
    await deleteReadingPack(packId, packs);
    await queryClient.invalidateQueries({ queryKey: ["reading-packs"] });
    setSelectedPackId((prev) => (prev === packId ? packs.find((pack) => pack.id !== packId)?.id ?? "" : prev));
    flashSaved("Pack removed");
  }

  async function movePack(packId: string, direction: -1 | 1) {
    const index = packs.findIndex((pack) => pack.id === packId);
    if (index < 0) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= packs.length) return;
    const ids = packs.map((pack) => pack.id);
    [ids[index], ids[nextIndex]] = [ids[nextIndex], ids[index]];
    await reorderReadingPacks(ids, packs);
    await queryClient.invalidateQueries({ queryKey: ["reading-packs"] });
  }

  function handleJsonImport() {
    try {
      const parsed = parseReadingPackJson(jsonImport);
      const records = Array.isArray(parsed) ? parsed : [parsed];
      Promise.all(records.map((record) => saveReadingPack(record, packs))).then(async () => {
        await queryClient.invalidateQueries({ queryKey: ["reading-packs"] });
        setJsonImport("");
        flashSaved("JSON imported");
      });
    } catch {
      flashSaved("Import failed");
    }
  }

  if (!isReadingTeacherAuthed()) {
    return (
      <div className="min-h-screen bg-[#f8f5ff] px-4 py-16">
        <div className="mx-auto max-w-md rounded-[32px] border border-white/80 bg-white/85 p-8 text-center shadow-[0_30px_80px_rgba(124,58,237,0.14)]">
          <ShieldCheck className="mx-auto h-10 w-10 text-violet-500" />
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900">Teacher dashboard PIN</h1>
          <p className="mt-3 text-sm font-semibold text-slate-500">Enter the Comprehension Depth PIN to manage reading packs and defaults.</p>
          <Input value={pinValue} onChange={(event) => setPinValue(event.target.value)} type="password" className="mt-5 h-12 rounded-full border-violet-100" />
          {pinError ? <p className="mt-3 text-sm font-semibold text-rose-600">{pinError}</p> : null}
          <div className="mt-6 flex justify-center gap-3">
            <Button type="button" variant="outline" className="rounded-full border-violet-100" asChild><Link href="/reading">Back</Link></Button>
            <Button
              type="button"
              className="rounded-full bg-slate-900 text-white hover:bg-slate-800"
              onClick={() => {
                if (pinValue.trim() === settings.pin) {
                  setReadingTeacherAuthed(true);
                  queryClient.invalidateQueries({ queryKey: ["reading-settings"] });
                  return;
                }
                setPinError("Incorrect PIN");
              }}
            >
              <Lock className="mr-2 h-4 w-4" /> Enter
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f5ff] px-4 py-5 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-[1650px]">
        <header className="mb-6 rounded-[36px] border border-white/80 bg-white/82 px-6 py-5 shadow-[0_30px_80px_rgba(124,58,237,0.12)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href="/reading" className="inline-flex h-12 items-center rounded-full border border-violet-100 bg-white px-4 font-bold text-violet-700 hover:bg-violet-50"><ArrowLeft className="mr-2 h-4 w-4" /> Comprehension Depth</Link>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-violet-400">Teacher dashboard</p>
                <h1 className="text-4xl font-black tracking-tight">Reading Studio Packs</h1>
                <p className="mt-1 text-sm font-semibold text-slate-500">{schoolName} · {classYear} · texts, activities and board defaults</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {saveFlash ? <span className="rounded-full bg-emerald-300 px-4 py-2 text-sm font-black text-emerald-950">{saveFlash}</span> : null}
              <Button type="button" variant="outline" className="rounded-full border-violet-100" onClick={() => { setReadingTeacherAuthed(false); window.location.reload(); }}><KeyRound className="mr-2 h-4 w-4" /> Lock dashboard</Button>
            </div>
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[0.78fr_1.3fr_0.92fr]">
          <div className="rounded-[32px] border border-white/80 bg-white/82 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.12)]">
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-xs font-black uppercase tracking-[0.22em] text-violet-400">Pack library</p><h2 className="mt-1 text-2xl font-black">Reusable reading packs</h2></div>
              <Button type="button" className="rounded-full bg-violet-500 text-white hover:bg-violet-400" onClick={() => { const fresh = blankReadingPack(); setDraft(fresh); setSelectedPackId(fresh.id); }}><Plus className="mr-2 h-4 w-4" /> New pack</Button>
            </div>
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search packs" className="mt-4 h-11 rounded-full border-violet-100" />
            <div className="mt-4 space-y-3">
              {filteredPacks.map((pack) => (
                <div key={pack.id} className={`rounded-[24px] border p-4 ${selectedPackId === pack.id ? "border-violet-300 bg-violet-50 shadow-lg" : "border-slate-100 bg-white"}`}>
                  <button type="button" className="w-full text-left" onClick={() => setSelectedPackId(pack.id)}>
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full border border-violet-200 bg-white px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-violet-500">{pack.stageLabel}</span>
                      <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-sky-600">{pack.genre}</span>
                    </div>
                    <h3 className="mt-3 text-xl font-black text-slate-900">{pack.title}</h3>
                    <p className="mt-1 text-sm font-semibold text-slate-500">{pack.subtitle}</p>
                  </button>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <TinyButton onClick={() => movePack(pack.id, -1)} icon={<MoveUp className="h-4 w-4" />} />
                    <TinyButton onClick={() => movePack(pack.id, 1)} icon={<MoveDown className="h-4 w-4" />} />
                    <TinyButton onClick={() => {
                      const starterFallback = STARTER_PACKS.find((item) => item.id === pack.id) ?? blankReadingPack();
                      const copy = normalizeReadingPack(
                        {
                          ...pack,
                          id: `${pack.id}-copy-${Date.now()}`,
                          title: `${pack.title} Copy`,
                          isStarter: false,
                          updatedAt: new Date().toISOString(),
                        },
                        starterFallback,
                      );
                      void saveReadingPack(copy, packs).then(async () => {
                        await queryClient.invalidateQueries({ queryKey: ["reading-packs"] });
                        flashSaved("Pack duplicated");
                      });
                    }} icon={<Copy className="h-4 w-4" />} />
                    <TinyButton onClick={() => void removePack(pack.id)} icon={<Trash2 className="h-4 w-4" />} danger />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[32px] border border-white/80 bg-white/82 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.12)]">
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-xs font-black uppercase tracking-[0.22em] text-violet-400">Create / edit pack</p><h2 className="mt-1 text-2xl font-black">Pack editor</h2></div>
                <Button type="button" className="rounded-full bg-slate-900 text-white hover:bg-slate-800" onClick={() => void persistDraft()}><Save className="mr-2 h-4 w-4" /> Save pack</Button>
              </div>

              {draft ? (
                <div className="mt-5 space-y-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Title"><Input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                    <Field label="Subtitle"><Input value={draft.subtitle} onChange={(event) => setDraft({ ...draft, subtitle: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                    <Field label="Stage label"><Input value={draft.stageLabel} onChange={(event) => setDraft({ ...draft, stageLabel: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                    <Field label="Genre"><Input value={draft.genre} onChange={(event) => setDraft({ ...draft, genre: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                  </div>
                  <Field label="Tags (comma separated)"><Input value={draft.tags.join(", ")} onChange={(event) => setDraft({ ...draft, tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean) })} className="rounded-2xl border-violet-100" /></Field>
                  <Field label="Description"><Textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="min-h-[82px] rounded-[22px] border-violet-100" /></Field>
                  <Field label="Reading body"><Textarea value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })} className="min-h-[220px] rounded-[22px] border-violet-100" /></Field>

                  <div className="grid gap-4 xl:grid-cols-2">
                    <Field label="Evidence questions (one per line)"><Textarea value={draft.evidenceQuestions.join("\n")} onChange={(event) => setDraft({ ...draft, evidenceQuestions: lines(event.target.value) })} className="min-h-[140px] rounded-[22px] border-violet-100" /></Field>
                    <Field label="Sequence cards (one per line)"><Textarea value={draft.sequenceCards.join("\n")} onChange={(event) => setDraft({ ...draft, sequenceCards: lines(event.target.value) })} className="min-h-[140px] rounded-[22px] border-violet-100" /></Field>
                  </div>

                  <div className="rounded-[28px] border border-violet-100 bg-violet-50/60 p-4">
                    <div className="flex items-center justify-between"><p className="text-sm font-black uppercase tracking-[0.16em] text-violet-500">Fact / Inference / Opinion</p><Button type="button" variant="outline" className="rounded-full border-violet-100" onClick={() => setDraft({ ...draft, fioSort: [...draft.fioSort, { statement: "", category: "FACT", explain: "" }] })}><Plus className="mr-2 h-4 w-4" /> Add row</Button></div>
                    <div className="mt-4 space-y-3">
                      {draft.fioSort.map((item, index) => (
                        <div key={`${item.statement}-${index}`} className="rounded-[24px] border border-white bg-white p-4 shadow-sm">
                          <div className="grid gap-3 md:grid-cols-[1.3fr_0.6fr_1fr_auto]">
                            <Input value={item.statement} onChange={(event) => updateFioRow(index, { statement: event.target.value }, draft, setDraft)} placeholder="Statement" className="rounded-2xl border-violet-100" />
                            <select value={item.category} onChange={(event) => updateFioRow(index, { category: event.target.value as ReadingCategory }, draft, setDraft)} className="rounded-2xl border border-violet-100 px-3">
                              <option value="FACT">FACT</option>
                              <option value="INFERENCE">INFERENCE</option>
                              <option value="OPINION">OPINION</option>
                            </select>
                            <Input value={item.explain} onChange={(event) => updateFioRow(index, { explain: event.target.value }, draft, setDraft)} placeholder="Explanation" className="rounded-2xl border-violet-100" />
                            <Button type="button" variant="outline" className="rounded-2xl border-rose-100 text-rose-600 hover:bg-rose-50" onClick={() => setDraft({ ...draft, fioSort: draft.fioSort.filter((_, itemIndex) => itemIndex !== index) })}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 xl:grid-cols-2">
                    <div className="rounded-[28px] border border-orange-100 bg-orange-50/60 p-4">
                      <p className="text-sm font-black uppercase tracking-[0.16em] text-orange-500">Missing sentence</p>
                      <div className="mt-4 space-y-3">
                        <Field label="Gap text"><Textarea value={draft.missingSentence.gapText} onChange={(event) => setDraft({ ...draft, missingSentence: { ...draft.missingSentence, gapText: event.target.value } })} className="min-h-[92px] rounded-[22px] border-orange-100 bg-white" /></Field>
                        <Field label="Options (one per line)"><Textarea value={draft.missingSentence.options.join("\n")} onChange={(event) => setDraft({ ...draft, missingSentence: { ...draft.missingSentence, options: lines(event.target.value) } })} className="min-h-[120px] rounded-[22px] border-orange-100 bg-white" /></Field>
                        <Field label="Correct option index"><Input type="number" min={0} value={draft.missingSentence.answerIndex} onChange={(event) => setDraft({ ...draft, missingSentence: { ...draft.missingSentence, answerIndex: Number(event.target.value) || 0 } })} className="rounded-2xl border-orange-100 bg-white" /></Field>
                        <Field label="Explanation"><Textarea value={draft.missingSentence.explanation} onChange={(event) => setDraft({ ...draft, missingSentence: { ...draft.missingSentence, explanation: event.target.value } })} className="min-h-[92px] rounded-[22px] border-orange-100 bg-white" /></Field>
                      </div>
                    </div>

                    <div className="rounded-[28px] border border-fuchsia-100 bg-fuchsia-50/60 p-4">
                      <p className="text-sm font-black uppercase tracking-[0.16em] text-fuchsia-500">Word choice</p>
                      <div className="mt-4 space-y-3">
                        <Field label="Sentence"><Textarea value={draft.wordChoice.sentence} onChange={(event) => setDraft({ ...draft, wordChoice: { ...draft.wordChoice, sentence: event.target.value } })} className="min-h-[92px] rounded-[22px] border-fuchsia-100 bg-white" /></Field>
                        <Field label="Focus word"><Input value={draft.wordChoice.focusWord} onChange={(event) => setDraft({ ...draft, wordChoice: { ...draft.wordChoice, focusWord: event.target.value } })} className="rounded-2xl border-fuchsia-100 bg-white" /></Field>
                        <Field label="Questions (one per line)"><Textarea value={draft.wordChoice.questions.join("\n")} onChange={(event) => setDraft({ ...draft, wordChoice: { ...draft.wordChoice, questions: lines(event.target.value) } })} className="min-h-[110px] rounded-[22px] border-fuchsia-100 bg-white" /></Field>
                        <Field label="Alternatives (one per line)"><Textarea value={draft.wordChoice.alternatives.join("\n")} onChange={(event) => setDraft({ ...draft, wordChoice: { ...draft.wordChoice, alternatives: lines(event.target.value) } })} className="min-h-[110px] rounded-[22px] border-fuchsia-100 bg-white" /></Field>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 xl:grid-cols-2">
                    <Field label="Prediction chunks (separate chunks with a blank line)"><Textarea value={draft.predictionChunks.map((chunk) => chunk.join("\n")).join("\n\n")} onChange={(event) => setDraft({ ...draft, predictionChunks: parseChunks(event.target.value) })} className="min-h-[190px] rounded-[22px] border-violet-100" /></Field>
                    <div className="space-y-4">
                      <Field label="Vocabulary support (word | clue)"><Textarea value={(draft.vocabularySupport ?? []).map((item) => `${item.word} | ${item.clue}`).join("\n")} onChange={(event) => setDraft({ ...draft, vocabularySupport: parsePairs(event.target.value) })} className="min-h-[110px] rounded-[22px] border-violet-100" /></Field>
                      <Field label="Teacher notes"><Textarea value={draft.teacherNotes ?? ""} onChange={(event) => setDraft({ ...draft, teacherNotes: event.target.value })} className="min-h-[110px] rounded-[22px] border-violet-100" /></Field>
                    </div>
                  </div>
                </div>
              ) : <p className="mt-5 text-sm font-semibold text-slate-500">Choose a pack from the library or create a new one.</p>}
            </div>

            <div className="rounded-[32px] border border-white/80 bg-white/82 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.12)]">
              <div className="flex items-center gap-2"><FileJson className="h-5 w-5 text-fuchsia-500" /><h2 className="text-2xl font-black">Import / export</h2></div>
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div className="rounded-[24px] border border-sky-100 bg-sky-50/60 p-4">
                  <p className="text-sm font-black uppercase tracking-[0.16em] text-sky-500">JSON import</p>
                  <p className="mt-1 text-sm font-medium text-slate-500">Paste one exported pack object or an array of packs.</p>
                  <Textarea value={jsonImport} onChange={(event) => setJsonImport(event.target.value)} className="mt-4 min-h-[180px] rounded-[22px] border-sky-100 bg-white" />
                  <Button type="button" className="mt-3 rounded-full bg-sky-500 text-white hover:bg-sky-400" onClick={handleJsonImport}><Upload className="mr-2 h-4 w-4" /> Import JSON</Button>
                </div>
                <div className="rounded-[24px] border border-violet-100 bg-violet-50/60 p-4">
                  <p className="text-sm font-black uppercase tracking-[0.16em] text-violet-500">Export</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {draft ? <Button type="button" variant="outline" className="rounded-full border-violet-100" onClick={() => downloadText(`${draft.id}.json`, JSON.stringify(draft, null, 2), "application/json;charset=utf-8")}><Download className="mr-2 h-4 w-4" /> Export selected JSON</Button> : null}
                    <Button type="button" variant="outline" className="rounded-full border-violet-100" onClick={() => downloadText("reading-packs.json", JSON.stringify(packs, null, 2), "application/json;charset=utf-8")}><Download className="mr-2 h-4 w-4" /> Export all JSON</Button>
                  </div>
                  <div className="mt-5 rounded-[20px] border border-white bg-white p-4">
                    <p className="text-sm font-black uppercase tracking-[0.16em] text-violet-500">Bulk writing tip</p>
                    <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">Draft the reading body first, then fill each game section in order. This keeps every pack coherent instead of feeling auto-generated.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[32px] border border-white/80 bg-white/82 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.12)]">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-violet-400">Session defaults</p>
              <h2 className="mt-1 text-2xl font-black">What opens on the board</h2>
              <div className="mt-5 space-y-4">
                <Field label="Teacher PIN"><Input value={settingsDraft.pin} onChange={(event) => setSettingsDraft({ ...settingsDraft, pin: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                <Field label="Default pack ID"><Input value={settingsDraft.defaultPackId} onChange={(event) => setSettingsDraft({ ...settingsDraft, defaultPackId: event.target.value })} className="rounded-2xl border-violet-100" /></Field>
                <Field label="Default opening game">
                  <div className="flex flex-wrap gap-2">
                    {GAME_OPTIONS.map((game) => (
                      <button key={game.id} type="button" onClick={() => setSettingsDraft({ ...settingsDraft, defaultGame: game.id })} className={`rounded-full border px-4 py-2 text-sm font-black ${settingsDraft.defaultGame === game.id ? "border-violet-400 bg-violet-500 text-white" : "border-violet-100 bg-violet-50 text-violet-700"}`}>{game.label}</button>
                    ))}
                  </div>
                </Field>
                <label className="flex items-center justify-between rounded-[24px] border border-violet-100 bg-violet-50/60 px-4 py-3"><span className="text-sm font-bold text-slate-700">Remember last selected pack</span><input type="checkbox" checked={settingsDraft.rememberLastSelectedPack} onChange={(event) => setSettingsDraft({ ...settingsDraft, rememberLastSelectedPack: event.target.checked })} /></label>
                <Button type="button" className="w-full rounded-full bg-slate-900 text-white hover:bg-slate-800" onClick={() => void persistSettings()}><Save className="mr-2 h-4 w-4" /> Save defaults</Button>
              </div>
            </div>

            <div className="rounded-[32px] border border-white/10 bg-gradient-to-br from-slate-900 via-violet-950 to-fuchsia-900 p-5 text-white shadow-[0_30px_80px_rgba(76,29,149,0.36)]">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-200/80">Studio notes</p>
              <h2 className="mt-1 text-2xl font-black">What this redesign unlocks</h2>
              <ul className="mt-4 space-y-3 text-sm font-medium leading-6 text-white/75">
                <li>Starter packs seed into the shared app store on first load, then behave like editable teacher content.</li>
                <li>Every pack now carries all six activity types, so teachers can switch depth tasks without swapping tool.</li>
                <li>JSON import and export makes it practical to reuse texts across stages, topics, and school years.</li>
                <li>The board route is now class-agnostic: stage labels, genres, and tags come from pack metadata.</li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function lines(value: string) {
  return value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function parseChunks(value: string) {
  return value
    .split(/\r?\n\r?\n/)
    .map((chunk) => lines(chunk))
    .filter((chunk) => chunk.length > 0);
}

function parsePairs(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [word, ...rest] = line.includes("|") ? line.split("|") : line.split(",");
      return { word: word.trim(), clue: rest.join(line.includes("|") ? "|" : ",").trim() };
    })
    .filter((item) => item.word && item.clue);
}

function updateFioRow(
  index: number,
  patch: Partial<{ statement: string; category: ReadingCategory; explain: string }>,
  draft: ReadingPackRecord,
  setDraft: (value: ReadingPackRecord) => void,
) {
  const next = [...draft.fioSort];
  next[index] = { ...next[index], ...patch };
  setDraft({ ...draft, fioSort: next });
}

function TinyButton({ onClick, icon, danger = false }: { onClick: () => void; icon: ReactNode; danger?: boolean }) {
  return <Button type="button" size="sm" variant="outline" className={`rounded-full ${danger ? "border-rose-100 text-rose-600 hover:bg-rose-50" : "border-violet-100"}`} onClick={onClick}>{icon}</Button>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-2"><span className="text-sm font-black uppercase tracking-[0.16em] text-slate-500">{label}</span>{children}</label>;
}
