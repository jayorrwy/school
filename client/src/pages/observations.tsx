import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useSearch } from "wouter";
import { format, isToday, startOfDay, endOfDay, startOfWeek, endOfWeek } from "date-fns";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BookHeart,
  CalendarDays,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { OBSERVATION_AREAS, OBSERVATION_TAG_PRESETS } from "@/modules/observations/constants";
import {
  useCreateObservation,
  useDeleteObservation,
  useObservationsList,
  type ObservationListFilters,
} from "@/hooks/use-observations";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";
import type { ObservationRow } from "@shared/routes";
import { cn } from "@/lib/utils";

const ACCENT = [
  { border: "border-l-[#c4b5fd]", chip: "bg-violet-100 text-violet-900" },
  { border: "border-l-[#fda4af]", chip: "bg-rose-100 text-rose-900" },
  { border: "border-l-[#86efac]", chip: "bg-emerald-100 text-emerald-900" },
  { border: "border-l-[#7dd3fc]", chip: "bg-sky-100 text-sky-900" },
  { border: "border-l-[#fde047]", chip: "bg-amber-100 text-amber-900" },
  { border: "border-l-[#fbcfe8]", chip: "bg-pink-100 text-pink-900" },
] as const;

function accentFor(area: string) {
  let h = 0;
  for (let i = 0; i < area.length; i++) h = (h + area.charCodeAt(i) * (i + 1)) % ACCENT.length;
  return ACCENT[h] ?? ACCENT[0];
}

type TimeFilter = "all" | "today" | "week";

function groupByDay(rows: ObservationRow[]) {
  const map = new Map<string, ObservationRow[]>();
  for (const o of rows) {
    const d = format(new Date(o.createdAt), "yyyy-MM-dd");
    if (!map.has(d)) map.set(d, []);
    map.get(d)!.push(o);
  }
  return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
}

