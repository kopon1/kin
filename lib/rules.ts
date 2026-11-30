/* Local rule engine: deterministic replies when there's no on-device model and no cloud.
 * It still logs (via extraction), answers simple questions from memory, and the safety rules run first.
 */
import type { Chip } from "./types";
import type { KinContext } from "./context";
import type { Extraction } from "./extract";
import { tokens } from "./extract";
import { fmtGlucose, band, bandLabel, fromMgdl, unitLabel } from "./units";
import { fmtDay, fmtTime, partOfDay } from "./time";
import { doseSlotsFor } from "./stats";

export function ruleReply(text: string, ctx: KinContext, ex: Extraction, chips: Chip[]): string {
  const t = text.toLowerCase().trim();
  const name = ctx.profile?.name ? ctx.profile.name.split(" ")[0] : "";
  const units = ctx.profile?.units ?? "mgdl";
  // unclear? ask one short question instead of guessing
  if (/\b(took|taken|had|missed|forgot|skipped)\b.*\b(pills?|meds|medicines?|medication|dose|tablets?|shot|injection)\b/i.test(text) && !ex.medications.length && ctx.meds.length > 1)
    return `Which one, ${ctx.meds.map((m) => m.name).join(" or ")}? I'll mark it once I know.`;
  if (/(^|\s)\d{2,3}(\s|$|[.,!])/.test(text) && !chips.length && !/\?/.test(text))
    return `Is that a glucose reading? Tell me when you took it (fasting, after a meal, bedtime) and I'll log it.`;
  const lo = ctx.profile?.targetLow ?? 70;
  const hi = ctx.profile?.targetHigh ?? 180;

  // 1. Acknowledge what was logged
  const bits: string[] = [];
  for (const g of ex.glucose) {
    const b = band(g.mgdl, lo, hi);
    bits.push(
      b === "in"
        ? `${fmtGlucose(g.mgdl, units)} is in your range. Nice.`
        : b === "high"
          ? `${fmtGlucose(g.mgdl, units)} is a bit above your range. A short walk and some water can help. Let's see how the next one looks.`
          : `${fmtGlucose(g.mgdl, units)}: ${bandLabel[b].toLowerCase()}.`,
    );
  }
  for (const m of ex.medications)
    bits.push(m.status === "taken" ? `${m.name} marked as taken. ✓` : `Noted that you missed ${m.name}. If you're unsure what to do about a missed dose, check with your care team.`);
  if (ex.meals.length) bits.push(`Logged ${ex.meals.map((m) => m.description).join(", ")}.`);
  if (ex.waterMl) bits.push(`+${ex.waterMl} ml water.`);
  if (ex.activity.length) bits.push(`Love that you moved today.`);
  if (ex.symptoms.length) bits.push(`I've noted ${ex.symptoms.join(", ")}. If it gets worse or doesn't pass, contact your care team.`);
  if (ex.sleepHours) bits.push(`${ex.sleepHours} hours of sleep logged.`);
  for (const a of ex.appointments ?? []) bits.push(`Added ${a.title} to your calendar for ${fmtDay(a.at)} at ${fmtTime(a.at)}.`);
  for (const m of ex.newMeds ?? []) bits.push(`Added ${m.name}${m.dose ? " " + m.dose : ""} to your meds, with reminders.`);
  for (const r of ex.reminders ?? []) bits.push(`Reminder set: ${r.title} at ${r.time}.`);
  const remembered = chips.filter((c) => c.kind === "remembered");
  if (remembered.length) bits.push(`I'll remember that.`);
  if (bits.length) return bits.join(" ");

  // 2. Simple questions answered from memory
  if (/^(hi|hey|hello|yo|good (morning|afternoon|evening))\b/.test(t))
    return `Good ${partOfDay()}${name ? `, ${name}` : ""}! Tell me a reading, a meal or how you feel, and I'll keep track.`;
  // Questions about things they've told Kin (works in a brand-new chat too). Explicit questions about
  // appointments, readings or doses fall through to the handlers below.
  if (/\?$|^(what|who|when|where|which|how|do|does|did|is|am|are|can)\b/.test(t) && !/(appointment|check-?up|next visit|reading|glucose|sugar|average|dose|meds? today|did i take)/.test(t)) {
    const hit = recallFromMemory(text, ctx.memories);
    if (hit) return `You told me ${hit}.`;
  }
  if (/(average|avg|how.*(been|doing)|time in range|tir|trend)/.test(t) && ctx.stats7.count)
    return `Over the last 7 days: average ${fmtGlucose(ctx.stats7.avg, units)}, ${ctx.stats7.tir}% in range (${ctx.stats7.count} readings), lowest ${fromMgdl(ctx.stats7.min, units)} and highest ${fromMgdl(ctx.stats7.max, units)} ${unitLabel(units)}.`;
  if (/(last|latest|recent).*(reading|glucose|sugar|number)/.test(t)) {
    const l = ctx.stats7.latest;
    return l ? `Your latest reading was ${fmtGlucose(l.value!, units)} on ${fmtDay(l.at)} at ${fmtTime(l.at)}.` : `I don't have a reading yet. Tell me your number any time.`;
  }
  if (/(did i|have i).*(take|taken)|meds? today|doses? today/.test(t)) {
    const slots = doseSlotsFor(Date.now(), ctx.meds, ctx.recentLogs);
    if (!slots.length) return `You don't have any meds set up yet. Add them in the Meds tab.`;
    return slots.map((s) => `${s.med.name} ${s.time}: ${s.status}`).join(" · ");
  }
  if (/(appointment|doctor|visit|check-?up)/.test(t) && ctx.nextAppointment)
    return `Your next appointment is ${ctx.nextAppointment.title} on ${fmtDay(ctx.nextAppointment.at)} at ${fmtTime(ctx.nextAppointment.at)}. Want me to prep questions? Open it in Calendar and tap "Prep with Kin".`;
  if (/(what do you (know|remember)|about me)/.test(t)) {
    if (!ctx.memories.length) return `Not much yet! Tell me about your routines and I'll remember.`;
    return `Here's what I remember: ${ctx.memories.slice(0, 5).map((m) => m.text.replace(/\.$/, "")).join("; ")}. You can see and edit everything in You → Memory.`;
  }
  if (/(dose|how much|increase|decrease|double|stop taking|change my)/.test(t))
    return `I can't advise on doses. That's one for your care team. I can add it to your questions for your next visit.`;
  if (/(thank|thanks|ty)\b/.test(t)) return `Anytime${name ? `, ${name}` : ""}. 💙`;

  if (/\?$|^(what|who|when|where|which|why|how|do|does|did|is|am|are|can)\b/.test(t))
    return `I don't know that one yet${name ? `, ${name}` : ""}. Tell me and I'll remember it. I'm offline right now, so I can only answer from what you've told me.`;
  return `Got it, I've saved that${name ? `, ${name}` : ""}. I'm in offline mode right now, so I can log things and answer simple questions from what I remember. Turn on on-device AI in Settings for full conversations.`;
}

