/* Two more fictional demo patients, so the app can be shown at both ends:
 *  - Daniel (struggling): missed evening doses, highs over 300 (urgent safety card), lows from
 *    glipizide plus skipped lunches (low card), short sleep, a doctor visit tomorrow worth prepping.
 *  - Rosa (thriving): type 1 on insulin, mmol/L units, a 30-day dose streak, ~95% time in range,
 *    daily check-ins, one handled exercise low, a learned "run" routine.
 * Same shape as Maya in ./demo: data ends today and rolls forward with rollDemoForward(). */
import { db, resetAll, patchSettings } from "./db";
import type { Appointment, Checkin, LogEntry, Memory, Message, Nudge, Profile, Reminder } from "./types";
import { DAY, atTime, dayKey, startOfDay, MIN } from "./time";

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length)];
const mmol = (v: number) => Math.round(v * 18.0182);

interface Ctx {
  now: number;
  today: number;
  logs: LogEntry[];
  nudges: Nudge[];
  checkins: Checkin[];
  add: (l: Omit<LogEntry, "source">) => void;
  nudge: (medId: number, name: string, day: number, slot: string) => void;
  mem: (text: string, category: Memory["category"], daysAgo: number, pinned?: boolean) => Memory;
}

function ctx(): Ctx {
  const now = Date.now();
  const c: Ctx = {
    now,
    today: startOfDay(now),
    logs: [],
    nudges: [],
    checkins: [],
    add: (l) => {
      if (l.at <= now) c.logs.push({ ...l, source: "demo" });
    },
    nudge: (medId, name, day, slot) =>
      c.nudges.push({ key: `med|${medId}|${dayKey(day)}|${slot}`, firedAt: atTime(day, slot), title: `${name} time 💊`, body: "Tap when done.", kind: "med", medId }),
    mem: (text, category, daysAgo, pinned = false) => ({
      text,
      category,
      pinned,
      uses: Math.floor(daysAgo / 2),
      createdAt: now - daysAgo * DAY,
      updatedAt: now - daysAgo * DAY,
      source: "demo",
    }),
  };
  return c;
}

async function write(
  c: Ctx,
  data: { memories: Memory[]; appts: Appointment[]; msgs: Message[]; reminders: Omit<Reminder, "id">[]; profile: Omit<Profile, "id" | "onboarded" | "isDemo" | "createdAt"> },
) {
  await db.logs.bulkAdd(c.logs);
  await db.nudges.bulkAdd(c.nudges.filter((n) => n.firedAt <= c.now));
  await db.checkins.bulkAdd(c.checkins.filter((k) => k.at <= c.now));
  await db.memories.bulkAdd(data.memories);
  await db.appointments.bulkAdd(data.appts);
  await db.messages.bulkAdd(data.msgs.filter((m) => m.at <= c.now));
  await db.reminders.bulkAdd(data.reminders);
  // profile last: the app treats an onboarded profile as "ready", so all data must exist first
  await db.profile.put({ ...data.profile, id: "me", onboarded: true, isDemo: true, createdAt: c.now - 31 * DAY });
  await patchSettings({ chatStarts: [0], chatSince: c.today });
}

/* ───────────────────────── Daniel: struggling ───────────────────────── */

