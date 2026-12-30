import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminDb } from '@/app/lib/firebaseAdmin';
import { assertAdminSession } from '@/app/lib/adminAuth';
import { logAdminAudit } from '@/app/lib/adminAudit';
import { getPublicSiteUrl } from '@/app/lib/mail';

type ThreadType = 'contact' | 'hire' | 'sent';

const COLLECTION_MAP: Record<ThreadType, string> = {
  contact: 'contact_messages',
  hire: 'hire_requests',
  sent: 'sent_emails',
};

export async function PATCH(request: NextRequest) {
  try {
    const auth = await assertAdminSession(request);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const type = String(body.type || '') as ThreadType;
    const id = String(body.id || '').trim();
    const action = String(body.action || '').trim();

    if (!COLLECTION_MAP[type] || !id) {
      return NextResponse.json({ error: 'Valid thread type and ID are required.' }, { status: 400 });
    }

    const db = getAdminDb();
    const ref = db.collection(COLLECTION_MAP[type]).doc(id);
    const doc = await ref.get();
    if (!doc.exists) {
      return NextResponse.json({ error: 'Thread not found.' }, { status: 404 });
    }

    const data = doc.data() || {};
    const siteUrl = getPublicSiteUrl(request);

    if (action === 'toggle_close') {
      const nextClosed =
        typeof body.closed === 'boolean' ? body.closed : !Boolean(data.threadClosed);
      await ref.update({
        threadClosed: nextClosed,
        updatedAt: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      await logAdminAudit({
        request,
        email: auth.decoded.email || 'admin',
        action: nextClosed ? 'thread.close' : 'thread.reopen',
        status: 'success',
        details: { type, id },
      });

      return NextResponse.json({ success: true, threadClosed: nextClosed });
    }

    if (action === 'regenerate_token') {
      const newToken = crypto.randomBytes(18).toString('hex');
      await ref.update({
        replyToken: newToken,
        updatedAt: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      await logAdminAudit({
        request,
        email: auth.decoded.email || 'admin',
        action: 'thread.regenerate_token',
        status: 'success',
        details: { type, id },
      });

      return NextResponse.json({
        success: true,
        replyToken: newToken,
        replyUrl: `${siteUrl}/reply/${newToken}`,
      });
    }

    if (action === 'ensure_token') {
      const existing =
        typeof data.replyToken === 'string' && data.replyToken.length >= 16
          ? data.replyToken
          : null;
      const replyToken = existing || crypto.randomBytes(18).toString('hex');
      if (!existing) {
        await ref.update({
          replyToken,
          updatedAt: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
      return NextResponse.json({
        success: true,
        replyToken,
        replyUrl: `${siteUrl}/reply/${replyToken}`,
      });
    }

    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (error) {
    console.error('[thread-control PATCH]', error);
    return NextResponse.json({ error: 'Failed to update thread.' }, { status: 500 });
  }
}
