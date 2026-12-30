"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";

interface ThreadMessage {
  id: string;
  content: string;
  direction: "inbound" | "outbound";
  senderName: string;
  repliedAt: string;
}

interface ThreadMeta {
  threadType: "contact" | "hire" | "mail";
  maskedEmail: string;
  subject: string;
  threadClosed: boolean;
}

interface ThreadData extends ThreadMeta {
  senderName: string;
  originalMessage: string;
  createdAt?: string;
  replies: ThreadMessage[];
}

function formatTime(val?: string) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function badgeLabel(type: "contact" | "hire" | "mail") {
  if (type === "hire") return "Hire Request";
  if (type === "mail") return "Direct Mail";
  return "Contact Inquiry";
}

function badgeColor(type: "contact" | "hire" | "mail") {
  if (type === "hire") return "bg-[#2457FF] text-white";
  if (type === "mail") return "bg-[#101010] text-[#FFD83D]";
  return "bg-[#FFD83D] text-[#101010]";
}

export default function ClientReplyPage() {
  const params = useParams<{ token: string }>();
  const token = String(params?.token || "");
  const storageKey = `reply_verified_email_${token}`;
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [meta, setMeta] = useState<ThreadMeta | null>(null);
  const [thread, setThread] = useState<ThreadData | null>(null);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior, block: "end" });
  }, []);

  const fetchThread = useCallback(
    async (emailToUse?: string, silent = false) => {
      if (!token) return;
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError(null);

      try {
        const headers: Record<string, string> = {};
        if (emailToUse) headers["x-verify-email"] = emailToUse;

        const res = await fetch(`/api/client-reply?token=${encodeURIComponent(token)}`, {
          headers,
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Could not load conversation.");
        }

        if (data.requiresVerification) {
          setMeta(data.meta);
          setThread(null);
          if (data.emailMismatch) {
            setError("That email address does not match this conversation. Please try again.");
            try {
              sessionStorage.removeItem(storageKey);
            } catch {
              // ignore
            }
            setVerifiedEmail("");
          }
          return;
        }

        setThread(data.thread);
        setMeta({
          threadType: data.thread.threadType,
          maskedEmail: data.thread.maskedEmail,
          subject: data.thread.subject,
          threadClosed: data.thread.threadClosed,
        });
        if (emailToUse) {
          setVerifiedEmail(emailToUse);
          try {
            sessionStorage.setItem(storageKey, emailToUse);
          } catch {
            // ignore
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load thread.");
      } finally {
        setLoading(false);
        setRefreshing(false);
        setVerifying(false);
      }
    },
    [token, storageKey]
  );

  // Initial load
  useEffect(() => {
    if (!token) return;
    let saved = "";
    try {
      saved = sessionStorage.getItem(storageKey) || "";
    } catch {
      saved = "";
    }
    fetchThread(saved || undefined);
  }, [token, storageKey, fetchThread]);

  // Auto-scroll on initial unlock or new replies
  useEffect(() => {
    if (thread) {
      const id = setTimeout(() => scrollToBottom("smooth"), 80);
      return () => clearTimeout(id);
    }
  }, [thread?.replies.length, thread?.subject, scrollToBottom, thread]);

  // Background refresh every 25s while unlocked
  useEffect(() => {
    if (!thread || !verifiedEmail || thread.threadClosed) return;
    const timer = setInterval(() => {
      fetchThread(verifiedEmail, true);
    }, 25000);
    return () => clearInterval(timer);
  }, [thread, verifiedEmail, fetchThread]);

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = emailInput.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setVerifying(true);
    await fetchThread(cleaned, true);
  };

  const handleSendReply = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!message.trim() || !verifiedEmail || sending) return;
    setSending(true);
    setError(null);
    setSentNotice(false);

    try {
      const res = await fetch("/api/client-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          email: verifiedEmail,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send reply.");

      setThread((prev) =>
        prev
          ? {
              ...prev,
              replies: [
                ...prev.replies,
                {
                  id: data.reply.id,
                  content: message.trim(),
                  direction: "inbound",
                  senderName: prev.senderName,
                  repliedAt: data.reply.repliedAt,
                },
              ],
            }
          : prev
      );
      setMessage("");
      setSentNotice(true);
      setTimeout(() => scrollToBottom("smooth"), 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reply.");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSendReply();
    }
  };

  const totalMessages = (thread?.originalMessage ? 1 : 0) + (thread?.replies.length || 0);
  const newInquiryHref = thread?.threadType === "hire" ? "/hire" : "/#contact";

  // Subtle white Pop Art editorial dot grid backdrop
  const dotBgStyle: React.CSSProperties = {
    backgroundImage: "radial-gradient(rgba(16,16,16,0.11) 1px, transparent 1px)",
    backgroundSize: "22px 22px",
  };

  /* Loading / Invalid / Verification Gate — centered responsive card */
  if (loading || !thread) {
    return (
      <div
        className="min-h-[100dvh] bg-[#FFFFFF] text-[#101010] flex flex-col"
        style={dotBgStyle}
      >
        <header className="sticky top-0 z-20 border-b-2 border-[#101010] bg-[#FFFFFF]/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] shadow-[2px_2px_0_#101010] transition hover:bg-[#FFD83D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Portfolio</span>
              <span className="sm:hidden">Portfolio</span>
            </Link>
            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-[#101010]/70">
              <Mail className="h-3.5 w-3.5 text-[#2457FF]" />
              <span>Direct Reply Portal</span>
            </div>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-lg border-2 border-[#101010] bg-[#FFFFFF] shadow-[7px_7px_0_#2457FF]">
            <div className="flex items-center justify-between border-b-2 border-[#101010] bg-[#101010] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em]">
                <ShieldCheck className="h-4 w-4 text-[#FFD83D]" />
                <span>{meta ? badgeLabel(meta.threadType) : "Private Thread"}</span>
              </div>
              {meta?.threadClosed && (
                <span className="bg-[#FF3535] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                  Closed
                </span>
              )}
            </div>

            <div className="p-5 sm:p-7">
              {loading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                  <div className="flex h-12 w-12 items-center justify-center border-2 border-[#101010] bg-[#FFD83D] shadow-[3px_3px_0_#101010]">
                    <RefreshCw className="h-5 w-5 animate-spin text-[#101010]" />
                  </div>
                  <p className="text-sm font-bold text-[#101010]/75">
                    Loading secure conversation...
                  </p>
                </div>
              ) : !meta ? (
                <div className="space-y-4">
                  <div className="border-2 border-[#FF3535] bg-[#FF3535]/10 p-4 text-sm font-semibold text-[#101010]">
                    {error || "This conversation link is invalid or has been revoked."}
                  </div>
                  <Link
                    href="/#contact"
                    className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FFD83D] px-4 py-2.5 text-xs font-black uppercase tracking-[0.14em] shadow-[3px_3px_0_#101010] hover:bg-[#ffe159]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Start a New Inquiry
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleVerifyEmail} className="space-y-5">
                  <div className="space-y-2">
                    <span
                      className={`inline-block border border-[#101010] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ${badgeColor(
                        meta.threadType
                      )}`}
                    >
                      Verification Required
                    </span>
                    <h1 className="text-xl sm:text-2xl font-black leading-tight text-[#101010]">
                      {meta.subject}
                    </h1>
                    <p className="text-sm leading-relaxed text-[#101010]/70">
                      This private thread is reserved for{" "}
                      <span className="font-bold text-[#101010] underline decoration-[#2457FF] decoration-2 underline-offset-2">
                        {meta.maskedEmail}
                      </span>
                      . Confirm your email address to read messages and send replies.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-black uppercase tracking-[0.16em] text-[#101010]/70">
                      Recipient Email Address
                    </label>
                    <input
                      type="email"
                      required
                      autoFocus
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full border-2 border-[#101010] bg-[#F8FAFC] px-4 py-3 text-sm font-semibold text-[#101010] transition focus:border-[#2457FF] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {error && (
                    <div className="border-2 border-[#FF3535] bg-[#FF3535]/10 px-3.5 py-2.5 text-xs font-bold text-[#101010]">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={verifying}
                    className="flex w-full items-center justify-center gap-2 border-2 border-[#101010] bg-[#2457FF] px-5 py-3 text-xs font-black uppercase tracking-[0.18em] text-white shadow-[4px_4px_0_#101010] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_#101010] disabled:opacity-60"
                  >
                    <Lock className="h-4 w-4" />
                    {verifying ? "Verifying..." : "Unlock Conversation"}
                  </button>

                  <p className="text-center text-[11px] font-medium text-[#101010]/55">
                    Protected end-to-end for this single conversation only.
                  </p>
                </form>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  /* Unlocked Conversation — App-like on Mobile, Two-Column Workspace on PC */
  return (
    <div
      className="flex h-[100dvh] flex-col bg-[#FFFFFF] text-[#101010] lg:h-auto lg:min-h-[100dvh]"
      style={dotBgStyle}
    >
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 shrink-0 border-b-2 border-[#101010] bg-[#FFFFFF]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center gap-1.5 border-2 border-[#101010] bg-[#FFFFFF] px-2.5 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] shadow-[2px_2px_0_#101010] transition hover:bg-[#FFD83D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Portfolio</span>
            </Link>

            <div className="min-w-0 lg:hidden">
              <p className="truncate text-sm font-black leading-tight text-[#101010]">
                {thread.subject}
              </p>
              <p className="truncate text-[10px] font-bold uppercase tracking-wider text-[#2457FF]">
                {badgeLabel(thread.threadType)} · {thread.maskedEmail}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {thread.threadClosed && (
              <span className="border-2 border-[#101010] bg-[#FF3535] px-2 py-1 text-[10px] font-black uppercase tracking-wider text-white lg:hidden">
                Closed
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchThread(verifiedEmail, true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 border-2 border-[#101010] bg-[#FFFFFF] px-2.5 py-1.5 text-[11px] font-black uppercase tracking-[0.12em] shadow-[2px_2px_0_#101010] transition hover:bg-[#F3F4F6] disabled:opacity-60"
              title="Refresh conversation"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col overflow-hidden lg:grid lg:grid-cols-[300px_1fr] lg:gap-6 lg:overflow-visible lg:px-6 lg:py-8">
        {/* Desktop Sidebar: Thread Dossier */}
        <aside className="hidden lg:flex lg:flex-col lg:gap-4 lg:self-start lg:sticky lg:top-24">
          <div className="border-2 border-[#101010] bg-[#FFFFFF] p-5 shadow-[6px_6px_0_#101010]">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`border border-[#101010] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ${badgeColor(
                  thread.threadType
                )}`}
              >
                {badgeLabel(thread.threadType)}
              </span>
              <span
                className={`inline-flex items-center gap-1 border border-[#101010] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                  thread.threadClosed
                    ? "bg-[#FF3535] text-white"
                    : "bg-emerald-500 text-white"
                }`}
              >
                {thread.threadClosed ? "Closed" : "Open"}
              </span>
            </div>

            <h1 className="mt-4 text-lg font-black leading-snug text-[#101010]">
              {thread.subject}
            </h1>

            <div className="mt-4 space-y-2.5 border-t-2 border-[#101010]/10 pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#101010]/55">Private To</span>
                <span className="font-bold text-[#2457FF]">{thread.maskedEmail}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#101010]/55">Messages</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#101010]">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {totalMessages}
                </span>
              </div>
              {thread.createdAt && (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#101010]/55">Started</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#101010]/80">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime(thread.createdAt)}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-5 border-t-2 border-[#101010]/10 pt-4">
              <Link
                href={newInquiryHref}
                className="flex w-full items-center justify-center gap-1.5 border-2 border-[#101010] bg-[#FFD83D] px-3 py-2 text-[11px] font-black uppercase tracking-[0.14em] text-[#101010] shadow-[3px_3px_0_#101010] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#101010]"
              >
                <Plus className="h-3.5 w-3.5" />
                New Topic / Inquiry
              </Link>
              <p className="mt-2.5 text-center text-[10px] font-semibold text-[#101010]/50">
                Auto-syncs every 25 seconds
              </p>
            </div>
          </div>

          <div className="border-2 border-[#101010] bg-[#2457FF] p-4 text-white shadow-[5px_5px_0_#101010]">
            <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em]">
              <ShieldCheck className="h-4 w-4 text-[#FFD83D]" />
              <span>Isolated Thread</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-white/90">
              Only messages from this single conversation are visible here. Replies go straight to Rahul&apos;s inbox.
            </p>
          </div>
        </aside>

        {/* Right Panel: Chat Workspace */}
        <section className="flex flex-1 flex-col overflow-hidden bg-[#FFFFFF] lg:h-[calc(100dvh-120px)] lg:min-h-[560px] lg:border-2 lg:border-[#101010] lg:shadow-[7px_7px_0_#2457FF]">
          {/* Desktop Chat Header */}
          <div className="hidden items-center justify-between border-b-2 border-[#101010] bg-[#101010] px-5 py-3.5 text-white lg:flex">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center border border-white/30 bg-[#2457FF] text-xs font-black">
                RC
              </div>
              <div>
                <p className="text-sm font-black leading-tight">Rahul Chakradhar</p>
                <p className="text-[11px] font-medium text-white/70">
                  {thread.threadClosed
                    ? "Conversation closed"
                    : "Direct thread — replies appear in real time"}
                </p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-[#FFD83D]">
              <span
                className={`h-2 w-2 rounded-full ${
                  thread.threadClosed ? "bg-[#FF3535]" : "bg-emerald-400"
                }`}
              />
              {thread.threadClosed ? "Closed" : "Active"}
            </span>
          </div>

          {/* Scrollable Message Feed */}
          <div className="flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5">
            {/* Mobile-only compact status banner */}
            <div className="flex items-center justify-between border border-[#101010]/15 bg-[#F8FAFC] px-3 py-2 text-[11px] lg:hidden">
              <span className="font-bold text-[#101010]/70">
                {totalMessages} {totalMessages === 1 ? "message" : "messages"} · Isolated thread
              </span>
              <Link
                href={newInquiryHref}
                className="font-black text-[#2457FF] underline underline-offset-2"
              >
                New inquiry
              </Link>
            </div>

            {/* Original Message */}
            {thread.originalMessage && (
              <div
                className={`flex gap-2.5 ${
                  thread.threadType === "mail" ? "justify-start" : "justify-end"
                }`}
              >
                {thread.threadType === "mail" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#101010] bg-[#2457FF] text-[10px] font-black text-white">
                    RC
                  </div>
                )}
                <div
                  className={`max-w-[85%] sm:max-w-[78%] border-2 p-3.5 sm:p-4 ${
                    thread.threadType === "mail"
                      ? "border-[#2457FF] bg-[#2457FF]/[0.06] shadow-[3px_3px_0_#2457FF]"
                      : "border-[#101010] bg-[#FFD83D]/30 shadow-[3px_3px_0_#101010]"
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-4 text-[10px] font-black uppercase tracking-wider">
                    <span
                      className={
                        thread.threadType === "mail" ? "text-[#2457FF]" : "text-[#101010]"
                      }
                    >
                      {thread.threadType === "mail"
                        ? "Rahul Chakradhar"
                        : "You · Original Request"}
                    </span>
                    <span className="text-[#101010]/50">{formatTime(thread.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#101010]">
                    {thread.originalMessage}
                  </p>
                </div>
                {thread.threadType !== "mail" && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#101010] bg-[#FFD83D] text-[10px] font-black text-[#101010]">
                    YOU
                  </div>
                )}
              </div>
            )}

            {/* Replies Timeline */}
            {thread.replies.map((item) => {
              const isYou = item.direction === "inbound";
              return (
                <div
                  key={item.id}
                  className={`flex gap-2.5 ${isYou ? "justify-end" : "justify-start"}`}
                >
                  {!isYou && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#101010] bg-[#2457FF] text-[10px] font-black text-white">
                      RC
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] sm:max-w-[78%] border-2 p-3.5 sm:p-4 ${
                      isYou
                        ? "border-[#101010] bg-[#FFD83D]/30 shadow-[3px_3px_0_#101010]"
                        : "border-[#2457FF] bg-[#FFFFFF] shadow-[3px_3px_0_#2457FF]"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-4 text-[10px] font-black uppercase tracking-wider">
                      <span className={isYou ? "text-[#101010]" : "text-[#2457FF]"}>
                        {isYou ? "You" : "Rahul Chakradhar"}
                      </span>
                      <span className="text-[#101010]/50">{formatTime(item.repliedAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#101010]">
                      {item.content}
                    </p>
                  </div>
                  {isYou && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#101010] bg-[#FFD83D] text-[10px] font-black text-[#101010]">
                      YOU
                    </div>
                  )}
                </div>
              );
            })}

            <div ref={messagesEndRef} />
          </div>

          {/* Sticky Bottom Composer */}
          <div className="shrink-0 border-t-2 border-[#101010] bg-[#F8FAFC] px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-4">
            {thread.threadClosed ? (
              <div className="flex flex-col items-start justify-between gap-3 border-2 border-[#101010] bg-[#FFFFFF] p-3.5 text-xs sm:flex-row sm:items-center">
                <p className="font-semibold text-[#101010]/80">
                  This conversation has been closed. Start a new thread if you need anything else.
                </p>
                <Link
                  href={newInquiryHref}
                  className="shrink-0 border-2 border-[#101010] bg-[#FFD83D] px-3.5 py-2 text-[11px] font-black uppercase tracking-[0.14em] text-[#101010] shadow-[2px_2px_0_#101010]"
                >
                  New Inquiry
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSendReply} className="space-y-2">
                {error && (
                  <div className="border-2 border-[#FF3535] bg-[#FF3535]/10 px-3 py-2 text-xs font-bold text-[#101010]">
                    {error}
                  </div>
                )}
                {sentNotice && (
                  <div className="flex items-center gap-1.5 border border-emerald-600 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    Reply delivered to Rahul&apos;s inbox.
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    required
                    maxLength={5000}
                    value={message}
                    onKeyDown={handleKeyDown}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (sentNotice) setSentNotice(false);
                    }}
                    placeholder="Write a reply..."
                    className="min-h-[48px] max-h-36 flex-1 resize-y border-2 border-[#101010] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#101010] transition focus:border-[#2457FF] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !message.trim()}
                    className="inline-flex h-[48px] shrink-0 items-center justify-center gap-2 border-2 border-[#101010] bg-[#2457FF] px-4 text-xs font-black uppercase tracking-[0.14em] text-white shadow-[3px_3px_0_#101010] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#101010] disabled:opacity-50 sm:px-5"
                  >
                    {sending ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span className="hidden sm:inline">{sending ? "Sending" : "Send"}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-[10px] font-semibold text-[#101010]/50">
                  <span className="hidden sm:inline">Press Ctrl+Enter to send</span>
                  <span className="sm:hidden">Replies sync live with Rahul</span>
                  <span>{message.length} / 5000</span>
                </div>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
