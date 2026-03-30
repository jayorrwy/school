import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { ArrowLeft, Check, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  useQuickCheck,
  usePupilsForQuickCheck,
  useSubmitQuickCheckAttempt,
} from "@/hooks/use-quick-checks";
import { emitEconomyEvent } from "@/modules/economy/api";
import { parseQuickCheckConfig, type QuickCheckMode } from "@shared/schema";

type TrafficStep = "pick" | "respond" | "saved";
const rewardedQuickCheckAttempts = new Set<string>();

function rewardQuickCheckOnce(args: {
  checkId: number;
  pupilId: string;
  meta?: Record<string, unknown>;
}) {
  const attemptId = `quick-check:${args.checkId}:${args.pupilId}`;
  if (rewardedQuickCheckAttempts.has(attemptId)) return;
  rewardedQuickCheckAttempts.add(attemptId);
  void emitEconomyEvent({
    toolKey: "quick-check",
    eventType: "task_completed",
    pupilId: args.pupilId,
    amount: 1,
    attemptId,
    meta: {
      ...args.meta,
      quickCheckId: args.checkId,
    },
  });
}

function ActivityShell({
  header,
  children,
}: {
  header: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-white">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-4 md:px-6">
        {header}
      </header>
      <main className="flex min-h-0 flex-1 flex-col px-4 pb-4 pt-3 md:px-6">{children}</main>
    </div>
  );
}

function ScrollMain({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`min-h-0 flex-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] ${className}`}
    >
      {children}
    </div>
  );
}

export function QuickCheckActivity({
  checkId,
  onFinish,
  onBack,
}: {
  checkId: number;
  onFinish: () => void;
  onBack: () => void;
}) {
  const checkQuery = useQuickCheck(checkId);
  const pupilsQuery = usePupilsForQuickCheck();
  const submitMut = useSubmitQuickCheckAttempt();

  if (checkQuery.isLoading || pupilsQuery.isLoading) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-slate-950 text-white">
        <Loader2 className="h-12 w-12 animate-spin text-amber-400" aria-hidden />
        <p className="mt-6 text-xl text-slate-300">Loading your check…</p>
      </div>
    );
  }

  if (checkQuery.isError || !checkQuery.data) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-6 bg-slate-950 px-6 text-center text-white">
        <p className="max-w-md text-xl text-rose-200">We couldn&apos;t load this check.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-14 min-h-[56px] rounded-xl border-slate-500 px-6 text-base text-white"
            onClick={() => checkQuery.refetch()}
          >
            <RefreshCw className="mr-2 h-5 w-5" />
            Try again
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-14 min-h-[56px] rounded-xl border-slate-500 px-6 text-base text-white"
            onClick={onBack}
          >
            Back to setup
          </Button>
        </div>
      </div>
    );
  }

  if (pupilsQuery.isError) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-6 bg-slate-950 px-6 text-center text-white">
        <p className="max-w-md text-xl text-rose-200">Couldn&apos;t load your class list.</p>
        <Button
          type="button"
          variant="outline"
          className="h-14 min-h-[56px] rounded-xl border-slate-500 text-white"
          onClick={() => pupilsQuery.refetch()}
        >
          Retry
        </Button>
        <Button type="button" variant="ghost" className="text-slate-400 hover:text-white" onClick={onBack}>
          Back
        </Button>
      </div>
    );
  }

  if (!pupilsQuery.data?.length) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-6 bg-slate-950 px-6 text-center text-white">
        <p className="max-w-md text-xl text-amber-100">
          No pupils found. Add pupils to your class list first, then come back here—or return to the{" "}
          <Link href="/" className="font-semibold text-amber-400 underline">
            hub
          </Link>
          .
        </p>
        <Button
          type="button"
          variant="outline"
          className="h-14 min-h-[56px] rounded-xl border-slate-500 text-white"
          onClick={onBack}
        >
          Back
        </Button>
      </div>
    );
  }

  const check = checkQuery.data;
  const mode = check.mode as QuickCheckMode;
  const pupils = pupilsQuery.data;

  if (mode === "traffic_light") {
    const cfg = parseQuickCheckConfig("traffic_light", check.configJson);
    const big = cfg.deliveryMode === "teacher_led";

    return (
      <TrafficLightActivity
        checkId={checkId}
        title={check.title}
        instructions={cfg.instructions}
        big={big}
        pupils={pupils}
        submitMut={submitMut}
        onFinish={onFinish}
        onBack={onBack}
      />
    );
  }

  if (mode === "quiz") {
    const cfg = parseQuickCheckConfig("quiz", check.configJson);
    const big = cfg.deliveryMode === "teacher_led";
    return (
      <QuizActivity
        checkId={checkId}
        title={check.title}
        instructions={cfg.instructions}
        questions={cfg.questions}
        big={big}
        pupils={pupils}
        submitMut={submitMut}
        onFinish={onFinish}
        onBack={onBack}
      />
    );
  }

  const cfg = parseQuickCheckConfig("teacher_judgement", check.configJson);
  return (
    <TeacherJudgementActivity
      checkId={checkId}
      title={check.title}
      instructions={cfg.instructions}
      pupils={pupils}
      submitMut={submitMut}
      onFinish={onFinish}
      onBack={onBack}
    />
  );
}

