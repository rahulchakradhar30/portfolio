import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/app/lib/firebaseAdmin';
import { sendMail } from '@/app/lib/mail';
import { enforceRateLimit } from '@/app/lib/rateLimit';

type ThreadCollection = 'contact_messages' | 'hire_requests' | 'sent_emails';

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function maskEmail(email: string): string {
  const clean = normalizeEmail(email);
  const [local, domain] = clean.split('@');
  if (!local || !domain) return '***';
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, Math.min(5, local.length - visible.length)))}@${domain}`;
}

function getAllowedEmails(collection: ThreadCollection, data: FirebaseFirestore.DocumentData): string[] {
  if (collection === 'sent_emails') {
    const list: string[] = [];
    if (Array.isArray(data.to)) list.push(...data.to.map(String));
    if (Array.isArray(data.cc)) list.push(...data.cc.map(String));
    if (Array.isArray(data.bcc)) list.push(...data.bcc.map(String));
    return list.map(normalizeEmail).filter(Boolean);
  }
  const email = normalizeEmail(String(data.email || ''));
  return email ? [email] : [];
}

function emailsMatch(candidate: string, allowedEmails: string[]): boolean {
  const norm = normalizeEmail(candidate);
  if (!norm || !norm.includes('@')) return false;
  return allowedEmails.some((allowed) => {
    const a = Buffer.from(allowed);
    const b = Buffer.from(norm);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

async function findThreadByToken(token: string) {
  const db = getAdminDb();
  const collections: ThreadCollection[] = ['contact_messages', 'hire_requests', 'sent_emails'];

  for (const col of collections) {
    const snap = await db.collection(col).where('replyToken', '==', token).limit(1).get();
    if (!snap.empty) {
      const doc = snap.docs[0];
      return { collection: col, ref: doc.ref, data: doc.data(), id: doc.id };
    }
  }
  return null;
}

function buildThreadType(col: ThreadCollection): 'contact' | 'hire' | 'mail' {
  if (col === 'hire_requests') return 'hire';
  if (col === 'sent_emails') return 'mail';
  return 'contact';
}

// GET - Verify token and (when email matches) return the single isolated thread
export async function GET(request: NextRequest) {
  try {
    const limit = enforceRateLimit({
      request,
      scope: 'client-reply-get',
      max: 40,
      windowMs: 60_000,
    });
    if (!limit.ok) return limit.response;

    const { searchParams } = new URL(request.url);
    const token = (searchParams.get('token') || '').trim();
    const verifyEmail = (
      request.headers.get('x-verify-email') ||
      searchParams.get('email') ||
      ''
    ).trim();

    if (!token || token.length < 16) {
      return NextResponse.json({ error: 'Invalid reply link.' }, { status: 400 });
    }

    const found = await findThreadByToken(token);
    if (!found) {
      return NextResponse.json(
        { error: 'Conversation not found or link was revoked.' },
        { status: 404 }
      );
    }

    const d = found.data;
    const allowedEmails = getAllowedEmails(found.collection, d);
    const primaryEmail = allowedEmails[0] || '';
    const maskedEmail = maskEmail(primaryEmail);
    const threadType = buildThreadType(found.collection);
    const threadClosed = Boolean(d.threadClosed);
    const subject =
      found.collection === 'hire_requests'
        ? `Hiring Inquiry — ${d.projectType || 'Project'}`
        : String(d.subject || 'Conversation');

    // Option B Privacy Gate: Do NOT return message content until email matches
    if (!verifyEmail || !emailsMatch(verifyEmail, allowedEmails)) {
      return NextResponse.json(
        {
          success: true,
          requiresVerification: true,
          emailMismatch: Boolean(verifyEmail),
          meta: {
            threadType,
            maskedEmail,
            subject,
            threadClosed,
          },
        },
        { status: 200 }
      );
    }

    const senderName =
      found.collection === 'hire_requests'
        ? String(d.fullName || 'Client')
        : found.collection === 'sent_emails'
        ? normalizeEmail(verifyEmail)
        : `${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Guest';

    const replies = Array.isArray(d.replies)
      ? d.replies.map((r: Record<string, unknown>) => ({
          id: String(r.id || ''),
          content: String(r.content || ''),
          direction: r.direction === 'inbound' ? 'inbound' : 'outbound',
          senderName: r.direction === 'inbound' ? senderName : 'Rahul Chakradhar',
          repliedAt: String(r.repliedAt || ''),
        }))
      : [];

    return NextResponse.json(
      {
        success: true,
        requiresVerification: false,
        thread: {
          threadType,
          subject,
          senderName,
          maskedEmail,
          threadClosed,
          originalMessage:
            found.collection === 'sent_emails'
              ? String(d.textBody || '')
              : found.collection === 'hire_requests'
              ? String(d.description || '')
              : String(d.message || ''),
          createdAt: String(d.createdAt || d.sentAt || ''),
          replies,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Client reply GET error:', error);
    return NextResponse.json({ error: 'Failed to load conversation.' }, { status: 500 });
  }
}

// POST - Save an incoming client reply right into the Admin Communication thread
export async function POST(request: NextRequest) {
  try {
    const limit = enforceRateLimit({
      request,
      scope: 'client-reply-post',
      max: 15,
      windowMs: 60_000,
    });
    if (!limit.ok) return limit.response;

    const body = await request.json();
    const token = String(body.token || '').trim();
    const email = String(body.email || '').trim();
    const message = String(body.message || '').trim();

    if (!token || token.length < 16) {
      return NextResponse.json({ error: 'Invalid reply link.' }, { status: 400 });
    }
    if (!message || message.length > 5000) {
      return NextResponse.json({ error: 'Please enter a valid reply message (max 5000 chars).' }, { status: 400 });
    }

    const found = await findThreadByToken(token);
    if (!found) {
      return NextResponse.json({ error: 'Conversation not found or link was revoked.' }, { status: 404 });
    }

    const d = found.data;
    if (d.threadClosed) {
      return NextResponse.json(
        { error: 'This conversation has been closed. Please submit a new request from the portfolio.' },
        { status: 403 }
      );
    }

    const allowedEmails = getAllowedEmails(found.collection, d);
    // Require matching recipient email for privacy binding
    if (!email || !emailsMatch(email, allowedEmails)) {
      return NextResponse.json(
        { error: 'Email verification failed. Please enter the email address this link was sent to.' },
        { status: 403 }
      );
    }

    const clientName =
      found.collection === 'hire_requests'
        ? String(d.fullName || 'Client')
        : found.collection === 'sent_emails'
        ? normalizeEmail(email)
        : `${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Client';

    const clientEmail = normalizeEmail(email);

    const replyItem = {
      id: crypto.randomUUID ? crypto.randomUUID() : `in_${Date.now()}`,
      emailId: `inbound_${Date.now()}`,
      content: message,
      repliedBy: clientEmail,
      repliedAt: new Date().toISOString(),
      emailStatus: 'success' as const,
      direction: 'inbound' as const,
      senderName: clientName,
      senderEmail: clientEmail,
    };

    const nowIso = new Date().toISOString();
    await found.ref.update({
      read: false, // Surface unread badge in Admin Communication Hub
      replied: true,
      messageStatus: 'Client Replied',
      updated_at: nowIso,
      updatedAt: nowIso,
      replies: admin.firestore.FieldValue.arrayUnion(replyItem),
    });

    // Optional non-blocking email ping to admin
    const adminInbox = (process.env.EMAIL_USER || '').trim();
    if (adminInbox && adminInbox.includes('@')) {
      sendMail({
        to: adminInbox,
        subject: `New Reply from ${clientName} — ${d.subject || d.projectType || 'Thread'}`,
        text: `${clientName} (${clientEmail}) replied to your thread:\n\n${message}\n\nOpen Admin Communication Hub to respond.`,
      }).catch((err) => console.warn('Admin reply notification email failed:', err));
    }

    return NextResponse.json({ success: true, reply: replyItem }, { status: 200 });
  } catch (error) {
    console.error('Client reply POST error:', error);
    return NextResponse.json({ error: 'Failed to submit reply.' }, { status: 500 });
  }
}
