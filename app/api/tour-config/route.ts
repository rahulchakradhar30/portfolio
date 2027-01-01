import { NextResponse } from "next/server";
import { getAdminDb } from "@/app/lib/firebaseAdmin";
import {
  DEFAULT_MERMAID_TOUR,
  normalizeMermaidTourConfig,
} from "@/app/lib/mermaidTourDefaults";
import type { AIProfile } from "@/app/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getAdminDb();
    const snap = await db.collection("site_settings").doc("ai_profile").get();
    const stored = snap.exists ? (snap.data() as Partial<AIProfile>) : {};
    const tour = normalizeMermaidTourConfig(stored.mermaidTour);
    return NextResponse.json({ success: true, tour }, { status: 200 });
  } catch (err) {
    console.error("[API] GET /api/tour-config failed:", err);
    return NextResponse.json(
      { success: true, tour: DEFAULT_MERMAID_TOUR },
      { status: 200 }
    );
  }
}
