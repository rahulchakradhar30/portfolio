# Prompt Guide — How This Portfolio Is Prompted & Extended

This document captures the exact prompting structure, design rules, and reusable prompt templates used to build and evolve this portfolio cleanly with AI coding assistants.

---

## 1. Core System Rules (Always Enforce)

1. **Preserve Theme Isolation:** Any change requested for Theme 03 must stay inside `app/components/theme3/` or scoped under `html[data-theme-mode="popart"]`. Never break Theme 01 (`paper`) or Theme 02 (`spatial`).
2. **Never Hardcode CMS Data:** Projects, skills, certifications, experience, academic track, SEO metadata, theme mode, and audio toggles must read live from Firestore. Always render clean empty states instead of fake fallback arrays.
3. **Admin First = Functional & Calm:** Keep `/admin/*` static (zero floating motion), flat hairline UI, crisp headings with **no redundant subtitle paragraphs**, and full mobile + desktop responsiveness.
4. **Security by Default:** Never commit secrets, env values, or passwords. Always guard `/api/admin/*` with `assertAdminSession()`, sanitize rich HTML via `sanitizeRichHtml()`, and keep `sameSite: 'strict'` on admin cookies.
5. **Verify Before Pushing:** Always run `npx tsc --noEmit` and `npm run lint` and verify zero errors before committing or pushing to `origin/main`.
6. **Clean Symbols:** Avoid decorative sparkle emojis in UI labels; prefer crisp Lucide SVG icons.

---

## 2. Reusable Prompt Templates

### Add a New Admin-Controlled Feature
```text
Add [FEATURE NAME] with full CRUD in Admin ([TAB NAME]) and live rendering under Theme [01/02/03] only.
- Update TypeScript interfaces in app/lib/types.ts.
- Persist in Firestore via protected /api/admin/* route using assertAdminSession().
- Keep Admin UI flat, mobile-friendly, and free of subtitle clutter beneath headings.
- Verify with npx tsc --noEmit and npm run lint before pushing.
```

### Design or Refine a Theme 03 Section
```text
Refine [SECTION] in app/components/theme3/ for both mobile and desktop:
- Maintain the White Pop Art Ocean aesthetic (crisp #101010 borders, #2457FF cobalt, #FFD83D yellow, #FF3535 red accents).
- Keep the background transparent so the live ocean layer stays visible.
- Use GPU-composited transforms for smooth 60fps animation.
- Strictly isolate changes to Theme 03 only.
```

### Run a Full Codebase Audit
```text
Perform a read-only audit across all pages, components, API routes, and libs:
- Run npx tsc --noEmit and npm run lint.
- Check all app/api/admin/* routes for assertAdminSession() auth guards.
- Scan for dead links, hardcoded localhost fallbacks, and unsafe HTML sinks.
- Report findings first before making any edits.
```

### Harden Authentication / Security
```text
Audit and harden the admin auth flow:
- Confirm no endpoint issues an adminSession cookie without verified 2FA (Passkey / TOTP / Email OTP).
- Enforce short server-side max session + HMAC idle expiry.
- Log all login success, failure, and logout events to admin_activity_logs.
```

---

## 3. Architecture Prompt Pattern (How This Platform Works)

When starting a complex feature, prompt in **2 steps**:
1. **Plan First:** *"Design the architecture, data model, affected files, and security/mobile trade-offs first. Do not edit code until I confirm."*
2. **Execute & Verify:** *"Proceed with the approved plan. Verify zero TypeScript and ESLint errors, then commit and push to `origin/main`."*
