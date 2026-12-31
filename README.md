<p align="center">
  <img src="public/readme-banner.svg" alt="Rahul Chakradhar — Multi-Theme Living Portfolio Platform" width="100%" />
</p>

<p align="center">
  <a href="https://rahulchakradhar.dev"><img src="https://img.shields.io/badge/LIVE_SITE-rahulchakradhar.dev-2457FF?style=for-the-badge" alt="Live Site" /></a>
  <img src="https://img.shields.io/badge/THEMES-3_ISOLATED_PACKS-101010?style=for-the-badge" alt="3 Isolated Theme Packs" />
  <img src="https://img.shields.io/badge/AUDIO-PROCEDURAL_WEB_AUDIO-FFD83D?style=for-the-badge&logoColor=101010" alt="Procedural Web Audio" />
  <img src="https://img.shields.io/badge/STATUS-PRODUCTION-10B981?style=for-the-badge" alt="Production" />
</p>

<br />

```text
  “ A portfolio shouldn’t sit still like a PDF.
    It should feel alive — with sound, motion, depth, connected proof,
    and a publishing studio behind it that transforms the entire site in one click. ”
```

<br />

## What Makes This Different

Most portfolios are hardcoded single-theme landing pages. This is a **multi-theme, real-time publishing platform** built from scratch on Next.js App Router, React 19, TypeScript, Tailwind CSS 4, Framer Motion, and cloud services — where **every visual world, word, project case study, credential, career link, SEO tag, and ambient sound setting** is orchestrated dynamically.

| Pillar | What Happens |
| :--- | :--- |
| **Multi-Theme Engine** | Switch the entire live website between **3 distinct, isolated visual worlds** from the studio — zero redeploy, zero shared-CSS bleed. |
| **Living Ocean Experience** | Theme 03 replaces static backdrops with a **hand-crafted underwater ecosystem** — swimming fish, steering school behavior, roaming scuba diver, leaping dolphins, caustic rays, rising bubbles, faceted reef floor, and depth meter. |
| **Procedural Ocean Audio** | **Zero external MP3s.** A 7-layer Web Audio synthesizer crafts real-time underwater acoustics that deepen smoothly as you scroll, paired with water-droplet click feedback and stereo-panned marine micro-foley. |
| **Connected Proof Graph** | Like LinkedIn, clicking any **Skill** reveals a live evidence sheet tracing *where it was learned and applied* across Certifications, Projects, and Experience — automatically synchronized both ways. |
| **Two-Way Client Threads** | Visitors never get lost in email black holes. Each inquiry gets its own **isolated private conversation link** with a responsive mobile-first chat experience. |
| **AI Writing Co-Pilot** | Integrated directly inside the authoring studio with a customizable **AI Brand Brain** grounded in live portfolio data — drafting case studies, emails, bios, and SEO metadata in your own voice. |
| **Editorial Craft** | Custom bootstrap intro, tactile zero-gravity micro-motion, scroll-restoring back navigation, dynamic case study layouts, and a flat, distraction-free studio workspace. |

---

## The Three Visual Worlds

```mermaid
flowchart LR
    CMS["Unified Publishing Engine"] --> T1["THEME 01\nEditorial Paper"]
    CMS --> T2["THEME 02\nImmersive Room"]
    CMS --> T3["THEME 03\nWhite Pop Art Ocean"]

    T1 --- D1["Archival paper · Glass layers\nHierarchical motion studio"]
    T2 --- D2["Spatial showcase · Depth\nInteractive wall exhibits"]
    T3 --- D3["Crisp grid · Living ocean\nProcedural scroll-depth audio"]
```

- **Theme 01 — Editorial Paper** (`app/components/theme1/`)  
  Warm archival paper surfaces, clean editorial typography, configurable glassmorphism, and its own independent hierarchical animation & motion-blur controls.

- **Theme 02 — Immersive Room** (`app/components/theme2/`)  
  A spatial, gallery-inspired portfolio room presenting projects, skills, and achievements as curated exhibits.

