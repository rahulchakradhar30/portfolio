"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Globe,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";

type ActivityLog = {
  id: string;
  action: string;
  email?: string;
  ip?: string;
  status?: string;
  path?: string;
  details?: Record<string, unknown>;
  timestamp?: string;
};

type LogView = "all" | "login" | "failed";

function isLoginEvent(log: ActivityLog): boolean {
  const act = String(log.action || "").toLowerCase();
  const path = String(log.path || "").toLowerCase();
  return (
    act.startsWith("auth.") ||
    act.includes("login") ||
    act.includes("logout") ||
    act.includes("otp") ||
    act.includes("totp") ||
    act.includes("passkey") ||
    act.includes("bot") ||
    path.includes("/api/admin/auth/")
  );
}

function isFailedEvent(log: ActivityLog): boolean {
  const st = String(log.status || "").toLowerCase();
  const act = String(log.action || "").toLowerCase();
  return st === "error" || st === "failed" || st === "blocked" || act.includes("failed") || act.includes("blocked");
}

export default function ActivityTab() {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<LogView>("login");

  const loadActivities = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/activity", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setActivities(data.activities || []);
      }
    } catch (error) {
      console.error("Error loading activities:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const loginLogs = useMemo(() => activities.filter(isLoginEvent), [activities]);
  const failedLogs = useMemo(() => activities.filter(isFailedEvent), [activities]);

  const displayedLogs =
    view === "login" ? loginLogs : view === "failed" ? failedLogs : activities;

  const loginSuccessCount = useMemo(
    () => loginLogs.filter((l) => !isFailedEvent(l)).length,
    [loginLogs]
  );
  const loginFailedCount = useMemo(
    () => loginLogs.filter(isFailedEvent).length,
    [loginLogs]
  );

  return (
    <div className="space-y-5">
      {/* Header + View Switcher */}
      <div className="paper-card flex flex-col gap-4 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between md:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[var(--foreground)] bg-[var(--accent)] text-white shadow-[4px_4px_0_0_rgba(47,36,27,0.12)]">
            {view === "login" ? <ShieldCheck size={20} /> : view === "failed" ? <ShieldAlert size={20} /> : <Activity size={20} />}
          </div>
          <h2 className="text-2xl font-black tracking-tight text-[var(--foreground)]">
            {view === "login" ? "Login Audit Logs" : view === "failed" ? "Failed & Blocked" : "Activity Logs"}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "login" as const, label: `Login Logs (${loginLogs.length})` },
              { id: "failed" as const, label: `Failed / Blocked (${failedLogs.length})` },
              { id: "all" as const, label: `All Activity (${activities.length})` },
            ]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition ${
                view === tab.id
                  ? "border-[var(--foreground)] bg-[var(--accent)] text-white"
                  : "border-[var(--foreground)]/12 bg-[var(--surface)] text-[var(--foreground)]/75 hover:bg-[var(--surface-soft)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={loadActivities}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--foreground)]/18 bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-soft)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Compact Login Security KPIs */}
      {view === "login" && (
        <div className="grid grid-cols-3 gap-3">
          <div className="paper-card p-3.5 shadow-none">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--foreground)]/55">
              Total Events
            </p>
            <p className="mt-1 text-xl font-black tabular-nums text-[var(--foreground)]">
              {loginLogs.length}
            </p>
          </div>
          <div className="paper-card p-3.5 shadow-none">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Verified Logins
            </p>
            <p className="mt-1 text-xl font-black tabular-nums text-emerald-700">
              {loginSuccessCount}
            </p>
          </div>
          <div className="paper-card p-3.5 shadow-none">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
              Failed / Blocked
            </p>
            <p className="mt-1 text-xl font-black tabular-nums text-rose-700">
              {loginFailedCount}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--foreground)]/20 border-t-[var(--accent)]" />
        </div>
      ) : displayedLogs.length === 0 ? (
        <div className="paper-card rounded-2xl border-dashed py-12 text-center text-sm font-semibold text-[var(--foreground)]/60 shadow-none">
          No logs recorded in this view yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {displayedLogs.map((activity, i) => {
            const failed = isFailedEvent(activity);
            const method =
              activity.details && typeof activity.details.method === "string"
                ? activity.details.method
                : null;
            return (
              <motion.div
                key={activity.id || i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.025, 0.25) }}
                className={`paper-card p-4 shadow-none ${
                  failed ? "border-rose-300 bg-rose-50/40" : ""
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {failed ? (
                        <AlertCircle size={16} className="text-rose-600 shrink-0" />
                      ) : (
                        <CheckCircle size={16} className="text-emerald-600 shrink-0" />
                      )}
                      <p className="font-bold text-sm text-[var(--foreground)] break-all">
                        {activity.action}
                      </p>
                      {method && (
                        <span className="rounded-md border border-[var(--foreground)]/15 bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
                          {method}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--foreground)]/70">
                      {activity.email && (
                        <div className="flex items-center gap-1.5">
                          <User size={13} className="text-[var(--foreground)]/40" />
                          <span>{activity.email}</span>
                        </div>
                      )}
                      {activity.ip && (
                        <div className="flex items-center gap-1.5">
                          <Globe size={13} className="text-[var(--foreground)]/40" />
                          <span className="font-mono">{activity.ip}</span>
                        </div>
                      )}
                      {activity.path && (
                        <div className="rounded-full border border-[var(--foreground)]/10 bg-[var(--surface-soft)] px-2 py-0.5 font-mono text-[11px]">
                          {activity.path}
                        </div>
                      )}
                    </div>

                    {activity.details && Object.keys(activity.details).length > 0 && (
                      <div className="mt-1.5 overflow-x-auto rounded-xl border border-[var(--foreground)]/10 bg-[var(--surface-soft)] p-2.5 text-[11px] font-mono text-[var(--foreground)]/72">
                        {JSON.stringify(activity.details, null, 2)}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 text-xs font-medium text-[var(--foreground)]/55">
                    {activity.timestamp ? new Date(activity.timestamp).toLocaleString() : "N/A"}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
