import { useState } from "react";
import { Link } from "wouter";
import { QuickCheckSetup } from "@/modules/quick-check/QuickCheckSetup";
import { QuickCheckActivity } from "@/modules/quick-check/QuickCheckActivity";
import { QuickCheckResults } from "@/modules/quick-check/QuickCheckResults";

type Phase = "setup" | "activity" | "results";

export default function QuickCheckPage() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [checkId, setCheckId] = useState<number | null>(null);
  const [setupNonce, setSetupNonce] = useState(0);

  if (phase === "results" && checkId != null) {
    return (
      <QuickCheckResults
        checkId={checkId}
        onBackToActivity={() => setPhase("activity")}
        onNewCheck={() => {
          setCheckId(null);
          setPhase("setup");
          setSetupNonce((n) => n + 1);
        }}
        onSwitchCheck={(id, view) => {
          setCheckId(id);
          setPhase(view);
        }}
      />
    );
  }

  if (phase === "activity" && checkId != null) {
    return (
      <QuickCheckActivity
        checkId={checkId}
        onFinish={() => setPhase("results")}
        onBack={() => {
          setCheckId(null);
          setPhase("setup");
          setSetupNonce((n) => n + 1);
        }}
      />
    );
  }

  return (
    <div className="relative h-dvh overflow-hidden">
      <Link
        href="/"
        className="absolute left-4 top-4 z-10 rounded-lg bg-slate-900/80 px-4 py-2 text-sm font-semibold text-amber-400 hover:bg-slate-800 md:left-8 md:top-8"
      >
        Back to hub
      </Link>
      <QuickCheckSetup
        key={setupNonce}
        onCreated={(id) => {
          setCheckId(id);
          setPhase("activity");
        }}
        onOpenResults={(id) => {
          setCheckId(id);
          setPhase("results");
        }}
      />
    </div>
  );
}