export function ruleBriefing(ctx: KinContext): string {
  const name = ctx.profile?.name?.split(" ")[0] ?? "there";
  const units = ctx.profile?.units ?? "mgdl";
  const parts: string[] = [];
  parts.push(`Good ${partOfDay()}, ${name}.`);
  const slots = doseSlotsFor(Date.now(), ctx.meds, ctx.recentLogs);
  const next = slots.find((s) => s.status === "due" || s.status === "upcoming");
  const missed = slots.filter((s) => s.status === "missed");
  if (missed.length) parts.push(`Looks like ${missed[0].med.name} at ${fmtTime(missed[0].scheduledAt)} hasn't been logged yet.`);
  else if (next) parts.push(`Next up: ${next.med.name} at ${fmtTime(next.scheduledAt)}.`);
  if (ctx.stats7.count) parts.push(`You were ${ctx.stats7.tir}% in range this week (avg ${fmtGlucose(ctx.stats7.avg, units)}).`);
  const skip = ctx.memories.find((m) => /breakfast/i.test(m.text));
  if (skip && partOfDay() === "morning") parts.push(`You told me skipping breakfast makes you feel worse, so a good breakfast helps today.`);
  if (ctx.nextAppointment && ctx.nextAppointment.at - Date.now() < 3 * 86400000)
    parts.push(`${ctx.nextAppointment.title} is ${fmtDay(ctx.nextAppointment.at)}. I can prep your questions.`);
  return parts.join(" ");
}

/** Best memory for a question by shared keywords, rephrased to second person
 *  ("Has a dog named Biscuit" → "you have a dog named Biscuit"). */
export function recallFromMemory(question: string, memories: { text: string }[]) {
  const q = new Set(tokens(question).filter((w) => !/^(what|who|when|where|which|how|do|doe|did|name|tell|know|remember|kin)$/.test(w)));
  if (!q.size) return null;
  const best = memories
    .map((m) => ({ m, s: tokens(m.text).filter((w) => q.has(w)).length }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)[0];
  return best ? toSecondPerson(best.m.text) : null;
}

const IRREGULAR: Record<string, string> = { has: "have", is: "are", does: "do", goes: "go", tries: "try", was: "were" };
const destem = (v: string) => IRREGULAR[v] ?? v.replace(/ies$/, "y").replace(/(ch|sh|x|ss)es$/, "$1").replace(/s$/, "");
export function toSecondPerson(fact: string) {
  const t = fact
    .replace(/\.$/, "")
    .trim()
    .replace(/\btheir\b/gi, "your")
    .replace(/\bthey're\b/gi, "you're")
    .replace(/\bthey are\b/gi, "you are")
    .replace(/\bthem\b/gi, "you")
    .replace(/\bthey\b/gi, "you")
    .replace(/\b(her|his)\b/gi, "your")
    .replace(/\b(she|he)\b/gi, "you");
  const [first, ...rest] = t.split(" ");
  const w = first.toLowerCase().replace(/:$/, "");
  const tail = rest.join(" ");
  if (/^(your|you|you're)$/.test(w)) return t.charAt(0).toLowerCase() + t.slice(1);
  if (/^(allergic|intolerant|afraid|vegetarian|vegan)$/.test(w)) return `you're ${w} ${tail}`.trim();
  if (w === "goal") return `your goal is to ${tail}`.replace(/to to /, "to ");
  if (IRREGULAR[w]) return `you ${IRREGULAR[w]} ${tail}`.trim();
  if (/^(usually|always|often|never)$/.test(w)) return `you ${w} ${tail.replace(/^(\w+)/, destem)}`.trim();
  // third-person verb at the start: "Walks…", "Takes…", "Feels…", "Prefers…"
  if (/^(tends|walks|takes|feels|likes|loves|hates|prefers|works|lives|eats|drinks|sleeps|wakes|runs|plays|bakes|cooks|swims|needs|wants|gets|keeps|checks|avoids|skips)$/.test(w))
    return `you ${destem(w)} ${tail}`.trim();
  // a noun phrase ("Sister Ana visits…", "Doctor is Dr. Okafor…") → "your …"
  return `your ${w} ${tail}`.trim();
}
