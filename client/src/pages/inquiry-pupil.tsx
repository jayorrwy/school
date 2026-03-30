import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import {
  ArrowRight,
  ChevronLeft,
  MonitorPlay,
  RefreshCw,
  ShieldCheck,
  TabletSmartphone,
  Target,
  X,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";
import { fetchInquirySettings, saveInquiryResponse, type InquiryResponseRecord, type InquirySettings } from "@/modules/inquiry/store";
import {
  InquiryPupilShell,
  Metric,
  LoadingPanel,
  StepRail,
  makeStepResponse,
  toTheme,
  useInquiryData,
} from "@/modules/inquiry/shared";
import { STAGE_LABELS, SUBJECT_LABELS, SessionBadge, StepPill } from "@/modules/inquiry/layout";

export default function InquiryPupilPage() {
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;
  const { data: pupils = [] } = usePupilsRoster(false);
  const sortedPupils = useMemo(() => [...pupils].sort((a, b) => a.sortOrder - b.sortOrder || a.firstName.localeCompare(b.firstName)), [pupils]);
  const { session, responses, refetch } = useInquiryData(sessionId);
  const settingsQuery = useQuery({ queryKey: ["inquiry-settings"], queryFn: fetchInquirySettings });
  const [settings, setSettings] = useState<InquirySettings | null>(null);
  useEffect(() => {
    if (settingsQuery.data) setSettings(settingsQuery.data);
  }, [settingsQuery.data]);

  const [selectedPupilId, setSelectedPupilId] = useState("");
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [followTeacher, setFollowTeacher] = useState(true);
  const [responseDraft, setResponseDraft] = useState<Record<string, { stepKey: string; stepLabel: string; value: string; choice?: string; updatedAt: string; submittedAt: string }>>({});
  const [draftText, setDraftText] = useState("");
  const [draftChoice, setDraftChoice] = useState("");

  useEffect(() => {
    if (!selectedPupilId && sortedPupils[0]) setSelectedPupilId(sortedPupils[0].id);
  }, [selectedPupilId, sortedPupils]);

  const currentPupil = sortedPupils.find((pupil) => pupil.id === selectedPupilId) ?? null;
  const currentRecord = responses.find((record) => record.pupilId === selectedPupilId) ?? null;
  const theme = toTheme(session?.subject ?? "science");
  const currentStep = session ? session.steps[Math.max(0, Math.min(currentStepIndex, session.steps.length - 1))] : null;
  const completedSteps = currentRecord ? Object.keys(currentRecord.responses).length : 0;
  const liveFollow = Boolean(session?.status === "live" && followTeacher);
  const teacherStepIndex = session ? Math.max(0, Math.min(session.steps.length - 1, session.currentStepIndex)) : 0;

  useEffect(() => {
    if (currentRecord) {
      setResponseDraft(currentRecord.responses);
    } else {
      setResponseDraft({});
    }
  }, [currentRecord]);

  useEffect(() => {
    if (!session) return;
    if (session.status === "live" && followTeacher) {
      const t = Math.max(0, Math.min(session.steps.length - 1, session.currentStepIndex));
      setCurrentStepIndex(t);
      return;
    }
    if (currentRecord) {
      const foundIndex = session.steps.findIndex((step) => Boolean(currentRecord.responses[step.key])) ?? 0;
      setCurrentStepIndex(Math.max(0, foundIndex));
    } else {
      setCurrentStepIndex(0);
    }
  }, [session, currentRecord, followTeacher]);

  useEffect(() => {
    const currentResponse = currentStep ? responseDraft[currentStep.key] : null;
    setDraftText(currentResponse?.value ?? "");
    setDraftChoice(currentResponse?.choice ?? "");
  }, [currentStep?.key]);

  async function unlock() {
    if (settings && pin.trim() === settings.pin) setUnlocked(true);
  }

  async function persist(nextResponses: Record<string, { stepKey: string; stepLabel: string; value: string; choice?: string; updatedAt: string; submittedAt: string }>, nextIndex = currentStepIndex) {
    if (!session || !currentPupil) return;
    const next: InquiryResponseRecord = {
      sessionId: session.sessionId,
      pupilId: currentPupil.id,
      pupilName: currentPupil.firstName,
      responses: nextResponses,
      completed: session.steps.every((step) => Boolean(nextResponses[step.key])),
      updatedAt: new Date().toISOString(),
      submittedAt: session.steps.every((step) => Boolean(nextResponses[step.key])) ? new Date().toISOString() : null,
    };
    await saveInquiryResponse(next);
    await refetch();
    setResponseDraft(nextResponses);
    const resolved =
      session.status === "live" && followTeacher
        ? Math.max(0, Math.min(session.steps.length - 1, session.currentStepIndex))
        : Math.max(0, Math.min(session.steps.length - 1, nextIndex));
    setCurrentStepIndex(resolved);
  }

  async function submitStep(value: string, choice?: string) {
    if (!session || !currentStep) return;
    const nextResponses = {
      ...responseDraft,
      [currentStep.key]: makeStepResponse(currentStep.key, currentStep.label, value, choice),
    };
    const advanceTo =
      session.status === "live" && followTeacher
        ? Math.max(0, Math.min(session.steps.length - 1, session.currentStepIndex))
        : Math.min(session.steps.length - 1, currentStepIndex + 1);
    await persist(nextResponses, advanceTo);
  }

  async function submitAndContinue() {
    const text = draftText.trim();
    const choice = draftChoice.trim();
    await submitStep(text || choice, choice || undefined);
    setDraftText("");
    setDraftChoice("");
  }

  function speakPrompt() {
    if (!currentStep || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentStep.prompt);
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  }

  if (!session || !settings) {
    return <InquiryPupilShell><LoadingPanel accent={theme.accent} label="Loading the kiosk..." /></InquiryPupilShell>;
  }

  if (!unlocked) {
    return (
      <InquiryPupilShell>
        <div className="grid h-full min-h-0 gap-4 p-4 lg:grid-cols-[1fr_0.95fr]">
          <div className="flex min-h-0 flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white/82 p-5 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
            <div className="flex items-center gap-2">
              <TabletSmartphone className="h-5 w-5 text-slate-700" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Pupil kiosk</p>
                <h2 className="inquiry-display text-3xl leading-none tracking-[-0.04em]">{session.title}</h2>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Choose your name, enter the class PIN, and the investigation will open in a clean step-by-step kiosk.
            </p>
            <div className="mt-5 grid gap-3">
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Your name</span>
                <select className="h-12 rounded-2xl border border-slate-200 bg-white px-3 text-base font-semibold" value={selectedPupilId} onChange={(event) => setSelectedPupilId(event.target.value)}>
                  {sortedPupils.map((pupil) => (
                    <option key={pupil.id} value={pupil.id}>{pupil.firstName}</option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Class PIN</span>
                <Input value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} className="h-12 rounded-2xl border-slate-200 bg-white text-base tracking-[0.35em]" inputMode="numeric" maxLength={4} placeholder="••••" />
              </label>
              <Button type="button" className="h-12 rounded-2xl bg-slate-950 text-white hover:bg-slate-800" onClick={() => void unlock()}>
                <ShieldCheck className="mr-2 h-4 w-4" />
                Open kiosk
              </Button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <Metric label="Subject" value={SUBJECT_LABELS[session.subject]} hint="Current class" accent={theme.accent} />
              <Metric label="Steps" value={String(session.steps.length)} hint="Prompt flow" accent={theme.accent} />
              <Metric label="Stage" value={STAGE_LABELS[session.stage]} hint="Scaffolding" accent={theme.accent} />
            </div>
          </div>
          <div className="flex min-h-0 flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white/82 p-5 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
            <div className="flex items-center gap-2">
              <MonitorPlay className="h-5 w-5 text-slate-700" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">What pupils will see</p>
                <h3 className="inquiry-display text-2xl leading-none tracking-[-0.03em]">One step at a time</h3>
              </div>
            </div>
            <div className="mt-5 rounded-[30px] border border-slate-200 bg-white/92 p-5">
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Current step</p>
              <h3 className="inquiry-display mt-3 text-4xl leading-tight tracking-[-0.05em]">{session.steps[0]?.prompt ?? session.bigQuestion}</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {session.steps.map((step) => (
                  <StepPill key={step.key} active={step.key === session.steps[0]?.key} tone={session.subject === "science" ? "science" : session.subject === "social-studies" ? "social" : "slate"}>
                    {step.label}
                  </StepPill>
                ))}
              </div>
            </div>
            <div className="mt-4 rounded-[28px] border border-slate-200 bg-white/92 p-4">
              <p className="text-sm leading-6 text-slate-600">
                This kiosk is PIN-gated. Pupils can work through predictions, evidence, explanations and short notes without needing a browser or extra menus.
              </p>
            </div>
          </div>
        </div>
      </InquiryPupilShell>
    );
  }

  return (
    <InquiryPupilShell>
      <div className="grid h-full min-h-0 gap-4 p-4 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="flex min-h-0 flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
          <div className="border-b border-slate-200/80 px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Pupil kiosk</p>
                <h2 className="inquiry-display text-3xl leading-none tracking-[-0.04em]">{currentPupil?.firstName ?? "Pupil"}</h2>
              </div>
              <SessionBadge>{currentStepIndex + 1} / {session.steps.length}</SessionBadge>
            </div>
            {session.status === "live" ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-cyan-200/80 bg-cyan-50/90 px-3 py-2 text-sm text-slate-800">
                {liveFollow ? (
                  <>
                    <MonitorPlay className="h-4 w-4 shrink-0 text-cyan-600" />
                    <span className="font-semibold">Following teacher · step {teacherStepIndex + 1}</span>
                    <Button type="button" variant="outline" size="sm" className="ml-auto h-8 rounded-full border-slate-200 bg-white text-xs" onClick={() => setFollowTeacher(false)}>
                      Browse on my own
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="font-semibold">
                      Your step {currentStepIndex + 1} · teacher on {teacherStepIndex + 1}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      className="ml-auto h-8 rounded-full bg-cyan-600 px-3 text-xs text-white hover:bg-cyan-500"
                      onClick={() => setFollowTeacher(true)}
                    >
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                      Catch up to teacher
                    </Button>
                  </>
                )}
              </div>
            ) : null}
          </div>
          <div className="grid min-h-0 flex-1 gap-4 p-5">
            <div className="rounded-[28px] border border-slate-200 bg-white/92 p-5">
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Steps</p>
              <div className="mt-3">
                <StepRail steps={session.steps} currentStepKey={currentStep?.key ?? session.steps[0]?.key ?? ""} accent={theme.accent} />
              </div>
            </div>
            <div className="rounded-[28px] border border-slate-200 bg-white/92 p-5">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-slate-700" />
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Your progress</p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Metric label="Saved" value={String(completedSteps)} hint="Answered steps" accent={theme.accent} />
                <Metric label="Total" value={String(session.steps.length)} hint="Steps in this inquiry" accent={theme.accent} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white/82 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
          <div className="border-b border-slate-200/80 px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Current prompt</p>
                <h2 className="inquiry-display text-3xl leading-none tracking-[-0.04em]">{currentStep?.label ?? "Ready"}</h2>
              </div>
              <Button type="button" variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => speakPrompt()}>
                <Volume2 className="mr-2 h-4 w-4" />
                Read aloud
              </Button>
            </div>
          </div>
          <div className="grid min-h-0 flex-1 gap-4 p-5">
            <div className="rounded-[30px] p-5" style={{ background: `linear-gradient(145deg, ${theme.accentSoft}, rgba(255,255,255,0.94))`, border: `1px solid ${theme.border}` }}>
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Question</p>
              <h3 className="inquiry-display mt-3 text-4xl leading-tight tracking-[-0.05em]">{currentStep?.prompt ?? "Well done"}</h3>
              {currentStep?.cue ? <p className="mt-3 text-sm font-semibold text-slate-600">{currentStep.cue}</p> : null}
            </div>
            <div className="grid gap-3">
              {currentStep?.choices?.length ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {currentStep.choices.map((choice) => (
                    <button key={choice} type="button" onClick={() => { setDraftChoice(choice); void submitStep(choice, choice); }} className={`rounded-[22px] border px-4 py-4 text-left text-base font-black transition ${draftChoice === choice ? "bg-slate-950 text-white" : "bg-white/92 text-slate-700"}`} style={{ borderColor: draftChoice === choice ? theme.accent : "rgba(148,163,184,0.18)" }}>
                      {choice}
                    </button>
                  ))}
                </div>
              ) : null}
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Your response</span>
                <Textarea value={draftText} onChange={(event) => setDraftText(event.target.value)} className="min-h-[180px] rounded-[26px] border-slate-200 bg-white/92 text-lg leading-8" placeholder="Type a short answer or just a few words..." />
              </label>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setFollowTeacher(false);
                  setCurrentStepIndex((value) => Math.max(0, value - 1));
                }}
              >
                <ChevronLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => { setDraftText(""); setDraftChoice(""); }}>
                  <X className="mr-2 h-4 w-4" />
                  Clear
                </Button>
                <Button type="button" className="rounded-full bg-slate-950 text-white hover:bg-slate-800" onClick={() => void submitAndContinue()}>
                  {liveFollow ? "Save answer" : "Save and continue"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </InquiryPupilShell>
  );
}
