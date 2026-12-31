<div align="center">

<br />

# RAHUL CHAKRADHAR

### Living Portfolio Platform &nbsp;·&nbsp; Multi-Theme CMS Studio &nbsp;·&nbsp; Real-Time Sound & Motion

<br />

**[Live Portfolio](https://rahulchakradhar.dev)** &nbsp;&nbsp;|&nbsp;&nbsp; **[Architecture](docs/ARCHITECTURE.md)** &nbsp;&nbsp;|&nbsp;&nbsp; **[Prompt Guide](docs/PROMPT_GUIDE.md)** &nbsp;&nbsp;|&nbsp;&nbsp; **[GitHub](https://github.com/rahulchakradhar30)**

<br />

![Next.js](https://img.shields.io/badge/Next.js-16.2-0A0A0A?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.2-0A0A0A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-0A0A0A?style=for-the-badge&logo=typescript&logoColor=3178C6)
![Tailwind](https://img.shields.io/badge/Tailwind-4.x-0A0A0A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Firebase](https://img.shields.io/badge/Firestore-Live_CMS-0A0A0A?style=for-the-badge&logo=firebase&logoColor=FFCA28)
![Groq](https://img.shields.io/badge/Groq-AI_Co--Pilot-0A0A0A?style=for-the-badge)

<br />

---

</div>

> **One backend. Three completely isolated visual architectures. Zero hardcoded content.**  
> Engineered from the ground up as a dynamic publishing engine — combining a live Firestore CMS, a calm Linear/Vercel-style private studio, Groq-powered writing automation, cryptographic two-way messaging, and a procedural underwater Web Audio engine.

<br />

## At a Glance

| Specification | Detail |
| :--- | :--- |
| **Theme Architectures** | `3` isolated packs — Editorial Paper · Immersive Room · White Pop Art Ocean |
| **Private Studio Views** | `17` live CMS modules + `Ctrl+K` Quick Jump + real-time unread badges (`1..9+`) |
| **Ambient Audio Engine** | `7` procedural Web Audio API layers · `0 KB` external audio files · scroll-depth reactive |
| **Security Posture** | Mandatory 2FA (**Passkey / TOTP / Email OTP**) · `2h` hard max · `15m` HMAC idle timeout |
| **Client Messaging** | Email-gated `/reply/[token]` chat threads (`144-bit` token · constant-time verification) |
| **AI Writing Stack** | Groq LLM (`gpt-oss-120b` → `qwen3.8-27b` → `gpt-oss-20b`) + Firestore AI Brain |
| **Code Health** | `0` TypeScript errors · `0` ESLint errors · `100%` admin routes auth-guarded |

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Public Experience"]
        V["Visitor (Mobile / Desktop)"]
        TR["ThemeRenderer"]
        T1["Theme 01: Editorial Paper"]
        T2["Theme 02: Immersive Room"]
        T3["Theme 03: White Pop Art Ocean"]
        AU["Web Audio 7-Layer Ocean Engine"]
        RP["/reply/[token] Private Thread"]
    end

    subgraph Studio["Private Admin Studio (rahul / studio)"]
        LG["Hardened Login + Bot Shield"]
        FA["Mandatory 2FA: Passkey / TOTP / OTP"]
        CM["17 CMS Views + Ctrl+K Quick Jump"]
    end

    subgraph Backend["Next.js 16 App Router & Services"]
        API["Protected /api/admin/*"]
        PUB["Public APIs: contact / hire / experiences / chat"]
        DB[("Firebase Firestore")]
        GQ["Groq AI Co-Pilot + AI Brain"]
        SM["Gmail SMTP (465 -> 587 fallback)"]
        CD["Cloudinary Media CDN"]
    end

    V --> TR
    TR --> T1 & T2 & T3
    T3 --> AU
    V --> RP & PUB
    LG --> FA --> CM --> API
    PUB --> DB
    API --> DB & GQ & SM & CD
    TR --> DB
    RP --> DB
```

---

## The Three Theme Packs

Every public section pulls from the exact same live Firestore collections. Switching themes inside **Admin → Themes** transforms the entire website instantly with zero code changes and zero data loss.

| Pack | Path | Design Language | Animation Isolation |
| :--- | :--- | :--- | :--- |
| **Theme 01 — Editorial Paper** | `app/components/theme1/` | Warm archival paper, refined serif/grotesk hierarchy, configurable glassmorphism | Controlled by `AnimationsTab` + `MotionProvider` |
| **Theme 02 — Immersive Room** | `app/components/theme2/` | Spatial showcase environment with layered wall exhibits | Self-contained |
| **Theme 03 — White Pop Art Ocean** | `app/components/theme3/` | Crisp grid canvas, bold `#101010` ink borders, `#2457FF` / `#FFD83D` / `#FF3535` accents, zero-gravity drift, living marine reef, scuba diver, dolphin pair, procedural audio | Strictly scoped to `html[data-theme-mode="popart"]` — completely decoupled from Theme 01 |

> **Admin Studio (`/admin/*`):** Intentionally renders on a flat, static `#FAFAFA` workspace with zero public canvas, zero ocean graphics, and zero floating motion so daily editing stays instant and distraction-free.

---

## Core Algorithms & Engineering Highlights

### 1. Scroll-Depth Procedural Ocean Audio (`PopOceanAudio.tsx`)
Instead of shipping multi-megabyte MP3 loops, the ocean soundscape is **synthesized live in real time** via the browser's Web Audio API. As you scroll from the Hero surface into the deep reef below, acoustics morph continuously:

| Scroll Depth | Master Gain | Low-Pass Swell Filter | Rumble Layer | Micro-Foley Activity |
| :--- | :---: | :---: | :---: | :--- |
| **0% (Hero Surface)** | `0.085` | `420 Hz` (open water) | `0.34` | Light bubble plinks |
| **50% (Mid-Ocean)** | `0.213` | `288 Hz` (submerged) | `0.56` | Stereo fish glides + diver exhale |
| **100% (Deep Reef)** | `0.340` | `155 Hz` (deep pressure) | `0.78` | Full ambiance + distant echo ping |

- **7 Layers:** Brown-noise deep rumble · Pink-noise dual-LFO swell · `C2 + G2` harmonic drone · Random bubble plinks · Stereo-panned (`StereoPannerNode`) fish glides · Scuba regulator exhale + rising bubble cluster · Rare distant underwater echo ping.
- **Tactile Feedback:** Every button/link tap plays a dual-harmonic rising sine **water droplet pop** (`65ms` cooldown).
- **Master Kill-Switch:** Admin toggles `oceanAudioEnabled` inside **Themes** — muting immediately closes the `AudioContext` and hides the top-right speaker icon site-wide.

---

### 2. LinkedIn-Style Bidirectional Skill Evidence Graph (`SkillEvidenceModal.tsx`)
Clicking any skill on the homepage or `/skills` opens a responsive proof sheet answering *"Where was this learned and applied?"*
- Merges **explicit Admin links** (`linkedProjectIds`, `linkedCertificationIds`, `linkedExperienceIds`)
- **Plus reverse inference** from Experience entries (`skills` / `technologies`) and Project `tech` arrays
- Direct navigation to live `/projects/[id]` case studies, `/experience`, and external credential verification URLs.

---

### 3. Isolated Two-Way Client Reply Architecture (`/reply/[token]`)

```mermaid
sequenceDiagram
    participant U as Client (example@gmail.com)
    participant S as Next.js Server
    participant DB as Firestore
    participant A as Admin Studio

    U->>S: Submits Contact / Hire form
    S->>DB: Create doc with unique 144-bit replyToken
    A->>S: Sends reply (or Compose Mail)
    S->>U: SMTP email with live /reply/[token] link
    U->>S: Opens link + confirms email address
    S-->>U: Constant-time match -> unlocks ONLY this thread
    U->>S: Posts reply in chat UI
    S->>DB: Appends inbound reply, marks read=false
    A->>DB: Live unread badge increments (1..9+) instantly
```

- **1 Thread = 1 Unique URL.** Submitting a new Contact or Hire request always creates a fresh thread and token.
- **Admin Controls:** Copy Thread Link · Close / Reopen Thread · Regenerate Link (instantly revokes previous URLs).

---

### 4. Groq AI Co-Pilot & Dynamic AI Brain (`app/lib/groq.ts`)
No static templates or expensive fine-tuning required.
- Stores your **AI Brain** in Firestore (`site_settings/ai_profile`): persona, role tagline, email signature, default tone, avoided cliché words, custom rules, and up to 8 few-shot style examples.
- Auto-injects **live portfolio knowledge** (projects, skills, experience, certifications) into every generation request.
- Integrated directly into **Projects** (summary, full HTML case study, problem/solution/highlights/metrics), **Messages** (context-aware replies & follow-ups), **Compose Mail** (subject + HTML body), **Experience**, **Skills**, **Certifications**, **Content**, and **SEO**.

---

### 5. Hardened Admin Security & Auth Flow (`adminAuth.ts`, `webauthn.ts`)
- **No 2FA Bypass:** Direct token login (`/api/admin/auth/login`) is permanently disabled (`403`).
- **Session Limits:** Strict **2-hour hard maximum** (`auth_time`) + **15-minute server-enforced idle expiry** backed by an `HMAC-SHA256` signed `adminActivity` cookie — closing/reopening a laptop after idle time always forces re-authentication.
- **Cookie & Header Hardening:** `httpOnly`, `secure`, `sameSite: 'strict'`, `Cache-Control: no-store`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, plus `revokeRefreshTokens` on logout.
- **Silent Bot Shield:** Invisible honeypot input, minimum submit timing check, `0.6s` press-and-hold human confirmation, and IP rate limiting (`6 req/min` on 2FA verify).
- **Proxy-Safe Passkeys:** Dynamic `rpID` / `origin` derivation across Vercel proxy, apex/www custom domains, and localhost — plus 1-tap direct biometric prompt without intermediate confirmation pages.
- **Dedicated Audit Trail:** Separate **Login Audit Logs** view tracking every verified login, method (`PASSKEY` / `TOTP` / `EMAIL_OTP`), failure, logout, IP, and timestamp.

---

### 6. Deterministic Scroll-Restoring Navigation (`NavigationContext.tsx`)
Tracks an explicit `pathname + search` navigation stack in `sessionStorage`, capturing continuous scroll positions and restoring the **exact** section and pixel offset on Back navigation while preventing smooth-scroll hijacking and observer interference.

---

<details>
<summary><strong>Complete Working Sitemap (Public & Studio Routes)</strong></summary>

<br />

**Public Routes**
| Route | Description |
| :--- | :--- |
| `/` | Dynamic homepage rendered by the active Theme Pack |
| `/projects` | Full projects directory |
| `/projects/[id]` | Isolated case study view (Theme 03 Ocean Case Study vs. Classic Themes 01/02) |
| `/skills` | Full skill directory with clickable Skill Evidence modal |
| `/certifications` | Credentials showcase |
| `/certifications/[id]` | Individual credential verification page |
| `/experience` | Career timeline with linked skills, projects, and certifications |
| `/proof-mode` & `/proof-mode/[id]` | Interactive Proof Mode showcase |
| `/hire` | Dedicated Hire Me intake portal |
| `/reply/[token]` | Email-gated private two-way reply chat portal |

**Private Studio Routes**
| Route | Description |
| :--- | :--- |
| `/admin/login` | Hardened login with Bot Shield & 1-Tap Passkey / TOTP / Email OTP |
| `/admin/dashboard` | `rahul / studio` CMS (`?tab=` synced, `Ctrl+K` Quick Jump, collapsible sidebar, live `1..9+` badges, mobile bottom bar) |

</details>

<details>
<summary><strong>Repository Structure</strong></summary>

<br />

```text
.
├── app/
│   ├── admin/                  # Login + static rahul/studio CMS (17 views)
│   ├── api/                    # Protected admin APIs + public intake/reply/chat routes
│   ├── components/
│   │   ├── theme1/             # Theme 01 — Editorial Paper barrel pack
│   │   ├── theme2/             # Theme 02 — Immersive Room pack
│   │   └── theme3/             # Theme 03 — White Pop Art Ocean pack + Audio engine
│   ├── lib/                    # Auth, Groq, SMTP, WebAuthn, HTML sanitizer, types
│   ├── projects/, skills/, certifications/, experience/, hire/, proof-mode/
│   ├── reply/[token]/          # Responsive email-gated client chat portal
│   └── layout.tsx              # Live Firestore generateMetadata() + generateViewport()
├── docs/
│   ├── ARCHITECTURE.md         # Deep-dive technical reference
│   ├── PROMPT_GUIDE.md         # Prompt rules & reusable extension templates
│   ├── AGENTS.md
│   └── CLAUDE.md
├── firestore.rules
├── next.config.ts
├── proxy.ts
└── README.md
```

</details>

<details>
<summary><strong>Local Setup & Environment Variables</strong></summary>

<br />

```bash
npm install
npm run dev
```

Verify types and lint before pushing:
```bash
npx tsc --noEmit && npm run lint
```

| Category | Required Variable Names |
| :--- | :--- |
| **Site & Admin** | `NEXT_PUBLIC_SITE_URL`, `ADMIN_GOOGLE_EMAIL`, `ADMIN_SESSION_SECRET` |
| **Firebase Client** | `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` |
| **Firebase Admin** | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` |
| **Email (SMTP)** | `EMAIL_USER`, `EMAIL_PASS` |
| **AI (Groq)** | `GROQ_API_KEY` |
| **Media CDN** | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Passkeys (Optional)** | `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGIN`, `WEBAUTHN_RP_NAME` |

</details>

---

<div align="center">

<sub>Built with precision, restraint, and curiosity · <a href="https://rahulchakradhar.dev">rahulchakradhar.dev</a></sub>

</div>
