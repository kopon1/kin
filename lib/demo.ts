/* Demo patients: clearly labeled, fictional. Maya is the everyday case; Daniel (struggling) and
 * Rosa (thriving) live in ./demoPatients and show the other ends of the app. */
import { db, resetAll, patchSettings } from "./db";
import { seedDaniel, seedRosa } from "./demoPatients";
import type { Appointment, Checkin, LogEntry, Memory, Message, Nudge } from "./types";
import { DAY, atTime, dayKey, startOfDay, HOUR, MIN } from "./time";

function rng(seed = 7) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BREAKFASTS = ["Oatmeal with berries", "Greek yogurt and walnuts", "Two eggs and wholegrain toast", "Avocado toast", "Veggie omelette"];
const LUNCHES = ["Chicken salad", "Lentil soup and bread", "Turkey wrap", "Rice bowl with salmon", "Quinoa and roasted veg"];
const DINNERS = ["Grilled fish and greens", "Chicken stir-fry", "Pasta with tomato sauce", "Bean chili", "Tofu curry with rice", "Roast chicken and potatoes"];

// Concurrent calls (React StrictMode runs effects twice, double clicks) share one run,
// otherwise two interleaved seeds produce duplicate meds and logs.
export type DemoId = "maya" | "daniel" | "rosa";
export const DEMOS: { id: DemoId; name: string; tag: string; blurb: string }[] = [
  { id: "maya", name: "Maya", tag: "Steady", blurb: "Type 2 on metformin. Mostly in range, a few rushed-morning lows, walks help." },
  { id: "daniel", name: "Daniel", tag: "Struggling", blurb: "Type 2, long shifts. Missed doses, highs over 300, lows from skipped lunches." },
  { id: "rosa", name: "Rosa", tag: "Thriving", blurb: "Type 1 on insulin, mmol/L. 30-day streak, about 95% in range, training for a 10K." },
];
export const isDemoId = (v: string | null): v is DemoId => v === "maya" || v === "daniel" || v === "rosa";

let seeding: Promise<void> | null = null;
/** The app listens for this to show a loading screen instead of flashing onboarding mid-reset. */
const announce = (name: string | null) => typeof window !== "undefined" && window.dispatchEvent(new CustomEvent("kin:seeding", { detail: name }));
export function seedDemo(id: DemoId = "maya"): Promise<void> {
  if (!seeding) {
    announce(DEMOS.find((d) => d.id === id)!.name);
    const started = Date.now();
    seeding = (id === "daniel" ? seedDaniel() : id === "rosa" ? seedRosa() : seedMaya())
      // a short minimum so the switch reads as a deliberate transition, not a flicker
      .then(() => new Promise<void>((r) => setTimeout(r, Math.max(0, 700 - (Date.now() - started)))))
      .finally(() => {
        seeding = null;
        announce(null);
      });
  }
  return seeding;
}

