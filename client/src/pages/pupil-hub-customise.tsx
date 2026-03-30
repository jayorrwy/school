import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import {
  COMPANIONS,
  DEFAULT_PROFILE,
  THEMES,
  savePupilProfile,
  type PupilProfile,
} from "./pupil-hub-profiles";

/* ─────────────────────────────────────────────
   Companion SVGs
───────────────────────────────────────────── */
export function CompanionSVG({ id, size = 60 }: { id: string; size?: number }) {
  if (id === "star") {
    return (
      <svg
        width={size} height={size} viewBox="0 0 60 60" fill="none"
        className="ph-companion ph-companion--star"
        aria-hidden
      >
        <polygon
          points="30,4 35,22 54,22 39,34 44,52 30,41 16,52 21,34 6,22 25,22"
          fill="#facc15" stroke="#fbbf24" strokeWidth="1.5" strokeLinejoin="round"
        />
        <circle cx="30" cy="30" r="8" fill="#fef08a" />
        <circle cx="27" cy="28" r="1.8" fill="#713f12" />
        <circle cx="33" cy="28" r="1.8" fill="#713f12" />
        <path d="M26.5 33 Q30 36.5 33.5 33" stroke="#713f12" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <circle cx="28" cy="26.5" r="0.7" fill="#fff" opacity="0.8" />
        <circle cx="34" cy="26.5" r="0.7" fill="#fff" opacity="0.8" />
      </svg>
    );
  }
  if (id === "cat") {
    return (
      <svg
        width={size} height={size} viewBox="0 0 60 60" fill="none"
        className="ph-companion ph-companion--cat"
        aria-hidden
      >
        <ellipse cx="30" cy="34" rx="17" ry="15" fill="#a78bfa" />
        <ellipse cx="30" cy="27" rx="13" ry="12" fill="#c4b5fd" />
        <polygon points="18,20 15,8 24,17" fill="#a78bfa" />
        <polygon points="42,20 45,8 36,17" fill="#a78bfa" />
        <polygon points="19,19 16.5,10 23,17" fill="#fda4af" />
        <polygon points="41,19 43.5,10 37,17" fill="#fda4af" />
        <circle cx="25" cy="26" r="2.2" fill="#1e1b4b" />
        <circle cx="35" cy="26" r="2.2" fill="#1e1b4b" />
        <circle cx="25.7" cy="25.3" r="0.8" fill="#fff" />
        <circle cx="35.7" cy="25.3" r="0.8" fill="#fff" />
        <ellipse cx="30" cy="30" rx="2" ry="1.2" fill="#fda4af" />
        <path d="M27 32.5 Q30 35 33 32.5" stroke="#1e1b4b" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <line x1="18" y1="29" x2="10" y2="27" stroke="#c4b5fd" strokeWidth="1.2" />
        <line x1="18" y1="31" x2="9" y2="31" stroke="#c4b5fd" strokeWidth="1.2" />
        <line x1="18" y1="33" x2="10" y2="35" stroke="#c4b5fd" strokeWidth="1.2" />
        <line x1="42" y1="29" x2="50" y2="27" stroke="#c4b5fd" strokeWidth="1.2" />
        <line x1="42" y1="31" x2="51" y2="31" stroke="#c4b5fd" strokeWidth="1.2" />
        <line x1="42" y1="33" x2="50" y2="35" stroke="#c4b5fd" strokeWidth="1.2" />
        <path d="M22 47 Q30 52 38 47" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (id === "robot") {
    return (
      <svg
        width={size} height={size} viewBox="0 0 60 60" fill="none"
        className="ph-companion ph-companion--robot"
        aria-hidden
      >
        <circle cx="30" cy="10" r="3" fill="#94a3b8" />
        <line x1="30" y1="13" x2="30" y2="17" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="30" cy="10" r="2" fill="#f43f5e" className="ph-antenna-dot" />
        <rect x="16" y="17" width="28" height="22" rx="5" fill="#475569" />
        <rect x="18" y="19" width="24" height="18" rx="4" fill="#334155" />
        <rect x="21" y="22" width="7" height="5" rx="2" fill="#06b6d4" className="ph-robot-eye" />
        <rect x="32" y="22" width="7" height="5" rx="2" fill="#06b6d4" className="ph-robot-eye" />
        <rect x="24" y="30" width="12" height="3" rx="1.5" fill="#475569" />
        <rect x="26" y="31" width="2" height="1" rx="0.5" fill="#22d3ee" />
        <rect x="29" y="31" width="2" height="1" rx="0.5" fill="#22d3ee" />
        <rect x="32" y="31" width="2" height="1" rx="0.5" fill="#22d3ee" />
        <rect x="13" y="20" width="4" height="10" rx="2" fill="#475569" />
        <rect x="43" y="20" width="4" height="10" rx="2" fill="#475569" />
        <rect x="22" y="39" width="7" height="14" rx="3" fill="#475569" />
        <rect x="31" y="39" width="7" height="14" rx="3" fill="#475569" />
      </svg>
    );
  }
  if (id === "dragon") {
    return (
      <svg
        width={size} height={size} viewBox="0 0 60 60" fill="none"
        className="ph-companion ph-companion--dragon"
        aria-hidden
      >
        <ellipse cx="30" cy="36" rx="14" ry="12" fill="#4ade80" />
        <ellipse cx="30" cy="25" rx="11" ry="10" fill="#86efac" />
        <polygon points="30,10 26,20 34,20" fill="#86efac" />
        <circle cx="26" cy="23" r="2.2" fill="#14532d" />
        <circle cx="34" cy="23" r="2.2" fill="#14532d" />
        <circle cx="26.7" cy="22.3" r="0.8" fill="#fff" />
        <circle cx="34.7" cy="22.3" r="0.8" fill="#fff" />
        <ellipse cx="30" cy="27" rx="1.5" ry="1" fill="#bbf7d0" />
        <path d="M27 29.5 Q30 32 33 29.5" stroke="#14532d" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <path
          d="M44 28 Q52 22 50 30 Q52 38 44 32"
          fill="#4ade80" stroke="#86efac" strokeWidth="1"
          className="ph-dragon-wing-r"
        />
        <path
          d="M16 28 Q8 22 10 30 Q8 38 16 32"
          fill="#4ade80" stroke="#86efac" strokeWidth="1"
          className="ph-dragon-wing-l"
        />
        <path d="M38 46 Q44 50 46 56" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" fill="none" />
        <polygon points="44,54 46,57 48,53" fill="#86efac" />
        <ellipse cx="24" cy="17" rx="2.5" ry="3.5" fill="#86efac" />
        <ellipse cx="36" cy="17" rx="2.5" ry="3.5" fill="#86efac" />
      </svg>
    );
  }
  if (id === "ghost") {
    return (
      <svg
        width={size} height={size} viewBox="0 0 60 60" fill="none"
        className="ph-companion ph-companion--ghost"
        aria-hidden
      >
        <path
          d="M14 30 Q14 14 30 14 Q46 14 46 30 L46 52 Q42 47 38 52 Q34 47 30 52 Q26 47 22 52 Q18 47 14 52 Z"
          fill="rgba(255,255,255,0.92)"
        />
        <circle cx="24" cy="32" r="4" fill="#6366f1" />
        <circle cx="36" cy="32" r="4" fill="#6366f1" />
        <circle cx="25.5" cy="30.5" r="1.5" fill="#fff" />
        <circle cx="37.5" cy="30.5" r="1.5" fill="#fff" />
        <path d="M26 40 Q30 43.5 34 40" stroke="#6366f1" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <ellipse cx="30" cy="16" rx="4" ry="2" fill="rgba(255,255,255,0.3)" />
      </svg>
    );
  }
  return null;
}

/* ─────────────────────────────────────────────
   CustomisePanel
───────────────────────────────────────────── */
type Props = {
  pupilId: string;
  profile: PupilProfile;
  onSave: (profile: PupilProfile) => void;
  onClose: () => void;
};

export function CustomisePanel({ pupilId, profile, onSave, onClose }: Props) {
  const [themeId, setThemeId] = useState(profile.themeId || DEFAULT_PROFILE.themeId);
  const [companionId, setCompanionId] = useState(profile.companionId || DEFAULT_PROFILE.companionId);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await savePupilProfile(pupilId, { themeId, companionId });
      const saved: PupilProfile = { themeId, companionId, updatedAt: new Date().toISOString() };
      onSave(saved);
      onClose();
    } catch {
      // ignore — user can retry
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      className="ph-customise"
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Header */}
      <div className="ph-customise__header">
        <button type="button" className="ph-back-btn" onClick={onClose} aria-label="Back">
          <ArrowLeft size={18} aria-hidden />
          <span>Back</span>
        </button>
        <h2 className="ph-display ph-customise__title">Make it yours</h2>
      </div>

      <div className="ph-customise__body">
        {/* ── Themes ── */}
        <section className="ph-customise__section">
          <h3 className="ph-customise__section-label">Your Theme</h3>
          <div className="ph-customise__theme-grid">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`ph-customise__swatch ${themeId === t.id ? "ph-customise__swatch--active" : ""}`}
                style={{ background: t.swatch }}
                onClick={() => setThemeId(t.id)}
                aria-label={t.name}
                aria-pressed={themeId === t.id}
              >
                {themeId === t.id && (
                  <span className="ph-customise__swatch-check">
                    <Check size={14} strokeWidth={3} />
                  </span>
                )}
                <span className="ph-customise__swatch-name">{t.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* ── Companions ── */}
        <section className="ph-customise__section">
          <h3 className="ph-customise__section-label">Your Companion</h3>
          <div className="ph-customise__companion-grid">
            {COMPANIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`ph-customise__companion-tile ${companionId === c.id ? "ph-customise__companion-tile--active" : ""}`}
                onClick={() => setCompanionId(c.id)}
                aria-label={c.name}
                aria-pressed={companionId === c.id}
              >
                <div className="ph-customise__companion-preview">
                  {c.id === "none" ? (
                    <span className="ph-customise__companion-none">✕</span>
                  ) : (
                    <CompanionSVG id={c.id} size={48} />
                  )}
                </div>
                <span className="ph-customise__companion-name">{c.name}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Save */}
      <div className="ph-customise__footer">
        <button
          type="button"
          className="ph-customise__save-btn"
          onClick={() => void handleSave()}
          disabled={saving}
        >
          {saving ? <Loader2 size={18} className="ph-spin" aria-hidden /> : null}
          {saving ? "Saving…" : "Save my look"}
        </button>
      </div>
    </motion.div>
  );
}