export default function ObservationsPage() {
  const reduceMotion = useReducedMotion();
  const searchString = useSearch();
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");
  const [pupilId, setPupilId] = useState<string | undefined>();
  const [classNotesOnly, setClassNotesOnly] = useState(false);
  const [areaFilter, setAreaFilter] = useState<string | undefined>();
  const [tagFilter, setTagFilter] = useState<string | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const listFilters: ObservationListFilters = useMemo(() => {
    const f: ObservationListFilters = { limit: 200 };
    if (timeFilter === "today") {
      f.from = startOfDay(new Date()).toISOString();
      f.to = endOfDay(new Date()).toISOString();
    } else if (timeFilter === "week") {
      f.from = startOfWeek(new Date(), { weekStartsOn: 1 }).toISOString();
      f.to = endOfWeek(new Date(), { weekStartsOn: 1 }).toISOString();
    }
    if (classNotesOnly) f.classNoteOnly = true;
    else if (pupilId) f.pupilId = pupilId;
    if (areaFilter) f.area = areaFilter;
    if (tagFilter) f.tag = tagFilter;
    return f;
  }, [timeFilter, pupilId, classNotesOnly, areaFilter, tagFilter]);

  const { data: notes, isLoading, isError, refetch } = useObservationsList(listFilters);
  const { data: pupils } = usePupilsRoster(false);
  const createMut = useCreateObservation();
  const deleteMut = useDeleteObservation();

  const [formPupil, setFormPupil] = useState<string>("__class__");
  const [formArea, setFormArea] = useState<string>(OBSERVATION_AREAS[0]);
  const [formTag, setFormTag] = useState<string>("");
  const [formTagCustom, setFormTagCustom] = useState("");
  const [formNote, setFormNote] = useState("");
  const [formFollow, setFormFollow] = useState(false);
  const [savePulse, setSavePulse] = useState(false);

  useEffect(() => {
    const raw = searchString.startsWith("?") ? searchString.slice(1) : searchString;
    const params = new URLSearchParams(raw);
    const fromQuery = params.get("pupilId");
    if (fromQuery) {
      setPupilId(fromQuery);
      setClassNotesOnly(false);
      setFormPupil(fromQuery);
    }
  }, [searchString]);

  const grouped = useMemo(() => groupByDay(notes ?? []), [notes]);

  const dur = reduceMotion ? 0 : 0.22;

  async function submitNote() {
    if (!formNote.trim()) return;
    let tag: string | undefined;
    if (formTag === "__custom__") tag = formTagCustom.trim() || undefined;
    else if (formTag && formTag !== "__none__") tag = formTag;
    else tag = formTagCustom.trim() || undefined;
    await createMut.mutateAsync({
      pupilId: formPupil === "__class__" ? null : formPupil,
      area: formArea,
      tag: tag ?? null,
      note: formNote.trim(),
      sourceRoute: "/observations",
      followUp: formFollow,
    });
    setFormNote("");
    setFormTag("");
    setFormTagCustom("");
    setFormFollow(false);
    setSavePulse(true);
    setTimeout(() => setSavePulse(false), 600);
    setDrawerOpen(false);
  }

  function Chip({
    active,
    onClick,
    children,
    className,
  }: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
    className?: string;
  }) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200",
          active
            ? "bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-md"
            : "bg-white/80 text-slate-700 shadow-sm hover:shadow-md hover:bg-white",
          className,
        )}
      >
        {children}
      </button>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f5ff] bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,rgba(196,181,253,0.35),transparent)] text-slate-800">
      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: dur, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden border-b border-white/40 bg-gradient-to-br from-[#ede9fe] via-[#fce7f3] to-[#cffafe] px-4 py-10 md:px-10"
      >
        <div className="pointer-events-none absolute inset-0 opacity-[0.15] bg-[radial-gradient(circle_at_30%_20%,#fff_0%,transparent_50%)]" />
        <div className="relative mx-auto max-w-4xl">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-sm font-semibold text-violet-900 shadow-sm backdrop-blur-sm transition hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to hub
          </Link>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-2 text-violet-900/80">
                <Sparkles className="h-5 w-5" />
                <span className="text-sm font-semibold uppercase tracking-wide">Observation log</span>
              </div>
              <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
                Teacher notes
              </h1>
              <p className="mt-3 max-w-xl text-lg text-slate-700">
                Keep quick notes from lessons, groups, and conversations—calm, private, and easy to find again.
              </p>
            </div>
            <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
              <DrawerTrigger asChild>
                <Button
                  type="button"
                  size="lg"
                  className="h-14 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-8 text-lg font-bold text-white shadow-lg shadow-violet-400/30 transition hover:brightness-110"
                >
                  <Plus className="mr-2 h-6 w-6" />
                  Add observation
                </Button>
              </DrawerTrigger>
              <DrawerContent className="border-t border-violet-200/60 bg-[#faf8ff]">
                <DrawerHeader>
                  <DrawerTitle className="font-display text-2xl text-slate-900">New note</DrawerTitle>
                  <DrawerDescription className="text-base text-slate-600">
                    A few taps away. Link a child or leave it as a whole-class note.
                  </DrawerDescription>
                </DrawerHeader>
                <div className="grid gap-5 px-4 pb-2">
                  <div className="space-y-2">
                    <Label className="text-slate-800">Linked pupil</Label>
                    <Select value={formPupil} onValueChange={setFormPupil}>
                      <SelectTrigger className="h-12 rounded-xl border-violet-200 bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__class__">Class note (no child linked)</SelectItem>
                        {pupils?.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.firstName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-800">Area of learning</Label>
                    <Select value={formArea} onValueChange={setFormArea}>
                      <SelectTrigger className="h-12 rounded-xl border-violet-200 bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {OBSERVATION_AREAS.map((a) => (
                          <SelectItem key={a} value={a}>
                            {a}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-800">Tag (optional)</Label>
                    <Select
                      value={formTag || "__none__"}
                      onValueChange={(v) => setFormTag(v === "__none__" ? "" : v)}
                    >
                      <SelectTrigger className="h-12 rounded-xl border-violet-200 bg-white">
                        <SelectValue placeholder="Choose or type below" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">None</SelectItem>
                        {OBSERVATION_TAG_PRESETS.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                        <SelectItem value="__custom__">Custom (use box below)</SelectItem>
                      </SelectContent>
                    </Select>
                    {formTag === "__custom__" ? (
                      <Input
                        value={formTagCustom}
                        onChange={(e) => setFormTagCustom(e.target.value)}
                        placeholder="Your own short label"
                        className="h-11 rounded-xl border-violet-200 bg-white"
                      />
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-800">Note</Label>
                    <Textarea
                      value={formNote}
                      onChange={(e) => setFormNote(e.target.value)}
                      placeholder="e.g. Explained their working clearly in mental maths."
                      className="min-h-[120px] rounded-2xl border-violet-200 bg-white text-base"
                    />
                  </div>
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-violet-200/80 bg-white/90 px-4 py-3">
                    <Checkbox checked={formFollow} onCheckedChange={(c) => setFormFollow(c === true)} />
                    <span className="text-sm font-medium text-slate-800">Follow-up later</span>
                  </label>
                </div>
                <DrawerFooter className="gap-2">
                  <motion.div animate={savePulse ? { scale: [1, 1.02, 1] } : {}} transition={{ duration: 0.35 }}>
                    <Button
                      type="button"
                      className="h-12 w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 font-bold text-white"
                      disabled={createMut.isPending || !formNote.trim()}
                      onClick={() => void submitNote()}
                    >
                      {createMut.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : "Save note"}
                    </Button>
                  </motion.div>
                  <DrawerClose asChild>
                    <Button type="button" variant="outline" className="rounded-xl border-violet-200">
                      Cancel
                    </Button>
                  </DrawerClose>
                </DrawerFooter>
              </DrawerContent>
            </Drawer>
          </div>
        </div>
      </motion.header>

      <main className="mx-auto max-w-4xl px-4 py-8 md:px-6 md:py-10">
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduceMotion ? 0 : 0.05, duration: dur }}
          className="rounded-3xl border border-white/60 bg-white/70 p-5 shadow-lg shadow-violet-200/40 backdrop-blur-md md:p-8"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 flex items-center gap-1 text-sm font-semibold text-slate-600">
              <CalendarDays className="h-4 w-4" /> When
            </span>
            <Chip active={timeFilter === "all"} onClick={() => setTimeFilter("all")}>
              All
            </Chip>
            <Chip active={timeFilter === "today"} onClick={() => setTimeFilter("today")}>
              Today
            </Chip>
            <Chip active={timeFilter === "week"} onClick={() => setTimeFilter("week")}>
              This week
            </Chip>
          </div>

          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-end">
            <div className="min-w-[200px] flex-1 space-y-2">
              <Label className="flex items-center gap-1 text-slate-700">
                <Users className="h-4 w-4" /> Child
              </Label>
              <Select
                value={pupilId ?? "__any__"}
                onValueChange={(v) => {
                  if (v === "__any__") {
                    setPupilId(undefined);
                    return;
                  }
                  setClassNotesOnly(false);
                  setPupilId(v);
                }}
              >
                <SelectTrigger className="h-11 rounded-xl border-violet-200 bg-white">
                  <SelectValue placeholder="Any" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__any__">Any child</SelectItem>
                  {pupils?.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.firstName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2 pb-1">
              <Checkbox
                id="cn-only"
                checked={classNotesOnly}
                onCheckedChange={(c) => {
                  setClassNotesOnly(c === true);
                  if (c) setPupilId(undefined);
                }}
              />
              <label htmlFor="cn-only" className="cursor-pointer text-sm font-medium text-slate-700">
                Class notes only
              </label>
            </div>
            <div className="min-w-[200px] flex-1 space-y-2">
              <Label className="flex items-center gap-1 text-slate-700">
                <BookHeart className="h-4 w-4" /> Area
              </Label>
              <Select
                value={areaFilter ?? "__all_areas__"}
                onValueChange={(v) => setAreaFilter(v === "__all_areas__" ? undefined : v)}
              >
                <SelectTrigger className="h-11 rounded-xl border-violet-200 bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all_areas__">All areas</SelectItem>
                  {OBSERVATION_AREAS.map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-[160px] flex-1 space-y-2">
              <Label className="text-slate-700">Tag contains</Label>
              <Input
                value={tagFilter ?? ""}
                onChange={(e) => setTagFilter(e.target.value.trim() || undefined)}
                placeholder="Filter…"
                className="h-11 rounded-xl border-violet-200 bg-white"
              />
            </div>
          </div>
        </motion.section>

        <div className="mt-10">
          {isLoading ? (
            <div className="flex flex-col items-center gap-4 py-20">
              <Loader2 className="h-10 w-10 animate-spin text-violet-500" />
              <p className="text-slate-600">Gathering your notes…</p>
            </div>
          ) : isError ? (
            <div className="rounded-3xl border border-rose-200 bg-rose-50 px-6 py-10 text-center text-rose-900">
              <p className="font-medium">Could not load notes.</p>
              <Button type="button" variant="outline" className="mt-4 rounded-xl border-rose-300" onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          ) : !notes?.length ? (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-3xl border border-dashed border-violet-300 bg-white/60 px-8 py-16 text-center backdrop-blur-sm"
            >
              <p className="font-display text-2xl font-bold text-slate-800">No observations yet</p>
              <p className="mx-auto mt-3 max-w-md text-slate-600">
                When something worth remembering happens, tap <strong>Add observation</strong>. Your future self will be
                glad you did.
              </p>
              <Button
                type="button"
                className="mt-8 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-8 py-2 text-white"
                onClick={() => setDrawerOpen(true)}
              >
                Add your first note
              </Button>
            </motion.div>
          ) : (
            <div className="flex flex-col gap-10">
              <AnimatePresence mode="popLayout">
                {grouped.map(([dayKey, dayNotes]) => {
                  const d = new Date(dayKey + "T12:00:00");
                  const label = isToday(d) ? "Today" : format(d, "EEEE d MMMM");
                  return (
                    <motion.section
                      key={dayKey}
                      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: dur }}
                    >
                      <h2 className="sticky top-0 z-10 mb-4 inline-block rounded-full bg-white/90 px-4 py-1.5 text-sm font-bold uppercase tracking-wide text-violet-900 shadow-sm backdrop-blur-md">
                        {label}
                      </h2>
                      <ul className="flex flex-col gap-4">
                        {dayNotes.map((note: ObservationRow, i: number) => {
                          const acc = accentFor(note.area);
                          return (
                            <motion.li
                              key={note.id}
                              layout
                              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: reduceMotion ? 0 : i * 0.04, duration: dur }}
                              className={cn(
                                "group relative overflow-hidden rounded-2xl border border-white/80 bg-white/90 shadow-md shadow-violet-200/30 backdrop-blur-sm transition hover:shadow-lg",
                                "border-l-4",
                                acc.border,
                              )}
                            >
                              <div className="flex flex-col gap-3 p-5 md:flex-row md:items-start md:justify-between">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className={cn("rounded-full px-3 py-0.5 text-xs font-bold", acc.chip)}>
                                      {note.area}
                                    </span>
                                    {note.tag ? (
                                      <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-800">
                                        {note.tag}
                                      </span>
                                    ) : null}
                                    {note.followUp ? (
                                      <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-950">
                                        Follow-up
                                      </span>
                                    ) : null}
                                  </div>
                                  <p className="mt-3 text-lg font-medium leading-relaxed text-slate-900">{note.note}</p>
                                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                                    {note.pupilId && note.pupilFirstName ? (
                                      <Link
                                        href={`/pupils/${encodeURIComponent(note.pupilId)}`}
                                        className="font-semibold text-violet-900 hover:underline"
                                      >
                                        {note.pupilFirstName}
                                      </Link>
                                    ) : (
                                      <span className="font-semibold text-slate-600">Class note</span>
                                    )}
                                    <span>{format(new Date(note.createdAt), "HH:mm")}</span>
                                  </div>
                                </div>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="shrink-0 rounded-xl text-slate-400 opacity-80 hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                                      aria-label="Delete note"
                                    >
                                      <Trash2 className="h-5 w-5" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent className="rounded-2xl border-violet-200">
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Remove this note?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        This cannot be undone. Consider whether you might need it for a report later.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel className="rounded-xl">Keep</AlertDialogCancel>
                                      <AlertDialogAction
                                        className="rounded-xl bg-rose-600 hover:bg-rose-700"
                                        onClick={() => deleteMut.mutate(note.id)}
                                      >
                                        Remove
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </motion.li>
                          );
                        })}
                      </ul>
                    </motion.section>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
