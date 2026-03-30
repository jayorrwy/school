import { useCallback, useId, useState } from "react";
import { motion } from "framer-motion";
import { KeyRound, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TEACHER_GATE_PIN, TEACHER_ROSTER, type TeacherProfile } from "./config";

type Props = {
  onComplete: (teacher: TeacherProfile) => void;
};

export function TeacherGateScreen({ onComplete }: Props) {
  const [selectedId, setSelectedId] = useState<string>(TEACHER_ROSTER[0]?.id ?? "");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pinId = useId();

  const submit = useCallback(() => {
    setError(null);
    const teacher = TEACHER_ROSTER.find((t) => t.id === selectedId);
    if (!teacher) {
      setError("Choose a teacher profile.");
      return;
    }
    if (pin.trim() !== TEACHER_GATE_PIN) {
      setError("That PIN does not match. Try again, or set VITE_TEACHER_GATE_PIN in .env.local.");
      return;
    }
    onComplete(teacher);
  }, [onComplete, pin, selectedId]);

  return (
    <div className="teacher-gate relative min-h-[100svh] overflow-hidden text-white">
      <style>{`
        @import url("https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@9..40,400;9..40,600;9..40,700&family=Fraunces:ital,opsz,wght@9..144,700;9..144,800&display=swap");
        .teacher-gate { font-family: "DM Sans", system-ui, sans-serif; }
        .teacher-gate__display { font-family: "Fraunces", Georgia, serif; }
      `}</style>

      <div className="pointer-events-none absolute inset-0 bg-[#070b14]" aria-hidden />
      <div
        className="pointer-events-none absolute -left-[20%] top-[-30%] h-[70vmin] w-[70vmin] rounded-full blur-[100px]"
        style={{ background: "radial-gradient(circle, rgba(239,68,68,0.45) 0%, transparent 65%)" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-[15%] top-[10%] h-[55vmin] w-[55vmin] rounded-full blur-[90px]"
        style={{ background: "radial-gradient(circle, rgba(34,211,238,0.35) 0%, transparent 65%)" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-[-20%] left-[20%] h-[60vmin] w-[60vmin] rounded-full blur-[110px]"
        style={{ background: "radial-gradient(circle, rgba(34,197,94,0.28) 0%, transparent 65%)" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-[5%] right-[5%] h-[45vmin] w-[45vmin] rounded-full blur-[85px]"
        style={{ background: "radial-gradient(circle, rgba(234,179,8,0.3) 0%, transparent 65%)" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
        aria-hidden
      />

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-lg flex-col justify-center px-5 py-10 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div
            className="absolute -inset-[1px] rounded-[2rem] opacity-90"
            style={{
              background: "linear-gradient(125deg, #ef4444, #f97316, #eab308, #22c55e, #06b6d4, #6366f1, #a855f7, #ec4899)",
              filter: "blur(0.5px)",
            }}
            aria-hidden
          />
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#0c1224]/95 p-8 shadow-[0_40px_100px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-10">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-white/70 ring-1 ring-white/10">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden />
              Staff access
            </div>
            <h1 className="teacher-gate__display mt-3 text-[2.15rem] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[2.5rem]">
              Who is teaching
              <span className="block bg-gradient-to-r from-rose-300 via-amber-200 to-cyan-300 bg-clip-text text-transparent">
                today?
              </span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-300">
              Sign in with your PIN. More staff profiles can be added later — for now this hub is locked to your team.
            </p>

            <div className="mt-8 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="teacher-select" className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  Teacher
                </Label>
                <select
                  id="teacher-select"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="h-12 w-full cursor-pointer rounded-2xl border border-white/15 bg-white/[0.07] px-4 text-[15px] font-semibold text-white outline-none ring-offset-2 ring-offset-[#0c1224] transition hover:bg-white/[0.1] focus-visible:ring-2 focus-visible:ring-cyan-400/80"
                >
                  {TEACHER_ROSTER.map((t) => (
                    <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                      {t.displayName}
                      {t.role === "super" ? " · Lead" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor={pinId} className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  PIN
                </Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-cyan-300/80" aria-hidden />
                  <Input
                    id={pinId}
                    type="password"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void submit();
                    }}
                    placeholder="••••"
                    className="h-12 rounded-2xl border-white/15 bg-white/[0.07] pl-11 text-lg tracking-[0.35em] text-white placeholder:text-white/25 focus-visible:ring-cyan-400/80"
                  />
                </div>
              </div>

              {error ? (
                <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-100" role="alert">
                  {error}
                </p>
              ) : null}

              <Button
                type="button"
                onClick={() => void submit()}
                className="h-12 w-full rounded-2xl bg-gradient-to-r from-fuchsia-500 via-amber-400 to-cyan-400 text-[15px] font-bold text-slate-950 shadow-[0_16px_40px_rgba(34,211,238,0.25)] transition hover:brightness-105 active:scale-[0.99]"
              >
                Enter teaching hub
              </Button>
            </div>
          </div>
        </motion.div>

        <p className="mt-8 text-center text-[11px] font-medium text-slate-500">
          Pupil tools stay separate — this screen is for staff devices only.
        </p>
      </div>
    </div>
  );
}
