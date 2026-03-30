import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpenCheck,
  FlaskConical,
  MapPinned,
  MonitorPlay,
  Target,
  TabletSmartphone,
  Users,
  Waves,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";
import {
  buildInquirySummary,
  fetchInquiryArtifact,
  fetchInquiryResponses,
  fetchInquirySession,
  type InquiryArtifactRecord,
  type InquiryResponseRecord,
  type InquirySessionRecord,
  type InquiryStepResponse,
  type InquiryTemplateRecord,
} from "./store";
import { SessionBadge, StepPill, formatDateTime, initials, nowIso, previewText, templateTone } from "./layout";

export type InquiryTheme = {
  accent: string;
  accentSoft: string;
  bg: string;
  orbA: string;
  orbB: string;
  border: string;
  text: string;
};

export const THEMES: Record<InquiryTemplateRecord["subject"], InquiryTheme> = {
  science: {
    accent: "#0ea5e9",
    accentSoft: "rgba(14,165,233,0.15)",
    bg: "linear-gradient(180deg, #f4f8ff 0%, #eef7ff 45%, #f8fbff 100%)",
    orbA: "rgba(14,165,233,0.18)",
    orbB: "rgba(16,185,129,0.13)",
    border: "rgba(148,163,184,0.22)",
    text: "#0f172a",
  },
  "social-studies": {
    accent: "#8b5cf6",
    accentSoft: "rgba(139,92,246,0.16)",
    bg: "linear-gradient(180deg, #fbf8ff 0%, #f3efff 44%, #f9f8ff 100%)",
    orbA: "rgba(139,92,246,0.16)",
    orbB: "rgba(245,158,11,0.12)",
    border: "rgba(148,163,184,0.22)",
    text: "#111827",
  },
  both: {
    accent: "#14b8a6",
    accentSoft: "rgba(20,184,166,0.15)",
    bg: "linear-gradient(180deg, #f5fbfb 0%, #effaf8 45%, #f9fcfb 100%)",
    orbA: "rgba(20,184,166,0.15)",
    orbB: "rgba(59,130,246,0.12)",
    border: "rgba(148,163,184,0.22)",
    text: "#0f172a",
  },
};

export function toTheme(subject: InquiryTemplateRecord["subject"]): InquiryTheme {
  return THEMES[subject];
}

export function subjectIcon(subject: InquiryTemplateRecord["subject"]) {
  return subject === "science" ? FlaskConical : subject === "social-studies" ? MapPinned : BookOpenCheck;
}

export function iconForSubject(subject: InquiryTemplateRecord["subject"]) {
  const Icon = subjectIcon(subject);
  return <Icon className="h-4 w-4" />;
}

export function InquiryShell({
  theme,
  title,
  subtitle,
  right,
  children,
}: {
  theme: InquiryTheme;
  title: string;
  subtitle: string;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="inquiry-shell relative h-[100svh] overflow-hidden text-slate-950" style={{ background: theme.bg, color: theme.text }}>
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-12rem] top-[-10rem] h-[30rem] w-[30rem] rounded-full blur-[120px]" style={{ background: theme.orbA }} />
        <div className="absolute right-[-10rem] top-[-6rem] h-[26rem] w-[26rem] rounded-full blur-[120px]" style={{ background: theme.orbB }} />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(15,23,42,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.35) 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />
      </div>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,800&family=Inter:wght@400;500;600;700;800;900&display=swap');
        .inquiry-shell { font-family: "Inter", sans-serif; }
        .inquiry-shell .inquiry-display { font-family: "Fraunces", serif; }
        .inquiry-pupil-shell { font-family: "Inter", sans-serif; }
        .inquiry-pupil-shell .inquiry-display { font-family: "Fraunces", serif; }
      `}</style>
      <div className="relative z-10 flex h-full min-h-0 flex-col px-4 py-4 sm:px-5 lg:px-6">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-4 rounded-[30px] border border-white/70 bg-white/78 px-5 py-4 shadow-[0_22px_70px_rgba(15,23,42,0.08)] backdrop-blur-xl">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-950 px-3 py-1 text-[10px] font-black uppercase tracking-[0.28em] text-white">Inquiry Studio</span>
              <SessionBadge>{title}</SessionBadge>
            </div>
            <h1 className="inquiry-display text-[2.1rem] leading-none tracking-[-0.04em] sm:text-[2.5rem]">{title}</h1>
            <p className="mt-2 max-w-3xl text-sm font-medium text-slate-600">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">{right}</div>
        </header>
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

export function InquiryPupilShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="inquiry-pupil-shell relative h-[100svh] overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_30%),radial-gradient(circle_at_top_right,rgba(168,85,247,0.12),transparent_28%),linear-gradient(180deg,#f7f9ff_0%,#eef4ff_40%,#f9fcfb_100%)]">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-[-8rem] top-[-5rem] h-[22rem] w-[22rem] rounded-full bg-cyan-400/15 blur-[120px]" />
        <div className="absolute right-[-8rem] top-[-3rem] h-[18rem] w-[18rem] rounded-full bg-violet-400/15 blur-[120px]" />
      </div>
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

export function Metric({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint?: string;
  accent: string;
}) {
  return (
    <div className="rounded-[22px] border border-white/70 bg-white/82 px-4 py-3 shadow-[0_12px_34px_rgba(15,23,42,0.06)]">
      <p className="text-[10px] font-black uppercase tracking-[0.28em] text-slate-500">{label}</p>
      <div className="mt-2 flex items-end justify-between gap-2">
        <p className="inquiry-display text-2xl leading-none" style={{ color: accent }}>
          {value}
        </p>
        {hint ? <p className="text-[11px] font-semibold text-slate-500">{hint}</p> : null}
      </div>
    </div>
  );
}

export function StepRail({
  steps,
  currentStepKey,
  accent,
}: {
  steps: InquiryTemplateRecord["steps"];
  currentStepKey: string;
  accent: string;
}) {
  return (
    <div className="grid gap-2">
      {steps.map((step, index) => {
        const active = step.key === currentStepKey;
        return (
          <div
            key={step.key}
            className={`rounded-2xl border px-4 py-3 transition ${
              active ? "bg-slate-950 text-white shadow-[0_16px_30px_rgba(15,23,42,0.18)]" : "bg-white/75 text-slate-600"
            }`}
            style={{ borderColor: active ? accent : "rgba(148,163,184,0.18)" }}
          >
            <div className="flex items-center gap-3">
              <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${active ? "bg-white text-slate-950" : "bg-slate-100 text-slate-600"}`}>
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-black">{step.label}</p>
                <p className={`text-xs ${active ? "text-white/70" : "text-slate-500"}`}>{previewText(step.prompt, 62)}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ResponseChip({
  name,
  step,
  text,
  time,
  accent,
}: {
  name: string;
  step: string;
  text: string;
  time: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-white/70 bg-white/85 px-3 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-black text-white" style={{ background: accent }}>
            {initials(name)}
          </span>
          <div>
            <p className="text-sm font-black leading-tight text-slate-900">{name}</p>
            <p className="text-[11px] font-semibold text-slate-500">{step}</p>
          </div>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">{time}</span>
      </div>
      <p className="mt-2 text-sm leading-6 text-slate-700">{previewText(text, 96)}</p>
    </div>
  );
}

