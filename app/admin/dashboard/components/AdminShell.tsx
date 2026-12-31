"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Award,
  BarChart3,
  Briefcase,
  ChevronRight,
  Edit2,
  ExternalLink,
  Film,
  Globe,
  Layers,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Palette,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type { AdminUser } from "@/app/lib/types";

function formatBadgeCount(count: number): string {
  return count > 9 ? "9+" : String(count);
}

export interface AdminTabDefinition {
  id: string;
  label: string;
  shortLabel?: string;
  group: "Core" | "Portfolio" | "Communication" | "Appearance" | "System";
  icon: React.ComponentType<{ className?: string }>;
}

export const ADMIN_TABS: AdminTabDefinition[] = [
  // Core
  { id: "overview", label: "Overview", shortLabel: "Home", group: "Core", icon: BarChart3 },
  { id: "builder", label: "Homepage Builder", shortLabel: "Builder", group: "Core", icon: LayoutGrid },
  { id: "content", label: "Content Copy", shortLabel: "Copy", group: "Core", icon: Edit2 },
  // Portfolio
  { id: "projects", label: "Projects", shortLabel: "Projects", group: "Portfolio", icon: Plus },
  { id: "experience", label: "Experience", shortLabel: "Exp", group: "Portfolio", icon: Briefcase },
  { id: "skills", label: "Skills Grid", shortLabel: "Skills", group: "Portfolio", icon: Layers },
  { id: "certifications", label: "Certifications", shortLabel: "Certs", group: "Portfolio", icon: Award },
  // Communication
  { id: "messages", label: "Contact Messages", shortLabel: "Inbox", group: "Communication", icon: Mail },
  { id: "hireRequests", label: "Hire Requests", shortLabel: "Hire", group: "Communication", icon: Briefcase },
  // Appearance
  { id: "themes", label: "Color Themes", shortLabel: "Themes", group: "Appearance", icon: Palette },
  { id: "glassmorphism", label: "Glass Design", shortLabel: "Glass", group: "Appearance", icon: Layers },
  { id: "animations", label: "Animation Prefs", shortLabel: "Motion", group: "Appearance", icon: Sparkles },
  { id: "intro", label: "Cinematic Intro", shortLabel: "Intro", group: "Appearance", icon: Film },
  { id: "proofMode", label: "Proof Mode", shortLabel: "Proof", group: "Appearance", icon: Sparkles },
  // System
  { id: "seo", label: "SEO Settings", shortLabel: "SEO", group: "System", icon: Globe },
  { id: "users", label: "Admin Users", shortLabel: "Users", group: "System", icon: Users },
  { id: "activity", label: "Audit Logs", shortLabel: "Logs", group: "System", icon: Activity },
  { id: "settings", label: "System & Media", shortLabel: "Settings", group: "System", icon: SettingsIcon },
];

const GROUP_ORDER: AdminTabDefinition["group"][] = [
  "Core",
  "Portfolio",
  "Communication",
  "Appearance",
  "System",
];

