import { getAdminDb } from "./firebaseAdmin";
import type { FestivalWish } from "./types";

const COLLECTION = "festivalWishes";

function normalizeWish(id: string, raw: Record<string, unknown>): FestivalWish {
  const colorsRaw = (raw.colors || {}) as Record<string, unknown>;
  return {
    id,
    title: String(raw.title || "Untitled Wish"),
    presetKey: String(raw.presetKey || "custom"),
    enabled: raw.enabled !== false,
    mode:
      raw.mode === "text" || raw.mode === "text_image" || raw.mode === "image"
        ? raw.mode
        : "text_image",
    design:
      raw.design === "popart" ||
      raw.design === "glass" ||
      raw.design === "takeover" ||
      raw.design === "corner"
        ? raw.design
        : "popart",
    animation:
      raw.animation === "unfold" ||
      raw.animation === "slam" ||
      raw.animation === "wave" ||
      raw.animation === "float" ||
      raw.animation === "burst"
        ? raw.animation
        : "slam",
    particleType:
      typeof raw.particleType === "string"
        ? (raw.particleType as FestivalWish["particleType"])
        : "confetti",
    badgeText: typeof raw.badgeText === "string" ? raw.badgeText : "",
    headline: String(raw.headline || ""),
    message: String(raw.message || ""),
    signature: typeof raw.signature === "string" ? raw.signature : "",
    ctaLabel: typeof raw.ctaLabel === "string" ? raw.ctaLabel : "",
    ctaUrl: typeof raw.ctaUrl === "string" ? raw.ctaUrl : "",
    imageUrl: typeof raw.imageUrl === "string" ? raw.imageUrl : "",
    imageAlt: typeof raw.imageAlt === "string" ? raw.imageAlt : "",
    imageAspect:
      raw.imageAspect === "16:9" ||
      raw.imageAspect === "4:3" ||
      raw.imageAspect === "1:1" ||
      raw.imageAspect === "4:5"
        ? raw.imageAspect
        : "16:9",
    startAt: String(raw.startAt || ""),
    endAt: String(raw.endAt || ""),
    frequency:
      raw.frequency === "session" ||
      raw.frequency === "daily" ||
      raw.frequency === "once" ||
      raw.frequency === "always"
        ? raw.frequency
        : "session",
    autoCloseSec:
      typeof raw.autoCloseSec === "number" && Number.isFinite(raw.autoCloseSec)
        ? Math.max(0, Math.min(60, Math.round(raw.autoCloseSec)))
        : 0,
    priority:
      typeof raw.priority === "number" && Number.isFinite(raw.priority)
        ? Math.round(raw.priority)
        : 10,
    colors: {
      bg: typeof colorsRaw.bg === "string" ? colorsRaw.bg : "#FFFFFF",
      surface: typeof colorsRaw.surface === "string" ? colorsRaw.surface : "#FFFFFF",
      accent: typeof colorsRaw.accent === "string" ? colorsRaw.accent : "#FFD83D",
      accentSecondary:
        typeof colorsRaw.accentSecondary === "string"
          ? colorsRaw.accentSecondary
          : "#2457FF",
      text: typeof colorsRaw.text === "string" ? colorsRaw.text : "#101010",
    },
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : undefined,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
  };
}

export async function getAllFestivalWishes(): Promise<FestivalWish[]> {
  try {
    const db = getAdminDb();
    const snap = await db.collection(COLLECTION).get();
    const items = snap.docs.map((doc) =>
      normalizeWish(doc.id, (doc.data() || {}) as Record<string, unknown>)
    );
    return items.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return Date.parse(b.startAt || "0") - Date.parse(a.startAt || "0");
    });
  } catch (err) {
    console.error("[festivalWishes] getAll failed:", err);
    return [];
  }
}

export async function getActiveFestivalWishes(
  nowMs: number = Date.now()
): Promise<FestivalWish[]> {
  const all = await getAllFestivalWishes();
  return all
    .filter((w) => {
      if (!w.enabled) return false;
      const start = Date.parse(w.startAt);
      const end = Date.parse(w.endAt);
      if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
      return nowMs >= start && nowMs <= end;
    })
    .sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      return Date.parse(a.endAt) - Date.parse(b.endAt);
    });
}

export async function createFestivalWish(
  input: Omit<FestivalWish, "id" | "createdAt" | "updatedAt">
): Promise<FestivalWish> {
  const db = getAdminDb();
  const now = new Date().toISOString();
  const payload = { ...input, createdAt: now, updatedAt: now };
  const ref = await db.collection(COLLECTION).add(payload);
  return normalizeWish(ref.id, payload as unknown as Record<string, unknown>);
}

export async function updateFestivalWish(
  id: string,
  updates: Partial<Omit<FestivalWish, "id" | "createdAt">>
): Promise<FestivalWish | null> {
  const db = getAdminDb();
  const ref = db.collection(COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const now = new Date().toISOString();
  const merged = { ...updates, updatedAt: now };
  await ref.set(merged, { merge: true });
  const updated = await ref.get();
  return normalizeWish(updated.id, (updated.data() || {}) as Record<string, unknown>);
}

export async function deleteFestivalWish(id: string): Promise<boolean> {
  const db = getAdminDb();
  const ref = db.collection(COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) return false;
  await ref.delete();
  return true;
}
