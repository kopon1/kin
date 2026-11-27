# Kin build brief (condensed from the original)

**Kin** is a personal AI assistant with persistent memory for adults living with type 2 diabetes. One line: *Kin remembers everything about your health, so you don't have to.* It tracks meds, meals and glucose from conversation, reminds at the right moments, speaks first when something matters, and prepares you for doctor visits. Private, on-device, works offline. Not a doctor: it never diagnoses and never changes doses.

Hackathon #BuildHybridAI 2026 (deadline Dec 1 2026, 6 AM). Required: Firebase AI Logic hybrid inference. Deliverables: app, public repo + README + MIT, Firebase Hosting link, 3-minute video, Devpost.

## Autonomous rules
Never wait. Decide → DECISIONS.md. User-only tasks → TODO-FOR-ME.md. Keep PROGRESS.md current and commit each phase. Never push, deploy, publish, install community skills, commit secrets, or change the product idea, name, mascot concept or design direction. When done, write HANDOFF.md.

## Design (family.co design *language*, never their assets or copy)
- White, airy, premium, playful flat illustration. Soft grey cards, black pill buttons, almost no shadows, generous whitespace (landing max about 1140px, sections about 120px padding).
- Tokens: bg #FFFFFF, bg-soft #F8F7F4, line #ECEAE6, ink #2E2D2C, ink-soft #6B6A67, charcoal #2B2B2B, btn #111111, btn-soft #F2F1EE, sky #7EC4FF, blue #4DACFF, green #45C37B, orange #FF5A1F, butter #FFD27A, cream #F1EAE0.
- Glucose colors carry meaning: in range green, high butter/amber (darkened for contrast), low or urgent orange. No gradients.
- Type: headings Plus Jakarta Sans 500 to 600, -2% tracking, line height 1.05 to 1.1. Body Inter 400 to 500 in ink-soft. Self-host with @fontsource. Scale: hero 80, h2 56, card title 22, body 18, small 14 (mobile hero 44).
- Card radius 28, inner 16 to 20, pills fully rounded. Lucide line icons in small colored circles. Each section eyebrow uses its own accent color.
- Emoji: only Fluent Emoji 3D in /public/emoji (never Apple). Avatars only for the labeled demo persona "Maya". No testimonials, ratings, user counts or fake social proof.

