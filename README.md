# Akshara

**MDN-DEMO-SW-11** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-11 |
| Live demo | https://akshara-nhoshx7r.manus.space/ |
| Prompt | https://drive.google.com/file/d/173ldxG9RvteSB6Fz3oAnjAtWbPAjeV84/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/19k9w2LvBVqdjEinzguLDGGcB1tnPYV0_/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

# Akshara (ಅಕ್ಷರ · अक्षर)

An offline-first mother-tongue reading and numeracy tutor for children aged 5 to 9 in **Kannada, Hindi, and English**, designed around the **Courtyard Classroom** design system, India's **NIPUN Bharat Lakshya** foundational-learning targets, and **DPDP Act Section 9** verifiable parental consent.

## Demo Accounts (Password: `Demo@12345`)

| Role | Email | Workspace |
|---|---|---|
| Parent (Kannada family) | `parent@gowda.demo` | The Gowda Family (Hassan) |
| Parent (Hindi/English family) | `parent@sharma.demo` | The Sharma Family (Bengaluru) |
| Teacher (Class 2) | `teacher@sahyadrischool.demo` | Sahyadri Public School, Hassan |
| School Leader | `admin@sahyadrischool.demo` | Sahyadri Public School, Hassan |
| Content Reviewer | `reviewer@akshara.demo` | Story Review Queue |
| Platform Admin (zero child records) | `admin@akshara.demo` | Platform Operations |

## Key Capabilities

- **Child Mode (`/play/*`)**: Warm sunlit Courtyard Paper, zero red/alert states, zero countdown timers, `>=64×64px` tactile targets, Gini the parrot SVG companion, ParentalGate (3s hold + adult arithmetic), Letters, Chalk TracingPad, WordBuilder, Decodable Stories with signature `ReadingRibbon` and adult `BuddyBar`, Timed Reading Checks (Listening Buddy + Simulated Reader + opt-in Web Speech Recognition), and 6 Numeracy Games × 3 difficulty steps.
- **Offline-First**: IndexedDB (Dexie) local attempt queue + cached language bundles + Workbox PWA service worker + idempotent `POST /api/v1/sync`.
- **Adult & School Workspace (`/app/*`)**: Verifiable parental consent, public WhatsApp consent links (`/consent/:token`), Recharts WCPM fluency chart with NIPUN Bharat Lakshya band, ClassGrid, Story Library & Reviewer Approval Queue, Printable A4 PDFs (Child Progress Report & Class Worksheet), DPDP JSON Export & Permanent Deletion, and adult-only Dark Mode.
- **Platform Admin (`/admin/*`)**: System overview, Organisations, Adult Users, Curriculum, and manual background job triggers with zero access to individual child records.

## Scripts

```bash
pnpm dev            # Start Express + Vite dev server on port 3000
pnpm db:push        # Push Drizzle MySQL schema
pnpm seed           # Run idempotent demo & curriculum seed
pnpm check          # TypeScript typecheck
npm run lint:design # Courtyard Classroom design & child-safety linter
pnpm test           # Vitest unit & Supertest API integration tests
pnpm audit:ui       # Playwright multi-viewport UI & accessibility audit
pnpm audit:click    # Playwright interactive E2E feature audit
pnpm build          # Production Vite + PWA + esbuild server build
```
