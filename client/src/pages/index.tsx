import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useLocation } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Check,
  HeartHandshake,
  LogOut,
  School,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  featuredToolKeys,
  getToolSubtitle,
  getToolTitle,
  hubSections,
  hubToolsByKey,
  type HubSectionKey,
  type HubToolMeta,
} from "@/modules/hub/catalog";
import { useHubSettings } from "@/modules/hub-settings/context";
import { useTeacherGate } from "@/modules/teacher-gate/context";
import { useEconomy } from "@/modules/economy/context";
import { QuickAwardOverlay } from "@/modules/economy/QuickAwardOverlay";

interface CivicEvent {
  label: string;
  badge: string;
  type: "holiday" | "inservice" | "termstart" | "termend";
}

type HubSettingsDraft = {
  schoolName: string;
  classYear: string;
  academicYear: string;
};

type HubMainTab = "overview" | HubSectionKey;

const HUB_TAB_ORDER: HubMainTab[] = ["overview", "literacy", "numeracy", "classroom", "dashboards"];

const TAB_META: Record<HubMainTab, { label: string; description: string; color: string; gradient: string }> = {
  overview: {
    label: "All Tools",
    description: "Every teaching tool in one place",
    color: "#6366f1",
    gradient: "linear-gradient(135deg, #6366f1, #8b5cf6)",
  },
  literacy: {
    label: "Literacy",
    description: "Reading, writing, spelling and language",
    color: "#7c3aed",
    gradient: "linear-gradient(135deg, #7c3aed, #c084fc)",
  },
  numeracy: {
    label: "Numeracy",
    description: "Maths, games and speaking tasks",
    color: "#0d9488",
    gradient: "linear-gradient(135deg, #0d9488, #34d399)",
  },
  classroom: {
    label: "Classroom",
    description: "Routines, jobs and daily organisation",
    color: "#d97706",
    gradient: "linear-gradient(135deg, #d97706, #fbbf24)",
  },
  dashboards: {
    label: "Dashboards",
    description: "Check-ins, snapshots and teacher views",
    color: "#db2777",
    gradient: "linear-gradient(135deg, #db2777, #f472b6)",
  },
};

const SECTION_META: Record<HubSectionKey, { emoji: string; tagline: string }> = {
  literacy: { emoji: "📚", tagline: "Words, ideas and expression" },
  numeracy: { emoji: "🧮", tagline: "Numbers, games and thinking" },
  classroom: { emoji: "🏫", tagline: "Organisation and daily flow" },
  dashboards: { emoji: "📊", tagline: "Insight and pupil wellbeing" },
};

function useUKTime() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", ...options }).format(time);
  const timeStr = format({ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const parts = timeStr.split(":");
  const hour = parts[0] ?? "00";
  const minute = parts[1] ?? "00";
  const second = parts[2] ?? "00";
  return {
    hour,
    minute,
    second,
    dateStr: format({ weekday: "long", day: "numeric", month: "long" }),
    isoDate: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(time),
  };
}

function DigitalClock({ hour, minute, second, dateStr }: { hour: string; minute: string; second: string; dateStr: string }) {
  return (
    <div className="hub2-clock">
      <div className="hub2-clock__time">
        <span className="hub2-clock__hm">{hour}:{minute}</span>
        <span className="hub2-clock__sec">{second}</span>
      </div>
      <div className="hub2-clock__date">{dateStr}</div>
    </div>
  );
}

function buildTags(subtitle: string) {
  return subtitle
    .split(/[·•|]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 3);
}

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 280, damping: 24 } },
};

