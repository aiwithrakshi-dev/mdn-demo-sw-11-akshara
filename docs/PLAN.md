# Akshara — Implementation Plan (`docs/PLAN.md`)

Maps Section 16 phases to concrete deliverables. Updated as each phase completes.

- [x] **Phase 1: Skills and plan**
  - Clone and review `claude-design-skills` (`no-ai-design-slop`, `beautiful-shadows`, `gsap-*`, `emil-design-eng`, `3d-feature-objects`, `ux-*`, `workflow-score-to-target`, etc.)
  - Write `DESIGN.md`, `docs/PLAN.md`, `docs/SKILLS_USED.md`, `docs/DECISIONS.md`
  - Install dependencies (GSAP, R3F, drei, Lenis, Dexie, React Router, bcryptjs, pino, node-cron, Playwright-core, Vitest, Supertest, vite-plugin-pwa)

- [ ] **Phase 2: Design system**
  - Implement `client/src/styles/tokens.css` (Courtyard Classroom light + adult dark) and wire into Tailwind CSS v4 `@theme`
  - Load Baloo 2, Baloo Tamma 2, Mukta, Noto Sans Kannada with `font-display: swap`
  - Build Gini SVG component (idle, listen, cheer, think) and original Indian daily-life SVG illustration set
  - Build GSAP motion tokens and primitives (`client/src/motion/`)
  - Build lazy-loaded R3F 3D scene `LettersIntoWords` with automatic low-memory/reduced-motion poster fallback
  - Build shared adult primitives and child components (`client/src/components/kid/`, `client/src/components/adult/`)
  - Build living style guide at `/app/design-system`
  - Implement `scripts/lint-design.mjs` (`npm run lint:design`)

- [ ] **Phase 3: Data model and seed**
  - Author full MySQL Drizzle schema (`drizzle/schema.ts`) for all Section 7 tables
  - Generate and apply clean migrations to Manus built-in MySQL database
  - Write deterministic, idempotent `server/src/db/seed.ts` (`faker.seed(12)`) covering Kannada, Hindi, English curriculum (~120 skills/lang, items, 60 decodable stories, passages, NIPUN Lakshya targets), Gowda family, Sharma family, Sahyadri Public School (28 children, 24 consented, 4 pending), and all 6 demo accounts

- [ ] **Phase 4: Auth, roles, guardian verification, consent and isolation**
  - Express `/api/v1` REST API with Zod validation, pino logging (zero child data in logs), rate limiting, security headers
  - Adult email/password auth (bcrypt cost 12, `ak_session` SHA-256 cookie, 30-day sliding renewal, 5-attempt 15-min lockout, audit log)
  - Demo mode chips, simulated password reset & invite links, simulated DigiLocker age token & OTP guardian verification
  - Verifiable parental consent flow, school public consent link (`/consent/:token`), RBAC & `org_id` multi-tenant isolation

- [ ] **Phase 5: Child mode shell, ParentalGate, profile picker and offline PWA**
  - Full-screen child mode shell (no chrome, fixed AudioButton + Home, 64x64px targets, 360x640 no-scroll layout)
  - ParentalGate (3-second press-and-hold + adult arithmetic challenge)
  - Child profile picker (`/play`) with avatars only
  - Dexie IndexedDB offline store, offline language bundle download, batched idempotent `/api/v1/sync`, PWA manifest & service worker

- [ ] **Phase 6: Letters, tracing and words**
  - `/play/:childId/letters` (AksharaTile, spoken audio, 3 picture choices, gentle sky "Not yet" sway)
  - `/play/:childId/trace/:skillId` (TracingPad with GSAP guide stroke + pointer drawing + completion fill)
  - `/play/:childId/words` (WordBuilder with syllable tiles)

- [ ] **Phase 7: Stories, model reading and listening buddy**
  - `/play/:childId/stories/:storyId` (StoryPage, ReadingRibbon synced to speechSynthesis or syllable timing map, child turn, separated BuddyBar for adult misread/skipped/self-corrected taps, picture comprehension questions)

