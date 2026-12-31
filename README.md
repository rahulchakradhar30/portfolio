<div align="center">

# RAHUL CHAKRADHAR — LIVING PORTFOLIO & CMS STUDIO

**One Firestore CMS. Three Distinct Theme Architectures. Zero-Bloat Real-Time Craft.**

[Live Site](https://rahulchakradhar.dev) · [Architecture](docs/ARCHITECTURE.md) · [Prompt Guide](docs/PROMPT_GUIDE.md)

![Next.js](https://img.shields.io/badge/Next.js-16.2-000000?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19.2-149ECA?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-06B6D4?style=flat-square&logo=tailwindcss)
![Firebase](https://img.shields.io/badge/Firebase-Firestore_Admin-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Groq](https://img.shields.io/badge/AI-Groq_LLM-F55036?style=flat-square)
![WebAuthn](https://img.shields.io/badge/Auth-Passkey_%2B_TOTP_%2B_OTP-101010?style=flat-square)

</div>

---

## Philosophy

Most developer portfolios are static brochures. This platform is built as a **living, admin-controlled publishing engine**:

- **Dynamic Everything:** Every headline, project case study, experience entry, skill evidence link, SEO meta tag, theme switch, dock item, and ambient audio setting lives in **Firebase Firestore** and renders dynamically via Next.js App Router (`force-dynamic`).
- **Complete Visual Freedom:** Switch globally between **3 fully isolated Theme Packs** in one click from Admin — zero code edits, zero data loss, 100% shared backend.
- **Crafted Motion & Sound:** From an editorial paper layout to a living **underwater White Pop Art ocean** complete with procedural Web Audio API soundscapes that deepen as you scroll.
- **Hardened Private Studio:** A clean, flat Linear/Vercel-inspired Admin Studio guarded by mandatory 2FA (**Passkey**, **Google Authenticator TOTP**, or **Email OTP**), silent bot shielding, HMAC-signed idle timeouts, and full login audit logs.

---

## System Architecture

```mermaid
flowchart LR
    V["Visitor (Mobile / PC)"] --> APP["Next.js 16 App Router"]
    A["Admin (rahul / studio)"] --> AUTH["2FA Gate: Passkey / TOTP / OTP"]
    AUTH --> API["Protected /api/admin/*"]
    APP --> TR["ThemeRenderer (active themeMode)"]
    TR --> T1["Theme 01: Editorial Paper"]
    TR --> T2["Theme 02: Immersive Room"]
    TR --> T3["Theme 03: White Pop Art Ocean"]
    API --> DB["Firebase Firestore"]
    APP --> DB
    API --> GROQ["Groq AI Co-Pilot + AI Brain"]
    API --> SMTP["Gmail SMTP + /reply/[token]"]
    API --> CLD["Cloudinary Media CDN"]
```

---

## Working Sitemap

### Public Routes
| Route | Purpose |
|---|---|
| `/` | Dynamic homepage rendered by the active Theme Pack (`paper` / `spatial` / `popart`) |
| `/projects` | Full filterable projects directory |
| `/projects/[id]` | Isolated case study view (Theme 03 Ocean Case Study vs. Classic Themes 01/02) |
| `/skills` | Full skill index with clickable LinkedIn-style **Skill Evidence Modal** |
| `/certifications` | Complete credentials showcase |
| `/certifications/[id]` | Individual credential verification view |
| `/experience` | Timeline linking roles, skills, projects, and certifications |
| `/proof-mode` | Interactive Proof Mode showcase |
| `/proof-mode/[id]` | Proof Mode deep-dive experience |
| `/hire` | Dedicated Hire Me intake portal |
| `/reply/[token]` | **Email-gated private chat portal** (1 unique URL per Contact / Hire / Mail thread) |

### Private Studio Routes
| Route | Purpose |
|---|---|
| `/admin/login` | Hardened login (Honeypot + Timing + 0.6s Hold + 1-Tap Passkey / TOTP / Email OTP) |
| `/admin/dashboard` | Flat `rahul / studio` CMS with `Ctrl+K` Quick Jump, collapsible sidebar, live `1..9+` unread badges, mobile bottom bar, and 17 management views |

---

## The Three Theme Packs

| Pack | Directory | Visual Identity | Status |
|---|---|---|---|
| **Theme 01 — Editorial Paper** | `app/components/theme1/` | Warm archival paper, refined typography, configurable glassmorphism & hierarchical motion controls | Barrel Pack Organized |
| **Theme 02 — Immersive Room** | `app/components/theme2/` | Spatial showcase room with interactive depth & wall exhibits | Isolated |
| **Theme 03 — White Pop Art Ocean** | `app/components/theme3/` | Crisp white grid canvas, bold ink borders, zero-gravity drift, living underwater marine ecosystem, depth-reactive procedural Web Audio | Strictly Isolated |

> **Isolation Rule:** Theme 03 styles and motion rules are strictly scoped to `html[data-theme-mode="popart"]` and `app/components/theme3/`. Theme 01's `AnimationsTab` never overrides Theme 03.

---

## Core Working Algorithms & Engines

1. **Procedural 7-Layer Underwater Ocean Audio (`PopOceanAudio.tsx`)**
   - **0 KB** of external audio files — synthesized live via Web Audio API.
   - Layers: brown-noise deep rumble, pink-noise dual-LFO rolling swell, `C2 + G2` harmonic drone, random bubble plinks, **stereo-panned fish movement glides**, **scuba diver exhale + bubble trails**, and rare distant harmonic echo pings.
   - **Depth-Reactive Mapping:** Scroll progress (`0 → 1`) continuously scales master volume (`0.085 → 0.34`), sweeps low-pass filter (`420 Hz → 155 Hz`), and deepens rumble.
   - **Tactile Water-Droplet Click FX:** Dual-harmonic rising sine envelope on every button/link tap.
   - **Admin Master Kill-Switch:** Toggling `oceanAudioEnabled` in **Admin → Themes** immediately kills audio and hides the top-right speaker button site-wide.

2. **LinkedIn-Style Skill Evidence Graph (`SkillEvidenceModal.tsx`)**
   - Clicking any skill merges **explicit Admin links** (`linkedProjectIds`, `linkedCertificationIds`, `linkedExperienceIds`) **plus reverse links** from Experience entries (`skills` / `technologies`) and Project `tech` arrays — zero duplicate linking required.

3. **Email-Gated Isolated Two-Way Reply Threads (`/reply/[token]`)**
   - Every Contact submission, Hire request, and composed email receives a unique 144-bit cryptographic `replyToken` (`crypto.randomBytes(18)`).
   - Constant-time email matching (`crypto.timingSafeEqual`) protects every thread before revealing messages.
   - Admin controls: **Copy Thread Link**, **Close / Reopen**, **Regenerate Link** (instant revocation).

4. **Deterministic Scroll-Restoring Navigation (`NavigationContext.tsx`)**
   - Maintains an explicit `pathname + search` navigation stack (`sessionStorage`).
   - Restores exact scroll position on Back navigation while pausing `IntersectionObserver` interference and disabling smooth-scroll hijack during restore.

5. **Groq Admin AI Co-Pilot & AI Brain (`app/lib/groq.ts`)**
   - Uses live Groq models (`openai/gpt-oss-120b` → `qwen/qwen3.8-27b` → `openai/gpt-oss-20b`).
   - Combines your Firestore-stored **AI Brain** (persona, tone, signature, avoided clichés, few-shot examples) with live portfolio knowledge (projects, skills, experience, certifications) to draft case studies, replies, composed HTML emails, bios, and SEO packs.

6. **Hardened Auth & Session Guard (`app/lib/adminAuth.ts`, `app/lib/webauthn.ts`)**
   - Direct 2FA-less `/api/admin/auth/login` permanently blocked (`403`).
   - Strict **2-hour absolute max** (`auth_time`) + **15-minute server-side idle timeout** (`HMAC-SHA256` signed `adminActivity` cookie).
   - `httpOnly`, `secure`, `sameSite: 'strict'` cookies + `revokeRefreshTokens` on logout.
   - Dynamic WebAuthn `rpID` / `origin` resolution across Vercel proxy, apex/www domains, and localhost.

---

## Local Development

```bash
npm install
npm run dev
```

### Required Environment Variables (Names Only)
| Group | Variables |
|---|---|
| **Site & Admin** | `NEXT_PUBLIC_SITE_URL`, `ADMIN_GOOGLE_EMAIL`, `ADMIN_SESSION_SECRET` |
| **Firebase Client** | `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` |
| **Firebase Admin** | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` |
| **Email (SMTP)** | `EMAIL_USER`, `EMAIL_PASS` |
| **AI (Groq)** | `GROQ_API_KEY` |
| **Media** | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| **Passkeys (Optional)** | `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGIN`, `WEBAUTHN_RP_NAME` |

---

## Documentation Index
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — Deep-dive technical layout, Firestore schema, API groups, and security model.
- **[docs/PROMPT_GUIDE.md](docs/PROMPT_GUIDE.md)** — How this portfolio is prompted, structured, and safely extended.
