@AGENTS.md

# Kin: working notes for Claude

Start every session by reading `docs/BRIEF.md` (the condensed build brief), then `docs/PROGRESS.md` (where we stopped).

- Autonomous mode: never wait for the user. Decide, log it in `docs/DECISIONS.md`, and put user-only tasks in `docs/TODO-FOR-ME.md`.
- Never push, deploy, publish, commit `.env*`, or touch files outside this folder.
- Stack: Next.js 16 App Router, **static export** (`out/`), Tailwind v4 (tokens in `app/globals.css`), GSAP for the mascot and illustrations, motion for UI, Dexie, Firebase AI Logic (hybrid).
- Env vars use the `NEXT_PUBLIC_` prefix (see `.env.example`).
- Routes: `/` landing, `/app` the app, `/mascot`, `/styleguide`, `/debug`.
- Commit after every phase.