- **Theme 03 — White Pop Art Ocean** (`app/components/theme3/`)  
  High-contrast white grid editorial design fused with crisp `#101010` ink framing, `#2457FF` cobalt, `#FFD83D` yellow, and `#FF3535` red accents — completely decoupled from Theme 01's motion preferences.

  <details>
  <summary><strong>Explore everything living inside Theme 03</strong></summary>

  <br />

  - **Oceanic Backdrop:** Multi-plane faceted coral reef floor, swaying kelp & bushes, starfish, drifting jellyfish, sunlit caustic rays, rising depth bubbles, leaping Pop Art dolphin pair, and a free-roaming scuba diver navigating horizontally and vertically across the viewport.
  - **Fish Orientation & Steering:** Smooth horizontal mirroring with clamped pitch angles so marine life never flips upside down; subtle shy-dodge reactions and two curious fish gently drawn toward the cursor.
  - **Zero-Gravity Micro-Motion:** Subtle continuous breathing drift across hero framing, typography, dossier cards, and buttons so the page feels alive without hurting readability.
  - **Nautical Depth Meter:** Real-time odometer-style depth indicator tracking scroll progression down the ocean (`-120M`, `-240M`, `-360M`, ...).
  - **Angled Hero Marquees:** Opposite-direction editorial ticker bands framing the Hero, paired with clean, straightened, calm section marquees below.
  - **Minimal Frameless Menu:** Single 3-line trigger + compact ocean audio speaker toggle aligned top-right on both mobile and desktop (with optional admin-toggleable mobile dock).

  </details>

---

## Experience Map (Every Surface of the Platform)

| Experience | Route | Highlights |
| :--- | :--- | :--- |
| **Homepage** | `/` | Dynamically assembled from the active Theme Pack, section order, and visibility controls |
| **Projects Directory** | `/projects` | Filterable showcase with spotlight ordering |
| **Case Study Pages** | `/projects/[id]` | Rich Theme 03 editorial case study (problem, solution, highlights, impact metrics, formatted notes) + Classic view for Themes 01/02 |
| **Skills & Proof** | `/skills` | Full capability index where every skill opens a live **Evidence Sheet** linking Projects, Certifications & Experience |
| **Certifications** | `/certifications` | Spotlight grid + full credential archive with external verification |
| **Credential View** | `/certifications/[id]` | Dedicated individual certificate showcase |
| **Career Timeline** | `/experience` | Structured roles linking learned skills, technologies, projects, and earned certifications |
| **Proof Mode** | `/proof-mode` | Interactive evidence & demonstration showcase |
| **Hire Me Portal** | `/hire` | Dedicated mobile-optimized project/role intake flow |
| **Private Reply Portal** | `/reply/[token]` | Responsive mobile bottom-composer & desktop two-column chat for isolated two-way conversations |
| **Public AI Chatbot** | *Site-wide* | Rate-limited conversational portfolio assistant |

---

## Deep Engineering Highlights

### 1. Real-Time 7-Layer Underwater Audio Engine
Synthesized purely in the browser via the Web Audio API — **zero audio downloads, zero buffering, zero looping seams**:

| Scroll Position | Feel | Acoustic Transformation |
| :--- | :--- | :--- |
| **Hero Surface (0%)** | Bright open water | Soft master gain (`0.085`), open `420 Hz` low-pass swell, delicate surface bubbles |
| **Mid-Dive (50%)** | Gently submerged | Smooth gain rise, deeper filtering, **stereo-panned fish glides**, **scuba exhale + bubble clusters** |
| **Deep Reef (100%)** | Full underwater depth | Rich rumble (`0.34`), muffled `155 Hz` pressure filter, rare distant harmonic echo pings |

- **Liquid Click FX:** Every interactive button and link emits a subtle, synthesized water-droplet pop.
- **Tab-Aware & Controlled:** Auto-pauses when switching browser tabs, unlocks smoothly on first interaction, remembers visitor mute preference, and includes a **master site-wide kill-switch** in Admin → Themes that hides the speaker control when muted.

### 2. Bidirectional Skill Evidence Graph
When a visitor clicks any skill (e.g., *Leadership*, *Python*, *Next.js*), the platform resolves and displays connected evidence from three sources simultaneously:
- **Certifications** where the skill was verified
- **Projects** where the skill was engineered (explicit links **plus** automatic tech-stack matching)
- **Experience** roles where the skill was applied in practice

### 3. Deterministic Scroll-Restoring Navigation
A custom navigation stack tracks internal `pathname + search` transitions and continuous scroll offsets, restoring the **exact** section and viewport position when visitors click Back — preventing jumps to the hero or middle of unrelated sections.