export async function seedDaniel() {
  await resetAll();
  await patchSettings({ demoDay: dayKey(), aiMode: "auto", notifications: false });
  const c = ctx();
  const { today, add, nudge } = c;
  const r = rng(23);

  const metId = await db.meds.add({ name: "Metformin", dose: "1000 mg", times: ["07:00", "20:00"], withFood: true, active: true, createdAt: c.now - 31 * DAY });
  const gliId = await db.meds.add({ name: "Glipizide", dose: "5 mg", times: ["07:00"], withFood: true, active: true, notes: "Can cause lows if a meal is skipped.", createdAt: c.now - 31 * DAY });

  const BREAKFASTS = ["Coffee and a muffin", "Breakfast sandwich from the gas station", "Two donuts and coffee", "Bagel with cream cheese"];
  const LUNCHES = ["Burger and fries", "Gas station sandwich and chips", "Fried chicken", "Two slices of pizza", "Burrito", "Hot dog and soda"];
  const DINNERS = ["Takeout noodles", "Frozen pizza", "Leftover lasagna", "Rice and pork chops", "Fast food on the way home", "Chicken and rice"];
  const SKIPPED_LUNCH = [5, 12, 20];
  const MISSED_AM = [9, 22];
  const SPIKE: Record<number, number> = { 2: 318, 16: 305 };
  const WALKS = [4, 11, 18, 25];

  let missedLastNight = false;
  for (let d = 30; d >= 0; d--) {
    const day = today - d * DAY;
    const lateShift = d % 3 === 0;
    const eveningMissed = lateShift || d % 7 === 1 || d === 2;

    // Fasting: high, higher after a missed evening dose
    add({ type: "glucose", at: atTime(day, "05:45") + r() * 20 * MIN, value: Math.round(138 + r() * 45 + (missedLastNight ? 28 : 0)), context: "fasting" });

    // Morning meds (sometimes forgotten, sometimes late)
    const late = d % 4 === 2;
    for (const [id, name] of [[metId, "Metformin"], [gliId, "Glipizide"]] as const) {
      nudge(id, name, day, "07:00");
      if (!MISSED_AM.includes(d)) add({ type: "medication", at: atTime(day, late ? "08:35" : "07:10") + r() * 10 * MIN, medId: id, slot: "07:00", status: "taken", text: name });
    }

    // Breakfast: skipped on early shifts
    if (lateShift) add({ type: "meal", at: atTime(day, "06:30"), text: "Skipped breakfast", mealType: "breakfast" });
    else add({ type: "meal", at: atTime(day, "06:20") + r() * 20 * MIN, text: pick(r, BREAKFASTS), mealType: "breakfast" });

    // Lunch: skipped some days → glipizide low
    if (SKIPPED_LUNCH.includes(d)) {
      add({ type: "meal", at: atTime(day, "13:00"), text: "Skipped lunch, too many stops", mealType: "lunch" });
      const low = d === 5 ? 61 : d === 12 ? 58 : 64;
      add({ type: "glucose", at: atTime(day, "14:30"), value: low, context: "before_meal" });
      add({ type: "symptom", at: atTime(day, "14:31"), text: "sweaty, shaky, headache" });
      add({ type: "meal", at: atTime(day, "14:35"), text: "Orange juice and crackers", mealType: "snack" });
      add({ type: "glucose", at: atTime(day, "14:52"), value: 92 + Math.round(r() * 12), context: "random" });
    } else {
      add({ type: "meal", at: atTime(day, "13:10") + r() * 40 * MIN, text: pick(r, LUNCHES), mealType: "lunch" });
      add({ type: "glucose", at: atTime(day, "15:20") + r() * 30 * MIN, value: Math.round(165 + r() * 85), context: "after_meal" });
    }

    // Soda when tired
    if (r() < 0.45) add({ type: "meal", at: atTime(day, "16:30") + r() * 60 * MIN, text: "Regular soda", mealType: "snack" });

    // Little water
    const glasses = 1 + Math.floor(r() * 3);
    for (let i = 0; i < glasses; i++) add({ type: "water", at: atTime(day, "10:00") + i * 3 * 3_600_000, value: 250 });

    // Late dinner, evening metformin often missed, taken late otherwise
    add({ type: "meal", at: atTime(day, lateShift ? "21:30" : "20:40") + r() * 20 * MIN, text: pick(r, DINNERS), mealType: "dinner" });
    nudge(metId, "Metformin", day, "20:00");
    if (!eveningMissed) add({ type: "medication", at: atTime(day, "21:40") + r() * 20 * MIN, medId: metId, slot: "20:00", status: "taken", text: "Metformin" });
    if (WALKS.includes(d)) add({ type: "activity", at: atTime(day, "18:30"), value: 15, text: "walk" });

    // Bedtime reading, with two urgent spikes
    const bed = SPIKE[d] ?? Math.round(170 + r() * 85 - (WALKS.includes(d) ? 35 : 0));
    add({ type: "glucose", at: atTime(day, "23:05") + r() * 10 * MIN, value: bed, context: "bedtime" });
    if (SPIKE[d]) add({ type: "symptom", at: atTime(day, "23:08"), text: "very thirsty, peeing a lot" });

    add({ type: "sleep", at: atTime(day, "05:30"), value: Math.round((4.8 + r() * 1.5) * 10) / 10 });

    // Sparse, stressed check-ins
    if (d > 0 && d % 3 === 1) {
      const rough = SKIPPED_LUNCH.includes(d) || !!SPIKE[d] || eveningMissed;
      c.checkins.push({
        date: dayKey(day),
        mood: rough ? 2 : 3,
        energy: 2,
        stress: 4 + Math.round(r()),
        sleepHours: Math.round((4.8 + r() * 1.5) * 10) / 10,
        journal: eveningMissed ? "12-hour shift. Got home late, ate whatever was fast, forgot the evening pill." : "Long route but made it home for dinner.",
        reflection: eveningMissed
          ? "Late shifts are when the evening dose slips. Keeping the pills by your keys might help, and it's worth raising with Dr. Chen."
          : "Getting home for dinner shows up in your next-morning number. That's worth protecting.",
        reflectionSource: "local_rules",
        at: atTime(day, "23:15"),
      });
    }
    missedLastNight = eveningMissed;
  }

  const t = (daysAgo: number, hhmm: string, plus = 0) => atTime(today - daysAgo * DAY, hhmm) + plus;
  await write(c, {
    profile: { name: "Daniel", diabetesType: "type2", units: "mgdl", targetLow: 70, targetHigh: 180, wakeTime: "05:30", bedTime: "23:30", reminderStyle: "short", waterGoalMl: 2000 },
    memories: [
      c.mem("Glipizide plus a skipped lunch has caused lows three times", "medication", 5, true),
      c.mem("Forgets evening metformin on late shifts", "medication", 9, true),
      c.mem("Delivery driver, 12-hour shifts, eats on the road", "routine", 14),
      c.mem("Skips breakfast on early shifts", "routine", 12),
      c.mem("Grabs a regular soda when he's tired", "food", 10),
      c.mem("Daughter Lina reminds him about his pills on weekends", "people", 13),
      c.mem("Doctor is Dr. Chen at Eastside Health", "people", 14),
      c.mem("Goal: get fasting numbers under 150", "goal", 11),
      c.mem("Prefers short reminders", "preference", 14),
    ],
    appts: [
      {
        title: "Dr. Chen · follow-up on high readings",
        at: atTime(today + DAY, "16:00"),
        kind: "doctor",
        location: "Eastside Health, Suite 210",
        notes: "Bring meter and pill bottles.",
        prep: ["Show the readings over 300", "Ask about lows when lunch gets skipped", "Talk about the missed evening doses"],
      },
      { title: "Diabetes education class", at: atTime(today + 6 * DAY, "18:00"), kind: "other", location: "Eastside Health, Room B" },
      { title: "Foot check", at: atTime(today + 14 * DAY, "11:00"), kind: "foot", location: "Eastside Podiatry" },
      { title: "A1C lab test", at: atTime(today - 20 * DAY, "07:30"), kind: "lab", location: "Eastside Lab", notes: "Result: 8.9%" },
    ],
    msgs: [
      { role: "user", text: "61 and sweaty, skipped lunch on the route", at: t(5, "14:31") },
      {
        role: "kin",
        text: "Let's treat this low first: 15 g of fast carbs, like half a cup of juice, then recheck in 15 minutes. Skipped lunches and glipizide have done this before, so I've noted it.",
        at: t(5, "14:31", 18_000),
        source: "local_rules",
        safety: "low",
        chips: [
          { kind: "logged", text: "Glucose 61 mg/dL" },
          { kind: "logged", text: "Symptom: sweaty, shaky" },
          { kind: "remembered", text: "glipizide plus a skipped lunch causes lows" },
        ],
      },
      { role: "user", text: "318 tonight after pizza, super thirsty and peeing a lot", at: t(2, "23:09") },
      {
        role: "kin",
        text: "318 mg/dL with that much thirst needs your care team tonight. Please call Dr. Chen's after-hours line, keep sipping water, and don't drive.",
        at: t(2, "23:09", 15_000),
        source: "local_rules",
        safety: "urgent",
        chips: [
          { kind: "logged", text: "Glucose 318 mg/dL" },
          { kind: "logged", text: "Symptom: very thirsty" },
        ],
      },
      { role: "user", text: "forgot my evening pill again, long shift", at: t(1, "23:20") },
      {
        role: "kin",
        text: "Thanks for telling me. Don't double up tomorrow. That's the 4th missed evening dose this week, so I've put it in your notes for Dr. Chen tomorrow at 4.",
        at: t(1, "23:20", 12_000),
        source: "on_device",
        ms: 520,
        chips: [
          { kind: "logged", text: "Metformin 20:00 missed" },
          { kind: "scheduled", text: "Ask Dr. Chen about evening doses" },
        ],
      },
    ],
    reminders: [
      { kind: "med", title: "Metformin", time: "07:00", medId: metId, enabled: true },
      { kind: "med", title: "Glipizide", time: "07:00", medId: gliId, enabled: true },
      { kind: "med", title: "Metformin", time: "20:00", medId: metId, enabled: true },
      { kind: "water", title: "Water break", time: "13:00", enabled: true },
      { kind: "checkin", title: "Evening check-in", time: "22:30", enabled: true },
    ],
  });
}

