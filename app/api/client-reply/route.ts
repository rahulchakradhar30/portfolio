import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/app/lib/firebaseAdmin';
import { sendMail } from '@/app/lib/mail';

type ThreadCollection = 'contact_messages' | 'hire_requests' | 'sent_emails';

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

// GET - Fetch public thread summary by replyToken
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = (searchParams.get('token') || '').trim();
    if (!token || token.length < 16) {
      return NextResponse.json({ error: 'Invalid reply link.' }, { status: 400 });
    }

    const found = await findThreadByToken(token);
    if (!found) {
      return NextResponse.json({ error: 'Conversation not found or link expired.' }, { status: 404 });
    }

    const d = found.data;
    const subject =
      found.collection === 'hire_requests'
        ? `Hiring Inquiry — ${d.projectType || 'Project'}`
        : String(d.subject || 'Conversation');

    const senderName =
      found.collection === 'hire_requests'
        ? String(d.fullName || 'Client')
        : found.collection === 'sent_emails'
        ? String(Array.isArray(d.to) ? d.to[0] : 'Recipient')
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
        thread: {
          subject,
          senderName,
          originalMessage:
            found.collection === 'sent_emails'
              ? String(d.textBody || '')
              : found.collection === 'hire_requests'
              ? String(d.description || '')
              : String(d.message || ''),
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
    const body = await request.json();
    const token = String(body.token || '').trim();
    const message = String(body.message || '').trim();

    if (!token || token.length < 16) {
      return NextResponse.json({ error: 'Invalid reply link.' }, { status: 400 });
    }
    if (!message || message.length > 5000) {
      return NextResponse.json({ error: 'Please enter a valid reply message.' }, { status: 400 });
    }

    const found = await findThreadByToken(token);
    if (!found) {
      return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
    }

    const d = found.data;
    const clientName =
      found.collection === 'hire_requests'
        ? String(d.fullName || 'Client')
        : found.collection === 'sent_emails'
        ? String(Array.isArray(d.to) ? d.to[0] : 'Recipient')
        : `${d.firstName || ''} ${d.lastName || ''}`.trim() || 'Client';

    const clientEmail =
      found.collection === 'sent_emails'
        ? String(Array.isArray(d.to) ? d.to[0] : '')
        : String(d.email || '');

    const replyItem = {
      id: crypto.randomUUID ? crypto.randomUUID() : `in_${Date.now()}`,
      emailId: `inbound_${Date.now()}`,
      content: message,
      repliedBy: clientEmail || clientName,
      repliedAt: new Date().toISOString(),
      emailStatus: 'success' as const,
      direction: 'inbound' as const,
      senderName: clientName,
      senderEmail: clientEmail,
    };

    const nowIso = new Date().toISOString();
    await found.ref.update({
      read: false, // Surface unread badge in Admin Communication Hub!
      replied: true,
      messageStatus: 'Client Replied',
      updated_at: nowIso,
      updatedAt: nowIso,
      replies: admin.firestore.FieldValue.arrayUnion(replyItem),
    });

    // Optional email ping to admin (non-blocking)
    const adminInbox = (process.env.EMAIL_USER || '').trim();
    if (adminInbox && adminInbox.includes('@')) {
      sendMail({
        to: adminInbox,
        subject: `New Reply from ${clientName} — ${d.subject || d.projectType || 'Thread'}`,
        text: `${clientName} replied to your thread:\n\n${message}\n\nOpen Admin Communication Hub to respond.`,
      }).catch((err) => console.warn('Admin reply notification email failed:', err));
    }

    return NextResponse.json({ success: true, reply: replyItem }, { status: 200 });
  } catch (error) {
    console.error('Client reply POST error:', error);
    return NextResponse.json({ error: 'Failed to submit reply.' }, { status: 500 });
  }
}
