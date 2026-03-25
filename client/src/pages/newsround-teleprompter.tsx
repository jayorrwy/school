import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowLeft, Pause, Play, RotateCcw, Tv } from "lucide-react";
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
  type NewsroundReporterLevel,
} from "@/modules/newsround/store";

function levelFromLabel(label: string): NewsroundReporterLevel {
  if (label === "Editor") return "challenge";
  if (label === "Reporter") return "support";
  if (label === "Trainee Reporter") return "highSupport";
  return "core";
}

function reportParagraphs(report: NewsroundReportEntry, level: NewsroundReporterLevel) {
  return getReporterSections(level)
    .map((section) => report.sections[section.key]?.trim())
    .filter((section): section is string => Boolean(section));
}

export default function NewsroundTeleprompterPage() {
  const { schoolName, classYear } = useHubSettings();
  const { data: pupils = [] } = usePupilsRoster(false);
  const sessionFromUrl = useMemo(() => new URLSearchParams(window.location.search).get("session"), []);
  const fallbackSession = useMemo(() => defaultSessionMeta(`${classYear} Newsround`), [classYear]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1.2);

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
  const sessionFallback = useMemo(() => ({ ...fallbackSession, sessionKey }), [fallbackSession, sessionKey]);

  const sessionQuery = useQuery({
    queryKey: ["newsround-teleprompter-session", sessionKey],
    queryFn: () => fetchSessionBundle(sessionKey, sessionFallback),
    enabled: !!sessionKey,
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

  const scriptBlocks = useMemo(
    () =>
      pupils
        .map((pupil) => {
          const report = bundle.reportsByPupilId[pupil.id];
          if (!report?.approved) return null;
          const levelLabel = groupLabel(settingsQuery.data?.pupilConfig[pupil.id]?.level ?? "core");
          return {
            pupil,
            levelLabel,
            paragraphs: reportParagraphs(report, levelFromLabel(levelLabel)),
          };
        })
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)),
    [bundle.reportsByPupilId, pupils, settingsQuery.data?.pupilConfig],
  );

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    if (!isPlaying) return;

    const timer = window.setInterval(() => {
      container.scrollTop += speed;
    }, 24);

    return () => window.clearInterval(timer);
  }, [isPlaying, speed]);

  function restartScroll() {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = 0;
  }

  return (
    <div className="newsround-teleprompter min-h-screen bg-black text-white">
      <header className="sticky top-0 z-20 border-b border-cyan-400/20 bg-black/85 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="nr-display text-xs font-black uppercase tracking-[0.24em] text-cyan-300">BBC newsround teleprompter</p>
            <h1 className="nr-display text-2xl font-black">{bundle.meta.sessionName}</h1>
            <p className="text-sm text-white/50">
              {schoolName} - {classYear} - {bundle.meta.sessionDate}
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
                Dashboard
              </Link>
            </Button>
            <Button
              type="button"
              className="rounded-full bg-cyan-400 text-black hover:bg-cyan-300"
              onClick={() => setIsPlaying((current) => !current)}
            >
              {isPlaying ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
              {isPlaying ? "Pause" : "Play"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10"
              onClick={restartScroll}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Restart
            </Button>
          </div>
        </div>
      </header>

      <div className="sticky top-[78px] z-10 border-b border-white/10 bg-black/80 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-pink-500/20 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-pink-100">
            <Tv className="h-3.5 w-3.5" />
            Presenter controls
          </span>
          <label className="text-sm font-semibold text-white/70">
            Speed
            <input
              type="range"
              min={0.4}
              max={3}
              step={0.2}
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              className="ml-3 w-44 align-middle"
            />
          </label>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm font-black text-cyan-200">
            {speed.toFixed(1)}x
          </span>
        </div>
      </div>

      <main ref={scrollRef} className="h-[calc(100vh-140px)] overflow-y-auto px-4 py-12 sm:px-8">
        <div className="mx-auto max-w-[1180px] space-y-16 pb-20">
          {scriptBlocks.length ? (
            scriptBlocks.map(({ pupil, levelLabel, paragraphs }) => (
              <section key={pupil.id} className="rounded-[36px] border border-cyan-400/18 bg-white/5 p-10 shadow-[0_30px_90px_-50px_rgba(0,207,255,.35)]">
                <div className="mb-8 flex items-center gap-4">
                  <span className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-cyan-400 to-pink-500 text-2xl font-black text-black">
                    {pupil.firstName.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-black uppercase tracking-[0.22em] text-cyan-300">{levelLabel}</p>
                    <h2 className="nr-display text-4xl font-black text-white">{pupil.firstName}</h2>
                  </div>
                </div>
                <div className="space-y-8">
                  {paragraphs.length ? (
                    paragraphs.map((paragraph, index) => (
                      <p key={`${pupil.id}-${index}`} className="text-[2.3rem] font-semibold leading-[1.45] text-white">
                        {paragraph}
                      </p>
                    ))
                  ) : (
                    <p className="text-3xl font-semibold text-white/55">
                      No teleprompter text has been saved for this approved story yet.
                    </p>
                  )}
                </div>
              </section>
            ))
          ) : (
            <section className="rounded-[36px] border border-dashed border-white/15 bg-white/5 p-12 text-center">
              <p className="text-sm font-black uppercase tracking-[0.24em] text-cyan-300">No approved scripts</p>
              <h2 className="mt-4 text-5xl font-black text-white">Approve a report to use the teleprompter</h2>
              <p className="mx-auto mt-4 max-w-3xl text-2xl leading-relaxed text-white/60">
                Once a story is approved in the Newsround dashboard, it will appear here in presenter view automatically.
              </p>
            </section>
          )}
        </div>
      </main>
      <div className="sticky bottom-0 z-20 border-t-2 border-pink-500/60 bg-black/95 py-2">
        <div className="inline-block whitespace-nowrap animate-[ticker_34s_linear_infinite]">
          {scriptBlocks.length ? (
            scriptBlocks.map(({ pupil }) => (
              <span key={pupil.id} className="nr-display mx-8 text-sm uppercase tracking-[0.22em] text-pink-100">
                Live from {schoolName} · {pupil.firstName} presenting
              </span>
            ))
          ) : (
            <span className="nr-display mx-8 text-sm uppercase tracking-[0.22em] text-pink-100">
              No approved scripts ready for teleprompter
            </span>
          )}
        </div>
      </div>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Righteous&family=Nunito:wght@400;600;700;800;900&display=swap');
        @keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        .newsround-teleprompter{font-family:"Nunito",sans-serif}
        .newsround-teleprompter .nr-display{font-family:"Righteous",sans-serif}
      `}</style>
    </div>
  );
}
