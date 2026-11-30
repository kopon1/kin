/* Chat suggestions that come from the person, not a fixed list.
 * 1. Instant: built from their own data (a due dose, today's gaps, foods and people Kin remembers).
 * 2. Then the hybrid model (Gemini Nano on device, or cloud) writes personalised ones from what Kin
 *    has learned; cached per part of day so it doesn't call the model on every visit.
 */
import { db, getSettings, patchSettings } from "./db";
import { cloudPaused, generateText } from "./ai";
let lastAiSuggest = 0;
import { doseSlotsFor } from "./stats";
import { DAY, dayKey, partOfDay, startOfDay, fmtDay } from "./time";

export async function contextualSuggestions(): Promise<string[]> {
  const now = Date.now();
  const today = startOfDay(now);
  const [meds, logs, memories, appt, msgCount] = await Promise.all([
    db.meds.filter((m) => m.active).toArray(),
    db.logs.where("at").above(now - DAY).toArray(),
    db.memories.toArray(),
    db.appointments.where("at").above(now).first(),
    db.messages.count(),
  ]);
  const todays = logs.filter((l) => l.at >= today);
  const part = partOfDay(now);
  const out: string[] = [];

  // only things that matter right now, grounded in their own data
  const slot = doseSlotsFor(now, meds, logs, now).find((s) => s.status === "due" || s.status === "missed");
  if (slot) out.push(`Took my ${slot.med.name.toLowerCase()}`);
  if (!todays.some((l) => l.type === "glucose")) out.push(part === "morning" ? "My fasting number is " : "My glucose is ");
  if (appt && appt.at - now < 4 * DAY) out.push(`Help me prep for ${appt.title.split("·")[0].trim()} on ${fmtDay(appt.at)}`);
  if (part === "morning" && !todays.some((l) => l.type === "meal")) {
    const food = memories.map((m) => m.text.match(/^(?:likes|loves|enjoys)\s+(.+)$/i)?.[1]).find(Boolean);
    out.push(food ? `Had ${food.replace(/\.$/, "").toLowerCase()} for breakfast` : "Had breakfast");
  }
  if (part === "evening" || part === "night") out.push("How was my day?");
  else if (!msgCount) out.push("What do you remember about me?");
  else out.push("How was my week?");
  return [...new Set(out)].slice(0, 4);
}

/** Model-written suggestions, cached per day + part of day + how much Kin knows. */
export async function aiSuggestions(context: string, lastExchange: string): Promise<string[] | null> {
  if (!lastExchange.trim()) return null; // only follow-ups; nothing to follow up on yet
  const s = await getSettings();
  const key = `${dayKey()}|${lastExchange.length}|${lastExchange.slice(-60)}`;
  if (s.suggest?.key === key && s.suggest.items.length) return s.suggest.items.filter((i) => !/\d/.test(i) && !/\b(you|your|you're)\b/i.test(i));
  // suggestions are nice-to-have: never spend quota on them more than once a minute, or while the cloud is paused
  if (cloudPaused() || Date.now() - lastAiSuggest < 60_000) return null;
  lastAiSuggest = Date.now();
  try {
    const res = await generateText({
      system:
        "You write tap-to-send buttons for a diabetes companion chat. The PERSON taps one and it is sent to the assistant as their own message, so write it in their voice, first person (I, my, me), speaking TO the assistant. Never address the person as \"you\". Good: \"Why was my afternoon higher?\", \"What helps my mornings?\", \"How was my week overall?\". Bad: \"Did you walk after dinner?\", \"How was your evening meal?\". Output 2 lines, nothing else. Each under 8 words, ending with a question mark, following directly from the last exchange and their own data. No numbers, no quotes, no emoji, no dosing questions.",
      prompt: `What the assistant knows:\n${context}\n\nLast exchange:\n${lastExchange}\n\nWrite the 2 follow-up questions.`,
    });
    const items = res.text
      .split("\n")
      .map((l) => l.replace(/^[\s\-*•\d.)"']+|["']+$/g, "").trim())
      // the person sends these to Kin: anything written to "you" is from the wrong side of the chat
      .filter((l) => l.length > 4 && l.length < 60 && l.endsWith("?") && !/\d/.test(l) && !/dose|insulin units|increase|decrease/i.test(l) && !/\b(you|your|you're|yours|yourself)\b/i.test(l))
      .slice(0, 2);
    if (!items.length) return null;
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
