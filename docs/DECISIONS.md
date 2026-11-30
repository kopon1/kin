# Decisions

Format: what was decided, why, and the alternative.

## D1. Next.js 16 instead of Vite
- **Decided:** keep the existing Next.js 16 App Router scaffold (it was already committed with `AGENTS.md`, custom `next.config.ts` and GSAP skills) and ship it as a **static export** (`output: 'export'` → `out/`) for Firebase Hosting.
- **Why:** the repo was already set up for Next.js. Replacing it would have thrown away your setup. A static export keeps the brief's requirements: no server, everything on device, Firebase Hosting.
- **Alternative:** a fresh Vite + React app as section 8 says. It is easy to port later because every screen is a client component.
- **Consequences:**
  - Env vars use `NEXT_PUBLIC_` instead of `VITE_` (for example `NEXT_PUBLIC_CLOUD_MODEL`, `NEXT_PUBLIC_FIREBASE_API_KEY`).
  - `cacheComponents` and `partialPrefetching` are turned off because a static export doesn't need them.
  - PWA uses a hand-written service worker (`public/sw.js`) plus `app/manifest.ts` instead of `vite-plugin-pwa`.

## D2. Apple emoji and memoji in /public are not used
- **Decided:** I didn't use `public/apple_emoji/` or `public/apple_memoji/`. The brief forbids Apple emoji, and memoji are Apple artwork. I drew original flat SVG "emoji" placeholders instead (`components/art/FlatEmoji.tsx`), and Maya's avatar is an original flat SVG.
- **Alternative:** using them anyway. Rejected because it breaks the brief and the licence.
- I left the folders in place (I didn't delete your files). `firebase.json` ignores them so they are never deployed.

## D3. Mascot colors
- `kin-reference.png` is missing, so Kin's body color comes from the light blue of `public/icon.png`: outer `#8CC8FF`, face panel `#5AAEFF`. The droplet shape follows the brief.
- The pixel action-sheet images from the chat were used only for pose ideas (holding a mug, detective magnifier → "thinking").

## D4. Card radius 28px
- The brief says 28px. Family measures 12px at 1440. I kept 28 for outer cards because it reads friendlier and makes us "same school, not a clone".

## D5. Cloud model names
- Defaults are `gemini-3.5-flash-lite` (everyday) and `gemini-3.8-flash` (deep), as the brief says. Both can be overridden through env.

## D6. No Playwright MCP
- Only the Chrome DevTools MCP is configured, so I used it for both the study and the screenshots of our build.

## D7. Direct Prompt API path
- **Decided:** when Firebase isn't configured, `lib/ai.ts` still uses Chrome's `LanguageModel` (Gemini Nano) directly, so on-device AI works without any keys. With Firebase configured, all routing goes through Firebase AI Logic's hybrid `getGenerativeModel`.
- **Why:** it lets the app demo its on-device side before the Firebase project exists, and keeps working if the SDK path throws.

## D8. "On-device only" mode never uses the cloud
- With AI mode set to On-device, the doctor summary skips the cloud deep model and writes the labeled short on-device version, or the rule-based version.

## D9. Safety replies are never generated
- When a safety alert fires (low, very high, red-flag symptoms), Kin's chat reply is fixed text plus the hardcoded card. The model isn't called for that turn, so it can't contradict the safety steps.

## D10. Reminders
- Medication reminders inside quiet hours are deferred, not dropped: the dose stays "due" in the app for 3 hours. Water and check-in nudges are skipped during quiet hours.

## D11. Accent text colors
- I darkened the accent "ink" tokens (blue, green, orange, amber, purple) beyond the brief's illustration colors so labels on tinted chips pass WCAG AA 4.5:1. The bright brief colors are still used for illustrations and fills.

## D12. GitHub link default
- `NEXT_PUBLIC_GITHUB_URL` defaults to `https://github.com/kopon1/kin` (a guess from the local git user). Set the real URL in env.

## D13: Web-first /app layout, phone frame is an optional preview
On desktop, `/app` is a real web app: a sidebar (main nav and shortcuts), a wide two-column Home, centred screens and centred dialogs. "Phone preview" in the sidebar switches to the framed iPhone view. The choice is saved in localStorage (`kin-view`) and can be forced with `?view=phone`. Phones always get the native tab-bar layout. Screens adapt with Tailwind container queries (`@container` on the content column), so the same screen code renders correctly in the phone frame and the wide layout.

## Three demo patients (2026-11-30)
- Maya (steady, unchanged), Daniel (struggling: ~39% in range, missed evening metformin, two readings over 300, glipizide lows on skipped lunches, doctor visit tomorrow), Rosa (thriving: type 1, mmol/L, 30-day insulin streak, ~97% in range, one handled exercise low). Each one shows a different side of the app: safety cards and doctor prep for Daniel; units, streaks and celebration for Rosa.
- Code: `lib/demoPatients.ts`; `seedDemo(id)` in `lib/demo.ts`. Loaded from You → Your data, onboarding ("or see Daniel · Rosa"), `/debug`, and `/app/?demo=maya|daniel|rosa` (`?demo=1` still means Maya). The Maya avatar is shown only for Maya; the others get initials.

## Diabetes-first copy, fewer disclaimers (2026-11-30)
- Removed the "fictional demo patient / data lives only in this browser" banners and the repeated "not medical advice" lines. It now appears once at onboarding, once in Settings and once in the landing footer, which is the usual practice for health apps. Privacy is framed as a feature ("Gemini Nano on your device"), not a warning.
- Headline is now "Your diabetes, remembered." Home's glucose card shows a 7-day trace over the target band and an estimated A1C (GMI = 3.31 + 0.02392 × mean mg/dL) once there are 14+ readings.
- "Watch the video" opens a player: YouTube if `NEXT_PUBLIC_DEMO_VIDEO_URL` is set, otherwise the 15 s promo clip (`public/video/kin-promo.mp4`).
- Sample patients can be switched from the avatar menu. Data is per-origin IndexedDB by design, so `/app/?demo=maya` is how any domain gets the same data.
