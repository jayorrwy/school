import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  ArrowLeft,
  Eye,
  LayoutGrid,
  MonitorPlay,
  Radio,
  Save,
  ShieldCheck,
  Tv,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useHubSettings } from "@/modules/hub-settings/context";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";
import { isNewsroundTeacherAuthed, setNewsroundTeacherAuthed } from "@/modules/newsround/auth";
import {
  NEWSROUND_SETTINGS_KEY,
  buildSessionKey,
  defaultNotesEntry,
  defaultPupilConfig,
  defaultReportEntry,
  defaultSessionMeta,
  defaultSettings,
  fetchSessionBundle,
  fetchStorePrefix,
  fetchStoreValue,
  getReporterSections,
  groupLabel,
  normalizeSessionMeta,
  normalizeSettings,
  putStoreValue,
  sessionMetaKey,
  type NewsroundSessionBundle,
  type NewsroundSessionMeta,
  type NewsroundSettings,
} from "@/modules/newsround/store";

export default function NewsroundDashboardPage() {
  const queryClient = useQueryClient();
  const { classYear, schoolName } = useHubSettings();
  const { data: pupils = [] } = usePupilsRoster(false);
  const sortedPupils = useMemo(
    () => [...pupils].sort((a, b) => a.sortOrder - b.sortOrder || a.firstName.localeCompare(b.firstName)),
    [pupils],
  );

  const fallbackSession = useMemo(() => defaultSessionMeta(`${classYear} Newsround`), [classYear]);
  const settingsQuery = useQuery({
    queryKey: ["newsround-settings"],
    queryFn: async () =>
      normalizeSettings(
        await fetchStoreValue<NewsroundSettings>(NEWSROUND_SETTINGS_KEY, defaultSettings(fallbackSession.sessionKey)),
        defaultSettings(fallbackSession.sessionKey),
      ),
    staleTime: Infinity,
  });

  const sessionIndexQuery = useQuery({
    queryKey: ["newsround-session-index"],
    queryFn: async () => {
      const rows = await fetchStorePrefix("newsround:session:");
      return rows
        .filter((row) => row.key.endsWith(":meta"))
        .map((row) => normalizeSessionMeta(row.value, fallbackSession))
        .sort((a, b) => b.sessionDate.localeCompare(a.sessionDate));
    },
  });

  const activeSettings = settingsQuery.data ?? defaultSettings(fallbackSession.sessionKey);
  const [selectedSessionKey, setSelectedSessionKey] = useState(activeSettings.activeSessionKey);
  const sessionFallback = useMemo(() => ({ ...fallbackSession, sessionKey: selectedSessionKey }), [fallbackSession, selectedSessionKey]);

  const sessionQuery = useQuery({
    queryKey: ["newsround-session", selectedSessionKey],
    queryFn: () => fetchSessionBundle(selectedSessionKey, sessionFallback),
    enabled: !!selectedSessionKey,
  });

  const bundle = sessionQuery.data ?? {
    meta: sessionFallback,
    notesByPupilId: {},
    reportsByPupilId: {},
    pausesByPupilId: {},
    feedbackByPupilId: {},
  };

  const [settingsDraft, setSettingsDraft] = useState(activeSettings);
  const [metaDraft, setMetaDraft] = useState<NewsroundSessionMeta>(bundle.meta);
  const [selectedPupilId, setSelectedPupilId] = useState<string | null>(null);
  const [pinValue, setPinValue] = useState("");
  const [pinError, setPinError] = useState("");
  const [saveFlash, setSaveFlash] = useState("");

  useEffect(() => setSettingsDraft(activeSettings), [activeSettings]);
  useEffect(() => setSelectedSessionKey(activeSettings.activeSessionKey), [activeSettings.activeSessionKey]);
  useEffect(() => setMetaDraft(bundle.meta), [bundle.meta]);

  const selectedPupil = sortedPupils.find((pupil) => pupil.id === selectedPupilId) ?? sortedPupils[0] ?? null;
  const notes = selectedPupil ? bundle.notesByPupilId[selectedPupil.id] ?? defaultNotesEntry(selectedPupil.id, selectedSessionKey) : null;
  const report = selectedPupil ? bundle.reportsByPupilId[selectedPupil.id] ?? defaultReportEntry(selectedPupil.id, selectedSessionKey) : null;
  const config = selectedPupil ? settingsDraft.pupilConfig[selectedPupil.id] ?? defaultPupilConfig() : defaultPupilConfig();

  async function saveSettingsOnly(next: NewsroundSettings) {
    await putStoreValue(NEWSROUND_SETTINGS_KEY, next);
    queryClient.setQueryData(["newsround-settings"], next);
  }

  async function saveSession() {
    const sessionKey = buildSessionKey(metaDraft.sessionName, metaDraft.sessionDate);
    const nextMeta = { ...metaDraft, sessionKey, updatedAt: new Date().toISOString() };
    const nextSettings = { ...settingsDraft, activeSessionKey: sessionKey };
    await Promise.all([
      putStoreValue(sessionMetaKey(sessionKey), nextMeta),
      saveSettingsOnly(nextSettings),
    ]);
    setSelectedSessionKey(sessionKey);
    queryClient.invalidateQueries({ queryKey: ["newsround-session-index"] });
    queryClient.invalidateQueries({ queryKey: ["newsround-session", sessionKey] });
    setSaveFlash("Session saved");
    window.setTimeout(() => setSaveFlash(""), 1200);
  }

  async function savePupilConfig(pupilId: string, patch: Partial<NewsroundSettings["pupilConfig"][string]>) {
    const nextSettings: NewsroundSettings = {
      ...settingsDraft,
      pupilConfig: {
        ...settingsDraft.pupilConfig,
        [pupilId]: {
          ...(settingsDraft.pupilConfig[pupilId] ?? defaultPupilConfig()),
          ...patch,
        },
      },
    };
    setSettingsDraft(nextSettings);
    await saveSettingsOnly(nextSettings);
  }

  async function saveReportPatch(pupilId: string, patch: Partial<typeof report>) {
    if (!report) return;
    const next = {
      ...report,
      ...patch,
      updatedAt: new Date().toISOString(),
      savedAt: new Date().toISOString(),
    };
    await putStoreValue(`newsround:session:${selectedSessionKey}:pupil:${pupilId}:report`, next);
    queryClient.invalidateQueries({ queryKey: ["newsround-session", selectedSessionKey] });
    setSaveFlash("Evidence saved");
    window.setTimeout(() => setSaveFlash(""), 1200);
  }

  async function dismissPause(pupilId: string) {
    await putStoreValue(`newsround:session:${selectedSessionKey}:pupil:${pupilId}:pause`, {
      pupilId,
      sessionKey: selectedSessionKey,
      requestedAt: new Date().toISOString(),
      active: false,
    });
    queryClient.invalidateQueries({ queryKey: ["newsround-session", selectedSessionKey] });
  }

  function openLiveView(path: string) {
    window.open(`${path}?session=${encodeURIComponent(selectedSessionKey)}`, "_blank", "width=1280,height=800");
  }

  if (!isNewsroundTeacherAuthed()) {
    return (
      <div className="min-h-screen bg-[#06071a] px-4 py-16 text-white">
        <div className="mx-auto max-w-md rounded-[28px] border border-white/15 bg-white/5 p-6 text-center backdrop-blur">
          <ShieldCheck className="mx-auto h-10 w-10 text-cyan-300" />
          <h1 className="mt-4 text-2xl font-black">Teacher Dashboard PIN</h1>
          <p className="mt-2 text-white/55">Enter the Newsround PIN to open the dashboard.</p>
          <Input value={pinValue} onChange={(event) => setPinValue(event.target.value)} type="password" className="mt-5 h-12 border-white/15 bg-white/10 text-white" />
          {pinError ? <p className="mt-3 text-sm font-semibold text-rose-300">{pinError}</p> : null}
          <div className="mt-5 flex justify-center gap-2">
            <Button type="button" variant="outline" className="border-white/15 bg-white/5 text-white hover:bg-white/10" asChild><Link href="/newsround">Back</Link></Button>
            <Button type="button" className="bg-cyan-400 text-black hover:bg-cyan-300" onClick={() => {
              if (pinValue.trim() === activeSettings.pin) {
                setNewsroundTeacherAuthed(true);
                queryClient.invalidateQueries({ queryKey: ["newsround-settings"] });
                return;
              }
              setPinError("Incorrect PIN");
            }}>Enter</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="newsround-dashboard min-h-screen bg-[#06071a] text-white">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute left-[5%] top-0 h-full w-[2px] bg-gradient-to-b from-transparent via-cyan-400/35 to-transparent" />
        <div className="absolute right-[6%] top-0 h-full w-[2px] bg-gradient-to-b from-transparent via-pink-500/30 to-transparent" />
        <div className="absolute left-[-8rem] top-[-2rem] h-[28rem] w-[28rem] rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute right-[-8rem] top-[-4rem] h-[26rem] w-[24rem] rounded-full bg-pink-500/12 blur-[120px]" />
      </div>
      <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6">
        <div className="mb-5 rounded-[30px] border border-cyan-400/15 bg-white/5 px-6 py-5 backdrop-blur">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="nr-display rounded bg-white px-2 py-0.5 text-sm font-black text-black">BBC</span>
              <span className="rounded bg-[#00B4A0] px-2 py-0.5 text-sm font-extrabold lowercase text-white">
                newsround
              </span>
            </div>
            <span className="nr-display rounded border border-pink-500/35 bg-pink-500/15 px-3 py-1 text-xs font-black uppercase tracking-[0.22em] text-pink-100">
              Teacher studio
            </span>
            <div>
              <h1 className="nr-display text-3xl text-white">Editor&apos;s Desk</h1>
              <p className="text-sm text-white/55">{schoolName} · {classYear} · session controls and live monitoring</p>
            </div>
          </div>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10" asChild><Link href="/newsround"><ArrowLeft className="mr-2 h-4 w-4" />Back to Newsround</Link></Button>
          <Button type="button" className="rounded-full bg-cyan-400 text-black hover:bg-cyan-300" onClick={() => openLiveView("/newsround/live")}><MonitorPlay className="mr-2 h-4 w-4" />Open live wall</Button>
          <Button type="button" className="rounded-full bg-pink-500 text-white hover:bg-pink-400" onClick={() => openLiveView("/newsround/teleprompter")}><Tv className="mr-2 h-4 w-4" />Open teleprompter</Button>
          <Button type="button" variant="outline" className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10" onClick={() => setNewsroundTeacherAuthed(false)}>Lock dashboard</Button>
          {saveFlash ? <span className="rounded-full bg-emerald-400 px-3 py-1 text-sm font-black text-black">{saveFlash}</span> : null}
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <section className="space-y-5">
            <div className="rounded-[28px] border border-white/15 bg-white/5 p-5 backdrop-blur shadow-[0_24px_80px_-42px_rgba(0,207,255,.4)]">
              <div className="flex items-center gap-3">
                <LayoutGrid className="h-6 w-6 text-cyan-300" />
                <div>
                  <h1 className="text-2xl font-black">Teacher Dashboard</h1>
                  <p className="text-sm text-white/55">Session controls, reporter settings, and live classroom monitoring.</p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Session</label>
                    <select className="mt-2 h-11 w-full rounded-xl border border-white/15 bg-[#0f1438] px-3 text-sm text-white" value={selectedSessionKey} onChange={(event) => setSelectedSessionKey(event.target.value)}>
                      {[bundle.meta, ...(sessionIndexQuery.data ?? []).filter((meta) => meta.sessionKey !== bundle.meta.sessionKey)].map((meta) => (
                        <option key={meta.sessionKey} value={meta.sessionKey}>{meta.sessionName} · {meta.sessionDate}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Teacher PIN</label>
                    <Input value={settingsDraft.pin} onChange={(event) => setSettingsDraft({ ...settingsDraft, pin: event.target.value })} className="mt-2 h-11 border-white/15 bg-[#0f1438] text-white" />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Session name</label>
                    <Input value={metaDraft.sessionName} onChange={(event) => setMetaDraft({ ...metaDraft, sessionName: event.target.value })} className="mt-2 h-11 border-white/15 bg-[#0f1438] text-white" />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Session date</label>
                    <Input type="date" value={metaDraft.sessionDate} onChange={(event) => setMetaDraft({ ...metaDraft, sessionDate: event.target.value })} className="mt-2 h-11 border-white/15 bg-[#0f1438] text-white" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Learning intention</label>
                  <Textarea value={metaDraft.learningIntention} onChange={(event) => setMetaDraft({ ...metaDraft, learningIntention: event.target.value })} className="mt-2 min-h-[88px] border-white/15 bg-[#0f1438] text-white" />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Success criteria</label>
                    <Textarea value={metaDraft.successCriteria.join("\n")} onChange={(event) => setMetaDraft({ ...metaDraft, successCriteria: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 6) })} className="mt-2 min-h-[120px] border-white/15 bg-[#0f1438] text-white" />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Topic words</label>
                    <Textarea value={metaDraft.topicWords.join(", ")} onChange={(event) => setMetaDraft({ ...metaDraft, topicWords: event.target.value.split(",").map((word) => word.trim()).filter(Boolean).slice(0, 16) })} className="mt-2 min-h-[120px] border-white/15 bg-[#0f1438] text-white" />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Desk type</label>
                    <select className="mt-2 h-11 w-full rounded-xl border border-white/15 bg-[#0f1438] px-3 text-sm text-white" value={metaDraft.deskType} onChange={(event) => setMetaDraft({ ...metaDraft, deskType: event.target.value as NewsroundSessionMeta["deskType"] })}>
                      <option value="main">Main news</option>
                      <option value="weather">Weather</option>
                      <option value="sport">Sport</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Lock</label>
                    <select className="mt-2 h-11 w-full rounded-xl border border-white/15 bg-[#0f1438] px-3 text-sm text-white" value={metaDraft.lockState} onChange={(event) => setMetaDraft({ ...metaDraft, lockState: event.target.value as NewsroundSessionMeta["lockState"] })}>
                      <option value="off">Open</option>
                      <option value="notes">Lock notes</option>
                      <option value="report">Lock report</option>
                      <option value="all">Lock all</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase tracking-[0.16em] text-cyan-300">Timer minutes</label>
                    <Input type="number" min={0} max={120} value={metaDraft.timerMinutes} onChange={(event) => setMetaDraft({ ...metaDraft, timerMinutes: Math.max(0, Math.min(120, Number(event.target.value) || 0)) })} className="mt-2 h-11 border-white/15 bg-[#0f1438] text-white" />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="button" className="rounded-full bg-emerald-400 text-black hover:bg-emerald-300" onClick={() => void saveSession()}><Save className="mr-2 h-4 w-4" />Save session controls</Button>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-white/15 bg-white/5 p-5 backdrop-blur shadow-[0_24px_80px_-42px_rgba(232,0,122,.28)]">
              <div className="flex items-center gap-3">
                <Users className="h-6 w-6 text-cyan-300" />
                <div>
                  <h2 className="text-xl font-black">Reporter settings</h2>
                  <p className="text-sm text-white/55">Set level, dyslexia support, pairings, and desk overrides per pupil.</p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {sortedPupils.map((pupil) => {
                  const config = settingsDraft.pupilConfig[pupil.id] ?? defaultPupilConfig();
                  return (
                    <div key={pupil.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                      <div className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto_auto]">
                        <div className="font-black text-white">{pupil.firstName}</div>
                        <select className="h-10 rounded-lg border border-white/10 bg-[#0f1438] px-3 text-sm text-white" value={config.level} onChange={(event) => void savePupilConfig(pupil.id, { level: event.target.value as typeof config.level })}>
                          <option value="challenge">Editor</option>
                          <option value="core">Senior Reporter</option>
                          <option value="support">Reporter</option>
                          <option value="highSupport">Trainee Reporter</option>
                        </select>
                        <select className="h-10 rounded-lg border border-white/10 bg-[#0f1438] px-3 text-sm text-white" value={config.partnerId ?? "__none__"} onChange={(event) => void savePupilConfig(pupil.id, { partnerId: event.target.value === "__none__" ? null : event.target.value })}>
                          <option value="__none__">No partner</option>
                          {sortedPupils.filter((other) => other.id !== pupil.id).map((other) => <option key={other.id} value={other.id}>{other.firstName}</option>)}
                        </select>
                        <label className="inline-flex items-center gap-2 text-sm text-white/80"><input type="checkbox" checked={config.dyslexiaMode} onChange={(event) => void savePupilConfig(pupil.id, { dyslexiaMode: event.target.checked })} />Dyslexia mode</label>
                        <select className="h-10 rounded-lg border border-white/10 bg-[#0f1438] px-3 text-sm text-white" value={config.deskTypeOverride ?? "__none__"} onChange={(event) => void savePupilConfig(pupil.id, { deskTypeOverride: event.target.value === "__none__" ? null : (event.target.value as typeof config.deskTypeOverride) })}>
                          <option value="__none__">Default desk</option>
                          <option value="main">Main</option>
                          <option value="weather">Weather</option>
                          <option value="sport">Sport</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="space-y-5">
            <div className="rounded-[28px] border border-amber-300/20 bg-amber-400/8 p-5 backdrop-blur shadow-[0_24px_80px_-42px_rgba(255,170,0,.3)]">
              <div className="flex items-center gap-3">
                <Radio className="h-6 w-6 text-amber-300" />
                <div>
                  <h2 className="text-xl font-black">Pause requests</h2>
                  <p className="text-sm text-white/55">Requests appear here instantly when a pupil taps pause.</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                {Object.keys(bundle.pausesByPupilId).length ? Object.entries(bundle.pausesByPupilId).map(([pupilId, pause]) => {
                  const pupil = sortedPupils.find((row) => row.id === pupilId);
                  return <button key={pupilId} type="button" className="rounded-full bg-amber-400 px-4 py-2 text-sm font-black text-black" onClick={() => void dismissPause(pupilId)}>{pupil?.firstName ?? pupilId} · dismiss</button>;
                }) : <span className="text-sm text-white/55">No pause requests right now.</span>}
              </div>
            </div>

            <div className="rounded-[28px] border border-white/15 bg-white/5 p-5 backdrop-blur shadow-[0_24px_80px_-42px_rgba(0,207,255,.3)]">
              <div className="flex items-center gap-3">
                <LayoutGrid className="h-6 w-6 text-cyan-300" />
                <div>
                  <h2 className="text-xl font-black">Class overview</h2>
                  <p className="text-sm text-white/55">Click a pupil to view their notes, report, and teacher actions.</p>
                </div>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {sortedPupils.map((pupil) => {
                  const notes = bundle.notesByPupilId[pupil.id];
                  const report = bundle.reportsByPupilId[pupil.id];
                  const activePause = bundle.pausesByPupilId[pupil.id];
                  return (
                    <button key={pupil.id} type="button" className={`rounded-2xl border p-4 text-left ${selectedPupil?.id === pupil.id ? "border-cyan-300 bg-cyan-400/10" : "border-white/10 bg-white/5"}`} onClick={() => setSelectedPupilId(pupil.id)}>
                      <div className="text-lg font-black">{pupil.firstName}</div>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold uppercase tracking-[0.12em]">
                        <span className={`rounded-full px-2 py-1 ${notes?.savedAt ? "bg-amber-400 text-black" : "bg-white/10 text-white/60"}`}>Notes</span>
                        <span className={`rounded-full px-2 py-1 ${report?.savedAt ? "bg-emerald-400 text-black" : "bg-white/10 text-white/60"}`}>Report</span>
                        {report?.approved ? <span className="rounded-full bg-pink-500 px-2 py-1 text-white">Approved</span> : null}
                        {activePause ? <span className="rounded-full bg-amber-300 px-2 py-1 text-black">Pause</span> : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedPupil && notes && report ? (
              <div className="rounded-[28px] border border-white/15 bg-white/5 p-5 backdrop-blur shadow-[0_24px_80px_-42px_rgba(0,232,135,.28)]">
                <div className="flex items-start gap-3">
                  <Eye className="mt-1 h-5 w-5 text-cyan-300" />
                  <div className="flex-1">
                    <h2 className="text-xl font-black">{selectedPupil.firstName}</h2>
                    <p className="text-sm text-white/55">{groupLabel(config.level)} · Evidence viewer</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 xl:grid-cols-2">
                  <div className="space-y-3">
                    <h3 className="text-sm font-black uppercase tracking-[0.16em] text-cyan-300">Saved notes</h3>
                    {notes.stories.map((story, index) => (
                      <div key={index} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                        <p className="font-black text-white">{story.headline || `Story ${index + 1}`}</p>
                        <p className="mt-2 text-sm text-white/70">{story.notes || "No notes yet."}</p>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-sm font-black uppercase tracking-[0.16em] text-emerald-300">Saved report</h3>
                    {getReporterSections(config.level).map((section) => (
                      <div key={section.key} className="rounded-2xl border border-white/10 bg-white/5 p-3">
                        <p className="text-xs font-black uppercase tracking-[0.16em] text-white/50">{section.label}</p>
                        <p className="mt-2 text-sm text-white/70">{report.sections[section.key] || "—"}</p>
                      </div>
                    ))}
                    <label className="block text-xs font-black uppercase tracking-[0.16em] text-pink-300">Teacher feedback</label>
                    <Textarea value={report.feedback} onChange={(event) => void saveReportPatch(selectedPupil.id, { feedback: event.target.value })} className="min-h-[90px] border-white/15 bg-[#0f1438] text-white" />
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" className="rounded-full bg-pink-500 text-white hover:bg-pink-400" onClick={() => void saveReportPatch(selectedPupil.id, { approved: !report.approved })}>{report.approved ? "Unapprove for live view" : "Approve for live view"}</Button>
                      <Button type="button" variant="outline" className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10" onClick={() => window.print()}>Print evidence</Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </div>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Righteous&family=Nunito:wght@400;600;700;800;900&display=swap');
        .newsround-dashboard{font-family:"Nunito",sans-serif;position:relative;overflow:hidden}
        .newsround-dashboard .nr-display{font-family:"Righteous",sans-serif}
      `}</style>
    </div>
  );
}
