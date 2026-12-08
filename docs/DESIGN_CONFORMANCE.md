# Courtyard Classroom Design Conformance

- `npm run lint:design`: **PASSED (0 violations)**
- Single source of truth tokens: `client/src/styles/tokens.css`
- Tri-script typography: Baloo 2, Baloo Tamma 2 (Kannada), Mukta (Devanagari), Noto Sans Kannada
- Child Mode safety: zero `--alert`/red usage, zero countdown timers, >= 64×64px touch targets with 16px gaps, no 3D in child mode.
- Adult dark mode: supported in adult views only; child mode remains warm sunlit paper.
