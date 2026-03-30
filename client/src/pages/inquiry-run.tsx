import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useParams } from "wouter";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MonitorPlay,
  PauseCircle,
  PlayCircle,
  Save,
  Sparkles,
  RefreshCw,
  TabletSmartphone,
  Users,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";
import { emitEconomyEvent } from "@/modules/economy/api";
import { fetchInquirySettings, saveInquiryArtifact, saveInquirySession, type InquirySessionRecord, type InquirySettings } from "@/modules/inquiry/store";
import {
  InquiryShell,
  Metric,
  ResponseChip,
  StoryLine,
  StepRail,
  buildSummaryArtifact,
  iconForSubject,
  toTheme,
  useInquiryData,
} from "@/modules/inquiry/shared";
import { PRESET_LABELS, STAGE_LABELS, SUBJECT_LABELS, SessionBadge, StepPill, Surface, formatDateTime } from "@/modules/inquiry/layout";

export default function InquiryRunPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { data: pupils = [] } = usePupilsRoster(false);
  const { session, responses, refetch } = useInquiryData(sessionId);
  const settingsQuery = useQuery({ queryKey: ["inquiry-settings"], queryFn: fetchInquirySettings });
  const [settings, setSettings] = useState<InquirySettings | null>(null);
  useEffect(() => {
    if (settingsQuery.data) setSettings(settingsQuery.data);
  }, [settingsQuery.data]);

  const theme = toTheme(session?.subject ?? "science");
  const currentStep = session ? session.steps[Math.max(0, Math.min(session.currentStepIndex, session.steps.length - 1))] : null;
  const stageProgress = session ? Math.round(((session.currentStepIndex + 1) / session.steps.length) * 100) : 0;
  const currentResponses = useMemo(() => {
    if (!session || !currentStep) return [];
    return responses
      .map((record) => ({ record, step: record.responses[currentStep.key] }))
      .filter((entry) => Boolean(entry.step));
  }, [currentStep, responses, session]);

  async function persist(next: InquirySessionRecord) {
    await saveInquirySession({ ...next, updatedAt: new Date().toISOString() });
    queryClient.invalidateQueries({ queryKey: ["inquiry-session", sessionId] });
    queryClient.invalidateQueries({ queryKey: ["inquiry-sessions"] });
    await refetch();
  }

  async function step(delta: number) {
    if (!session) return;
    const next = { ...session, currentStepIndex: Math.max(0, Math.min(session.steps.length - 1, session.currentStepIndex + delta)), status: "live" as const };
    await persist(next);
  }

  async function togglePause() {
    if (!session) return;
    await persist({ ...session, status: session.status === "paused" ? "live" : "paused" });
  }

  async function closeSession() {
    if (!session) return;
    const closed: InquirySessionRecord = { ...session, status: "closed", closedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    const artifact = buildSummaryArtifact(closed, responses);
    await saveInquirySession(closed);
    await saveInquiryArtifact(artifact);
    if (settings?.rewardOnCompletion && settings.rewardMode !== "off") {
      const participantIds = responses.filter((record) => record.completed || Object.keys(record.responses).length > 0).map((record) => record.pupilId);
      if (participantIds.length) {
        await emitEconomyEvent({
          toolKey: "inquiry",
          eventType: "session_completed",
          pupilIds: participantIds,
          attemptId: `inquiry:${session.sessionId}:reward`,
          amount: settings.rewardAmount,
          meta: { sessionId: session.sessionId, classId: session.classId, source: "Inquiry Studio" },
        });
      }
    }
    queryClient.invalidateQueries({ queryKey: ["inquiry-session", sessionId] });
    queryClient.invalidateQueries({ queryKey: ["inquiry-sessions"] });
    setLocation(`/inquiry/review/${encodeURIComponent(session.sessionId)}`);
  }

  function speakPrompt() {
    if (!currentStep || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentStep.prompt);
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  }

  if (!session) {
    return <InquiryShell title="Inquiry Studio" subtitle="Loading the projector stage..." theme={theme} />;
  }

  const currentPromptText = currentStep?.prompt ?? session.bigQuestion;

  return (
    <InquiryShell
      title={session.title}
      subtitle={`${session.classLabel} · ${STAGE_LABELS[session.stage]} · ${SUBJECT_LABELS[session.subject]} · ${session.status.toUpperCase()}`}
      theme={theme}
      right={
        <>
          <Button type="button" variant="outline" className="rounded-full border-slate-200 bg-white/80 text-slate-700 hover:bg-white" asChild>
            <Link href="/inquiry">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Dashboard
            </Link>
          </Button>
          <Button type="button" className="rounded-full bg-slate-950 text-white hover:bg-slate-800" onClick={() => window.open(`/inquiry/pupil/${encodeURIComponent(session.sessionId)}`, "_blank", "noopener,noreferrer,width=1180,height=860")}>
            <TabletSmartphone className="mr-2 h-4 w-4" />
            Open kiosk
          </Button>
          <Button type="button" variant="outline" className="rounded-full border-slate-200 bg-white/80 text-slate-700 hover:bg-white" onClick={() => void togglePause()}>
            {session.status === "paused" ? <PlayCircle className="mr-2 h-4 w-4" /> : <PauseCircle className="mr-2 h-4 w-4" />}
            {session.status === "paused" ? "Resume" : "Pause"}
          </Button>
          <Button type="button" className="rounded-full bg-cyan-500 text-white hover:bg-cyan-400" onClick={() => void closeSession()}>
            <Save className="mr-2 h-4 w-4" />
            Close and review
          </Button>
        </>
      }
    >
      <div className="grid h-full min-h-0 gap-4 xl:grid-cols-[0.92fr_1.2fr_0.88fr]">
        <section className="min-h-0">
          <Surface className="flex h-full min-h-0 flex-col overflow-hidden">
            <div className="border-b border-slate-200/80 px-5 py-4">
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Step rail</p>
              <h2 className="inquiry-display text-2xl leading-none tracking-[-0.04em]">Question flow</h2>
            </div>
            <div className="min-h-0 flex-1 p-4">
              <StepRail steps={session.steps} currentStepKey={currentStep?.key ?? session.steps[0]?.key ?? ""} accent={theme.accent} />
            </div>
          </Surface>
        </section>

        <section className="min-h-0">
          <Surface className="flex h-full min-h-0 flex-col overflow-hidden">
            <div className="border-b border-slate-200/80 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Live stage</p>
                  <h2 className="inquiry-display text-3xl leading-none tracking-[-0.04em]">Projector mode</h2>
                </div>
                <SessionBadge>{session.status.toUpperCase()}</SessionBadge>
              </div>
              <div className="mt-4 h-2 rounded-full bg-slate-100">
                <div className="h-full rounded-full" style={{ width: `${stageProgress}%`, background: theme.accent }} />
              </div>
            </div>
            <div className="grid min-h-0 flex-1 gap-4 p-5 xl:grid-cols-[1.05fr_0.95fr]">
              <div className="min-h-0 space-y-4">
                <div className="rounded-[30px] p-5 shadow-[0_24px_60px_rgba(15,23,42,0.08)]" style={{ background: `linear-gradient(145deg, ${theme.accentSoft}, rgba(255,255,255,0.95))`, border: `1px solid ${theme.border}` }}>
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">
                    {iconForSubject(session.subject)}
                    Current prompt
                  </div>
                  <h3 className="inquiry-display mt-4 text-4xl leading-tight tracking-[-0.05em] text-slate-950">{currentPromptText}</h3>
                  {currentStep?.cue ? <p className="mt-3 text-sm font-semibold text-slate-600">{currentStep.cue}</p> : null}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {currentStep?.choices?.length ? currentStep.choices.map((choice) => (
                      <span key={choice} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-bold text-slate-700">
                        {choice}
                      </span>
                    )) : (
                      <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-bold text-slate-700">
                        Use a sentence stem
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Metric label="Step" value={currentStep?.label ?? "-"} hint={`${session.currentStepIndex + 1} of ${session.steps.length}`} accent={theme.accent} />
                  <Metric label="Responses" value={String(currentResponses.length)} hint="Current step" accent={theme.accent} />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <StoryLine label="Safety" value={session.safetyPrompt} accent={theme.accent} />
                  <StoryLine label="Word bank" value={session.wordBank.join(" · ")} accent={theme.accent} />
                </div>
              </div>
              <div className="min-h-0 space-y-4">
                <div className="rounded-[28px] border border-slate-200/80 bg-white/82 p-4">
                  <div className="flex items-center gap-2">
                    <Clock3 className="h-4 w-4 text-slate-700" />
                    <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Teacher controls</p>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button type="button" variant="outline" className="rounded-2xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => void step(-1)}>
                      <ChevronLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                    <Button type="button" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800" onClick={() => void step(1)}>
                      Next
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                    <Button type="button" variant="outline" className="rounded-2xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => void togglePause()}>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      {session.status === "paused" ? "Resume" : "Pause"}
                    </Button>
                    <Button type="button" variant="outline" className="rounded-2xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => void closeSession()}>
                      <Save className="mr-2 h-4 w-4" />
                      Close
                    </Button>
                  </div>
                  <Button type="button" className="mt-3 w-full rounded-2xl bg-cyan-500 text-white hover:bg-cyan-400" onClick={() => speakPrompt()}>
                    <Volume2 className="mr-2 h-4 w-4" />
                    Read the prompt aloud
                  </Button>
                </div>
                <div className="rounded-[28px] border border-slate-200/80 bg-white/82 p-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-slate-700" />
                    <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Session stats</p>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Metric label="Pupils" value={String(pupils.length)} hint="Roster" accent={theme.accent} />
                    <Metric label="Steps" value={String(session.steps.length)} hint="Preset" accent={theme.accent} />
                    <Metric label="Live" value={String(currentResponses.length)} hint="This step" accent={theme.accent} />
                  </div>
                </div>
              </div>
            </div>
          </Surface>
        </section>

        <section className="min-h-0">
          <Surface className="flex h-full min-h-0 flex-col overflow-hidden">
            <div className="border-b border-slate-200/80 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Response sampling</p>
                  <h2 className="inquiry-display text-2xl leading-none tracking-[-0.03em]">What pupils are saying</h2>
                </div>
                <SessionBadge>{responses.length} records</SessionBadge>
              </div>
            </div>
            <div className="grid min-h-0 flex-1 gap-3 p-4">
              {currentResponses.length ? currentResponses.slice(0, 5).map(({ record, step }) => (
                <ResponseChip
                  key={record.pupilId}
                  name={record.pupilName}
                  step={step?.stepLabel ?? currentStep?.label ?? "Step"}
                  text={step?.value ?? "Waiting for a response..."}
                  time={formatDateTime(step?.updatedAt ?? record.updatedAt)}
                  accent={theme.accent}
                />
              )) : (
                <div className="rounded-[24px] border border-dashed border-slate-200 bg-white/70 p-5 text-sm text-slate-500">
                  No live responses yet. Open the kiosk and the class will appear here.
                </div>
              )}
              <div className="rounded-[28px] border border-slate-200/80 bg-white/82 p-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-slate-700" />
                  <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Completion reward</p>
                </div>
                <div className="mt-3 text-sm leading-6 text-slate-600">
                  {settings?.rewardOnCompletion && settings.rewardMode !== "off"
                    ? `If enabled, closing this session can emit a class economy event for ${settings.rewardAmount} coin${settings.rewardAmount === 1 ? "" : "s"}.`
                    : "Economy reward is off by default. Inquiry stays useful even without the economy layer."}
                </div>
              </div>
            </div>
          </Surface>
        </section>
      </div>
    </InquiryShell>
  );
}
