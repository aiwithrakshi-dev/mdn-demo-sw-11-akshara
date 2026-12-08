# Akshara Design System — "Courtyard Classroom"

**Product constant:** `APP_NAME = "Akshara"` (ಅಕ್ಷರ / अक्षर)

## 1. Theme & Visual Philosophy

Two modes from one unified token system:
- **Child mode (`/play/*`):** A sunny courtyard with chalk and slate — warm cream (`--paper`), crisp white tiles (`--surface`), large rounded tactile shapes, a few clear high-contrast colours, an original parrot guide named **Gini** (ಗಿಣಿ), and zero dependency on reading text to navigate.
- **Adult mode (`/app/*`, `/admin/*`, public pages):** The same warm, grounded palette made quiet and legible, with plain words, tabular figures, calm density, and zero gamification.

### Non-negotiable visual rules
- No surface gradients, glassmorphism, neon, purple, emoji icons, stock photos, or copyrighted/look-alike characters.
- No decorative `01 / 02 / 03` markers.
- **Child safety colour rule:** Children NEVER see red (`--alert`) or an X/"wrong" mark. Mistakes receive a gentle `--sky` ("Not yet, try again") sway with the spoken model sound.
- Dark mode is strictly for adult screens only; child mode always uses the sunny courtyard light palette.
- Every adult status pill displays both a clear word and an icon.

## 2. Colour Tokens & WCAG 2.2 AA Contrast Ratios

| Token | Light | Dark (Adult Only) | Role | Contrast (Light vs `--paper`/`--surface`) |
|---|---|---|---|---|
| `--paper` | `#FFF8EC` | `#15130F` | Page background | Base |
| `--surface` | `#FFFFFF` | `#1E1B16` | Cards, tiles, story pages | Base |
| `--surface-2` | `#F6EDDD` | `#27231C` | Hover states, slates, resting inputs | 1.1:1 subtle elevation |
| `--line` | `#E9DCC5` | `#3A342B` | Hairline borders | 1.3:1 structural |
| `--ink` | `#2A2118` | `#F6EEE2` | Primary text | **14.8:1** on `#FFFFFF`, **13.9:1** on `#FFF8EC` (AAA) |
| `--ink-2` | `#6B5E50` | `#BDB0A0` | Secondary text | **6.1:1** on `#FFFFFF`, **5.7:1** on `#FFF8EC` (AA+) |
| `--primary` | `#1E7A4C` | `#7AD3A2` | Primary actions, focus ring, Gini's body | **5.3:1** on `#FFFFFF`, **5.0:1** on `#FFF8EC` (AA) |
| `--on-primary` | `#FFFFFF` | `#0D2418` | Text on primary | **5.3:1** (Light), **10.1:1** (Dark) (AA/AAA) |
| `--sun` | `#F2A900` (graphic) | `#F5C24C` | Stars, stickers, reading ribbon | 3.1:1 graphical non-text |
| `--sun-text` | `#8A5D00` | `#F5C24C` | Warm amber text on light | **5.5:1** on `#FFFFFF`, **5.2:1** on `#FFF8EC` (AA) |
| `--sky` | `#2F7BBF` | `#8EC3F0` | Audio buttons, listening, "Not yet" | **4.6:1** on `#FFFFFF`, **4.3:1** large/UI (AA) |
| `--berry` | `#C2385A` | `#F48FA8` | Numeracy games accent | **5.4:1** on `#FFFFFF`, **5.1:1** on `#FFF8EC` (AA) |
| `--secure` | `#2E7D4F` | `#6CCB8E` | Mastery Secure, Meeting/Above target | **5.1:1** on `#FFFFFF` (AA) |
| `--alert` | `#B42318` | `#F28B82` | Adult errors & destructive actions only | **6.4:1** on `#FFFFFF` (AA+) |

Chart series order: `1: --primary`, `2: --sky`, `3: --sun`, `4: --ink-2`.

## 3. Typography (Tri-Script)

- **Display / Child / Headings:** `Baloo 2` (Latin + Devanagari, weights 500–800) paired with `Baloo Tamma 2` (Kannada, weights 500–800).
- **Adult Body:** `Mukta` (Latin + Devanagari, weights 400–600) paired with `Noto Sans Kannada` (Kannada, weights 400–600).
- `font-display: swap`, cached offline by the service worker.