function ToolCard({
  tool,
  title,
  subtitle,
  onActivate,
  onDeactivate,
  onSelect,
  reduced,
}: {
  tool: HubToolMeta;
  title: string;
  subtitle: string;
  onActivate: (key: string) => void;
  onDeactivate: () => void;
  onSelect: (tool: HubToolMeta) => void;
  reduced: boolean;
}) {
  const tags = buildTags(subtitle);
  return (
    <motion.button
      type="button"
      data-testid={`card-${tool.key}`}
      className="hub2-tool-card"
      data-tone={tool.tone}
      variants={reduced ? undefined : itemVariants}
      whileHover={reduced ? undefined : { y: -5, scale: 1.015 }}
      whileTap={reduced ? undefined : { scale: 0.98 }}
      onMouseEnter={() => onActivate(tool.key)}
      onMouseLeave={onDeactivate}
      onFocus={() => onActivate(tool.key)}
      onBlur={onDeactivate}
      onClick={() => onSelect(tool)}
    >
      <div className="hub2-tool-card__top">
        <span className="hub2-tool-card__icon">{tool.icon}</span>
        {tool.badge ? <span className="hub2-tool-card__badge">{tool.badge}</span> : null}
      </div>
      <div className="hub2-tool-card__body">
        <span className="hub2-tool-card__title">{title}</span>
        <span className="hub2-tool-card__desc">{tool.description}</span>
        {tags.length > 0 && (
          <div className="hub2-tool-card__tags">
            {tags.map((t) => <span key={t} className="hub2-tool-card__tag">{t}</span>)}
          </div>
        )}
      </div>
      <div className="hub2-tool-card__footer">
        <span className="hub2-tool-card__open">Open <ArrowRight size={14} /></span>
      </div>
      <div className="hub2-tool-card__bar" />
    </motion.button>
  );
}

function FeaturedCard({
  tool,
  title,
  subtitle,
  index,
  onActivate,
  onDeactivate,
  onSelect,
  reduced,
}: {
  tool: HubToolMeta;
  title: string;
  subtitle: string;
  index: number;
  onActivate: (key: string) => void;
  onDeactivate: () => void;
  onSelect: (tool: HubToolMeta) => void;
  reduced: boolean;
}) {
  return (
    <motion.button
      type="button"
      data-testid={`card-${tool.key}`}
      className="hub2-featured-card"
      data-featured={tool.key}
      data-tone={tool.tone}
      initial={reduced ? false : { opacity: 0, y: 40 }}
      animate={reduced ? undefined : { opacity: 1, y: 0 }}
      transition={reduced ? undefined : { delay: index * 0.1, type: "spring", stiffness: 260, damping: 22 }}
      whileHover={reduced ? undefined : { y: -6, scale: 1.02 }}
      whileTap={reduced ? undefined : { scale: 0.97 }}
      onMouseEnter={() => onActivate(tool.key)}
      onMouseLeave={onDeactivate}
      onFocus={() => onActivate(tool.key)}
      onBlur={onDeactivate}
      onClick={() => onSelect(tool)}
    >
      <div className="hub2-featured-card__shine" aria-hidden="true" />
      <div className="hub2-featured-card__inner">
        <span className="hub2-featured-card__icon">{tool.icon}</span>
        <div className="hub2-featured-card__copy">
          {tool.badge ? <span className="hub2-featured-card__badge">{tool.badge}</span> : null}
          <span className="hub2-featured-card__eyebrow">Featured board</span>
          <span className="hub2-featured-card__title">{title}</span>
          <span className="hub2-featured-card__subtitle">{subtitle}</span>
        </div>
      </div>
      <div className="hub2-featured-card__cta">
        Open now <ArrowRight size={16} />
      </div>
    </motion.button>
  );
}

