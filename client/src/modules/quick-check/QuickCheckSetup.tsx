import { useEffect, useState } from "react";
import { Loader2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import type { QuickCheckCreateInput, QuickCheckDetail } from "@shared/routes";
import type { QuickCheckMode } from "@shared/schema";
import { parseQuickCheckConfig } from "@shared/schema";
import { useCreateQuickCheck, useQuickCheck, useQuickChecksList } from "@/hooks/use-quick-checks";

const CURRICULUM_AREAS = [
  "Literacy and English",
  "Numeracy and Mathematics",
  "Health and Wellbeing",
  "Sciences",
  "Social Studies",
  "Expressive Arts",
  "Technologies",
  "Religious and Moral Education",
  "Modern Languages",
] as const;

type QuizDraft = {
  prompt: string;
  o1: string;
  o2: string;
  o3: string;
  o4: string;
  correctRow: 0 | 1 | 2 | 3;
};

const emptyQuizDraft = (): QuizDraft => ({
  prompt: "",
  o1: "",
  o2: "",
  o3: "",
  o4: "",
  correctRow: 0,
});

function defaultTitleUk(): string {
  const d = new Date();
  const bit = d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  return `Quick check · ${bit}`;
}

function formatModeLabel(mode: string): string {
  switch (mode) {
    case "traffic_light":
      return "Traffic light";
    case "quiz":
      return "Quiz";
    case "teacher_judgement":
      return "Teacher judgement";
    default:
      return mode;
  }
}

function formatListTime(iso: string | Date | null | undefined): string {
  if (iso == null) return "";
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

function applyDetailToForm(
  d: QuickCheckDetail,
  setters: {
    setTitle: (v: string) => void;
    setAreaPreset: (v: string) => void;
    setAreaOther: (v: string) => void;
    setMode: (v: QuickCheckMode) => void;
    setDeliveryMode: (v: "teacher_led" | "pupil_device") => void;
    setInstructions: (v: string) => void;
    setQuizDrafts: (v: QuizDraft[]) => void;
  },
) {
  const { setTitle, setAreaPreset, setAreaOther, setMode, setDeliveryMode, setInstructions, setQuizDrafts } =
    setters;
  setTitle(d.title);
  const match = CURRICULUM_AREAS.find((a) => a === d.area);
  if (match) {
    setAreaPreset(match);
    setAreaOther("");
  } else {
    setAreaPreset("__other__");
    setAreaOther(d.area);
  }

  setMode(d.mode);
  if (d.mode === "traffic_light") {
    const cfg = parseQuickCheckConfig("traffic_light", d.configJson);
    setDeliveryMode(cfg.deliveryMode ?? "teacher_led");
    setInstructions(cfg.instructions ?? "");
    setQuizDrafts([emptyQuizDraft()]);
  } else if (d.mode === "quiz") {
    const cfg = parseQuickCheckConfig("quiz", d.configJson);
    setDeliveryMode(cfg.deliveryMode ?? "teacher_led");
    setInstructions(cfg.instructions ?? "");
    setQuizDrafts(
      cfg.questions.map((q) => {
        const rowTexts = [q.options[0] ?? "", q.options[1] ?? "", q.options[2] ?? "", q.options[3] ?? ""];
        const correct = q.options[q.correctIndex] ?? "";
        let correctRow: 0 | 1 | 2 | 3 = 0;
        const idx = rowTexts.findIndex((t) => t === correct);
        if (idx >= 0) correctRow = idx as 0 | 1 | 2 | 3;
        return {
          prompt: q.prompt,
          o1: rowTexts[0] ?? "",
          o2: rowTexts[1] ?? "",
          o3: rowTexts[2] ?? "",
          o4: rowTexts[3] ?? "",
          correctRow,
        };
      }),
    );
  } else {
    const cfg = parseQuickCheckConfig("teacher_judgement", d.configJson);
    setInstructions(cfg.instructions ?? "");
    setQuizDrafts([emptyQuizDraft()]);
  }
}

export function QuickCheckSetup({
  onCreated,
  onOpenResults,
}: {
  onCreated: (id: number) => void;
  onOpenResults?: (id: number) => void;
}) {
  const createMut = useCreateQuickCheck();
  const listQuery = useQuickChecksList();
  const [prefillId, setPrefillId] = useState<number | null>(null);
  const prefillQuery = useQuickCheck(prefillId);

  const [title, setTitle] = useState("");
  const [areaPreset, setAreaPreset] = useState<string>(CURRICULUM_AREAS[1]);
  const [areaOther, setAreaOther] = useState("");
  const [mode, setMode] = useState<QuickCheckMode>("traffic_light");
  const [instructions, setInstructions] = useState("");
  const [deliveryMode, setDeliveryMode] = useState<"teacher_led" | "pupil_device">("teacher_led");

  const [quizDrafts, setQuizDrafts] = useState<QuizDraft[]>([emptyQuizDraft()]);

  const [formError, setFormError] = useState<string | null>(null);

  const area = areaPreset === "__other__" ? areaOther.trim() : areaPreset;

  useEffect(() => {
    if (prefillId == null) return;
    const d = prefillQuery.data;
    if (!d || d.id !== prefillId) return;
    applyDetailToForm(d, {
      setTitle,
      setAreaPreset,
      setAreaOther,
      setMode,
      setDeliveryMode,
      setInstructions,
      setQuizDrafts,
    });
    setPrefillId(null);
  }, [prefillQuery.data, prefillId]);

  function buildPayload(): QuickCheckCreateInput | null {
    setFormError(null);
    if (!title.trim()) {
      setFormError("Give this check a short title.");
      return null;
    }
    if (!area) {
      setFormError("Choose a curriculum area, or type one if you picked Other.");
      return null;
    }

    if (mode === "traffic_light") {
      return {
        title: title.trim(),
        area,
        mode,
        configJson: {
          deliveryMode,
          ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
        },
      };
    }

    if (mode === "teacher_judgement") {
      return {
        title: title.trim(),
        area,
        mode,
        configJson: {
          ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
        },
      };
    }

    const questions = quizDrafts.map((draft, qi) => {
      const raw = [draft.o1, draft.o2, draft.o3, draft.o4].map((s) => s.trim());
      const options = raw.filter((s) => s.length > 0);
      if (!draft.prompt.trim()) {
        throw new Error(`Question ${qi + 1} needs a prompt.`);
      }
      if (options.length < 2 || options.length > 4) {
        throw new Error(`Question ${qi + 1} needs between two and four answers.`);
      }
      const chosen = raw[draft.correctRow];
      if (!chosen || !chosen.trim()) {
        throw new Error(`Question ${qi + 1}: tick the correct answer from filled rows.`);
      }
      const correctIndex = options.indexOf(chosen.trim());
      if (correctIndex < 0) {
        throw new Error(`Question ${qi + 1}: correct answer must match one of the filled options.`);
      }
      return { prompt: draft.prompt.trim(), options, correctIndex };
    });

    return {
      title: title.trim(),
      area,
      mode: "quiz",
      configJson: {
        deliveryMode,
        ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
        questions,
      },
    };
  }

  async function handleStart() {
    let payload: QuickCheckCreateInput | null = null;
    try {
      payload = buildPayload();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Check the quiz fields.");
      return;
    }
    if (!payload) return;
    try {
      const row = await createMut.mutateAsync(payload);
      onCreated(row.id);
    } catch {
      setFormError("Could not save. Check your connection and try again.");
    }
  }

  async function handleStartImmediately() {
    setFormError(null);
    const t = title.trim() || defaultTitleUk();
    if (!area) {
      setFormError("Choose a curriculum area, or type one if you picked Other.");
      return;
    }
    try {
      const row = await createMut.mutateAsync({
        title: t,
        area,
        mode: "traffic_light",
        configJson: {
          deliveryMode,
          ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
        },
      });
      onCreated(row.id);
    } catch {
      setFormError("Could not save. Check your connection and try again.");
    }
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-4 pb-4 pt-8 md:px-6 md:pt-10">
        <header className="mb-5 shrink-0 border-b border-slate-800/80 pb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-400/90">Exit ticket</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
            Quick Check
          </h1>
          <p className="mt-2 max-w-2xl text-base text-slate-300 md:text-lg">
            A short pulse on understanding—board-led or on tablets. Nothing is stored until you start the
            activity.
          </p>
        </header>

        {listQuery.data && listQuery.data.length > 0 ? (
          <section className="mb-5 shrink-0 rounded-2xl border border-slate-800 bg-slate-900/50 px-4 py-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Recent checks</h2>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {listQuery.data.slice(0, 14).map((c) => {
                const when = c.lastAttemptAt ?? c.createdAt ?? null;
                return (
                  <div
                    key={c.id}
                    className="min-w-[220px] max-w-[260px] shrink-0 rounded-xl border border-slate-700 bg-slate-950/80 p-4 shadow-sm"
                  >
                    <p className="line-clamp-2 font-display text-base font-bold text-white">{c.title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatModeLabel(c.mode)}
                      {when ? ` · ${formatListTime(when)}` : ""}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="h-9 rounded-lg bg-slate-800 text-xs text-white hover:bg-slate-700"
                        onClick={() => setPrefillId(c.id)}
                      >
                        Use this setup again
                      </Button>
                      {onOpenResults ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-9 rounded-lg border-slate-600 text-xs text-slate-200"
                          onClick={() => onOpenResults(c.id)}
                        >
                          Open results
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
            {listQuery.isError ? (
              <p className="mt-2 text-sm text-rose-300">Could not refresh recent checks.</p>
            ) : null}
          </section>
        ) : null}

        <div className="mb-4 shrink-0 rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 md:flex md:items-center md:justify-between md:gap-6">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20">
              <Zap className="h-5 w-5 text-amber-400" aria-hidden />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Start immediately</h2>
              <p className="mt-1 text-sm text-slate-300">
                Traffic lights are preselected with board-friendly defaults. We&apos;ll use{" "}
                <span className="font-semibold text-white">{defaultTitleUk()}</span> if you leave the title
                blank.
              </p>
            </div>
          </div>
          <Button
            type="button"
            className="mt-4 h-14 w-full shrink-0 rounded-xl bg-amber-500 text-base font-bold text-slate-950 hover:bg-amber-400 md:mt-0 md:w-auto md:min-w-[200px]"
            disabled={createMut.isPending}
            onClick={handleStartImmediately}
          >
            {createMut.isPending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Starting…
              </>
            ) : (
              "Start now (traffic light)"
            )}
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-gutter:stable]">
          <div className="flex flex-col gap-10 pb-8">
            <section className="grid gap-6 rounded-2xl border border-slate-800 bg-slate-900/40 p-5 md:grid-cols-2 md:p-8">
              <div className="space-y-2">
                <Label htmlFor="qc-title" className="text-base text-slate-200">
                  Title
                </Label>
                <Input
                  id="qc-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={defaultTitleUk()}
                  className="h-14 rounded-xl border-slate-600 bg-slate-900 text-lg text-white placeholder:text-slate-500"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="qc-area" className="text-base text-slate-200">
                  Curriculum area
                </Label>
                <select
                  id="qc-area"
                  value={areaPreset}
                  onChange={(e) => setAreaPreset(e.target.value)}
                  className="h-14 w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-lg text-white"
                >
                  {CURRICULUM_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                  <option value="__other__">Other…</option>
                </select>
                {areaPreset === "__other__" ? (
                  <Input
                    value={areaOther}
                    onChange={(e) => setAreaOther(e.target.value)}
                    placeholder="Type the area"
                    className="mt-2 h-14 rounded-xl border-slate-600 bg-slate-900 text-lg text-white"
                  />
                ) : null}
              </div>
            </section>

            <section>
              <h2 className="mb-2 font-display text-xl font-bold text-white md:text-2xl">
                How should pupils respond?
              </h2>
              <p className="mb-5 text-sm text-slate-400">
                Pick one mode below—each stays compact on an iPad in landscape or portrait.
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setMode("traffic_light")}
                  className={`rounded-2xl border-2 p-5 text-left transition-colors md:min-h-[180px] ${
                    mode === "traffic_light"
                      ? "border-amber-400 bg-slate-900 ring-2 ring-amber-400/40"
                      : "border-slate-600 bg-slate-900/80 hover:border-slate-500"
                  }`}
                >
                  <div className="mb-3 flex gap-2">
                    <span className="inline-block h-9 w-9 rounded-full bg-[#16a34a]" />
                    <span className="inline-block h-9 w-9 rounded-full bg-[#d97706]" />
                    <span className="inline-block h-9 w-9 rounded-full bg-[#dc2626]" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">Traffic light</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    One tap: confident, nearly there, or needs more help. Whole-class picture in seconds.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("quiz")}
                  className={`rounded-2xl border-2 p-5 text-left transition-colors md:min-h-[180px] ${
                    mode === "quiz"
                      ? "border-amber-400 bg-slate-900 ring-2 ring-amber-400/40"
                      : "border-slate-600 bg-slate-900/80 hover:border-slate-500"
                  }`}
                >
                  <h3 className="font-display text-lg font-bold text-white">Quick quiz</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    One to four multiple-choice questions. Marked automatically when pupils submit.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("teacher_judgement")}
                  className={`rounded-2xl border-2 p-5 text-left transition-colors sm:col-span-2 lg:col-span-1 md:min-h-[180px] ${
                    mode === "teacher_judgement"
                      ? "border-amber-400 bg-slate-900 ring-2 ring-amber-400/40"
                      : "border-slate-600 bg-slate-900/80 hover:border-slate-500"
                  }`}
                >
                  <h3 className="font-display text-lg font-bold text-white">Teacher judgement</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    You record where each child is—no pupil device needed. Ideal for a quiet line or plenary.
                  </p>
                </button>
              </div>
            </section>

            {(mode === "traffic_light" || mode === "quiz") && (
              <section className="rounded-2xl border border-slate-700 bg-slate-900/60 p-5 md:p-8">
                <h2 className="mb-4 font-display text-xl font-bold text-white">Delivery</h2>
                <RadioGroup
                  value={deliveryMode}
                  onValueChange={(v) => setDeliveryMode(v as "teacher_led" | "pupil_device")}
                  className="grid gap-4"
                >
                  <label className="flex cursor-pointer items-start gap-4 rounded-xl border border-slate-600 bg-slate-950/50 p-4 has-[[data-state=checked]]:border-amber-400 has-[[data-state=checked]]:ring-2 has-[[data-state=checked]]:ring-amber-400/30">
                    <RadioGroupItem value="teacher_led" id="dl-led" className="mt-1" />
                    <div>
                      <span className="text-lg font-semibold text-white">Teacher-led on the board</span>
                      <p className="mt-1 text-slate-400">
                        Large text for the projector; you pace the class through together.
                      </p>
                    </div>
                  </label>
                  <label className="flex cursor-pointer items-start gap-4 rounded-xl border border-slate-600 bg-slate-950/50 p-4 has-[[data-state=checked]]:border-amber-400 has-[[data-state=checked]]:ring-2 has-[[data-state=checked]]:ring-amber-400/30">
                    <RadioGroupItem value="pupil_device" id="dl-device" className="mt-1" />
                    <div>
                      <span className="text-lg font-semibold text-white">Pupil devices</span>
                      <p className="mt-1 text-slate-400">
                        Each child taps on a tablet—ideal for honest traffic lights and quizzes.
                      </p>
                    </div>
                  </label>
                </RadioGroup>
              </section>
            )}

            <section className="space-y-2">
              <Label htmlFor="qc-inst" className="text-base text-slate-200">
                Instructions for the class (optional)
              </Label>
              <Textarea
                id="qc-inst"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Think about today’s lesson on equivalent fractions before you tap."
                className="min-h-[96px] rounded-xl border-slate-600 bg-slate-900 text-lg text-white placeholder:text-slate-500"
              />
            </section>

            {mode === "quiz" && (
              <section className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <h2 className="font-display text-xl font-bold text-white md:text-2xl">
                    Questions (up to four)
                  </h2>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 rounded-xl border-slate-500 text-white hover:bg-slate-800"
                    disabled={quizDrafts.length >= 4}
                    onClick={() => setQuizDrafts((q) => [...q, emptyQuizDraft()])}
                  >
                    Add another question
                  </Button>
                </div>
                {quizDrafts.map((draft, idx) => (
                  <Card key={idx} className="border-slate-600 bg-slate-900 text-white">
                    <CardHeader className="pb-3">
                      <CardTitle className="font-display text-lg">Question {idx + 1}</CardTitle>
                      <CardDescription className="text-slate-400">
                        Fill at least two answer boxes. Mark the correct one.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Textarea
                        value={draft.prompt}
                        onChange={(e) =>
                          setQuizDrafts((qs) =>
                            qs.map((q, j) => (j === idx ? { ...q, prompt: e.target.value } : q)),
                          )
                        }
                        placeholder="Question text"
                        className="min-h-[80px] rounded-xl border-slate-600 bg-slate-950 text-base text-white"
                      />
                      {[0, 1, 2, 3].map((row) => (
                        <div key={row} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <div className="flex flex-1 items-center gap-3">
                            <input
                              type="radio"
                              name={`correct-${idx}`}
                              checked={draft.correctRow === row}
                              onChange={() =>
                                setQuizDrafts((qs) =>
                                  qs.map((q, j) =>
                                    j === idx ? { ...q, correctRow: row as 0 | 1 | 2 | 3 } : q,
                                  ),
                                )
                              }
                              className="h-5 w-5 shrink-0 accent-amber-500"
                            />
                            <Input
                              value={[draft.o1, draft.o2, draft.o3, draft.o4][row]}
                              onChange={(e) => {
                                const v = e.target.value;
                                setQuizDrafts((qs) =>
                                  qs.map((q, j) => {
                                    if (j !== idx) return q;
                                    if (row === 0) return { ...q, o1: v };
                                    if (row === 1) return { ...q, o2: v };
                                    if (row === 2) return { ...q, o3: v };
                                    return { ...q, o4: v };
                                  }),
                                );
                              }}
                              placeholder={`Answer ${row + 1}`}
                              className="h-12 flex-1 rounded-xl border-slate-600 bg-slate-950 text-white"
                            />
                          </div>
                        </div>
                      ))}
                      {quizDrafts.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          className="text-rose-400 hover:bg-slate-800 hover:text-rose-300"
                          onClick={() => setQuizDrafts((qs) => qs.filter((_, j) => j !== idx))}
                        >
                          Remove this question
                        </Button>
                      ) : null}
                    </CardContent>
                  </Card>
                ))}
              </section>
            )}

            {formError ? (
              <div
                className="rounded-xl border border-rose-500/50 bg-rose-950/40 px-4 py-3 text-rose-100"
                role="alert"
              >
                {formError}
              </div>
            ) : null}

            <div className="flex flex-wrap justify-end gap-4">
              <Button
                type="button"
                size="lg"
                disabled={createMut.isPending}
                className="h-14 min-w-[200px] rounded-xl bg-amber-500 text-lg font-bold text-slate-950 hover:bg-amber-400"
                onClick={handleStart}
              >
                {createMut.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                    Starting…
                  </>
                ) : (
                  "Start activity"
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
