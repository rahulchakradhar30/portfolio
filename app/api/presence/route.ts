import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const TTL_MS = 60_000;
const ACTIVE_TABS = new Map<string, number>();

function prune(now: number) {
  for (const [id, lastSeen] of ACTIVE_TABS.entries()) {
    if (now - lastSeen > TTL_MS) {
      ACTIVE_TABS.delete(id);
    }
  }
}

export async function POST(request: NextRequest) {
  const now = Date.now();
  prune(now);

  try {
    const body = (await request.json().catch(() => ({}))) as { tabId?: string };
    const tabId = typeof body.tabId === "string" ? body.tabId.slice(0, 64) : "";
    if (tabId) {
      ACTIVE_TABS.set(tabId, now);
    }
  } catch {
    // ignore malformed heartbeat
  }

  return NextResponse.json(
    { success: true, count: Math.max(1, ACTIVE_TABS.size) },
    { status: 200 }
  );
}
