import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useLocation } from "wouter";
import {
  ArrowRight,
  Check,
  School,
  Settings,
  Sparkles,
  X,
  type LucideIcon,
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

const TAB_META: Record<
  HubMainTab,
  { label: string; eyebrow: string; description: string; tone: string }
> = {
  overview: {
    label: "Overview",
    eyebrow: "Today's boards",
    description: "Open the main teaching tools and see each section from one screen.",
    tone: "overview",
  },
  literacy: {
    label: "Literacy & Language",
    eyebrow: "Words and ideas",
    description: "Reading, spelling, writing and reporter tools grouped together.",
    tone: "literacy",
  },
  numeracy: {
    label: "Numeracy & Games",
    eyebrow: "Practice and play",
    description: "Maths tools, games and speaking tasks in one section.",
    tone: "numeracy",
  },
  classroom: {
    label: "Classroom",
    eyebrow: "Daily routines",
    description: "Daily classroom tools for routines, notes and organisation.",
    tone: "classroom",
  },
  dashboards: {
    label: "Dashboards",
    eyebrow: "Teacher overview",
    description: "Teacher dashboards for check-ins and pupil views.",
    tone: "dashboards",
  },
};

const SECTION_BOARD_META: Record<
  HubSectionKey,
  {
    eyebrow: string;
    subtitle: string;
    accentWord: string;
    columns: number;
    stickers: string[];
  }
> = {
  literacy: {
    eyebrow: "Literacy & Language",
    subtitle: "Writing, spelling, reading and reporter tools in one colourful language corner.",
    accentWord: "Create",
    columns: 4,
    stickers: ["Story sparks", "Word power"],
  },
  numeracy: {
    eyebrow: "Numeracy & Games",
    subtitle: "Daily maths teaching, retrieval games and speaking tasks ready for the board.",
    accentWord: "Explore",
    columns: 3,
    stickers: ["Quick play", "Maths moves"],
  },
  classroom: {
    eyebrow: "Classroom",
    subtitle: "Everything that helps the day run smoothly, kindly and clearly.",
    accentWord: "Organise",
    columns: 4,
    stickers: ["Daily flow", "Ready to teach"],
  },
  dashboards: {
    eyebrow: "Dashboards",
    subtitle: "Teacher-facing snapshots and check-in views for calm decision making.",
    accentWord: "Reflect",
    columns: 2,
    stickers: ["Teacher view", "Joined-up picture"],
  },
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
    dateStr: format({ weekday: "short", day: "numeric", month: "short" }),
    isoDate: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(time),
  };
}

function AnalogClock({ hour, minute, second }: { hour: string; minute: string; second: string }) {
  const h = parseInt(hour, 10);
  const m = parseInt(minute, 10);
  const s = parseInt(second, 10);
  const sDeg = s * 6;
  const mDeg = m * 6 + s * 0.1;
  const hDeg = (h % 12) * 30 + m * 0.5;
  function tip(deg: number, len: number): [number, number] {
    const rad = (deg - 90) * (Math.PI / 180);
    return [28 + len * Math.cos(rad), 28 + len * Math.sin(rad)];
  }
  const [hx, hy] = tip(hDeg, 14);
  const [mx, my] = tip(mDeg, 20);
  const [sx, sy] = tip(sDeg, 22);
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" className="analog-clock" aria-hidden="true">
      <circle cx="28" cy="28" r="26.5" className="analog-clock__face" />
      {[...Array(12)].map((_, i) => {
        const a = (i * 30 - 90) * (Math.PI / 180);
        const major = i % 3 === 0;
        const r1 = major ? 19 : 22;
        return (
          <line key={i}
            x1={28 + r1 * Math.cos(a)} y1={28 + r1 * Math.sin(a)}
            x2={28 + 25 * Math.cos(a)} y2={28 + 25 * Math.sin(a)}
            className={`analog-clock__tick${major ? " analog-clock__tick--major" : ""}`}
          />
        );
      })}
      <line x1="28" y1="28" x2={hx} y2={hy} className="analog-clock__hand analog-clock__hand--hour" />
      <line x1="28" y1="28" x2={mx} y2={my} className="analog-clock__hand analog-clock__hand--minute" />
      <line x1="28" y1="28" x2={sx} y2={sy} className="analog-clock__hand analog-clock__hand--second" />
      <circle cx="28" cy="28" r="2.5" className="analog-clock__center" />
    </svg>
  );
}

