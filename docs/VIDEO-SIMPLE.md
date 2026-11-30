# Kin demo video: the simple plan (about 2:50)

One take per step is fine. Talk while you click, in your own words; the lines below are a guide, not a script to read. Pause for 2 seconds between steps so the cuts are easy. About 516 spoken words, about 3:20 at a normal pace. Record each step as its own clip; I'll trim pauses and speed up waits and typing in the edit.

## Before you hit record
1. Open Chrome and go to **kin.kopontech.com/app/?demo=maya**. It loads a fresh month of Maya's data.
2. Check **You → On-device AI** says Ready. Close other tabs, hide the bookmarks bar, and turn notifications off.
3. Window at 1440×900 or bigger. For step 5, use `video/demo-labels/5-prescription-handwritten.png` (a doctor's prescription for Maya: Metformin, Empagliflozin, Atorvastatin). Kin adds the two new medicines with reminders and notices Metformin is already on her list. `4-prescription-printed.png` is the same prescription typed; `1-empagliflozin-clear.png` is a pharmacy label. To show Kin asking when unclear, try `2-glipizide-smudged.png` (the dose is smudged).

## The order

Your words, from your notes. Only stumbles and repeats are cleaned up.

| # | What to click | What to say |
|---|---|---|
| 0 | Your face | "Hello everybody, my name is Justin. I'm just gonna show you a quick demo of Kin, the app that I will be submitting for the Firebase AI Hackathon 2026." |
| 1 | Your face, or the landing page | "Just a quick intro: I think everyone already knows or understands that living with diabetes means hundreds of small decisions every single day. You'd have to monitor your food, your medications, your water, and your appointments with your doctor. And a lot of people don't really have the luxury of a nurse, or have a family member looking after them. Most of them carry it all alone. So I built this as a solution to that problem." |
| 2 | Landing page → **Why Kin** → **Research** → **Open Kin** | "It's an AI companion that remembers your health for you. Today's AI is already strong and smart, and I paired that with a memory system, so it remembers stuff about you, and it actually knows you. And this wouldn't be possible without Firebase AI Logic and the technology provided by Firebase: Gemini Nano and Gemini Cloud. There's also a Why page, which is the value proposition, and a Research page that shows all the research behind this app." |
| 3 | **Home** (point at each card as you name it) | "Here's what the dashboard looks like. Here's a quick morning briefing from what it knows about me. This is my latest glucose and my range on the graph, my water intake, my next visit, and my medications." |
| 4 | **Ask Kin** → type: *"Hey Kin, I just had oatmeal for breakfast. My sugar was 142 about an hour after, and I took my metformin."* | "Let's try using the chat. This way, I only talk to the AI as if it's my friend. I don't really have to fill out long forms. And after that, it does everything for me. It logs my reading, ticks off my dose, and responds to me." |
| 5 | Photo button → drag in `video/demo-labels/5-prescription-handwritten.png` | "And not only that, Kin can also see. We're using Gemini again for images. Let's try taking a photo of an example prescription. Once I send that photo in, Kin reads each medicine, the dose and how often to take it, and sets up my reminders at the right times. If anything's unclear, it asks, and it even noticed metformin is already on my list. All of this goes into Kin's memory." |
| 6 | **New chat** → type: *"What's my med schedule now with the new prescription?"* (the wording "When should I take…" makes Kin refer you to your doctor) → then **What Kin remembers** | "So let's try to test the memory. Let's open a brand new conversation and test if it works. As you can see, it did remember: the empagliflozin in the morning and the atorvastatin at bedtime. And this is what the memory looks like visually: Kin's second brain." |
| 7 | Type: *"I'm at 64 and shaky"* | "And at crucial times, like when my blood sugar drops too low, Kin doesn't just chat. It shows me exactly what to do, step by step, right away. And when that keeps happening, Kin recommends I visit a doctor." |
| 8 | **Calendar → Dr. Okafor → Prep with Kin → Doctor summary → Regenerate** | "So when I go, I already have everything I need, because Kin already prepared everything: a one-page summary of all my readings, the times my sugar dropped too low, missed doses and symptoms, and all the questions I need. I can share it or print it and hand it over." |
| 9 | Turn **Wi-Fi off** → type: *"took my evening metformin"* | "Since we're using local AI, I can turn off the internet and this thing will still work, because of Gemini Nano, built right into this browser on my device." |
| 10 | **Home → Kin's world** | "So that's it, everybody. Hope that added some value. This can really help a lot of people who are struggling with diabetes." |

## On-screen numbers for the opening (I add them as captions in the edit)
Say step 1 as written; these appear on screen over it. They're the same figures as kin.kopontech.com/why, with sources linked there.

| On screen | Source |
|---|---|
| **1 in 9 adults** live with diabetes | IDF Diabetes Atlas, 11th edition (2025) |
| **~2 hours a year** with a care team. **8,758 hours** on their own. | Kin's own estimate: four check-ups a year vs. the 8,760 hours in a year |
| **About half** of people on long-term treatment don't take it as prescribed | WHO, *Adherence to Long-Term Therapies* (2003) |

## Optional 10-second extra (only if you're under time)
Avatar (top right) → **Rosa**. "It works in mmol/L too. Here's someone on insulin, thirty days without a missed dose."

## Leave out of the video
- Disclaimers, "not medical advice", "data stays in your browser", "no account".
- Error or "not ready" screens. If one shows up, redo that step.
- Non-diabetes examples (dentist, haircut and so on).
