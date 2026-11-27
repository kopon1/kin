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

## Phase 3: Brain ✅
- `lib/db.ts`: Dexie schema (+ export, import, reset). `lib/types.ts`.
- `lib/extract.ts`: JSON schema for on-device `responseConstraint`, model-JSON normalizer, regex safety net, merge, and similarity.
- `lib/memory.ts`: dedupe upsert, applyExtraction → chips, ranking.
- `lib/context.ts`: per-call context under budget (the demo is about 800 tokens).
- `lib/ai.ts`: Firebase AI Logic hybrid (PREFER_ON_DEVICE / ONLY_ON_DEVICE / PREFER_IN_CLOUD, deep = ONLY_IN_CLOUD), App Check, `initializeDeviceModel`, `inferenceSource`. Uses the raw Chrome Prompt API when Firebase isn't configured, and `NoAIError` hands off to the rules.
- `lib/rules.ts`: offline rule engine. `lib/safety.ts`: hardcoded safety rules. `lib/reminders.ts`: quiet hours, skip if already logged, suggestions learned from routines. `lib/demo.ts`: Maya. `lib/assistant.ts`: turn orchestration, briefing, check-in reflection, doctor summary, visit prep, proactive messages.
- `/debug` verified: Maya seeds 230 logs, regex extraction is correct, context is about 793 tokens, suggestions are learned.

## Next
- Phase 4: app screens at `/app`.
