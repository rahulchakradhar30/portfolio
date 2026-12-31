"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Eye,
  Mail,
  Paperclip,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import RichTextEditor from "./RichTextEditor";
import AIAssistButton from "./AIAssistButton";
import { sanitizeRichHtml } from "@/app/lib/sanitizeRichHtml";
import type { SentEmailRecord } from "@/app/lib/types";

interface ComposeMailModalProps {
  open: boolean;
  onClose: () => void;
  onSent: (record: SentEmailRecord) => void;
  initialTo?: string;
  initialSubject?: string;
}

const DRAFT_KEY = "admin_compose_mail_draft_v1";

const TEMPLATES = [
  {
    label: "Intro",
    subject: "Hello from Rahul Chakradhar",
    html: `<p>Hello,</p><p>I hope you're doing well! I'm reaching out to connect regarding potential collaboration or engineering opportunities.</p><p>Best regards,<br/><strong>Rahul Chakradhar</strong></p>`,
  },
  {
    label: "Follow-up",
    subject: "Following up on our conversation",
    html: `<p>Hello,</p><p>Just checking in on our previous discussion. Let me know if you have any updates or would like to jump on a quick call.</p><p>Best,<br/><strong>Rahul Chakradhar</strong></p>`,
  },
  {
    label: "Proposal",
    subject: "Project Proposal & Next Steps",
    html: `<p>Hello,</p><p>Thank you for sharing your requirements. Here's a quick overview of the proposed approach:</p><ul><li><strong>Discovery &amp; Scope</strong> — Finalize goals &amp; deliverables</li><li><strong>Build &amp; Iterate</strong> — Weekly demos &amp; milestones</li><li><strong>Launch &amp; Handover</strong> — Deployment &amp; documentation</li></ul><p>Best regards,<br/><strong>Rahul Chakradhar</strong></p>`,
  },
];

