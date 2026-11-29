# Kin: video production plan

## Direction for the final cut (from the first-cut review, Nov 29)
- **Fast.** Shorter holds, quicker cuts, speed up screen footage. Attention spans are short.
- **Voice:** a ~3 min voice-over recorded by the builder; transcribe it and sync captions to it.
- **No background music** (the builder adds their own). Use **mechanical sound design only**: keyboard typing, clicks, soft UI ticks and pops timed to on-screen actions.
- **No cross-dissolves or plain fades.** Transitions are motion: one shape morphs into the next (the screen card becomes the next card, circles expand into panels), pushes and slides with snappy ease-in-out.
- **Text:** reveals from below and clicks into place, then exits upward. Snappy, overshoot on arrival.
- **Show the new AI features:** Scan (prescription label → meds), chat that books appointments, adds meds and sets reminders.



A YouTube-style demo: you on camera (A-roll), screen recordings of Kin (B-roll), and motion graphics in Kin's style on top. **Hard limit 3:00. Aim for 2:45.** English, captions burned in, uploaded as Public.

Three steps:
1. **You record** the A-roll lines and the screen shots below (about 60 to 90 minutes).
2. **You drop the files** into `video/raw/` with the names below.
3. **I build** the motion graphics (rendered frame by frame in Kin's style, like the promo) and assemble a rough cut with ffmpeg. You review, I adjust. Or hand Part E to your editor.

---

## Part A: The story (what the video says)

| # | Time | Beat | Layout |
|---|---|---|---|
| 1 | 0:00–0:08 | **Hook.** Kin's opening animation, then your face. | G01 → L1 |
| 2 | 0:08–0:30 | **Problem.** Diabetes is lived between appointments. | L2 + G02, G03 |
| 3 | 0:30–0:42 | **Meet Kin.** One line on what it is. | L1 → G04 |
| 4 | 0:42–1:05 | **Talk, and it logs.** Chat logging on device, Kin reacts. | L3 + G05, G06 |
| 5 | 1:05–1:15 | **Safety.** Low reading, fixed safety steps. | L3 + G07 |
| 6 | 1:15–1:32 | **It remembers.** New chat, memory recall, the second brain. | L3 |
| 7 | 1:32–1:55 | **Kin's world.** Island entrance, + Glass, flower blooms. | L4 (full screen) |
| 8 | 1:55–2:10 | **Prepared for the doctor.** Glucose chart, doctor summary (Cloud badge). | L3 |
| 9 | 2:10–2:22 | **Offline.** Wi-Fi off, still works. | L3 + G08 |
| 10 | 2:22–2:40 | **How it's built.** Hybrid diagram: Nano on device, Gemini in cloud, App Check, Remote Config. | G09 |
| 11 | 2:40–2:50 | **Close.** Your face, one line, logo + URL. | L1 → G10 |

---

## Part B: What to record

### B1. Camera (A-roll): you talking

**Setup**
- Phone or webcam at eye level, 1080p or 4K, 30 fps. Face a window (light in front of you, not behind).
- Plain, tidy background. Wear a solid colour (no fine stripes).
- Mic close to your mouth (earbuds mic or a lav). If you record audio separately, clap once at the start of each take.
- Leave **2 seconds of silence** before and after every line. Do 2 or 3 takes of each and keep the best.
- Look at the lens, smile at the end of a line, and talk like you're explaining it to a friend.

**Lines** (save each as its own file, any length of take is fine):

| File | Line |
|---|---|
| (lines) | The full voice-over now lives in `docs/VIDEO-SCRIPT.md` (12 sections with what to show while you say each one). |
| `A02_problem` | "Hundreds of small decisions a week: a reading, a skipped breakfast, a missed dose. And no app remembers what you told it last Tuesday." |
| `A03_meet` | "So I built Kin. A companion that listens, remembers you, and runs on your own device." |
| `A04_talk` | "You don't fill in forms. You just talk, and Kin logs it for you." |
| `A05_memory` | "And it actually remembers. New chat, same Kin." |
| `A06_world` | "I also wanted it to feel alive, so your day becomes a little island." |
| `A07_built` | "Under the hood it's Firebase AI Logic hybrid inference: Gemini Nano in Chrome first, cloud Gemini when it helps." |
| `A08_close` | "Kin. Your health, remembered. Try the demo at kin dot kopontech dot com." |

### B2. Screen recordings (B-roll)

**Setup (do this first)**
- Google **Chrome** (not Brave), with Settings → On-device AI showing **Ready · Gemini Nano**.
- Use the hosted site https://kin.kopontech.com.
- Fresh demo: You → **Load demo (Maya)**. Close other tabs. Hide the bookmarks bar (⌘⇧B). Chrome zoom 110%.
- Window 1440×900 (or full screen on a 1080p/1440p display). Record with macOS ⌘⇧5 (record selected portion) or OBS at 60 fps.
- Do a practice pass first. The cloud model is on a free tier with daily limits, so avoid regenerating summaries many times.
- Move the mouse slowly and pause 1 second before and after every click. Each clip 10 to 25 seconds.

| File | What to do on screen |
|---|---|
| `S01_intro` | Open `kin.kopontech.com/app/?intro=1`. Let the water ring fill to 100% and the reveal play. Let the tour's first step appear, then press Skip. |
| `S02_why` | Open `/why/`. Slowly scroll: hero → "What is diabetes?" → the 589M stat counting up → the year bar (8,758 hours). |
| `S03_home` | Home (Dashboard). Hover the briefing card (green **On-device** badge). Tap the glucose card, hover two points on the chart, Back. |
| `S04_chat_log` | Ask Kin. Type: **"Had oatmeal with berries, glucose 142 after breakfast, took my metformin"** and send. Wait for the chips and Kin's hop. Hover the **On-device** badge. |
| `S05_safety` | Type: **"I had 64 and I feel shaky"**. Let the safety card appear. Scroll it slowly. |
| `S06_memory` | Click **New chat**. Type **"what's my dog's name?"** → Kin answers Biscuit. Then open What Kin remembers (the second-brain graph), click one memory node. |
| `S07_world` | Home → **Kin's world**. Let the island entrance play fully. Tap Sip (the glass) → **+ Glass**: the pond grows, a flower blooms, Kin reacts. Tap Kin. Pick a colour and plant two flowers. |
| `S08_summary` | Doctor summary → **Create summary**. Let the sections appear (Cloud badge). Scroll once. |
| `S09_offline` | Turn Wi-Fi off (show the menu-bar icon if you can). Back in Kin: the offline banner shows. Log "+ Glass" and ask "how was my week?". Turn Wi-Fi back on. |
| `S10_settings` | You → AI mode: click Auto → On-device → Cloud first → Auto. Show "Ready · Gemini Nano". |
| `S11_phone` *(optional)* | On your phone: open kin.kopontech.com, Add to Home Screen, open it, tap around Home and the island. Screen-record with the phone's recorder. |

### B3. Extra b-roll (optional, nice to have)
- `X01` close-up of your hands typing on the laptop.
- `X02` you looking at your phone, smiling.
- `X03` a glass of water being poured (ties to the pond).
- Don't film real glucose meters or anyone's real health data.

---

## Part C: Files and folders

```
video/
  raw/        ← you put everything here (A01_hook_take2.mov, S04_chat_log.mov, ...)
  brand/      ← already prepared, see below
  graphics/   ← I render the motion graphics here
  build/      ← rough cuts
```

Already prepared for you (`docs/brand/`):
- Logo: `kin-logo.svg/png`, `kin-logo-white.svg/png`, `kin-mark.svg/png`, `kin-wordmark.svg/png`
- Promo: `promo/kin-promo-16x9.mp4` (and 1:1, 9:16), silent versions, posters
- Music: `promo/kin-promo-soundtrack.mp3` (original, royalty-free)

Naming: `A01_hook_take2.mov`, `S07_world.mov`. Keep the best take with `_best` at the end if you like.

---

## Part D: Look and layouts

**Brand:** white and soft cream backgrounds, Kin blue `#4DACFF`, green `#45C37B`, butter `#FFD27A`, orange `#FF5A1F`, ink `#121212`. Font: Plus Jakarta Sans (titles, 700) and Inter (body). Rounded corners (24 to 32 px), soft shadows, everything eases in with a quick overshoot (expo-out / back-out), nothing linear.

**Layouts**
- **L1 Face full:** you centred, light cream backdrop blur, lower third on first appearance (G11).
- **L2 Split:** you on the left 40% inside a rounded card, motion graphic on the right 60%.
- **L3 Screen + face bubble:** screen recording full frame on a cream canvas with 6% padding, rounded 24 px corners and a soft shadow; your face in a 220 px circle bottom-left with a white ring. Slow push-in (100% → 106%) on each clip.
- **L4 Screen hero:** screen recording full bleed, no face, music up.

**Captions:** burned in, bottom-centre, white rounded pill with ink text, max 2 lines, the current word highlighted in Kin blue. Also upload an `.srt` to YouTube.

**Sound:** the Kin soundtrack under everything at about −22 dB, ducked under your voice. Soft pops on callouts and chips, a whoosh on transitions, a chime on the Kin's world reveal (all synthesised in the promo pack; I'll export them as SFX).