### 4. Rich Editorial Authoring & Image Pipeline
- **Word-Style Rich Text Editor:** Headings, bold, italic, underline, font family/size, text color, highlight marker, alignment, lists, quotes, and code — rendered cleanly through strict HTML sanitization.
- **Interactive Cover Crop Grid:** Built-in HTML5 canvas cropper matching the exact `16:10` card frame before uploading.
- **Dynamic SEO Engine:** Global title, description, keywords, canonical URL, OG image, Twitter card, robots directives, and theme color render dynamically on every request.

### 5. Private Multi-Tool Publishing Studio
Designed as a calm, flat, static workspace — intentionally stripped of public animations and clutter so editing feels instantaneous on both mobile and desktop:
- **17 Live Management Views:** Page Builder, Site Content (6-section editorial CMS), Projects, Experience, Skills, Certifications, Messages, Hire Requests, Sent Mails, Themes, Surface & Glass, Motion, Intro Sequence, Proof Mode, SEO, Access & Users, Audit Logs, and Settings.
- **Instant Navigation:** `Ctrl+K` / `⌘K` Quick Jump palette, collapsible desktop sidebar (*Expanded / Icon Rail / Hidden*), mobile slide-over drawer, and bottom quick bar.
- **Unified Communication:** Compose rich-text emails with templates, link attachments, HTML preview, and autosaved drafts — plus live unread notification badges (`1..9+`) and isolated two-way client reply threads.
- **AI Writing Studio:** Context-aware drafting for case studies, replies, composed emails, experience descriptions, skill bios, certification blurbs, about copy, and SEO packs.

### 6. Security & Privacy Posture
This platform follows **defense-in-depth** principles across authentication, authorization, input handling, and client isolation:
- Mandatory multi-factor authentication for administrative access with strict session lifetimes and inactivity enforcement
- Server-side authorization checks on every protected route and action
- Automated bot mitigation and request rate limiting
- Strict HTML sanitization for rich user/admin-authored content
- Isolated, privately verified single-thread links for client conversations
- Comprehensive administrative audit logging

*(Internal security implementation details, endpoints, token formats, and configuration values are intentionally omitted from this public document.)*

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework** | Next.js `16.2` (App Router, Turbopack), React `19.2`, TypeScript `5.x` |
| **Styling & Motion** | Tailwind CSS `4.x`, Framer Motion `12.x`, Lucide Icons, Custom CSS Themes |
| **Audio & Graphics** | Procedural Web Audio API, HTML5 Canvas, Hand-crafted SVG marine art |
| **Data & Media** | Firebase Firestore & Admin SDK, Cloudinary CDN |
| **AI & Comms** | Groq LLM API, Nodemailer SMTP |
| **Auth Standards** | Firebase Auth, WebAuthn (Passkeys), TOTP, Email OTP |

---

## Repository Map

```text
.
├── app/
│   ├── admin/                # Private studio login & flat CMS workspace
│   ├── api/                  # Server routes & integrations
│   ├── components/
│   │   ├── theme1/           # Theme 01 — Editorial Paper pack
│   │   ├── theme2/           # Theme 02 — Immersive Room pack
│   │   └── theme3/           # Theme 03 — White Pop Art Ocean pack + Audio engine
│   ├── lib/                  # Shared utilities, resolvers, types, sanitizers
│   ├── projects/             # Directory & dynamic case studies
│   ├── skills/               # Full index & evidence proof modal
│   ├── certifications/       # Credential showcase & verification pages
│   ├── experience/           # Career timeline with cross-linked evidence
│   ├── proof-mode/           # Interactive proof experiences
│   ├── hire/                 # Dedicated intake portal
│   └── reply/[token]/        # Responsive private two-way reply portal
├── public/
│   └── readme-banner.svg     # Bespoke vector showcase banner
├── docs/                     # Extended technical & prompting guides
└── README.md
```

---

## Quick Start

```bash
# Install dependencies
npm install

# Run local development server
npm run dev

# Verify types and lint
npx tsc --noEmit && npm run lint
```

> Configure your own Firebase, SMTP, Cloudinary, and Groq credentials in a local `.env.local` file (never committed to git).

---

<p align="center">
  <strong>Designed &amp; Engineered by Rahul Chakradhar</strong><br />
  <sub>AI/ML Engineering · Full Stack Architecture · Creative Systems</sub>
</p>
