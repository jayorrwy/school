/**
 * Teacher roster for the hub. Add entries here as you introduce multi-teacher support.
 * The first entry is the primary (super) account for this deployment.
 */
export type TeacherProfile = {
  id: string;
  displayName: string;
  /** Reserved for future permissions (e.g. manage school-wide settings). */
  role: "super" | "teacher";
};

export const TEACHER_ROSTER: TeacherProfile[] = [
  { id: "mr-orr", displayName: "Mr Orr", role: "super" },
];

const envPin = import.meta.env.VITE_TEACHER_GATE_PIN;

/**
 * PIN for the teacher gate (client-side casual lock). Set `VITE_TEACHER_GATE_PIN`
 * in `.env.local` for production; change the fallback only for local dev.
 */
export const TEACHER_GATE_PIN = typeof envPin === "string" && envPin.trim().length > 0 ? envPin.trim() : "8421";

export const TEACHER_GATE_STORAGE_KEY = "hub_teacher_gate_v1";
