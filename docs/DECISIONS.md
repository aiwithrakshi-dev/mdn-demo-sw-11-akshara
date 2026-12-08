# Architectural & Product Decisions (`docs/DECISIONS.md`)

1. **Database Engine (Manus Built-in MySQL via Drizzle ORM)**
   - Decision: Use the Manus-provisioned MySQL database via `drizzle-orm/mysql2` and the resilient idle-timeout connection pool in `server/db.ts`.
   - Reason: Non-negotiable constraint #3; zero external DB services or user-supplied connection strings.

2. **Authentication & Embedded Preview Cookie Handling**
   - Decision: Replace Manus OAuth with adult-only email/password authentication using bcrypt (cost 12) and SHA-256 hashed 32-byte session tokens stored in the `sessions` table, delivered via cookie `ak_session` (`HttpOnly`, `Secure` when HTTPS/forwarded-proto, `SameSite=None` on HTTPS so Manus Preview cross-site iframes send the cookie, `SameSite=Lax` on plain HTTP localhost).
   - Reason: Section 10 requires custom adult-only email/password auth with 6 seeded demo accounts; `web.md` notes that embedded HTTPS Preview iframes require `SameSite=None; Secure` for cookies to flow.

3. **Child Safety First Defaults**
   - Decision: Child profiles store ONLY `nickname`, `avatar_key`, `age_band`, `class_level`, `home_language`, `learning_language`, and `org_id`. Automatic speech recognition (`SpeechRecognition`) is strictly OFF by default and disabled in class device mode unless explicitly enabled with parental consent. No audio is ever recorded unless the parent opts in.
   - Reason: Section 9.6 & India DPDP Act Section 9 / Rule 10 data minimization.

4. **Single-Origin Express + Vite Serving**
   - Decision: Serve both `/api/v1/*` REST endpoints and the built Vite PWA client from the single Express server (`server/_core/index.ts`), keeping `/api/health` unauthenticated for platform readiness probes.
   - Reason: Constraint #10 (one repository, one origin) and Manus hosting contract.

5. **PDF Generation for Kannada, Hindi & English Reports/Worksheets**
   - Decision: Use `playwright-core` with the system `/usr/bin/chromium` binary to render HTML/CSS with embedded Google/bundled Noto/Baloo fonts into A4 PDFs via `page.pdf()`, ensuring accurate Kannada and Devanagari ligature/vowel-sign shaping.
   - Reason: Constraint #2; native PDF libraries often break Indic script shaping whereas Chromium HarfBuzz renders Kannada and Devanagari accurately.

6. **3D Scene Scope & Automatic Fallback**
   - Decision: `LettersIntoWords` is lazy-loaded only on `/`, `/login`, `/signup`, and `/app/onboarding` completion. It never enters the child-mode bundle. It automatically renders a lightweight SVG poster when WebGL is absent, `prefers-reduced-motion: reduce` is enabled, `saveData` is on, or `deviceMemory <= 4`.
   - Reason: Section 6.7 performance budget for 2 GB RAM Android phones.
