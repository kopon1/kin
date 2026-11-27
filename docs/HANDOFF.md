# Handoff

Everything in the brief was built autonomously: phases 0 to 6, plus part of the phase 7 polish. Nothing was pushed, deployed or published.

## What works

- **Landing `/`**: family.co-school layout with original art. Word-by-word hero reveal, floating clusters (pointer and scroll parallax), 6 looping bento demos, 3 auto-playing phone mockups with tap circles, feature list, alternating rows, architecture diagram, and the footer scene with a bee on a motion path.
- **App `/app`**: 4-page onboarding (or "Try the demo" → Maya), Home with Kin peeking and speaking first, Chat (streaming, chips, source badge, hardcoded safety cards, suggestions, proactive message), Meds (status timeline, streak, adherence, editor), Calendar (week/month, add, detail, Prep with Kin), Log + Quick add, Check-in + reflection, Doctor summary (section by section, share and print), Memory (edit, pin, delete, add), You/Settings (AI mode, on-device init with progress, reminders + learned suggestions, export, import, demo, reset, privacy).
- **Brain**: Dexie memory, regex + AI extraction merge, dedupe, ranked context under budget, Firebase AI Logic hybrid (`PREFER_ON_DEVICE` / `ONLY_ON_DEVICE` / `PREFER_IN_CLOUD`, deep = `ONLY_IN_CLOUD`), raw Prompt API path without Firebase, offline rule engine, reminder engine (quiet hours, skip-if-logged, notifications through the service worker).
- **Mascot `/mascot`**: 6 moods, wave/walk/peek, blink, followPointer, tap squish, speed 1x/0.5x/0.3x, reduced-motion handling.
- **PWA**: manifest, icons generated from `public/icon.png`, `public/sw.js` (offline app shell).

## Live setup (done Nov 27, 2026)

- **Firebase project:** `kin-health-companion` (Spark plan). Web app "Kin Web". Config is in `.env.local` (gitignored).
- **AI Logic:** provisioned with the Gemini Developer API. Cloud replies were verified live.
- **App Check:** reCAPTCHA Enterprise score key `6Lc_JjUu…` registered for `localhost`, `kin-health-companion.web.app` and `kin-health-companion.firebaseapp.com`. Enforcement is **ON** for AI Logic: calls without a token get 401. A localhost debug token is in `.env.development.local` (dev builds only, never bundled into production).
- **Remote Config:** `cloud_model = gemini-3.5-flash-lite`, `cloud_deep_model = gemini-3.8-flash`. Change these in the console to switch models without redeploying.
- **Hosting:** https://kin-health-companion.web.app
- **Public repo:** https://github.com/kopon1/kin-health. It's a clean copy of this repo's history without the Apple emoji/memoji, `iphone-frame.png` or the third-party `.claude/skills`. `kopon1/kin` stays private and untouched.
- **Offline:** the first visit precaches all 127 files of the build (`scripts/precache.mjs`). Verified on the live site with the network off: every page loads, and chat logs and replies with the offline rules (or Gemini Nano when available).

## What only you can do

1. **Free up about 22 GB of disk** (7.6 GB free now) so Chrome can download Gemini Nano. Then check `chrome://on-device-internals` and turn it on in Kin under You → On-device AI.
2. **Prompt API origin trial for the live site.** Register `https://kin-health-companion.web.app` at developer.chrome.com/origintrials (Prompt API) and put the token in `.env.local` as `NEXT_PUBLIC_PROMPT_API_ORIGIN_TRIAL`. Then run `pnpm build && npx firebase-tools deploy --only hosting`. Without it, visitors to the live site get cloud replies; localhost only needs the Chrome flag.
3. **Record the video** (`docs/VIDEO-SCRIPT.md`), upload it to YouTube as public, and set `NEXT_PUBLIC_DEMO_VIDEO_URL` (then rebuild and deploy).
4. **Submit on Devpost** using `docs/DEVPOST.md`.
5. Optional: delete `public/apple_emoji` and `public/apple_memoji` locally.

## Publishing updates

- Deploy: `pnpm build && npx firebase-tools deploy --only hosting`
- Public repo: it has a separate history, so copy changes over by cherry-picking: `cd <clone of kin-health> && git fetch /Users/jeydyee/Developer/kin main && git cherry-pick <commits>`. Don't push this repo's `main` there, because it still contains the Apple assets.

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

## Deploy (exact commands)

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