| Token | Size / Line-Height | Weight | Use |
|---|---|---|---|
| `akshara` | `128px / 160px` (`96px / 128px` on small phones) | 700 | Single letter or syllable tile |
| `word` | `44px / 64px` | 700 | Words in child mode |
| `story` | `30px / 54px` (`32px / 60px` for Kannada/Hindi) | 600 | Story pages (generous for vowel signs/ottakshara) |
| `kid-ui` | `24px / 32px` | 700 | Minimal labels in child mode |
| `h1` | `28px / 36px` | 700 | Adult page titles (`text-wrap: balance`) |
| `h2` | `21px / 28px` | 600 | Adult section titles |
| `body` | `16px / 26px` | 400 | Adult default text (45–80 ch measure) |
| `body-sm` | `14px / 22px` | 400 | Adult tables, metadata |
| `label` | `13px / 18px` | 500 | Adult labels, status pills |
| `figure-xl` | `40px / 44px` | 700, `tabular-nums` | WCPM and hero metrics |

## 4. Space, Layout, Shape & Depth

- **Base grid:** 4 px; spacing scale: `4, 8, 12, 16, 20, 24, 32, 40, 56, 80`.
- **Page padding:** Adult `24px` desktop / `16px` mobile; Child `20px` with `24px` safe edge padding.
- **Touch targets:** Child targets >= `64 × 64 px` with >= `16 px` gap; Adult mobile targets >= `44 × 44 px` with >= `8 px` gap.
- **Layout:** Child mode is strictly single-column with at most 3 choices per screen and zero vertical scrolling at `360 × 640`. Adult screens use a 12-column grid, `24px` desktop / `16px` mobile gutters, `max-width: 1280px`.
- **Radius tokens:** `8px` (adult inputs, pills), `12px` (adult buttons, cards), `24px` (child tiles, buttons), `32px` (story pages).
- **Shadows (`beautiful-shadows`):**
  - `--shadow-1`: `0 1px 2px rgba(42, 33, 24, 0.06), 0 4px 12px rgba(42, 33, 24, 0.05)`
  - `--shadow-2`: `0 4px 10px rgba(42, 33, 24, 0.08), 0 12px 28px rgba(42, 33, 24, 0.08)`
  - `--shadow-tile`: `0 5px 0 #DFCFAE, 0 8px 18px rgba(42, 33, 24, 0.10)` (tactile wooden-tile offset)
- **Signature motif:** The **Reading Ribbon** (`--sun` soft underline bar) that glides under each spoken word in stories and marks the current step on the child's home path.

## 5. Motion System (GSAP 3 + `@gsap/react`)

Tokens live in `client/src/motion/tokens.ts`:
- `dur.xs = 0.12`, `dur.sm = 0.24`, `dur.md = 0.4`, `dur.lg = 0.6`, `dur.hero = 1.0`
- `ease.enter = "power2.out"`, `ease.exit = "power2.in"`, `ease.play = "back.out(1.6)"`
- `stagger = 0.06` (max 6 items)
- Only `transform`, `opacity`, and SVG stroke properties are animated.
- No element flashes more than 3 times/second. Only Gini's gentle blink (every 5–8 s) loops, paused when hidden or under `prefers-reduced-motion: reduce`.
- Child motion never blocks a tap. Under `prefers-reduced-motion: reduce`, transitions become instant state changes with audio preserved.

## 6. 3D System (React Three Fiber + drei)

- **Allowed screens ONLY:** Landing page (`/`), Adult Sign-in (`/login`), Adult Sign-up (`/signup`), and Adult Onboarding completion (`/app/onboarding`). **NEVER loaded in child mode.**
- **Scene ("Letters into words"):** Instanced matte wooden tiles with Kannada, Devanagari, and Latin letter canvas textures drifting and aligning into a word alongside sliding abacus beads.
- **Performance & Fallbacks:** Lazy-loaded via `React.lazy`, `<Canvas dpr={[1, 1.5]} frameloop="demand">`, paused offscreen. Automatically falls back to a crisp static SVG/poster when WebGL is unavailable, `prefers-reduced-motion: reduce` is active, `navigator.connection.saveData` is true, or `navigator.deviceMemory <= 4`.

## 7. Enforcement

- Single token source: `client/src/styles/tokens.css`.
- `npm run lint:design` validates colour/spacing/GSAP/child-target rules across `client/src`.
- Living style guide at `/app/design-system`.
