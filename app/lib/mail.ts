import nodemailer from 'nodemailer';
import { resolveRuntimeSecret } from './runtimeSecrets';

export function getPublicSiteUrl(request?: Request): string {
  if (request) {
    const origin = (request.headers.get('origin') || '').trim();
    if (/^https?:\/\/[^/]+$/i.test(origin)) {
      return origin.replace(/\/$/, '');
    }

    const fwdHost = (request.headers.get('x-forwarded-host') || request.headers.get('host') || '')
      .split(',')[0]
      .trim();
    if (fwdHost) {
      const fwdProto = (request.headers.get('x-forwarded-proto') || '')
        .split(',')[0]
        .trim() || (fwdHost.startsWith('localhost') || fwdHost.startsWith('127.') ? 'http' : 'https');
      return `${fwdProto}://${fwdHost}`.replace(/\/$/, '');
    }
  }

  const envUrl = cleanEnvValue(process.env.NEXT_PUBLIC_SITE_URL);
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/$/, '');
  }

  return 'https://rahulchakradhar.dev';
}

let transporter465: nodemailer.Transporter | null = null;
let transporter587: nodemailer.Transporter | null = null;
let lastCredKey = '';

function cleanEnvValue(raw: string | undefined, stripSpaces = false): string {
  let val = (raw || '').trim();
  // Strip accidental surrounding quotes from Vercel / .env copy-paste
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return stripSpaces ? val.replace(/\s+/g, '') : val;
}

function getCredentials() {
  const emailUser = cleanEnvValue(process.env.EMAIL_USER);
  // Gmail 16-char App Passwords are often copied with spaces — strip them safely
  const emailPass = cleanEnvValue(process.env.EMAIL_PASS, true);

  if (!emailUser || !emailPass) {
    return null;
  }
  if (emailUser.includes('[SENSITIVE]') || !emailUser.includes('@')) {
    return null;
  }
  return { emailUser, emailPass };
}

function buildTransporters(emailUser: string, emailPass: string) {
  const credKey = `${emailUser}:${emailPass}`;
  if (transporter465 && transporter587 && lastCredKey === credKey) {
    return { t465: transporter465, t587: transporter587 };
  }

  lastCredKey = credKey;
  transporter465 = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: emailUser, pass: emailPass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  transporter587 = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user: emailUser, pass: emailPass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  return { t465: transporter465, t587: transporter587 };
}

export function getMailTransporter() {
  const creds = getCredentials();
  if (!creds) {
    console.warn('Nodemailer configuration missing valid EMAIL_USER or EMAIL_PASS in environment.');
    return null;
  }
  return buildTransporters(creds.emailUser, creds.emailPass).t465;
}

interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

async function getCredentialsAsync() {
  const emailUser = await resolveRuntimeSecret('EMAIL_USER', false);
  // Gmail 16-char App Passwords are often copied with spaces — strip them safely
  const emailPass = await resolveRuntimeSecret('EMAIL_PASS', true);

  if (!emailUser || !emailPass) {
    return null;
  }
  if (emailUser.includes('[SENSITIVE]') || !emailUser.includes('@')) {
    return null;
  }
  return { emailUser, emailPass };
}

export async function sendMail({ to, subject, text, html }: SendMailOptions) {
  const creds = await getCredentialsAsync();
  if (!creds) {
    throw new Error(
      'SMTP Mail is not configured properly. Set EMAIL_USER and 16-character Gmail App Password EMAIL_PASS in Admin → Secrets & Env (Instant) or Vercel.'
    );
  }

  const { t465, t587 } = buildTransporters(creds.emailUser, creds.emailPass);
  const mailOptions = {
    from: `"Rahul Chakradhar" <${creds.emailUser}>`,
    replyTo: creds.emailUser,
    to,
    subject,
    text,
    html,
  };

  let info: nodemailer.SentMessageInfo;
  try {
    info = await t465.sendMail(mailOptions);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Retry via STARTTLS port 587 only on connection/network failures (not auth errors)
    const isAuthError = /535|534|Invalid login|BadCredentials|Username and Password not accepted/i.test(message);
    if (isAuthError) {
      throw new Error(
        `Gmail rejected the SMTP login (${message}). Verify EMAIL_USER matches the exact Google account that generated the App Password and EMAIL_PASS has all 16 characters with 2-Step Verification enabled.`
      );
    }
    console.warn('SMTP port 465 failed, retrying via port 587 STARTTLS:', message);
    info = await t587.sendMail(mailOptions);
  }

  const cleanId = String(info.messageId || '').replace(/[<>]/g, '');
  return { id: cleanId || `msg_${Date.now()}` };
}
