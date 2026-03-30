import { apiRequest } from "@/lib/queryClient";

/* ─────────────────────────────────────────────
   Types
───────────────────────────────────────────── */
export type PupilProfile = {
  themeId: string;
  companionId: string;
  updatedAt: string;
};

export type ThemeDef = {
  id: string;
  name: string;
  bg: string;
  orbs: [string, string, string, string];
  accent: string;
  swatch: string;
};

export type CompanionDef = {
  id: string;
  name: string;
};

/* ─────────────────────────────────────────────
   Themes
───────────────────────────────────────────── */
export const THEMES: ThemeDef[] = [
  {
    id: "cosmic",
    name: "Cosmic",
    bg: "#0c0e1a",
    orbs: [
      "rgba(250,204,21,0.18)",
      "rgba(59,130,246,0.18)",
      "rgba(139,92,246,0.18)",
      "rgba(16,185,129,0.15)",
    ],
    accent: "linear-gradient(135deg,#6366f1,#a855f7)",
    swatch: "linear-gradient(135deg,#0c0e1a 40%,#4f46e5 100%)",
  },
  {
    id: "sunset",
    name: "Sunset",
    bg: "#12060a",
    orbs: [
      "rgba(244,63,94,0.22)",
      "rgba(251,146,60,0.22)",
      "rgba(234,179,8,0.18)",
      "rgba(239,68,68,0.14)",
    ],
    accent: "linear-gradient(135deg,#f43f5e,#f97316)",
    swatch: "linear-gradient(135deg,#12060a 40%,#dc2626 100%)",
  },
  {
    id: "forest",
    name: "Forest",
    bg: "#060f0a",
    orbs: [
      "rgba(34,197,94,0.2)",
      "rgba(132,204,22,0.18)",
      "rgba(13,148,136,0.18)",
      "rgba(16,185,129,0.14)",
    ],
    accent: "linear-gradient(135deg,#16a34a,#0d9488)",
    swatch: "linear-gradient(135deg,#060f0a 40%,#15803d 100%)",
  },
  {
    id: "ocean",
    name: "Ocean",
    bg: "#060a12",
    orbs: [
      "rgba(59,130,246,0.22)",
      "rgba(6,182,212,0.2)",
      "rgba(99,102,241,0.18)",
      "rgba(14,165,233,0.15)",
    ],
    accent: "linear-gradient(135deg,#3b82f6,#06b6d4)",
    swatch: "linear-gradient(135deg,#060a12 40%,#1d4ed8 100%)",
  },
  {
    id: "candy",
    name: "Candy",
    bg: "#110814",
    orbs: [
      "rgba(236,72,153,0.22)",
      "rgba(217,70,239,0.2)",
      "rgba(250,204,21,0.18)",
      "rgba(244,63,94,0.14)",
    ],
    accent: "linear-gradient(135deg,#ec4899,#d946ef)",
    swatch: "linear-gradient(135deg,#110814 40%,#be185d 100%)",
  },
  {
    id: "golden",
    name: "Golden",
    bg: "#0f0c04",
    orbs: [
      "rgba(234,179,8,0.25)",
      "rgba(245,158,11,0.2)",
      "rgba(251,146,60,0.18)",
      "rgba(217,119,6,0.15)",
    ],
    accent: "linear-gradient(135deg,#eab308,#f97316)",
    swatch: "linear-gradient(135deg,#0f0c04 40%,#d97706 100%)",
  },
];

export const DEFAULT_THEME = THEMES[0];

export function getTheme(id: string): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? DEFAULT_THEME;
}

/* ─────────────────────────────────────────────
   Companions
───────────────────────────────────────────── */
export const COMPANIONS: CompanionDef[] = [
  { id: "none",   name: "None"  },
  { id: "star",   name: "Starla" },
  { id: "cat",    name: "Pixel"  },
  { id: "robot",  name: "Beep"   },
  { id: "dragon", name: "Ember"  },
  { id: "ghost",  name: "Boo"    },
];

export const DEFAULT_PROFILE: PupilProfile = {
  themeId: "cosmic",
  companionId: "none",
  updatedAt: "",
};

/* ─────────────────────────────────────────────
   API helpers
───────────────────────────────────────────── */
function profileKey(pupilId: string) {
  return encodeURIComponent(`pupil:profile:${pupilId}`);
}

export async function fetchPupilProfile(pupilId: string): Promise<PupilProfile | null> {
  try {
    const res = await fetch(`/api/store/${profileKey(pupilId)}`, { credentials: "include" });
    if (!res.ok) return null;
    const body = await res.json() as { value: PupilProfile };
    return body.value ?? null;
  } catch {
    return null;
  }
}

export async function savePupilProfile(pupilId: string, profile: Omit<PupilProfile, "updatedAt">): Promise<void> {
  await apiRequest("PUT", `/api/store/${profileKey(pupilId)}`, {
    value: { ...profile, updatedAt: new Date().toISOString() },
  });
}
