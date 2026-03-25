import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { Reorder } from "framer-motion";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PupilRow } from "@shared/routes";
import type { PupilGender } from "@shared/schema";
import {
  useBulkPastePupils,
  useCreatePupil,
  usePatchPupil,
  usePupilsRoster,
  useReorderPupils,
} from "@/hooks/use-pupils-roster";
import { useHubSettings } from "@/modules/hub-settings/context";

export default function ClassSetupPage() {
  const { schoolName, classYear, academicYear, saveSettings } = useHubSettings();
  const { data: allPupils, isLoading, isError, refetch } = usePupilsRoster(true);
  const createMut = useCreatePupil();
  const patchMut = usePatchPupil();
  const bulkMut = useBulkPastePupils();
  const reorderMut = useReorderPupils();

  const [newName, setNewName] = useState("");
  const [newGender, setNewGender] = useState<PupilGender | "">("");
  const [pasteText, setPasteText] = useState("");
  const [importSession, setImportSession] = useState("");
  const [bulkSettingsError, setBulkSettingsError] = useState<string | null>(null);
  const [skipDup, setSkipDup] = useState(true);
  const [orderedActive, setOrderedActive] = useState<PupilRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const activeRows = useMemo(() => allPupils?.filter((p) => p.active) ?? [], [allPupils]);
  const archivedRows = useMemo(() => allPupils?.filter((p) => !p.active) ?? [], [allPupils]);

  useEffect(() => {
    setImportSession(academicYear);
  }, [academicYear]);

  useEffect(() => {
    if (!activeRows.length) {
      setOrderedActive([]);
      return;
    }
    setOrderedActive((prev) => {
      const byId = new Map(activeRows.map((p) => [p.id, p]));
      const sameMembership =
        prev.length === activeRows.length && prev.every((p) => byId.has(p.id));
      if (sameMembership) {
        return prev.map((p) => byId.get(p.id)!);
      }
      return [...activeRows].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.firstName.localeCompare(b.firstName),
      );
    });
  }, [activeRows]);

  function commitReorder(next: PupilRow[]) {
    setOrderedActive(next);
    reorderMut.mutate(next.map((p) => p.id));
  }

  async function addOne() {
    if (!newName.trim()) return;
    await createMut.mutateAsync({
      firstName: newName.trim(),
      gender: newGender || undefined,
    });
    setNewName("");
    setNewGender("");
  }

  async function saveBulk() {
    if (!pasteText.trim()) return;
    setBulkSettingsError(null);
    try {
      await saveSettings({
        schoolName,
        classYear,
        academicYear: importSession.trim(),
      });
    } catch {
      setBulkSettingsError("Could not save your session year. Check your connection and try again.");
      return;
    }
    const r = await bulkMut.mutateAsync({ lines: pasteText, skipDuplicates: skipDup });
    setPasteText("");
    if (r.skipped > 0) {
      // toast optional — kept simple
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="mx-auto w-full max-w-[min(100%,105rem)] px-4 py-8 sm:px-6 md:px-8 lg:px-10 xl:px-12 md:py-10">
        <div className="mb-8 flex flex-wrap items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-slate-600 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-amber-400 transition hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to hub
          </Link>
        </div>

        <header className="mb-10 rounded-3xl border border-slate-700/80 bg-slate-900/60 p-8 shadow-xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-400/90">Class list</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white md:text-4xl">Your live register</h1>
          <p className="mt-3 max-w-4xl text-lg text-slate-300">
            Names you add here feed check-in, quick checks, line-up, class jobs, and teacher notes. Archiving a
            leaver keeps their history safe—you will not lose old notes or check-ins.
          </p>
        </header>

        {isLoading ? (
          <div className="flex flex-col items-center gap-4 py-20">
            <Loader2 className="h-10 w-10 animate-spin text-amber-400" />
            <p className="text-slate-400">Loading your class list…</p>
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-950/30 px-6 py-8 text-center">
            <p className="text-rose-100">Could not load the class list.</p>
            <Button type="button" variant="outline" className="mt-4 border-slate-500 text-white" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            <section className="rounded-3xl border border-slate-700 bg-slate-900/40 p-6 md:p-8">
              <h2 className="font-display text-xl font-bold text-white">Add one child</h2>
              <p className="mt-1 text-sm text-slate-400">
                Optional: set gender for line-up alternating (otherwise leave blank).
              </p>
              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
                <div className="min-w-[200px] flex-1 space-y-2">
                  <Label htmlFor="cs-name" className="text-slate-200">
                    First name
                  </Label>
                  <Input
                    id="cs-name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Finlay"
                    className="h-12 rounded-xl border-slate-600 bg-slate-950 text-white"
                  />
                </div>
                <div className="w-full sm:w-48 space-y-2">
                  <Label className="text-slate-200">Line-up (optional)</Label>
                  <Select
                    value={newGender || "__none__"}
                    onValueChange={(v) => setNewGender(v === "__none__" ? "" : (v as PupilGender))}
                  >
                    <SelectTrigger className="h-12 rounded-xl border-slate-600 bg-slate-950 text-white">
                      <SelectValue placeholder="Not set" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Not set</SelectItem>
                      <SelectItem value="boy">Boy</SelectItem>
                      <SelectItem value="girl">Girl</SelectItem>
                      <SelectItem value="unspecified">Prefer not to use for line-up</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="button"
                  className="h-12 rounded-xl bg-amber-500 font-bold text-slate-950 hover:bg-amber-400"
                  disabled={createMut.isPending || !newName.trim()}
                  onClick={() => void addOne()}
                >
                  {createMut.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                  <span className="ml-2">Add</span>
                </Button>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-700 bg-slate-900/40 p-6 md:p-8">
              <div className="flex items-start gap-3">
                <UserPlus className="mt-1 h-6 w-6 shrink-0 text-amber-400" />
                <div>
                  <h2 className="font-display text-xl font-bold text-white">Bulk paste</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Paste first names only, one per line. Duplicates can be skipped automatically. Set the academic
                    session for this import; year group (e.g. P5) lives in{" "}
                    <Link href="/" className="text-amber-300 underline hover:text-amber-200">
                      Hub settings
                    </Link>
                    .
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <Label htmlFor="cs-session" className="text-slate-200">
                  Academic session
                </Label>
                <Input
                  id="cs-session"
                  value={importSession}
                  onChange={(e) => setImportSession(e.target.value)}
                  placeholder="e.g. 2025/26"
                  className="h-11 rounded-xl border-slate-600 bg-slate-950 text-white"
                />
              </div>
              <Textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={"Jamie\nSam\nTaylor"}
                className="mt-4 min-h-[140px] rounded-2xl border-slate-600 bg-slate-950 text-white"
              />
              <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={skipDup}
                  onChange={(e) => setSkipDup(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-500 accent-amber-500"
                />
                Skip names that already match an active child (ignores capital letters)
              </label>
              {bulkSettingsError ? (
                <p className="mt-3 text-sm text-rose-300">{bulkSettingsError}</p>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                className="mt-4 h-11 rounded-xl bg-slate-800 text-white hover:bg-slate-700"
                disabled={bulkMut.isPending || !pasteText.trim()}
                onClick={() => void saveBulk()}
              >
                {bulkMut.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                <span className={bulkMut.isPending ? "ml-2" : ""}>Import names</span>
              </Button>
              {bulkMut.isSuccess && bulkMut.data ? (
                <p className="mt-2 text-sm text-emerald-300">
                  Added {bulkMut.data.added.length}. Skipped {bulkMut.data.skipped} duplicate
                  {bulkMut.data.skipped === 1 ? "" : "s"}.
                </p>
              ) : null}
            </section>

            <section className="rounded-3xl border border-emerald-900/50 bg-emerald-950/20 p-6 md:p-8">
              <h2 className="font-display text-xl font-bold text-white">
                Active children ({orderedActive.length})
              </h2>
              <p className="mt-1 text-sm text-slate-400">Drag the handle to change order used across the app.</p>
              {orderedActive.length === 0 ? (
                <p className="mt-6 text-slate-500">No active children yet—add names above.</p>
              ) : (
                <Reorder.Group
                  axis="y"
                  values={orderedActive}
                  onReorder={commitReorder}
                  className="mt-6 flex flex-col gap-2"
                >
                  {orderedActive.map((p) => (
                    <Reorder.Item
                      key={p.id}
                      value={p}
                      className="flex items-center gap-3 rounded-2xl border border-slate-600 bg-slate-950/80 px-3 py-3 shadow-sm"
                    >
                      <button
                        type="button"
                        className="cursor-grab touch-none rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-slate-300 active:cursor-grabbing"
                        aria-label="Drag to reorder"
                      >
                        <GripVertical className="h-6 w-6" />
                      </button>
                      <div className="min-w-0 flex-1">
                        {editingId === p.id ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <Input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="h-10 max-w-xs rounded-lg border-slate-600 bg-slate-900 text-white"
                              autoFocus
                            />
                            <Button
                              type="button"
                              size="sm"
                              className="rounded-lg bg-emerald-600 text-white"
                              onClick={() => {
                                if (editName.trim()) {
                                  patchMut.mutate({ id: p.id, body: { firstName: editName.trim() } });
                                }
                                setEditingId(null);
                              }}
                            >
                              Save
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <Link
                              href={`/pupils/${encodeURIComponent(p.id)}`}
                              className="min-w-0 truncate text-left font-display text-lg font-bold text-white hover:text-amber-300"
                            >
                              {p.firstName}
                            </Link>
                            <button
                              type="button"
                              className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-amber-300"
                              aria-label={`Edit ${p.firstName}`}
                              onClick={() => {
                                setEditingId(p.id);
                                setEditName(p.firstName);
                              }}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                        <p className="text-xs text-slate-500">ID: {p.id}</p>
                      </div>
                      <Select
                        value={(p.gender as string) || "__none__"}
                        onValueChange={(v) => {
                          const g = v === "__none__" ? null : (v as PupilGender);
                          patchMut.mutate({ id: p.id, body: { gender: g } });
                        }}
                      >
                        <SelectTrigger className="h-10 w-[140px] rounded-lg border-slate-600 bg-slate-900 text-xs text-white">
                          <SelectValue placeholder="Line-up" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">Line-up: —</SelectItem>
                          <SelectItem value="boy">Boy</SelectItem>
                          <SelectItem value="girl">Girl</SelectItem>
                          <SelectItem value="unspecified">Unspecified</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="shrink-0 rounded-xl border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-rose-300"
                        title="Archive (not visible in live pickers)"
                        onClick={() => patchMut.mutate({ id: p.id, body: { archived: true } })}
                      >
                        <Archive className="h-5 w-5" />
                      </Button>
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
              )}
              {reorderMut.isError ? <p className="mt-2 text-sm text-rose-300">Could not save order. Try again.</p> : null}
            </section>

            <section className="rounded-3xl border border-slate-700/80 bg-slate-900/30 p-6 md:p-8">
              <h2 className="font-display text-xl font-bold text-white">Archived ({archivedRows.length})</h2>
              <p className="mt-1 text-sm text-slate-400">
                Hidden from check-in and quick picks. Past notes and sessions still show their name.
              </p>
              {archivedRows.length === 0 ? (
                <p className="mt-6 text-slate-500">No archived children.</p>
              ) : (
                <ul className="mt-6 flex flex-col gap-2">
                  {archivedRows.map((p) => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-950/50 px-4 py-3"
                    >
                      <Link
                        href={`/pupils/${encodeURIComponent(p.id)}`}
                        className="font-semibold text-slate-300 hover:text-amber-300"
                      >
                        {p.firstName}
                      </Link>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="rounded-lg bg-slate-800 text-white"
                        onClick={() => patchMut.mutate({ id: p.id, body: { archived: false } })}
                      >
                        <ArchiveRestore className="mr-1 h-4 w-4" />
                        Restore
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
