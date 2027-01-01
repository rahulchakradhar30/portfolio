import { NextRequest, NextResponse } from "next/server";
import { assertAdminSession } from "@/app/lib/adminAuth";
import { logAdminAudit } from "@/app/lib/adminAudit";
import { enforceRateLimit } from "@/app/lib/rateLimit";
import {
  createFestivalWish,
  getAllFestivalWishes,
} from "@/app/lib/festivalWishesServer";
import type { FestivalWish } from "@/app/lib/types";

export const dynamic = "force-dynamic";

function sanitizeWishPayload(
  body: Record<string, unknown>
): Omit<FestivalWish, "id" | "createdAt" | "updatedAt"> {
  const title = String(body.title || "").trim();
  const mode: FestivalWish["mode"] =
    body.mode === "text" || body.mode === "text_image" || body.mode === "image"
      ? body.mode
      : "text_image";
  const design: FestivalWish["design"] =
    body.design === "popart" ||
    body.design === "glass" ||
    body.design === "takeover" ||
    body.design === "corner"
      ? body.design
      : "popart";
  const animation: FestivalWish["animation"] =
    body.animation === "unfold" ||
    body.animation === "slam" ||
    body.animation === "wave" ||
    body.animation === "float" ||
    body.animation === "burst"
      ? body.animation
      : "slam";
  const frequency: FestivalWish["frequency"] =
    body.frequency === "session" ||
    body.frequency === "daily" ||
    body.frequency === "once" ||
    body.frequency === "always"
      ? body.frequency
      : "session";
  const imageAspect: FestivalWish["imageAspect"] =
    body.imageAspect === "16:9" ||
    body.imageAspect === "4:3" ||
    body.imageAspect === "1:1" ||
    body.imageAspect === "4:5"
      ? body.imageAspect
      : "16:9";
  const colorsRaw = (body.colors || {}) as Record<string, unknown>;

  return {
    title,
    presetKey: String(body.presetKey || "custom").slice(0, 40),
    enabled: body.enabled !== false,
    mode,
    design,
    animation,
    particleType: (String(body.particleType || "confetti") as FestivalWish["particleType"]),
    badgeText: String(body.badgeText || "").trim().slice(0, 60),
    headline: String(body.headline || "").trim().slice(0, 140),
    message: String(body.message || "").trim().slice(0, 800),
    signature: String(body.signature || "").trim().slice(0, 80),
    ctaLabel: String(body.ctaLabel || "").trim().slice(0, 40),
    ctaUrl: String(body.ctaUrl || "").trim().slice(0, 300),
    imageUrl: String(body.imageUrl || "").trim().slice(0, 600),
    imageAlt: String(body.imageAlt || "").trim().slice(0, 140),
    imageAspect,
    startAt: String(body.startAt || ""),
    endAt: String(body.endAt || ""),
    frequency,
    autoCloseSec: Math.max(0, Math.min(60, Math.round(Number(body.autoCloseSec) || 0))),
    priority: Math.max(0, Math.min(999, Math.round(Number(body.priority) || 10))),
    colors: {
      bg: String(colorsRaw.bg || "#FFFFFF"),
      surface: String(colorsRaw.surface || "#FFFFFF"),
      accent: String(colorsRaw.accent || "#FFD83D"),
      accentSecondary: String(colorsRaw.accentSecondary || "#2457FF"),
      text: String(colorsRaw.text || "#101010"),
    },
  };
}

export async function GET(request: NextRequest) {
  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const wishes = await getAllFestivalWishes();
    return NextResponse.json({ success: true, wishes }, { status: 200 });
  } catch (err) {
    console.error("[API] GET /api/admin/wishes failed:", err);
    return NextResponse.json(
      { success: false, error: "Failed to fetch festival wishes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const limit = enforceRateLimit({
    request,
    scope: "admin-wishes-create",
    max: 30,
    windowMs: 60_000,
  });
  if (!limit.ok) return limit.response;

  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const payload = sanitizeWishPayload(body);

    if (!payload.title) {
      return NextResponse.json(
        { success: false, error: "Festival title is required" },
        { status: 400 }
      );
    }

    const startMs = Date.parse(payload.startAt);
    const endMs = Date.parse(payload.endAt);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      return NextResponse.json(
        { success: false, error: "End date & time must be after start date & time" },
        { status: 400 }
      );
    }

    if (payload.mode === "image" && !payload.imageUrl) {
      return NextResponse.json(
        { success: false, error: "Image is required for Image Only mode" },
        { status: 400 }
      );
    }

    if (payload.mode !== "image" && !payload.headline && !payload.message) {
      return NextResponse.json(
        { success: false, error: "Add a headline or wish message" },
        { status: 400 }
      );
    }

    const wish = await createFestivalWish(payload);
    await logAdminAudit({
      request,
      email: auth.decoded.email || "admin",
      action: "wishes.create",
      details: { wishId: wish.id, title: wish.title },
    });

    return NextResponse.json({ success: true, wish }, { status: 201 });
  } catch (err) {
    console.error("[API] POST /api/admin/wishes failed:", err);
    return NextResponse.json(
      { success: false, error: "Failed to create festival wish" },
      { status: 500 }
    );
  }
}
