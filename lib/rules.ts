/* Local rule engine: deterministic replies when there's no on-device model and no cloud.
 * It still logs (via extraction), answers simple questions from memory, and the safety rules run first.
 */
import type { Chip } from "./types";
import type { KinContext } from "./context";
import type { Extraction } from "./extract";
import { fmtGlucose, band, bandLabel, fromMgdl, unitLabel } from "./units";
import { fmtDay, fmtTime, partOfDay } from "./time";
import { doseSlotsFor } from "./stats";

export function ruleReply(text: string, ctx: KinContext, ex: Extraction, chips: Chip[]): string {
  const t = text.toLowerCase().trim();
  const name = ctx.profile?.name ? ctx.profile.name.split(" ")[0] : "";
  const units = ctx.profile?.units ?? "mgdl";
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
  const remembered = chips.filter((c) => c.kind === "remembered");
  if (remembered.length) bits.push(`I'll remember that.`);
  if (bits.length) return bits.join(" ");

  // 2. Simple questions answered from memory
  if (/^(hi|hey|hello|yo|good (morning|afternoon|evening))\b/.test(t))
    return `Good ${partOfDay()}${name ? `, ${name}` : ""}! Tell me a reading, a meal or how you feel, and I'll keep track.`;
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
