import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  ArrowLeft,
  BookOpenCheck,
  LayoutGrid,
  ListOrdered,
  MonitorPlay,
  Plus,
  Save,
  TabletSmartphone,
  Target,
  Users,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useHubSettings } from "@/modules/hub-settings/context";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";
import {
  buildDefaultSession,
  buildInquirySessionId,
  defaultInquirySettings,
  fetchInquirySession,
  fetchInquirySessionsIndex,
  fetchInquirySettings,
  fetchInquiryTemplate,
  fetchInquiryTemplates,
  saveInquirySession,
  saveInquirySettings,
  type InquiryPresetId,
  type InquirySessionIndexItem,
  type InquirySessionRecord,
  type InquirySettings,
  type InquiryTemplateMeta,
} from "@/modules/inquiry/store";
import {
  InquiryShell,
  Metric,
  ResponseChip,
  StoryLine,
  StepRail,
  iconForSubject,
  toTheme,
} from "@/modules/inquiry/shared";
import { buildClassLabel, formatDateTime, previewText, splitList, PRESET_LABELS, STAGE_LABELS, SUBJECT_LABELS, SessionBadge, Surface, StepPill } from "@/modules/inquiry/layout";

export default function InquiryDashboardPage() {
  const queryClient = useQueryClient();
  const { schoolName, classYear, academicYear } = useHubSettings();
  const classId = useMemo(() => `${schoolName}-${classYear}`, [schoolName, classYear]);
  const classLabel = useMemo(() => buildClassLabel(schoolName, classYear, academicYear), [schoolName, classYear, academicYear]);
  const { data: pupils = [] } = usePupilsRoster(false);
  const sortedPupils = useMemo(
    () => [...pupils].sort((a, b) => a.sortOrder - b.sortOrder || a.firstName.localeCompare(b.firstName)),
    [pupils],
  );

  const settingsQuery = useQuery({ queryKey: ["inquiry-settings"], queryFn: fetchInquirySettings, staleTime: Infinity });
  const templatesQuery = useQuery({ queryKey: ["inquiry-templates"], queryFn: fetchInquiryTemplates, staleTime: Infinity });
  const sessionsQuery = useQuery({
    queryKey: ["inquiry-sessions"],
    queryFn: fetchInquirySessionsIndex,
    refetchInterval: 5_000,
  });

  const [settings, setSettings] = useState<InquirySettings>(defaultInquirySettings());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [draft, setDraft] = useState<InquirySessionRecord | null>(null);

  useEffect(() => {
    if (settingsQuery.data) setSettings(settingsQuery.data);
  }, [settingsQuery.data]);

  const templateQuery = useQuery({
    queryKey: ["inquiry-template", draft?.presetId ?? settings.defaultTemplateId],
    queryFn: () => fetchInquiryTemplate((draft?.presetId ?? settings.defaultTemplateId) as InquiryPresetId),
    staleTime: Infinity,
  });

  const selectedSessionQuery = useQuery({
    queryKey: ["inquiry-session", activeSessionId],
    queryFn: () => fetchInquirySession(activeSessionId ?? ""),
    enabled: Boolean(activeSessionId),
    staleTime: 0,
  });

  const responsePreviewQuery = useQuery({
    queryKey: ["inquiry-response-preview", activeSessionId ?? draft?.sessionId ?? "draft"],
    queryFn: () => fetch(`/api/store?prefix=${encodeURIComponent(`inquiry:response:${activeSessionId ?? draft?.sessionId ?? ""}:`)}`, { credentials: "include" }).then((r) => r.json()),
    enabled: Boolean(activeSessionId || draft?.sessionId),
    refetchInterval: 2_500,
  });

  useEffect(() => {
    if (selectedSessionQuery.data) {
      setDraft(selectedSessionQuery.data);
    }
  }, [selectedSessionQuery.data]);

  useEffect(() => {
    if (!draft && templateQuery.data) {
      const template = templateQuery.data;
      setDraft(buildDefaultSession(buildInquirySessionId(`${classYear} Inquiry`), classId, classLabel, settings.defaultStage, template));
    }
  }, [classId, classLabel, classYear, draft, settings.defaultStage, templateQuery.data]);

  const currentTemplate = templateQuery.data ?? templatesQuery.data?.find((template) => template.id === draft?.presetId) ?? null;
  const theme = toTheme(currentTemplate?.subject ?? "science");
  const flowHeadline = useMemo(() => {
    if (!draft?.steps?.length) return PRESET_LABELS[draft?.presetId ?? "predict-observe-explain"];
    return draft.steps.map((s) => s.label).join(" → ");
  }, [draft?.presetId, draft?.steps]);
  const step = draft?.steps?.[Math.max(0, Math.min(draft.currentStepIndex, (draft.steps?.length ?? 1) - 1))];
  const liveResponses = useMemo(() => {
    const rows = responsePreviewQuery.data ?? [];
    return Array.isArray(rows)
      ? (rows as Array<{ value: { sessionId: string; pupilId: string; pupilName: string; responses: Record<string, { stepLabel: string; value: string; updatedAt: string }> } }>)
          .map((row) => row.value)
          .filter((record) => Boolean(record?.responses))
          .slice(0, 4)
      : [];
  }, [responsePreviewQuery.data]);

  async function saveSettings(next: InquirySettings) {
    setSettings(next);
    await saveInquirySettings(next);
    queryClient.invalidateQueries({ queryKey: ["inquiry-settings"] });
  }

  async function applyTemplate(nextId: InquiryPresetId) {
    const template = await fetchInquiryTemplate(nextId);
    setDraft((current) => {
      const sessionId = current?.sessionId ?? buildInquirySessionId(`${classYear} Inquiry`);
      const next = buildDefaultSession(sessionId, classId, classLabel, settings.defaultStage, template);
      return {
        ...next,
        sessionId,
        title: current?.title?.trim() || next.title,
        bigQuestion: current?.bigQuestion?.trim() || next.bigQuestion,
        materials: current?.materials?.length ? current.materials : next.materials,
        safetyPrompt: current?.safetyPrompt?.trim() || next.safetyPrompt,
        teacherNotes: current?.teacherNotes?.trim() || "",
        updatedAt: new Date().toISOString(),
      };
    });
  }

  async function newSession() {
    const template = await fetchInquiryTemplate(settings.defaultTemplateId as InquiryPresetId);
    const next = buildDefaultSession(buildInquirySessionId(`${classYear} Inquiry`), classId, classLabel, settings.defaultStage, template);
    setActiveSessionId(null);
    setDraft(next);
  }

  async function saveSession(nextStatus: InquirySessionRecord["status"] = draft?.status ?? "draft") {
    if (!draft) return;
    const next: InquirySessionRecord = {
      ...draft,
      classId,
      classLabel,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    await saveInquirySession(next);
    setDraft(next);
    setActiveSessionId(next.sessionId);
    queryClient.invalidateQueries({ queryKey: ["inquiry-sessions"] });
    queryClient.invalidateQueries({ queryKey: ["inquiry-session", next.sessionId] });
  }

  async function startLive() {
    await saveSession("live");
    if (draft) window.open(`/inquiry/run/${encodeURIComponent(draft.sessionId)}`, "_blank", "noopener,noreferrer,width=1400,height=900");
  }

  async function openKiosk() {
    await saveSession(draft?.status ?? "draft");
    if (draft) window.open(`/inquiry/pupil/${encodeURIComponent(draft.sessionId)}`, "_blank", "noopener,noreferrer,width=1180,height=860");
  }

  async function openReview() {
    await saveSession(draft?.status ?? "draft");
    if (draft) window.open(`/inquiry/review/${encodeURIComponent(draft.sessionId)}`, "_blank", "noopener,noreferrer,width=1280,height=900");
  }

  if (!settingsQuery.data || !draft || !currentTemplate) {
    return <InquiryShell title="Inquiry Studio" subtitle="Loading the classroom investigation workspace..." theme={theme} />;
  }

  return (
    <InquiryShell
      title={draft.title}
      subtitle={`${classLabel} · ${STAGE_LABELS[draft.stage]} · ${SUBJECT_LABELS[draft.subject]} · ${draft.status.toUpperCase()}`}
      theme={theme}
      right={
        <>
          <Button type="button" variant="outline" className="rounded-full border-slate-200 bg-white/80 text-slate-700 hover:bg-white" asChild>
            <Link href="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to hub
            </Link>
          </Button>
          <Button type="button" className="rounded-full bg-slate-950 text-white hover:bg-slate-800" onClick={() => void newSession()}>
            <Plus className="mr-2 h-4 w-4" />
            New session
          </Button>
          <Button type="button" className="rounded-full bg-cyan-500 text-white hover:bg-cyan-400" onClick={() => void startLive()}>
            <MonitorPlay className="mr-2 h-4 w-4" />
            Open projector
          </Button>
          <Button type="button" variant="outline" className="rounded-full border-slate-200 bg-white/80 text-slate-700 hover:bg-white" onClick={() => void openKiosk()}>
            <TabletSmartphone className="mr-2 h-4 w-4" />
            Open kiosk
          </Button>
        </>
      }
    >
      <div className="grid h-full min-h-0 gap-4 xl:grid-cols-[1.08fr_1.18fr_0.88fr]">
        <Surface className="xl:col-span-3 border border-cyan-200/80 bg-gradient-to-r from-cyan-50/90 to-white/95 p-4 shadow-[0_12px_40px_rgba(15,23,42,0.06)]">
          <div className="flex flex-wrap items-start gap-3 sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cyan-500 text-white">
              <ListOrdered className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">How to run a session</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                <span className="font-bold text-slate-900">1.</span> Save your plan{" "}
                <span className="font-bold text-slate-900">2.</span> Open <strong>Projector</strong> for the board{" "}
                <span className="font-bold text-slate-900">3.</span> Open <strong>Kiosk</strong> on pupil devices{" "}
                <span className="font-bold text-slate-900">4.</span> Advance steps on the projector while pupils answer{" "}
                <span className="font-bold text-slate-900">5.</span> Close the session to open <strong>Review</strong> (and optional Class Bank reward).
              </p>
            </div>
          </div>
        </Surface>
        <section className="min-h-0 space-y-4">
          <Surface className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Session builder</p>
                <h2 className="inquiry-display text-2xl leading-none tracking-[-0.03em]">Set up the investigation</h2>
              </div>
              <SessionBadge>{draft.status.toUpperCase()}</SessionBadge>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Metric label="Steps" value={String(draft.steps.length)} hint="Preset flow" accent={theme.accent} />
              <Metric label="Responses" value={String(liveResponses.length)} hint="Live samples" accent={theme.accent} />
            </div>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Session title</span>
                <Input value={draft.title} onChange={(event) => setDraft((current) => (current ? { ...current, title: event.target.value } : current))} className="h-11 rounded-2xl border-slate-200 bg-white/90" />
              </label>
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Big question</span>
                <Textarea value={draft.bigQuestion} onChange={(event) => setDraft((current) => (current ? { ...current, bigQuestion: event.target.value } : current))} className="min-h-[88px] rounded-[22px] border-slate-200 bg-white/90" />
              </label>
            </div>
          </Surface>

          <Surface className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Preset</p>
                <h3 className="inquiry-display text-xl leading-none tracking-[-0.03em]">Choose the investigation shape</h3>
              </div>
              <div className="rounded-full bg-slate-950 px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em] text-white">
                {PRESET_LABELS[draft.presetId]}
              </div>
            </div>
            <div className="mt-4 grid gap-2">
              {templatesQuery.data?.map((template: InquiryTemplateMeta) => {
                const active = draft.presetId === template.id;
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => void applyTemplate(template.id as InquiryPresetId)}
                    className={`rounded-[22px] border px-4 py-3 text-left transition ${
                      active ? "bg-slate-950 text-white shadow-[0_16px_30px_rgba(15,23,42,0.16)]" : "bg-white/82 text-slate-700"
                    }`}
                    style={{ borderColor: active ? theme.accent : "rgba(148,163,184,0.18)" }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-black">{template.title}</p>
                        <p className={`text-xs ${active ? "text-white/72" : "text-slate-500"}`}>{template.subtitle}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em] ${active ? "bg-white text-slate-950" : "bg-slate-100 text-slate-500"}`}>
                        {SUBJECT_LABELS[template.subject]}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Surface>

          <Surface className="p-4">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-cyan-600" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Class materials and safety</p>
                <h3 className="inquiry-display text-xl leading-none tracking-[-0.03em]">Keep it practical</h3>
              </div>
            </div>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Materials</span>
                <Textarea value={draft.materials.join("\n")} onChange={(event) => setDraft((current) => (current ? { ...current, materials: splitList(event.target.value) } : current))} className="min-h-[78px] rounded-[22px] border-slate-200 bg-white/90" placeholder="Practical materials, measuring tools, source cards..." />
              </label>
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Safety prompt</span>
                <Textarea value={draft.safetyPrompt} onChange={(event) => setDraft((current) => (current ? { ...current, safetyPrompt: event.target.value } : current))} className="min-h-[72px] rounded-[22px] border-slate-200 bg-white/90" />
              </label>
              <label className="grid gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Word bank</span>
                <Textarea value={draft.wordBank.join(", ")} onChange={(event) => setDraft((current) => (current ? { ...current, wordBank: splitList(event.target.value) } : current))} className="min-h-[72px] rounded-[22px] border-slate-200 bg-white/90" />
              </label>
            </div>
          </Surface>
        </section>

        <section className="min-h-0">
          <Surface className="flex h-full min-h-0 flex-col overflow-hidden">
            <div className="border-b border-slate-200/80 px-5 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Projector preview</p>
                  <h2 className="inquiry-display text-2xl leading-tight tracking-[-0.04em] sm:text-3xl sm:leading-none">{flowHeadline}</h2>
                  <p className="mt-1 text-xs font-semibold text-slate-500">{PRESET_LABELS[draft.presetId]}</p>
                </div>
                <div className="flex items-center gap-2">
                  <SessionBadge>{STAGE_LABELS[draft.stage]}</SessionBadge>
                  <SessionBadge>{SUBJECT_LABELS[draft.subject]}</SessionBadge>
                </div>
              </div>
            </div>
            <div className="grid min-h-0 flex-1 gap-4 px-5 py-4 xl:grid-cols-[1fr_0.72fr]">
              <div className="min-h-0 space-y-4">
                <div className="rounded-[30px] p-5 shadow-[0_24px_60px_rgba(15,23,42,0.08)]" style={{ background: `linear-gradient(145deg, ${theme.accentSoft}, rgba(255,255,255,0.92))`, border: `1px solid ${theme.border}` }}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.24em] text-slate-500">
                      {iconForSubject(draft.subject)}
                      Live stage
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">
                      {draft.currentStepIndex + 1} / {draft.steps.length}
                    </span>
                  </div>
                  <div className="mt-5">
                    <p className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-500">Current question</p>
                    <h3 className="inquiry-display mt-3 text-4xl leading-tight tracking-[-0.05em] text-slate-950">{draft.bigQuestion || draft.title}</h3>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {draft.steps.map((step, index) => (
                      <StepPill key={step.key} active={index === draft.currentStepIndex} tone={draft.subject === "science" ? "science" : draft.subject === "social-studies" ? "social" : "slate"}>
                        {step.label}
                      </StepPill>
                    ))}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Metric label="Class" value={draft.classLabel} hint="Current cohort" accent={theme.accent} />
                  <Metric label="Updated" value={formatDateTime(draft.updatedAt)} hint="Last save" accent={theme.accent} />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <StoryLine label="Safety" value={draft.safetyPrompt} accent={theme.accent} />
                  <StoryLine label="Word bank" value={draft.wordBank.join(" · ")} accent={theme.accent} />
                </div>
              </div>
              <div className="min-h-0 space-y-4">
                <div className="rounded-[28px] border border-slate-200/80 bg-white/82 p-4">
                  <div className="flex items-center gap-2">
                    <LayoutGrid className="h-4 w-4 text-slate-700" />
                    <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Quick controls</p>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button type="button" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800" onClick={() => void saveSession("draft")}>
                      <Save className="mr-2 h-4 w-4" />
                      Save
                    </Button>
                    <Button type="button" className="rounded-2xl bg-cyan-500 text-white hover:bg-cyan-400" onClick={() => void startLive()}>
                      <MonitorPlay className="mr-2 h-4 w-4" />
                      Launch
                    </Button>
                    <Button type="button" variant="outline" className="rounded-2xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => void openKiosk()}>
                      <TabletSmartphone className="mr-2 h-4 w-4" />
                      Kiosk
                    </Button>
                    <Button type="button" variant="outline" className="rounded-2xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50" onClick={() => void openReview()}>
                      <BookOpenCheck className="mr-2 h-4 w-4" />
                      Review
                    </Button>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-slate-100/90 px-3 py-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">Session</p>
                      <p className="mt-2 text-sm font-black text-slate-900">{draft.status}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-100/90 px-3 py-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">Steps</p>
                      <p className="mt-2 text-sm font-black text-slate-900">{draft.steps.length}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-100/90 px-3 py-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">Pupils</p>
                      <p className="mt-2 text-sm font-black text-slate-900">{sortedPupils.length}</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-[28px] border border-slate-200/80 bg-white/82 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Inquiry economy</p>
                      <h3 className="inquiry-display text-xl leading-none tracking-[-0.03em]">Optional class reward</h3>
                    </div>
                    <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-700">
                      <input
                        checked={settings.rewardOnCompletion}
                        onChange={(event) => void saveSettings({ ...settings, rewardOnCompletion: event.target.checked })}
                        type="checkbox"
                      />
                      Reward on close
                    </label>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <label className="grid gap-1">
                      <span className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">Mode</span>
                      <select
                        className="h-11 rounded-2xl border border-slate-200 bg-white px-3 text-sm"
                        value={settings.rewardMode}
                        onChange={(event) => void saveSettings({ ...settings, rewardMode: event.target.value as InquirySettings["rewardMode"] })}
                      >
                        <option value="off">Off</option>
                        <option value="teacher_confirm">Teacher confirm</option>
                        <option value="auto_award">Auto award</option>
                      </select>
                    </label>
                    <label className="grid gap-1">
                      <span className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">Amount</span>
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={settings.rewardAmount}
                        onChange={(event) => void saveSettings({ ...settings, rewardAmount: Math.max(1, Math.min(20, Number(event.target.value) || 1)) })}
                        className="h-11 rounded-2xl border-slate-200 bg-white"
                      />
                    </label>
                    <label className="grid gap-1">
                      <span className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">PIN</span>
                      <Input
                        value={settings.pin}
                        onChange={(event) => void saveSettings({ ...settings, pin: event.target.value.replace(/\D/g, "").slice(0, 4) || settings.pin })}
                        className="h-11 rounded-2xl border-slate-200 bg-white tracking-[0.35em]"
                        inputMode="numeric"
                        maxLength={4}
                      />
                    </label>
                  </div>
                </div>
                <div className="rounded-[28px] border border-slate-200/80 bg-white/82 p-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-slate-700" />
                    <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Recent sessions</p>
                  </div>
                  <div className="mt-3 grid gap-2">
                    {(sessionsQuery.data ?? []).slice(0, 4).map((session: InquirySessionIndexItem) => (
                      <button key={session.sessionId} type="button" onClick={() => {
                        setActiveSessionId(session.sessionId);
                        void fetchInquirySession(session.sessionId).then((record) => {
                          if (record) setDraft(record);
                        });
                      }} className={`rounded-[18px] border px-3 py-3 text-left transition ${activeSessionId === session.sessionId ? "bg-slate-950 text-white" : "bg-white/90 text-slate-700"}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-black">{session.title}</p>
                            <p className={`text-[11px] ${activeSessionId === session.sessionId ? "text-white/65" : "text-slate-500"}`}>
                              {session.classLabel} · {PRESET_LABELS[session.presetId]}
                            </p>
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-400">{session.status}</span>
                        </div>
                      </button>
                    ))}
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
                  <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">Live evidence</p>
                  <h3 className="inquiry-display text-2xl leading-none tracking-[-0.03em]">What pupils are saying</h3>
                </div>
                <SessionBadge>{liveResponses.length} shown</SessionBadge>
              </div>
            </div>
            <div className="grid min-h-0 flex-1 gap-3 p-4">
              {liveResponses.length ? liveResponses.map((record) => (
                <ResponseChip
                  key={record.pupilId}
                  name={record.pupilName}
                  step={previewText(Object.values(record.responses).slice(-1)[0]?.stepLabel ?? "Response", 28)}
                  text={Object.values(record.responses).slice(-1)[0]?.value ?? "Waiting for a response..."}
                  time={formatDateTime(Object.values(record.responses).slice(-1)[0]?.updatedAt ?? draft.updatedAt)}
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
                  {settings.rewardOnCompletion && settings.rewardMode !== "off"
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
