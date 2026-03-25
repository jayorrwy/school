import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowLeft, FileText, MonitorPlay, Radio, Sparkles, PenLine } from "lucide-react";

const FIVE_W_DOT_COLOURS = ["bg-purple-400", "bg-pink-400", "bg-teal-400", "bg-cyan-400", "bg-amber-400"];
import { Button } from "@/components/ui/button";
import { useHubSettings } from "@/modules/hub-settings/context";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";
import {
  NEWSROUND_SETTINGS_KEY,
  defaultSessionMeta,
  defaultSettings,
  fetchSessionBundle,
  fetchStoreValue,
  getReporterSections,
  groupLabel,
  normalizeSettings,
  type NewsroundReportEntry,
} from "@/modules/newsround/store";

function studioBackground() {
  return {
    background:
      "linear-gradient(175deg,rgba(30,79,212,.38) 0%,transparent 35%), linear-gradient(185deg,transparent 20%,rgba(11,212,244,.18) 40%,transparent 55%), linear-gradient(170deg,transparent 50%,rgba(232,0,122,.22) 70%,transparent 85%), linear-gradient(180deg,rgba(90,31,168,.28) 70%,transparent 100%), radial-gradient(ellipse 120% 80% at 50% 0%,#1a0a3a 0%,#06071a 65%)",
  };
}

function reportParagraphs(report: NewsroundReportEntry, levelLabel: string) {
  const sections = getReporterSections(
    levelLabel === "Editor"
      ? "challenge"
      : levelLabel === "Reporter"
        ? "support"
        : levelLabel === "Trainee Reporter"
          ? "highSupport"
          : "core",
  );
  return sections
    .map((section) => report.sections[section.key]?.trim())
    .filter((section): section is string => Boolean(section));
}

