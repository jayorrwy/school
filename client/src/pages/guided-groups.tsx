import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, LayoutGrid, Plus } from "lucide-react";
import { mapQuickCheckResultsToGroups } from "@shared/group-plan-mapping";
import type { GroupPlanGroupKey } from "@shared/schema";
import type { CreateGroupPlanBody, GroupPlanDetail, PupilRow } from "@shared/routes";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCreateGroupPlan,
  useGroupPlanDetail,
  useGroupPlansList,
  useUpdateGroupPlan,
} from "@/hooks/use-group-plans";
import { usePupilsRoster } from "@/hooks/use-pupils-roster";
import { useQuickCheckResults, useQuickChecksList } from "@/hooks/use-quick-checks";
import { cn } from "@/lib/utils";

const GROUP_KEYS: readonly GroupPlanGroupKey[] = ["support", "core", "challenge"];

const GROUP_STYLES: Record<
  GroupPlanGroupKey,
  {
    panelBg: string;
    border: string;
    headerFill: string;
    badgeText: string;
    chipBg: string;
    chipText: string;
  }
> = {
  support: {
    panelBg: "#FFF1EE",
    border: "#FFAD9F",
    headerFill: "#FF8B76",
    badgeText: "#5C1A0E",
    chipBg: "#FFD5CE",
    chipText: "#7A2315",
  },
  core: {
    panelBg: "#EEF4FF",
    border: "#A5C1FF",
    headerFill: "#7BA7FF",
    badgeText: "#0E2657",
    chipBg: "#D0E2FF",
    chipText: "#1A3A7A",
  },
  challenge: {
    panelBg: "#F0FFF8",
    border: "#86E8C0",
    headerFill: "#3DD68C",
    badgeText: "#0B3D25",
    chipBg: "#C2F5DF",
    chipText: "#145C38",
  },
};

type DraftMember = { pupilId: string; firstName: string };

function defaultLabel(k: GroupPlanGroupKey): string {
  if (k === "support") return "Support";
  if (k === "core") return "Core";
  return "Challenge";
}

function buildBodyFromDraft(args: {
  title: string;
  sourceQuickCheckId: number | null;
  area: string | null;
  groups: { groupKey: GroupPlanGroupKey; activityText: string; members: DraftMember[] }[];
}): CreateGroupPlanBody {
  return {
    title: args.title.trim() || "Today's groups",
    sourceQuickCheckId: args.sourceQuickCheckId,
    area: args.area,
    note: null,
    groups: GROUP_KEYS.map((groupKey, idx) => {
      const g = args.groups.find((x) => x.groupKey === groupKey)!;
      return {
        groupKey,
        sortOrder: idx,
        activityText: g.activityText.trim() || null,
        members: g.members.map((m, i) => ({ pupilId: m.pupilId, sortOrder: i })),
      };
    }),
  };
}

function emptyGroupsFromPupils(pupils: PupilRow[], area: string): {
  groups: { groupKey: GroupPlanGroupKey; activityText: string; members: DraftMember[] }[];
  area: string;
} {
  const active = [...pupils].filter((p) => p.active !== false).sort((a, b) => a.sortOrder - b.sortOrder);
  const members = active.map((p) => ({ pupilId: p.id, firstName: p.firstName }));
  return {
    area: area.trim(),
    groups: [
      { groupKey: "support", activityText: "", members: [] },
      { groupKey: "core", activityText: "", members },
      { groupKey: "challenge", activityText: "", members: [] },
    ],
  };
}

function groupsFromQuickCheck(
  mapped: ReturnType<typeof mapQuickCheckResultsToGroups>,
): { groupKey: GroupPlanGroupKey; activityText: string; members: DraftMember[] }[] {
  const toDraft = (rows: { id: string; firstName: string }[]): DraftMember[] =>
    rows.map((p) => ({ pupilId: p.id, firstName: p.firstName }));
  return [
    { groupKey: "support", activityText: "", members: toDraft(mapped.support) },
    { groupKey: "core", activityText: "", members: toDraft(mapped.core) },
    { groupKey: "challenge", activityText: "", members: toDraft(mapped.challenge) },
  ];
}

