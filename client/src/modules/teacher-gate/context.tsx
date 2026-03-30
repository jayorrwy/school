import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { TEACHER_GATE_STORAGE_KEY, TEACHER_ROSTER, type TeacherProfile } from "./config";
import { TeacherGateScreen } from "./TeacherGateScreen";

type TeacherGateContextValue = {
  teacher: TeacherProfile;
  signOut: () => void;
};

const TeacherGateContext = createContext<TeacherGateContextValue | null>(null);

function readStoredTeacherId(): string | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(TEACHER_GATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { teacherId?: string };
    return typeof parsed.teacherId === "string" ? parsed.teacherId : null;
  } catch {
    return null;
  }
}

export function TeacherGateProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);

  useEffect(() => {
    const id = readStoredTeacherId();
    if (id) {
      const found = TEACHER_ROSTER.find((t) => t.id === id) ?? null;
      setTeacher(found);
    }
    setHydrated(true);
  }, []);

  const complete = useCallback((next: TeacherProfile) => {
    localStorage.setItem(TEACHER_GATE_STORAGE_KEY, JSON.stringify({ teacherId: next.id, v: 1 }));
    setTeacher(next);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(TEACHER_GATE_STORAGE_KEY);
    setTeacher(null);
  }, []);

  const value = useMemo(() => {
    if (!teacher) return null;
    return { teacher, signOut };
  }, [teacher, signOut]);

  if (!hydrated) {
    return (
      <div
        className="teacher-gate-skeleton min-h-[100svh] w-full"
        style={{
          background:
            "radial-gradient(ellipse 120% 80% at 50% -20%, rgba(99,102,241,0.35), transparent 50%), #0a0f1a",
        }}
      />
    );
  }

  if (!teacher || !value) {
    return <TeacherGateScreen onComplete={complete} />;
  }

  return <TeacherGateContext.Provider value={value}>{children}</TeacherGateContext.Provider>;
}

export function useTeacherGate(): TeacherGateContextValue {
  const ctx = useContext(TeacherGateContext);
  if (!ctx) {
    throw new Error("useTeacherGate must be used within TeacherGateProvider after unlock");
  }
  return ctx;
}
