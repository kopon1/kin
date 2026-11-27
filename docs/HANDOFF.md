# Handoff

Everything in the brief was built autonomously: phases 0 to 6, plus part of the phase 7 polish. Nothing was pushed, deployed or published.

## What works

- **Landing `/`**: family.co-school layout with original art. Word-by-word hero reveal, floating clusters (pointer and scroll parallax), 6 looping bento demos, 3 auto-playing phone mockups with tap circles, feature list, alternating rows, architecture diagram, and the footer scene with a bee on a motion path.
- **App `/app`**: 4-page onboarding (or "Try the demo" → Maya), Home with Kin peeking and speaking first, Chat (streaming, chips, source badge, hardcoded safety cards, suggestions, proactive message), Meds (status timeline, streak, adherence, editor), Calendar (week/month, add, detail, Prep with Kin), Log + Quick add, Check-in + reflection, Doctor summary (section by section, share and print), Memory (edit, pin, delete, add), You/Settings (AI mode, on-device init with progress, reminders + learned suggestions, export, import, demo, reset, privacy).
- **Brain**: Dexie memory, regex + AI extraction merge, dedupe, ranked context under budget, Firebase AI Logic hybrid (`PREFER_ON_DEVICE` / `ONLY_ON_DEVICE` / `PREFER_IN_CLOUD`, deep = `ONLY_IN_CLOUD`), raw Prompt API path without Firebase, offline rule engine, reminder engine (quiet hours, skip-if-logged, notifications through the service worker).
- **Mascot `/mascot`**: 6 moods, wave/walk/peek, blink, followPointer, tap squish, speed 1x/0.5x/0.3x, reduced-motion handling.
- **PWA**: manifest, icons generated from `public/icon.png`, `public/sw.js` (offline app shell).

## What I could NOT test here (please test)

1. **Cloud Gemini.** There's no Firebase project yet, so every AI path ran on the offline rule engine in my tests.
2. **On-device Gemini Nano.** The automated Chrome reports `unavailable`. Test on Chrome 139+ with the flag (see README).
3. Real push notifications (they need permission in your browser).

## Your TODO, in priority order

1. Create a Firebase project and enable **AI Logic** (Gemini Developer API). Add a **Web app**, copy its config into `.env.local` (template: `.env.example`), and put the project id in `.firebaserc`.
2. Set up **App Check** with a reCAPTCHA Enterprise key in `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY`, and register a debug token for localhost.
3. Test on-device in Chrome 139+ with `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`. Check that replies show the **On-device** badge, and that it keeps working with Wi-Fi off.
4. Confirm the cloud model names exist (`gemini-3.5-flash-lite`, `gemini-3.8-flash`), or change them in `.env.local`.
5. Set `NEXT_PUBLIC_GITHUB_URL` (the default is a guess: `https://github.com/kopon1/kin`) and `NEXT_PUBLIC_DEMO_VIDEO_URL` once the video is up.
6. Assets: add Fluent Emoji 3D PNGs to `public/emoji/` if you want them (flat SVG stand-ins are used now), plus `public/mascot/kin-reference.png`. **Delete `public/apple_emoji` and `public/apple_memoji`** (Apple artwork can't be used; they're excluded from deploys via `firebase.json`).
7. Record the 3-minute video and write the Devpost entry.

## Run locally

```bash
pnpm install
cp .env.example .env.local     # then fill in Firebase values
pnpm dev                       # http://localhost:3000  (/app, /mascot, /styleguide, /debug)
```

Production check:

```bash
pnpm build                     # static export → ./out
npx serve out                  # or: python3 -m http.server -d out 4173
```

## Deploy (exact commands, run them yourself)

```bash
pnpm build
npx firebase-tools login
npx firebase-tools use <your-project-id>      # or edit .firebaserc
npx firebase-tools deploy --only hosting
```

`firebase.json` serves `out/` with trailing slashes, rewrites `/app/**` to the app shell, sets no-cache on `sw.js`, and ignores the Apple asset folders.

## Where things live

- `docs/BRIEF.md` is the condensed brief. `docs/PROGRESS.md`, `docs/DECISIONS.md` (Next.js instead of Vite and more), `docs/BLOCKERS.md`, `docs/TODO-FOR-ME.md` and `docs/TOOLS-TO-REVIEW.md` are the trail.
- `docs/design-study.md` has the family.co measurements and motion spec. Screenshots of our build are in `docs/screens/`.
- `lib/` is the brain, `components/kin` the mascot, `components/app` the app, `components/landing` the landing page.
