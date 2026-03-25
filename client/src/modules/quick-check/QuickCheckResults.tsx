import { ArrowLeft, Loader2, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuickCheckResults, useQuickChecksList } from "@/hooks/use-quick-checks";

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

function formatWhen(iso: string | Date | null | undefined): string {
  if (iso == null) return "";
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function QuickCheckResults({
  checkId,
  onBackToActivity,
  onNewCheck,
  onSwitchCheck,
}: {
  checkId: number;
  onBackToActivity: () => void;
  onNewCheck: () => void;
  onSwitchCheck: (id: number, view: "activity" | "results") => void;
}) {
  const resultsQuery = useQuickCheckResults(checkId);
  const listQuery = useQuickChecksList();

  if (resultsQuery.isLoading) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-slate-950 text-white">
        <Loader2 className="h-12 w-12 animate-spin text-amber-400" aria-hidden />
        <p className="mt-6 text-xl text-slate-300">Summarising responses…</p>
      </div>
    );
  }

  if (resultsQuery.isError || !resultsQuery.data) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-6 bg-slate-950 px-6 text-white">
        <p className="text-center text-xl text-rose-200">Couldn&apos;t load results.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-14 min-h-[56px] rounded-xl border-slate-500 text-white"
            onClick={() => resultsQuery.refetch()}
          >
            <RefreshCw className="mr-2 h-5 w-5" />
            Try again
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-14 min-h-[56px] rounded-xl border-slate-500 text-white"
            onClick={onNewCheck}
          >
            New check
          </Button>
        </div>
      </div>
    );
  }

  const r = resultsQuery.data;
  const { bands } = r;
  const lastAt = r.lastResponseAt ?? null;
  const support = bands.needsSupport.count;
  const nearly = bands.nearlyThere.count;
  const secure = bands.secure.count;
  const total = r.attemptCount;

  function BandCard({
    label,
    subtitle,
    bandKey,
    bg,
    border,
    text,
  }: {
    label: string;
    subtitle: string;
    bandKey: "secure" | "nearlyThere" | "needsSupport";
    bg: string;
    border: string;
    text: string;
  }) {
    const b = bands[bandKey];
    return (
      <div className={`flex flex-col rounded-2xl border-2 ${border} ${bg} p-5 shadow-lg`}>
        <div className="mb-2 flex items-center gap-2">
          <Users className={`h-7 w-7 ${text}`} aria-hidden />
          <span className={`font-display text-3xl font-black ${text}`}>{b.count}</span>
        </div>
        <h3 className={`font-display text-xl font-bold ${text}`}>{label}</h3>
        <p className={`mt-1 text-sm opacity-95 ${text}`}>{subtitle}</p>
        <ul className="mt-4 flex max-h-52 min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {b.pupils.length === 0 ? (
            <li className={`text-sm ${text} opacity-80`}>No responses here yet</li>
          ) : (
            b.pupils.map((p) => (
              <li
                key={p.id}
                className={`rounded-xl bg-black/15 px-3 py-2.5 font-display text-base font-semibold ${text}`}
              >
                {p.firstName}
              </li>
            ))
          )}
        </ul>
      </div>
    );
  }

  const recentOthers =
    listQuery.data?.filter((c) => c.id !== checkId).slice(0, 10) ?? [];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-white">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-14 w-14 shrink-0 text-white hover:bg-slate-800"
            onClick={onBackToActivity}
            aria-label="Back to activity"
          >
            <ArrowLeft className="h-7 w-7" />
          </Button>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-amber-400/90">Results</p>
            <h1 className="truncate font-display text-2xl font-bold md:text-3xl">{r.title}</h1>
            <p className="mt-0.5 truncate text-sm text-slate-400">
              {r.area} · {formatModeLabel(r.mode)}
            </p>
          </div>
        </div>
        <Button
          type="button"
          className="h-14 min-h-[56px] shrink-0 rounded-xl bg-amber-500 px-6 text-base font-bold text-slate-950 hover:bg-amber-400"
          onClick={onNewCheck}
        >
          New check
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-6">
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="rounded-2xl border border-slate-700 bg-gradient-to-r from-slate-900 to-slate-900/60 p-5 md:flex md:items-center md:justify-between md:gap-8 md:p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">At a glance</p>
              <p className="mt-2 font-display text-3xl font-black text-white md:text-4xl">{total}</p>
              <p className="text-sm text-slate-400">
                {total === 1 ? "response recorded" : "responses recorded"}
                {lastAt ? ` · last at ${formatWhen(lastAt)}` : ""}
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-3 md:mt-0">
              <div className="rounded-xl bg-[#14532d]/80 px-4 py-3 text-center min-[180px] flex-1 border border-[#16a34a]/50">
                <p className="text-2xl font-black text-white">{secure}</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200/90">Secure</p>
              </div>
              <div className="rounded-xl bg-[#78350f]/80 px-4 py-3 text-center min-[180px] flex-1 border border-[#d97706]/50">
                <p className="text-2xl font-black text-white">{nearly}</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-100/90">Nearly there</p>
              </div>
              <div className="rounded-xl bg-[#7f1d1d]/80 px-4 py-3 text-center min-[180px] flex-1 border border-[#dc2626]/50">
                <p className="text-2xl font-black text-white">{support}</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-red-100/90">Extra support</p>
              </div>
            </div>
          </section>

          <p className="max-w-3xl text-base text-slate-300 md:text-lg">
            Celebrate what&apos;s secure, nudge those who are nearly there, and plan a calm check-in for
            children who need another look—no labels, just next steps.
          </p>

          <div className="grid gap-5 lg:grid-cols-3">
            <BandCard
              label="Secure"
              subtitle="Ready to move on or go deeper"
              bandKey="secure"
              bg="bg-[#14532d]/90"
              border="border-[#16a34a]"
              text="text-white"
            />
            <BandCard
              label="Nearly there"
              subtitle="A wee recap or paired talk often lands the learning"
              bandKey="nearlyThere"
              bg="bg-[#78350f]/90"
              border="border-[#d97706]"
              text="text-white"
            />
            <BandCard
              label="Would benefit from support"
              subtitle="Small group, modelled example, or a quick 1:1—everyone gets there in their own time"
              bandKey="needsSupport"
              bg="bg-[#7f1d1d]/90"
              border="border-[#dc2626]"
              text="text-white"
            />
          </div>

          {recentOthers.length > 0 ? (
            <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
              <h2 className="font-display text-lg font-bold text-white">Other recent checks</h2>
              <p className="mt-1 text-sm text-slate-500">Jump back to results or continue collecting responses.</p>
              <ul className="mt-4 flex flex-col gap-2">
                {recentOthers.map((c) => {
                  const last = c.lastAttemptAt ?? c.createdAt;
                  return (
                    <li
                      key={c.id}
                      className="flex flex-col gap-3 rounded-xl border border-slate-700 bg-slate-950/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">{c.title}</p>
                        <p className="text-sm text-slate-500">
                          {formatModeLabel(c.mode)}
                          {last ? ` · ${formatWhen(last)}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-shrink-0 flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-11 rounded-lg border-slate-600 text-slate-100"
                          onClick={() => onSwitchCheck(c.id, "activity")}
                        >
                          Open activity
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          className="h-11 rounded-lg bg-slate-800 text-white hover:bg-slate-700"
                          onClick={() => onSwitchCheck(c.id, "results")}
                        >
                          View results
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <p className="pb-8 text-center text-sm text-slate-600">
            Responses stay on this check—you can close the page and return anytime from Recent checks on
            the setup screen.
          </p>
        </div>
      </div>
    </div>
  );
}