function buildTags(subtitle: string) {
  return subtitle
    .split(/[Â·â€¢|·•]/)
    .flatMap((part) => part.split("Ã‚Â·"))
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 3);
}

function ToolCard({
  tool,
  index,
  title,
  subtitle,
  onActivate,
  onDeactivate,
  onSelect,
}: {
  tool: HubToolMeta;
  index: number;
  title: string;
  subtitle: string;
  onActivate: (toolKey: string) => void;
  onDeactivate: () => void;
  onSelect: (tool: HubToolMeta) => void;
}) {
  const tags = buildTags(subtitle);

  return (
    <button
      type="button"
      data-testid={`card-${tool.key}`}
      className="mission-tool-card"
      data-tone={tool.tone}
      style={{ "--stagger": `${index * 45}ms` } as CSSProperties}
      onMouseEnter={() => onActivate(tool.key)}
      onMouseLeave={onDeactivate}
      onFocus={() => onActivate(tool.key)}
      onBlur={onDeactivate}
      onClick={() => onSelect(tool)}
    >
      <span className="mission-tool-card__rail" />
      <span className="mission-tool-card__halo" aria-hidden="true" />
      {tool.badge ? (
        <span className="mission-tool-card__badge hub-tool-card__badge--shimmer">{tool.badge}</span>
      ) : null}
      <span className="mission-tool-card__icon-wrap">
        <span className="mission-tool-card__icon">{tool.icon}</span>
      </span>
      <span className="mission-tool-card__body">
        <span className={`mission-tool-card__title ${tool.badge ? "mission-tool-card__title--with-badge" : ""}`}>
          {title}
        </span>
        <span className="mission-tool-card__description">{tool.description}</span>
        <span className="mission-tool-card__tags" aria-label={`${title} tags`}>
          {tags.map((tag) => (
            <span key={`${tool.key}-${tag}`} className="mission-tool-card__tag">
              {tag}
            </span>
          ))}
        </span>
      </span>
      <span className="mission-tool-card__arrow" aria-hidden="true">
        <ArrowRight size={18} />
      </span>
    </button>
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
}: {
  tool: HubToolMeta;
  title: string;
  subtitle: string;
  index: number;
  onActivate: (toolKey: string) => void;
  onDeactivate: () => void;
  onSelect: (tool: HubToolMeta) => void;
}) {
  return (
    <button
      type="button"
      data-testid={`card-${tool.key}`}
      className="mission-featured"
      data-featured={tool.key}
      data-tone={tool.tone}
      style={{ "--stagger": `${index * 55}ms` } as CSSProperties}
      onMouseEnter={() => onActivate(tool.key)}
      onMouseLeave={onDeactivate}
      onFocus={() => onActivate(tool.key)}
      onBlur={onDeactivate}
      onClick={() => onSelect(tool)}
    >
      <span className="mission-featured__glow" aria-hidden="true" />
      <span className="mission-featured__content">
        <span className="mission-featured__icon">{tool.icon}</span>
        <span className="mission-featured__text">
          <span className="mission-featured__eyebrow">Featured board</span>
          <span className="mission-featured__title">{title}</span>
          <span className="mission-featured__subtitle">{subtitle}</span>
        </span>
      </span>
      <span className="mission-featured__action">
        Open
        <ArrowRight size={18} />
      </span>
      {tool.badge ? <span className="mission-featured__badge">{tool.badge}</span> : null}
    </button>
  );
}

function BoardHeader({
  icon: Icon,
  sectionKey,
  title,
  subtitle,
  count,
  stickers,
}: {
  icon: LucideIcon;
  sectionKey: HubSectionKey;
  title: string;
  subtitle: string;
  count: number;
  stickers: string[];
}) {
  return (
    <div className="mission-board__header" data-section={sectionKey}>
      <div className="mission-board__heading">
        <span className="mission-board__icon">
          <Icon size={20} />
        </span>
        <div className="mission-board__heading-copy">
          <span className="mission-board__eyebrow">{title}</span>
          <h3 className="mission-board__title">{subtitle}</h3>
        </div>
      </div>
      <div className="mission-board__meta">
        {stickers.map((sticker) => (
          <span key={`${sectionKey}-${sticker}`} className="mission-board__sticker">
            {sticker}
          </span>
        ))}
        <span className="mission-board__count">{count} tools</span>
      </div>
    </div>
  );
}