async function seedMaya() {
  await resetAll();
  await patchSettings({ demoDay: dayKey() });
  const r = rng(11);
  const now = Date.now();
  const today = startOfDay(now);

  const metId = await db.meds.add({
    name: "Metformin",
    dose: "500 mg",
    times: ["08:00", "19:00"],
    withFood: true,
    active: true,
    createdAt: now - 31 * DAY,
  });
  await patchSettings({ aiMode: "auto", notifications: false });

  const logs: LogEntry[] = [];
  const nudges: Nudge[] = [];
  const checkins: Checkin[] = [];
  const add = (l: Omit<LogEntry, "source">) => {
    if (l.at <= now) logs.push({ ...l, source: "demo" });
  };

  for (let d = 30; d >= 0; d--) {
    const day = today - d * DAY;
    const skippedBreakfast = d === 6 || d === 11 || d === 19 || d === 26;
    const lateDinner = d % 5 === 2;
    const walked = d % 7 !== 3 && d % 7 !== 5 && !(d === 6);

    // Fasting glucose
    add({ type: "glucose", at: atTime(day, "06:55") + r() * 20 * MIN, value: Math.round(108 + r() * 30 + (lateDinner ? 14 : 0)), context: "fasting" });

    // Morning metformin (missed on day 9 and a late one on day 4)
    const amTaken = d !== 9;
    if (amTaken) add({ type: "medication", at: atTime(day, d === 4 ? "09:40" : "08:05") + r() * 15 * MIN, medId: metId, slot: "08:00", status: "taken", text: "Metformin" });
    nudges.push({ key: `med|${metId}|${dayKey(day)}|08:00`, firedAt: atTime(day, "08:00"), title: "Metformin time 💊", body: "Tap when done.", kind: "med", medId: metId });

    // Breakfast
    if (skippedBreakfast) {
      add({ type: "meal", at: atTime(day, "08:10"), text: "Skipped breakfast", mealType: "breakfast" });
      add({ type: "glucose", at: atTime(day, "11:30"), value: d === 6 ? 66 : 74, context: "before_meal" });
      add({ type: "symptom", at: atTime(day, "11:35"), text: "shaky, tired" });
    } else {
      add({ type: "meal", at: atTime(day, "07:40") + r() * 20 * MIN, text: BREAKFASTS[Math.floor(r() * BREAKFASTS.length)], mealType: "breakfast" });
    }

    // Lunch + post-meal reading
    const lunch = LUNCHES[Math.floor(r() * LUNCHES.length)];
    add({ type: "meal", at: atTime(day, "12:45") + r() * 30 * MIN, text: lunch, mealType: "lunch" });
    add({ type: "glucose", at: atTime(day, "14:40") + r() * 30 * MIN, value: Math.round(135 + r() * 55 + (/Rice|bread/i.test(lunch) ? 22 : 0)), context: "after_meal" });

    // Water
    const glasses = 4 + Math.floor(r() * 5);
    for (let i = 0; i < glasses; i++) add({ type: "water", at: atTime(day, "08:30") + i * 1.6 * HOUR, value: 250 });

    // Dinner + evening metformin (missed on day 3)
    const dinner = DINNERS[Math.floor(r() * DINNERS.length)];
    add({ type: "meal", at: atTime(day, lateDinner ? "20:40" : "18:50") + r() * 20 * MIN, text: dinner, mealType: "dinner" });
    if (d !== 3) add({ type: "medication", at: atTime(day, lateDinner ? "20:50" : "19:05") + r() * 10 * MIN, medId: metId, slot: "19:00", status: "taken", text: "Metformin" });
    nudges.push({ key: `med|${metId}|${dayKey(day)}|19:00`, firedAt: atTime(day, "19:00"), title: "Metformin time 💊", body: "Tap when done.", kind: "med", medId: metId });

    // Walk after dinner
    if (walked) add({ type: "activity", at: atTime(day, "19:40") + r() * 20 * MIN, value: 20 + Math.round(r() * 15), text: "walk" });
    // Post-dinner reading: lower on walking days
    add({ type: "glucose", at: atTime(day, "21:15"), value: Math.round((walked ? 128 : 172) + r() * 40 + (d === 8 ? 45 : 0)), context: "after_meal" });

    // Sleep
    add({ type: "sleep", at: atTime(day, "07:00"), value: Math.round((6 + r() * 2.2) * 10) / 10 });

    // Check-ins (most evenings)
    if (d > 0 && d % 4 !== 1) {
      const mood = skippedBreakfast ? 2 : walked ? 4 : 3;
      checkins.push({
        date: dayKey(day),
        mood,
        energy: skippedBreakfast ? 2 : 3 + Math.round(r()),
        stress: 2 + Math.round(r() * 2),
        sleepHours: Math.round((6 + r() * 2) * 10) / 10,
        journal: skippedBreakfast
          ? "Rushed morning, no breakfast. Felt shaky before lunch."
          : walked
            ? "Walk after dinner with Sam. Felt good."
            : "Long day at work, skipped my walk.",
        reflection: skippedBreakfast
          ? "Mornings without breakfast seem to hit you hard. A quick yogurt could help on rushed days."
          : walked
            ? "Your after-dinner walks keep showing up on your best evenings. Nice rhythm."
            : "Busy days happen. Even a 10-minute walk counts tomorrow.",
        reflectionSource: "local_rules",
        at: atTime(day, "21:30"),
      });
    }
  }
  await db.logs.bulkAdd(logs);
  await db.nudges.bulkAdd(nudges.filter((n) => n.firedAt <= now));
  await db.checkins.bulkAdd(checkins);

  const mem = (text: string, category: Memory["category"], daysAgo: number, pinned = false): Memory => ({
    text,
    category,
    pinned,
    uses: Math.floor(daysAgo / 2),
    createdAt: now - daysAgo * DAY,
    updatedAt: now - daysAgo * DAY,
    source: "demo",
  });
  await db.memories.bulkAdd([
    mem("Feels worse when she skips breakfast", "health", 11, true),
    mem("Prefers short reminders", "preference", 14),
    mem("Walks after dinner most days, often with her husband Sam", "routine", 13),
    mem("Rice and white bread push her afternoon numbers up", "food", 8),
    mem("Works as a school librarian, mornings are rushed", "other", 12),
    mem("Doctor is Dr. Okafor at Riverside Clinic", "people", 14),
    mem("Goal: bring A1C under 7% by spring", "goal", 10, true),
    mem("Takes metformin with food so her stomach stays calm", "medication", 9),
    mem("Likes oatmeal with berries", "food", 5),
  ]);

  const appts: Appointment[] = [
    {
      title: "Dr. Okafor · quarterly check-up",
      at: atTime(today + 2 * DAY, "10:30"),
      kind: "doctor",
      location: "Riverside Clinic, Room 4",
      notes: "Bring meter and med list.",
      prep: ["Ask about the shaky mornings", "Ask if the after-dinner walk is enough exercise", "Check feet"],
    },
    { title: "A1C lab test", at: atTime(today + 9 * DAY, "08:15"), kind: "lab", location: "Riverside Lab", notes: "Fasting not required." },
    { title: "Eye exam", at: atTime(today + 23 * DAY, "15:00"), kind: "eye", location: "Clearview Optometry" },
    { title: "Blood work (fasting)", at: atTime(today - 12 * DAY, "08:00"), kind: "lab", location: "Riverside Lab" },
  ];
  await db.appointments.bulkAdd(appts);

  const msgs: Message[] = [
    { role: "user", text: "Skipped breakfast again, rushing to school. Feeling shaky now, 66", at: atTime(today - 6 * DAY, "11:32") },
    {
      role: "kin",
      text: "Let's treat this low now: 15 g of fast carbs, then recheck in 15 minutes. I'll remember that skipped breakfasts tend to do this.",
      at: atTime(today - 6 * DAY, "11:32") + 20_000,
      source: "local_rules",
      safety: "low",
      chips: [
        { kind: "logged", text: "Glucose 66 mg/dL" },
        { kind: "logged", text: "Symptom: shaky" },
        { kind: "remembered", text: "feels worse when she skips breakfast" },
      ],
    },
    { role: "user", text: "Why was my number higher after lunch today?", at: atTime(today - 1 * DAY, "15:05") },
    {
      role: "kin",
      text: "Lunch was a rice bowl, and rice tends to push your afternoon readings up by about 20 points. A 10-minute walk after lunch, or swapping half the rice for veg, usually brings it back down.",
      at: atTime(today - 1 * DAY, "15:05") + 2_000,
      source: "in_cloud",
      ms: 1840,
    },
    { role: "user", text: "Walked 30 min after dinner with Sam", at: atTime(today - 1 * DAY, "20:10") },
    {
      role: "kin",
      text: "Lovely! Your after-dinner numbers are about 40 mg/dL lower on walking days. That walk is really working for you.",
      at: atTime(today - 1 * DAY, "20:10") + 15_000,
      source: "on_device",
      ms: 410,
      chips: [{ kind: "logged", text: "Walk 30 min" }],
    },
  ];
  await db.messages.bulkAdd(msgs);
  await db.reminders.bulkAdd([
    { kind: "med", title: "Metformin", time: "08:00", medId: metId, enabled: true },
    { kind: "med", title: "Metformin", time: "19:00", medId: metId, enabled: true },
    { kind: "water", title: "Water break", time: "15:00", enabled: true },
    { kind: "checkin", title: "Evening check-in", time: "20:00", enabled: true },
  ]);
  // profile last: the app treats an onboarded profile as "ready", so all data must exist first
  await db.profile.put({
    id: "me",
    name: "Maya",
    diabetesType: "type2",
    units: "mgdl",
    targetLow: 70,
    targetHigh: 180,
    wakeTime: "06:45",
    bedTime: "22:30",
    reminderStyle: "short",
    waterGoalMl: 2000,
    onboarded: true,
    isDemo: true,
    createdAt: now - 31 * DAY,
  });
  // yesterday's conversation is a past chat, today's is the current one (shows off chat history)
  await patchSettings({ chatStarts: [0], chatSince: today });
}

