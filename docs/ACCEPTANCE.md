# Akshara Final Acceptance Checklist

| Requirement | Status | Verification |
|---|---|---|
| Single product name constant (`APP_NAME = "Akshara"`) | PASS | `shared/learning/constants.ts` |
| Manus built-in MySQL via Drizzle ORM (30 tables, idempotent seed) | PASS | `drizzle/schema.ts`, `server/src/db/seed.ts` |
| Adult-only email/password auth + 6 demo accounts (`Demo@12345`) + lockout | PASS | `server/src/routes/auth.ts`, `tests/api.test.ts` |
| Verifiable parental consent (DPDP Act Section 9) + WhatsApp public consent link | PASS | `/app/onboarding`, `/app/consent`, `/consent/:token` |
| Strict child safety: zero red/alert, zero countdowns/streaks/leaderboards/chat/3D in Child Mode | PASS | `npm run lint:design`, `scripts/ui-audit.ts` |
| Child Mode at 360×640: >=64×64px targets, ParentalGate (3s hold + adult sum) | PASS | `docs/screenshots/07-child-picker-mobile.png`, `08-child-home-mobile.png` |
| Tri-lingual Kannada, Hindi & English literacy (Letters, Tracing, Words, Decodable Stories) | PASS | `client/src/pages/play/`, `shared/learning/` |
| Timed Reading Check (BuddyBar, Simulated Reader, opt-in Speech Recognition, NIPUN Lakshya bands) | PASS | `StoryTogetherPage.tsx`, `tests/api.test.ts`, `audit:click` |
| 6 Numeracy Games × 3 difficulty steps with spoken numbers | PASS | `NumbersPlayPage.tsx`, `tests/learning.test.ts` |
| Offline-first IndexedDB attempt queue + idempotent `/api/v1/sync` + PWA Service Worker | PASS | `client/src/offline/db.ts`, `vite.config.ts` |
| Reviewer approval gate before stories appear to children | PASS | `/app/review`, `tests/api.test.ts` |
| Printable A4 PDFs (Child Progress Report & Class Worksheet) | PASS | `server/src/lib/pdf.ts`, `tests/api.test.ts` |
| DPDP Child Data Export (JSON) & Permanent Deletion | PASS | `/app/children/:id`, `/api/v1/data-requests/export/:childId` |
| Platform Admin strictly isolated from child records + manual job triggers | PASS | `/admin/*`, `tests/api.test.ts` |
| Adult-only Dark Mode & "Demo plan, no billing" notice | PASS | `/app/settings`, `audit:click` |
