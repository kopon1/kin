# Blockers

- **Playwright MCP not installed.** I used the Chrome DevTools MCP for everything: computed styles, `getAnimations()`, keyframes, screenshots at 1440 and 393. Nothing was lost except Playwright's video recording.
- **family.co hero illustrations are Lottie.** I couldn't read their timing as CSS. I sampled them visually and estimated (multi-second gentle loops).
- **Missing assets:** `public/mascot/kin-reference.png`, `public/mascot/kin-action-sheet.png`, `public/emoji/` (Fluent), `public/avatars/`, `public/devices/`, `docs/codrops-mascot-animation.md`. Workarounds are in DECISIONS (D2, D3). The phone frame was found at `public/iphone-frame.svg`.
- **On-device Gemini Nano** can't be exercised in the automated Chrome here. The code follows the documented API. Cloud needs a Firebase project.