function hydrateFromDetail(detail: GroupPlanDetail): {
  groups: { groupKey: GroupPlanGroupKey; activityText: string; members: DraftMember[] }[];
  title: string;
  sourceQuickCheckId: number | null;
  area: string | null;
} {
  return {
    title: detail.title,
    sourceQuickCheckId: detail.sourceQuickCheckId,
    area: detail.area,
    groups: GROUP_KEYS.map((key) => {
      const g = detail.groups.find((x) => x.groupKey === key)!;
      return {
        groupKey: key,
        activityText: g.activityText ?? "",
        members: g.members.map((m) => ({ pupilId: m.pupilId, firstName: m.firstName })),
      };
    }),
  };
}

const easeOut = [0.16, 1, 0.3, 1] as const;

export default function GuidedGroupsPage() {
  const reduceMotion = useReducedMotion();
  const { data: pupilsData, isLoading: pupilsLoading } = usePupilsRoster(false);
  const { data: quickList = [], isLoading: qcListLoading } = useQuickChecksList();
  const { data: plansList = [] } = useGroupPlansList();
  const createPlan = useCreateGroupPlan();
  const updatePlan = useUpdateGroupPlan();

  const [phase, setPhase] = useState<"setup" | "board">("setup");
  const [planId, setPlanId] = useState<number | null>(null);
  const [title, setTitle] = useState("Today's groups");
  const [lessonArea, setLessonArea] = useState("");
  const [sourceQuickCheckId, setSourceQuickCheckId] = useState<number | null>(null);
  const [planArea, setPlanArea] = useState<string | null>(null);
  const [groups, setGroups] = useState<
    { groupKey: GroupPlanGroupKey; activityText: string; members: DraftMember[] }[]
  >(() =>
    GROUP_KEYS.map((k) => ({ groupKey: k, activityText: "", members: [] })),
  );

  const [layoutKey, setLayoutKey] = useState(0);
  const [selectedQcId, setSelectedQcId] = useState<number | null>(null);
  const { data: qcResults, isFetching: resultsFetching } = useQuickCheckResults(
    selectedQcId,
    selectedQcId != null && phase === "setup",
  );

  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [recentOpen, setRecentOpen] = useState(false);
  const [loadPlanId, setLoadPlanId] = useState<number | null>(null);
  const { data: loadedPlan } = useGroupPlanDetail(loadPlanId);

  const recentFive = useMemo(() => quickList.slice(0, 5), [quickList]);

  useEffect(() => {
    if (!loadedPlan || loadPlanId == null) return;
    const h = hydrateFromDetail(loadedPlan);
    setTitle(h.title);
    setSourceQuickCheckId(h.sourceQuickCheckId);
    setPlanArea(h.area);
    setGroups(h.groups);
    setPlanId(loadedPlan.id);
    setPhase("board");
    setLayoutKey((k) => k + 1);
    setLoadPlanId(null);
    setRecentOpen(false);
  }, [loadedPlan, loadPlanId]);

  const movePupil = useCallback((pupilId: string, to: GroupPlanGroupKey) => {
    setGroups((prev) => {
      let moving: DraftMember | null = null;
      const next = prev.map((g) => ({ ...g, members: [...g.members] }));
      for (const g of next) {
        const i = g.members.findIndex((m) => m.pupilId === pupilId);
        if (i >= 0) {
          moving = g.members[i]!;
          g.members.splice(i, 1);
          break;
        }
      }
      if (!moving) return prev;
      const target = next.find((g) => g.groupKey === to);
      if (target) target.members.push(moving);
      return next;
    });
  }, []);

  const setActivity = useCallback((key: GroupPlanGroupKey, text: string) => {
    setGroups((prev) =>
      prev.map((g) => (g.groupKey === key ? { ...g, activityText: text } : g)),
    );
  }, []);

  const buildFreshBoard = () => {
    if (!pupilsData?.length) return;
    const { groups: g, area } = emptyGroupsFromPupils(pupilsData, lessonArea || "Lesson");
    setGroups(g);
    setPlanArea(area || null);
    setTitle(lessonArea.trim() || "Today's groups");
    setSourceQuickCheckId(null);
    setPlanId(null);
    setPhase("board");
    setLayoutKey((k) => k + 1);
  };

  const applyQuickCheckBoard = () => {
    if (!qcResults || selectedQcId == null) return;
    const mapped = mapQuickCheckResultsToGroups(qcResults);
    setGroups(groupsFromQuickCheck(mapped));
    setTitle(qcResults.title || "Today's groups");
    setPlanArea(qcResults.area || null);
    setSourceQuickCheckId(selectedQcId);
    setPlanId(null);
    setPhase("board");
    setLayoutKey((k) => k + 1);
  };

  const openNew = () => {
    setPhase("setup");
    setPlanId(null);
    setSourceQuickCheckId(null);
    setSelectedQcId(null);
    setLessonArea("");
    setTitle("Today's groups");
    setPlanArea(null);
    setGroups(GROUP_KEYS.map((k) => ({ groupKey: k, activityText: "", members: [] })));
    setSaveState("idle");
  };

  const handleSave = async () => {
    const body = buildBodyFromDraft({
      title,
      sourceQuickCheckId,
      area: planArea,
      groups,
    });
    setSaveState("saving");
    try {
      if (planId != null) {
        await updatePlan.mutateAsync({ id: planId, body });
      } else {
        const created = await createPlan.mutateAsync(body);
        setPlanId(created.id);
      }
      setSaveState("saved");
      window.setTimeout(() => setSaveState("idle"), 2000);
    } catch {
      setSaveState("error");
      window.setTimeout(() => setSaveState("idle"), 3000);
    }
  };

  const chipContainerVariants = {
    hidden: {},
    show: {
      transition: {
        staggerChildren: reduceMotion ? 0 : 0.04,
        delayChildren: 0,
      },
    },
  };

  const chipItemVariants = {
    hidden: reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.22, ease: easeOut },
    },
  };

  return (
    <div className="guided-groups min-h-screen flex flex-col bg-[#060912] text-[#374151]">
      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: easeOut }}
        className="shrink-0 border-b border-white/[0.08] bg-[rgba(10,14,28,0.92)] backdrop-blur-md px-5 py-3"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ background: "linear-gradient(135deg,#7c3aed,#db2777)" }}
            >
              <LayoutGrid className="h-5 w-5 text-white" aria-hidden />
            </div>
            <div className="min-w-0">
              <h1 className="text-[22px] font-semibold leading-tight text-white">Guided groups</h1>
              <p className="mt-0.5 max-w-xl text-[13px] leading-snug text-[#9ca3af]">
                Turn today&apos;s assessment into your next teaching steps
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Drawer open={recentOpen} onOpenChange={setRecentOpen}>
              <DrawerTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 border-white/20 bg-white/[0.06] text-[13px] text-white hover:bg-white/10 hover:text-white"
                >
                  Recent plans
                </Button>
              </DrawerTrigger>
              <DrawerContent className="border-slate-200 bg-[#fafafa]">
                <DrawerHeader>
                  <DrawerTitle className="text-[#374151]">Recent plans</DrawerTitle>
                  <DrawerDescription className="text-[13px] text-[#6b7280]">
                    Open a saved plan to continue editing.
                  </DrawerDescription>
                </DrawerHeader>
                <div className="max-h-64 space-y-2 overflow-y-auto px-4 pb-6">
                  {plansList.length === 0 ? (
                    <p className="text-center text-[13px] text-[#9ca3af]">No saved plans yet.</p>
                  ) : (
                    plansList.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 text-left text-[13px] transition hover:-translate-y-px hover:border-slate-300"
                        onClick={() => setLoadPlanId(p.id)}
                      >
                        <span className="font-medium text-[#374151]">{p.title}</span>
                        <span className="text-[#9ca3af]">
                          {p.memberCount} pupil{p.memberCount === 1 ? "" : "s"}
                        </span>
                      </button>
                    ))
                  )}
                </div>
                <DrawerClose className="sr-only">Close</DrawerClose>
              </DrawerContent>
            </Drawer>
            <Button
              type="button"
              className="h-9 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-[13px] font-medium text-white shadow-lg shadow-violet-950/30 hover:from-violet-500 hover:to-fuchsia-500"
              onClick={openNew}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              New plan
            </Button>
            <Link href="/">
              <Button
                type="button"
                variant="ghost"
                className="h-9 text-[13px] text-slate-400 hover:bg-white/[0.08] hover:text-white"
              >
                <ArrowLeft className="mr-1 h-4 w-4" />
                Hub
              </Button>
            </Link>
          </div>
        </div>
        <div className="mx-auto mt-2 h-px max-w-6xl bg-gradient-to-r from-transparent via-white/[0.12] to-transparent" />
      </motion.header>

      <main className="relative mx-auto flex w-full max-w-6xl flex-1 min-h-0 flex-col px-4 pb-24 pt-5">
        <AnimatePresence mode="wait">
          {phase === "setup" ? (
            <motion.div
              key="setup"
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: easeOut }}
              className="mx-auto w-full max-w-[560px] space-y-4"
            >
              <div className="rounded-2xl border border-white/[0.1] bg-white/[0.04] p-5 shadow-xl shadow-black/20 backdrop-blur-sm">
                <p className="mb-4 text-center text-[14px] font-medium text-white/90">
                  How would you like to start?
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/[0.12] bg-white/[0.06] p-4">
                    <p className="mb-2 text-[13px] font-semibold text-white">Use a Quick Check</p>
                    {qcListLoading ? (
                      <div className="guided-groups-skeleton space-y-2 py-2">
                        <div className="guided-groups-skeleton-line h-10 rounded-lg" />
                        <div className="guided-groups-skeleton-line h-10 rounded-lg" />
                      </div>
                    ) : recentFive.length === 0 ? (
                      <p className="py-4 text-center text-[13px] text-[rgba(255,255,255,0.42)]">
                        No Quick Checks yet — start a fresh plan instead.
                      </p>
                    ) : (
                      <>
                        <Select
                          value={selectedQcId != null ? String(selectedQcId) : ""}
                          onValueChange={(v) => setSelectedQcId(v ? Number(v) : null)}
                        >
                          <SelectTrigger className="h-11 border-white/15 bg-white/[0.08] text-[13px] text-white">
                            <SelectValue placeholder="Choose a check…" />
                          </SelectTrigger>
                          <SelectContent>
                            {recentFive.map((q) => (
                              <SelectItem key={q.id} value={String(q.id)} className="text-[13px]">
                                {q.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {selectedQcId != null && resultsFetching && (
                          <BoardSkeleton className="mt-3 scale-[0.85] opacity-90" />
                        )}
                        <Button
                          type="button"
                          className="mt-3 h-11 w-full bg-white/[0.12] text-[13px] text-white hover:bg-white/[0.18]"
                          disabled={selectedQcId == null || resultsFetching || !qcResults}
                          onClick={applyQuickCheckBoard}
                        >
                          Use results
                        </Button>
                      </>
                    )}
                  </div>
                  <div className="rounded-2xl border border-white/[0.12] bg-white/[0.06] p-4">
                    <p className="mb-2 text-[13px] font-semibold text-white">Start fresh</p>
                    <Input
                      value={lessonArea}
                      onChange={(e) => setLessonArea(e.target.value)}
                      placeholder="Lesson area or title"
                      className="h-11 border-white/15 bg-white/[0.08] text-[13px] text-white placeholder:text-white/40"
                    />
                    <Button
                      type="button"
                      className="mt-3 h-11 w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-[13px] text-white hover:from-emerald-500 hover:to-teal-500"
                      disabled={pupilsLoading || !pupilsData?.length}
                      onClick={buildFreshBoard}
                    >
                      Build groups
                    </Button>
                    {!pupilsLoading && (!pupilsData || pupilsData.length === 0) ? (
                      <p className="mt-2 text-[12px] text-amber-200/80">
                        Add pupils in Class list first.
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`board-${layoutKey}`}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: easeOut, delay: reduceMotion ? 0 : 0.08 }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 min-[900px]:grid-cols-3">
                {GROUP_KEYS.map((key) => {
                  const st = GROUP_STYLES[key];
                  const g = groups.find((x) => x.groupKey === key)!;
                  return (
                    <motion.section
                      key={key}
                      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        ease: easeOut,
                        delay: reduceMotion ? 0 : GROUP_KEYS.indexOf(key) * 0.08,
                      }}
                      className="flex min-h-[280px] min-w-0 flex-col overflow-hidden rounded-2xl border-2 shadow-lg"
                      style={{
                        backgroundColor: st.panelBg,
                        borderColor: st.border,
                        borderRadius: 16,
                      }}
                    >
                      <div
                        className="flex shrink-0 items-center justify-between px-3 py-2.5"
                        style={{ backgroundColor: st.headerFill }}
                      >
                        <span className="text-[15px] font-bold text-white">{defaultLabel(key)}</span>
                        <span
                          className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold"
                          style={{ color: st.badgeText }}
                        >
                          {g.members.length}
                        </span>
                      </div>
                      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
                        {g.members.length === 0 ? (
                          <div
                            className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed px-3 py-6 text-center text-[13px]"
                            style={{
                              borderColor: `${st.badgeText}33`,
                              color: "rgba(0,0,0,0.35)",
                            }}
                          >
                            No pupils in this group yet.
                          </div>
                        ) : (
                          <motion.ul
                            className="flex flex-col gap-2"
                            variants={chipContainerVariants}
                            initial="hidden"
                            animate="show"
                          >
                            <AnimatePresence mode="popLayout" initial={false}>
                              {g.members.map((m) => (
                                <motion.li
                                  key={m.pupilId}
                                  layout
                                  variants={chipItemVariants}
                                  initial="hidden"
                                  animate="show"
                                  exit={
                                    reduceMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, scale: 0.92, transition: { duration: 0.16, ease: "easeOut" } }
                                  }
                                  whileHover={
                                    reduceMotion ? undefined : { y: -1, transition: { duration: 0.12, ease: "easeOut" } }
                                  }
                                  className="flex items-center gap-2 rounded-full border px-3 py-2 shadow-sm"
                                  style={{
                                    backgroundColor: st.chipBg,
                                    color: st.chipText,
                                    borderColor: `${st.border}99`,
                                  }}
                                >
                                  <Link
                                    href={`/pupils/${encodeURIComponent(m.pupilId)}`}
                                    className="min-w-0 flex-1 truncate text-[13px] font-medium hover:underline"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {m.firstName}
                                  </Link>
                                  <Select
                                    value={key}
                                    onValueChange={(v) =>
                                      movePupil(m.pupilId, v as GroupPlanGroupKey)
                                    }
                                  >
                                    <SelectTrigger className="h-8 w-[110px] shrink-0 border-0 bg-white/50 text-[12px]">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="support">Support</SelectItem>
                                      <SelectItem value="core">Core</SelectItem>
                                      <SelectItem value="challenge">Challenge</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </motion.li>
                              ))}
                            </AnimatePresence>
                          </motion.ul>
                        )}
                      </div>
                      <div className="shrink-0 border-t border-black/[0.06] px-3 py-2" style={{ borderColor: `${st.border}55` }}>
                        <textarea
                          value={g.activityText}
                          onChange={(e) => setActivity(key, e.target.value)}
                          placeholder="What is this group doing?"
                          rows={3}
                          className="w-full resize-none rounded-xl border-0 bg-white/45 px-3 py-2 text-[14px] leading-[1.6] text-[#374151] placeholder:text-[#9ca3af] focus:bg-white/65 focus:outline-none focus:ring-2 focus:ring-black/[0.06]"
                        />
                        <p className="mt-1.5 text-[12px] text-black/40">{g.members.length} pupils</p>
                      </div>
                    </motion.section>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {phase === "board" ? (
        <div
          className="fixed bottom-0 left-0 right-0 z-40 flex h-14 items-center border-t border-black/[0.08] px-4 backdrop-blur-md"
          style={{ background: "rgba(255,255,255,0.85)" }}
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Today's groups"
              className="min-w-0 flex-1 border-0 bg-transparent text-[14px] font-medium text-[#374151] placeholder:text-[#9ca3af] focus:outline-none"
            />
            <Button
              type="button"
              disabled={saveState === "saving"}
              className="h-10 shrink-0 bg-gradient-to-r from-violet-600 to-indigo-600 text-[13px] font-medium text-white hover:from-violet-500 hover:to-indigo-500"
              onClick={handleSave}
            >
              {saveState === "saved" ? (
                <span className="flex items-center gap-1.5 text-emerald-700">
                  <Check className="h-4 w-4" />
                  Saved
                </span>
              ) : saveState === "error" ? (
                <span className="text-red-700">Could not save</span>
              ) : (
                "Save plan"
              )}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function BoardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-3 gap-2 rounded-xl border border-white/10 p-2",
        className,
      )}
    >
      {[0, 1, 1, 2].map((h, i) => (
        <div
          key={i}
          className="guided-groups-skeleton flex flex-col gap-2 rounded-lg bg-white/[0.04] p-2"
        >
          <div className="guided-groups-skeleton-line h-6 rounded-md" />
          {[...Array(h + 1)].map((_, j) => (
            <div key={j} className="guided-groups-skeleton-line h-8 rounded-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