export default function Index() {
  const [, setLocation] = useLocation();
  const reduced = useReducedMotion() ?? false;
  const { hour, minute, second, dateStr, isoDate } = useUKTime();
  const { schoolName, classYear, academicYear, saveSettings, isSaving } = useHubSettings();
  const { teacher, signOut } = useTeacherGate();
  const { config: econConfig, openOverlay } = useEconomy();
  const quickAwardEnabled = econConfig.enabled && econConfig.integrations.manualQuickAwardEnabled;

  const [gccEvent, setGccEvent] = useState<CivicEvent | null>(null);
  const [selectedToolKey, setSelectedToolKey] = useState("morning-meeting");
  const [previewToolKey, setPreviewToolKey] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<HubMainTab>("overview");
  const [draft, setDraft] = useState<HubSettingsDraft>({ schoolName, classYear, academicYear });
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);

  const hubForCards = useMemo(
    () => ({ schoolName, classYear, academicYear }),
    [schoolName, classYear, academicYear],
  );

  const activeTool = hubToolsByKey[previewToolKey ?? selectedToolKey] ?? hubToolsByKey["morning-meeting"];
  const featuredTools = featuredToolKeys.map((key) => hubToolsByKey[key]);
  const activeTitle = getToolTitle(activeTool, hubForCards);
  const activeSubtitle = getToolSubtitle(activeTool, hubForCards);

  const overviewBoards = useMemo(
    () => hubSections.map((section) => ({
      ...section,
      tools: section.rows.flat().map((key) => hubToolsByKey[key]),
    })),
    [],
  );

  const sectionTab = useMemo(() => hubSections.find((s) => s.key === activeTab), [activeTab]);

  const totalTools = useMemo(
    () => hubSections.reduce((sum, s) => sum + s.rows.flat().length, 0),
    [],
  );

  useEffect(() => {
    setDraft({ schoolName, classYear, academicYear });
  }, [schoolName, classYear, academicYear]);

  useEffect(() => {
    fetch("/data/glasgowSchoolHolidays.json")
      .then((r) => r.json())
      .then((data) => {
        const event = (data.events || []).find(
          (item: CivicEvent & { dateStart: string; dateEnd: string }) =>
            isoDate >= item.dateStart && isoDate <= item.dateEnd,
        );
        setGccEvent(event ?? null);
      })
      .catch(() => setGccEvent(null));
  }, [isoDate]);

  function navigateToTool(tool: HubToolMeta) {
    setSelectedToolKey(tool.key);
    setLocation(tool.path);
  }

  function handleActivate(toolKey: string) { setPreviewToolKey(toolKey); }
  function handleDeactivate() { setPreviewToolKey(null); }

  function goToTab(next: HubMainTab) {
    if (next === activeTab) return;
    setActiveTab(next);
    window.setTimeout(() => {
      tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  async function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError("");
    setSaveSuccess(false);
    try {
      await saveSettings({
        schoolName: draft.schoolName,
        classYear: draft.classYear,
        academicYear: draft.academicYear.trim(),
      });
      setSaveSuccess(true);
      window.setTimeout(() => {
        setSettingsOpen(false);
        setSaveSuccess(false);
      }, 420);
    } catch {
      setSaveError("Unable to save just now. Please try again.");
    }
  }

  const activeTabColor = TAB_META[activeTab].color;

  return (
    <div className="hub2-root" style={{ "--hub2-accent": activeTabColor } as CSSProperties}>

      {/* ── Background canvas ── */}
      <div className="hub2-bg" aria-hidden="true">
        <div className="hub2-bg__orb hub2-bg__orb--1" />
        <div className="hub2-bg__orb hub2-bg__orb--2" />
        <div className="hub2-bg__orb hub2-bg__orb--3" />
        <div className="hub2-bg__orb hub2-bg__orb--4" />
        <div className="hub2-bg__orb hub2-bg__orb--5" />
        <div className="hub2-bg__orb hub2-bg__orb--6" />
      </div>

      {/* ── Sticky header ── */}
      <header className="hub2-header">
        <div className="hub2-header__inner">
          <div className="hub2-header__brand">
            <div className="hub2-header__crest">
              <School size={20} />
            </div>
            <div className="hub2-header__copy">
              <h1 className="hub2-header__title">{classYear} Teaching Hub</h1>
              <p className="hub2-header__school">{schoolName}{academicYear ? ` · ${academicYear}` : ""}</p>
            </div>
          </div>
          <div className="hub2-header__right">
            {gccEvent && (
              <span className="hub2-header__event">{gccEvent.badge} {gccEvent.label}</span>
            )}
            <div className="hub2-header__teacher" title={teacher.role === "super" ? "Lead staff" : "Staff"}>
              <span className="hub2-header__teacher-name">{teacher.displayName}</span>
              <button
                type="button"
                className="hub2-header__teacher-out"
                onClick={() => signOut()}
                aria-label="Sign out and lock the teaching hub"
              >
                <LogOut size={14} aria-hidden />
                <span>Sign out</span>
              </button>
            </div>
            <DigitalClock hour={hour} minute={minute} second={second} dateStr={dateStr} />
            <button
              type="button"
              className="hub2-header__pupil-btn"
              data-testid="hub-pupil-side"
              aria-label="Open pupil portal: name select and activity launcher"
              title="Pupil portal — choose name and launch activities"
              onClick={() => setLocation("/pupil-hub")}
            >
              <HeartHandshake size={18} className="hub2-header__pupil-btn__icon" aria-hidden />
              <span className="hub2-header__pupil-btn__text">Pupil side</span>
            </button>
            <button
              type="button"
              className="hub2-header__tc-btn"
              data-testid="hub-quick-award"
              aria-label="Quick award Thistle Coins"
              title={quickAwardEnabled ? `Quick award ${econConfig.currency.name}` : "Quick award disabled for this class"}
              onClick={openOverlay}
              disabled={!quickAwardEnabled}
            >
              <span aria-hidden>\uD83E\uDE99</span>
              <span className="hub2-header__tc-btn__text">+</span>
            </button>
            <button
              type="button"
              className="hub2-header__settings-btn"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open hub settings"
            >
              <Settings size={18} />
            </button>
          </div>
        </div>
        <div className="hub2-header__rainbow" aria-hidden="true" />
      </header>

      {/* ── Hero ── */}
      <section className="hub2-hero">
        <div className="hub2-hero__inner">
          <motion.div
            className="hub2-hero__copy"
            initial={reduced ? false : { opacity: 0, y: 30 }}
            animate={reduced ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          >
            <div className="hub2-hero__eyebrow">
              <Sparkles size={14} />
              Interactive whiteboard tools
            </div>
            <h2 className="hub2-hero__title">
              <span className="hub2-hero__title-line">{classYear}</span>
              <span className="hub2-hero__title-line hub2-hero__title-line--rainbow">Teaching Hub</span>
            </h2>
            <p className="hub2-hero__sub">{schoolName}</p>
            <div className="hub2-hero__stats">
              <span className="hub2-hero__stat">
                <strong>{totalTools}</strong> tools
              </span>
              <span className="hub2-hero__stat">
                <strong>{hubSections.length}</strong> categories
              </span>
              <span className="hub2-hero__stat">
                <strong>{featuredTools.length}</strong> featured
              </span>
            </div>
            <div className="hub2-hero__cta-row">
              {featuredTools.map((tool) => (
                <button
                  key={tool.key}
                  type="button"
                  className="hub2-hero__quick-btn"
                  data-tone={tool.tone}
                  onClick={() => navigateToTool(tool)}
                >
                  {tool.icon} {getToolTitle(tool, hubForCards)}
                </button>
              ))}
            </div>
          </motion.div>

          <motion.button
            type="button"
            className="hub2-hero__preview"
            data-tone={activeTool.tone}
            data-testid={activeTool.key === "morning-meeting" ? "btn-morning-meeting-hero" : undefined}
            initial={reduced ? false : { opacity: 0, x: 40 }}
            animate={reduced ? undefined : { opacity: 1, x: 0 }}
            transition={{ duration: 0.55, delay: 0.15, ease: "easeOut" }}
            whileHover={reduced ? undefined : { y: -6, rotate: -0.5 }}
            onClick={() => navigateToTool(activeTool)}
          >
            <div className="hub2-hero__preview-badge">Ready to open</div>
            <div className="hub2-hero__preview-icon">{activeTool.icon}</div>
            <div className="hub2-hero__preview-copy">
              <span className="hub2-hero__preview-title">
                {activeTitle} <Sparkles size={14} />
              </span>
              <span className="hub2-hero__preview-sub">{activeSubtitle}</span>
              <span className="hub2-hero__preview-desc">{activeTool.description}</span>
            </div>
            <div className="hub2-hero__preview-open">
              Open board <ArrowRight size={16} />
            </div>
            <div className="hub2-hero__preview-glow" aria-hidden="true" />
          </motion.button>
        </div>

        {/* Decorative SVG wave */}
        <div className="hub2-hero__wave" aria-hidden="true">
          <svg viewBox="0 0 1440 80" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="currentColor" />
          </svg>
        </div>
      </section>

      {/* ── Category nav ── */}
      <div className="hub2-tabs-wrap" ref={tabsRef}>
        <nav className="hub2-tabs" aria-label="Hub categories">
          {HUB_TAB_ORDER.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`hub2-tab ${activeTab === tab ? "hub2-tab--active" : ""}`}
              data-tone={TAB_META[tab].color}
              onClick={() => goToTab(tab)}
              aria-current={activeTab === tab ? "page" : undefined}
              style={{ "--hub2-tab-color": TAB_META[tab].color, "--hub2-tab-gradient": TAB_META[tab].gradient } as CSSProperties}
            >
              {tab === "literacy" && "📚 "}
              {tab === "numeracy" && "🧮 "}
              {tab === "classroom" && "🏫 "}
              {tab === "dashboards" && "📊 "}
              {tab === "overview" && "✨ "}
              {TAB_META[tab].label}
              {activeTab === tab && (
                <motion.div
                  className="hub2-tab__underline"
                  layoutId="hub2-tab-underline"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </button>
          ))}
        </nav>
        {activeTab !== "overview" && (
          <p className="hub2-tabs__desc">{TAB_META[activeTab].description}</p>
        )}
      </div>

      {/* ── Panel content ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          className="hub2-panel"
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={reduced ? undefined : { opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -16 }}
          transition={{ duration: 0.22 }}
        >
          {activeTab === "overview" ? (
            <>
              {/* Featured strip */}
              <section className="hub2-featured-section">
                <div className="hub2-section-header">
                  <span className="hub2-section-header__icon"><Sparkles size={18} /></span>
                  <div>
                    <h2 className="hub2-section-header__title">Featured boards</h2>
                    <p className="hub2-section-header__sub">Start the day with the tools you reach for most</p>
                  </div>
                </div>
                <div className="hub2-featured-grid">
                  {featuredTools.map((tool, i) => (
                    <FeaturedCard
                      key={tool.key}
                      tool={tool}
                      title={getToolTitle(tool, hubForCards)}
                      subtitle={getToolSubtitle(tool, hubForCards)}
                      index={i}
                      onActivate={handleActivate}
                      onDeactivate={handleDeactivate}
                      onSelect={navigateToTool}
                      reduced={reduced}
                    />
                  ))}
                </div>
              </section>

              {/* All sections */}
              {overviewBoards.map((section) => (
                <section key={section.key} className="hub2-board" data-section={section.key}>
                  <div className="hub2-section-header">
                    <div
                      className="hub2-section-header__icon hub2-section-header__icon--colored"
                      data-section={section.key}
                    >
                      <section.icon size={20} />
                    </div>
                    <div>
                      <h2 className="hub2-section-header__title">{section.label}</h2>
                      <p className="hub2-section-header__sub">
                        {SECTION_META[section.key].tagline} · {section.rows.flat().length} tools
                      </p>
                    </div>
                    <button
                      type="button"
                      className="hub2-section-header__more"
                      onClick={() => goToTab(section.key)}
                    >
                      View all <ArrowRight size={14} />
                    </button>
                  </div>
                  <motion.div
                    className="hub2-tool-grid"
                    variants={reduced ? undefined : containerVariants}
                    initial={reduced ? false : "hidden"}
                    whileInView={reduced ? undefined : "visible"}
                    viewport={{ once: true, margin: "-60px" }}
                  >
                    {section.tools.map((tool) => (
                      <ToolCard
                        key={tool.key}
                        tool={tool}
                        title={getToolTitle(tool, hubForCards)}
                        subtitle={getToolSubtitle(tool, hubForCards)}
                        onActivate={handleActivate}
                        onDeactivate={handleDeactivate}
                        onSelect={navigateToTool}
                        reduced={reduced}
                      />
                    ))}
                  </motion.div>
                </section>
              ))}
            </>
          ) : sectionTab ? (
            <section className="hub2-board hub2-board--single" data-section={sectionTab.key}>
              <div className="hub2-board-hero" data-section={sectionTab.key}>
                <span className="hub2-board-hero__emoji">{SECTION_META[sectionTab.key].emoji}</span>
                <div>
                  <h2 className="hub2-board-hero__title">{sectionTab.label}</h2>
                  <p className="hub2-board-hero__sub">{SECTION_META[sectionTab.key].tagline}</p>
                </div>
                <span className="hub2-board-hero__count">{sectionTab.rows.flat().length} tools</span>
              </div>
              <motion.div
                className="hub2-tool-grid"
                variants={reduced ? undefined : containerVariants}
                initial={reduced ? false : "hidden"}
                animate={reduced ? undefined : "visible"}
              >
                {sectionTab.rows.flat().map((key) => {
                  const tool = hubToolsByKey[key];
                  return (
                    <ToolCard
                      key={tool.key}
                      tool={tool}
                      title={getToolTitle(tool, hubForCards)}
                      subtitle={getToolSubtitle(tool, hubForCards)}
                      onActivate={handleActivate}
                      onDeactivate={handleDeactivate}
                      onSelect={navigateToTool}
                      reduced={reduced}
                    />
                  );
                })}
              </motion.div>
            </section>
          ) : null}
        </motion.div>
      </AnimatePresence>

      {/* ── Settings modal ── */}
      {settingsOpen ? (
        <div className="hub2-settings">
          <div className="hub2-settings__overlay" role="presentation" onClick={() => setSettingsOpen(false)} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="hub2-settings-title"
            className="hub2-settings__panel"
            initial={reduced ? false : { opacity: 0, scale: 0.95, y: 12 }}
            animate={reduced ? undefined : { opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
          >
            <button
              type="button"
              className="hub2-settings__close"
              onClick={() => setSettingsOpen(false)}
              aria-label="Close settings"
            >
              <X size={18} />
            </button>
            <div className="hub2-settings__header">
              <div className="hub2-settings__icon"><Settings size={20} /></div>
              <div>
                <h2 id="hub2-settings-title" className="hub2-settings__title">Hub Settings</h2>
                <p className="hub2-settings__subtitle">Saved to your account and synced across devices.</p>
              </div>
            </div>
            <form className="hub2-settings__form" onSubmit={handleSaveSettings}>
              <div className="hub2-settings__field">
                <Label htmlFor="schoolName" className="hub2-settings__label">School Name</Label>
                <Input
                  id="schoolName"
                  value={draft.schoolName}
                  onChange={(e) => setDraft((c) => ({ ...c, schoolName: e.target.value }))}
                  className="hub2-settings__input"
                />
              </div>
              <div className="hub2-settings__field">
                <Label htmlFor="classYear" className="hub2-settings__label">Class / Year Group</Label>
                <Input
                  id="classYear"
                  value={draft.classYear}
                  onChange={(e) => setDraft((c) => ({ ...c, classYear: e.target.value }))}
                  className="hub2-settings__input"
                />
                <p className="hub2-settings__helper">Used in tool descriptions and card labels throughout the hub.</p>
              </div>
              <div className="hub2-settings__field">
                <Label htmlFor="academicYear" className="hub2-settings__label">Academic session</Label>
                <Input
                  id="academicYear"
                  value={draft.academicYear}
                  onChange={(e) => setDraft((c) => ({ ...c, academicYear: e.target.value }))}
                  placeholder="e.g. 2025/26"
                  className="hub2-settings__input"
                />
                <p className="hub2-settings__helper">Shown on pupil snapshots with the year group. Optional.</p>
              </div>
              {saveError && <p className="hub2-settings__error">{saveError}</p>}
              <div className="hub2-settings__actions">
                <Button type="button" variant="outline" className="hub2-settings__btn hub2-settings__btn--ghost" onClick={() => setSettingsOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="hub2-settings__btn hub2-settings__btn--primary" disabled={isSaving}>
                  {isSaving ? "Saving…" : saveSuccess ? <><Check size={14} /> Saved</> : "Save Changes"}
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      ) : null}

      <QuickAwardOverlay />
    </div>
  );
}
