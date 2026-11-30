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

## Phase 4: App ✅
- `components/app/KinApp.tsx`: phone column on desktop, tabs, overlay stack, reminder ticker (1 min), offline banner, reminder banner with "Taken".
- Onboarding (4 pages, including "Try the demo" and on-device init with progress), Home (Kin peeks over the briefing and speaks first, TIR ring, meds checklist, water, next appointment, quick actions), Chat (streaming, thinking, chips, source badge, safety card, suggestions, proactive), Meds (status timeline Scheduled → Reminder sent → Taken, streak, weekly bars, editor), Calendar (week/month, add, detail + Prep with Kin), Log (timeline + Quick add with a safety check), Check-in (reflection), Doctor summary (assembles section by section, share and print, labeled source), Memory (edit, pin, delete, add), You (AI mode, device init, reminders + learned suggestions, export, import, demo, reset, privacy).
- Verified in Chrome at 393 and 1440: the low-glucose chat flow, summary fallback, and visits to every screen. Console is clean apart from Chrome's Prompt API "service not running" warning, which is expected without Nano.
- Screenshots: `docs/screens/phase4-*.jpeg`.

## Phase 5: Landing ✅
- `/`: Nav, Hero (word reveal, two floating clusters with pointer and scroll parallax, compact cluster on mobile), Bento (6 looping mini demos), Phones (3 auto-playing mockups in `public/devices/iphone-frame.svg` with tap circles), soft-grey feature list, 3 alternating feature rows, architecture diagram, "Meet Kin" footer scene (bee on a looping MotionPath trail), and the footer.
- Motion follows design-study.md: expo-out 1s reveals, 90ms word stagger, loops pause offscreen.
- Compared against family.co at 1440 and 393. Fixed cluster bleed, heading widths, row headline size and mobile body size. Screenshots: `docs/screens/phase5-*.jpeg`.
- `/app/?demo=1` loads Maya (asks first if real data exists).

## Phase 6: Ship ✅
- `tsc` clean, `eslint app components lib` clean (fixed set-state-in-effect, static components, impure render). `pnpm build` produces a static export in `out/`.
- Production build tested on `python3 -m http.server -d out`: service worker active, app shell cached, `/app` reloads **offline** and chat still logs through the rule engine.
- Reduced motion: all content visible, no loops, no console errors.
- Fixed a demo-seed race (the profile is now written last, so reminders and the briefing don't see empty data).
- Added README.md, LICENSE (MIT), .env.example, firebase.json, .firebaserc (placeholder id), docs/HANDOFF.md. **Not deployed.**

## Phase 7: Polish (partial) ✅
- Lighthouse: landing scores Accessibility 96 → contrast fixes applied (accent ink tokens darkened, bento body text, Saving pill, tab labels). Best Practices 100, SEO 100. Added robots.txt and llms.txt.
- Privacy: "On-device only" mode now blocks the cloud deep summary.
- Blockers retried: Playwright MCP is still not installed (DevTools MCP covered it). Lottie isn't needed.

## If continuing
- Re-run Lighthouse on `/app` after the contrast token change and check that no regressions remain.
- Test with a real Firebase project and Gemini Nano (TODO-FOR-ME #1 to #3).
- Optional: swap the flat emoji placeholders for Fluent Emoji 3D once added to `public/emoji/`.
- Optional: record a screen capture of the landing animations and compare frame timing with family.co (reanimate skill).

## Demo patients ✅ (2026-11-30)
- Added Daniel (struggling) and Rosa (thriving) next to Maya. See DECISIONS "Three demo patients". Verified in Chrome: each seeds, Home and the briefing reflect the right patient, and Rosa shows mmol/L.
