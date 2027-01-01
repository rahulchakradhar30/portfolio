import type {
  FestivalWish,
  WishAnimation,
  WishColors,
  WishDesign,
  WishParticleType,
} from "./types";

export interface FestivalPreset {
  key: string;
  label: string;
  badgeText: string;
  headline: string;
  message: string;
  design: WishDesign;
  animation: WishAnimation;
  particleType: WishParticleType;
  colors: WishColors;
}

export const FESTIVAL_PRESETS: FestivalPreset[] = [
  {
    key: "diwali",
    label: "Diwali",
    badgeText: "FESTIVAL OF LIGHTS",
    headline: "Happy Diwali",
    message:
      "May this festival of lights illuminate your path with joy, peace, good health, and boundless success.",
    design: "glass",
    animation: "burst",
    particleType: "sparks",
    colors: {
      bg: "#120B24",
      surface: "#1E1438",
      accent: "#FFB703",
      accentSecondary: "#FF5C39",
      text: "#FFF8E7",
    },
  },
  {
    key: "newyear",
    label: "New Year",
    badgeText: "FRESH CHAPTER",
    headline: "Happy New Year",
    message:
      "Wishing you a bold year ahead filled with breakthrough ideas, meaningful work, and bright moments.",
    design: "takeover",
    animation: "burst",
    particleType: "confetti",
    colors: {
      bg: "#0B1220",
      surface: "#121C33",
      accent: "#FFD83D",
      accentSecondary: "#2457FF",
      text: "#FFFFFF",
    },
  },
  {
    key: "pongal",
    label: "Sankranti / Pongal",
    badgeText: "HARVEST SEASON",
    headline: "Happy Sankranti & Pongal",
    message:
      "May the harvest season bring warmth, abundance, gratitude, and bright new beginnings to you and your family.",
    design: "popart",
    animation: "slam",
    particleType: "petals",
    colors: {
      bg: "#FFF9E6",
      surface: "#FFFFFF",
      accent: "#FF9F1C",
      accentSecondary: "#1B998B",
      text: "#101010",
    },
  },
  {
    key: "holi",
    label: "Holi",
    badgeText: "FESTIVAL OF COLORS",
    headline: "Happy Holi",
    message:
      "Wishing you vibrant colors, laughter, fresh energy, and joyful memories with the people you love.",
    design: "popart",
    animation: "burst",
    particleType: "confetti",
    colors: {
      bg: "#FFF5FB",
      surface: "#FFFFFF",
      accent: "#FF2E63",
      accentSecondary: "#2457FF",
      text: "#101010",
    },
  },
  {
    key: "ugadi",
    label: "Ugadi",
    badgeText: "NEW YEAR BLESSINGS",
    headline: "Happy Ugadi",
    message:
      "May this Ugadi bring harmony, prosperity, and a balanced blend of sweet successes all year long.",
    design: "popart",
    animation: "wave",
    particleType: "petals",
    colors: {
      bg: "#F8FFF2",
      surface: "#FFFFFF",
      accent: "#FFD83D",
      accentSecondary: "#16A34A",
      text: "#101010",
    },
  },
  {
    key: "eid",
    label: "Eid Mubarak",
    badgeText: "PEACE & BLESSINGS",
    headline: "Eid Mubarak",
    message:
      "Wishing you and your loved ones peace, warmth, gratitude, and endless blessings on this joyous occasion.",
    design: "glass",
    animation: "float",
    particleType: "stars",
    colors: {
      bg: "#071F1B",
      surface: "#0F312B",
      accent: "#EAB308",
      accentSecondary: "#2DD4BF",
      text: "#F0FDF4",
    },
  },
  {
    key: "independence",
    label: "Independence Day",
    badgeText: "15 AUGUST • INDIA",
    headline: "Happy Independence Day",
    message:
      "Saluting the spirit of freedom, unity, and progress. Proud to build and innovate for a brighter tomorrow.",
    design: "takeover",
    animation: "wave",
    particleType: "tricolor",
    colors: {
      bg: "#0D1B2A",
      surface: "#FFFFFF",
      accent: "#FF9933",
      accentSecondary: "#138808",
      text: "#101010",
    },
  },
  {
    key: "republic",
    label: "Republic Day",
    badgeText: "26 JANUARY • INDIA",
    headline: "Happy Republic Day",
    message:
      "Honoring the values of democracy, resilience, and shared progress that unite us all.",
    design: "popart",
    animation: "slam",
    particleType: "tricolor",
    colors: {
      bg: "#FFFFFF",
      surface: "#FFFFFF",
      accent: "#FF9933",
      accentSecondary: "#138808",
      text: "#101010",
    },
  },
  {
    key: "ganesh",
    label: "Ganesh Chaturthi",
    badgeText: "AUSPICIOUS BEGINNINGS",
    headline: "Happy Ganesh Chaturthi",
    message:
      "May Lord Ganesha remove every obstacle and bless your journey with wisdom, creativity, and joy.",
    design: "glass",
    animation: "unfold",
    particleType: "sparks",
    colors: {
      bg: "#260E0E",
      surface: "#3B1515",
      accent: "#FFB703",
      accentSecondary: "#EF4444",
      text: "#FFF7ED",
    },
  },
  {
    key: "dussehra",
    label: "Dussehra / Navratri",
    badgeText: "VICTORY OF GOOD",
    headline: "Happy Dussehra",
    message:
      "Celebrating courage, positivity, and the triumph of good over all obstacles. Wishing you strength and success.",
    design: "popart",
    animation: "unfold",
    particleType: "sparks",
    colors: {
      bg: "#FFF4E6",
      surface: "#FFFFFF",
      accent: "#FF3B30",
      accentSecondary: "#FFD83D",
      text: "#101010",
    },
  },
  {
    key: "onam",
    label: "Onam",
    badgeText: "FESTIVAL OF JOY",
    headline: "Happy Onam",
    message:
      "Wishing you a golden harvest of happiness, togetherness, and prosperity this Onam season.",
    design: "popart",
    animation: "float",
    particleType: "petals",
    colors: {
      bg: "#FFFDF5",
      surface: "#FFFFFF",
      accent: "#F59E0B",
      accentSecondary: "#0F766E",
      text: "#101010",
    },
  },
  {
    key: "christmas",
    label: "Christmas",
    badgeText: "SEASON'S GREETINGS",
    headline: "Merry Christmas",
    message:
      "Wishing you cozy moments, kindness, laughter, and a joyful holiday season with everyone dear to you.",
    design: "glass",
    animation: "float",
    particleType: "snow",
    colors: {
      bg: "#0B1E18",
      surface: "#122E25",
      accent: "#EF4444",
      accentSecondary: "#FDE047",
      text: "#F8FAFC",
    },
  },
  {
    key: "valentine",
    label: "Valentine's Day",
    badgeText: "LOVE & KINDNESS",
    headline: "Happy Valentine's Day",
    message:
      "Sending warm wishes celebrating love, friendship, and the people who make every day brighter.",
    design: "corner",
    animation: "float",
    particleType: "hearts",
    colors: {
      bg: "#FFF1F2",
      surface: "#FFFFFF",
      accent: "#E11D48",
      accentSecondary: "#FB7185",
      text: "#1F1215",
    },
  },
  {
    key: "custom",
    label: "Custom Festival",
    badgeText: "SPECIAL OCCASION",
    headline: "Warm Wishes",
    message: "Wishing you happiness, inspiration, and great moments ahead.",
    design: "popart",
    animation: "slam",
    particleType: "confetti",
    colors: {
      bg: "#FFFFFF",
      surface: "#FFFFFF",
      accent: "#FFD83D",
      accentSecondary: "#2457FF",
      text: "#101010",
    },
  },
];