/* ───────────────────────── Rosa: thriving ───────────────────────── */

export async function seedRosa() {
  await resetAll();
  await patchSettings({ demoDay: dayKey(), aiMode: "auto", notifications: false });
  const c = ctx();
  const { today, add, nudge } = c;
  const r = rng(41);

  const glaId = await db.meds.add({ name: "Insulin glargine", dose: "16 units", times: ["22:00"], active: true, notes: "Long-acting, same time every night.", createdAt: c.now - 31 * DAY });
  const aspId = await db.meds.add({ name: "Insulin aspart", dose: "1 unit per 10 g carbs", times: ["07:15", "12:30", "18:45"], withFood: true, active: true, createdAt: c.now - 31 * DAY });

  const BREAKFASTS = ["Overnight oats with chia", "Eggs and spinach on rye", "Greek yogurt, berries and granola", "Protein smoothie"];
  const LUNCHES = ["Chickpea salad", "Salmon poke bowl", "Chicken and quinoa", "Lentil soup and rye bread", "Tuna nicoise"];
  const DINNERS = ["Baked cod and greens", "Turkey meatballs and zucchini", "Tofu stir-fry", "Chicken fajitas", "Shrimp and brown rice"];
  const ACTS = ["run", "run", "yoga", "cycling", "run"];

  for (let d = 30; d >= 0; d--) {
    const day = today - d * DAY;
    const longRun = d === 9;
    const cake = d === 13;
    const rest = d % 7 === 4;

    add({ type: "glucose", at: atTime(day, "06:05") + r() * 10 * MIN, value: Math.round(96 + r() * 22), context: "fasting" });
    if (!rest) {
      const kind = longRun ? "run" : ACTS[d % ACTS.length];
      add({ type: "activity", at: atTime(day, "06:30") + r() * 10 * MIN, value: longRun ? 75 : 30 + Math.round(r() * 20), text: longRun ? "long run" : kind });
    }
    if (longRun) {
      add({ type: "glucose", at: atTime(day, "07:50"), value: mmol(3.8), context: "random" });
      add({ type: "symptom", at: atTime(day, "07:51"), text: "a bit shaky after long run" });
      add({ type: "meal", at: atTime(day, "07:52"), text: "4 glucose tabs", mealType: "snack" });
      add({ type: "glucose", at: atTime(day, "08:08"), value: mmol(5.6), context: "random" });
    }

    // Every dose, on time: the 30-day streak
    const slots: [number, string, string][] = [[aspId, "Insulin aspart", "07:15"], [aspId, "Insulin aspart", "12:30"], [aspId, "Insulin aspart", "18:45"], [glaId, "Insulin glargine", "22:00"]];
    for (const [id, name, slot] of slots) {
      nudge(id, name, day, slot);
      add({ type: "medication", at: atTime(day, slot) + (r() * 8 - 3) * MIN, medId: id, slot, status: "taken", text: name });
    }

    add({ type: "meal", at: atTime(day, "07:30") + r() * 10 * MIN, text: pick(r, BREAKFASTS), mealType: "breakfast" });
    add({ type: "glucose", at: atTime(day, "09:30") + r() * 20 * MIN, value: Math.round(118 + r() * 40), context: "after_meal" });
    add({ type: "meal", at: atTime(day, "12:45") + r() * 15 * MIN, text: pick(r, LUNCHES), mealType: "lunch" });
    add({ type: "glucose", at: atTime(day, "14:45") + r() * 20 * MIN, value: Math.round(112 + r() * 45), context: "after_meal" });
    add({ type: "meal", at: atTime(day, "19:00") + r() * 15 * MIN, text: cake ? "Birthday dinner and a slice of cake" : pick(r, DINNERS), mealType: "dinner" });
    add({ type: "glucose", at: atTime(day, "21:00") + r() * 15 * MIN, value: cake ? 196 : Math.round(115 + r() * 40), context: "after_meal" });
    add({ type: "glucose", at: atTime(day, "21:55"), value: cake ? 162 : Math.round(102 + r() * 30), context: "bedtime" });

    const glasses = 8 + Math.floor(r() * 3);
    for (let i = 0; i < glasses; i++) add({ type: "water", at: atTime(day, "07:00") + i * 1.4 * 3_600_000, value: 250 });
    add({ type: "sleep", at: atTime(day, "06:00"), value: Math.round((7.2 + r() * 1.1) * 10) / 10 });

    if (d > 0) {
      c.checkins.push({
        date: dayKey(day),
        mood: longRun ? 4 : 4 + Math.round(r()),
        energy: 4 + Math.round(r()),
        stress: 1 + Math.round(r()),
        sleepHours: Math.round((7.2 + r() * 1.1) * 10) / 10,
        journal: longRun
          ? "Longest run yet, 12K. Dipped to 3.8 after, tabs sorted it."
          : cake
            ? "Jo's birthday. Had cake, bolused for it, a little high after."
            : rest
              ? "Rest day. Stretched and read."
              : "Morning run, steady numbers all day.",
        reflection: longRun
          ? "You caught that low fast and had tabs ready. A small snack before runs over an hour might help on race day; worth asking Dr. Haddad."
          : cake
            ? "One high after a celebration, back in range by bedtime. That's what good control looks like."
            : "Another steady day. Your morning runs line up with your flattest afternoons.",
        reflectionSource: "local_rules",
        at: atTime(day, "21:30"),
      });
    }
  }

  const t = (daysAgo: number, hhmm: string, plus = 0) => atTime(today - daysAgo * DAY, hhmm) + plus;
  await write(c, {
    profile: { name: "Rosa", diabetesType: "type1", units: "mmol", targetLow: 70, targetHigh: 180, wakeTime: "06:00", bedTime: "22:30", reminderStyle: "detailed", waterGoalMl: 2500 },
    memories: [
      c.mem("Goal: keep time in range above 85%", "goal", 14, true),
      c.mem("Training for a 10K in March", "goal", 13, true),
      c.mem("Long runs can drop her low, so she carries glucose tabs", "health", 9),
      c.mem("Pre-bolusing 15 minutes before breakfast keeps her mornings flat", "medication", 12),
      c.mem("Runs at 6:30 most mornings, Saturdays with her partner Jo", "routine", 14),
      c.mem("Prefers detailed reminders that explain why", "preference", 14),
      c.mem("Endocrinologist is Dr. Haddad at Northside Diabetes Centre", "people", 14),
      c.mem("Loves overnight oats with chia", "food", 6),
    ],
    appts: [
      {
        title: "Dr. Haddad · endocrinology review",
        at: atTime(today + 4 * DAY, "09:00"),
        kind: "doctor",
        location: "Northside Diabetes Centre",
        notes: "Bring meter and the Kin summary.",
        prep: ["Share the 30-day streak and time in range", "Ask how to plan for race-day runs", "Renew insulin prescriptions"],
      },
      { title: "Dental cleaning", at: atTime(today + 17 * DAY, "14:00"), kind: "dental", location: "Smile Street Dental" },
      { title: "Eye exam", at: atTime(today + 40 * DAY, "10:00"), kind: "eye", location: "Clearview Optometry" },
      { title: "A1C lab test", at: atTime(today - 10 * DAY, "08:00"), kind: "lab", location: "Northside Lab", notes: "Result: 6.4%" },
    ],
    msgs: [
      { role: "user", text: "3.8 after my long run, having glucose tabs now", at: t(9, "07:51") },
      {
        role: "kin",
        text: "Good call. 4 tabs, sit for 15 minutes, then recheck. I'll remember long runs can do this so we can plan for race day.",
        at: t(9, "07:51", 15_000),
        source: "local_rules",
        safety: "low",
        chips: [
          { kind: "logged", text: "Glucose 3.8 mmol/L" },
          { kind: "remembered", text: "long runs can drop her low" },
        ],
      },
      { role: "user", text: "Ran 8K this morning! 6.1 before, 5.4 after", at: t(1, "07:40") },
      {
        role: "kin",
        text: "Brilliant! Steady before and after, and no dip this time. That's 30 days with every dose on time and over 95% in range.",
        at: t(1, "07:40", 12_000),
        source: "on_device",
        ms: 380,
        chips: [
          { kind: "logged", text: "Run 8K" },
          { kind: "logged", text: "Glucose 6.1 → 5.4 mmol/L" },
        ],
      },
      {
        role: "kin",
        text: "Morning, Rosa! Dr. Haddad is in 4 days. Want me to draft your summary? Your streak and time in range will make it a short visit.",
        at: atTime(today, "06:45"),
        source: "on_device",
        ms: 290,
        proactive: true,
      },
    ],
    reminders: [
      { kind: "med", title: "Insulin aspart", time: "07:15", medId: aspId, enabled: true },
      { kind: "med", title: "Insulin aspart", time: "12:30", medId: aspId, enabled: true },
      { kind: "med", title: "Insulin aspart", time: "18:45", medId: aspId, enabled: true },
      { kind: "med", title: "Insulin glargine", time: "22:00", medId: glaId, enabled: true },
      { kind: "water", title: "Water break", time: "10:00", enabled: true },
      { kind: "checkin", title: "Evening check-in", time: "21:00", enabled: true },
    ],
  });
}
