"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AIAssistant from "@/app/components/AIAssistant";
import type { AdminUser } from "@/app/lib/types";

import SessionGuard from "./components/SessionGuard";
import AdminShell, { ADMIN_TABS } from "./components/AdminShell";
import ThemesTab from "./components/ThemesTab";
import GlassmorphismTab from "./components/GlassmorphismTab";
import ContentTab from "./components/ContentTab";
import HomepageBuilderTab from "./components/HomepageBuilderTab";
import ProjectsTab from "./components/ProjectsTab";
import SkillsTab from "./components/SkillsTab";
import CertificationsTab from "./components/CertificationsTab";
import MessagesTab from "./components/MessagesTab";
import UsersTab from "./components/UsersTab";
import ActivityTab from "./components/ActivityTab";
import SettingsTab from "./components/SettingsTab";
import SEOTab from "./components/SEOTab";
import SecretsTab from "./components/SecretsTab";
import AnimationsTab from "./components/AnimationsTab";
import IntroTab from "./components/IntroTab";
import WishesTab from "./components/WishesTab";
import ProofModeTab from "./components/ProofModeTab";
import ExperienceTab from "./components/ExperienceTab";

const VALID_TAB_IDS = new Set(ADMIN_TABS.map((t) => t.id));

function AdminDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("tab") || "";

  const [activeTab, setActiveTab] = useState(
    VALID_TAB_IDS.has(initialParam) ? initialParam : "content"
  );
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    const verifySession = async () => {
      try {
        const res = await fetch("/api/admin/auth/me", { method: "GET" });
        if (!res.ok) {
          router.replace("/admin/login");
          return;
        }

        const data = await res.json();
        setAdminUser({
          id: data.user?.uid || "admin",
          email: data.user?.email || "",
          name: data.user?.name || "Admin",
          password_hash: "",
          role: "admin",
          status: "active",
        });
      } catch {
        router.replace("/admin/login");
      } finally {
        setAuthChecking(false);
      }
    };

    verifySession();
  }, [router]);

  // Keep active tab synced when user navigates back/forward
  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && VALID_TAB_IDS.has(tabParam) && tabParam !== activeTab) {
      setActiveTab(tabParam);
    }
  }, [searchParams, activeTab]);

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tabId);
    router.replace(`/admin/dashboard?${params.toString()}`, { scroll: false });
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
  };

  if (authChecking) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center p-4 text-sm font-bold text-[var(--foreground)]/65">
        Checking admin session...
      </div>
    );
  }

  return (
    <>
      <SessionGuard />
      <AdminShell
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        adminUser={adminUser}
        onLogout={handleLogout}
      >
        {activeTab === "builder" && <HomepageBuilderTab />}
        {activeTab === "content" && <ContentTab />}
        {activeTab === "experience" && <ExperienceTab />}
        {activeTab === "projects" && <ProjectsTab />}
        {activeTab === "skills" && <SkillsTab />}
        {activeTab === "certifications" && <CertificationsTab />}
        {activeTab === "messages" && <MessagesTab inboxType="contact" />}
        {activeTab === "hireRequests" && <MessagesTab inboxType="hire" />}
        {activeTab === "intro" && <IntroTab />}
        {activeTab === "wishes" && <WishesTab />}
        {activeTab === "proofMode" && <ProofModeTab />}
        {activeTab === "seo" && <SEOTab />}
        {activeTab === "secrets" && <SecretsTab />}
        {activeTab === "animations" && <AnimationsTab />}
        {activeTab === "themes" && <ThemesTab />}
        {activeTab === "glassmorphism" && <GlassmorphismTab />}
        {activeTab === "users" && <UsersTab />}
        {activeTab === "activity" && <ActivityTab />}
        {activeTab === "settings" && <SettingsTab />}
      </AdminShell>

      <AIAssistant
        onContentGenerated={(generatedContent, type) => {
          console.log("Generated content:", generatedContent, "Type:", type);
        }}
      />
    </>
  );
}

export default function AdminDashboard() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] flex items-center justify-center p-4 text-sm font-bold text-[var(--foreground)]/65">
          Loading admin dashboard...
        </div>
      }
    >
      <AdminDashboardInner />
    </Suspense>
  );
}
