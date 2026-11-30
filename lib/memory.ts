import { db } from "./db";
import type { Chip, LogEntry, Memory, MemoryCategory, Profile } from "./types";
import type { Extraction } from "./extract";
import { similarity, tokens } from "./extract";
import { fmtGlucose } from "./units";
import { DAY, dayKey, fmtDay, fmtTime } from "./time";

/** Add a memory, or update an overlapping one instead of duplicating it. */
export async function upsertMemory(text: string, category: MemoryCategory, source: Memory["source"] = "chat") {
  const now = Date.now();
  const all = await db.memories.toArray();
  const dupe = all
    .map((m) => ({ m, s: similarity(m.text, text) }))
    .filter((x) => x.s >= 0.6)
    .sort((a, b) => b.s - a.s)[0];
  if (dupe) {
    await db.memories.update(dupe.m.id!, {
      text: text.length >= dupe.m.text.length * 0.6 ? text : dupe.m.text,
      updatedAt: now,
      uses: dupe.m.uses + 1,
    });
    return { id: dupe.m.id!, updated: true };
  }
  const id = await db.memories.add({ text, category, pinned: false, uses: 0, createdAt: now, updatedAt: now, source });
  return { id, updated: false };
}

/** Write an extraction to the database. Returns chips for the UI. */
export async function applyExtraction(ex: Extraction, profile: Profile | undefined, now = Date.now()): Promise<Chip[]> {
  const units = profile?.units ?? "mgdl";
  const chips: Chip[] = [];
  const logs: LogEntry[] = [];
  for (const g of ex.glucose) {
    logs.push({ type: "glucose", at: now, value: g.mgdl, context: g.context, source: "chat" });
    chips.push({ kind: "logged", text: `Glucose ${fmtGlucose(g.mgdl, units)}` });
  }
  for (const m of ex.medications) {
    // attach to the nearest scheduled slot today
    let slot: string | undefined;
    if (m.medId != null) {
      const med = await db.meds.get(m.medId);
      if (med?.times.length) {
        const minutes = new Date(now).getHours() * 60 + new Date(now).getMinutes();
        slot = [...med.times].sort(
          (a, b) => Math.abs(toMin(a) - minutes) - Math.abs(toMin(b) - minutes),
        )[0];
        const already = await db.logs
          .where("[type+at]")
          .between(["medication", now - 6 * 3600_000], ["medication", now + 1])
          .filter((l) => l.medId === m.medId && l.slot === slot)
          .count();
        if (already) slot = undefined;
      }
    }
    logs.push({ type: "medication", at: now, medId: m.medId, slot, status: m.status, text: m.name, source: "chat" });
    chips.push({ kind: "logged", text: `${m.name} ${m.status}` });
  }
  for (const meal of ex.meals) {
    logs.push({ type: "meal", at: now, text: meal.description, mealType: meal.mealType, source: "chat" });
    chips.push({ kind: "logged", text: `${meal.mealType ? cap(meal.mealType) + ": " : ""}${meal.description}` });
  }
  if (ex.waterMl > 0) {
    logs.push({ type: "water", at: now, value: ex.waterMl, source: "chat" });
    chips.push({ kind: "logged", text: `Water ${ex.waterMl} ml` });
  }
  for (const a of ex.activity) {
    logs.push({ type: "activity", at: now, value: a.minutes, text: a.description, source: "chat" });
    chips.push({ kind: "logged", text: `${cap(a.description)}${a.minutes ? ` ${a.minutes} min` : ""}` });
  }
  if (ex.symptoms.length) {
    logs.push({ type: "symptom", at: now, text: ex.symptoms.join(", "), source: "chat" });
    chips.push({ kind: "logged", text: `Symptom: ${ex.symptoms.join(", ")}` });
  }
  if (ex.sleepHours) {
    logs.push({ type: "sleep", at: now, value: ex.sleepHours, source: "chat" });
    chips.push({ kind: "logged", text: `Sleep ${ex.sleepHours} h` });
  }
  if (ex.mood) logs.push({ type: "mood", at: now, value: ex.mood, source: "chat" });
  if (ex.mood || ex.sleepHours) {
    const date = dayKey(now);
    const cur = await db.checkins.where("date").equals(date).first();
    const ck = { mood: ex.mood ?? cur?.mood ?? 3, energy: cur?.energy ?? 3, stress: cur?.stress ?? 3, sleepHours: ex.sleepHours ?? cur?.sleepHours ?? 7 };
    if (cur?.id) await db.checkins.update(cur.id, ck);
    else await db.checkins.add({ date, ...ck, journal: ex.symptoms.length ? `Felt ${ex.symptoms.join(", ")}.` : "", at: now });
    chips.push({ kind: "logged", text: `Today's check-in${ex.mood ? `: mood ${ex.mood}/5` : ""}` });
  }
  if (logs.length) await db.logs.bulkAdd(logs);
  // appointments go on the calendar (skip one that's already there within an hour)
  for (const a of ex.appointments ?? []) {
    const near = await db.appointments.where("at").between(a.at - 3600_000, a.at + 3600_000).count();
    if (!near) await db.appointments.add({ title: a.title, kind: a.kind, at: a.at });
    chips.push({ kind: "scheduled", text: `Added to calendar: ${a.title}, ${fmtDay(a.at)} ${fmtTime(a.at)}` });
  }
  // new medications they told Kin about (never changes doses, just records what they said)
  for (const m of ex.newMeds ?? []) {
    const exists = await db.meds.filter((x) => x.name.toLowerCase() === m.name.toLowerCase()).first();
    if (exists) {
      chips.push({ kind: "logged", text: `Already in your meds: ${exists.name} ${exists.dose}` });
      continue;
    }
    const id = await db.meds.add({ name: m.name, dose: m.dose, times: m.times, withFood: m.withFood, active: true, createdAt: now });
    for (const t of m.times) await db.reminders.add({ kind: "med", title: m.name, time: t, medId: id as number, enabled: true });
    chips.push({ kind: "scheduled", text: `Added to meds: ${m.name}${m.dose ? " " + m.dose : ""} at ${m.times.map(hm).join(" & ")}` });
  }
  for (const r of ex.reminders ?? []) {
    const dup = await db.reminders.filter((x) => x.time === r.time && x.title.toLowerCase() === r.title.toLowerCase()).count();
    if (!dup) await db.reminders.add({ kind: r.kind, title: r.title, time: r.time, enabled: true });
    chips.push({ kind: "scheduled", text: `Reminder set: ${r.title} at ${hm(r.time)}` });
  }
  const apptFacts = (ex.appointments ?? []).length ? /appointment|check-?up|calendar|tomorrow|today|\b\d{1,2}(:\d{2})?\s*(am|pm)\b/i : null;
  for (const m of ex.memories) {
    if (apptFacts?.test(m.fact)) continue;
    await upsertMemory(m.fact, m.category, "chat");
    chips.push({ kind: "remembered", text: lowerFirst(m.fact) });
  }
  return chips;
}

const hm = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const toMin = (h: string) => Number(h.split(":")[0]) * 60 + Number(h.split(":")[1] || 0);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Rank memories by relevance to a query + recency + pinned + uses */
export function rankMemories(all: Memory[], query: string, limit = 12) {
  const q = new Set(tokens(query));
  const now = Date.now();
  return all
    .map((m) => {
      const t = tokens(m.text + " " + m.category);
      const overlap = t.filter((w) => q.has(w)).length;
      const recency = Math.exp(-(now - m.updatedAt) / (21 * DAY));
      const score = overlap * 3 + (m.pinned ? 5 : 0) + recency * 1.5 + Math.min(m.uses, 10) * 0.15;
      return { m, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.m);
}

export async function markMemoriesUsed(ids: number[]) {
  const now = Date.now();
  await Promise.all(
    ids.map(async (id) => {
      const m = await db.memories.get(id);
      if (m) await db.memories.update(id, { uses: m.uses + 1, lastUsedAt: now });
    }),
  );
}
