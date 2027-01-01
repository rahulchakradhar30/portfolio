import { NextRequest, NextResponse } from "next/server";
import { assertAdminSession } from "@/app/lib/adminAuth";
import { logAdminAudit } from "@/app/lib/adminAudit";
import { enforceRateLimit } from "@/app/lib/rateLimit";
import {
  deleteFestivalWish,
  updateFestivalWish,
} from "@/app/lib/festivalWishesServer";
import type { FestivalWish } from "@/app/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const limit = enforceRateLimit({
    request,
    scope: "admin-wishes-update",
    max: 60,
    windowMs: 60_000,
  });
  if (!limit.ok) return limit.response;

  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<FestivalWish>;

    if (body.startAt && body.endAt) {
      const startMs = Date.parse(body.startAt);
      const endMs = Date.parse(body.endAt);
      if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
        return NextResponse.json(
          { success: false, error: "End date & time must be after start date & time" },
          { status: 400 }
        );
      }
    }

    const updated = await updateFestivalWish(id, body);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Wish not found" },
        { status: 404 }
      );
    }

    await logAdminAudit({
      request,
      email: auth.decoded.email || "admin",
      action: "wishes.update",
      details: { wishId: id, title: updated.title },
    });

    return NextResponse.json({ success: true, wish: updated }, { status: 200 });
  } catch (err) {
    console.error("[API] PATCH /api/admin/wishes/[id] failed:", err);
    return NextResponse.json(
      { success: false, error: "Failed to update festival wish" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const limit = enforceRateLimit({
    request,
    scope: "admin-wishes-delete",
    max: 30,
    windowMs: 60_000,
  });
  if (!limit.ok) return limit.response;

  const auth = await assertAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const ok = await deleteFestivalWish(id);
    if (!ok) {
      return NextResponse.json(
        { success: false, error: "Wish not found" },
        { status: 404 }
      );
    }

    await logAdminAudit({
      request,
      email: auth.decoded.email || "admin",
      action: "wishes.delete",
      details: { wishId: id },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("[API] DELETE /api/admin/wishes/[id] failed:", err);
    return NextResponse.json(
      { success: false, error: "Failed to delete festival wish" },
      { status: 500 }
    );
  }
}
