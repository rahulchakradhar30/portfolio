"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Mail, Send } from "lucide-react";

interface ThreadMessage {
  id: string;
  content: string;
  direction: "inbound" | "outbound";
  senderName: string;
  repliedAt: string;
}

interface ThreadData {
  subject: string;
  senderName: string;
  originalMessage: string;
  replies: ThreadMessage[];
}

export default function ClientReplyPage() {
  const params = useParams<{ token: string }>();
  const token = String(params?.token || "");

  const [thread, setThread] = useState<ThreadData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/client-reply?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load conversation.");
        setThread(data.thread);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load thread."))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/client-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, message: message.trim() }),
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
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reply.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] px-4 py-12 text-[#101010]">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 border-2 border-[#101010] bg-[#FFFFFF] px-3.5 py-2 text-xs font-black uppercase tracking-[0.16em] shadow-[3px_3px_0px_#101010] hover:bg-[#FFD83D] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Portfolio
        </Link>

        <div className="border-2 border-[#101010] bg-[#FFFFFF] shadow-[7px_7px_0px_#2457FF]">
          <div className="flex items-center justify-between border-b-2 border-[#101010] bg-[#101010] px-5 py-4 text-[#FFFFFF]">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em]">
              <Mail className="h-4 w-4 text-[#FFD83D]" />
              <span>Direct Conversation Thread</span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {loading ? (
              <p className="text-sm font-bold text-[#101010]/60">Loading conversation...</p>
            ) : error && !thread ? (
              <div className="border-2 border-[#FF3535] bg-[#FF3535]/10 p-4 text-sm font-semibold text-[#101010]">
                {error}
              </div>
            ) : thread ? (
              <>
                <div className="border-b-2 border-[#101010]/15 pb-4">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#2457FF]">
                    Subject
                  </p>
                  <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[#101010]">
                    {thread.subject}
                  </h1>
                </div>

                {/* Conversation Timeline */}
                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {thread.originalMessage && (
                    <div className="border-2 border-[#101010]/25 bg-[#F3F3F3] p-3.5 text-sm">
                      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#101010]/60 mb-1">
                        Original Message
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {thread.originalMessage}
                      </p>
                    </div>
                  )}

                  {thread.replies.map((r) => {
                    const isAdmin = r.direction === "outbound";
                    return (
                      <div
                        key={r.id}
                        className={`border-2 border-[#101010] p-3.5 text-sm ${
                          isAdmin
                            ? "bg-[#FFD83D]/25 ml-6"
                            : "bg-[#DBE6FF]/45 mr-6"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-[0.12em] text-[#101010]/65 mb-1">
                          <span>{isAdmin ? "Rahul Chakradhar" : r.senderName}</span>
                          <span>{new Date(r.repliedAt).toLocaleString()}</span>
                        </div>
                        <p className="whitespace-pre-wrap leading-relaxed">{r.content}</p>
                      </div>
                    );
                  })}
                </div>

                {sent && (
                  <div className="flex items-center gap-2 border-2 border-[#101010] bg-[#C6F6E7] px-4 py-2.5 text-xs font-bold text-[#101010]">
                    <CheckCircle2 className="h-4 w-4 text-[#0CA678]" />
                    Your reply was delivered directly to Rahul&apos;s inbox!
                  </div>
                )}

                {error && (
                  <div className="border-2 border-[#FF3535] bg-[#FF3535]/10 px-4 py-2.5 text-xs font-bold text-[#101010]">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t-2 border-[#101010]/15">
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your reply here..."
                    className="w-full border-2 border-[#101010] bg-[#FFFFFF] p-3.5 text-sm font-medium text-[#101010] focus:outline-none focus:shadow-[4px_4px_0px_#2457FF]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !message.trim()}
                    className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#2457FF] px-6 py-2.5 text-xs font-black uppercase tracking-[0.18em] text-[#FFFFFF] shadow-[3px_3px_0px_#101010] hover:bg-[#101010] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    {sending ? "Sending..." : "Send Reply"}
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