- [ ] **Phase 8: Reading checks, scoring and optional automatic listening**
  - `/play/:childId/check` (timed 30–60s unseen passage, adult-only timer, BuddyBar, simulated reader for demo, optional Web Speech API `SpeechRecognition` after explicit opt-in with tolerant word aligner + adult confirmation, WCPM/accuracy/comprehension/Lakshya band result)

- [ ] **Phase 9: Number games**
  - `/play/:childId/numbers/:gameId` (Counting, NumberLine, StickBundles place value, TenFrame add/sub, CoinTray ₹ coins & notes, ShapeSorter — 3 difficulty steps, spoken numbers in kn/hi/en, zero countdowns)

- [ ] **Phase 10: Adaptive engine and home path**
  - `shared/learning/` BKT, Leitner, daily home path planner, placement engine
  - `/play/:childId` HomePath with 3–5 daily steps, Gini, ReadingRibbon, StickerBook, `/play/:childId/placement`, `/play/:childId/review`, `/play/:childId/done`

- [ ] **Phase 11: Parent and teacher spaces, reports and worksheets**
  - Parent home (`/app`), Child detail (`/app/children/:id` with SkillMap, Recharts WCPM chart with Lakshya band, "what to practise next"), Consent management (`/app/consent`), Onboarding (`/app/onboarding`)
  - Teacher home & Class view (`/app/classes/:id` with ClassGrid, consent links via simulated WhatsApp, class device mode, assignments), Checks (`/app/checks`), Library (`/app/library`), Reports & Worksheets (`/app/reports`, Playwright A4 PDF generation with Kannada/Hindi/English fonts), Activity (`/app/activity`), Settings (`/app/settings`)

- [ ] **Phase 12: Content review and optional story generator**
  - `/app/review` reviewer queue showing decodability %, word list, level, safety checks, approve/return actions
  - Constrained story proposer (allowed word list, topic, decodability & blocklist validation, always enters `in_review`)

- [ ] **Phase 13: Data rights, jobs, admin console and landing page**
  - Parent data export (JSON) and immediate full child deletion / consent withdrawal
  - `node-cron` jobs with overlap locks and `job_runs` table + manual trigger
  - Platform admin console (`/admin`, `/admin/curriculum`, `/admin/organizations`, `/admin/users`, `/admin/system`) with zero child records
  - Public landing page (`/`) with Lenis smooth scroll, SplitText hero, 3D scene, pinned scroll story, interactive story preview with ReadingRibbon, NIPUN targets, safety promises, school section, tri-lingual FAQ, and `/privacy` (Kannada, Hindi, English) + `/terms`

- [ ] **Phase 14: Tests, performance, hardening**
  - Vitest unit tests (BKT, Leitner, planner, WCPM/bands, word aligner, decodability, numeracy, sync idempotency, consent gating, deletion, RBAC)
  - Supertest API integration tests (auth, lockout, org isolation, consent links, sync, data deletion)
  - Route manifest (`public/manus-routes.json`), production build, `pnpm check`, `npm run lint:design`

- [ ] **Phase 15: Post-build UI audit (Section 13)**
  - `docs/SCREEN_INVENTORY.md`
  - `scripts/ui-audit.ts` Playwright checks across viewports & themes + screenshots
  - Fix findings and produce `docs/UI_AUDIT_REPORT.md` & `docs/DESIGN_CONFORMANCE.md`

- [ ] **Phase 16: Feature execution audit (Section 14)**
  - `docs/FEATURE_MATRIX.md`
  - `scripts/click-audit.ts` crawler + E2E flow verification + persistence check
  - Produce `docs/FEATURE_AUDIT_REPORT.md` and `docs/TEST_REPORT.md`

- [ ] **Phase 17: Final acceptance checklist and deliverables**
  - Complete `docs/ACCEPTANCE.md` and `README.md`
  - Save Git checkpoint on `origin/main` and deliver final report