export default function Index() {
  const [, setLocation] = useLocation();
  const { hour, minute, second, dateStr, isoDate } = useUKTime();
  const { schoolName, classYear, academicYear, saveSettings, isSaving } = useHubSettings();

  const [gccEvent, setGccEvent] = useState<CivicEvent | null>(null);
  const [selectedToolKey, setSelectedToolKey] = useState("morning-meeting");
  const [previewToolKey, setPreviewToolKey] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<HubMainTab>("overview");
  const [isTabLeaving, setIsTabLeaving] = useState(false);
  const [draft, setDraft] = useState<HubSettingsDraft>({
    schoolName,
    classYear,
    academicYear,
  });
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  const hubForCards = useMemo(
    () => ({ schoolName, classYear, academicYear }),
    [schoolName, classYear, academicYear],
  );

  const activeTool = hubToolsByKey[previewToolKey ?? selectedToolKey] ?? hubToolsByKey["morning-meeting"];
  const featuredTools = featuredToolKeys.map((key) => hubToolsByKey[key]);
  const activeTitle = getToolTitle(activeTool, hubForCards);
  const activeSubtitle = getToolSubtitle(activeTool, hubForCards);
  const activeTags = buildTags(activeSubtitle);
  const activeTabMeta = TAB_META[activeTab];

  const overviewBoards = useMemo(
    () =>
      hubSections.map((section) => ({
        ...section,
        tools: section.rows.flat().map((key) => hubToolsByKey[key]),
        boardMeta: SECTION_BOARD_META[section.key],
      })),
    [],
  );

  const sectionTab = useMemo(() => hubSections.find((section) => section.key === activeTab), [activeTab]);

  const hubTabs = useMemo(
    () => [
      { id: "overview" as const, label: "Overview" },
      ...hubSections.map((section) => ({ id: section.key, label: section.label })),
    ],
    [],
  );

  const tabIndex = HUB_TAB_ORDER.indexOf(activeTab);
  const safeTabIndex = tabIndex >= 0 ? tabIndex : 0;

  function goToTab(next: HubMainTab) {
    if (next === activeTab || isTabLeaving) return;
    setIsTabLeaving(true);
    window.setTimeout(() => {
      setActiveTab(next);
      setIsTabLeaving(false);
    }, 220);
  }

  useEffect(() => {
    setDraft({ schoolName, classYear, academicYear });
  }, [schoolName, classYear, academicYear]);

  useEffect(() => {
    fetch("/data/glasgowSchoolHolidays.json")
      .then((response) => response.json())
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

  function handleActivate(toolKey: string) {
    setPreviewToolKey(toolKey);
  }

  function handleDeactivate() {
    setPreviewToolKey(null);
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

  return (
    <main className="mission-hub" data-active-tab={activeTab}>
      <header className="mission-hub__header">
        <div className="mission-hub__header-inner">
          <div className="mission-brand">
            <div className="mission-brand__crest" aria-hidden="true">
              <School size={18} />
            </div>
            <div className="mission-brand__copy">
              <div className="mission-brand__title-row">
                <h1 className="mission-brand__title">{classYear} Teaching Hub</h1>
              </div>
              <div className="mission-brand__subtitle-row">
                <p className="mission-brand__subtitle">{schoolName}</p>
                <button
                  type="button"
                  className="mission-brand__settings"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Open hub settings"
                  title="Hub Settings"
                >
                  <Settings size={15} />
                </button>
              </div>
            </div>
          </div>

          <div className="mission-status">
            {gccEvent ? (
              <span className="mission-status__event" title={gccEvent.label}>
                {gccEvent.badge}
              </span>
            ) : null}
            <div className="hub-clock-widget">
              <AnalogClock hour={hour} minute={minute} second={second} />
              <div className="mission-clock">
                <div className="hub-clock__time" aria-live="polite">
                  <span>{hour}</span>
                  <span className="hub-clock__sep">:</span>
                  <span>{minute}</span>
                  <span className="hub-clock__sep">:</span>
                  <span className="hub-clock__sec" key={second}>
                    {second}
                  </span>
                </div>
                <div className="mission-clock__date">{dateStr}</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mission-hub__scroll">
        <div className="mission-hub__inner">
          <section className="mission-hero" data-tone={activeTool.tone}>
            <div className="mission-hero__copy">
              <span className="mission-hero__eyebrow">{activeTabMeta.eyebrow}</span>
              <h2 className="mission-hero__title">{classYear} Teaching Hub</h2>
              <p className="mission-hero__subtitle">
                {schoolName}
                {academicYear ? ` · ${academicYear}` : ""} · Interactive whiteboard tools.
              </p>
              <p className="mission-hero__description">{activeTabMeta.description}</p>
              <div className="mission-hero__chips">
                <span className="mission-hero__chip mission-hero__chip--soft">Hub overview</span>
                <span className="mission-hero__chip">{featuredTools.length} featured tools</span>
                {gccEvent ? <span className="mission-hero__chip">{gccEvent.label}</span> : null}
              </div>
            </div>

            <button
              type="button"
              className="mission-hero-preview"
              data-tone={activeTool.tone}
              data-testid={activeTool.key === "morning-meeting" ? "btn-morning-meeting-hero" : undefined}
              onClick={() => navigateToTool(activeTool)}
            >
              <span className="mission-hero-preview__label">Ready to open</span>
              <div className="mission-hero-preview__main">
                <span className="mission-hero-preview__icon">{activeTool.icon}</span>
                <div className="mission-hero-preview__copy">
                  <span className="mission-hero-preview__title">
                    {activeTitle}
                    <Sparkles size={16} />
                  </span>
                  <span className="mission-hero-preview__subtitle">{activeSubtitle}</span>
                  <span className="mission-hero-preview__description">{activeTool.description}</span>
                </div>
              </div>
              <div className="mission-hero-preview__footer">
                <div className="mission-hero-preview__tags">
                  {activeTags.map((tag) => (
                    <span key={`${activeTool.key}-${tag}`} className="mission-hero-preview__tag">
                      {tag}
                    </span>
                  ))}
                </div>
                <span className="mission-hero-preview__action">
                  Open tool
                  <ArrowRight size={18} />
                </span>
              </div>
            </button>

            <div className="mission-hero__art" aria-hidden="true">
              <span className="mission-hero__shape mission-hero__shape--sun" />
              <span className="mission-hero__shape mission-hero__shape--cloud" />
              <span className="mission-hero__shape mission-hero__shape--ribbon" />
              <span className="mission-hero__orb mission-hero__orb--literacy" />
              <span className="mission-hero__orb mission-hero__orb--numeracy" />
              <span className="mission-hero__orb mission-hero__orb--classroom" />
              <span className="mission-hero__orb mission-hero__orb--dashboard" />
              <span className="mission-hero__sticker mission-hero__sticker--one">Class hub</span>
              <span className="mission-hero__sticker mission-hero__sticker--two">Quick access</span>
            </div>
          </section>

          <nav className="hub-tabbar" aria-label="Hub sections">
            <div className="hub-tabbar__track">
              <span
                className="hub-tabbar__pill"
                style={{ "--hub-tab-index": safeTabIndex } as CSSProperties}
                aria-hidden="true"
              />
              {hubTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`hub-tabbar__tab ${activeTab === tab.id ? "is-active" : ""}`}
                  data-tone={TAB_META[tab.id].tone}
                  onClick={() => goToTab(tab.id)}
                  aria-current={activeTab === tab.id ? "page" : undefined}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </nav>

          <div className={`hub-panel${isTabLeaving ? " hub-panel--leaving" : ""}`}>
            {activeTab === "overview" ? (
              <>
                <section className="mission-board mission-board--featured">
                  <div className="mission-board__header mission-board__header--featured">
                    <div className="mission-board__heading">
                      <span className="mission-board__icon mission-board__icon--featured">
                        <Sparkles size={20} />
                      </span>
                      <div className="mission-board__heading-copy">
                        <span className="mission-board__eyebrow">Featured tools</span>
                        <h3 className="mission-board__title mission-board__title--shimmer">
                          Start the day with the boards you use most often.
                        </h3>
                      </div>
                    </div>
                    <div className="mission-board__meta">
                      <span className="mission-board__sticker">Morning flow</span>
                      <span className="mission-board__sticker">Class favourites</span>
                    </div>
                  </div>

                  <div className="hub-panel__featured">
                    {featuredTools.map((tool, index) => (
                      <FeaturedCard
                        key={`featured-${tool.key}`}
                        tool={tool}
                        index={index}
                        title={getToolTitle(tool, hubForCards)}
                        subtitle={getToolSubtitle(tool, hubForCards)}
                        onActivate={handleActivate}
                        onDeactivate={handleDeactivate}
                        onSelect={navigateToTool}
                      />
                    ))}
                  </div>
                </section>

                <div className="mission-board-stack">
                  {overviewBoards.map((section) => (
                    <section key={section.key} className="mission-board" data-section={section.key}>
                      <BoardHeader
                        icon={section.icon}
                        sectionKey={section.key}
                        title={section.boardMeta.eyebrow}
                        subtitle={section.boardMeta.subtitle}
                        count={section.tools.length}
                        stickers={section.boardMeta.stickers}
                      />
                      <div
                        className="mission-board__grid"
                        style={{ "--board-columns": section.boardMeta.columns } as CSSProperties}
                      >
                        {section.tools.map((tool, index) => (
                          <ToolCard
                            key={`${section.key}-${tool.key}`}
                            tool={tool}
                            index={index}
                            title={getToolTitle(tool, hubForCards)}
                            subtitle={getToolSubtitle(tool, hubForCards)}
                            onActivate={handleActivate}
                            onDeactivate={handleDeactivate}
                            onSelect={navigateToTool}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </>
            ) : sectionTab ? (
              <section className="mission-board mission-board--single" data-section={sectionTab.key}>
                <BoardHeader
                  icon={sectionTab.icon}
                  sectionKey={sectionTab.key}
                  title={SECTION_BOARD_META[sectionTab.key].eyebrow}
                  subtitle={SECTION_BOARD_META[sectionTab.key].subtitle}
                  count={sectionTab.rows.flat().length}
                  stickers={SECTION_BOARD_META[sectionTab.key].stickers}
                />
                <div
                  className="mission-board__grid"
                  style={{ "--board-columns": SECTION_BOARD_META[sectionTab.key].columns } as CSSProperties}
                >
                  {sectionTab.rows.flat().map((key, index) => {
                    const tool = hubToolsByKey[key];
                    return (
                      <ToolCard
                        key={`${sectionTab.key}-${tool.key}`}
                        tool={tool}
                        index={index}
                        title={getToolTitle(tool, hubForCards)}
                        subtitle={getToolSubtitle(tool, hubForCards)}
                        onActivate={handleActivate}
                        onDeactivate={handleDeactivate}
                        onSelect={navigateToTool}
                      />
                    );
                  })}
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </div>

      {settingsOpen ? (
        <div className="mission-settings">
          <div className="mission-settings__overlay" role="presentation" onClick={() => setSettingsOpen(false)} />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="hub-settings-title"
            className="mission-settings__panel"
          >
            <button
              type="button"
              className="mission-settings__close"
              onClick={() => setSettingsOpen(false)}
              aria-label="Close settings"
            >
              <X size={16} />
            </button>

            <div className="mission-settings__header">
              <div className="mission-settings__icon">
                <Settings size={18} />
              </div>
              <div>
                <h2 id="hub-settings-title" className="mission-settings__title">
                  Hub Settings
                </h2>
                <p className="mission-settings__subtitle">
                  Changes are saved to your account and sync across devices.
                </p>
              </div>
            </div>

            <form className="mission-settings__form" onSubmit={handleSaveSettings}>
              <div className="mission-settings__field">
                <Label htmlFor="schoolName" className="mission-settings__label">
                  School Name
                </Label>
                <Input
                  id="schoolName"
                  value={draft.schoolName}
                  onChange={(event) => setDraft((current) => ({ ...current, schoolName: event.target.value }))}
                  className="mission-settings__input"
                />
              </div>

              <div className="mission-settings__field">
                <Label htmlFor="classYear" className="mission-settings__label">
                  Class / Year Group
                </Label>
                <Input
                  id="classYear"
                  value={draft.classYear}
                  onChange={(event) => setDraft((current) => ({ ...current, classYear: event.target.value }))}
                  className="mission-settings__input"
                />
                <p className="mission-settings__helper">
                  Used in tool descriptions and card labels throughout the hub.
                </p>
              </div>

              <div className="mission-settings__field">
                <Label htmlFor="academicYear" className="mission-settings__label">
                  Academic session
                </Label>
                <Input
                  id="academicYear"
                  value={draft.academicYear}
                  onChange={(event) => setDraft((current) => ({ ...current, academicYear: event.target.value }))}
                  placeholder="e.g. 2025/26"
                  className="mission-settings__input"
                />
                <p className="mission-settings__helper">
                  Shown on pupil snapshots with the year group. Optional.
                </p>
              </div>

              {saveError ? <p className="mission-settings__error">{saveError}</p> : null}

              <div className="mission-settings__actions">
                <Button
                  type="button"
                  variant="outline"
                  className="mission-settings__button mission-settings__button--ghost"
                  onClick={() => setSettingsOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="mission-settings__button mission-settings__button--primary"
                  disabled={isSaving}
                >
                  {isSaving ? "Saving..." : saveSuccess ? <><Check size={14} /> Saved</> : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
