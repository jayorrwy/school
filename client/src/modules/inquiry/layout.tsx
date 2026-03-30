import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";

import type { InquiryPresetId, InquiryStageBand } from "./store";

export const PRESET_LABELS: Record<InquiryPresetId, string> = {
  "predict-observe-explain": "Predict / Observe / Explain",
  "claim-evidence-reason": "Claim / Evidence / Reason",
  "map-timeline": "Map / Timeline",
};

export const SUBJECT_LABELS = {
  science: "Science",
  "social-studies": "Social Studies",
  both: "Both",
} as const;

export const STAGE_LABELS: Record<InquiryStageBand, string> = {
  Early: "Early",
  First: "First",
  Second: "Second",
  "Third+": "Third+",
};

export const STAGE_STEMS: Record<InquiryStageBand, string[]> = {
  Early: ["I notice...", "I think...", "I wonder..."],
  First: ["I predict...", "My evidence is...", "I can tell because..."],
  Second: ["My claim is...", "My evidence shows...", "I can conclude..."],
  "Third+": ["The evidence suggests...", "A possible explanation is...", "My conclusion is..."],
};

export function nowIso() {
  return new Date().toISOString();
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function splitList(value: string): string[] {
  return value
    .split(/[\n,]/g)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 18);
}

export function previewText(value: string, length = 72) {
  const clean = value.trim();
  if (clean.length <= length) return clean;
  return `${clean.slice(0, length - 1)}...`;
}

export function initials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

export function buildClassLabel(schoolName: string, classYear: string, academicYear: string) {
  return `${schoolName} - ${classYear} - ${academicYear || "current session"}`;
}

export function templateTone(templateId: InquiryPresetId) {
  switch (templateId) {
    case "predict-observe-explain":
      return {
        accent: "from-sky-500 via-cyan-500 to-emerald-500",
        border: "border-sky-200",
        glow: "shadow-sky-200/30",
      };
    case "claim-evidence-reason":
      return {
        accent: "from-violet-500 via-fuchsia-500 to-pink-500",
        border: "border-violet-200",
        glow: "shadow-violet-200/30",
      };
    default:
      return {
        accent: "from-amber-500 via-orange-500 to-rose-500",
        border: "border-amber-200",
        glow: "shadow-amber-200/30",
      };
  }
}

export function Surface({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-[28px] border border-white/70 bg-white/82 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur ${className}`}>
      {children}
    </div>
  );
}

export function StepPill({
  active,
  children,
  tone = "slate",
}: {
  active: boolean;
  children: ReactNode;
  tone?: "slate" | "science" | "social";
}) {
  const toneClass =
    tone === "science"
      ? active
        ? "bg-sky-500 text-white shadow-sky-200/50"
        : "bg-sky-50 text-sky-800"
      : tone === "social"
        ? active
          ? "bg-violet-500 text-white shadow-violet-200/50"
          : "bg-violet-50 text-violet-800"
        : active
          ? "bg-slate-900 text-white shadow-slate-200/50"
          : "bg-slate-100 text-slate-700";
  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-black ${toneClass}`}>{children}</span>;
}

export function SessionBadge({
  children,
}: {
  children: ReactNode;
}) {
  return <Badge className="rounded-full bg-slate-100 text-slate-700 hover:bg-slate-100">{children}</Badge>;
}