export function getFestivalPreset(key: string): FestivalPreset {
  return FESTIVAL_PRESETS.find((p) => p.key === key) || FESTIVAL_PRESETS[FESTIVAL_PRESETS.length - 1];
}

export type WishRuntimeStatus = "live" | "scheduled" | "ended" | "disabled";

export function getWishStatus(
  wish: Pick<FestivalWish, "enabled" | "startAt" | "endAt">,
  nowMs: number = Date.now()
): WishRuntimeStatus {
  if (!wish.enabled) return "disabled";
  const start = Date.parse(wish.startAt);
  const end = Date.parse(wish.endAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return "disabled";
  if (nowMs < start) return "scheduled";
  if (nowMs > end) return "ended";
  return "live";
}

export function formatRelativeWindow(
  wish: Pick<FestivalWish, "enabled" | "startAt" | "endAt">,
  nowMs: number = Date.now()
): string {
  const status = getWishStatus(wish, nowMs);
  if (status === "disabled") return "Disabled";
  const start = Date.parse(wish.startAt);
  const end = Date.parse(wish.endAt);

  const fmtSpan = (ms: number) => {
    const mins = Math.max(1, Math.round(ms / 60000));
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;
    if (hrs < 48) return remM > 0 ? `${hrs}h ${remM}m` : `${hrs}h`;
    const days = Math.floor(hrs / 24);
    const remH = hrs % 24;
    return remH > 0 ? `${days}d ${remH}h` : `${days}d`;
  };

  if (status === "scheduled") return `Starts in ${fmtSpan(start - nowMs)}`;
  if (status === "live") return `Ends in ${fmtSpan(end - nowMs)}`;
  return `Ended ${fmtSpan(nowMs - end)} ago`;
}

export const DESIGN_OPTIONS: {
  id: WishDesign;
  label: string;
  desc: string;
}[] = [
  { id: "popart", label: "Pop Art Card", desc: "Ink border, hard shadow & bold type" },
  { id: "glass", label: "Festive Glass", desc: "Glowing translucent card with aura" },
  { id: "takeover", label: "Stage Poster", desc: "Full-screen celebratory takeover" },
  { id: "corner", label: "Corner Card", desc: "Non-blocking floating corner card" },
];

export const ANIMATION_OPTIONS: {
  id: WishAnimation;
  label: string;
  desc: string;
}[] = [
  { id: "unfold", label: "Card Unfold", desc: "3D flip like opening an envelope" },
  { id: "slam", label: "Pop Slam", desc: "Snappy spring scale & tilt settle" },
  { id: "wave", label: "Wave Curtain", desc: "Smooth diagonal clip-path sweep" },
  { id: "float", label: "Shimmer Float", desc: "Soft rise with gentle idle drift" },
  { id: "burst", label: "Particle Burst", desc: "Spring entrance + festival particles" },
];

export const PARTICLE_OPTIONS: { id: WishParticleType; label: string }[] = [
  { id: "sparks", label: "Gold Sparks" },
  { id: "confetti", label: "Confetti" },
  { id: "petals", label: "Flower Petals" },
  { id: "snow", label: "Snowflakes" },
  { id: "stars", label: "Twinkling Stars" },
  { id: "hearts", label: "Hearts" },
  { id: "tricolor", label: "Tricolor" },
  { id: "none", label: "None" },
];
