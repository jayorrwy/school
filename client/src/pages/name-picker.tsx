import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Home, RotateCcw, X, Plus, Shuffle } from "lucide-react";
import confetti from "canvas-confetti";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";

// ─── Colour palettes for name cards ──────────────────────────────────────────

const PALETTES = [
  { gradient: "from-rose-500 to-pink-600",    glow: "rgba(244,63,94,0.5)",   light: "rgba(244,63,94,0.15)"  },
  { gradient: "from-sky-500 to-cyan-500",      glow: "rgba(14,165,233,0.5)",  light: "rgba(14,165,233,0.15)" },
  { gradient: "from-amber-400 to-orange-500",  glow: "rgba(245,158,11,0.5)",  light: "rgba(245,158,11,0.15)" },
  { gradient: "from-violet-500 to-purple-600", glow: "rgba(139,92,246,0.5)",  light: "rgba(139,92,246,0.15)" },
  { gradient: "from-emerald-500 to-teal-500",  glow: "rgba(16,185,129,0.5)",  light: "rgba(16,185,129,0.15)" },
  { gradient: "from-fuchsia-500 to-rose-500",  glow: "rgba(217,70,239,0.5)",  light: "rgba(217,70,239,0.15)" },
  { gradient: "from-indigo-500 to-blue-600",   glow: "rgba(99,102,241,0.5)",  light: "rgba(99,102,241,0.15)" },
  { gradient: "from-lime-400 to-green-500",    glow: "rgba(163,230,53,0.5)",  light: "rgba(163,230,53,0.15)" },
  { gradient: "from-red-500 to-orange-500",    glow: "rgba(239,68,68,0.5)",   light: "rgba(239,68,68,0.15)"  },
  { gradient: "from-teal-400 to-cyan-600",     glow: "rgba(20,184,166,0.5)",  light: "rgba(20,184,166,0.15)" },
];

type PickerState = "idle" | "picking" | "picked";

// ─── Fallback manual list (used if no roster) ─────────────────────────────────

const FALLBACK_NAMES: string[] = [];