/** Keep Maya's history current: when the app opens on a later day, shift every demo timestamp
 *  forward by whole days (so the data always ends today) and drop anything that lands in the future.
 *  Shifting, not reseeding, keeps whatever the person added to the demo. */
export async function rollDemoForward() {
  // never run while a sample patient is being written: the half-written settings made this guess
  // a seed day ~2 weeks back and push (then delete) half of the history
  if (seeding) return;
  // self-repair: a chat start in the future hides every new message (bug in the first roll-forward)
  const st = await db.settings.get("app");
  const nowT = Date.now();
  if (st && ((st.chatSince ?? 0) > nowT || (st.activeThread ?? 0) > nowT || (st.chatStarts ?? []).some((t) => t > nowT)))
    await patchSettings({ chatSince: Math.min(st.chatSince ?? 0, startOfDay(nowT)), chatStarts: (st.chatStarts ?? []).filter((t) => t <= nowT), activeThread: undefined });
  const profile = await db.profile.get("me");
  if (!profile?.isDemo) return;
  const settings = await db.settings.get("app");
  if (!settings?.demoDay) {
    await patchSettings({ demoDay: dayKey() });
    return;
  }
  const seedDay = settings.demoDay;
  const today = dayKey();
  if (seedDay >= today) return;
  const [y, m, d] = seedDay.split("-").map(Number);
  const days = Math.round((startOfDay() - new Date(y, m - 1, d).getTime()) / DAY);
  if (days <= 0) return;
  const shift = days * DAY;
  const now = Date.now();
  // only the original demo data moves; anything the person did on later days stays where it is
  const cutoff = new Date(y, m - 1, d).getTime() + DAY;
  const mv = (t: number) => (t < cutoff ? t + shift : t);
  await db.transaction("rw", [db.logs, db.checkins, db.messages, db.appointments, db.nudges, db.memories, db.profile], async () => {
    await db.logs.toCollection().modify((l) => {
      l.at = mv(l.at);
    });
    await db.logs.where("at").above(now).delete();
    const cks = await db.checkins.toArray();
    await db.checkins.clear();
    const moved = cks.map((c) => ({ ...c, at: mv(c.at), date: dayKey(mv(c.at)) })).filter((c) => c.at <= now);
    const byDate = new Map(moved.map((c) => [c.date, c])); // one check-in per day
    await db.checkins.bulkAdd([...byDate.values()]);
    await db.messages.toCollection().modify((x) => {
      x.at = mv(x.at);
      if (x.thread != null) x.thread = mv(x.thread);
    });
    await db.messages.where("at").above(now).delete();
    await db.appointments.toCollection().modify((a) => {
      if (a.at < cutoff + 60 * DAY && (a.notes ?? "").length >= 0) a.at = a.at + shift;
    });
    await db.nudges.clear();
    await db.memories.toCollection().modify((x) => {
      const mm = x as unknown as Record<string, number>;
      for (const k of ["createdAt", "lastUsedAt", "updatedAt"]) if (typeof mm[k] === "number") mm[k] = mv(mm[k]);
    });
    await db.profile.update("me", { createdAt: profile.createdAt + shift });
  });
  await patchSettings({
    demoDay: today,
    briefing: undefined,
    chatSince: settings?.chatSince ? Math.min(now, mv(settings.chatSince)) : settings?.chatSince,
    chatStarts: settings?.chatStarts?.map((t) => Math.min(now, mv(t))),
    activeThread: settings?.activeThread != null ? Math.min(now, mv(settings.activeThread)) : undefined,
  });
}
