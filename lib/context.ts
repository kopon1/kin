import { db, getProfile } from "./db";
import type { Appointment, Checkin, LogEntry, Med, Memory, Message, Profile } from "./types";
import { rankMemories } from "./memory";
import { glucoseStatsFrom, doseSlotsFor, waterToday, type GlucoseStats } from "./stats";
import { legacyBounds, threadOf, activeThread } from "./chat";
import { tokens } from "./extract";
import { DAY, fmtDay, fmtTime, partOfDay } from "./time";
import { fmtGlucose, unitLabel, fromMgdl } from "./units";

/** about 4 chars per token. Keep well under Gemini Nano's ~9,216 token window. */
export const CONTEXT_CHAR_BUDGET = 9000;

export interface KinContext {
  profile?: Profile;
  meds: Med[];
  memories: Memory[];
  recentLogs: LogEntry[];
  stats7: GlucoseStats;
  latestCheckin?: Checkin;
  related: Message[];
  turns: Message[];
  nextAppointment?: Appointment;
  text: string;
}

export const KIN_PERSONA = `You are Kin, a warm, upbeat personal health assistant for someone living with diabetes. You remember what they tell you.
Style: short, kind, plain words. Never use em dashes; use commas or full stops instead. 1 to 4 sentences unless asked for more. No lists unless helpful. Use their name sometimes. Celebrate small wins.
Rules you never break:
- You are not a doctor. Never diagnose. Never tell them to change, stop, skip or double a medication dose. Dose questions go to their care team.
- If glucose is under 70 mg/dL or over 300 mg/dL, or they mention vomiting, confusion, chest pain or trouble breathing, tell them to follow their safety plan and contact their care team or emergency services.
- Use the facts in CONTEXT. Don't invent readings or events. If you don't know, say so.
- MEMORIES are things they told you in earlier chats. Use them naturally ("you mentioned…") whenever they're relevant, even in a brand-new chat. Connect the dots: if a reading or symptom matches a pattern in MEMORIES or recent logs, say so briefly.
- If something you'd need is unclear (which medication, whether a number is a glucose reading, the day or time of a visit), ask ONE short, specific question instead of guessing. Don't ask what CONTEXT or MEMORIES already answer.`;

function line(l: LogEntry, units: Profile["units"], meds: Med[]) {
  const when = `${fmtDay(l.at)} ${fmtTime(l.at)}`;
  switch (l.type) {
    case "glucose":
      return `${when}: glucose ${fmtGlucose(l.value!, units)}${l.context && l.context !== "random" ? ` (${l.context.replace("_", " ")})` : ""}`;
    case "meal":
      return `${when}: ${l.mealType ?? "meal"}: ${l.text}`;
    case "medication":
      return `${when}: ${meds.find((m) => m.id === l.medId)?.name ?? l.text ?? "med"} ${l.status ?? "taken"}`;
    case "water":
      return `${when}: water ${l.value} ml`;
    case "activity":
      return `${when}: ${l.text ?? "activity"} ${l.value ?? ""} min`;
    case "sleep":
      return `${when}: slept ${l.value} h`;
    case "symptom":
      return `${when}: symptoms: ${l.text}`;
    case "mood":
      return `${when}: mood ${l.value}/5`;
    default:
      return `${when}: note: ${l.text}`;
  }
}

