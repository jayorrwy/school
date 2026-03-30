import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import {
  ArrowLeft,
  BookOpenCheck,
  MonitorPlay,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { buildInquiryStepRollups, fetchInquirySettings, saveInquiryArtifact, saveInquirySession, type InquiryArtifactRecord } from "@/modules/inquiry/store";
import { InquiryShell, Metric, StoryLine, buildSummaryArtifact, useInquiryData, toTheme } from "@/modules/inquiry/shared";
import { STAGE_LABELS, SessionBadge, formatDateTime, previewText, splitList } from "@/modules/inquiry/layout";

export default function InquiryReviewPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const queryClient = useQueryClient();
  const { session, responses, artifact, refetch } = useInquiryData(sessionId);
  const settingsQuery = useQuery({ queryKey: ["inquiry-settings"], queryFn: fetchInquirySettings });
  const [artifactDraft, setArtifactDraft] = useState<InquiryArtifactRecord | null>(null);

  useEffect(() => {
    if (artifact) setArtifactDraft(artifact);
    else if (session) setArtifactDraft(buildSummaryArtifact(session, responses));
  }, [artifact, responses, session]);

  const theme = toTheme(session?.subject ?? "science");
  const stepRollups = useMemo(() => (session ? buildInquiryStepRollups(session, responses) : []), [session, responses]);
  const responseGroups = useMemo(() => {
    if (!session) return [];
    return responses.map((record) => {
      const last = session.steps.map((step) => record.responses[step.key]).filter(Boolean).slice(-1)[0] ?? null;
      return {
        name: record.pupilName,
        progress: Object.keys(record.responses).length,
        total: session.steps.length,
        current: last?.value ?? "Waiting for a response...",
        step: last?.stepLabel ?? "Step",
        updatedAt: last?.updatedAt ?? record.updatedAt,
      };
    });
  }, [responses, session]);

  async function saveArtifact() {
    if (!session || !artifactDraft) return;
    const next: InquiryArtifactRecord = {
      ...artifactDraft,
      updatedAt: new Date().toISOString(),
      summary: buildSummaryArtifact(session, responses).summary,
      teacherHighlights: splitList(artifactDraft.teacherHighlights.join("\n")),
    };
    await saveInquiryArtifact(next);
    await saveInquirySession({ ...session, status: "closed", closedAt: session.closedAt ?? new Date().toISOString(), updatedAt: new Date().toISOString() });
    queryClient.invalidateQueries({ queryKey: ["inquiry-artifact", sessionId] });
    queryClient.invalidateQueries({ queryKey: ["inquiry-session", sessionId] });
    await refetch();
  }

  if (!session || !artifactDraft) {
    return <InquiryShell title="Inquiry Studio" subtitle="Loading the review summary..." theme={theme} />;
  }

  return (
    <InquiryShell
      title={session.title}
      subtitle={`${session.classLabel} · review summary · ${responses.length} pupil responses`}
      theme={theme}
      right={
        <>
          <Button type="button" variant="outline" className="rounded-full border-slate-200 bg-white/80 text-slate-700 hover:bg-white" asChild>
            <Link href="/inquiry">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Dashboard
            </Link>
          </Button>
          <Button type="button" variant="outline" className="rounded-full border-slate-200 bg-white/80 text-slate-700 hover:bg-white" asChild>
            <Link href={`/inquiry/run/${encodeURIComponent(session.sessionId)}`}>
              <MonitorPlay className="mr-2 h-4 w-4" />
              Reopen projector
            </Link>
          </Button>
          <Button type="button" className="rounded-full bg-slate-950 text-white hover:bg-slate-800" onClick={() => void saveArtifact()}>
            <Save className="mr-2 h-4 w-4" />
            Save review
          </Button>
        </>
      }
    >
      <div className="grid h-full min-h-0 gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <section className="min-h-0 space-y-4">
          <div className="rounded-[28px] border border-white/70 bg-white/82 p-5 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
            <div className="flex items-center gap-2">
              <BookOpenCheck className="h-5 w-5 text-slate-700" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Summary</p>
                <h2 className="inquiry-display text-3xl leading-none tracking-[-0.04em]">Class conclusion</h2>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Metric label="Responses" value={String(responses.length)} hint="Recorded pupils" accent={theme.accent} />
              <Metric label="Steps" value={String(session.steps.length)} hint="Inquiry flow" accent={theme.accent} />
              <Metric label="Stage" value={STAGE_LABELS[session.stage]} hint="Scaffolding" accent={theme.accent} />
            </div>
            <div className="mt-5">
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Per-step snapshot</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {stepRollups.map((rollup) => (
                  <div key={rollup.stepKey} className="rounded-[20px] border border-slate-200/90 bg-white/92 px-4 py-3 shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-black text-slate-900">{rollup.stepLabel}</p>
                      <span className="shrink-0 text-[11px] font-bold text-slate-500">
                        {rollup.answeredCount}/{rollup.pupilTotal}
                      </span>
                    </div>
                    {rollup.answeredCount === 0 ? (
                      <p className="mt-2 text-xs text-slate-500">No answers yet.</p>
                    ) : rollup.choiceTally.length ? (
                      <ul className="mt-2 space-y-1 text-xs leading-relaxed text-slate-700">
                        {rollup.choiceTally.slice(0, 3).map((row) => (
                          <li key={row.label}>
                            <span className="font-semibold text-slate-800">{row.count}×</span> {previewText(row.label, 72)}
                          </li>
                        ))}
                      </ul>
                    ) : rollup.sampleQuote ? (
                      <p className="mt-2 text-xs italic leading-relaxed text-slate-600">“{previewText(rollup.sampleQuote, 120)}”</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Class conclusion</span>
                <Textarea value={artifactDraft.classConclusion} onChange={(event) => setArtifactDraft((current) => current ? { ...current, classConclusion: event.target.value } : current)} className="min-h-[112px] rounded-[24px] border-slate-200 bg-white/92" />
              </label>
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Teacher highlights</span>
                <Textarea value={artifactDraft.teacherHighlights.join("\n")} onChange={(event) => setArtifactDraft((current) => current ? { ...current, teacherHighlights: splitList(event.target.value) } : current)} className="min-h-[112px] rounded-[24px] border-slate-200 bg-white/92" />
              </label>
            </div>
          </div>
          <div className="rounded-[28px] border border-white/70 bg-white/82 p-5 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-slate-700" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Saved artifact</p>
                <h3 className="inquiry-display text-2xl leading-none tracking-[-0.03em]">What this session means</h3>
              </div>
            </div>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">{artifactDraft.summary}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <StoryLine label="First highlight" value={artifactDraft.teacherHighlights[0] ?? "No highlight yet"} accent={theme.accent} />
              <StoryLine label="Second highlight" value={artifactDraft.teacherHighlights[1] ?? "No highlight yet"} accent={theme.accent} />
            </div>
          </div>
        </section>

        <section className="min-h-0 space-y-4">
          <div className="rounded-[28px] border border-white/70 bg-white/82 p-5 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Response review</p>
                <h2 className="inquiry-display text-2xl leading-none tracking-[-0.03em]">Latest pupil evidence</h2>
              </div>
              <SessionBadge>{responseGroups.length}</SessionBadge>
            </div>
            <div className="mt-4 grid gap-3">
              {responseGroups.length ? responseGroups.slice(0, 5).map((entry) => (
                <div key={entry.name} className="rounded-[22px] border border-white/80 bg-white/90 px-4 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-950 text-[11px] font-black text-white">{entry.name.slice(0, 2).toUpperCase()}</span>
                      <div>
                        <p className="text-sm font-black text-slate-900">{entry.name}</p>
                        <p className="text-[11px] font-semibold text-slate-500">{entry.progress} / {entry.total} steps</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-400">{entry.progress === entry.total ? "Complete" : "Building"}</span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-700">{previewText(entry.current, 100)}</p>
                  <div className="mt-2 text-[11px] font-semibold text-slate-500">{entry.step} · {formatDateTime(entry.updatedAt)}</div>
                </div>
              )) : (
                <div className="rounded-[24px] border border-dashed border-slate-200 bg-white/70 p-5 text-sm text-slate-500">No pupil evidence saved yet.</div>
              )}
            </div>
          </div>
          <div className="rounded-[28px] border border-white/70 bg-white/82 p-5 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-slate-700" />
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Economy hook</p>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {settingsQuery.data?.rewardOnCompletion && settingsQuery.data.rewardMode !== "off"
                ? `This session can emit a completion reward of ${settingsQuery.data.rewardAmount} coin${settingsQuery.data.rewardAmount === 1 ? "" : "s"} if the teacher enabled it.`
                : "Completion rewards are off by default. Inquiry stays useful even without the economy layer."}
            </p>
          </div>
        </section>
      </div>
    </InquiryShell>
  );
}
