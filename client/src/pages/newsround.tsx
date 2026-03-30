import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  KeyRound,
  Lock,
  PauseCircle,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useHubSettings } from "@/modules/hub-settings/context";
import { emitEconomyEvent } from "@/modules/economy/api";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";
import { setNewsroundTeacherAuthed } from "@/modules/newsround/auth";
import {
  NEWSROUND_DEFAULT_SUCCESS,
  NEWSROUND_LEVEL_LABELS,
  NEWSROUND_SETTINGS_KEY,
  defaultNotesEntry,
  defaultPupilConfig,
  defaultReportEntry,
  defaultSessionMeta,
  defaultSettings,
  fetchSessionBundle,
  fetchStoreValue,
  getReporterSections,
  groupLabel,
  normalizeSettings,
  notesKey,
  pauseKey,
  putStoreValue,
  reportKey,
  type NewsroundNotesEntry,
  type NewsroundReportEntry,
  type NewsroundSessionBundle,
  type NewsroundSettings,
  type NewsroundStoryNote,
} from "@/modules/newsround/store";

const CARD_GRADIENTS = [
  "linear-gradient(135deg, #6B2FA0, #00B4A0)",
  "linear-gradient(135deg, #D42A8B, #6B2FA0)",
  "linear-gradient(135deg, #00B4A0, #00D4FF)",
  "linear-gradient(135deg, #1A3FC7, #8E4EC6)",
  "linear-gradient(135deg, #D42A8B, #00B4A0)",
];

const FIVE_W_COLOURS: Record<string, string> = {
  who: "text-purple-400",
  what: "text-pink-400",
  where: "text-teal-400",
  when: "text-cyan-400",
  why: "text-amber-400",
};

type FlowMode = "select" | "mode" | "notes" | "report";
type FocusTarget =
  | { kind: "story"; storyIndex: number; field: keyof NewsroundStoryNote }
  | { kind: "report"; sectionKey: string }
  | null;

const overlayBg = {
  none: "rgba(255,255,255,0.94)",
  amber: "rgba(255,248,210,0.96)",
  blue: "rgba(223,242,255,0.96)",
} as const;

function studioBackground() {
  return {
    background:
      "linear-gradient(175deg,rgba(30,79,212,.38) 0%,transparent 35%), linear-gradient(185deg,transparent 20%,rgba(11,212,244,.18) 40%,transparent 55%), linear-gradient(170deg,transparent 50%,rgba(232,0,122,.22) 70%,transparent 85%), linear-gradient(180deg,rgba(90,31,168,.28) 70%,transparent 100%), radial-gradient(ellipse 120% 80% at 50% 0%,#1a0a3a 0%,#06071a 65%)",
  };
}

function newsroundPopupTitle() {
  return `<div style="display:flex;align-items:center;justify-content:space-between;background:#000;color:#fff;padding:12px 18px;font-family:Arial,sans-serif;font-weight:700"><div><span style="background:#fff;color:#000;padding:2px 8px;border-radius:3px;margin-right:8px">BBC</span><span style="color:#00cfff">newsround</span></div><span>Reporter print</span></div>`;
}

function openPrintDocument(title: string, body: string) {
  const popup = window.open("", "_blank", "width=900,height=1000");
  if (!popup) return;
  popup.document.write(`<!doctype html><html><head><title>${title}</title><style>
      body{font-family:Arial,sans-serif;padding:0;margin:0;background:#fff;color:#111}
      .wrap{padding:18px 22px}
      h1,h2,h3{margin:0 0 8px}
      .story{border:1px solid #ddd;border-radius:10px;padding:14px;margin:0 0 14px}
      .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .label{font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#666;font-weight:700}
      .value{font-size:14px;line-height:1.5}
      .report-section{margin:0 0 12px}
      .report-section h3{font-size:13px;text-transform:uppercase;color:#555;letter-spacing:1px}
      @media print{button{display:none}}
    </style></head><body>${newsroundPopupTitle()}<div class="wrap">${body}</div></body></html>`);
  popup.document.close();
  popup.focus();
  popup.print();
}

function blankStory(): NewsroundStoryNote {
  return { headline: "", notes: "", who: "", what: "", where: "", when: "", why: "" };
}