/** Build the memory context injected into every prompt (on-device is single-turn). */
export async function buildContext(query: string, opts: { turns?: number; logsDays?: number } = {}): Promise<KinContext> {
  const now = Date.now();
  const settings = await db.settings.get("app");
  const bounds = legacyBounds(settings);
  const active = activeThread(settings);
  const [profile, meds, memAll, logs7, checkins, msgs, appts] = await Promise.all([
    getProfile(),
    db.meds.filter((m) => m.active).toArray(),
    db.memories.toArray(),
    db.logs.where("at").above(now - 7 * DAY).toArray(),
    db.checkins.orderBy("at").reverse().limit(1).toArray(),
    db.messages.orderBy("at").reverse().limit(400).toArray(),
    db.appointments.where("at").above(now).sortBy("at"),
  ]);
  const units = profile?.units ?? "mgdl";
  const memories = rankMemories(memAll, query, 14);
  const logsDays = opts.logsDays ?? 3;
  const recentLogs = logs7.filter((l) => l.at > now - logsDays * DAY).sort((a, b) => b.at - a.at);
  const stats7 = glucoseStatsFrom(logs7, profile?.targetLow, profile?.targetHigh);
  // RECENT CHAT is only the current thread; everything older is still searchable below
  const turns = msgs.filter((m) => threadOf(m, bounds) === active).slice(0, opts.turns ?? 6).reverse();
  const turnSet = new Set(turns);
  const q = new Set(tokens(query));
  const related = msgs
    .filter((m) => !turnSet.has(m))
    .filter((m) => m.role === "user")
    .map((m) => ({ m, s: tokens(m.text).filter((w) => q.has(w)).length }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map((x) => x.m);
  const latestCheckin = checkins[0];
  const nextAppointment = appts[0];
  const today = doseSlotsFor(now, meds, logs7, now);

  const parts: string[] = [];
  parts.push(`Now: ${new Date(now).toLocaleString([], { weekday: "long", hour: "numeric", minute: "2-digit" })} (${partOfDay(now)}).`);
  if (profile)
    parts.push(
      `PROFILE: ${profile.name}, ${profile.diabetesType.replace("type", "type ")} diabetes. Units ${unitLabel(units)}. Target ${fromMgdl(profile.targetLow, units)} to ${fromMgdl(profile.targetHigh, units)}. Wakes ${profile.wakeTime}, bed ${profile.bedTime}. Prefers ${profile.reminderStyle} reminders.`,
    );
  if (meds.length)
    parts.push(`MEDS: ${meds.map((m) => `${m.name} ${m.dose} at ${m.times.join(", ")}${m.withFood ? " with food" : ""}`).join("; ")}.`);
  if (today.length)
    parts.push(`TODAY'S DOSES: ${today.map((s) => `${s.med.name} ${s.time} ${s.status}`).join("; ")}.`);
  if (memories.length) parts.push(`MEMORIES:\n${memories.map((m) => `- ${m.text}${m.pinned ? " (pinned)" : ""}`).join("\n")}`);
  if (stats7.count)
    parts.push(
      `GLUCOSE 7 DAYS: ${stats7.count} readings, average ${fmtGlucose(stats7.avg, units)}, range ${fromMgdl(stats7.min, units)} to ${fromMgdl(stats7.max, units)}, ${stats7.tir}% in range, ${stats7.below}% low, ${stats7.above}% high.`,
    );
  parts.push(`WATER TODAY: ${waterToday(logs7, now)} ml of ${profile?.waterGoalMl ?? 2000} ml goal.`);
  if (latestCheckin)
    parts.push(
      `LATEST CHECK-IN (${latestCheckin.date}): mood ${latestCheckin.mood}/5, energy ${latestCheckin.energy}/5, stress ${latestCheckin.stress}/5, sleep ${latestCheckin.sleepHours} h. "${latestCheckin.journal.slice(0, 200)}"`,
    );
  if (nextAppointment) parts.push(`NEXT APPOINTMENT: ${nextAppointment.title}, ${fmtDay(nextAppointment.at)} ${fmtTime(nextAppointment.at)}.`);
  if (recentLogs.length) parts.push(`LOG (last ${logsDays} days, newest first):\n${recentLogs.slice(0, 40).map((l) => "- " + line(l, units, meds)).join("\n")}`);
  if (related.length) parts.push(`RELATED THINGS THEY SAID IN EARLIER CHATS:\n${related.map((m) => `- ${fmtDay(m.at)}: "${m.text.slice(0, 160)}"`).join("\n")}`);
  if (turns.length)
    parts.push(`RECENT CHAT:\n${turns.map((m) => `${m.role === "user" ? "User" : "Kin"}: ${m.text.slice(0, 280)}`).join("\n")}`);

  let text = parts.join("\n\n");
  if (text.length > CONTEXT_CHAR_BUDGET) text = text.slice(0, CONTEXT_CHAR_BUDGET) + "\n…";
  return { profile, meds, memories, recentLogs, stats7, latestCheckin, related, turns, nextAppointment, text };
}