## Mascot Kin (the AI itself)
A soft rounded water/glucose **droplet**. Flat 2D vector: solid fills, no gradients or outlines, at most one flat highlight shape. Two-tone: light outer droplet with a slightly darker inner rounded droplet as the face panel. Tiny solid black oval eyes (happy = ^ ^ arcs), mouth usually absent or a small curve. Thick charcoal noodle limbs with round caps and small rounded butter/orange shoes. Lively tilted poses. Confetti world: rounded stars, 4-point sparkles, dots, petals, cream backdrop circles, cream motion trails with a loop. Companions in the same style: pill capsule, heart, calendar, water glass, star, bee. Must not resemble Family's characters or Anthropic's Clawd.
SVG React component with groups: body, face panel, eyes, mouth, arms, legs, feet, extras.
API `<Kin mood="idle|happy|concerned|sleepy|thinking|celebrate" action="wave|walk|peek" size followPointer onTap />`.
GSAP animations: idle bob (0 to -4px, 2.4s sine.inOut, tiny squash), blink (80ms close, 120ms open, every 3 to 6s, sometimes double), look toward pointer (2px), wave (3 swings), walk, peek (from behind a card edge, clipped), happy (^ ^, crouch, hop, overshoot), concerned (tilt, sink 3px, slower idle 3.5s), sleepy (closed arcs, z's), thinking (look up-right, sway, 3 dots at 300ms), celebrate (jump with arms up + confetti at the peak), tap (squish 0.85/1.12 in .08s, elastic.out(1,.4)). prefers-reduced-motion keeps blinks and moods and drops hops, walks and confetti.

## Features
Chat assistant that speaks first; persistent memory. Tools: medication tracker (doses, taken/upcoming/missed, streak), calendar (appointments, prep reminders, stored on device), scheduler and smart reminders (quiet hours, skip if already logged, suggest from routines), health log (glucose, meal, symptom, sleep, mood, water, activity, filled from chat), daily check-in + journal + Kin reflection, doctor-visit summary (cloud; printable and shareable).
Safety is hardcoded: glucose < 70 mg/dL (3.9 mmol/L) shows a calm card (15 g fast carbs, recheck in 15 min). > 300 mg/dL (16.7) or vomiting, confusion, chest pain or trouble breathing means contact the care team or emergency services. "Kin is not medical advice" appears in settings, onboarding and the footer.

## Hybrid AI (firebase/ai)
getAI, getGenerativeModel, GoogleAIBackend, InferenceMode, Schema. On-device = Chrome built-in Gemini Nano (Chrome 139+ with the flag `prompt-api-for-gemini-nano-multimodal-input`). Single-turn only, no tools, supports JSON responseConstraint, about 9,216 tokens. `initializeDeviceModel(onProgress)` only after a user gesture (onboarding "Turn me on" and Settings). Show `response.inferenceSource` as a badge on every AI reply.
1. Everyday: PREFER_ON_DEVICE, cloud `gemini-3.5-flash-lite`, system prompt via initialPrompts + systemInstruction.
2. Extraction JSON: hybrid; on-device responseConstraint, cloud responseMimeType + responseSchema.
3. Deep (doctor summary, weekly trends): ONLY_IN_CLOUD `gemini-3.8-flash`, falling back to a labeled short on-device version.
4. Local rule engine when offline with no Nano: still logs, answers from memory, shows safety.
Settings AI mode: Auto / On-device only / Cloud first. Model names configurable via env. App Check: reCAPTCHA Enterprise + debug token. Without Firebase the app runs on the rule engine and says so.

## Memory
Dexie tables: profile, meds, logs, memories (category, pinned, uses, timestamps), messages, checkins, reminders, appointments, reports, settings. After each user message, run extraction plus a regex safety net. Show "Logged" and "Remembered" chips. Dedupe by updating overlapping memories. Context builder per call: profile, meds, ranked memories, 3 days of logs, 7-day glucose stats, latest check-in, keyword-retrieved past messages, last turns, all under budget. Memory screen supports edit, pin and delete. Export, import and reset.

## App (/app), mobile-first 393, phone column on desktop
Tabs: Home, Calendar, Kin (center, raised chat), Meds, You.
Onboarding (4): welcome (Kin waves, Get started, Try the demo), about you (name, type, units, range), meds and routine (meds + times, wake and bed → quiet hours), all set (reminder style, notifications, turn on on-device AI, celebrate).
Screens: Home (Kin peeks over the briefing card, latest glucose + TIR ring, meds checklist, water, next appointment, quick actions), Chat (streaming, thinking, chips, badge, suggestions), Meds (status timeline Scheduled → Reminder sent → Taken, streak, weekly adherence), Calendar (week/month, detail, "Prep with Kin"), Log (timeline + quick-add sheet), Check-in, Doctor summary (assembles section by section, share and print), Memory, You/Settings.
States: reminder banner, offline banner, thinking, low glucose card, empty states with Kin, model downloading.
Demo "Maya": T2D, metformin twice daily, two weeks of logs, check-ins, memories ("feels worse when she skips breakfast", "prefers short reminders", "walks after dinner"), appointment in two days.

## Landing (/)
Nav (logo, Features, How it works, Privacy, GitHub, "Try the demo" soft pill, "Open Kin" black pill). Hero with illustration clusters left and right, the headline "Your health, remembered.", the subtext "Kin is a personal AI assistant for diabetes. It remembers your meds, meals and routines, reminds you at the right moments, and works offline." and the buttons "Open Kin" and "Watch the video".
"Diabetes care in a whole new way." bento: Remembers (memory chips), Private ("Saving on device" ring → check), Reminds (status timeline), Offline (Cloud → On-device badge, about 0.4s), Doctor-ready (report assembling), Friendly (emoji carousel).
"Log, remember, remind. All in one place." three phone mockups (Chat, Meds, Calendar) with tap circles.
Soft grey 2-column feature list. Alternating rows: "Private by design" ("Runs on your device. Calls the cloud only when you ask."), "Memory" ("An assistant that actually knows you."), "Proactive" ("Kin speaks up before you have to ask.").
"How it's built" architecture diagram. Footer scene: Kin sitting on grass, flowers, a bee on a looping cream trail. Links, MIT, not medical advice.
Animations: staggered scroll reveals, floating hero clusters with parallax, looping bento demos, auto-playing phones, press states.

## Phases
0 study → 1 foundation + /styleguide → 2 mascot + /mascot (speed 1x/.5x/.3x) → 3 brain + /debug → 4 app → 5 landing → 6 ship (build, offline, console, reduced motion, README, LICENSE, .env.example, firebase.json, HANDOFF) → 7 polish.
