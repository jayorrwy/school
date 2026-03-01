import {
  Pencil, Star, CheckCircle, AlarmClock, BookOpen,
  Ear, Users, MessageCircle, Award,
  Shield, Hand, Footprints, Sparkles,
  Brain, Lightbulb, Search, Rocket,
  Heart, Smile, Gift,
  PersonStanding, DoorOpen, Tablet, Handshake,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const BLOBS = [
  "M40,8 C60,5 74,20 74,40 C74,60 60,75 40,72 C20,75 6,60 6,40 C6,20 20,11 40,8Z",
  "M40,6 C63,4 76,22 74,42 C72,62 56,76 36,74 C16,72 4,58 6,38 C8,18 22,8 40,6Z",
  "M42,8 C65,6 76,24 72,44 C68,62 52,76 32,72 C14,68 6,52 8,34 C10,16 24,6 42,8Z",
  "M38,10 C60,6 74,22 72,42 C70,62 54,76 34,74 C14,72 5,54 7,36 C9,18 20,8 38,10Z",
];

interface StickerProps { size?: number; className?: string; }

let _shadowId = 0;

function makeStickerComponent(
  blobIdx: number,
  fillColor: string,
  strokeColor: string,
  Icon: LucideIcon,
): React.FC<StickerProps> {
  const id = `stk-${_shadowId++}`;
  return function Sticker({ size = 64, className = "" }: StickerProps) {
    const blob = BLOBS[blobIdx % BLOBS.length];
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 80 80"
          width={size}
          height={size}
          className="absolute inset-0"
          aria-hidden="true"
        >
          <defs>
            <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor={strokeColor} floodOpacity="0.18" />
            </filter>
          </defs>
          <path
            d={blob}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth="3"
            strokeLinejoin="round"
            filter={`url(#${id})`}
          />
        </svg>
        <Icon
          size={Math.round(size * 0.43)}
          color={strokeColor}
          strokeWidth={2.5}
          className="relative z-10"
          aria-hidden="true"
        />
      </div>
    );
  };
}

export const PencilSticker    = makeStickerComponent(0, "#fef9c3", "#d97706", Pencil);
export const StarSticker      = makeStickerComponent(1, "#fef9c3", "#d97706", Star);
export const TickSticker      = makeStickerComponent(2, "#fef9c3", "#d97706", CheckCircle);
export const AlarmSticker     = makeStickerComponent(3, "#fef9c3", "#d97706", AlarmClock);
export const BookSticker      = makeStickerComponent(0, "#fef9c3", "#d97706", BookOpen);
export const EarSticker       = makeStickerComponent(1, "#ede9fe", "#7c3aed", Ear);
export const HandsSticker     = makeStickerComponent(2, "#ede9fe", "#7c3aed", Handshake);
export const BubbleSticker    = makeStickerComponent(3, "#ede9fe", "#7c3aed", MessageCircle);
export const BowSticker       = makeStickerComponent(0, "#ede9fe", "#7c3aed", Award);
export const ShieldSticker    = makeStickerComponent(1, "#d1fae5", "#059669", Shield);
export const HandSticker      = makeStickerComponent(2, "#d1fae5", "#059669", Hand);
export const FootstepsSticker = makeStickerComponent(3, "#d1fae5", "#059669", Footprints);
export const SparklesSticker  = makeStickerComponent(0, "#d1fae5", "#059669", Sparkles);
export const BrainSticker     = makeStickerComponent(1, "#fce7f3", "#db2777", Brain);
export const BulbSticker      = makeStickerComponent(2, "#fce7f3", "#db2777", Lightbulb);
export const MagnifierSticker = makeStickerComponent(3, "#fce7f3", "#db2777", Search);
export const RocketSticker    = makeStickerComponent(0, "#fce7f3", "#db2777", Rocket);
export const HeartSticker     = makeStickerComponent(1, "#fee2e2", "#dc2626", Heart);
export const FriendsSticker   = makeStickerComponent(2, "#fee2e2", "#dc2626", Users);
export const SmileSticker     = makeStickerComponent(3, "#fee2e2", "#dc2626", Smile);
export const GiftSticker      = makeStickerComponent(0, "#fee2e2", "#dc2626", Gift);
export const WalkSticker      = makeStickerComponent(1, "#e0f2fe", "#0284c7", PersonStanding);
export const DoorSticker      = makeStickerComponent(2, "#e0f2fe", "#0284c7", DoorOpen);
export const TabletSticker    = makeStickerComponent(3, "#f3e8ff", "#9333ea", Tablet);

export const STICKERS: Record<string, React.FC<StickerProps>> = {
  pencil:    PencilSticker,
  star:      StarSticker,
  tick:      TickSticker,
  alarm:     AlarmSticker,
  book:      BookSticker,
  ear:       EarSticker,
  hands:     HandsSticker,
  bubble:    BubbleSticker,
  bow:       BowSticker,
  shield:    ShieldSticker,
  hand:      HandSticker,
  footsteps: FootstepsSticker,
  sparkles:  SparklesSticker,
  brain:     BrainSticker,
  bulb:      BulbSticker,
  magnifier: MagnifierSticker,
  rocket:    RocketSticker,
  heart:     HeartSticker,
  friends:   FriendsSticker,
  smile:     SmileSticker,
  gift:      GiftSticker,
  walk:      WalkSticker,
  door:      DoorSticker,
  tablet:    TabletSticker,
};

const TAG_DEFAULT_STICKER: Record<string, string> = {
  Ready: "pencil", Respectful: "ear", Safe: "shield",
  Learning: "brain", Friendships: "heart", Transitions: "walk", Digital: "tablet",
};

export function getStickerComponent(id?: string, tags?: string[]): React.FC<StickerProps> {
  if (id && STICKERS[id]) return STICKERS[id];
  if (tags) {
    for (const tag of tags) {
      const fallback = TAG_DEFAULT_STICKER[tag];
      if (fallback && STICKERS[fallback]) return STICKERS[fallback];
    }
  }
  return StarSticker;
}

export const popVariant = {
  initial: { scale: 1 },
  animate: { scale: 1 },
  whileTap: { scale: 1.06, transition: { duration: 0.15, ease: "easeOut" } },
};
