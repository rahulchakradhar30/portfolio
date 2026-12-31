# Technical Architecture

A concise reference for engineers working inside this repository.

## 1. Directory Layout

```text
app/
├── admin/
│   ├── layout.tsx              # Static #FAFAFA workspace (disables public float motion)
│   ├── login/page.tsx          # Hardened login + Bot Shield + Passkey/TOTP/OTP
│   └── dashboard/
│       ├── page.tsx            # Tab controller with ?tab= URL sync
│       └── components/         # AdminShell (Ctrl+K, live badges), CMS tabs, modals
├── api/
│   ├── admin/                  # Protected CRUD, AI Co-Pilot, Compose Mail, Thread Controls
│   ├── client-reply/           # Public email-gated isolated thread endpoint
│   ├── contact/                # Public Contact intake (generates replyToken)
│   ├── hire/                   # Public Hire intake (generates replyToken)
│   ├── experiences/            # Public Experience feed
│   └── chat/                   # Rate-limited public Groq portfolio chatbot
├── components/
│   ├── theme1/                 # Theme 01 Editorial Paper barrel pack
│   ├── theme2/                 # Theme 02 Immersive Room pack
│   ├── theme3/                 # Theme 03 White Pop Art Ocean pack + Audio engine
│   ├── MotionProvider.tsx      # Theme 01 motion resolver (decoupled from Theme 03)
│   ├── NavigationContext.tsx   # Deterministic back/scroll restoration stack
│   ├── SkillEvidenceModal.tsx  # Bidirectional skill proof sheet
│   └── ThemeBackground.tsx     # Active backdrop router (skipped inside /admin)
├── lib/
│   ├── adminAuth.ts            # 2h max + 15m HMAC idle cookie + revocation helpers
│   ├── groq.ts                 # Shared Groq client & AI Brain prompt builder
│   ├── mail.ts                 # Resilient SMTP (465→587 fallback) + live origin helper
│   ├── sanitizeRichHtml.ts     # Strict allow-list HTML sanitizer
│   ├── themeResolver.ts        # Theme mode & token normalization
│   ├── types.ts                # Shared TypeScript interfaces
│   └── webauthn.ts             # Proxy-safe WebAuthn rpID & origin resolver
├── reply/[token]/page.tsx      # Responsive mobile/PC client reply portal
├── projects/, skills/, certifications/, experience/, hire/, proof-mode/
└── layout.tsx                  # Live Firestore generateMetadata() + generateViewport()
```

## 2. Primary Firestore Collections

| Collection / Doc | Purpose |
|---|---|
| `portfolio/content` | Global site content, copy, `themeConfig`, `seo*`, `studyRoadmap`, `mobileDockConfig` |
| `projects` | Projects + case study fields + rich HTML `longDescription` |
| `skills` | Skills + `linkedProjectIds`, `linkedCertificationIds`, `linkedExperienceIds` |
| `certifications` | Credentials, issuer, spotlight flags, verification URLs |
| `experiences` | Roles, periods, achievements, linked skills/projects/certifications |
| `contact_messages` | Contact inquiries, `replies[]`, `replyToken`, `threadClosed` |
| `hire_requests` | Hire inquiries, `replies[]`, `replyToken`, `threadClosed` |
| `sent_emails` | Admin-composed outbound mail threads + replies |
| `site_settings/ai_profile` | Groq AI Brain persona, rules, avoided words, few-shot examples |
| `admin_activity_logs` | Audit trail including `auth.login_success`, `auth.login_failed`, `auth.logout` |

## 3. Security Model

- **Admin Auth:** Every `/api/admin/*` route enforces `assertAdminSession(request)` (Firebase session cookie checked with `checkRevoked=true`, exact `ADMIN_GOOGLE_EMAIL` match, 2-hour max `auth_time`, and 15-minute `HMAC-SHA256` signed `adminActivity` idle cookie).
- **2FA Enforcement:** Direct cookie creation on `/api/admin/auth/login` is permanently disabled (`403`).
- **Bot Protection:** Invisible honeypot input, minimum timing check, 0.6s press-and-hold human confirmation, and sliding-window rate limits (`6 req/min` on 2FA verify).
- **Client Reply Isolation:** Every thread has a unique 144-bit `replyToken` and requires constant-time email verification before exposing content.
- **Rich HTML Safety:** All editor HTML and composed emails pass through `sanitizeRichHtml()` before storage and render.

## 4. Theme Isolation Contract

- `Theme 01 (paper)`: `app/components/theme1/` + root paper components + `AnimationsTab`.
- `Theme 02 (spatial)`: `app/components/theme2/`.
- `Theme 03 (popart)`: `app/components/theme3/` + `html[data-theme-mode="popart"]`. Completely independent of Theme 01's `animationConfig` and `scrollEffects`.
- **Admin (`/admin/*`):** Always renders on a static, flat `#FAFAFA` workspace with zero public backdrop or floating animations.
