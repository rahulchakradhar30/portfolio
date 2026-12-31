"use client";

import { useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const CHECK_INTERVAL_MS = 30 * 1000; // Verify every 30s
const HEARTBEAT_INTERVAL_MS = 3 * 60 * 1000; // Keep server activity cookie fresh while active
const LAST_ACTIVITY_KEY = "admin_last_activity_v1";
const CHANNEL_NAME = "admin_session_sync";

function getLastActivity(): number {
  try {
    const raw = localStorage.getItem(LAST_ACTIVITY_KEY);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) ? val : 0;
  } catch {
    return Date.now();
  }
}

function setLastActivity(ts: number) {
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(ts));
  } catch {
    // ignore
  }
}

export default function SessionGuard() {
  const router = useRouter();
  const channelRef = useRef<BroadcastChannel | null>(null);
  const lastHeartbeatRef = useRef<number>(Date.now());
  const loggingOutRef = useRef(false);

  const handleLogout = useCallback(
    async (reason = "inactivity") => {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      try {
        localStorage.removeItem(LAST_ACTIVITY_KEY);
      } catch {
        // ignore
      }
      try {
        if (channelRef.current) {
          channelRef.current.postMessage({ type: "LOGOUT", reason });
        }
        await fetch("/api/admin/auth/logout", { method: "POST" });
      } catch {
        // proceed to redirect even if network failed
      } finally {
        router.replace("/admin/login?expired=true");
      }
    },
    [router]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Immediately check if session went stale while laptop slept / tab was closed
    const initialLast = getLastActivity();
    if (initialLast > 0 && Date.now() - initialLast > INACTIVITY_TIMEOUT_MS) {
      handleLogout("stale_session");
      return;
    }
    setLastActivity(Date.now());

    // 2. Multi-tab instant logout synchronization
    try {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = bc;
      bc.onmessage = (event) => {
        if (event.data?.type === "LOGOUT") {
          loggingOutRef.current = true;
          router.replace("/admin/login?expired=true");
        }
      };
    } catch {
      // BroadcastChannel unsupported
    }

    const onActivity = () => {
      const now = Date.now();
      setLastActivity(now);
      // Slide server-side idle cookie only when user is genuinely active
      if (now - lastHeartbeatRef.current > HEARTBEAT_INTERVAL_MS) {
        lastHeartbeatRef.current = now;
        fetch("/api/admin/auth/me", { method: "GET", cache: "no-store" })
          .then((res) => {
            if (!res.ok) handleLogout("server_expired");
          })
          .catch(() => {});
      }
    };

    const checkExpiry = () => {
      const last = getLastActivity();
      if (Date.now() - last > INACTIVITY_TIMEOUT_MS) {
        handleLogout("inactivity");
        return;
      }
      // Also re-verify server session on laptop wake / periodic tick
      fetch("/api/admin/auth/me", { method: "GET", cache: "no-store" })
        .then((res) => {
          if (!res.ok) handleLogout("server_expired");
        })
        .catch(() => {});
    };

    const activityEvents = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "click",
    ] as const;

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, onActivity, { passive: true });
    });

    const onVisibilityChange = () => {
      if (!document.hidden) {
        checkExpiry();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", checkExpiry);

    const interval = window.setInterval(checkExpiry, CHECK_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, onActivity);
      });
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", checkExpiry);
      if (channelRef.current) {
        channelRef.current.close();
      }
    };
  }, [handleLogout, router]);

  return null;
}