export default function NamePicker() {
  const [, setLocation] = useLocation();
  const { data: pupils, isLoading } = usePupilsRoster();

  // Resolve names from roster or manual entry
  const rosterNames: string[] = pupils?.map((p) => p.firstName) ?? [];
  const hasRoster = rosterNames.length > 0;

  const [manualInput, setManualInput] = useState("");
  const [manualNames, setManualNames] = useState<string[]>(FALLBACK_NAMES);

  const allNames = hasRoster ? rosterNames : manualNames;

  // Pool = names not yet removed this session
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const pool = allNames.filter((n) => !removed.has(n));

  const [pickerState, setPickerState] = useState<PickerState>("idle");
  const [pickedName, setPickedName] = useState<string | null>(null);
  const [shuffleKeys, setShuffleKeys] = useState<Record<string, number>>({});

  // Assign stable palette per name
  const paletteMap = Object.fromEntries(
    allNames.map((n, i) => [n, PALETTES[i % PALETTES.length]])
  );

  function pick() {
    if (pool.length === 0) return;
    setPickerState("picking");

    // Stagger-shuffle animation, then resolve
    const newKeys: Record<string, number> = {};
    allNames.forEach((n) => { newKeys[n] = Math.random(); });
    setShuffleKeys(newKeys);

    setTimeout(() => {
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      setPickedName(chosen);
      setPickerState("picked");
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.45 },
        colors: ["#f43f5e","#10b981","#6366f1","#f59e0b","#ec4899","#3b82f6"],
      });
    }, 900);
  }

  function removeFromPool(name: string) {
    setRemoved((prev) => new Set([...Array.from(prev), name]));
    setPickerState("idle");
    setPickedName(null);
  }

  function resetPool() {
    setRemoved(new Set());
    setPickerState("idle");
    setPickedName(null);
  }

  function addManualName() {
    const n = manualInput.trim();
    if (!n || manualNames.includes(n)) return;
    setManualNames((prev) => [...prev, n]);
    setManualInput("");
  }

  const isPicking = pickerState === "picking";
  const isPicked = pickerState === "picked";

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{ background: "linear-gradient(135deg, #042f2e 0%, #065f46 40%, #0c4a6e 100%)" }}
    >
      {/* Animated blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-[-15%] left-[-10%] w-[600px] h-[600px] rounded-full blur-3xl"
          style={{ background: "rgba(16,185,129,0.2)" }}
          animate={{ x: [0, 70, 0], y: [0, 50, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-[-15%] right-[-8%] w-[700px] h-[700px] rounded-full blur-3xl"
          style={{ background: "rgba(14,165,233,0.15)" }}
          animate={{ x: [0, -60, 0], y: [0, -50, 0], scale: [1, 1.2, 1] }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut", delay: 5 }}
        />
        <motion.div
          className="absolute top-[45%] left-[55%] w-[400px] h-[400px] rounded-full blur-3xl"
          style={{ background: "rgba(20,184,166,0.12)" }}
          animate={{ x: [0, -60, 0], y: [0, 60, 0], scale: [1, 1.3, 1] }}
          transition={{ duration: 28, repeat: Infinity, ease: "easeInOut", delay: 10 }}
        />
      </div>

      {/* Header */}
      <header
        className="relative z-20 flex items-center gap-3 px-5 py-3 flex-shrink-0"
        style={{ backdropFilter: "blur(16px)", background: "rgba(0,0,0,0.25)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}
      >
        <button
          type="button"
          onClick={() => setLocation("/")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-all text-sm font-bold"
        >
          <Home size={14} /> Hub
        </button>
        <span
          className="font-black text-xl text-white flex-1"
          style={{ fontFamily: "var(--font-display)", textShadow: "0 0 20px rgba(16,185,129,0.6)" }}
        >
          🎲 Name Picker
        </span>

        <div className="flex items-center gap-2">
          {removed.size > 0 && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.95 }}
              onClick={resetPool}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black text-white/70 hover:text-white border border-white/15 hover:bg-white/10 transition-all"
            >
              <RotateCcw size={12} />
              Reset pool ({removed.size} removed)
            </motion.button>
          )}
          <span className="text-xs text-white/40 font-bold">
            {pool.length} / {allNames.length} in pool
          </span>
        </div>
      </header>

      <div className="flex-1 flex flex-col overflow-hidden relative z-10">

        {/* ── Stage / picked name ─────────────────────────────────────── */}
        <div className="flex-shrink-0 flex items-center justify-center pt-6 pb-4">
          <div className="relative flex flex-col items-center gap-4">

            {/* Stage orb */}
            <div
              className="relative flex items-center justify-center rounded-full"
              style={{
                width: 240,
                height: 240,
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                backdropFilter: "blur(16px)",
              }}
            >
              {/* Glow ring */}
              <AnimatePresence>
                {isPicked && pickedName && (
                  <motion.div
                    className="absolute inset-0 rounded-full"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: [0.5, 1, 0.5], scale: [1, 1.06, 1] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 2, repeat: Infinity }}
                    style={{
                      boxShadow: `0 0 60px 20px ${paletteMap[pickedName]?.glow ?? "rgba(16,185,129,0.5)"}`,
                    }}
                  />
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait">
                {isPicked && pickedName ? (
                  <motion.div
                    key={pickedName}
                    initial={{ scale: 0.3, opacity: 0, rotate: -10 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 280, damping: 18 }}
                    className="text-center px-4"
                  >
                    <div
                      className={`text-4xl font-black bg-gradient-to-r ${paletteMap[pickedName]?.gradient ?? "from-emerald-400 to-teal-500"} bg-clip-text text-transparent leading-tight`}
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {pickedName}
                    </div>
                  </motion.div>
                ) : isPicking ? (
                  <motion.div
                    key="picking"
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 0.8, ease: "linear", repeat: Infinity }}
                  >
                    <Shuffle size={48} className="text-white/40" />
                  </motion.div>
                ) : (
                  <motion.div key="idle" className="text-center">
                    <div className="text-5xl mb-1">🎲</div>
                    <div className="text-white/30 text-xs font-bold">Ready</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Pick / again button */}
            <div className="flex gap-3 items-center">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={pick}
                disabled={isPicking || pool.length === 0}
                className="px-8 py-3 rounded-2xl font-black text-lg text-white disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, #10b981, #0891b2)",
                  boxShadow: "0 8px 32px rgba(16,185,129,0.4)",
                }}
              >
                {isPicked ? "Pick Again" : pool.length === 0 ? "Pool Empty" : "Pick!"}
              </motion.button>

              {isPicked && pickedName && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => removeFromPool(pickedName)}
                  className="flex items-center gap-1.5 px-4 py-3 rounded-2xl font-bold text-sm text-white/70 hover:text-white border border-white/15 hover:bg-white/10 transition-all"
                >
                  <X size={14} />
                  Remove from pool
                </motion.button>
              )}
            </div>
          </div>
        </div>

        {/* ── Name grid ───────────────────────────────────────────────── */}
        <div className="flex-1 overflow-auto px-6 pb-6">

          {/* Manual entry (if no roster) */}
          {!hasRoster && !isLoading && (
            <div className="mb-4">
              <div
                className="flex items-center gap-2 p-1 rounded-2xl mb-2"
                style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}
              >
                <input
                  type="text"
                  placeholder="Add a name and press Enter…"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addManualName()}
                  className="flex-1 bg-transparent text-white placeholder-white/30 text-sm font-bold px-4 py-2 outline-none"
                />
                <button
                  type="button"
                  onClick={addManualName}
                  className="px-3 py-2 rounded-xl text-white font-black text-sm"
                  style={{ background: "linear-gradient(135deg, #10b981, #0891b2)" }}
                >
                  <Plus size={16} />
                </button>
              </div>
              <p className="text-xs text-white/30 text-center">
                No class roster found. Add names manually, or set up your class at{" "}
                <button type="button" onClick={() => setLocation("/class-setup")} className="text-emerald-400 hover:underline">
                  Class Setup
                </button>
                .
              </p>
            </div>
          )}

          {/* Grid */}
          <motion.div
            className="grid gap-3"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))" }}
          >
            {allNames.map((name, i) => {
              const pal = paletteMap[name];
              const isRemoved = removed.has(name);
              const isChosen = pickedName === name && isPicked;

              return (
                <motion.div
                  key={name}
                  initial={{ opacity: 0, y: 16, scale: 0.95 }}
                  animate={
                    isPicking
                      ? {
                          opacity: isRemoved ? 0.2 : 1,
                          rotate: isRemoved ? 0 : [0, (Math.random() - 0.5) * 12, 0],
                          scale: isRemoved ? 0.95 : [1, 1.05, 1],
                          y: isRemoved ? 0 : [0, -8, 0],
                        }
                      : {
                          opacity: isRemoved ? 0.25 : isChosen ? 1 : isPicked ? 0.55 : 1,
                          scale: isChosen ? 1.04 : 1,
                          y: 0,
                          rotate: 0,
                        }
                  }
                  transition={
                    isPicking
                      ? { duration: 0.7, delay: (i % 8) * 0.07, ease: "easeInOut" }
                      : { type: "spring", stiffness: 300, damping: 22, delay: i * 0.03 }
                  }
                  className="relative rounded-2xl p-3 text-center overflow-hidden"
                  style={{
                    background: isRemoved ? "rgba(255,255,255,0.03)" : isChosen ? pal.light : "rgba(255,255,255,0.07)",
                    border: isChosen
                      ? `2px solid ${pal.glow.replace("0.5", "0.8")}`
                      : "1px solid rgba(255,255,255,0.1)",
                    backdropFilter: "blur(8px)",
                    boxShadow: isChosen ? `0 8px 32px ${pal.glow}` : "none",
                  }}
                >
                  {/* Gradient corner accent */}
                  {!isRemoved && (
                    <div
                      className={`absolute top-0 right-0 w-12 h-12 rounded-bl-3xl bg-gradient-to-br ${pal.gradient} opacity-20`}
                    />
                  )}

                  <span
                    className={[
                      "relative z-10 font-black text-sm leading-tight block",
                      isRemoved
                        ? "text-white/20 line-through"
                        : isChosen
                        ? `bg-gradient-to-r ${pal.gradient} bg-clip-text text-transparent`
                        : "text-white/80",
                    ].join(" ")}
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {name}
                  </span>
                </motion.div>
              );
            })}
          </motion.div>

          {allNames.length === 0 && (
            <div className="text-center py-12 text-white/30">
              <div className="text-4xl mb-3">👆</div>
              <p className="text-sm font-bold">Add names above to get started</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
