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
