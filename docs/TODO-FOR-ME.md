# Things only you can do

In priority order.

1. **Create a Firebase project**, enable **Firebase AI Logic** (Gemini Developer API), register a Web app, and copy its config into `.env.local` (see `.env.example`).
2. **App Check:** create a reCAPTCHA Enterprise key and set `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY`. For local dev, set `NEXT_PUBLIC_APPCHECK_DEBUG_TOKEN` and register that token in the console.
3. **Test on-device AI** in Chrome desktop 139+ with `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` enabled. In Kin, go to Settings → "Turn on on-device AI" and watch the download progress.
4. **Put the real project id** in `.firebaserc` (it currently says `kin-health-demo`).
5. **Missing assets** (placeholders are in use):
   - `public/emoji/`: Microsoft Fluent Emoji 3D PNGs (MIT). Flat SVG stand-ins live in `components/art/FlatEmoji.tsx`.
   - `public/mascot/kin-reference.png` and `kin-action-sheet.png`.
   - `public/avatars/`: demo persona avatar. An original SVG of Maya is used for now.
   - `docs/codrops-mascot-animation.md`: technique notes. I used the techniques named in the brief.
6. **Apple emoji and memoji** in `public/apple_emoji` and `public/apple_memoji` can't be used (brief and licence). Delete them or replace them with Fluent; they are excluded from deploys.
7. Record the YouTube demo and write the Devpost post.
8. Deploy (commands are in `docs/HANDOFF.md`).

## Hackathon rules checklist (deadline Dec 1, 2026, 6:00 AM GMT+8)

| Rule | Status |
|---|---|
| Uses Firebase AI Logic hybrid at runtime (imported and called) | ✅ `lib/ai.ts` |
| App Check enabled (debug token accepted) | ✅ in code. **You:** register a debug token, or a reCAPTCHA Enterprise key, in the console, then enforce App Check for AI Logic |
| Other Firebase products encouraged | ✅ Remote Config (model names) and Hosting. **You:** optionally add the `cloud_model` / `cloud_deep_model` parameters in the console |
| Public GitHub/GitLab repo with all code and instructions | ⏳ **You:** create the repo and push |
| Open source license visible in the repo's About section | ✅ MIT (Apache is "preferred" but not required) |
| Demo video ≤ 3 min, public on YouTube, English | ⏳ **You:** see `docs/VIDEO-SCRIPT.md` |
| Text description: Firebase AI Logic usage, features, value proposition | ✅ draft in `docs/DEVPOST.md` |
| Hosted app (strongly encouraged) | ⏳ **You:** deploy (`docs/HANDOFF.md`) |
| Free of charge, in English | ✅ |
| Select a platform on the form | Web (Chrome) |