type DesktopSidebarMode = "expanded" | "collapsed" | "hidden";
const SIDEBAR_STORAGE_KEY = "admin_sidebar_mode_v1";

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
  const [desktopMode, setDesktopMode] = useState<DesktopSidebarMode>("expanded");
  const [navQuery, setNavQuery] = useState("");
  const [unreadCounts, setUnreadCounts] = useState<{ messages: number; hireRequests: number }>({
    messages: 0,
    hireRequests: 0,
  });

  // Live unread notification count fetcher for Contact Messages & Hire Requests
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

        const msgUnread = Array.isArray(msgRes?.messages)
          ? msgRes.messages.filter((m: { read?: boolean }) => !m.read).length
          : 0;
        const hireUnread = Array.isArray(hireRes?.hireRequests)
          ? hireRes.hireRequests.filter((h: { read?: boolean }) => !h.read).length
          : 0;

        setUnreadCounts({ messages: msgUnread, hireRequests: hireUnread });
      } catch {
        // ignore transient fetch errors
      }
    };

    fetchCounts();
    const interval = window.setInterval(fetchCounts, 45_000);
    const onRefresh = () => fetchCounts();
    const onFocus = () => fetchCounts();

    window.addEventListener("admin-unread-updated", onRefresh);
    window.addEventListener("focus", onFocus);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("admin-unread-updated", onRefresh);
      window.removeEventListener("focus", onFocus);
    };
  }, [activeTab]);

  const getTabBadge = (tabId: string): number => {
    if (tabId === "messages") return unreadCounts.messages;
    if (tabId === "hireRequests") return unreadCounts.hireRequests;
    return 0;
  };

  // Restore saved desktop sidebar mode
  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "expanded" || saved === "collapsed" || saved === "hidden") {
        setDesktopMode(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateDesktopMode = (mode: DesktopSidebarMode) => {
    setDesktopMode(mode);
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };

  // Cycle: expanded -> collapsed -> hidden -> expanded
  const cycleDesktopSidebar = () => {
    if (desktopMode === "expanded") updateDesktopMode("collapsed");
    else if (desktopMode === "collapsed") updateDesktopMode("hidden");
    else updateDesktopMode("expanded");
  };

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  // Close mobile drawer on Escape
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

  const quickBottomTabs = [
    ADMIN_TABS.find((t) => t.id === "overview")!,
    ADMIN_TABS.find((t) => t.id === "messages")!,
    ADMIN_TABS.find((t) => t.id === "hireRequests")!,
    ADMIN_TABS.find((t) => t.id === "projects")!,
  ];

  const handleNavClick = (tabId: string) => {
    onSelectTab(tabId);
    setMobileOpen(false);
  };

  return (
    <div className="flex min-h-[100dvh] w-full text-[var(--foreground)]">
      {/* Desktop Sidebar (Flex child — zero overlap bug!) */}
      <aside
        aria-label="Admin Navigation"
        className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-[100dvh] border-r-2 border-[var(--foreground)] bg-[var(--surface)] transition-[width,opacity,border] duration-200 overflow-hidden ${
          desktopMode === "expanded"
            ? "lg:w-[272px] opacity-100"
            : desktopMode === "collapsed"
            ? "lg:w-[76px] opacity-100"
            : "lg:w-0 opacity-0 border-r-0 pointer-events-none"
        }`}
      >
        {/* Sidebar Header */}
        <div
          className={`flex items-center border-b-2 border-[var(--foreground)] p-3.5 ${
            desktopMode === "collapsed" ? "justify-center" : "justify-between"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--foreground)] bg-[var(--accent)] text-sm font-black text-white shadow-[3px_3px_0_0_rgba(16,16,16,0.16)]">
              RC
            </div>
            {desktopMode === "expanded" && (
              <div className="min-w-0">
                <p className="truncate text-sm font-black tracking-tight">Admin CMS</p>
                <p className="truncate text-[10px] font-bold uppercase tracking-wider text-[var(--foreground)]/55">
                  Control Portal
                </p>
              </div>
            )}
          </div>
          {desktopMode === "expanded" && (
            <button
              type="button"
              onClick={() => updateDesktopMode("collapsed")}
              title="Collapse sidebar to icon rail"
              aria-label="Collapse sidebar"
              className="rounded-lg border border-[var(--foreground)]/15 p-1.5 text-[var(--foreground)]/70 hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)] transition"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Search box (expanded mode only) */}
        {desktopMode === "expanded" && (
          <div className="px-3 pt-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--foreground)]/45" />
              <input
                type="text"
                value={navQuery}
                onChange={(e) => setNavQuery(e.target.value)}
                placeholder="Find page..."
                className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface-soft)] py-1.5 pl-8 pr-7 text-xs font-medium text-[var(--foreground)] placeholder:text-[var(--foreground)]/45 focus:border-[var(--accent)] focus:outline-none"
              />
              {navQuery && (
                <button
                  type="button"
                  onClick={() => setNavQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--foreground)]/50 hover:text-[var(--foreground)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Nav Items */}
        <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
          {filteredGroups.map(({ group, items }) => (
            <div key={group} className="space-y-1">
              {desktopMode === "expanded" && (
                <p className="px-2.5 pb-1 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--foreground)]/45">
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
                    title={desktopMode === "collapsed" ? `${tab.label}${badgeCount > 0 ? ` (${formatBadgeCount(badgeCount)} new)` : ""}` : undefined}
                    className={`relative w-full flex items-center rounded-xl border-2 text-sm font-semibold transition-all duration-150 ${
                      desktopMode === "collapsed"
                        ? "justify-center px-2 py-2.5"
                        : "gap-2.5 px-3 py-2.5"
                    } ${
                      isActive
                        ? "border-[var(--foreground)] bg-[var(--accent)] text-white shadow-[3px_3px_0_0_rgba(16,16,16,0.16)]"
                        : "border-transparent bg-transparent text-[var(--foreground)]/72 hover:border-[var(--foreground)]/10 hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {desktopMode === "expanded" && (
                      <>
                        <span className="flex-1 truncate text-left">{tab.label}</span>
                        {badgeCount > 0 && (
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none tabular-nums ${
                              isActive
                                ? "bg-white text-[#101010]"
                                : tab.id === "hireRequests"
                                ? "bg-[#2457FF] text-white"
                                : "bg-red-500 text-white"
                            }`}
                          >
                            {formatBadgeCount(badgeCount)}
                          </span>
                        )}
                      </>
                    )}
                    {desktopMode === "collapsed" && badgeCount > 0 && (
                      <span
                        className={`absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-black leading-none text-white tabular-nums ${
                          tab.id === "hireRequests" ? "bg-[#2457FF]" : "bg-red-500"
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

        {/* Sidebar Footer */}
        <div className="border-t-2 border-[var(--foreground)]/15 p-3 space-y-2">
          {desktopMode === "collapsed" && (
            <button
              type="button"
              onClick={() => updateDesktopMode("expanded")}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="flex w-full items-center justify-center rounded-xl border border-[var(--foreground)]/15 py-2 text-[var(--foreground)]/70 hover:bg-[var(--surface-soft)]"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            title="Logout"
            className={`flex w-full items-center gap-2 rounded-xl border-2 border-[var(--foreground)] bg-[var(--surface-soft)] py-2 text-xs font-bold text-[var(--foreground)] transition hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 ${
              desktopMode === "collapsed" ? "justify-center px-2" : "justify-center px-3"
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {desktopMode === "expanded" && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="admin-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] lg:hidden"
            />
            <motion.aside
              key="admin-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              aria-label="Mobile Admin Navigation"
              className="fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-[min(86vw,304px)] flex-col border-r-2 border-[var(--foreground)] bg-[var(--surface)] text-[var(--foreground)] shadow-[8px_0_24px_rgba(0,0,0,0.2)] lg:hidden"
            >
              <div className="flex items-center justify-between border-b-2 border-[var(--foreground)] px-4 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--foreground)] bg-[var(--accent)] text-sm font-black text-white shadow-[3px_3px_0_0_rgba(16,16,16,0.16)]">
                    RC
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black tracking-tight">Admin CMS</p>
                    <p className="truncate text-[10px] font-semibold text-[var(--foreground)]/55">
                      {adminUser?.email || "Administrator"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-xl border-2 border-[var(--foreground)] bg-[var(--surface-soft)] p-1.5 text-[var(--foreground)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Mobile Search */}
              <div className="px-3 pt-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground)]/45" />
                  <input
                    type="text"
                    value={navQuery}
                    onChange={(e) => setNavQuery(e.target.value)}
                    placeholder="Search admin pages..."
                    className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface-soft)] py-2 pl-9 pr-8 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  {navQuery && (
                    <button
                      type="button"
                      onClick={() => setNavQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--foreground)]/50"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-3">
                {filteredGroups.map(({ group, items }) => (
                  <div key={group} className="space-y-1">
                    <p className="px-2.5 pb-1 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--foreground)]/45">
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
                          className={`flex w-full items-center justify-between rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition ${
                            isActive
                              ? "border-[var(--foreground)] bg-[var(--accent)] text-white shadow-[3px_3px_0_0_rgba(16,16,16,0.16)]"
                              : "border-transparent bg-transparent text-[var(--foreground)]/80 hover:bg-[var(--surface-soft)]"
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon className="h-4.5 w-4.5 shrink-0" />
                            <span className="truncate">{tab.label}</span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {badgeCount > 0 && (
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none tabular-nums ${
                                  isActive
                                    ? "bg-white text-[#101010]"
                                    : tab.id === "hireRequests"
                                    ? "bg-[#2457FF] text-white"
                                    : "bg-red-500 text-white"
                                }`}
                              >
                                {formatBadgeCount(badgeCount)}
                              </span>
                            )}
                            {isActive && <ChevronRight className="h-4 w-4 shrink-0" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>

              <div className="border-t-2 border-[var(--foreground)]/15 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2">
                <Link
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--foreground)]/20 bg-[var(--surface)] px-3 py-2.5 text-xs font-bold text-[var(--foreground)] hover:bg-[var(--surface-soft)]"
                >
                  <ExternalLink className="h-4 w-4" />
                  View Live Site
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[var(--foreground)] bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b-2 border-[var(--foreground)] bg-[var(--surface)]/95 px-3 py-2.5 backdrop-blur md:px-5 md:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border-2 border-[var(--foreground)] bg-[var(--surface-soft)] p-2 shadow-[2px_2px_0_0_rgba(16,16,16,0.12)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop Sidebar Mode Toggle */}
            <button
              type="button"
              onClick={cycleDesktopSidebar}
              title={`Sidebar: ${desktopMode} (click to cycle Expanded / Rail / Hidden)`}
              aria-label="Toggle sidebar mode"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-xl border-2 border-[var(--foreground)] bg-[var(--surface-soft)] px-2.5 py-1.5 text-xs font-bold shadow-[2px_2px_0_0_rgba(16,16,16,0.12)] hover:bg-[var(--surface)] transition"
            >
              {desktopMode === "hidden" ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : desktopMode === "collapsed" ? (
                <PanelLeft className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
              <span className="capitalize text-[11px]">{desktopMode}</span>
            </button>

            {/* Breadcrumb / Page Title */}
            <div className="min-w-0">
              <p className="hidden sm:block text-[10px] font-black uppercase tracking-[0.14em] text-[var(--foreground)]/50 leading-none">
                {currentTab.group}
              </p>
              <h1 className="truncate text-sm font-black tracking-tight text-[var(--foreground)] sm:text-base">
                {currentTab.label}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[var(--foreground)]/20 bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] hover:border-[var(--accent)] transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Site
            </Link>

            <div className="hidden md:block text-right text-xs leading-tight max-w-[180px]">
              <p className="text-[10px] font-semibold text-[var(--foreground)]/50">Logged in as</p>
              <p className="truncate font-bold text-[var(--foreground)]">{adminUser?.email}</p>
            </div>

            <div
              title={adminUser?.email || "Admin"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--foreground)] bg-[var(--accent)] text-xs font-black text-white shadow-[2px_2px_0_0_rgba(16,16,16,0.14)]"
            >
              {(adminUser?.name || adminUser?.email || "A").slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Scrollable Content Area (extra bottom padding on mobile for quick bar) */}
        <main className="flex-1 min-w-0 overflow-x-hidden p-3 pb-24 md:p-5 md:pb-8 lg:p-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Quick Navigation Bar (< md) */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex items-stretch justify-around border-t-2 border-[var(--foreground)] bg-[var(--surface)]/95 px-1 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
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
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-bold transition ${
                isActive
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--foreground)]/70 active:bg-[var(--surface-soft)]"
              }`}
            >
              <span className="relative inline-flex">
                <Icon className="h-4 w-4 shrink-0" />
                {badgeCount > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[8px] font-black leading-none text-white tabular-nums ${
                      tab.id === "hireRequests" ? "bg-[#2457FF]" : "bg-red-500"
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
          className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-bold text-[var(--foreground)]/70 active:bg-[var(--surface-soft)]"
        >
          <Menu className="h-4 w-4 shrink-0" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
