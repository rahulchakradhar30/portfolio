"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Award,
  BrainCircuit,
  Briefcase,
  ExternalLink,
  FileText,
  Film,
  FolderKanban,
  Globe,
  Inbox,
  KeyRound,
  Layers,
  LayoutTemplate,
  LogOut,
  Menu,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PartyPopper,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type { AdminUser } from "@/app/lib/types";

export interface AdminTabDefinition {
  id: string;
  label: string;
  shortLabel?: string;
  group: "Overview" | "Content" | "Inbox" | "Appearance" | "System";
  icon: React.ComponentType<{ className?: string }>;
}

export const ADMIN_TABS: AdminTabDefinition[] = [
  { id: "builder", label: "Page Builder", shortLabel: "Builder", group: "Overview", icon: LayoutTemplate },

  { id: "content", label: "Site Content", shortLabel: "Content", group: "Content", icon: FileText },
  { id: "projects", label: "Projects", shortLabel: "Projects", group: "Content", icon: FolderKanban },
  { id: "experience", label: "Experience", shortLabel: "Exp", group: "Content", icon: Briefcase },
  { id: "skills", label: "Skills", shortLabel: "Skills", group: "Content", icon: Layers },
  { id: "certifications", label: "Certifications", shortLabel: "Certs", group: "Content", icon: Award },

  { id: "messages", label: "Messages", shortLabel: "Messages", group: "Inbox", icon: Inbox },
  { id: "hireRequests", label: "Hire Requests", shortLabel: "Hire", group: "Inbox", icon: Briefcase },

  { id: "themes", label: "Themes", shortLabel: "Themes", group: "Appearance", icon: Palette },
  { id: "glassmorphism", label: "Surface & Glass", shortLabel: "Glass", group: "Appearance", icon: SlidersHorizontal },
  { id: "animations", label: "Motion", shortLabel: "Motion", group: "Appearance", icon: Sparkles },
  { id: "intro", label: "Intro Sequence", shortLabel: "Intro", group: "Appearance", icon: Film },
  { id: "wishes", label: "Festival Wishes", shortLabel: "Wishes", group: "Appearance", icon: PartyPopper },
  { id: "proofMode", label: "Proof Mode", shortLabel: "Proof", group: "Appearance", icon: ShieldCheck },

  { id: "seo", label: "SEO", shortLabel: "SEO", group: "System", icon: Globe },
  { id: "secrets", label: "Secrets & Env", shortLabel: "Secrets", group: "System", icon: KeyRound },
  { id: "aiTraining", label: "AI Training", shortLabel: "AI", group: "System", icon: BrainCircuit },
  { id: "users", label: "Access & Users", shortLabel: "Users", group: "System", icon: Users },
  { id: "activity", label: "Audit Logs", shortLabel: "Logs", group: "System", icon: Activity },
  { id: "settings", label: "Settings", shortLabel: "Settings", group: "System", icon: Settings },
];

const GROUP_ORDER: AdminTabDefinition["group"][] = [
  "Overview",
  "Content",
  "Inbox",
  "Appearance",
  "System",
];

type DesktopSidebarMode = "expanded" | "collapsed" | "hidden";
const SIDEBAR_STORAGE_KEY = "admin_sidebar_mode_v1";

function formatBadgeCount(count: number): string {
  return count > 9 ? "9+" : String(count);
}

