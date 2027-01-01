import { NextResponse } from "next/server";
import { getActiveFestivalWishes } from "@/app/lib/festivalWishesServer";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const wishes = await getActiveFestivalWishes(Date.now());
    return NextResponse.json(
      { success: true, wishes, serverTime: new Date().toISOString() },
      { status: 200 }
    );
  } catch (err) {
    console.error("[API] GET /api/wishes failed:", err);
    return NextResponse.json(
      { success: false, wishes: [], error: "Failed to load active wishes" },
      { status: 500 }
    );
  }
}