export default function NewsroundLivePage() {
  const { schoolName, classYear } = useHubSettings();
  const { data: rawPupils = [] } = usePupilsRoster(false);
  const pupils = useMemo(
    () => [...rawPupils].sort((a, b) => a.sortOrder - b.sortOrder || a.firstName.localeCompare(b.firstName)),
    [rawPupils],
  );
  const sessionFromUrl = useMemo(() => new URLSearchParams(window.location.search).get("session"), []);
  const fallbackSession = useMemo(() => defaultSessionMeta(`${classYear} Newsround`), [classYear]);

  const settingsQuery = useQuery({
    queryKey: ["newsround-settings"],
    queryFn: async () =>
      normalizeSettings(
        await fetchStoreValue(NEWSROUND_SETTINGS_KEY, defaultSettings(fallbackSession.sessionKey)),
        defaultSettings(fallbackSession.sessionKey),
      ),
    staleTime: Infinity,
  });

  const sessionKey = sessionFromUrl || settingsQuery.data?.activeSessionKey || fallbackSession.sessionKey;
  const sessionFallback = useMemo(
    () => ({ ...fallbackSession, sessionKey }),
    [fallbackSession, sessionKey],
  );

  const sessionQuery = useQuery({
    queryKey: ["newsround-live-session", sessionKey],
    queryFn: () => fetchSessionBundle(sessionKey, sessionFallback),
    enabled: !!sessionKey,
    refetchInterval: 30_000,
  });

  const bundle =
    sessionQuery.data ??
    {
      meta: sessionFallback,
      notesByPupilId: {},
      reportsByPupilId: {},
      pausesByPupilId: {},
      feedbackByPupilId: {},
    };

  const approvedReports = useMemo(
    () =>
      pupils
        .map((pupil) => {
          const report = bundle.reportsByPupilId[pupil.id];
          if (!report?.approved) return null;
          const levelLabel = groupLabel(settingsQuery.data?.pupilConfig[pupil.id]?.level ?? "core");
          return {
            pupil,
            report,
            levelLabel,
            paragraphs: reportParagraphs(report, levelLabel),
          };
        })
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)),
    [bundle.reportsByPupilId, pupils, settingsQuery.data?.pupilConfig],
  );

  return (
    <div className="newsround-live min-h-screen overflow-x-hidden bg-[#06071a] text-white" style={studioBackground()}>
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          background:
            "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,.055) 2px,rgba(0,0,0,.055) 3px)",
        }}
      />

      <header className="relative z-10 border-b border-cyan-400/20 bg-[#07091a]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="nr-display rounded bg-white px-2 py-0.5 text-sm font-black text-black">BBC</span>
            <span className="rounded bg-[#00B4A0] px-2 py-0.5 text-sm font-extrabold lowercase text-white">
              newsround
            </span>
            <span className="nr-display inline-flex items-center gap-2 rounded-full bg-pink-500/20 px-3 py-1 text-xs font-black uppercase tracking-[0.22em] text-pink-100 shadow-[0_0_18px_rgba(232,0,122,.28)]">
              <Radio className="h-3.5 w-3.5" />
              Live wall
            </span>
          </div>
          <div className="min-w-0">
            <p className="nr-display text-sm font-black uppercase tracking-[0.24em] text-cyan-300">
              {bundle.meta.sessionName}
            </p>
            <p className="text-xs text-white/55">
              {schoolName} - {classYear} reporter studio - {bundle.meta.sessionDate}
            </p>
          </div>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10"
              asChild
            >
              <Link href="/newsround/dashboard">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Teacher dashboard
              </Link>
            </Button>
            <Button
              type="button"
              className="rounded-full bg-cyan-400 text-black hover:bg-cyan-300"
              onClick={() => window.print()}
            >
              <FileText className="mr-2 h-4 w-4" />
              Print wall
            </Button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1500px] px-4 py-6 sm:px-6">

        {/* ── Class Progress Grid ── */}
        <section className="mb-6 rounded-[30px] border border-cyan-400/20 bg-white/5 p-5 backdrop-blur">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <MonitorPlay className="h-6 w-6 text-cyan-300" />
              <div>
                <h2 className="nr-display text-xl font-black">Class Progress</h2>
                <p className="text-xs text-white/55">Live view · updates every 30 seconds · dots = WHO WHAT WHERE WHEN WHY</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-white/50">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Approved</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> Has notes</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-white/20" /> Not started</span>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {pupils.map((pupil) => {
              const notes = bundle.notesByPupilId[pupil.id];
              const report = bundle.reportsByPupilId[pupil.id];
              const story1 = notes?.stories[0];
              const fiveWsFilled = [story1?.who, story1?.what, story1?.where, story1?.when, story1?.why].map(Boolean);
              const hasNotes = Boolean(notes?.savedAt);
              const isApproved = Boolean(report?.approved);
              const isActive = notes?.savedAt
                ? Date.now() - new Date(notes.savedAt).getTime() < 5 * 60 * 1000
                : false;
              const headline = story1?.headline?.trim() || "";

              return (
                <div
                  key={pupil.id}
                  className={`rounded-2xl border p-3 ${
                    isApproved
                      ? "border-pink-500/50 bg-pink-500/10"
                      : hasNotes
                        ? "border-amber-400/35 bg-amber-400/8"
                        : "border-white/10 bg-white/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <p className="nr-display text-sm font-black leading-tight text-white">{pupil.firstName}</p>
                    {isActive ? (
                      <PenLine className="nr-writing-pulse h-3.5 w-3.5 shrink-0 text-cyan-300" />
                    ) : isApproved ? (
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-pink-300" />
                    ) : null}
                  </div>
                  {headline ? (
                    <p className="mt-1 truncate text-[10px] font-semibold text-white/60" title={headline}>
                      {headline}
                    </p>
                  ) : (
                    <p className="mt-1 text-[10px] text-white/30">No headline yet</p>
                  )}
                  <div className="mt-2 flex gap-1">
                    {FIVE_W_DOT_COLOURS.map((colour, dotIndex) => (
                      <span
                        key={dotIndex}
                        title={["Who", "What", "Where", "When", "Why"][dotIndex]}
                        className={`h-2 w-2 rounded-full ${fiveWsFilled[dotIndex] ? colour : "bg-white/15"}`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Session info strip ── */}
        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-cyan-300/20 bg-cyan-400/10 p-4">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-200">Approved reports</p>
            <p className="mt-3 text-4xl font-black text-white">{approvedReports.length}</p>
          </div>
          <div className="rounded-2xl border border-pink-300/20 bg-pink-500/10 p-4">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-pink-100">Session focus</p>
            <p className="mt-3 text-base font-black text-white leading-snug">{bundle.meta.learningIntention}</p>
          </div>
          <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 p-4">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-100">Topic words</p>
            <p className="mt-3 text-sm font-bold text-white/90">
              {bundle.meta.topicWords.length ? bundle.meta.topicWords.join(" · ") : "Add topic words in the teacher dashboard."}
            </p>
          </div>
        </section>

        {/* ── Approved report cards ── */}
        {approvedReports.length ? (
          <section className="grid gap-5 xl:grid-cols-2">
            {approvedReports.map(({ pupil, report, levelLabel, paragraphs }) => (
              <article
                key={pupil.id}
                className="overflow-hidden rounded-[32px] border border-white/12 bg-gradient-to-br from-[#0e1035]/95 via-[#111743]/92 to-[#0b102d]/96 shadow-[0_24px_80px_-30px_rgba(0,207,255,.4)]"
              >
                <div className="border-b border-white/10 bg-gradient-to-r from-cyan-500/30 via-pink-500/18 to-purple-500/18 px-6 py-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-lg font-black text-cyan-100">
                      {pupil.firstName.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-200">{levelLabel}</p>
                      <h2 className="nr-display text-3xl font-black text-white">{pupil.firstName}</h2>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-pink-500 px-3 py-1 text-xs font-black uppercase tracking-[0.16em] text-white">
                      <Sparkles className="h-3.5 w-3.5" />
                      Ready to air
                    </span>
                  </div>
                </div>
                <div className="p-6">
                  <div className="mb-5 flex flex-wrap gap-2">
                    {(bundle.notesByPupilId[pupil.id]?.stories ?? [])
                      .map((story) => story.headline.trim())
                      .filter(Boolean)
                      .slice(0, 3)
                      .map((headline) => (
                        <span key={headline} className="rounded-full border border-cyan-300/25 bg-cyan-400/10 px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-cyan-100">
                          {headline}
                        </span>
                      ))}
                  </div>
                  <div className="space-y-4">
                    {paragraphs.length ? (
                      paragraphs.map((paragraph, index) => (
                        <p key={`${pupil.id}-${index}`} className="text-xl leading-9 text-white/92">{paragraph}</p>
                      ))
                    ) : (
                      <p className="text-lg font-semibold text-white/60">This report has been approved, but there is no saved story text yet.</p>
                    )}
                  </div>
                  {report.feedback ? (
                    <div className="mt-6 rounded-2xl border border-emerald-300/20 bg-emerald-400/10 p-4">
                      <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-100">Teacher feedback</p>
                      <p className="mt-2 text-base font-semibold text-white/90">{report.feedback}</p>
                    </div>
                  ) : null}
                </div>
              </article>
            ))}
          </section>
        ) : (
          <section className="rounded-[32px] border border-dashed border-white/15 bg-white/5 p-10 text-center backdrop-blur">
            <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-300">Nothing live yet</p>
            <h2 className="mt-3 text-4xl font-black text-white">Approve a report in the teacher dashboard</h2>
            <p className="mx-auto mt-3 max-w-2xl text-lg text-white/60">
              When a pupil&apos;s report is marked ready, it will appear here automatically for the smartboard wall.
            </p>
          </section>
        )}
      </main>
      <div className="relative z-10 border-t-2 border-pink-500/60 bg-[#07091a]/95 py-2 text-white">
        <div className="whitespace-nowrap">
          <div className="inline-block animate-[ticker_38s_linear_infinite]">
            {approvedReports.length
              ? approvedReports.flatMap(({ pupil }) => [
                  <span key={`${pupil.id}-name`} className="nr-display mx-8 text-sm uppercase tracking-[0.22em] text-pink-200">
                    {pupil.firstName} live
                  </span>,
                ])
              : <span className="nr-display mx-8 text-sm uppercase tracking-[0.22em] text-pink-200">Approve reports to go live</span>}
          </div>
        </div>
      </div>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Righteous&family=Nunito:wght@400;600;700;800;900&display=swap');
        @keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        @keyframes nr-writing{0%,100%{opacity:1}50%{opacity:.3}}
        .newsround-live{font-family:"Nunito",sans-serif}
        .newsround-live .nr-display{font-family:"Righteous",sans-serif}
        .newsround-live .nr-writing-pulse{animation:nr-writing 1.2s ease-in-out infinite}
      `}</style>
    </div>
  );
}
