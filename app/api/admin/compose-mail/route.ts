import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/app/lib/firebaseAdmin';
import { assertAdminSession } from '@/app/lib/adminAuth';
import { logAdminAudit } from '@/app/lib/adminAudit';
import { sendMail } from '@/app/lib/mail';
import { sanitizeRichHtml, stripRichHtml } from '@/app/lib/sanitizeRichHtml';
import { validateEmail } from '@/app/lib/validation';

function parseEmailList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((e) => String(e).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[,;\s]+/)
      .map((e) => e.trim())
      .filter(Boolean);
  }
  return [];
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// GET - List all admin-composed sent emails
export async function GET(request: NextRequest) {
  try {
    const auth = await assertAdminSession(request);
    if (!auth.ok) return auth.response;

    const db = getAdminDb();
    const snap = await db
      .collection('sent_emails')
      .orderBy('sentAt', 'desc')
      .limit(100)
      .get();

    const sentEmails = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json({ success: true, sentEmails }, { status: 200 });
  } catch (error) {
    console.error('Error fetching sent emails:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load sent emails' },
      { status: 500 }
    );
  }
}

// POST - Compose & send a new email (with Gmail-like To/Cc/Bcc/HTML/Attachments)
export async function POST(request: NextRequest) {
  try {
    const auth = await assertAdminSession(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const toList = parseEmailList(body.to);
    const ccList = parseEmailList(body.cc);
    const bccList = parseEmailList(body.bcc);
    const subject = String(body.subject || '').trim();
    const rawHtml = String(body.htmlBody || body.body || '').trim();
    const attachments: { name: string; url: string }[] = Array.isArray(body.attachments)
      ? body.attachments
          .filter((a: { name?: string; url?: string }) => a && a.url)
          .map((a: { name?: string; url?: string }) => ({
            name: String(a.name || 'Attachment').trim(),
            url: String(a.url).trim(),
          }))
      : [];

    if (toList.length === 0) {
      return NextResponse.json({ error: 'At least one recipient email is required.' }, { status: 400 });
    }
    const invalidEmails = [...toList, ...ccList, ...bccList].filter((e) => !validateEmail(e));
    if (invalidEmails.length > 0) {
      return NextResponse.json(
        { error: `Invalid email address(es): ${invalidEmails.join(', ')}` },
        { status: 400 }
      );
    }
    if (!subject) {
      return NextResponse.json({ error: 'Subject is required.' }, { status: 400 });
    }
    if (!rawHtml) {
      return NextResponse.json({ error: 'Message body cannot be empty.' }, { status: 400 });
    }

    const adminEmail = auth.decoded.email || 'admin';
    const replyToken = crypto.randomBytes(18).toString('hex');
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://rahulchakradhar.dev').replace(/\/$/, '');
    const replyLink = `${siteUrl}/reply/${replyToken}`;

    const safeHtml = sanitizeRichHtml(rawHtml);
    const plainText = stripRichHtml(rawHtml);

    const attachmentHtml =
      attachments.length > 0
        ? `<div style="margin-top:20px;padding-top:14px;border-top:1px solid #e2e8f0;">
            <p style="font-size:12px;font-weight:700;margin:0 0 6px 0;color:#101010;">Attachments:</p>
            <ul style="margin:0;padding-left:18px;font-size:13px;">
              ${attachments
                .map(
                  (f) =>
                    `<li><a href="${escapeHtml(f.url)}" target="_blank" style="color:#2457FF;">${escapeHtml(f.name)}</a></li>`
                )
                .join('')}
            </ul>
          </div>`
        : '';

    const fullHtml = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;line-height:1.65;color:#101010;max-width:640px;margin:0 auto;padding:24px;border:2px solid #101010;background:#FFFFFF;">
        <div style="font-size:15px;color:#101010;">${safeHtml}</div>
        ${attachmentHtml}
        <div style="margin-top:28px;padding-top:18px;border-top:2px solid #101010;display:flex;align-items:center;justify-content:space-between;">
          <a href="${replyLink}" target="_blank" style="display:inline-block;padding:10px 18px;background:#2457FF;color:#FFFFFF;text-decoration:none;font-weight:800;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;border:2px solid #101010;">
            Reply to this conversation →
          </a>
        </div>
        <p style="font-size:11px;color:#64748b;margin-top:18px;">
          Sent via Rahul Chakradhar — Admin Communication Hub
        </p>
      </div>
    `;

    let emailStatus: 'success' | 'failed' = 'success';
    let emailError: string | undefined;
    let emailId = `msg_${Date.now()}`;

    try {
      // Combine recipients safely for nodemailer via sendMail
      const res = await sendMail({
        to: [...toList, ...ccList, ...bccList].join(', '),
        subject,
        text: `${plainText}\n\n---\nReply directly in thread: ${replyLink}`,
        html: fullHtml,
      });
      emailId = res.id;
    } catch (mailErr) {
      emailStatus = 'failed';
      emailError = mailErr instanceof Error ? mailErr.message : String(mailErr);
      console.error('Compose mail SMTP failed:', emailError);
    }

    const db = getAdminDb();
    const sentAt = new Date().toISOString();
    const docData = {
      to: toList,
      cc: ccList,
      bcc: bccList,
      subject,
      htmlBody: safeHtml,
      textBody: plainText,
      attachments,
      sentBy: adminEmail,
      sentAt,
      emailId,
      emailStatus,
      ...(emailError ? { emailError } : {}),
      replyToken,
      read: true,
      replied: false,
      replies: [],
    };

    const ref = await db.collection('sent_emails').add(docData);

    await logAdminAudit({
      request,
      email: adminEmail,
      action: 'mail.compose_send',
      status: emailStatus === 'success' ? 'success' : 'failed',
      details: { sentEmailId: ref.id, to: toList, subject, ...(emailError ? { emailError } : {}) },
    });

    return NextResponse.json(
      {
        success: true,
        emailStatus,
        ...(emailError ? { emailError } : {}),
        sentEmail: { id: ref.id, ...docData },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Compose mail error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to send email' },
      { status: 500 }
    );
  }
}

// DELETE - Delete a sent email record
export async function DELETE(request: NextRequest) {
  try {
    const auth = await assertAdminSession(request);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Email ID is required' }, { status: 400 });
    }

    const db = getAdminDb();
    await db.collection('sent_emails').doc(id).delete();
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Delete sent email error:', error);
    return NextResponse.json({ error: 'Failed to delete sent email' }, { status: 500 });
  }
}

// PATCH - Add a follow-up reply (or log an inbound client reply) on a sent email thread
export async function PATCH(request: NextRequest) {
  try {
    const auth = await assertAdminSession(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const id = String(body.id || '').trim();
    const content = String(body.content || '').trim();
    const direction: 'outbound' | 'inbound' =
      body.direction === 'inbound' ? 'inbound' : 'outbound';
    const sendAsEmail = direction === 'outbound' && body.sendAsEmail !== false;

    if (!id || !content) {
      return NextResponse.json({ error: 'Thread ID and content are required' }, { status: 400 });
    }

    const db = getAdminDb();
    const ref = db.collection('sent_emails').doc(id);
    const doc = await ref.get();
    if (!doc.exists) {
      return NextResponse.json({ error: 'Sent email thread not found' }, { status: 404 });
    }

    const data = doc.data() || {};
    const adminEmail = auth.decoded.email || 'admin';
    let emailStatus: 'success' | 'failed' = 'success';
    let emailError: string | undefined;
    let emailId = `msg_${Date.now()}`;

    if (sendAsEmail) {
      const toList = Array.isArray(data.to) ? data.to : [];
      const replyToken = data.replyToken || crypto.randomBytes(18).toString('hex');
      const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://rahulchakradhar.dev').replace(/\/$/, '');
      const replyLink = `${siteUrl}/reply/${replyToken}`;

      try {
        const res = await sendMail({
          to: toList.join(', '),
          subject: `Re: ${data.subject || 'Follow-up'}`,
          text: `${content}\n\n---\nReply in thread: ${replyLink}`,
          html: `<div style="font-family:sans-serif;line-height:1.6;max-width:620px;margin:0 auto;padding:20px;border:2px solid #101010;">
            <p style="white-space:pre-wrap;margin:0 0 18px 0;">${escapeHtml(content)}</p>
            <a href="${replyLink}" target="_blank" style="display:inline-block;padding:10px 16px;background:#2457FF;color:#FFFFFF;text-decoration:none;font-weight:800;font-size:12px;text-transform:uppercase;border:2px solid #101010;">
              Reply to this conversation →
            </a>
          </div>`,
        });
        emailId = res.id;
      } catch (err) {
        emailStatus = 'failed';
        emailError = err instanceof Error ? err.message : String(err);
      }
    }

    const replyItem = {
      id: crypto.randomUUID ? crypto.randomUUID() : `r_${Date.now()}`,
      emailId,
      content,
      repliedBy: direction === 'inbound' ? String(body.senderEmail || (data.to?.[0] ?? 'client')) : adminEmail,
      repliedAt: new Date().toISOString(),
      emailStatus,
      direction,
      senderName: direction === 'inbound' ? String(body.senderName || 'Client') : 'Rahul Chakradhar',
      senderEmail: direction === 'inbound' ? String(body.senderEmail || (data.to?.[0] ?? '')) : adminEmail,
    };

    await ref.update({
      replied: true,
      read: direction === 'inbound' ? false : true,
      replies: admin.firestore.FieldValue.arrayUnion(replyItem),
    });

    return NextResponse.json(
      { success: true, emailStatus, ...(emailError ? { emailError } : {}), reply: replyItem },
      { status: 200 }
    );
  } catch (error) {
    console.error('PATCH sent_emails error:', error);
    return NextResponse.json({ error: 'Failed to log reply' }, { status: 500 });
  }
}
