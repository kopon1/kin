# Things only you can do

> **Current list (Nov 27): see "What only you can do" in `docs/HANDOFF.md`.** Items 1, 2 and 4 below are done: the Firebase project, App Check and `.firebaserc`. The live setup is described there.

In priority order.

1. **Create a Firebase project**, enable **Firebase AI Logic** (Gemini Developer API), register a Web app, and copy its config into `.env.local` (see `.env.example`).
2. **App Check:** create a reCAPTCHA Enterprise key and set `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY`. For local dev, set `NEXT_PUBLIC_APPCHECK_DEBUG_TOKEN` and register that token in the console.
3. **Test on-device AI** in Chrome desktop 139+ with `chrome://flags/#prompt-api` and `#prompt-api-multimodal-input` enabled. In Kin, go to Settings → "Turn on on-device AI" and watch the download progress.
4. **Put the real project id** in `.firebaserc` (it currently says `kin-health-demo`).
5. **Missing assets** (placeholders are in use):
   - `public/emoji/`: Microsoft Fluent Emoji 3D PNGs (MIT). Flat SVG stand-ins live in `components/art/FlatEmoji.tsx`.
   - `public/mascot/kin-reference.png` and `kin-action-sheet.png`.
   - `public/avatars/`: demo persona avatar. An original SVG of Maya is used for now.
   - `docs/codrops-mascot-animation.md`: technique notes. I used the techniques named in the brief.
7. Record the YouTube demo and write the Devpost post.
8. Deploy (commands are in `docs/HANDOFF.md`).

## Hackathon rules checklist (deadline Dec 1, 2026, 6:00 AM GMT+8)

| Rule | Status |
|---|---|
| Uses Firebase AI Logic hybrid at runtime (imported and called) | ✅ `lib/ai.ts` |
| App Check enabled (debug token accepted) | ✅ reCAPTCHA Enterprise plus a localhost debug token, enforced |
| Other Firebase products encouraged | ✅ Remote Config (model names, published) and Hosting |
| Public GitHub/GitLab repo with all code and instructions | ✅ https://github.com/kopon1/kin |
| Open source license visible in the repo's About section | ✅ MIT (Apache is "preferred" but not required) |
| Demo video ≤ 3 min, public on YouTube, English | ⏳ **You:** see `docs/VIDEO-SCRIPT.md` |
| Text description: Firebase AI Logic usage, features, value proposition | ✅ draft in `docs/DEVPOST.md` |
| Hosted app (strongly encouraged) | ✅ https://kin-health-companion.web.app |
| Free of charge, in English | ✅ |
| Select a platform on the form | Web (Chrome) |

## Gemini quota (2026-11-30)
- The Firebase project is on the Gemini **free tier: 15 requests a minute** for flash-lite. A busy demo hits that (429 errors). Kin now pauses the cloud after a 429 and uses Gemini Nano or its rules instead, but for a smooth recording turn on billing: Firebase console → kin-health-companion → Upgrade to Blaze, then AI Logic → Gemini Developer API → paid tier. A demo costs cents.