export default function ComposeMailModal({
  open,
  onClose,
  onSent,
  initialTo = "",
  initialSubject = "",
}: ComposeMailModalProps) {
  const [to, setTo] = useState(initialTo);
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [subject, setSubject] = useState(initialSubject);
  const [htmlBody, setHtmlBody] = useState("");
  const [attachments, setAttachments] = useState<{ name: string; url: string }[]>([]);
  const [attachName, setAttachName] = useState("");
  const [attachUrl, setAttachUrl] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ status: "success" | "failed"; message: string } | null>(null);

  // Restore saved draft on open (unless explicit initialTo passed)
  useEffect(() => {
    if (!open) return;
    setResult(null);
    setShowPreview(false);
    if (initialTo) {
      setTo(initialTo);
      setSubject(initialSubject);
      return;
    }
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        setTo(d.to || "");
        setCc(d.cc || "");
        setBcc(d.bcc || "");
        setSubject(d.subject || "");
        setHtmlBody(d.htmlBody || "");
        setAttachments(Array.isArray(d.attachments) ? d.attachments : []);
        if (d.cc) setShowCc(true);
        if (d.bcc) setShowBcc(true);
      }
    } catch {
      // ignore
    }
  }, [open, initialTo, initialSubject]);

  // Autosave draft
  useEffect(() => {
    if (!open) return;
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ to, cc, bcc, subject, htmlBody, attachments })
      );
    } catch {
      // ignore
    }
  }, [open, to, cc, bcc, subject, htmlBody, attachments]);

  if (!open) return null;

  const handleAddAttachment = () => {
    if (!attachUrl.trim()) return;
    setAttachments((prev) => [
      ...prev,
      { name: attachName.trim() || attachUrl.trim(), url: attachUrl.trim() },
    ]);
    setAttachName("");
    setAttachUrl("");
  };

  const handleDiscard = () => {
    if (!confirm("Discard this draft?")) return;
    localStorage.removeItem(DRAFT_KEY);
    setTo("");
    setCc("");
    setBcc("");
    setSubject("");
    setHtmlBody("");
    setAttachments([]);
    setResult(null);
    onClose();
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!to.trim() || !subject.trim() || !htmlBody.trim()) {
      setResult({ status: "failed", message: "To, Subject, and Message Body are required." });
      return;
    }

    setSending(true);
    setResult(null);

    try {
      const res = await fetch("/api/admin/compose-mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, cc, bcc, subject, htmlBody, attachments }),
      });
      const data = await res.json();

      if (!res.ok) {
        setResult({ status: "failed", message: data.error || "Failed to send email." });
        return;
      }

      if (data.sentEmail) {
        onSent(data.sentEmail as SentEmailRecord);
      }

      if (data.emailStatus === "success") {
        localStorage.removeItem(DRAFT_KEY);
        setTo("");
        setCc("");
        setBcc("");
        setSubject("");
        setHtmlBody("");
        setAttachments([]);
        setResult({ status: "success", message: "Email sent and saved to Sent Mails!" });
        window.setTimeout(onClose, 900);
      } else {
        setResult({
          status: "failed",
          message: data.emailError
            ? `Saved in Sent Mails, but SMTP failed: ${data.emailError}`
            : "Saved in Sent Mails, but SMTP dispatch failed.",
        });
      }
    } catch (err) {
      setResult({
        status: "failed",
        message: err instanceof Error ? err.message : "Network error sending email.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-[#101010]/65 p-0 sm:p-5 backdrop-blur-[2px] overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Compose New Email"
    >
      <form
        onSubmit={handleSend}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:my-4 max-w-3xl max-h-[94dvh] overflow-y-auto border-2 border-[#101010] bg-[#FFFFFF] shadow-[0_-6px_24px_rgba(0,0,0,0.2)] sm:shadow-[8px_8px_0px_#2457FF]"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b-2 border-[#101010] bg-[#101010] px-5 py-3 text-[#FFFFFF]">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em]">
            <Mail className="h-4 w-4 text-[#FFD83D]" />
            <span>New Message</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFFFFF]/60">
              Draft autosaved
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close composer"
              className="flex h-7 w-7 items-center justify-center border border-[#FFFFFF]/40 hover:bg-[#FF3535] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 max-h-[82vh] overflow-y-auto">
          {/* To / Cc / Bcc */}
          <div className="space-y-2 border-b-2 border-[#101010]/15 pb-3">
            <div className="flex items-center gap-2">
              <label className="w-12 text-xs font-black uppercase tracking-[0.12em] text-[#101010]/60">
                To
              </label>
              <input
                type="text"
                required
                placeholder="recipient@example.com (comma-separated for multiple)"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="flex-1 border-2 border-[#101010] bg-[#FFFFFF] px-3 py-1.5 text-sm font-medium text-[#101010]"
              />
              <div className="flex items-center gap-1 text-[10px] font-black uppercase">
                {!showCc && (
                  <button
                    type="button"
                    onClick={() => setShowCc(true)}
                    className="border border-[#101010]/30 px-2 py-1 hover:bg-[#FFD83D] cursor-pointer"
                  >
                    Cc
                  </button>
                )}
                {!showBcc && (
                  <button
                    type="button"
                    onClick={() => setShowBcc(true)}
                    className="border border-[#101010]/30 px-2 py-1 hover:bg-[#FFD83D] cursor-pointer"
                  >
                    Bcc
                  </button>
                )}
              </div>
            </div>

            {showCc && (
              <div className="flex items-center gap-2">
                <label className="w-12 text-xs font-black uppercase tracking-[0.12em] text-[#101010]/60">
                  Cc
                </label>
                <input
                  type="text"
                  placeholder="cc@example.com"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  className="flex-1 border-2 border-[#101010] bg-[#FFFFFF] px-3 py-1.5 text-sm text-[#101010]"
                />
              </div>
            )}

            {showBcc && (
              <div className="flex items-center gap-2">
                <label className="w-12 text-xs font-black uppercase tracking-[0.12em] text-[#101010]/60">
                  Bcc
                </label>
                <input
                  type="text"
                  placeholder="bcc@example.com"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  className="flex-1 border-2 border-[#101010] bg-[#FFFFFF] px-3 py-1.5 text-sm text-[#101010]"
                />
              </div>
            )}

            <div className="flex items-center gap-2">
              <label className="w-12 text-xs font-black uppercase tracking-[0.12em] text-[#101010]/60">
                Subj
              </label>
              <input
                type="text"
                required
                placeholder="Email subject line"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="flex-1 border-2 border-[#101010] bg-[#FFFFFF] px-3 py-1.5 text-sm font-bold text-[#101010]"
              />
            </div>
          </div>

          {/* Quick Templates + AI Draft */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-black uppercase tracking-[0.12em] text-[#101010]/55 mr-1">
                Templates:
              </span>
              {TEMPLATES.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => {
                  setSubject(t.subject);
                  setHtmlBody(t.html);
                }}
                className="border border-[#101010] bg-[#F3F3F3] px-2.5 py-1 font-bold hover:bg-[#FFD83D] transition-colors cursor-pointer"
              >
                {t.label}
              </button>
            ))}
            </div>
            <AIAssistButton
              task="compose_email"
              label="Write Email with AI"
              outputFormat="html"
              compact
              placeholder="e.g., Cold outreach to HR at Razorpay about an AI/ML internship..."
              context={{ to, subject }}
              currentText={htmlBody}
              onData={(data) => {
                if (typeof data.subject === "string" && data.subject.trim()) {
                  setSubject(data.subject.trim());
                }
                if (typeof data.htmlBody === "string" && data.htmlBody.trim()) {
                  setHtmlBody(data.htmlBody);
                }
              }}
              onReplace={(html) => setHtmlBody(html)}
              quickPresets={[
                { label: "Cold Outreach", prompt: "Write a genuine, concise cold outreach email introducing my AI/ML & Full Stack work and asking for a quick call." },
                { label: "Follow-up", prompt: "Write a polite follow-up email checking in on our previous discussion." },
                { label: "Project Proposal", prompt: "Write a crisp project proposal email outlining scope, milestones, and next steps." },
              ]}
            />
          </div>

          {/* Rich Text Composer (reusing our Ocean UI Word-style editor!) */}
          <RichTextEditor
            label="Message Body"
            value={htmlBody}
            onChange={setHtmlBody}
            placeholder="Write your email — use toolbar for bold, highlight, fonts, lists, and alignment..."
          />

          {/* Link Attachments */}
          <div className="space-y-2 border border-[#101010]/20 bg-[#F3F3F3]/60 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.12em] text-[#101010]/70">
              <Paperclip className="h-3.5 w-3.5" />
              Attachments (Link / Drive / Resume URL)
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Label (e.g., Resume.pdf)"
                value={attachName}
                onChange={(e) => setAttachName(e.target.value)}
                className="sm:w-44 border-2 border-[#101010] bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="url"
                placeholder="https://..."
                value={attachUrl}
                onChange={(e) => setAttachUrl(e.target.value)}
                className="flex-1 border-2 border-[#101010] bg-white px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleAddAttachment}
                className="inline-flex items-center justify-center gap-1 border-2 border-[#101010] bg-[#FFD83D] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.12em] hover:bg-[#101010] hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {attachments.map((a, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 border border-[#101010] bg-white px-2 py-0.5 text-[11px] font-semibold"
                  >
                    {a.name}
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[#FF3535] hover:font-black cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Result Banner */}
          {result && (
            <div
              className={`flex items-center gap-2 border-2 border-[#101010] p-3 text-xs font-bold ${
                result.status === "success"
                  ? "bg-[#C6F6E7] text-[#101010]"
                  : "bg-[#FFD6D6] text-[#101010]"
              }`}
            >
              {result.status === "success" ? (
                <CheckCircle className="h-4 w-4 text-[#0CA678]" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-[#FF3535]" />
              )}
              <span>{result.message}</span>
            </div>
          )}

          {/* HTML Preview */}
          {showPreview && (
            <div className="border-2 border-[#101010] bg-[#F3F3F3] p-4 space-y-2">
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#101010]/60">
                Email Preview
              </p>
              <div className="border-2 border-[#101010] bg-white p-4 text-sm space-y-2">
                <p><strong>To:</strong> {to || "(none)"}</p>
                {cc && <p><strong>Cc:</strong> {cc}</p>}
                {bcc && <p><strong>Bcc:</strong> {bcc}</p>}
                <p><strong>Subject:</strong> {subject || "(no subject)"}</p>
                <hr className="border-[#101010]/20" />
                <div
                  className="pop-rich-content"
                  dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(htmlBody) }}
                />
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#101010]/15 pt-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDiscard}
                className="inline-flex items-center gap-1 border-2 border-[#101010] bg-white px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-[#FF3535] hover:bg-[#FF3535] hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Discard
              </button>
              <button
                type="button"
                onClick={() => setShowPreview((p) => !p)}
                className="inline-flex items-center gap-1 border-2 border-[#101010] bg-white px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-[#101010] hover:bg-[#FFD83D] transition-colors cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                {showPreview ? "Hide Preview" : "Preview"}
              </button>
            </div>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 border-2 border-[#101010] bg-[#2457FF] px-6 py-2.5 text-xs font-black uppercase tracking-[0.18em] text-[#FFFFFF] shadow-[3px_3px_0px_#101010] hover:bg-[#101010] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              {sending ? "Sending..." : "Send Mail"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
