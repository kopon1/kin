/* Chat suggestions that come from the person, not a fixed list.
 * 1. Instant: built from their own data (a due dose, today's gaps, foods and people Kin remembers).
 * 2. Then the hybrid model (Gemini Nano on device, or cloud) writes personalised ones from what Kin
 *    has learned; cached per part of day so it doesn't call the model on every visit.
 */
import { db, getSettings, patchSettings } from "./db";
import { generateText } from "./ai";
import { doseSlotsFor } from "./stats";
import { DAY, dayKey, partOfDay, startOfDay, fmtDay } from "./time";

export async function contextualSuggestions(): Promise<string[]> {
  const now = Date.now();
  const today = startOfDay(now);
  const [meds, logs, memories, appt, profile] = await Promise.all([
    db.meds.filter((m) => m.active).toArray(),
    db.logs.where("at").above(now - DAY).toArray(),
    db.memories.toArray(),
    db.appointments.where("at").above(now).first(),
    db.profile.get("me"),
  ]);
  const todays = logs.filter((l) => l.at >= today);
  const part = partOfDay(now);
  const out: string[] = [];

  const slot = doseSlotsFor(now, meds, logs, now).find((s) => s.status === "due" || s.status === "missed");
  if (slot) out.push(`Took my ${slot.med.name.toLowerCase()}`);

  const food = memories.map((m) => m.text.match(/^(?:likes|loves|enjoys)\s+(.+)$/i)?.[1]).find(Boolean);
  const mealToday = todays.some((l) => l.type === "meal");
  if (!mealToday && part === "morning") out.push(food ? `Had ${food.replace(/\.$/, "").toLowerCase()} for breakfast` : "Had breakfast");
  else if (!todays.some((l) => l.type === "meal" && new Date(l.at).getHours() >= 11) && part === "afternoon") out.push("Had lunch");

  const lastG = todays.filter((l) => l.type === "glucose").sort((a, b) => b.at - a.at)[0];
  if (!lastG) out.push(part === "morning" ? "My fasting number is " : "My glucose is ");
  else if ((lastG.value ?? 0) > (profile?.targetHigh ?? 180)) out.push("Why was my sugar high earlier?");

  if (appt && appt.at - now < 4 * DAY) out.push(`Help me prep for ${appt.title.split("·")[0].trim()} on ${fmtDay(appt.at)}`);
  const walk = memories.find((m) => /walk/i.test(m.text));
  if (walk && part !== "morning" && !todays.some((l) => l.type === "activity")) out.push("Walked 20 minutes");
  if (part === "evening" || part === "night") out.push("How was my day?");
  else out.push("How was my week?");
  const person = memories.map((m) => m.text.match(/(?:husband|wife|partner|sister|brother|mom|dad|daughter|son)\s+([A-Z][a-z]+)/)?.[0]).find(Boolean);
  if (person) out.push(`Ideas for a walk with ${person.split(" ").pop()}?`);
  out.push("What do you remember about me?");
  return [...new Set(out)].slice(0, 6);
}

/** Model-written suggestions, cached per day + part of day + how much Kin knows. */
export async function aiSuggestions(context: string): Promise<string[] | null> {
  const s = await getSettings();
  const key = `${dayKey()}|${partOfDay()}|${await db.memories.count()}|${Math.floor((await db.messages.count()) / 4)}`;
  if (s.suggest?.key === key && s.suggest.items.length) return s.suggest.items.filter((i) => !/\d/.test(i));
  try {
    const res = await generateText({
      system:
        "You write tap-to-send chat suggestions for a diabetes companion app. Output 5 lines, nothing else. Each line is something THE USER would type to the assistant, in first person, under 7 words. Mix logging (a meal, a dose, a reading, a walk), one question about their own patterns, and one personal touch from their memories. Never include numbers, readings, amounts or times (the user fills those in). No numbering, no quotes, no emoji, no medical dosing questions.",
      prompt: `What the assistant knows about them:\n${context}\n\nTime: ${partOfDay()}. Write the 5 suggestions.`,
    });
    const items = res.text
      .split("\n")
      .map((l) => l.replace(/^[\s\-*•\d.)"']+|["']+$/g, "").trim())
      // never offer to log a number the person didn't give (tapping would record it)
      .filter((l) => l.length > 2 && l.length < 60 && !/\d/.test(l) && !/dose|insulin units|increase|decrease/i.test(l))
      .slice(0, 5);
    if (items.length < 3) return null;
    await patchSettings({ suggest: { key, items } });
    return items;
  } catch {
    return null;
  }
}

/** Logging suggestions fill the box for the person to confirm; questions send straight away. */
export const isLogSuggestion = (s: string) => /\s$/.test(s) || /^(log|had|took|ate|drank|walked|slept|my (glucose|fasting|sugar))\b/i.test(s.trim());

const STOP = new Set(["log", "logged", "had", "took", "my", "a", "an", "the", "for", "with", "me", "about", "what", "how", "why", "are", "is", "do", "today", "help", "some"]);
const words = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
/** Keep up to `n` suggestions that don't overlap ("Log my lunch" and "Had lunch" count as one). */
export function pickDistinct(items: string[], n = 4) {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const it of items) {
    const w = words(it);
    if (w.some((x) => seen.has(x))) continue;
    w.forEach((x) => seen.add(x));
    out.push(it);
    if (out.length >= n) break;
  }
  return out;
}