function TrafficLightActivity({
  checkId,
  title,
  instructions,
  big,
  pupils,
  submitMut,
  onFinish,
  onBack,
}: {
  checkId: number;
  title: string;
  instructions?: string;
  big: boolean;
  pupils: { id: string; firstName: string }[];
  submitMut: ReturnType<typeof useSubmitQuickCheckAttempt>;
  onFinish: () => void;
  onBack: () => void;
}) {
  const [step, setStep] = useState<TrafficStep>("pick");
  const [pupilId, setPupilId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveHint, setSaveHint] = useState<string | null>(null);

  const titleCls = big ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl";
  const btnCls = big ? "min-h-[72px] text-xl md:text-2xl" : "min-h-14 text-lg md:text-xl";

  async function submitColour(colour: "green" | "amber" | "red") {
    if (!pupilId) return;
    setError(null);
    setSaveHint("Saving…");
    try {
      await submitMut.mutateAsync({
        quickCheckId: checkId,
        body: { pupilId, response: { colour } },
      });
      rewardQuickCheckOnce({
        checkId,
        pupilId,
        meta: { mode: "traffic_light", response: colour },
      });
      setSaveHint("Saved.");
      setStep("saved");
      setTimeout(() => {
        setPupilId(null);
        setStep("pick");
        setSaveHint(null);
      }, 1200);
    } catch {
      setSaveHint(null);
      setError("That didn't save. Check your connection and tap a colour again.");
    }
  }

  return (
    <ActivityShell
      header={
        <>
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-14 w-14 shrink-0 text-white hover:bg-slate-800"
              onClick={onBack}
              aria-label="Back"
            >
              <ArrowLeft className="h-7 w-7" />
            </Button>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-amber-400/90">
                Traffic light check
              </p>
              <h1 className={`truncate font-display font-bold ${titleCls}`}>{title}</h1>
              {saveHint ? (
                <p className="text-sm text-slate-400" aria-live="polite">
                  {saveHint}
                </p>
              ) : null}
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-14 min-h-[56px] rounded-xl border-slate-500 px-6 text-base text-white hover:bg-slate-800"
            onClick={onFinish}
          >
            View results
          </Button>
        </>
      }
    >
      {instructions ? (
        <p
          className={`mb-4 shrink-0 text-slate-200 ${big ? "text-xl md:text-2xl leading-relaxed" : "text-base md:text-lg"}`}
        >
          {instructions}
        </p>
      ) : null}

      {error ? (
        <div
          className="mb-4 shrink-0 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-rose-100"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {step === "pick" && (
        <ScrollMain>
          <h2 className={`mb-4 font-display font-bold text-white ${big ? "text-2xl md:text-3xl" : "text-xl md:text-2xl"}`}>
            Who is responding?
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 pb-4">
            {pupils.map((p) => (
              <button
                key={p.id}
                type="button"
                className="min-h-14 rounded-2xl border-2 border-slate-600 bg-slate-900 px-2 py-4 text-center font-display text-lg font-bold text-white shadow-md transition-colors hover:border-amber-400 hover:bg-slate-800 md:min-h-[60px] md:text-xl active:scale-[0.98]"
                onClick={() => {
                  setPupilId(p.id);
                  setStep("respond");
                }}
              >
                {p.firstName}
              </button>
            ))}
          </div>
        </ScrollMain>
      )}

      {step === "respond" && pupilId && (
        <div className="flex min-h-0 flex-1 flex-col">
          <h2 className={`shrink-0 font-display font-bold text-white ${big ? "text-2xl md:text-3xl" : "text-xl md:text-2xl"}`}>
            How do you feel about this?
          </h2>
          <div className="mt-6 flex min-h-0 flex-1 flex-col justify-center gap-4">
            <button
              type="button"
              disabled={submitMut.isPending}
              className={`w-full rounded-2xl border-2 border-[#14532d] bg-[#16a34a] font-display font-bold text-white shadow-lg transition-opacity disabled:opacity-60 ${btnCls}`}
              onClick={() => submitColour("green")}
            >
              I can do this on my own
            </button>
            <button
              type="button"
              disabled={submitMut.isPending}
              className={`w-full rounded-2xl border-2 border-[#78350f] bg-[#d97706] font-display font-bold text-white shadow-lg transition-opacity disabled:opacity-60 ${btnCls}`}
              onClick={() => submitColour("amber")}
            >
              I&apos;m nearly there
            </button>
            <button
              type="button"
              disabled={submitMut.isPending}
              className={`w-full rounded-2xl border-2 border-[#7f1d1d] bg-[#dc2626] font-display font-bold text-white shadow-lg transition-opacity disabled:opacity-60 ${btnCls}`}
              onClick={() => submitColour("red")}
            >
              I need more help
            </button>
          </div>
          <Button
            type="button"
            variant="ghost"
            className="mt-6 h-12 shrink-0 self-start text-slate-400 hover:text-white"
            onClick={() => {
              setPupilId(null);
              setStep("pick");
              setSaveHint(null);
              setError(null);
            }}
          >
            Choose someone else
          </Button>
        </div>
      )}

      {step === "saved" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-8 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-600">
            <Check className="h-14 w-14 text-white" strokeWidth={3} />
          </div>
          <p className="font-display text-2xl font-bold text-emerald-100 md:text-3xl">Saved. Thank you.</p>
        </div>
      )}
    </ActivityShell>
  );
}

function QuizActivity({
  checkId,
  title,
  instructions,
  questions,
  big,
  pupils,
  submitMut,
  onFinish,
  onBack,
}: {
  checkId: number;
  title: string;
  instructions?: string;
  questions: { prompt: string; options: string[]; correctIndex: number }[];
  big: boolean;
  pupils: { id: string; firstName: string }[];
  submitMut: ReturnType<typeof useSubmitQuickCheckAttempt>;
  onFinish: () => void;
  onBack: () => void;
}) {
  const [phase, setPhase] = useState<"pick" | "quiz">("pick");
  const [pupilId, setPupilId] = useState<string | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number[]>(() => questions.map(() => -1));
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [saveHint, setSaveHint] = useState<string | null>(null);

  const titleCls = big ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl";
  const promptCls = big ? "text-2xl md:text-3xl leading-snug" : "text-xl md:text-2xl leading-snug";
  const optCls = big ? "min-h-14 text-lg md:text-xl" : "min-h-14 text-base md:text-lg";

  const q = questions[qIndex];
  const progressPct = ((qIndex + 1) / questions.length) * 100;

  async function submitQuiz() {
    if (!pupilId) return;
    if (selected.some((s) => s < 0)) {
      setError("Answer every question before you submit.");
      return;
    }
    setError(null);
    setSaveHint("Sending…");
    try {
      await submitMut.mutateAsync({
        quickCheckId: checkId,
        body: { pupilId, response: { selectedIndices: selected } },
      });
      rewardQuickCheckOnce({
        checkId,
        pupilId,
        meta: { mode: "quiz", selectedIndices: selected },
      });
      setSaveHint(null);
      setDone(true);
    } catch {
      setSaveHint(null);
      setError("Could not save. Check your connection and try Submit again.");
    }
  }

  if (done) {
    return (
      <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-white">
        <header className="flex shrink-0 justify-end border-b border-slate-800 px-4 py-4 md:px-6">
          <Button
            type="button"
            variant="outline"
            className="h-14 min-h-[56px] rounded-xl border-slate-500 text-white"
            onClick={onFinish}
          >
            View results
          </Button>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
          <div className="flex h-28 w-28 items-center justify-center rounded-full bg-emerald-600">
            <Check className="h-16 w-16 text-white" strokeWidth={3} />
          </div>
          <p className="font-display text-2xl font-bold text-emerald-100 md:text-3xl">All sent. Well done.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Button
              type="button"
              className="h-14 min-h-[56px] rounded-xl bg-amber-500 px-8 text-lg font-bold text-slate-950"
              onClick={() => {
                setDone(false);
                setPhase("pick");
                setPupilId(null);
                setQIndex(0);
                setSelected(questions.map(() => -1));
                setError(null);
              }}
            >
              Another pupil
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-14 min-h-[56px] rounded-xl border-slate-500 text-white"
              onClick={onFinish}
            >
              View results
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ActivityShell
      header={
        <>
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-14 w-14 shrink-0 text-white hover:bg-slate-800"
              onClick={onBack}
              aria-label="Back"
            >
              <ArrowLeft className="h-7 w-7" />
            </Button>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-amber-400/90">Quick quiz</p>
              <h1 className={`truncate font-display font-bold ${titleCls}`}>{title}</h1>
              {saveHint ? (
                <p className="text-sm text-slate-400" aria-live="polite">
                  {saveHint}
                </p>
              ) : null}
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-14 min-h-[56px] rounded-xl border-slate-500 text-base text-white"
            onClick={onFinish}
          >
            View results
          </Button>
        </>
      }
    >
      {instructions && phase === "pick" ? (
        <p
          className={`mb-4 shrink-0 text-slate-200 ${big ? "text-xl md:text-2xl" : "text-base md:text-lg"}`}
        >
          {instructions}
        </p>
      ) : null}

      {error ? (
        <div className="mb-4 shrink-0 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-rose-100">
          {error}
        </div>
      ) : null}

      {phase === "pick" && (
        <ScrollMain>
          <h2 className={`mb-4 font-display font-bold ${big ? "text-2xl md:text-3xl" : "text-xl"}`}>
            Who is taking this quiz?
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 pb-4">
            {pupils.map((p) => (
              <button
                key={p.id}
                type="button"
                className="min-h-14 rounded-2xl border-2 border-slate-600 bg-slate-900 py-4 font-display text-lg font-bold hover:border-amber-400 md:min-h-[60px] md:text-xl active:scale-[0.98]"
                onClick={() => {
                  setPupilId(p.id);
                  setPhase("quiz");
                  setQIndex(0);
                  setSelected(questions.map(() => -1));
                  setError(null);
                }}
              >
                {p.firstName}
              </button>
            ))}
          </div>
        </ScrollMain>
      )}

      {phase === "quiz" && pupilId && q && (
        <ScrollMain className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-slate-400">
              <span className="text-base">
                Question {qIndex + 1} of {questions.length}
              </span>
            </div>
            <Progress value={progressPct} className="h-3 bg-slate-800" />
          </div>
          <p className={`font-display font-bold text-white ${promptCls}`}>{q.prompt}</p>
          <div className="flex flex-col gap-3 pb-6">
            {q.options.map((opt, i) => (
              <button
                key={i}
                type="button"
                className={`w-full rounded-2xl border-2 border-slate-600 bg-slate-900 px-4 py-4 font-semibold text-white transition-colors hover:border-amber-400 ${optCls} ${selected[qIndex] === i ? "border-amber-400 ring-2 ring-amber-400/50" : ""}`}
                onClick={() => {
                  setSelected((prev) => {
                    const next = [...prev];
                    next[qIndex] = i;
                    return next;
                  });
                }}
              >
                {opt}
              </button>
            ))}
          </div>
          <div className="sticky bottom-0 flex flex-wrap gap-4 border-t border-slate-800 bg-slate-950/95 py-4 backdrop-blur-sm">
            {qIndex > 0 ? (
              <Button
                type="button"
                variant="outline"
                className="h-14 min-h-[56px] min-w-[140px] rounded-xl border-slate-500 text-white"
                onClick={() => setQIndex((i) => i - 1)}
              >
                Back
              </Button>
            ) : null}
            {qIndex < questions.length - 1 ? (
              <Button
                type="button"
                className="h-14 min-h-[56px] min-w-[140px] rounded-xl bg-amber-500 text-lg font-bold text-slate-950"
                disabled={selected[qIndex] < 0}
                onClick={() => setQIndex((i) => i + 1)}
              >
                Next
              </Button>
            ) : (
              <Button
                type="button"
                className="h-14 min-h-[56px] min-w-[180px] rounded-xl bg-emerald-600 text-lg font-bold text-white"
                disabled={submitMut.isPending || selected.some((s) => s < 0)}
                onClick={submitQuiz}
              >
                {submitMut.isPending ? "Sending…" : "Submit answers"}
              </Button>
            )}
          </div>
        </ScrollMain>
      )}
    </ActivityShell>
  );
}

function TeacherJudgementActivity({
  checkId,
  title,
  instructions,
  pupils,
  submitMut,
  onFinish,
  onBack,
}: {
  checkId: number;
  title: string;
  instructions?: string;
  pupils: { id: string; firstName: string }[];
  submitMut: ReturnType<typeof useSubmitQuickCheckAttempt>;
  onFinish: () => void;
  onBack: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saveHint, setSaveHint] = useState<string | null>(null);
  const [markedIds, setMarkedIds] = useState<Set<string>>(new Set());
  const [listFilter, setListFilter] = useState<"all" | "unmarked">("all");

  const visiblePupils = listFilter === "unmarked" ? pupils.filter((p) => !markedIds.has(p.id)) : pupils;

  async function setJudgement(pupilId: string, judgement: "secure" | "developing" | "needs_support") {
    setError(null);
    setSaveHint("Saving…");
    try {
      await submitMut.mutateAsync({
        quickCheckId: checkId,
        body: { pupilId, judgement },
      });
      setMarkedIds((prev) => new Set(prev).add(pupilId));
      rewardQuickCheckOnce({
        checkId,
        pupilId,
        meta: { mode: "teacher_judgement", judgement },
      });
      setSaveHint("Saved.");
      setTimeout(() => setSaveHint(null), 900);
    } catch {
      setSaveHint(null);
      setError("Something went wrong saving. Tap the band again or check your connection.");
    }
  }

  return (
    <ActivityShell
      header={
        <>
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-14 w-14 shrink-0 text-white hover:bg-slate-800"
              onClick={onBack}
              aria-label="Back"
            >
              <ArrowLeft className="h-7 w-7" />
            </Button>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-amber-400/90">Teacher judgement</p>
              <h1 className="truncate font-display text-2xl font-bold md:text-3xl">{title}</h1>
              {saveHint ? (
                <p className="text-sm text-slate-400" aria-live="polite">
                  {saveHint}
                </p>
              ) : null}
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-14 min-h-[56px] rounded-xl border-slate-500 text-white"
            onClick={onFinish}
          >
            View results
          </Button>
        </>
      }
    >
      {instructions ? (
        <p className="mb-3 shrink-0 text-base text-slate-200 md:text-lg">{instructions}</p>
      ) : null}
      {error ? (
        <div className="mb-3 shrink-0 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-rose-100">
          {error}
        </div>
      ) : null}

      <div className="mb-3 shrink-0 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-3 md:px-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Quick legend</p>
        <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-300">
          <span>
            <span className="mr-1 inline-block h-3 w-3 rounded-full bg-[#16a34a]" /> Secure
          </span>
          <span>
            <span className="mr-1 inline-block h-3 w-3 rounded-full bg-[#d97706]" /> Nearly there
          </span>
          <span>
            <span className="mr-1 inline-block h-3 w-3 rounded-full bg-[#dc2626]" /> Needs support
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setListFilter("all")}
            className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              listFilter === "all" ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            All pupils ({pupils.length})
          </button>
          <button
            type="button"
            onClick={() => setListFilter("unmarked")}
            className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              listFilter === "unmarked"
                ? "bg-amber-500 text-slate-950"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            Left to mark ({pupils.filter((p) => !markedIds.has(p.id)).length})
          </button>
        </div>
      </div>

      <ScrollMain>
        <p className="mb-4 font-display text-lg font-bold text-white md:text-xl">
          Tap a column for each child
        </p>
        <ul className="flex flex-col gap-3 pb-6">
          {visiblePupils.length === 0 ? (
            <li className="rounded-2xl border border-slate-700 bg-slate-900/60 px-4 py-8 text-center text-slate-400">
              Everyone in this view is marked. Switch to{" "}
              <button
                type="button"
                className="font-semibold text-amber-400 underline"
                onClick={() => setListFilter("all")}
              >
                All pupils
              </button>{" "}
              to review.
            </li>
          ) : null}
          {visiblePupils.map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-700 bg-slate-900/80 p-4 md:flex-row md:items-center md:justify-between"
            >
              <span className="min-w-[8rem] font-display text-xl font-bold text-white md:text-2xl">
                {p.firstName}
                {markedIds.has(p.id) ? (
                  <span className="ml-2 text-sm font-normal text-emerald-400">Recorded</span>
                ) : null}
              </span>
              <div className="flex flex-1 flex-wrap gap-2 md:justify-end">
                <button
                  type="button"
                  disabled={submitMut.isPending}
                  className="min-h-14 min-w-[120px] flex-1 rounded-xl border-2 border-[#14532d] bg-[#16a34a] px-3 py-3 font-display text-base font-bold text-white md:flex-initial md:px-4 md:text-lg"
                  onClick={() => setJudgement(p.id, "secure")}
                >
                  Secure
                </button>
                <button
                  type="button"
                  disabled={submitMut.isPending}
                  className="min-h-14 min-w-[130px] flex-1 rounded-xl border-2 border-[#78350f] bg-[#d97706] px-3 py-3 font-display text-base font-bold text-white md:flex-initial md:px-4 md:text-lg"
                  onClick={() => setJudgement(p.id, "developing")}
                >
                  Nearly there
                </button>
                <button
                  type="button"
                  disabled={submitMut.isPending}
                  className="min-h-14 min-w-[150px] flex-1 rounded-xl border-2 border-[#7f1d1d] bg-[#dc2626] px-3 py-3 font-display text-base font-bold text-white md:flex-initial md:px-4 md:text-lg"
                  onClick={() => setJudgement(p.id, "needs_support")}
                >
                  Needs support
                </button>
              </div>
            </li>
          ))}
        </ul>
      </ScrollMain>
    </ActivityShell>
  );
}