---

## Part E: Motion graphics (prompts / specs)

Each is a short clip I can render in Kin's style (transparent background where it sits on top of footage). If an editor builds them instead, these are the prompts.

| ID | Length | Prompt |
|---|---|---|
| **G01 Cold open** | 3 s | Reuse the first 3 s of the promo: Kin rises into a ring that fills with water, ring bursts into sparks, iris cut to the speaker. |
| **G02 Stat card** | 4 s | Cream card slides up. Big counter rolls 0 → **589M** in Plus Jakarta Sans 700, label "adults live with diabetes". Small source line "IDF Diabetes Atlas 2025". Card exits up. |
| **G03 Year bar** | 4 s | A wide rounded bar labelled "One year · 8,760 h". A thin blue sliver "With your care team · ~2 h" appears on the left, then green floods the rest: "On your own · 8,758 h". |
| **G04 Logo sting** | 2 s | Kin waves, wordmark "Kin" types in letter by letter, tagline "Your health, remembered." fades up. |
| **G05 Callout: on-device** | 2 s | Pill-shaped callout with an arrow pointing at the green badge: "Gemini Nano · on device · 0.4 s". Pops in with a small overshoot, pop SFX. |
| **G06 Callout: auto-logged** | 2.5 s | Three chips fly out of the message and stack on the right: "Glucose 142", "Breakfast", "Metformin ✓". |
| **G07 Callout: safety** | 2 s | Orange outline pulses around the safety card, label "Fixed steps · never AI-generated". |
| **G08 Offline badge** | 2 s | Wi-Fi icon crosses out, then a green check: "Still works offline". |
| **G09 Architecture** | 15 s | Animated diagram: "You" → "Safety rules first" → "Memory on device" → splits into "Gemini Nano (on device)" and "Gemini (cloud)" with a moving pulse along each line; small tags "Firebase AI Logic · hybrid", "App Check", "Remote Config". End on "Private by default. Smarter when it helps." |
| **G10 End card** | 5 s | Logo, "kin.kopontech.com", "#BuildHybridAI", GitHub URL, Kin waving. Hold 2 s. |
| **G11 Lower third** | 3 s | White pill bottom-left: your name (bold) and "Builder of Kin" (soft). Slides in, holds, slides out. |
| **G12 Section titles** | 1.5 s each | Small blue eyebrow + title, top-left: "Talk, and it logs", "It remembers", "Kin's world", "Ready for the doctor", "Works offline", "How it's built". |

---

## Part F: Edit instructions (for me or any editor)

1. Lay A-roll lines in order (Part A), trim to the words, remove breaths and "um"s.
2. Cut B-roll under the lines in the layouts listed. Never hold a static screen more than 4 s; use the slow push-in.
3. Add G12 section titles at each beat, callouts G05 to G08 timed to the moment on screen.
4. Captions from the final audio; check names and "Gemini Nano", "Firebase AI Logic".
5. Music under everything, ducked −10 dB under speech, swell on Kin's world and the end card.
6. Export 1920×1080, 30 fps, H.264, about 16 Mbps, AAC 192 kbps. Make sure it's **under 3:00**.
7. YouTube: Public, title "Kin: a diabetes companion that remembers you (Firebase AI Logic hybrid)", description with the demo link, GitHub link and "#BuildHybridAI". Thumbnail: Kin on the island + "Your health, remembered."

---

## When you're done recording

Tell me "recorded". I'll check every file in `video/raw/`, render G01 to G12, and send you a rough cut in `video/build/` to review.
