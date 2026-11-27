# Progress

## Phase 0: Study ✅
- family.co studied with the Chrome DevTools MCP. Results are in `docs/design-study.md`, and the reference shots are in the gitignored `docs/reference-shots/`.

## Phase 1: Foundation ✅
- Next.js 16 static export (D1), Tailwind v4 tokens in `app/globals.css`, self-hosted fonts via @fontsource, manifest + `public/sw.js`, icons generated from `public/icon.png`.
- UI primitives in `components/ui/*`, TabBar, KinMark/KinLogo.
- `/styleguide` verified (screenshot: `docs/screens/phase1-styleguide.jpeg`).
- Note: the user's own `next dev` was already running on :3000, so I used it for screenshots.

## Phase 2: Mascot ✅
- `components/kin/Kin.tsx`: SVG droplet with GSAP. Moods: idle, happy, concerned, sleepy, thinking, celebrate. Actions: wave, walk, peek (+ `peekRepeat`). Plus blink, followPointer, tap squish, and reduced-motion handling.
- `components/kin/KinMark.tsx`: static face for the logo and tab bar. `components/kin/shapes.ts` holds the shared geometry.
- `components/art/Companions.tsx`: pill, heart, calendar, glass, star, bee, plate, plus the confetti set (star, sparkle, dot, backdrop, flower, petal, trail).
- `/mascot` has every mood and action, a light/dark toggle, and 1x/0.5x/0.3x speed. Screenshots: `docs/screens/phase2-*.jpeg`.

## Next
- Phase 3: brain (`lib/db.ts`, memory, context, ai, extraction, rules, reminders, safety, demo seed, `/debug`).