function LockedPanel({ title }: { title: string }) {
  return (
    <div className="rounded-[28px] border border-amber-300/25 bg-amber-400/10 p-8 text-center">
      <AlertCircle className="mx-auto h-8 w-8 text-amber-300" />
      <h3 className="mt-4 text-2xl font-black text-white">{title}</h3>
      <p className="mt-2 text-white/60">Your teacher has locked this part of the newsroom for now.</p>
    </div>
  );
}

export default function NewsroundPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { schoolName, classYear } = useHubSettings();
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
        await fetchStoreValue<NewsroundSettings>(
          NEWSROUND_SETTINGS_KEY,
          defaultSettings(fallbackSession.sessionKey),
        ),
        defaultSettings(fallbackSession.sessionKey),
      ),
    staleTime: Infinity,
  });

  const activeSessionKey = settingsQuery.data?.activeSessionKey || fallbackSession.sessionKey;
  const sessionFallback = useMemo(
    () => ({ ...fallbackSession, sessionKey: activeSessionKey }),
    [activeSessionKey, fallbackSession],
  );

  const sessionQuery = useQuery({
    queryKey: ["newsround-session", activeSessionKey],
    queryFn: () => fetchSessionBundle(activeSessionKey, sessionFallback),
    enabled: !!activeSessionKey,
  });

  const settings = settingsQuery.data ?? defaultSettings(fallbackSession.sessionKey);
  const bundle: NewsroundSessionBundle =
    sessionQuery.data ?? {
      meta: sessionFallback,
      notesByPupilId: {},
      reportsByPupilId: {},
      pausesByPupilId: {},
      feedbackByPupilId: {},
    };

  const [selectedPupilId, setSelectedPupilId] = useState<string | null>(null);
  const [mode, setMode] = useState<FlowMode>("select");
  const [pinOpen, setPinOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [storyDraft, setStoryDraft] = useState<NewsroundNotesEntry | null>(null);
  const [reportDraft, setReportDraft] = useState<NewsroundReportEntry | null>(null);
  const [reportStage, setReportStage] = useState<"draft" | "improve" | "publish">("draft");
  const [focusTarget, setFocusTarget] = useState<FocusTarget>(null);
  const [dyslexiaOverlay, setDyslexiaOverlay] = useState<"none" | "amber" | "blue">("none");
  const [saveFlash, setSaveFlash] = useState("");
  const [timeLeft, setTimeLeft] = useState(bundle.meta.timerMinutes > 0 ? bundle.meta.timerMinutes * 60 : 0);
  const autosaveTimer = useRef<number | null>(null);
  const economyRewardedRef = useRef<Set<string>>(new Set());

  const selectedPupil = sortedPupils.find((pupil) => pupil.id === selectedPupilId) ?? null;
  const pupilConfig = selectedPupilId
    ? settings.pupilConfig[selectedPupilId] ?? defaultPupilConfig()
    : defaultPupilConfig();
  const reporterSections = getReporterSections(pupilConfig.level);

  useEffect(() => {
    if (!selectedPupilId) return;
    setStoryDraft(
      bundle.notesByPupilId[selectedPupilId] ?? defaultNotesEntry(selectedPupilId, activeSessionKey),
    );
    setReportDraft(
      bundle.reportsByPupilId[selectedPupilId] ?? defaultReportEntry(selectedPupilId, activeSessionKey),
    );
    setDyslexiaOverlay(
      (settings.pupilConfig[selectedPupilId]?.dyslexiaMode ?? false) ? "amber" : "none",
    );
  }, [activeSessionKey, bundle.notesByPupilId, bundle.reportsByPupilId, selectedPupilId, settings.pupilConfig]);

  useEffect(() => {
    if (bundle.meta.timerMinutes <= 0) {
      setTimeLeft(0);
      return;
    }
    setTimeLeft(bundle.meta.timerMinutes * 60);
    const timer = window.setInterval(() => {
      setTimeLeft((current) => (current <= 1 ? 0 : current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [bundle.meta.timerMinutes]);

  function updateBundle<T extends keyof NewsroundSessionBundle>(
    key: T,
    pupilId: string,
    value: NewsroundSessionBundle[T] extends Record<string, infer V> ? V : never,
  ) {
    queryClient.setQueryData<NewsroundSessionBundle>(["newsround-session", activeSessionKey], (current) => {
      if (!current) return current;
      return {
        ...current,
        [key]: {
          ...(current[key] as Record<string, unknown>),
          [pupilId]: value,
        },
      } as NewsroundSessionBundle;
    });
  }

  async function saveNotes(next: NewsroundNotesEntry, manual = false) {
    const payload = { ...next, updatedAt: new Date().toISOString(), savedAt: new Date().toISOString() };
    setStoryDraft(payload);
    updateBundle("notesByPupilId", payload.pupilId, payload);
    await putStoreValue(notesKey(activeSessionKey, payload.pupilId), payload);
    if (manual) {
      setSaveFlash("Notes saved");
      const rewardKey = `newsround:${payload.pupilId}:notes`;
      if (!economyRewardedRef.current.has(rewardKey)) {
        economyRewardedRef.current.add(rewardKey);
        void emitEconomyEvent({
          toolKey: "newsround",
          eventType: "task_completed",
          pupilId: payload.pupilId,
          amount: 1,
          attemptId: rewardKey,
          meta: {
            mode: "notes",
            sessionKey: activeSessionKey,
            completed: payload.completed ?? false,
          },
        });
      }
      window.setTimeout(() => setSaveFlash(""), 1200);
    }
  }

  async function saveReport(next: NewsroundReportEntry, manual = false) {
    const payload = { ...next, updatedAt: new Date().toISOString(), savedAt: new Date().toISOString() };
    setReportDraft(payload);
    updateBundle("reportsByPupilId", payload.pupilId, payload);
    await putStoreValue(reportKey(activeSessionKey, payload.pupilId), payload);
    if (manual) {
      setSaveFlash("Report saved");
      const rewardKey = `newsround:${payload.pupilId}:report`;
      if (!economyRewardedRef.current.has(rewardKey)) {
        economyRewardedRef.current.add(rewardKey);
        void emitEconomyEvent({
          toolKey: "newsround",
          eventType: "task_completed",
          pupilId: payload.pupilId,
          amount: 1,
          attemptId: rewardKey,
          meta: {
            mode: "report",
            sessionKey: activeSessionKey,
          },
        });
      }
      window.setTimeout(() => setSaveFlash(""), 1200);
    }
  }

  useEffect(() => {
    if (mode !== "notes" || !storyDraft || !selectedPupilId) return;
    if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current = window.setTimeout(() => {
      void saveNotes(storyDraft, false);
    }, 1200);
    return () => {
      if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    };
  }, [mode, selectedPupilId, storyDraft]);

  useEffect(() => {
    if (mode !== "report" || !reportDraft || !selectedPupilId) return;
    if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current = window.setTimeout(() => {
      void saveReport(reportDraft, false);
    }, 1200);
    return () => {
      if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    };
  }, [mode, reportDraft, selectedPupilId]);

  function togglePauseRequest() {
    if (!selectedPupilId) return;
    const isActive = !!bundle.pausesByPupilId[selectedPupilId];
    if (isActive) {
      const payload = {
        pupilId: selectedPupilId,
        sessionKey: activeSessionKey,
        requestedAt: new Date().toISOString(),
        active: false,
      };
      queryClient.setQueryData<NewsroundSessionBundle>(["newsround-session", activeSessionKey], (current) =>
        current
          ? {
              ...current,
              pausesByPupilId: Object.fromEntries(
                Object.entries(current.pausesByPupilId).filter(([id]) => id !== selectedPupilId),
              ),
            }
          : current,
      );
      void putStoreValue(pauseKey(activeSessionKey, selectedPupilId), payload);
      return;
    }
    const payload = {
      pupilId: selectedPupilId,
      sessionKey: activeSessionKey,
      requestedAt: new Date().toISOString(),
      active: true,
    };
    updateBundle("pausesByPupilId", selectedPupilId, payload);
    void putStoreValue(pauseKey(activeSessionKey, selectedPupilId), payload);
  }

  function insertTopicWord(word: string) {
    if (!word.trim()) return;
    if (focusTarget?.kind === "story" && storyDraft) {
      const stories = [...storyDraft.stories];
      const current = stories[focusTarget.storyIndex] ?? blankStory();
      stories[focusTarget.storyIndex] = {
        ...current,
        [focusTarget.field]: `${current[focusTarget.field]}${current[focusTarget.field] ? " " : ""}${word}`.trim(),
      };
      setStoryDraft({ ...storyDraft, stories });
      return;
    }
    if (focusTarget?.kind === "report" && reportDraft) {
      const current = reportDraft.sections[focusTarget.sectionKey] ?? "";
      setReportDraft({
        ...reportDraft,
        sections: {
          ...reportDraft.sections,
          [focusTarget.sectionKey]: `${current}${current ? " " : ""}${word}`.trim(),
        },
      });
    }
  }

  function openReporterPrint() {
    if (!selectedPupil || !storyDraft || !reportDraft) return;
    const storyBlocks = storyDraft.stories
      .map((story, index) => {
        const fiveWs = [story.who, story.what, story.where, story.when, story.why].some(Boolean)
          ? `<div class="grid">
            ${["Who", "What", "Where", "When", "Why"]
              .map(
                (label, idx) =>
                  `<div><div class="label">${label}</div><div class="value">${[
                    story.who,
                    story.what,
                    story.where,
                    story.when,
                    story.why,
                  ][idx] || "—"}</div></div>`,
              )
              .join("")}
          </div>`
          : "";
        return `<div class="story"><h2>Story ${index + 1}: ${story.headline || "Untitled"}</h2><div class="value">${story.notes || "No notes yet."}</div>${fiveWs}</div>`;
      })
      .join("");
    const reportBlocks = reporterSections
      .map(
        (section) =>
          `<div class="report-section"><h3>${section.label}</h3><div class="value">${reportDraft.sections[section.key] || "—"}</div></div>`,
      )
      .join("");
    openPrintDocument(
      `${selectedPupil.firstName} reporter notes`,
      `<h1>${selectedPupil.firstName} · ${groupLabel(pupilConfig.level)}</h1><p>${bundle.meta.sessionName} · ${bundle.meta.sessionDate}</p><h2>Notes</h2>${storyBlocks}<h2>Report</h2>${reportBlocks}`,
    );
  }

  function submitPin() {
    if (pinInput.trim() === settings.pin) {
      setNewsroundTeacherAuthed(true);
      setPinOpen(false);
      setPinError("");
      setLocation("/newsround/dashboard");
      return;
    }
    setPinError("Incorrect PIN");
  }

  function selectPupil(pupilId: string) {
    setSelectedPupilId(pupilId);
    setMode("mode");
  }

  function goBack() {
    if (mode === "mode") {
      setSelectedPupilId(null);
      setMode("select");
      return;
    }
    if (mode === "notes" || mode === "report") setMode("mode");
  }

  const isNotesLocked = bundle.meta.lockState === "notes" || bundle.meta.lockState === "all";
  const isReportLocked = bundle.meta.lockState === "report" || bundle.meta.lockState === "all";

  return (
    <div className="newsround-studio min-h-screen overflow-x-hidden bg-[#06071a] text-white" style={studioBackground()}>
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{ background: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,.055) 2px,rgba(0,0,0,.055) 3px)" }}
      />
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute left-[4%] top-0 h-full w-[2px] bg-gradient-to-b from-transparent via-cyan-400/45 to-transparent" />
        <div className="absolute left-[18%] top-0 h-full w-[2px] bg-gradient-to-b from-transparent via-pink-500/35 to-transparent" />
        <div className="absolute right-[18%] top-0 h-full w-[2px] bg-gradient-to-b from-transparent via-purple-500/35 to-transparent" />
        <div className="absolute right-[4%] top-0 h-full w-[2px] bg-gradient-to-b from-transparent via-cyan-400/45 to-transparent" />
        <div className="absolute -left-24 top-0 h-[40rem] w-[34rem] rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="absolute right-[-8rem] top-[-4rem] h-[34rem] w-[28rem] rounded-full bg-pink-500/12 blur-[140px]" />
      </div>

      <header className="relative z-10 border-b border-cyan-400/20 bg-[#07091a]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="nr-display rounded bg-white px-2 py-0.5 text-sm font-black text-black">BBC</span>
            <span className="rounded bg-[#00B4A0] px-2 py-0.5 text-sm font-extrabold lowercase text-white">
              newsround
            </span>
          </div>
          <div className="nr-display rounded border border-pink-500/40 bg-pink-500/15 px-3 py-1 text-xs font-black uppercase tracking-[0.28em] text-pink-200 shadow-[0_0_18px_rgba(232,0,122,.28)]">
            <span className="nr-live-dot mr-2 inline-block h-2.5 w-2.5 rounded-full bg-[#FF0040] align-middle" />
            On Air
          </div>
          <div className="min-w-0">
            <p className="nr-display text-sm font-black tracking-[0.22em] text-cyan-300">{bundle.meta.sessionName}</p>
            <p className="text-xs text-white/55">
              {schoolName} · {classYear} Reporter Studio · {bundle.meta.sessionDate}
            </p>
          </div>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10"
              asChild
            >
              <Link href="/">Back to hub</Link>
            </Button>
            <Button
              type="button"
              className="rounded-full bg-cyan-400 text-black hover:bg-cyan-300"
              onClick={() => setPinOpen(true)}
            >
              <KeyRound className="mr-2 h-4 w-4" />
              Teacher dashboard
            </Button>
          </div>
        </div>
      </header>

      <div className="relative z-10 bg-pink-600 py-2 text-xs font-black uppercase tracking-[0.28em] text-white/90">
        <div className="animate-[ticker_28s_linear_infinite] whitespace-nowrap">
          <span className="mx-8">Reporter mode</span>
          <span className="mx-8">Answer each question about the story</span>
          <span className="mx-8">Topic words help you build better sentences</span>
          <span className="mx-8">Ask for a pause if you need the teacher</span>
          <span className="mx-8">Save as you go</span>
        </div>
      </div>

      <main className="relative z-10 mx-auto max-w-[1180px] px-4 py-8 sm:px-6">
        {mode === "select" ? (
          <section className="space-y-8">
            <div className="mx-auto max-w-5xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-white/80">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                Junior Reporter Login
              </div>
              <h1 className="nr-display mt-6 text-balance text-4xl font-black tracking-[0.08em] text-white sm:text-7xl">
                BBC Newsround
              </h1>
              <p className="nr-display text-xl tracking-[0.18em] text-cyan-300 sm:text-2xl">Junior Reporter Studio</p>
              <div className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-3 rounded-2xl border border-cyan-400/20 bg-cyan-400/8 px-5 py-4 backdrop-blur">
                <span className="nr-display text-xs uppercase tracking-[0.24em] text-cyan-200">Session</span>
                <span className="rounded-full border border-white/10 bg-white/10 px-4 py-1 text-sm font-black text-white">
                  {bundle.meta.sessionName}
                </span>
                <span className="text-sm font-bold text-white/50">{bundle.meta.sessionDate}</span>
              </div>
              <p className="mx-auto mt-4 max-w-2xl text-base font-semibold text-white/60">
                Pick your reporter card to start noting down the biggest stories from Newsround and build your
                report at the end.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
              {sortedPupils.map((pupil, index) => {
                const notes = bundle.notesByPupilId[pupil.id];
                const report = bundle.reportsByPupilId[pupil.id];
                const saved = Boolean(notes?.savedAt || report?.savedAt);
                return (
                  <button
                    key={pupil.id}
                    type="button"
                    className="nr-name-card rounded-2xl border border-white/20 p-4 text-left transition hover:-translate-y-1 hover:shadow-[0_18px_40px_-22px_rgba(212,42,139,0.5)]"
                    style={{ background: CARD_GRADIENTS[index % CARD_GRADIENTS.length] }}
                    onClick={() => selectPupil(pupil.id)}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FF0040] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-white">
                        <span className="nr-live-dot h-1.5 w-1.5 rounded-full bg-white" />
                        LIVE
                      </span>
                      {saved ? (
                        <span className="inline-flex rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.1em] text-white">
                          ✓ Saved
                        </span>
                      ) : null}
                    </div>
                    <div className="nr-display mt-3 text-lg font-black tracking-[0.06em] text-white">{pupil.firstName}</div>
                    <div className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white/75">
                      Junior Reporter
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {mode === "mode" && selectedPupil ? (
          <section className="mx-auto max-w-3xl rounded-[28px] border border-white/15 bg-white/5 p-6 backdrop-blur">
            <p className="nr-display text-center text-sm font-black uppercase tracking-[0.2em] text-cyan-300">
              {selectedPupil.firstName} · {NEWSROUND_LEVEL_LABELS[pupilConfig.level]}
            </p>
            <h2 className="nr-display mt-3 text-center text-4xl font-black tracking-[0.08em]">
              Choose your newsroom mode
            </h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <button
                type="button"
                className="newsroom-mode-card notes-card rounded-3xl border border-cyan-400/30 bg-cyan-400/8 p-6 text-left transition hover:-translate-y-1"
                onClick={() => setMode("notes")}
              >
                <div className="text-3xl">🗒️</div>
                <div className="mt-3 text-2xl font-black">Reporter Notes</div>
                <p className="mt-2 text-sm text-white/65">
                  Headline, lined notes, 5Ws, topic word chips, pause button, and save-as-you-go support.
                </p>
              </button>
              <button
                type="button"
                className="newsroom-mode-card report-card rounded-3xl border border-emerald-400/30 bg-emerald-400/8 p-6 text-left transition hover:-translate-y-1"
                onClick={() => setMode("report")}
              >
                <div className="text-3xl">✍️</div>
                <div className="mt-3 text-2xl font-black">Write Report</div>
                <p className="mt-2 text-sm text-white/65">
                  Build your final report using the scaffold for your reporter level and get it ready for the
                  live wallboard.
                </p>
              </button>
            </div>
            <div className="mt-6 text-center">
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10"
                onClick={goBack}
              >
                Back to names
              </Button>
            </div>
          </section>
        ) : null}

        {(mode === "notes" || mode === "report") && selectedPupil ? (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10"
                onClick={goBack}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div>
                <p className="text-sm font-black uppercase tracking-[0.2em] text-cyan-300">
                  {selectedPupil.firstName}
                </p>
                <p className="text-xs text-white/60">
                  {groupLabel(pupilConfig.level)} · {bundle.meta.sessionName}
                </p>
              </div>
              <div className="ml-auto flex flex-wrap gap-2">
                {bundle.meta.timerMinutes > 0 ? (
                  <div className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-sm font-black text-amber-200">
                    ⏱ {String(Math.floor(timeLeft / 60)).padStart(2, "0")}:
                    {String(timeLeft % 60).padStart(2, "0")}
                  </div>
                ) : null}
                <button
                  type="button"
                  className={`rounded-full px-4 py-2 text-sm font-black ${
                    bundle.pausesByPupilId[selectedPupil.id]
                      ? "bg-amber-400 text-black"
                      : "border border-amber-300/35 bg-amber-400/10 text-amber-200"
                  }`}
                  onClick={togglePauseRequest}
                >
                  <PauseCircle className="mr-2 inline h-4 w-4" />
                  {bundle.pausesByPupilId[selectedPupil.id] ? "Pause requested" : "Request pause"}
                </button>
                <button
                  type="button"
                  className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-black text-white hover:bg-white/10"
                  onClick={openReporterPrint}
                >
                  <FileText className="mr-2 inline h-4 w-4" />
                  Print
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/8 px-4 py-3 text-sm font-semibold text-cyan-100">
              <span className="font-black uppercase tracking-[0.16em] text-cyan-300">Learning intention</span>
              <div className="mt-2">{bundle.meta.learningIntention}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {(bundle.meta.successCriteria.length
                  ? bundle.meta.successCriteria
                  : [...NEWSROUND_DEFAULT_SUCCESS]
                ).map((criterion, index) => (
                  <span
                    key={`${criterion}-${index}`}
                    className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-bold text-white/80"
                  >
                    {criterion}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black uppercase tracking-[0.18em] text-amber-300">
                  Topic words
                </span>
                {bundle.meta.topicWords.length ? (
                  bundle.meta.topicWords.map((word) => (
                    <button
                      key={word}
                      type="button"
                      className="rounded-full border border-amber-300/35 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-100 hover:bg-amber-400/20"
                      onClick={() => insertTopicWord(word)}
                    >
                      {word}
                    </button>
                  ))
                ) : (
                  <span className="text-sm text-white/40">Teacher topic words will appear here.</span>
                )}
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-xs text-white/40">Dyslexia overlay</span>
                  {(["none", "amber", "blue"] as const).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        dyslexiaOverlay === tone
                          ? "bg-white text-black"
                          : "border border-white/10 bg-white/5 text-white/70"
                      }`}
                      onClick={() => setDyslexiaOverlay(tone)}
                    >
                      {tone === "none" ? "White" : tone[0].toUpperCase() + tone.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {saveFlash ? (
              <div className="rounded-full bg-emerald-400 px-4 py-2 text-center text-sm font-black text-black">
                {saveFlash}
              </div>
            ) : null}
          </section>
        ) : null}
      </main>

      {(mode === "notes" || mode === "report") && selectedPupil ? (
        <div className="relative z-10 mx-auto max-w-[1180px] px-4 pb-10 sm:px-6">
          {mode === "notes" ? (
            isNotesLocked ? (
              <LockedPanel title="Notes are locked for now" />
            ) : storyDraft ? (
              <div className="space-y-4">
                {storyDraft.stories.map((story, storyIndex) => (
                  <article key={storyIndex} className="overflow-hidden rounded-[24px] border border-white/12 bg-white/5 backdrop-blur">
                    <div className="bg-gradient-to-r from-cyan-500/30 to-blue-500/10 px-5 py-4">
                      <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-300">
                        Story {storyIndex + 1}
                      </p>
                      <Input
                        value={story.headline}
                        onChange={(event) => {
                          const stories = [...storyDraft.stories];
                          stories[storyIndex] = { ...story, headline: event.target.value };
                          setStoryDraft({ ...storyDraft, stories });
                        }}
                        onFocus={() => setFocusTarget({ kind: "story", storyIndex, field: "headline" })}
                        placeholder="Headline"
                        className="mt-3 h-12 border-white/15 bg-white/10 text-lg font-black text-white placeholder:text-white/35"
                      />
                    </div>
                    <div className="p-5">
                      <textarea
                        value={story.notes}
                        onChange={(event) => {
                          const stories = [...storyDraft.stories];
                          stories[storyIndex] = { ...story, notes: event.target.value };
                          setStoryDraft({ ...storyDraft, stories });
                        }}
                        onFocus={() => setFocusTarget({ kind: "story", storyIndex, field: "notes" })}
                        placeholder="Write your key notes here..."
                        className="min-h-[120px] w-full rounded-2xl border border-slate-200 px-4 py-3 text-base font-semibold text-slate-900 shadow-inner"
                        style={{
                          backgroundColor: overlayBg[dyslexiaOverlay],
                          lineHeight: "1.9",
                          backgroundImage:
                            "repeating-linear-gradient(transparent,transparent calc(1.9em - 1px),rgba(30,79,212,.12) calc(1.9em - 1px),rgba(30,79,212,.12) 1.9em)",
                        }}
                      />
                      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                        {(["who", "what", "where", "when", "why"] as const).map((field) => (
                          <div key={field} className="space-y-2">
                            <label className={`text-xs font-black uppercase tracking-[0.16em] ${FIVE_W_COLOURS[field]}`}>
                              {field}
                            </label>
                            <Input
                              value={story[field]}
                              onChange={(event) => {
                                const stories = [...storyDraft.stories];
                                stories[storyIndex] = { ...story, [field]: event.target.value };
                                setStoryDraft({ ...storyDraft, stories });
                              }}
                              onFocus={() => setFocusTarget({ kind: "story", storyIndex, field })}
                              placeholder={field[0].toUpperCase() + field.slice(1)}
                              className="h-11 border-white/15 bg-white text-slate-900 placeholder:text-slate-400"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
                <div className="flex flex-wrap justify-end gap-3">
                  <Button
                    type="button"
                    className="rounded-full bg-emerald-400 text-black hover:bg-emerald-300"
                    onClick={() => void saveNotes({ ...storyDraft, completed: true }, true)}
                  >
                    <Save className="mr-2 h-4 w-4" />
                    Save Notes
                  </Button>
                </div>
              </div>
            ) : null
          ) : isReportLocked ? (
            <LockedPanel title="Report writing is locked for now" />
          ) : reportDraft ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-white/5 p-3">
                {(["draft", "improve", "publish"] as const).map((stage) => (
                  <button
                    key={stage}
                    type="button"
                    className={`rounded-full px-4 py-2 text-sm font-black uppercase tracking-[0.16em] ${
                      reportStage === stage ? "bg-white text-black" : "border border-white/10 bg-white/5 text-white/70"
                    }`}
                    onClick={() => setReportStage(stage)}
                  >
                    {stage}
                  </button>
                ))}
                <div className="ml-auto text-sm text-white/45">
                  {reportStage === "draft"
                    ? "Get your first ideas down."
                    : reportStage === "improve"
                      ? "Make your wording sharper."
                      : "Get it ready for sharing."}
                </div>
              </div>

              {reporterSections.map((section) => (
                <div key={section.key} className="rounded-[24px] border border-white/12 bg-white/5 p-5 backdrop-blur">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-300">
                        {section.label}
                      </p>
                      <p className="mt-1 text-sm text-white/45">
                        {reportStage === "improve"
                          ? "Use your notes and topic words to make this section stronger."
                          : "Write your report in your own words."}
                      </p>
                    </div>
                    {reportDraft.sections[section.key]?.trim() ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                    ) : null}
                  </div>
                  <textarea
                    value={reportDraft.sections[section.key] ?? ""}
                    onChange={(event) => {
                      setReportDraft({
                        ...reportDraft,
                        sections: {
                          ...reportDraft.sections,
                          [section.key]: event.target.value,
                        },
                      });
                    }}
                    onFocus={() => setFocusTarget({ kind: "report", sectionKey: section.key })}
                    placeholder={section.placeholder}
                    className="mt-4 min-h-[120px] w-full rounded-2xl border border-slate-200 px-4 py-3 text-base font-semibold text-slate-900 shadow-inner"
                    style={{ backgroundColor: overlayBg[dyslexiaOverlay], lineHeight: "1.8" }}
                  />
                </div>
              ))}

              <div className="flex flex-wrap justify-end gap-3">
                <Button
                  type="button"
                  className="rounded-full bg-emerald-400 text-black hover:bg-emerald-300"
                  onClick={() => void saveReport(reportDraft, true)}
                >
                  <Save className="mr-2 h-4 w-4" />
                  Save Report
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {pinOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur">
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0e1035] p-6">
            <div className="flex items-center gap-3">
              <Lock className="h-6 w-6 text-cyan-300" />
              <div>
                <h2 className="text-xl font-black">Teacher Dashboard PIN</h2>
                <p className="text-sm text-white/55">Enter the Newsround PIN to open the dashboard.</p>
              </div>
            </div>
            <Input
              value={pinInput}
              onChange={(event) => setPinInput(event.target.value)}
              placeholder="PIN"
              type="password"
              className="mt-5 h-12 border-white/15 bg-white/10 text-white"
            />
            {pinError ? <p className="mt-3 text-sm font-semibold text-rose-300">{pinError}</p> : null}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-white/15 bg-white/5 text-white hover:bg-white/10"
                onClick={() => setPinOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" className="bg-cyan-400 text-black hover:bg-cyan-300" onClick={submitPin}>
                Enter dashboard
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Righteous&family=Nunito:wght@400;600;700;800;900&display=swap');
        @keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        @keyframes nr-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.85)}}
        .newsround-studio{font-family:"Nunito",sans-serif}
        .newsround-studio .nr-display{font-family:"Righteous",sans-serif}
        .newsround-studio .nr-live-dot{animation:nr-pulse 1.5s ease-in-out infinite}
        .newsround-studio .nr-name-card{position:relative;overflow:hidden;backdrop-filter:blur(4px)}
        .newsround-studio .nr-name-card::after{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.1),transparent 55%);opacity:.5;pointer-events:none}
        .newsround-studio .newsroom-mode-card{position:relative;overflow:hidden}
        .newsround-studio .newsroom-mode-card::before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.06),transparent 55%);pointer-events:none}
        .newsround-studio .newsroom-mode-card > .text-3xl{width:3.5rem;height:3.5rem;display:flex;align-items:center;justify-content:center;border-radius:1rem;color:transparent;position:relative}
        .newsround-studio .newsroom-mode-card.notes-card > .text-3xl{background:rgba(0,207,255,.1);border:1px solid rgba(0,207,255,.24)}
        .newsround-studio .newsroom-mode-card.notes-card > .text-3xl::after{content:"NOTES";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:.7rem;letter-spacing:.14em;color:#c7f7ff;font-weight:900}
        .newsround-studio .newsroom-mode-card.report-card > .text-3xl{background:rgba(0,232,135,.1);border:1px solid rgba(0,232,135,.24)}
        .newsround-studio .newsroom-mode-card.report-card > .text-3xl::after{content:"WRITE";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:.7rem;letter-spacing:.14em;color:#d8ffe7;font-weight:900}
      `}</style>
    </div>
  );
}
