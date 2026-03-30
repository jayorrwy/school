import type { CSSProperties } from "react";
import { ArrowRight, type LucideIcon } from "lucide-react";
import type { HubSectionKey, HubToolMeta } from "@/modules/hub/catalog";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Split a subtitle string into up to 3 tag tokens, fixing common encoding. */
export function buildTags(subtitle: string): string[] {
  return subtitle
    .split(/[·•|]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 3);
}

// ---------------------------------------------------------------------------
// ToolCard — 72px card used in section boards
// ---------------------------------------------------------------------------

export function ToolCard({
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

// ---------------------------------------------------------------------------
// FeaturedCard — taller card used in the overview "Today" column
// ---------------------------------------------------------------------------

export function FeaturedCard({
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

// ---------------------------------------------------------------------------
// BoardHeader — section heading used above tool grids
// ---------------------------------------------------------------------------

export function BoardHeader({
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

// ---------------------------------------------------------------------------
// QuickLaunchButton — large always-visible primary action strip
// ---------------------------------------------------------------------------

export function QuickLaunchButton({
  tool,
  title,
  subtitle,
  onSelect,
}: {
  tool: HubToolMeta;
  title: string;
  subtitle: string;
  onSelect: (tool: HubToolMeta) => void;
}) {
  return (
    <button
      type="button"
      className="hub-quick-launch__btn"
      data-tone={tool.tone}
      data-testid={`quick-launch-${tool.key}`}
      onClick={() => onSelect(tool)}
      aria-label={`Open ${title}`}
    >
      <span className="hub-quick-launch__icon">{tool.icon}</span>
      <span className="hub-quick-launch__copy">
        <span className="hub-quick-launch__title">{title}</span>
        <span className="hub-quick-launch__subtitle">{subtitle}</span>
      </span>
      <ArrowRight size={16} className="hub-quick-launch__arrow" aria-hidden="true" />
    </button>
  );
}

// ---------------------------------------------------------------------------
// SectionNavCard — overview right-column tile linking to a section tab
// ---------------------------------------------------------------------------

export function SectionNavCard({
  icon: Icon,
  sectionKey,
  label,
  subtitle,
  count,
  accentWord,
  onClick,
}: {
  icon: LucideIcon;
  sectionKey: HubSectionKey;
  label: string;
  subtitle: string;
  count: number;
  accentWord: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="hub-section-nav-card"
      data-section={sectionKey}
      onClick={onClick}
      aria-label={`Go to ${label} section`}
    >
      <span className="hub-section-nav-card__icon">
        <Icon size={20} />
      </span>
      <span className="hub-section-nav-card__copy">
        <span className="hub-section-nav-card__label">{label}</span>
        <span className="hub-section-nav-card__subtitle">{subtitle}</span>
      </span>
      <span className="hub-section-nav-card__meta">
        <span className="hub-section-nav-card__count">{count} tools</span>
        <span className="hub-section-nav-card__accent">{accentWord}</span>
      </span>
      <ArrowRight size={16} className="hub-section-nav-card__arrow" aria-hidden="true" />
    </button>
  );
}