export function StoryLine({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="rounded-[20px] border border-white/70 bg-white/84 px-4 py-3">
      <p className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm leading-6 text-slate-700">{value || "—"}</p>
      <div className="mt-3 h-1.5 rounded-full bg-slate-100">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, value.trim().length * 3)}%`, background: accent }} />
      </div>
    </div>
  );
}

export function LoadingPanel({ accent, label }: { accent: string; label: string }) {
  return (
    <div className="flex h-full items-center justify-center rounded-[28px] border border-white/70 bg-white/80 text-center shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
      <div>
        <div className="mx-auto mb-3 h-12 w-12 animate-pulse rounded-full" style={{ background: accent, opacity: 0.18 }} />
        <p className="text-sm font-semibold text-slate-500">{label}</p>
      </div>
    </div>
  );
}

export function useInquiryData(sessionId: string) {
  const sessionQuery = useQuery({
    queryKey: ["inquiry-session", sessionId],
    queryFn: () => fetchInquirySession(sessionId),
    enabled: !!sessionId,
    refetchInterval: 2_500,
  });
  const responsesQuery = useQuery({
    queryKey: ["inquiry-responses", sessionId],
    queryFn: () => fetchInquiryResponses(sessionId),
    enabled: !!sessionId,
    refetchInterval: 2_000,
  });
  const artifactQuery = useQuery({
    queryKey: ["inquiry-artifact", sessionId],
    queryFn: () => fetchInquiryArtifact(sessionId),
    enabled: !!sessionId,
    refetchInterval: 3_000,
  });

  return {
    session: sessionQuery.data ?? null,
    responses: responsesQuery.data ?? [],
    artifact: artifactQuery.data ?? null,
    isLoading: sessionQuery.isLoading || responsesQuery.isLoading,
    refetch: async () => {
      await Promise.all([sessionQuery.refetch(), responsesQuery.refetch(), artifactQuery.refetch()]);
    },
  };
}

export function buildSummaryArtifact(session: InquirySessionRecord, responses: InquiryResponseRecord[]): InquiryArtifactRecord {
  const summary = buildInquirySummary(session, responses);
  const highlights = responses
    .flatMap((record) => Object.values(record.responses))
    .map((response) => response.value.trim())
    .filter(Boolean)
    .slice(0, 3);
  return {
    sessionId: session.sessionId,
    updatedAt: nowIso(),
    teacherHighlights: highlights,
    classConclusion: session.bigQuestion || session.title,
    summary,
    highlightedResponseIds: responses.slice(0, 3).map((record) => record.pupilId),
  };
}

export function makeStepResponse(stepKey: string, label: string, value: string, choice?: string): InquiryStepResponse {
  return {
    stepKey,
    stepLabel: label,
    value,
    choice,
    updatedAt: nowIso(),
    submittedAt: nowIso(),
  };
}
