# Read this first (next session)

## ⏰ Deadline
**Monday, Dec 1, 6:00 AM Philippine time** (= Nov 30, 2:00 PM PT). After that, Devpost locks the submission.
So "tomorrow" means **today, Nov 30, before you sleep**. Leave at least 2 hours at the end for upload and the form.

## Where things stand
- **App:** done, live at https://kin.kopontech.com; the repo is pushed and public (Apache-2.0).
  - Firebase Hosting (`kin-health-companion.web.app`) is one deploy behind. Tell Claude "deploy".
- **Videos so far** (all in `video/build/`):
  - `cut3/kin-cut3.mp4`: promo style. Your voice, motion graphics, the island and the second brain.
  - `cut4/kin-demo.mp4`: the same, with real app recordings swapped in.
  - Your verdict: **neither feels like a demo yet**, and some cuts have repetitions or bad joins.
  - Both can still be reused as B-roll and parts.

## The plan
1. **You record a real demo**: you, on screen, using Kin and talking while you do it. (The rules ask for "footage that shows the Project functioning".)
2. **You hand over the skills and assets** you want used.
3. **Claude edits** the cuts, removes repetitions and silences, and adds captions, motion graphics, zooms and sound.

## Recording checklist (so nothing is missing)
Record in **Google Chrome with Gemini Nano ready**. Check Settings → On-device AI says "Ready · Gemini Nano". The On-device badge is the strongest proof for judges.
- [ ] Screen at 1440×900 or bigger. Hide the bookmarks bar and close personal tabs. Turn notifications off.
- [ ] You → Load demo (Maya) first, so the data is clean.
- [ ] Face cam on the same white background if you want the cut-out look again.
- [ ] Talk while you do each step. Pause 2 seconds between steps, so cuts are easy.

**Steps to show** (one take each is fine; the lines are in `docs/VIDEO-SCRIPT.md`):
1. Home: the morning briefing with the **On-device** badge.
2. Ask Kin: "Glucose 142 after breakfast, took my metformin" → the Logged chips.
3. "I have a dentist appointment tomorrow at 10:30 with Dr. Jake" → the "Added to calendar" chip → open Calendar.
4. Scan → a photo of a pill label → Add to meds. Use a real bottle, or `video/build/test/label.png`.
5. New chat → "Who's my dentist?" → it remembers. Then What Kin remembers (the graph).
6. "I had 64 and I feel shaky" → the fixed safety card.
7. Home → Kin's world (the island).
8. Calendar → Dr. Okafor → Prep with Kin → Doctor-visit summary.
9. Settings → AI mode (Auto / On-device / Cloud first).
10. Turn **Wi-Fi off**, send a message, and show it still works.

When you're done, put the files in `video/raw/` and tell Claude their names.

## Things you noticed in the current cuts (fix list)
- Repetitions or doubled words in places: note rough timestamps while watching, if you can.
- Cuts that land too early or too late.
- (Add more here.)

## Submission form (Devpost), the last step
- **Video:** YouTube, **Public**, under 3:00, in English, with captions.
- **Description and testing instructions:** `docs/DEVPOST.md`.
- **Repo:** https://github.com/kopon1/kin
- **Live app:** https://kin.kopontech.com
- **Platform:** Web (Chrome).
- **Your name** (Justine Ladlad): Devpost profile, plus README credits if you want.
