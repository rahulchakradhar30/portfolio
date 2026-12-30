"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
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
  return d.toLocaleString();
}

function badgeLabel(type: "contact" | "hire" | "mail") {
  if (type === "hire") return "Hire Request Thread";
  if (type === "mail") return "Direct Mail Thread";
  return "Contact Thread";
}

export default function ClientReplyPage() {
  const params = useParams<{ token: string }>();
  const token = String(params?.token || "");
  const storageKey = `reply_verified_email_${token}`;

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

  // Initial load (attempt cached verified email for this exact token)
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

  // Light background refresh every 25s while thread is unlocked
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

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !verifiedEmail) return;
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reply.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] px-4 py-10 text-[#101010]">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-3.5 py-2 text-xs font-black uppercase tracking-[0.16em] shadow-[3px_3px_0px_#101010] hover:bg-[#FFD83D] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Portfolio
          </Link>

          {thread && (
            <button
              type="button"
              onClick={() => fetchThread(verifiedEmail, true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 border-2 border-[#101010] bg-[#FFFFFF] px-3 py-2 text-xs font-black uppercase tracking-[0.12em] shadow-[3px_3px_0px_#101010] hover:bg-[#F3F4F6]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          )}
        </div>

        <div className="border-2 border-[#101010] bg-[#FFFFFF] shadow-[7px_7px_0px_#2457FF]">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#101010] bg-[#101010] px-5 py-4 text-[#FFFFFF]">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em]">
              <Mail className="h-4 w-4 text-[#FFD83D]" />
              <span>{meta ? badgeLabel(meta.threadType) : "Private Conversation Thread"}</span>
            </div>
            {meta?.threadClosed && (
              <span className="border border-[#FF3535] bg-[#FF3535] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                Closed
              </span>
            )}
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-sm font-bold text-[#101010]/65">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Loading conversation...
              </div>
            ) : !thread && !meta ? (
              <div className="space-y-4">
                <div className="border-2 border-[#FF3535] bg-[#FF3535]/10 p-4 text-sm font-semibold text-[#101010]">
                  {error || "This conversation link is invalid or has been revoked."}
                </div>
                <Link
                  href="/#contact"
                  className="inline-block border-2 border-[#101010] bg-[#FFD83D] px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[3px_3px_0_#101010]"
                >
                  Start a New Inquiry
                </Link>
              </div>
            ) : !thread && meta ? (
              /* Option B: Email Ownership Verification Gate */
              <form onSubmit={handleVerifyEmail} className="space-y-4">
                <div className="flex items-start gap-3 border-2 border-[#101010] bg-[#F8FAFC] p-4">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2457FF]" />
                  <div>
                    <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#2457FF]">
                      Private Thread Verification
                    </p>
                    <h1 className="mt-1 text-lg font-bold text-[#101010]">
                      {meta.subject}
                    </h1>
                    <p className="mt-1 text-xs text-[#101010]/70">
                      This conversation is private to <span className="font-bold text-[#101010]">{meta.maskedEmail}</span>. Enter that email address below to view messages and reply.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-black uppercase tracking-[0.14em] text-[#101010]/70">
                    Your Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full border-2 border-[#101010] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-medium text-[#101010] focus:border-[#2457FF] focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="border-2 border-[#FF3535] bg-[#FF3535]/10 px-3 py-2 text-xs font-bold text-[#101010]">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={verifying}
                  className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#2457FF] px-5 py-2.5 text-xs font-black uppercase tracking-[0.16em] text-white shadow-[4px_4px_0_#101010] hover:opacity-95 disabled:opacity-60"
                >
                  <Lock className="h-3.5 w-3.5" />
                  {verifying ? "Verifying..." : "Unlock Conversation"}
                </button>
              </form>
            ) : thread ? (
              /* Unlocked Isolated Chat Thread */
              <>
                <div className="border-b-2 border-[#101010]/15 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#2457FF]">
                      Private Thread · {thread.maskedEmail}
                    </p>
                    <Link
                      href={thread.threadType === "hire" ? "/hire" : "/#contact"}
                      className="text-[11px] font-bold text-[#2457FF] underline underline-offset-2 hover:text-[#101010]"
                    >
                      New topic? Submit a new request
                    </Link>
                  </div>
                  <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[#101010]">
                    {thread.subject}
                  </h1>
                </div>

                {/* Chat Timeline */}
                <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                  {/* Original Message */}
                  {thread.originalMessage && (
                    <div
                      className={`border-2 border-[#101010] p-3.5 ${
                        thread.threadType === "mail"
                          ? "mr-8 bg-[#F8FAFC]"
                          : "ml-8 bg-[#FFD83D]/25"
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-[#101010]/65">
                        <span>
                          {thread.threadType === "mail" ? "Rahul Chakradhar" : "You (Original Request)"}
                        </span>
                        <span>{formatTime(thread.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#101010]">
                        {thread.originalMessage}
                      </p>
                    </div>
                  )}

                  {thread.replies.map((item) => {
                    const isYou = item.direction === "inbound";
                    return (
                      <div
                        key={item.id}
                        className={`border-2 p-3.5 ${
                          isYou
                            ? "ml-8 border-[#101010] bg-[#FFD83D]/30"
                            : "mr-8 border-[#2457FF] bg-[#2457FF]/8"
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider">
                          <span className={isYou ? "text-[#101010]" : "text-[#2457FF]"}>
                            {isYou ? "You" : "Rahul Chakradhar"}
                          </span>
                          <span className="text-[#101010]/55">{formatTime(item.repliedAt)}</span>
                        </div>
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#101010]">
                          {item.content}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Reply Form or Closed Notice */}
                {thread.threadClosed ? (
                  <div className="border-2 border-[#101010] bg-[#F3F4F6] p-4 text-xs font-semibold text-[#101010]/80">
                    This conversation thread has been closed. If you have a new question or project, please{" "}
                    <Link
                      href={thread.threadType === "hire" ? "/hire" : "/#contact"}
                      className="font-black text-[#2457FF] underline"
                    >
                      submit a new request
                    </Link>
                    .
                  </div>
                ) : (
                  <form onSubmit={handleSendReply} className="space-y-3 border-t-2 border-[#101010]/15 pt-4">
                    <label className="block text-xs font-black uppercase tracking-[0.14em] text-[#101010]/70">
                      Your Reply
                    </label>
                    <textarea
                      rows={4}
                      required
                      maxLength={5000}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        setSentNotice(false);
                      }}
                      placeholder="Write your reply here..."
                      className="w-full border-2 border-[#101010] bg-[#FFFFFF] p-3 text-sm text-[#101010] focus:border-[#2457FF] focus:outline-none"
                    />

                    {error && (
                      <div className="border-2 border-[#FF3535] bg-[#FF3535]/10 px-3 py-2 text-xs font-bold text-[#101010]">
                        {error}
                      </div>
                    )}
                    {sentNotice && (
                      <div className="flex items-center gap-2 border-2 border-emerald-600 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Reply sent! Rahul will see it directly in his dashboard.
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={sending || !message.trim()}
                        className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#2457FF] px-5 py-2.5 text-xs font-black uppercase tracking-[0.16em] text-white shadow-[4px_4px_0_#101010] hover:opacity-95 disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {sending ? "Sending..." : "Send Reply"}
                      </button>
                    </div>
                  </form>
                )}
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
