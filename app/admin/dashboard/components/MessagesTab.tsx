"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Mail,
  Trash2,
  X,
  Send,
  Eye,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  FileText,
  Search,
  PenSquare,
  ArrowDownLeft,
  ArrowUpRight,
  Paperclip,
  MessageSquarePlus,
  Link2,
  Lock,
  Unlock,
  KeyRound,
} from "lucide-react";
import { adminAPI } from "@/app/lib/adminAPI";
import ComposeMailModal from "./ComposeMailModal";
import AIAssistButton from "./AIAssistButton";
import type { ContactMessage, HireRequest, EmailReplyItem, SentEmailRecord } from "@/app/lib/types";

export default function MessagesTab({ inboxType }: { inboxType: 'contact' | 'hire' }) {
  const [activeInbox, setActiveInbox] = useState<"contact" | "hire" | "sent">("contact");
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [hireRequests, setHireRequests] = useState<HireRequest[]>([]);
  const [sentEmails, setSentEmails] = useState<SentEmailRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "unread" | "replied">("all");

  const [selectedContact, setSelectedContact] = useState<ContactMessage | null>(null);
  const [selectedHire, setSelectedHire] = useState<HireRequest | null>(null);
  const [selectedSent, setSelectedSent] = useState<SentEmailRecord | null>(null);

  // Compose Mail Modal State
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeInitialTo, setComposeInitialTo] = useState("");
  const [composeInitialSubject, setComposeInitialSubject] = useState("");

  // Log Inbound Client Reply State
  const [logInboundOpen, setLogInboundOpen] = useState(false);
  const [inboundText, setInboundText] = useState("");
  const [loggingInbound, setLoggingInbound] = useState(false);

  // Reply Composer State
  const [replyText, setReplyText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ status: 'success' | 'failed'; message: string } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    loadInbox();
  }, []);

  useEffect(() => {
    setActiveInbox(inboxType);
  }, [inboxType]);

  // Load draft when selecting contact, hire request, or sent email
  useEffect(() => {
    const currentId = selectedContact?.id || selectedHire?.id || selectedSent?.id;
    setLogInboundOpen(false);
    setInboundText("");
    if (currentId) {
      const savedDraft = localStorage.getItem(`reply_draft_${currentId}`);
      setReplyText(savedDraft || "");
      setSendResult(null);
      setShowPreview(false);
    } else {
      setReplyText("");
      setSendResult(null);
      setShowPreview(false);
    }
  }, [selectedContact?.id, selectedHire?.id, selectedSent?.id]);

  // Draft autosave
  const handleReplyTextChange = (text: string) => {
    setReplyText(text);
    const currentId = selectedContact?.id || selectedHire?.id || selectedSent?.id;
    if (currentId) {
      if (text.trim()) {
        localStorage.setItem(`reply_draft_${currentId}`, text);
      } else {
        localStorage.removeItem(`reply_draft_${currentId}`);
      }
    }
  };

  const loadInbox = async () => {
    try {
      setLoading(true);
      const [contactRes, hireRes, sentRes] = await Promise.all([
        adminAPI.getMessages(),
        adminAPI.getHireRequests(),
        fetch('/api/admin/compose-mail').then((r) => r.json()).catch(() => ({ success: false })),
      ]);

      if (contactRes.success) {
        setContactMessages(contactRes.messages || []);
      }

      if (hireRes.success) {
        setHireRequests(hireRes.hireRequests || []);
      }

      if (sentRes && sentRes.success) {
        setSentEmails(sentRes.sentEmails || []);
      }
    } catch (error) {
      console.error('Error loading inbox:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (value?: string) => {
    if (!value) return 'Unknown time';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString();
  };

  const openContactMessage = async (message: ContactMessage) => {
    setSelectedContact(message);
    setSelectedHire(null);
    if (!message.read) {
      const res = await adminAPI.updateMessage(message.id, true);
      if (res.success) {
        setContactMessages((prev) => prev.map((item) => item.id === message.id ? { ...item, read: true } : item));
        setSelectedContact({ ...message, read: true });
      }
    }
  };

  const openHireRequest = async (request: HireRequest) => {
    setSelectedHire(request);
    setSelectedContact(null);
    if (!request.read) {
      const res = await adminAPI.updateHireRequest(request.id, true);
      if (res.success) {
        setHireRequests((prev) => prev.map((item) => item.id === request.id ? { ...item, read: true } : item));
        setSelectedHire({ ...request, read: true });
      }
    }
  };

  const toggleContactRead = async (message: ContactMessage) => {
    const res = await adminAPI.updateMessage(message.id, !message.read);
    if (!res.success) {
      alert(res.error || 'Failed to update message');
      return;
    }

    setContactMessages((prev) => prev.map((item) => item.id === message.id ? { ...item, read: !message.read } : item));
    if (selectedContact?.id === message.id) {
      setSelectedContact({ ...message, read: !message.read });
    }
  };

  const toggleHireRead = async (request: HireRequest) => {
    const res = await adminAPI.updateHireRequest(request.id, !request.read);
    if (!res.success) {
      alert(res.error || 'Failed to update hire request');
      return;
    }

    setHireRequests((prev) => prev.map((item) => item.id === request.id ? { ...item, read: !request.read } : item));
    if (selectedHire?.id === request.id) {
      setSelectedHire({ ...request, read: !request.read });
    }
  };

  const deleteContactMessage = async (messageId: string) => {
    if (!confirm('Delete this message?')) return;
    const res = await adminAPI.deleteMessage(messageId);
    if (res.success) {
      setContactMessages((prev) => prev.filter((item) => item.id !== messageId));
      if (selectedContact?.id === messageId) setSelectedContact(null);
      return;
    }
    alert(res.error || 'Failed to delete message');
  };

  const deleteHireRequest = async (requestId: string) => {
    if (!confirm('Delete this hire request?')) return;
    const res = await adminAPI.deleteHireRequest(requestId);
    if (res.success) {
      setHireRequests((prev) => prev.filter((item) => item.id !== requestId));
      if (selectedHire?.id === requestId) setSelectedHire(null);
      return;
    }
    alert(res.error || 'Failed to delete hire request');
  };

  const deleteSentEmail = async (emailId: string) => {
    if (!confirm('Delete this sent email record?')) return;
    try {
      const res = await fetch(`/api/admin/compose-mail?id=${encodeURIComponent(emailId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSentEmails((prev) => prev.filter((item) => item.id !== emailId));
        if (selectedSent?.id === emailId) setSelectedSent(null);
        return;
      }
      alert(data.error || 'Failed to delete sent email');
    } catch {
      alert('Failed to delete sent email');
    }
  };

  const handleSentFollowUp = async (
    sent: SentEmailRecord,
    direction: 'outbound' | 'inbound',
    content: string
  ) => {
    if (!content.trim()) return;
    if (direction === 'outbound') {
      setIsSending(true);
      setSendResult(null);
    } else {
      setLoggingInbound(true);
    }

    try {
      const res = await fetch('/api/admin/compose-mail', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: sent.id,
          content: content.trim(),
          direction,
          sendAsEmail: direction === 'outbound',
          senderName: direction === 'inbound' ? sent.to[0] || 'Client' : undefined,
          senderEmail: direction === 'inbound' ? sent.to[0] || '' : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (direction === 'outbound') {
          setSendResult({ status: 'failed', message: data.error || 'Failed to send follow-up' });
        } else {
          alert(data.error || 'Failed to log client reply');
        }
        return;
      }

      const newReply: EmailReplyItem = data.reply;
      const updated: SentEmailRecord = {
        ...sent,
        replied: true,
        read: true,
        replies: [...(sent.replies || []), newReply],
      };
      setSelectedSent(updated);
      setSentEmails((prev) => prev.map((item) => (item.id === sent.id ? updated : item)));

      if (direction === 'outbound') {
        if (data.emailStatus === 'success') {
          setSendResult({ status: 'success', message: 'Follow-up reply sent and logged!' });
          localStorage.removeItem(`reply_draft_${sent.id}`);
          setReplyText('');
        } else {
          setSendResult({
            status: 'failed',
            message: data.emailError
              ? `Saved, but SMTP failed: ${data.emailError}`
              : 'Saved in DB, but email dispatch failed.',
          });
        }
      } else {
        setInboundText('');
        setLogInboundOpen(false);
      }
    } catch {
      if (direction === 'outbound') {
        setSendResult({ status: 'failed', message: 'Network error sending follow-up.' });
      } else {
        alert('Network error logging client reply.');
      }
    } finally {
      setIsSending(false);
      setLoggingInbound(false);
    }
  };

  const handleLogInboundOnTicket = async (
    type: 'contact' | 'hire',
    ticket: ContactMessage | HireRequest
  ) => {
    if (!inboundText.trim()) return;
    if (!ticket.replyToken) {
      alert('Send at least one reply first to generate a thread token before logging client replies.');
      return;
    }

    setLoggingInbound(true);
    try {
      const res = await fetch('/api/client-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: ticket.replyToken,
          email: ticket.email,
          message: inboundText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to log client reply.');
        return;
      }

      const newReply: EmailReplyItem = data.reply;
      if (type === 'contact' && selectedContact) {
        const updated: ContactMessage = {
          ...selectedContact,
          replied: true,
          messageStatus: 'Client Replied',
          replies: [...(selectedContact.replies || []), newReply],
        };
        setSelectedContact(updated);
        setContactMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      } else if (type === 'hire' && selectedHire) {
        const updated: HireRequest = {
          ...selectedHire,
          replied: true,
          messageStatus: 'Client Replied',
          replies: [...(selectedHire.replies || []), newReply],
        };
        setSelectedHire(updated);
        setHireRequests((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
      }
      setInboundText('');
      setLogInboundOpen(false);
    } catch {
      alert('Network error while logging client reply.');
    } finally {
      setLoggingInbound(false);
    }
  };

  const handleCopyThreadLink = async (type: 'contact' | 'hire' | 'sent', id: string) => {
    try {
      const res = await fetch('/api/admin/thread-control', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, id, action: 'ensure_token' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to generate thread link.');
        return;
      }
      if (type === 'contact' && selectedContact?.id === id) {
        const updated = { ...selectedContact, replyToken: data.replyToken };
        setSelectedContact(updated);
        setContactMessages((prev) => prev.map((m) => (m.id === id ? updated : m)));
      } else if (type === 'hire' && selectedHire?.id === id) {
        const updated = { ...selectedHire, replyToken: data.replyToken };
        setSelectedHire(updated);
        setHireRequests((prev) => prev.map((h) => (h.id === id ? updated : h)));
      } else if (type === 'sent' && selectedSent?.id === id) {
        const updated = { ...selectedSent, replyToken: data.replyToken };
        setSelectedSent(updated);
        setSentEmails((prev) => prev.map((s) => (s.id === id ? updated : s)));
      }
      await navigator.clipboard.writeText(data.replyUrl);
      alert(`Thread link copied:\n${data.replyUrl}`);
    } catch {
      alert('Failed to copy thread link.');
    }
  };

  const handleToggleThreadClosed = async (
    type: 'contact' | 'hire' | 'sent',
    id: string,
    currentlyClosed: boolean
  ) => {
    try {
      const res = await fetch('/api/admin/thread-control', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, id, action: 'toggle_close', closed: !currentlyClosed }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to update thread status.');
        return;
      }
      const nextClosed = Boolean(data.threadClosed);
      if (type === 'contact' && selectedContact?.id === id) {
        const updated = { ...selectedContact, threadClosed: nextClosed };
        setSelectedContact(updated);
        setContactMessages((prev) => prev.map((m) => (m.id === id ? updated : m)));
      } else if (type === 'hire' && selectedHire?.id === id) {
        const updated = { ...selectedHire, threadClosed: nextClosed };
        setSelectedHire(updated);
        setHireRequests((prev) => prev.map((h) => (h.id === id ? updated : h)));
      } else if (type === 'sent' && selectedSent?.id === id) {
        const updated = { ...selectedSent, threadClosed: nextClosed };
        setSelectedSent(updated);
        setSentEmails((prev) => prev.map((s) => (s.id === id ? updated : s)));
      }
    } catch {
      alert('Network error updating thread status.');
    }
  };

  const handleRegenerateThreadToken = async (type: 'contact' | 'hire' | 'sent', id: string) => {
    if (!confirm('Regenerate this thread link? The old link sent in previous emails will stop working immediately.')) {
      return;
    }
    try {
      const res = await fetch('/api/admin/thread-control', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, id, action: 'regenerate_token' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to regenerate link.');
        return;
      }
      if (type === 'contact' && selectedContact?.id === id) {
        const updated = { ...selectedContact, replyToken: data.replyToken };
        setSelectedContact(updated);
        setContactMessages((prev) => prev.map((m) => (m.id === id ? updated : m)));
      } else if (type === 'hire' && selectedHire?.id === id) {
        const updated = { ...selectedHire, replyToken: data.replyToken };
        setSelectedHire(updated);
        setHireRequests((prev) => prev.map((h) => (h.id === id ? updated : h)));
      } else if (type === 'sent' && selectedSent?.id === id) {
        const updated = { ...selectedSent, replyToken: data.replyToken };
        setSelectedSent(updated);
        setSentEmails((prev) => prev.map((s) => (s.id === id ? updated : s)));
      }
      await navigator.clipboard.writeText(data.replyUrl).catch(() => {});
      alert(`New thread link generated & copied:\n${data.replyUrl}`);
    } catch {
      alert('Network error regenerating link.');
    }
  };

  // Dispatch Email Reply
  const handleSendReply = async (type: 'contact' | 'hire', id: string, customContent?: string) => {
    const contentToSend = customContent || replyText;
    if (!contentToSend.trim()) {
      alert('Please enter a reply message before sending.');
      return;
    }

    setIsSending(true);
    setSendResult(null);

    const res = await adminAPI.sendReply({
      requestType: type,
      ticketId: id,
      replyContent: contentToSend.trim(),
    });

    setIsSending(false);

    if (!res.success) {
      setSendResult({ status: 'failed', message: res.error || 'Failed to dispatch email reply' });
      return;
    }

    const emailStatus = res.emailStatus;
    const newReplyItem: EmailReplyItem = res.reply || {
      id: `reply_${Date.now()}`,
      emailId: `msg_${Date.now()}`,
      content: contentToSend.trim(),
      repliedBy: 'admin',
      repliedAt: new Date().toISOString(),
      emailStatus: emailStatus || 'success',
    };

    if (emailStatus === 'success') {
      setSendResult({ status: 'success', message: 'Reply sent and logged successfully!' });
      // Remove local draft
      localStorage.removeItem(`reply_draft_${id}`);
      setReplyText("");
    } else {
      const reason = (res as { emailError?: string; message?: string }).emailError || (res as { message?: string }).message;
      setSendResult({
        status: 'failed',
        message: reason
          ? `Reply saved, but email failed: ${reason}`
          : 'Reply recorded in database, but SMTP email dispatch failed.',
      });
    }

    // Update local state for replies
    if (type === 'contact' && selectedContact) {
      const updatedReplies = [...(selectedContact.replies || []), newReplyItem];
      const updatedItem = {
        ...selectedContact,
        replied: true,
        messageStatus: emailStatus === 'success' ? 'Replied' : 'Reply Failed',
        replies: updatedReplies,
      };
      setSelectedContact(updatedItem);
      setContactMessages((prev) => prev.map((item) => item.id === id ? updatedItem : item));
    } else if (type === 'hire' && selectedHire) {
      const updatedReplies = [...(selectedHire.replies || []), newReplyItem];
      const updatedItem = {
        ...selectedHire,
        replied: true,
        messageStatus: emailStatus === 'success' ? 'Replied' : 'Reply Failed',
        status: (selectedHire.status === 'new' ? 'contacted' : selectedHire.status) as HireRequest['status'],
        replies: updatedReplies,
      };
      setSelectedHire(updatedItem);
      setHireRequests((prev) => prev.map((item) => item.id === id ? updatedItem : item));
    }
  };

  // Quick Reply Template Inserter
  const applyTemplate = (templateType: string) => {
    if (selectedContact) {
      const name = `${selectedContact.firstName || ''} ${selectedContact.lastName || ''}`.trim() || 'there';
      const subj = selectedContact.subject || 'your message';
      switch (templateType) {
        case 'ack':
          handleReplyTextChange(`Hello ${name},\n\nThank you for reaching out! I have received your message regarding "${subj}" and will get back to you shortly.\n\nBest regards,\nRahul Chakradhar`);
          break;
        case 'more_info':
          handleReplyTextChange(`Hello ${name},\n\nThank you for your message regarding "${subj}". Could you please provide a few more details so I can assist you better?\n\nBest regards,\nRahul Chakradhar`);
          break;
        case 'resolved':
          handleReplyTextChange(`Hello ${name},\n\nThank you for your patience. I have reviewed and addressed your inquiry regarding "${subj}". Please let me know if you have any further questions.\n\nBest regards,\nRahul Chakradhar`);
          break;
      }
    } else if (selectedHire) {
      const name = selectedHire.fullName || 'there';
      const proj = selectedHire.projectType || 'your project inquiry';
      const comp = selectedHire.companyName ? ` (${selectedHire.companyName})` : '';
      switch (templateType) {
        case 'ack':
          handleReplyTextChange(`Hello ${name},\n\nThank you for submitting your hiring request for ${proj}${comp}! I am reviewing your requirements and will get back to you soon.\n\nBest regards,\nRahul Chakradhar`);
          break;
        case 'schedule':
          handleReplyTextChange(`Hello ${name},\n\nThanks for your hiring request regarding ${proj}${comp}. I would love to schedule a discussion to go over your goals, timeline, and budget. Please let me know a convenient time for you.\n\nBest regards,\nRahul Chakradhar`);
          break;
        case 'followup':
          handleReplyTextChange(`Hello ${name},\n\nFollowing up on your hiring inquiry for ${proj}${comp}. Please let me know if you are still looking to move forward with this project.\n\nBest regards,\nRahul Chakradhar`);
          break;
      }
    }
  };

  const buildContactReplyLink = (message: ContactMessage) => {
    const fullName = `${message.firstName || ''} ${message.lastName || ''}`.trim() || 'there';
    const subject = `Re: ${message.subject || 'Your message'}`;
    const body = [
      `Hi ${fullName},`,
      '',
      'Thank you for reaching out.',
      '',
      'Best regards,',
      'Rahul Chakradhar',
      '',
      '--- Original Message ---',
      message.message || '',
    ].join('\n');
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(message.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const buildHireReplyLink = (request: HireRequest) => {
    const subject = `Re: Hiring request - ${request.projectType || 'Project discussion'}`;
    const body = [
      `Hi ${request.fullName || 'there'},`,
      '',
      'Thanks for your hiring request. I reviewed the details and will reply shortly.',
      '',
      'Best regards,',
      'Rahul Chakradhar',
      '',
      '--- Request Summary ---',
      `Company: ${request.companyName || 'Not provided'}`,
      `Project Type: ${request.projectType || 'Not provided'}`,
      `Budget: ${request.budget || 'Not provided'}`,
      `Timeline: ${request.timeline || 'Not provided'}`,
      `Role: ${request.role || 'Not provided'}`,
      '',
      request.description || '',
    ].join('\n');
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(request.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  // Filtered lists
  const filteredContacts = contactMessages.filter((msg) => {
    const matchesSearch =
      !searchQuery ||
      `${msg.firstName} ${msg.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      msg.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      msg.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      msg.message.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (statusFilter === 'unread') return !msg.read;
    if (statusFilter === 'replied') return Boolean(msg.replied);
    return true;
  });

  const filteredHires = hireRequests.filter((req) => {
    const matchesSearch =
      !searchQuery ||
      req.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (req.companyName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.projectType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.description.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (statusFilter === 'unread') return !req.read;
    if (statusFilter === 'replied') return Boolean(req.replied);
    return true;
  });

  const filteredSent = sentEmails.filter((mail) => {
    const matchesSearch =
      !searchQuery ||
      mail.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mail.to.join(', ').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (mail.textBody || '').toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (statusFilter === 'unread') return mail.read === false;
    if (statusFilter === 'replied') return Boolean(mail.replied && (mail.replies?.length || 0) > 0);
    return true;
  });

  const contactUnreadCount = contactMessages.filter((message) => !message.read).length;
  const hireUnreadCount = hireRequests.filter((request) => !request.read).length;
  const sentUnreadCount = sentEmails.filter((mail) => mail.read === false).length;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('admin-unread-updated'));
    }
  }, [contactUnreadCount, hireUnreadCount, sentUnreadCount]);

  return (
    <div className="space-y-6">
      {/* Header & Section Selector */}
      <div className="paper-card flex flex-col gap-4 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-[var(--foreground)]">
            Admin Communication Hub
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setComposeInitialTo('');
              setComposeInitialSubject('');
              setComposeOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--foreground)] bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:opacity-95 transition"
          >
            <PenSquare className="h-4 w-4" />
            Compose Mail
          </button>
          <button
            type="button"
            onClick={() => { setActiveInbox('contact'); setSelectedContact(null); setSelectedHire(null); setSelectedSent(null); }}
            className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${
              activeInbox === 'contact'
                ? 'border-[var(--foreground)] bg-[var(--accent)] text-white shadow-sm'
                : 'border-[var(--foreground)]/10 bg-[var(--surface)] text-[var(--foreground)]/70 hover:bg-[var(--surface-soft)]'
            }`}
          >
            Contact ({contactMessages.length}) {contactUnreadCount > 0 && <span className="ml-1 rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">{contactUnreadCount} new</span>}
          </button>
          <button
            type="button"
            onClick={() => { setActiveInbox('hire'); setSelectedContact(null); setSelectedHire(null); setSelectedSent(null); }}
            className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${
              activeInbox === 'hire'
                ? 'border-[var(--foreground)] bg-[var(--accent)] text-white shadow-sm'
                : 'border-[var(--foreground)]/10 bg-[var(--surface)] text-[var(--foreground)]/70 hover:bg-[var(--surface-soft)]'
            }`}
          >
            Hire ({hireRequests.length}) {hireUnreadCount > 0 && <span className="ml-1 rounded-full bg-cyan-600 px-2 py-0.5 text-xs text-white">{hireUnreadCount} new</span>}
          </button>
          <button
            type="button"
            onClick={() => { setActiveInbox('sent'); setSelectedContact(null); setSelectedHire(null); setSelectedSent(null); }}
            className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${
              activeInbox === 'sent'
                ? 'border-[var(--foreground)] bg-[var(--accent)] text-white shadow-sm'
                : 'border-[var(--foreground)]/10 bg-[var(--surface)] text-[var(--foreground)]/70 hover:bg-[var(--surface-soft)]'
            }`}
          >
            Sent Mails ({sentEmails.length}) {sentUnreadCount > 0 && <span className="ml-1 rounded-full bg-amber-500 px-2 py-0.5 text-xs text-white">{sentUnreadCount} reply</span>}
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--foreground)]/40" />
          <input
            type="text"
            placeholder={`Search ${activeInbox === 'contact' ? 'contact messages' : activeInbox === 'hire' ? 'hire requests' : 'sent emails'}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-[var(--foreground)]/15 bg-[var(--surface)] pl-9 pr-4 py-2 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="text-[var(--foreground)]/60">Filter:</span>
          {(['all', 'unread', 'replied'] as const).map((filterKey) => (
            <button
              key={filterKey}
              type="button"
              onClick={() => setStatusFilter(filterKey)}
              className={`rounded-lg px-3 py-1.5 capitalize transition ${
                statusFilter === filterKey
                  ? 'bg-[var(--foreground)] text-[var(--surface)]'
                  : 'border border-[var(--foreground)]/10 text-[var(--foreground)]/70 hover:bg-[var(--surface-soft)]'
              }`}
            >
              {filterKey}
            </button>
          ))}
          <button
            type="button"
            onClick={loadInbox}
            className="ml-2 inline-flex items-center gap-1 rounded-lg border border-[var(--foreground)]/15 px-3 py-1.5 text-xs font-semibold text-[var(--foreground)]/70 hover:bg-[var(--surface-soft)]"
            title="Refresh Inbox"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Main Request Lists */}
      {loading ? (
        <div className="paper-card border-dashed p-12 text-center text-[var(--foreground)]/60 shadow-none">
          <RefreshCw className="mx-auto h-6 w-6 animate-spin mb-2 text-[var(--accent)]" />
          Loading requests...
        </div>
      ) : activeInbox === 'contact' ? (
        <div className="space-y-3">
          {filteredContacts.length === 0 ? (
            <div className="paper-card border-dashed p-8 text-center text-[var(--foreground)]/60 shadow-none">
              No contact messages found.
            </div>
          ) : (
            filteredContacts.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className={`cursor-pointer paper-card p-4 transition-colors ${
                  message.read
                    ? 'border-[var(--foreground)]/10 hover:border-[var(--accent)]'
                    : 'border-[var(--accent)]/50 bg-[var(--surface-soft)]/90 shadow-sm'
                }`}
                onClick={() => openContactMessage(message)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[var(--foreground)] text-base">{message.subject}</span>
                      <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
                        Contact Request
                      </span>
                      {message.replied && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                          <CheckCircle className="h-3 w-3" /> Replied ({message.replies?.length || 1})
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[var(--foreground)]/80">
                      From: {[message.firstName, message.lastName].filter(Boolean).join(' ') || 'Unknown'} &lt;{message.email}&gt;
                    </p>
                    <p className="line-clamp-2 text-sm text-[var(--foreground)]/65">
                      {message.message}
                    </p>
                    <p className="text-xs text-[var(--foreground)]/50 pt-1">{formatDate(message.createdAt)}</p>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {!message.read && (
                      <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-bold text-white">
                        New
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleContactRead(message); }}
                      className="rounded-lg border border-[var(--foreground)]/10 px-3 py-1 text-xs font-semibold text-[var(--foreground)]/75 hover:bg-[var(--surface-soft)]"
                    >
                      {message.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); deleteContactMessage(message.id); }}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 transition"
                      title="Delete message"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      ) : activeInbox === 'hire' ? (
        <div className="space-y-3">
          {filteredHires.length === 0 ? (
            <div className="paper-card border-dashed p-8 text-center text-[var(--foreground)]/60 shadow-none">
              No hire requests found.
            </div>
          ) : (
            filteredHires.map((request) => (
              <motion.div
                key={request.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className={`cursor-pointer paper-card p-4 transition-colors ${
                  request.read
                    ? 'border-[var(--foreground)]/10 hover:border-[var(--accent)]'
                    : 'border-cyan-500/50 bg-[var(--surface-soft)]/90 shadow-sm'
                }`}
                onClick={() => openHireRequest(request)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-[var(--foreground)] text-base">{request.fullName}</span>
                      <span className="rounded-md bg-purple-100 px-2 py-0.5 text-xs font-bold text-purple-800">
                        Hire Request
                      </span>
                      {request.companyName && (
                        <span className="rounded-md bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-800">
                          {request.companyName}
                        </span>
                      )}
                      {request.replied && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                          <CheckCircle className="h-3 w-3" /> Replied ({request.replies?.length || 1})
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[var(--foreground)]/80">
                      Project: <span className="font-bold text-[var(--accent)]">{request.projectType}</span> &bull; Email: &lt;{request.email}&gt;
                    </p>
                    <p className="line-clamp-2 text-sm text-[var(--foreground)]/65">
                      {request.description}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-[var(--foreground)]/50 pt-1">
                      <span>Received: {formatDate(request.createdAt)}</span>
                      {request.budget && <span>Budget: {request.budget}</span>}
                      {request.timeline && <span>Timeline: {request.timeline}</span>}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    {!request.read && (
                      <span className="rounded-full bg-cyan-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        New
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleHireRead(request); }}
                      className="rounded-lg border border-[var(--foreground)]/10 px-3 py-1 text-xs font-semibold text-[var(--foreground)]/75 hover:bg-[var(--surface-soft)]"
                    >
                      {request.read ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); deleteHireRequest(request.id); }}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 transition"
                      title="Delete request"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSent.length === 0 ? (
            <div className="paper-card border-dashed p-8 text-center text-[var(--foreground)]/60 shadow-none">
              <p>No sent emails yet.</p>
              <button
                type="button"
                onClick={() => {
                  setComposeInitialTo('');
                  setComposeInitialSubject('');
                  setComposeOpen(true);
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                <PenSquare className="h-3.5 w-3.5" /> Compose your first email
              </button>
            </div>
          ) : (
            filteredSent.map((mail) => {
              const inboundCount = (mail.replies || []).filter((r) => r.direction === 'inbound').length;
              return (
                <motion.div
                  key={mail.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`cursor-pointer paper-card p-4 transition-colors ${
                    mail.read === false
                      ? 'border-amber-500/70 bg-amber-50/40 shadow-sm'
                      : 'border-[var(--foreground)]/10 hover:border-[var(--accent)]'
                  }`}
                  onClick={() => {
                    setSelectedSent(mail);
                    setSelectedContact(null);
                    setSelectedHire(null);
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[var(--foreground)] text-base truncate">{mail.subject}</span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-800">
                          <ArrowUpRight className="h-3 w-3" /> Sent Mail
                        </span>
                        {mail.emailStatus === 'failed' ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                            <AlertTriangle className="h-3 w-3" /> Failed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                            <CheckCircle className="h-3 w-3" /> Dispatched
                          </span>
                        )}
                        {inboundCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
                            <ArrowDownLeft className="h-3 w-3" /> {inboundCount} Client {inboundCount === 1 ? 'Reply' : 'Replies'}
                          </span>
                        )}
                        {mail.attachments && mail.attachments.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                            <Paperclip className="h-3 w-3" /> {mail.attachments.length}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[var(--foreground)]/80 truncate">
                        To: {mail.to.join(', ')}
                        {mail.cc && mail.cc.length > 0 && <span className="text-xs text-[var(--foreground)]/60"> · Cc: {mail.cc.join(', ')}</span>}
                      </p>
                      <p className="line-clamp-2 text-sm text-[var(--foreground)]/65">
                        {mail.textBody}
                      </p>
                      <p className="text-xs text-[var(--foreground)]/50 pt-1">
                        Sent: {formatDate(mail.sentAt)} · {(mail.replies || []).length} follow-up(s)
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      {mail.read === false && (
                        <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white">
                          Client Replied
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSentEmail(mail.id);
                        }}
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 transition"
                        title="Delete sent email"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      )}

      {/* CONTACT REQUEST DETAIL & REPLY MODAL */}
      {selectedContact && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-xs overflow-y-auto" onClick={() => setSelectedContact(null)}>
          <div className="sm:my-8 max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-4 sm:p-6 shadow-2xl text-slate-800" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-4 border-b border-gray-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">CONTACT REQUEST</span>
                  <h3 className="text-xl font-bold text-gray-900">{selectedContact.subject}</h3>
                </div>
                <p className="mt-1 text-xs text-gray-500">Submitted: {formatDate(selectedContact.createdAt)}</p>
              </div>
              <button type="button" onClick={() => setSelectedContact(null)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                <X className="h-5 w-5" />
              </button>
            </div>

              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className={`rounded-full px-2.5 py-0.5 font-bold ${selectedContact.threadClosed ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {selectedContact.threadClosed ? 'Thread Closed' : 'Thread Open'}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyThreadLink('contact', selectedContact.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Link2 className="h-3.5 w-3.5" /> Copy Thread Link
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleThreadClosed('contact', selectedContact.id, Boolean(selectedContact.threadClosed))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {selectedContact.threadClosed ? <><Unlock className="h-3.5 w-3.5" /> Reopen Thread</> : <><Lock className="h-3.5 w-3.5" /> Close Thread</>}
                </button>
                <button
                  type="button"
                  onClick={() => handleRegenerateThreadToken('contact', selectedContact.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <KeyRound className="h-3.5 w-3.5" /> Regenerate Link
                </button>
              </div>

            <div className="space-y-6">
              {/* Existing Message Info */}
              <div className="grid gap-3 rounded-xl border border-gray-200 bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">First Name</p>
                  <p className="text-sm font-semibold text-gray-800">{selectedContact.firstName || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Last Name</p>
                  <p className="text-sm font-semibold text-gray-800">{selectedContact.lastName || 'Not provided'}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Customer Email (Authoritative Recipient)</p>
                  <p className="break-all text-sm font-bold text-blue-600">{selectedContact.email}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Customer Message</p>
                <div className="whitespace-pre-wrap rounded-xl border border-gray-200 bg-white p-4 text-sm leading-relaxed text-gray-700 shadow-xs">
                  {selectedContact.message}
                </div>
              </div>

              {/* REPLY / CONVERSATION HISTORY */}
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                    <FileText className="h-4 w-4 text-emerald-700" />
                    Conversation Thread ({selectedContact.replies?.length || 0})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setLogInboundOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-white px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-50"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    {logInboundOpen ? 'Cancel' : 'Log Client Reply'}
                  </button>
                </div>

                {logInboundOpen && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 space-y-2">
                    <p className="text-[11px] font-semibold text-blue-900">
                      Paste a reply received directly via Gmail to keep the thread complete:
                    </p>
                    <textarea
                      rows={3}
                      value={inboundText}
                      onChange={(e) => setInboundText(e.target.value)}
                      placeholder="Paste the client's reply here..."
                      className="w-full rounded-lg border border-blue-200 bg-white p-2 text-xs text-gray-800 focus:border-blue-500 focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={loggingInbound || !inboundText.trim()}
                        onClick={() => handleLogInboundOnTicket('contact', selectedContact)}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {loggingInbound ? 'Saving...' : 'Save Client Reply'}
                      </button>
                    </div>
                  </div>
                )}

                {selectedContact.replies && selectedContact.replies.length > 0 ? (
                  <div className="space-y-3">
                    {selectedContact.replies.map((r) => {
                      const isInbound = r.direction === 'inbound';
                      return (
                        <div
                          key={r.id}
                          className={`rounded-lg border p-3 shadow-xs ${
                            isInbound
                              ? 'border-blue-300 bg-blue-50/80 sm:mr-6'
                              : 'border-emerald-200 bg-white sm:ml-6'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                            <span
                              className={`inline-flex items-center gap-1 font-bold ${
                                isInbound ? 'text-blue-800' : 'text-emerald-800'
                              }`}
                            >
                              {isInbound ? (
                                <><ArrowDownLeft className="h-3.5 w-3.5" /> Client Reply · {r.senderName || r.repliedBy}</>
                              ) : (
                                <><ArrowUpRight className="h-3.5 w-3.5" /> Admin Sent · {r.repliedBy}</>
                              )}
                            </span>
                            <span>{formatDate(r.repliedAt)}</span>
                          </div>
                          <div className="whitespace-pre-wrap text-xs text-gray-800 leading-relaxed bg-white/80 p-2.5 rounded border border-gray-100">
                            {r.content}
                          </div>
                          {!isInbound && (
                            <div className="mt-2 flex items-center justify-between">
                              <span className={`inline-flex items-center gap-1 text-xs font-semibold ${r.emailStatus === 'success' ? 'text-emerald-700' : 'text-rose-600'}`}>
                                {r.emailStatus === 'success' ? (
                                  <><CheckCircle className="h-3.5 w-3.5" /> Email Dispatched Successfully</>
                                ) : (
                                  <><AlertTriangle className="h-3.5 w-3.5" /> Dispatch Failed (Saved in DB)</>
                                )}
                              </span>
                              {r.emailStatus === 'failed' && (
                                <button
                                  type="button"
                                  onClick={() => handleSendReply('contact', selectedContact.id, r.content)}
                                  disabled={isSending}
                                  className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                                >
                                  <RefreshCw className={`h-3 w-3 ${isSending ? 'animate-spin' : ''}`} /> Retry Send
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-900/60">No replies yet. Send a reply below — every outgoing email includes a secure reply link so client replies show up right here.</p>
                )}
              </div>

              {/* IN-APP REPLY COMPOSER */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-blue-900">
                    <Mail className="h-4 w-4 text-blue-600" />
                    Reply Composer (Sends via Gmail SMTP)
                  </h4>
                  <div className="flex items-center gap-2">
                    <AIAssistButton
                      task="email_reply"
                      label="AI Reply"
                      compact
                      placeholder="e.g., Thank them and ask for timeline details..."
                      context={{
                        type: "contact",
                        sender: `${selectedContact.firstName || ""} ${selectedContact.lastName || ""}`.trim(),
                        email: selectedContact.email,
                        subject: selectedContact.subject,
                        originalMessage: selectedContact.message,
                        conversationHistory: (selectedContact.replies || []).map((r) => ({
                          direction: r.direction || "outbound",
                          content: r.content,
                        })),
                      }}
                      currentText={replyText}
                      onReplace={(text) => handleReplyTextChange(text)}
                      onInsert={(text) => handleReplyTextChange(replyText ? `${replyText}\n\n${text}` : text)}
                      quickPresets={[
                        { label: "Acknowledge", prompt: "Thank them warmly, confirm receipt, and say I will review and respond soon." },
                        { label: "Ask Details", prompt: "Ask 2-3 crisp clarifying questions about their request or goals." },
                        { label: "Schedule Call", prompt: "Suggest hopping on a quick 15-minute call and ask for their preferred time slots." },
                      ]}
                    />
                    <span className="text-xs text-gray-500">Draft Autosaved</span>
                  </div>
                </div>

                {/* Quick Templates */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-gray-600">Quick Templates:</span>
                  <button type="button" onClick={() => applyTemplate('ack')} className="rounded border border-blue-200 bg-white px-2 py-1 font-medium text-blue-700 hover:bg-blue-50">
                    Acknowledgment
                  </button>
                  <button type="button" onClick={() => applyTemplate('more_info')} className="rounded border border-blue-200 bg-white px-2 py-1 font-medium text-blue-700 hover:bg-blue-50">
                    Need More Info
                  </button>
                  <button type="button" onClick={() => applyTemplate('resolved')} className="rounded border border-blue-200 bg-white px-2 py-1 font-medium text-blue-700 hover:bg-blue-50">
                    Issue Resolved
                  </button>
                </div>

                {/* Recipient & Subject Info */}
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">Recipient Email (Read-Only)</label>
                    <input type="text" readOnly value={selectedContact.email} className="w-full rounded-lg border border-gray-300 bg-gray-100 p-2 font-medium text-gray-700 cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">Generated Subject</label>
                    <input type="text" readOnly value={`Re: ${selectedContact.subject || 'Your message'}`} className="w-full rounded-lg border border-gray-300 bg-gray-100 p-2 font-medium text-gray-700 cursor-not-allowed" />
                  </div>
                </div>

                {/* Textarea */}
                <div>
                  <div className="flex justify-between items-center mb-1 text-xs">
                    <label className="font-semibold text-gray-700">Reply Message</label>
                    <span className="text-gray-400">{replyText.length} characters</span>
                  </div>
                  <textarea
                    rows={5}
                    placeholder="Type your response to the customer..."
                    value={replyText}
                    onChange={(e) => handleReplyTextChange(e.target.value)}
                    className="w-full rounded-xl border border-blue-200 bg-white p-3 text-sm text-gray-800 focus:border-blue-500 focus:outline-none shadow-xs"
                  />
                </div>

                {/* Notification Result Banner */}
                {sendResult && (
                  <div className={`p-3 rounded-lg text-xs font-semibold flex items-center justify-between ${sendResult.status === 'success' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-100 text-rose-800 border border-rose-300'}`}>
                    <span className="flex items-center gap-1.5">
                      {sendResult.status === 'success' ? <CheckCircle className="h-4 w-4 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 text-rose-600" />}
                      {sendResult.message}
                    </span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPreview(!showPreview)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      <Eye className="h-3.5 w-3.5 text-gray-600" />
                      {showPreview ? 'Hide Preview' : 'Preview Email'}
                    </button>
                    <a href={buildContactReplyLink(selectedContact)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                      Open in Gmail
                    </a>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => deleteContactMessage(selectedContact.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendReply('contact', selectedContact.id)}
                      disabled={isSending || !replyText.trim()}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:opacity-95 disabled:opacity-50 transition"
                    >
                      <Send className={`h-3.5 w-3.5 ${isSending ? 'animate-bounce' : ''}`} />
                      {isSending ? 'Sending Email...' : 'Send Reply'}
                    </button>
                  </div>
                </div>

                {/* Email Preview Modal / Box */}
                {showPreview && (
                  <div className="mt-4 rounded-xl border border-slate-300 bg-white p-4 text-slate-800 shadow-inner space-y-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">HTML Email Preview</p>
                    <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 text-xs font-sans space-y-3">
                      <p className="font-semibold text-slate-900">To: {selectedContact.email}</p>
                      <p className="font-semibold text-slate-900">Subject: Re: {selectedContact.subject || 'Your message'}</p>
                      <hr className="border-slate-200" />
                      <p>Hello {[selectedContact.firstName, selectedContact.lastName].filter(Boolean).join(' ') || 'Valued Customer'},</p>
                      <div className="p-3 bg-white border-l-4 border-blue-500 rounded border border-slate-200 whitespace-pre-wrap">
                        {replyText || '(Your reply content will appear here...)'}
                      </div>
                      <div className="p-3 bg-slate-100 rounded border border-slate-200 text-slate-600 whitespace-pre-wrap">
                        <p className="font-semibold">Original Message:</p>
                        {selectedContact.message}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* HIRE REQUEST DETAIL & REPLY MODAL */}
      {selectedHire && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-xs overflow-y-auto" onClick={() => setSelectedHire(null)}>
          <div className="sm:my-8 max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-4 sm:p-6 shadow-2xl text-slate-800" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-4 border-b border-gray-200 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800">HIRE ME REQUEST</span>
                  <h3 className="text-xl font-bold text-gray-900">{selectedHire.fullName}</h3>
                </div>
                <p className="mt-1 text-xs text-gray-500">Submitted: {formatDate(selectedHire.createdAt)}</p>
              </div>
              <button type="button" onClick={() => setSelectedHire(null)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">
                <X className="h-5 w-5" />
              </button>
            </div>

              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className={`rounded-full px-2.5 py-0.5 font-bold ${selectedHire.threadClosed ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {selectedHire.threadClosed ? 'Thread Closed' : 'Thread Open'}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyThreadLink('hire', selectedHire.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Link2 className="h-3.5 w-3.5" /> Copy Thread Link
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleThreadClosed('hire', selectedHire.id, Boolean(selectedHire.threadClosed))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {selectedHire.threadClosed ? <><Unlock className="h-3.5 w-3.5" /> Reopen Thread</> : <><Lock className="h-3.5 w-3.5" /> Close Thread</>}
                </button>
                <button
                  type="button"
                  onClick={() => handleRegenerateThreadToken('hire', selectedHire.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <KeyRound className="h-3.5 w-3.5" /> Regenerate Link
                </button>
              </div>

            <div className="space-y-6">
              {/* Request Info Fields */}
              <div className="grid gap-3 rounded-xl border border-gray-200 bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Company</p>
                  <p className="text-sm font-semibold text-gray-800">{selectedHire.companyName || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Project Type</p>
                  <p className="text-sm font-bold text-purple-700">{selectedHire.projectType}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Applicant Email (Authoritative Recipient)</p>
                  <p className="break-all text-sm font-bold text-blue-600">{selectedHire.email}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Phone</p>
                  <p className="text-sm font-semibold text-gray-800">{selectedHire.phone || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Website</p>
                  <p className="break-all text-sm font-semibold text-gray-800">{selectedHire.website || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Role Needed</p>
                  <p className="text-sm font-semibold text-gray-800">{selectedHire.role || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Budget</p>
                  <p className="text-sm font-semibold text-gray-800">{selectedHire.budget || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Timeline</p>
                  <p className="text-sm font-semibold text-gray-800">{selectedHire.timeline || 'Not provided'}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Project Description</p>
                <div className="whitespace-pre-wrap rounded-xl border border-gray-200 bg-white p-4 text-sm leading-relaxed text-gray-700 shadow-xs">
                  {selectedHire.description}
                </div>
              </div>

              {/* REPLY / CONVERSATION HISTORY */}
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                    <FileText className="h-4 w-4 text-emerald-700" />
                    Conversation Thread ({selectedHire.replies?.length || 0})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setLogInboundOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-white px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-50"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    {logInboundOpen ? 'Cancel' : 'Log Client Reply'}
                  </button>
                </div>

                {logInboundOpen && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 space-y-2">
                    <p className="text-[11px] font-semibold text-blue-900">
                      Paste a reply received directly via Gmail to keep the thread complete:
                    </p>
                    <textarea
                      rows={3}
                      value={inboundText}
                      onChange={(e) => setInboundText(e.target.value)}
                      placeholder="Paste the client's reply here..."
                      className="w-full rounded-lg border border-blue-200 bg-white p-2 text-xs text-gray-800 focus:border-blue-500 focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={loggingInbound || !inboundText.trim()}
                        onClick={() => handleLogInboundOnTicket('hire', selectedHire)}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {loggingInbound ? 'Saving...' : 'Save Client Reply'}
                      </button>
                    </div>
                  </div>
                )}

                {selectedHire.replies && selectedHire.replies.length > 0 ? (
                  <div className="space-y-3">
                    {selectedHire.replies.map((r) => {
                      const isInbound = r.direction === 'inbound';
                      return (
                        <div
                          key={r.id}
                          className={`rounded-lg border p-3 shadow-xs ${
                            isInbound
                              ? 'border-blue-300 bg-blue-50/80 sm:mr-6'
                              : 'border-emerald-200 bg-white sm:ml-6'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                            <span
                              className={`inline-flex items-center gap-1 font-bold ${
                                isInbound ? 'text-blue-800' : 'text-emerald-800'
                              }`}
                            >
                              {isInbound ? (
                                <><ArrowDownLeft className="h-3.5 w-3.5" /> Client Reply · {r.senderName || r.repliedBy}</>
                              ) : (
                                <><ArrowUpRight className="h-3.5 w-3.5" /> Admin Sent · {r.repliedBy}</>
                              )}
                            </span>
                            <span>{formatDate(r.repliedAt)}</span>
                          </div>
                          <div className="whitespace-pre-wrap text-xs text-gray-800 leading-relaxed bg-white/80 p-2.5 rounded border border-gray-100">
                            {r.content}
                          </div>
                          {!isInbound && (
                            <div className="mt-2 flex items-center justify-between">
                              <span className={`inline-flex items-center gap-1 text-xs font-semibold ${r.emailStatus === 'success' ? 'text-emerald-700' : 'text-rose-600'}`}>
                                {r.emailStatus === 'success' ? (
                                  <><CheckCircle className="h-3.5 w-3.5" /> Email Dispatched Successfully</>
                                ) : (
                                  <><AlertTriangle className="h-3.5 w-3.5" /> Dispatch Failed (Saved in DB)</>
                                )}
                              </span>
                              {r.emailStatus === 'failed' && (
                                <button
                                  type="button"
                                  onClick={() => handleSendReply('hire', selectedHire.id, r.content)}
                                  disabled={isSending}
                                  className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                                >
                                  <RefreshCw className={`h-3 w-3 ${isSending ? 'animate-spin' : ''}`} /> Retry Send
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-900/60">No replies yet. Send a reply below — every outgoing email includes a secure reply link so client replies show up right here.</p>
                )}
              </div>

              {/* IN-APP REPLY COMPOSER */}
              <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-purple-900">
                    <Mail className="h-4 w-4 text-purple-600" />
                    Reply Composer (Sends via Gmail SMTP)
                  </h4>
                  <div className="flex items-center gap-2">
                    <AIAssistButton
                      task="email_reply"
                      label="AI Reply"
                      compact
                      placeholder="e.g., Express interest in the project and propose a discovery call..."
                      context={{
                        type: "hire",
                        sender: selectedHire.fullName,
                        company: selectedHire.companyName,
                        projectType: selectedHire.projectType,
                        role: selectedHire.role,
                        budget: selectedHire.budget,
                        timeline: selectedHire.timeline,
                        originalMessage: selectedHire.description,
                        conversationHistory: (selectedHire.replies || []).map((r) => ({
                          direction: r.direction || "outbound",
                          content: r.content,
                        })),
                      }}
                      currentText={replyText}
                      onReplace={(text) => handleReplyTextChange(text)}
                      onInsert={(text) => handleReplyTextChange(replyText ? `${replyText}\n\n${text}` : text)}
                      quickPresets={[
                        { label: "Interested + Call", prompt: "Confirm interest, mention relevant skills/projects, and propose a quick discovery call." },
                        { label: "Ask Scope", prompt: "Ask clarifying questions about deliverables, timeline, and budget range." },
                        { label: "Polite Decline", prompt: "Politely decline due to current bandwidth while keeping the door open for future work." },
                      ]}
                    />
                    <span className="text-xs text-gray-500">Draft Autosaved</span>
                  </div>
                </div>

                {/* Quick Templates */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-gray-600">Quick Templates:</span>
                  <button type="button" onClick={() => applyTemplate('ack')} className="rounded border border-purple-200 bg-white px-2 py-1 font-medium text-purple-700 hover:bg-purple-50">
                    Received Ack
                  </button>
                  <button type="button" onClick={() => applyTemplate('schedule')} className="rounded border border-purple-200 bg-white px-2 py-1 font-medium text-purple-700 hover:bg-purple-50">
                    Schedule Call
                  </button>
                  <button type="button" onClick={() => applyTemplate('followup')} className="rounded border border-purple-200 bg-white px-2 py-1 font-medium text-purple-700 hover:bg-purple-50">
                    Follow-up
                  </button>
                </div>

                {/* Recipient & Subject Info */}
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">Applicant Email (Read-Only)</label>
                    <input type="text" readOnly value={selectedHire.email} className="w-full rounded-lg border border-gray-300 bg-gray-100 p-2 font-medium text-gray-700 cursor-not-allowed" />
                  </div>
                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">Generated Subject</label>
                    <input type="text" readOnly value={`Re: Hiring Request — ${selectedHire.projectType || 'Project Inquiry'}`} className="w-full rounded-lg border border-gray-300 bg-gray-100 p-2 font-medium text-gray-700 cursor-not-allowed" />
                  </div>
                </div>

                {/* Textarea */}
                <div>
                  <div className="flex justify-between items-center mb-1 text-xs">
                    <label className="font-semibold text-gray-700">Reply Message</label>
                    <span className="text-gray-400">{replyText.length} characters</span>
                  </div>
                  <textarea
                    rows={5}
                    placeholder="Type your hiring response..."
                    value={replyText}
                    onChange={(e) => handleReplyTextChange(e.target.value)}
                    className="w-full rounded-xl border border-purple-200 bg-white p-3 text-sm text-gray-800 focus:border-purple-500 focus:outline-none shadow-xs"
                  />
                </div>

                {/* Notification Result Banner */}
                {sendResult && (
                  <div className={`p-3 rounded-lg text-xs font-semibold flex items-center justify-between ${sendResult.status === 'success' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-100 text-rose-800 border border-rose-300'}`}>
                    <span className="flex items-center gap-1.5">
                      {sendResult.status === 'success' ? <CheckCircle className="h-4 w-4 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 text-rose-600" />}
                      {sendResult.message}
                    </span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPreview(!showPreview)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      <Eye className="h-3.5 w-3.5 text-gray-600" />
                      {showPreview ? 'Hide Preview' : 'Preview Email'}
                    </button>
                    <a href={buildHireReplyLink(selectedHire)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                      Open in Gmail
                    </a>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => deleteHireRequest(selectedHire.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendReply('hire', selectedHire.id)}
                      disabled={isSending || !replyText.trim()}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:opacity-95 disabled:opacity-50 transition"
                    >
                      <Send className={`h-3.5 w-3.5 ${isSending ? 'animate-bounce' : ''}`} />
                      {isSending ? 'Sending Email...' : 'Send Reply'}
                    </button>
                  </div>
                </div>

                {/* Email Preview Modal / Box */}
                {showPreview && (
                  <div className="mt-4 rounded-xl border border-slate-300 bg-white p-4 text-slate-800 shadow-inner space-y-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">HTML Email Preview</p>
                    <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 text-xs font-sans space-y-3">
                      <p className="font-semibold text-slate-900">To: {selectedHire.email}</p>
                      <p className="font-semibold text-slate-900">Subject: Re: Hiring Request — {selectedHire.projectType || 'Project Inquiry'}</p>
                      <hr className="border-slate-200" />
                      <p>Hello {selectedHire.fullName || 'Valued Applicant'},</p>
                      <div className="p-3 bg-white border-l-4 border-purple-500 rounded border border-slate-200 whitespace-pre-wrap">
                        {replyText || '(Your reply content will appear here...)'}
                      </div>
                      <div className="p-3 bg-slate-100 rounded border border-slate-200 text-slate-600 whitespace-pre-wrap">
                        <p className="font-semibold">Original Hiring Inquiry:</p>
                        <p>Company: {selectedHire.companyName || 'N/A'}</p>
                        <p>Project: {selectedHire.projectType}</p>
                        <p>Budget: {selectedHire.budget || 'N/A'} | Timeline: {selectedHire.timeline || 'N/A'}</p>
                        <p className="mt-1">{selectedHire.description}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SENT EMAIL DETAIL & FOLLOW-UP MODAL */}
      {selectedSent && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-xs overflow-y-auto"
          onClick={() => setSelectedSent(null)}
        >
          <div
            className="sm:my-8 max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-4 sm:p-6 shadow-2xl text-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4 border-b border-gray-200 pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="rounded-md bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                    SENT MAIL
                  </span>
                  <h3 className="text-xl font-bold text-gray-900">{selectedSent.subject}</h3>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Sent: {formatDate(selectedSent.sentAt)} · By {selectedSent.sentBy}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSent(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className={`rounded-full px-2.5 py-0.5 font-bold ${selectedSent.threadClosed ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {selectedSent.threadClosed ? 'Thread Closed' : 'Thread Open'}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyThreadLink('sent', selectedSent.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Link2 className="h-3.5 w-3.5" /> Copy Thread Link
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleThreadClosed('sent', selectedSent.id, Boolean(selectedSent.threadClosed))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {selectedSent.threadClosed ? <><Unlock className="h-3.5 w-3.5" /> Reopen Thread</> : <><Lock className="h-3.5 w-3.5" /> Close Thread</>}
                </button>
                <button
                  type="button"
                  onClick={() => handleRegenerateThreadToken('sent', selectedSent.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <KeyRound className="h-3.5 w-3.5" /> Regenerate Link
                </button>
              </div>

            <div className="space-y-5">
              {/* Metadata */}
              <div className="grid gap-3 rounded-xl border border-gray-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <p className="font-semibold uppercase tracking-wide text-gray-500">To</p>
                  <p className="font-bold text-blue-700 break-all">{selectedSent.to.join(', ')}</p>
                </div>
                {selectedSent.cc && selectedSent.cc.length > 0 && (
                  <div>
                    <p className="font-semibold uppercase tracking-wide text-gray-500">Cc</p>
                    <p className="font-semibold text-gray-800 break-all">{selectedSent.cc.join(', ')}</p>
                  </div>
                )}
                {selectedSent.bcc && selectedSent.bcc.length > 0 && (
                  <div>
                    <p className="font-semibold uppercase tracking-wide text-gray-500">Bcc</p>
                    <p className="font-semibold text-gray-800 break-all">{selectedSent.bcc.join(', ')}</p>
                  </div>
                )}
              </div>

              {/* Body */}
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Message Body</p>
                <div
                  className="prose prose-sm max-w-none rounded-xl border border-gray-200 bg-white p-4 text-gray-800 shadow-xs"
                  dangerouslySetInnerHTML={{ __html: selectedSent.htmlBody }}
                />
              </div>

              {/* Attachments */}
              {selectedSent.attachments && selectedSent.attachments.length > 0 && (
                <div className="rounded-xl border border-gray-200 bg-slate-50 p-3 space-y-1.5">
                  <p className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5" /> Attachments ({selectedSent.attachments.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedSent.attachments.map((att, idx) => (
                      <a
                        key={`${att.url}-${idx}`}
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                      >
                        <Paperclip className="h-3 w-3" /> {att.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Conversation Thread */}
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                    <FileText className="h-4 w-4 text-emerald-700" />
                    Conversation Thread ({selectedSent.replies?.length || 0})
                  </h4>
                  <button
                    type="button"
                    onClick={() => setLogInboundOpen((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-white px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-50"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    {logInboundOpen ? 'Cancel' : 'Log Client Reply'}
                  </button>
                </div>

                {logInboundOpen && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 space-y-2">
                    <textarea
                      rows={3}
                      value={inboundText}
                      onChange={(e) => setInboundText(e.target.value)}
                      placeholder="Paste the client's reply here..."
                      className="w-full rounded-lg border border-blue-200 bg-white p-2 text-xs text-gray-800 focus:border-blue-500 focus:outline-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={loggingInbound || !inboundText.trim()}
                        onClick={() => handleSentFollowUp(selectedSent, 'inbound', inboundText)}
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {loggingInbound ? 'Saving...' : 'Save Client Reply'}
                      </button>
                    </div>
                  </div>
                )}

                {selectedSent.replies && selectedSent.replies.length > 0 ? (
                  <div className="space-y-3">
                    {selectedSent.replies.map((r) => {
                      const isInbound = r.direction === 'inbound';
                      return (
                        <div
                          key={r.id}
                          className={`rounded-lg border p-3 shadow-xs ${
                            isInbound
                              ? 'border-blue-300 bg-blue-50/80 sm:mr-6'
                              : 'border-emerald-200 bg-white sm:ml-6'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                            <span
                              className={`inline-flex items-center gap-1 font-bold ${
                                isInbound ? 'text-blue-800' : 'text-emerald-800'
                              }`}
                            >
                              {isInbound ? (
                                <><ArrowDownLeft className="h-3.5 w-3.5" /> Client Reply · {r.senderName || r.repliedBy}</>
                              ) : (
                                <><ArrowUpRight className="h-3.5 w-3.5" /> Admin Follow-up · {r.repliedBy}</>
                              )}
                            </span>
                            <span>{formatDate(r.repliedAt)}</span>
                          </div>
                          <div className="whitespace-pre-wrap text-xs text-gray-800 leading-relaxed bg-white/80 p-2.5 rounded border border-gray-100">
                            {r.content}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-900/60">No follow-ups yet. Replies sent via the secure link inside this email will appear here automatically.</p>
                )}
              </div>

              {/* Follow-up Reply Composer */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-indigo-900">
                    <Mail className="h-4 w-4 text-indigo-600" />
                    Send Follow-up Reply
                  </h4>
                  <AIAssistButton
                    task="email_reply"
                    label="AI Follow-up"
                    compact
                    placeholder="e.g., Polite bump asking if they had a chance to review..."
                    context={{
                      type: "sent_followup",
                      to: selectedSent.to,
                      subject: selectedSent.subject,
                      originalMessage: selectedSent.textBody,
                      conversationHistory: (selectedSent.replies || []).map((r) => ({
                        direction: r.direction || "outbound",
                        content: r.content,
                      })),
                    }}
                    currentText={replyText}
                    onReplace={(text) => handleReplyTextChange(text)}
                  />
                </div>
                <textarea
                  rows={4}
                  placeholder="Write a follow-up message in this thread..."
                  value={replyText}
                  onChange={(e) => handleReplyTextChange(e.target.value)}
                  className="w-full rounded-xl border border-indigo-200 bg-white p-3 text-sm text-gray-800 focus:border-indigo-500 focus:outline-none shadow-xs"
                />
                {sendResult && (
                  <div
                    className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                      sendResult.status === 'success'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}
                  >
                    {sendResult.status === 'success' ? (
                      <CheckCircle className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                    )}
                    {sendResult.message}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setComposeInitialTo(selectedSent.to.join(', '));
                        setComposeInitialSubject(
                          selectedSent.subject.startsWith('Re:')
                            ? selectedSent.subject
                            : `Re: ${selectedSent.subject}`
                        );
                        setSelectedSent(null);
                        setComposeOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      <PenSquare className="h-3.5 w-3.5" /> Open in Compose
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSentEmail(selectedSent.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={isSending || !replyText.trim()}
                    onClick={() => handleSentFollowUp(selectedSent, 'outbound', replyText)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:opacity-95 disabled:opacity-50 transition"
                  >
                    <Send className={`h-3.5 w-3.5 ${isSending ? 'animate-bounce' : ''}`} />
                    {isSending ? 'Sending...' : 'Send Follow-up'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GMAIL-STYLE COMPOSE MAIL MODAL */}
      <ComposeMailModal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        initialTo={composeInitialTo}
        initialSubject={composeInitialSubject}
        onSent={(record) => {
          setSentEmails((prev) => [record, ...prev]);
          setActiveInbox('sent');
        }}
      />
    </div>
  );
}