interface AdminShellProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  adminUser: AdminUser | null;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function AdminShell({
  activeTab,
  onSelectTab,
  adminUser,
  onLogout,
  children,
}: AdminShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopMode, setDesktopMode] = useState<DesktopSidebarMode>(() => {
    if (typeof window === "undefined") return "expanded";
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "expanded" || saved === "collapsed" || saved === "hidden") {
        return saved;
      }
    } catch {
      // ignore
    }
    return "expanded";
  });
  const [navQuery, setNavQuery] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [unreadCounts, setUnreadCounts] = useState<{ messages: number; hireRequests: number }>({
    messages: 0,
    hireRequests: 0,
  });

  // Global Ctrl+K / Cmd+K Quick Jump Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        setPaletteQuery("");
      } else if (e.key === "Escape" && paletteOpen) {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [paletteOpen]);

  const paletteItems = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    return ADMIN_TABS.filter(
      (t) =>
        !q ||
        t.label.toLowerCase().includes(q) ||
        t.group.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
    );
  }, [paletteQuery]);

  const updateDesktopMode = (mode: DesktopSidebarMode) => {
    setDesktopMode(mode);
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let active = true;
    const fetchCounts = async () => {
      try {
        const [msgRes, hireRes] = await Promise.all([
          fetch("/api/admin/messages", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch("/api/admin/hire", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);
        if (!active) return;

        setUnreadCounts({
          messages: Array.isArray(msgRes?.messages)
            ? msgRes.messages.filter((m: { read?: boolean }) => !m.read).length
            : 0,
          hireRequests: Array.isArray(hireRes?.hireRequests)
            ? hireRes.hireRequests.filter((h: { read?: boolean }) => !h.read).length
            : 0,
        });
      } catch {
        // ignore
      }
    };

    fetchCounts();
    const interval = window.setInterval(fetchCounts, 45_000);
    const onRefresh = () => fetchCounts();
    window.addEventListener("admin-unread-updated", onRefresh);
    window.addEventListener("focus", onRefresh);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("admin-unread-updated", onRefresh);
      window.removeEventListener("focus", onRefresh);
    };
  }, [activeTab]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mobileOpen) setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const currentTab = useMemo(
    () => ADMIN_TABS.find((t) => t.id === activeTab) || ADMIN_TABS[0],
    [activeTab]
  );

  const filteredGroups = useMemo(() => {
    const q = navQuery.trim().toLowerCase();
    return GROUP_ORDER.map((group) => ({
      group,
      items: ADMIN_TABS.filter(
        (t) =>
          t.group === group &&
          (!q ||
            t.label.toLowerCase().includes(q) ||
            t.group.toLowerCase().includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [navQuery]);

  const getTabBadge = (tabId: string): number => {
    if (tabId === "messages") return unreadCounts.messages;
    if (tabId === "hireRequests") return unreadCounts.hireRequests;
    return 0;
  };

  const quickBottomTabs = [
    ADMIN_TABS.find((t) => t.id === "content")!,
    ADMIN_TABS.find((t) => t.id === "messages")!,
    ADMIN_TABS.find((t) => t.id === "hireRequests")!,
    ADMIN_TABS.find((t) => t.id === "projects")!,
  ];

  const handleNavClick = (tabId: string) => {
    onSelectTab(tabId);
    setMobileOpen(false);
  };

  const userInitial = (adminUser?.name || adminUser?.email || "A").slice(0, 1).toUpperCase();
  const userEmail = adminUser?.email || "";
  const userDisplay = adminUser?.name && adminUser.name !== "Admin" ? adminUser.name : userEmail.split("@")[0] || "Admin";

  return (
    <div className="flex min-h-[100dvh] w-full bg-[#FAFAFA] text-[#111111]">
      {/* Desktop Sidebar — Clean Hairline Vercel/Linear Rail */}
      <aside
        aria-label="Admin Navigation"
        className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-[100dvh] border-r border-black/[0.08] bg-white transition-[width,opacity] duration-200 overflow-hidden ${
          desktopMode === "expanded"
            ? "lg:w-[244px] opacity-100"
            : desktopMode === "collapsed"
            ? "lg:w-[64px] opacity-100"
            : "lg:w-0 opacity-0 border-r-0 pointer-events-none"
        }`}
      >
        {/* Minimal Typographic Wordmark */}
        <div
          className={`flex h-14 shrink-0 items-center border-b border-black/[0.07] ${
            desktopMode === "collapsed" ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {desktopMode === "expanded" ? (
            <button
              type="button"
              onClick={() => handleNavClick("content")}
              className="flex items-baseline gap-1.5 text-left"
            >
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#111111]">
                rahul
              </span>
              <span className="text-[12px] font-medium text-black/35">/</span>
              <span className="text-[12px] font-medium text-black/55">studio</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => updateDesktopMode("expanded")}
              title="Expand sidebar"
              className="text-[15px] font-semibold tracking-[-0.02em] text-[#111111] hover:opacity-70 transition"
            >
              r.
            </button>
          )}

          {desktopMode === "expanded" && (
            <button
              type="button"
              onClick={() => updateDesktopMode("collapsed")}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="rounded-md p-1 text-black/40 hover:bg-black/[0.05] hover:text-black/80 transition"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Quiet Search */}
        {desktopMode === "expanded" && (
          <div className="px-3 pt-3 pb-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-black/35" strokeWidth={1.75} />
              <input
                type="text"
                value={navQuery}
                onChange={(e) => setNavQuery(e.target.value)}
                placeholder="Jump to..."
                className="w-full rounded-md border border-black/[0.09] bg-[#FAFAFA] py-1.5 pl-8 pr-7 text-[12px] text-[#111111] placeholder:text-black/35 focus:border-black/25 focus:bg-white focus:outline-none transition"
              />
              {navQuery && (
                <button
                  type="button"
                  onClick={() => setNavQuery("")}
                  aria-label="Clear filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-black/35 hover:text-black/70"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-5">
          {filteredGroups.map(({ group, items }) => (
            <div key={group} className="space-y-0.5">
              {desktopMode === "expanded" && (
                <p className="px-2.5 pb-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-black/38">
                  {group}
                </p>
              )}
              {items.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                const badgeCount = getTabBadge(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleNavClick(tab.id)}
                    title={
                      desktopMode === "collapsed"
                        ? `${tab.label}${badgeCount > 0 ? ` (${formatBadgeCount(badgeCount)})` : ""}`
                        : undefined
                    }
                    className={`group relative flex w-full items-center rounded-md text-[13px] transition-colors ${
                      desktopMode === "collapsed"
                        ? "justify-center h-9 px-0"
                        : "gap-2.5 px-2.5 py-1.5"
                    } ${
                      isActive
                        ? "bg-black/[0.06] font-medium text-[#111111]"
                        : "font-normal text-black/62 hover:bg-black/[0.035] hover:text-[#111111]"
                    }`}
                  >
                    {isActive && desktopMode === "expanded" && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#111111]"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? "text-[#111111]" : "text-black/45 group-hover:text-black/75"
                      }`}
                    />
                    {desktopMode === "expanded" && (
                      <>
                        <span className="flex-1 truncate text-left">{tab.label}</span>
                        {badgeCount > 0 && (
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-[1px] text-[10px] font-semibold leading-4 tabular-nums ${
                              tab.id === "hireRequests"
                                ? "bg-[#2457FF]/12 text-[#2457FF]"
                                : "bg-rose-500/12 text-rose-600"
                            }`}
                          >
                            {formatBadgeCount(badgeCount)}
                          </span>
                        )}
                      </>
                    )}
                    {desktopMode === "collapsed" && badgeCount > 0 && (
                      <span
                        className={`absolute top-0.5 right-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[8px] font-bold leading-none text-white tabular-nums ${
                          tab.id === "hireRequests" ? "bg-[#2457FF]" : "bg-rose-500"
                        }`}
                      >
                        {formatBadgeCount(badgeCount)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Compact Account Footer with Inline Sign Out */}
        <div className="shrink-0 border-t border-black/[0.07] p-2.5">
          {desktopMode === "expanded" ? (
            <div className="flex items-center gap-2.5 rounded-md px-1.5 py-1.5 hover:bg-black/[0.03] transition">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[11px] font-semibold text-white">
                {userInitial}
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-[12px] font-medium text-[#111111]">{userDisplay}</p>
                <p className="truncate text-[10.5px] text-black/45">{userEmail}</p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="shrink-0 rounded-md p-1.5 text-black/40 hover:bg-rose-50 hover:text-rose-600 transition"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateDesktopMode("expanded")}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="flex h-8 w-8 items-center justify-center rounded-md text-black/45 hover:bg-black/[0.05] hover:text-black"
              >
                <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-md text-black/45 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="admin-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[2px] lg:hidden"
            />
            <motion.aside
              key="admin-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Mobile Admin Navigation"
              className="fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-[min(82vw,288px)] flex-col border-r border-black/[0.08] bg-white shadow-2xl lg:hidden"
            >
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-black/[0.07] px-4">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#111111]">
                    rahul
                  </span>
                  <span className="text-[12px] text-black/35">/</span>
                  <span className="text-[12px] font-medium text-black/55">studio</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="rounded-md p-1.5 text-black/50 hover:bg-black/[0.05] hover:text-black"
                >
                  <X className="h-4.5 w-4.5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="px-3 pt-3 pb-1">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-black/35" />
                  <input
                    type="text"
                    value={navQuery}
                    onChange={(e) => setNavQuery(e.target.value)}
                    placeholder="Jump to..."
                    className="w-full rounded-md border border-black/[0.09] bg-[#FAFAFA] py-2 pl-8 pr-8 text-[13px] text-[#111111] placeholder:text-black/35 focus:border-black/25 focus:bg-white focus:outline-none"
                  />
                  {navQuery && (
                    <button
                      type="button"
                      onClick={() => setNavQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-black/40"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
                {filteredGroups.map(({ group, items }) => (
                  <div key={group} className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-black/38">
                      {group}
                    </p>
                    {items.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      const badgeCount = getTabBadge(tab.id);
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => handleNavClick(tab.id)}
                          className={`relative flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[13.5px] transition ${
                            isActive
                              ? "bg-black/[0.06] font-medium text-[#111111]"
                              : "font-normal text-black/68 hover:bg-black/[0.035]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{tab.label}</span>
                          </span>
                          {badgeCount > 0 && (
                            <span
                              className={`shrink-0 rounded-full px-1.5 py-[1px] text-[10px] font-semibold leading-4 tabular-nums ${
                                tab.id === "hireRequests"
                                  ? "bg-[#2457FF]/12 text-[#2457FF]"
                                  : "bg-rose-500/12 text-rose-600"
                              }`}
                            >
                              {formatBadgeCount(badgeCount)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>

              <div className="shrink-0 border-t border-black/[0.07] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2">
                <div className="flex items-center gap-2.5 px-1">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[11px] font-semibold text-white">
                    {userInitial}
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-[12.5px] font-medium text-[#111111]">{userDisplay}</p>
                    <p className="truncate text-[10.5px] text-black/45">{userEmail}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <Link
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-md border border-black/[0.1] bg-[#FAFAFA] py-2 text-[12px] font-medium text-[#111111] hover:bg-black/[0.04]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Live site
                  </Link>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex items-center justify-center gap-1.5 rounded-md border border-black/[0.1] bg-[#FAFAFA] py-2 text-[12px] font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Flat Hairline Top Header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-black/[0.08] bg-white/90 px-3.5 backdrop-blur-md md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-md p-1.5 text-black/70 hover:bg-black/[0.05] lg:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>

            {desktopMode === "hidden" && (
              <button
                type="button"
                onClick={() => updateDesktopMode("expanded")}
                title="Show sidebar"
                aria-label="Show sidebar"
                className="hidden lg:inline-flex items-center justify-center rounded-md p-1.5 text-black/55 hover:bg-black/[0.05] hover:text-black transition"
              >
                <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}

            <div className="flex items-center gap-1.5 min-w-0 text-[13px]">
              <span className="hidden sm:inline font-normal text-black/42">
                {currentTab.group}
              </span>
              <span className="hidden sm:inline text-black/25">/</span>
              <h1 className="truncate font-semibold tracking-[-0.01em] text-[#111111]">
                {currentTab.label}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Quick Jump Command Palette Trigger (Ctrl+K) */}
            <button
              type="button"
              onClick={() => {
                setPaletteQuery("");
                setPaletteOpen(true);
              }}
              aria-label="Quick jump to any admin page"
              className="inline-flex items-center gap-2 rounded-md border border-black/[0.1] bg-[#FAFAFA] px-2.5 py-1.5 text-[12px] text-black/55 hover:border-black/25 hover:bg-white hover:text-[#111111] transition"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden md:inline">Jump to...</span>
              <kbd className="hidden lg:inline rounded border border-black/[0.12] bg-white px-1 py-0.2 text-[10px] font-medium text-black/45">
                Ctrl K
              </kbd>
            </button>

            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-black/[0.1] bg-white px-2.5 py-1.5 text-[12px] font-medium text-black/70 hover:border-black/25 hover:text-[#111111] transition"
            >
              <span>Live site</span>
              <ExternalLink className="h-3 w-3 text-black/45" />
            </Link>

            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              aria-label="Sign out"
              className="hidden sm:inline-flex lg:hidden items-center justify-center rounded-md p-1.5 text-black/55 hover:bg-rose-50 hover:text-rose-600 transition"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 min-w-0 overflow-x-hidden px-3.5 py-4 pb-20 sm:px-6 sm:py-6 md:pb-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Ctrl+K Quick Jump Command Palette */}
      <AnimatePresence>
        {paletteOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setPaletteOpen(false)}
            className="fixed inset-0 z-[100] flex items-start justify-center bg-black/35 px-3 pt-[12vh] backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: -6 }}
              transition={{ duration: 0.14 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-xl border border-black/15 bg-white shadow-2xl"
            >
              <div className="flex items-center gap-2.5 border-b border-black/[0.08] px-3.5 py-3">
                <Search className="h-4 w-4 text-black/40 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={paletteQuery}
                  onChange={(e) => setPaletteQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && paletteItems[0]) {
                      handleNavClick(paletteItems[0].id);
                      setPaletteOpen(false);
                    }
                  }}
                  placeholder="Jump to any admin page (e.g. projects, messages, seo)..."
                  className="flex-1 bg-transparent text-sm text-[#111111] placeholder:text-black/38 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPaletteOpen(false)}
                  className="rounded p-1 text-black/40 hover:bg-black/[0.05] hover:text-black"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto p-1.5">
                {paletteItems.length === 0 ? (
                  <p className="px-3 py-6 text-center text-xs text-black/45">
                    No matching admin pages.
                  </p>
                ) : (
                  paletteItems.map((tab) => {
                    const Icon = tab.icon;
                    const badge = getTabBadge(tab.id);
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          handleNavClick(tab.id);
                          setPaletteOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition ${
                          isActive
                            ? "bg-black/[0.06] font-medium text-[#111111]"
                            : "text-black/75 hover:bg-black/[0.04]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-black/45" />
                          <span>{tab.label}</span>
                          <span className="text-[11px] text-black/35">{tab.group}</span>
                        </span>
                        {badge > 0 && (
                          <span
                            className={`rounded-full px-1.5 py-[1px] text-[10px] font-semibold tabular-nums ${
                              tab.id === "hireRequests"
                                ? "bg-[#2457FF]/12 text-[#2457FF]"
                                : "bg-rose-500/12 text-rose-600"
                            }`}
                          >
                            {formatBadgeCount(badge)}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ultra-Clean Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex items-stretch justify-around border-t border-black/[0.08] bg-white/95 px-1 pt-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
      >
        {quickBottomTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const badgeCount = getTabBadge(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavClick(tab.id)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] transition ${
                isActive ? "font-semibold text-[#111111]" : "font-medium text-black/48"
              }`}
            >
              <span className="relative inline-flex">
                <Icon className="h-[18px] w-[18px]" />
                {badgeCount > 0 && (
                  <span
                    className={`absolute -top-1 -right-2 flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[8px] font-bold leading-none text-white tabular-nums ${
                      tab.id === "hireRequests" ? "bg-[#2457FF]" : "bg-rose-500"
                    }`}
                  >
                    {formatBadgeCount(badgeCount)}
                  </span>
                )}
              </span>
              <span className="truncate">{tab.shortLabel || tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium text-black/48"
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
