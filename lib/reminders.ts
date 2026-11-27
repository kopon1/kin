/* Reminder engine: decides what Kin should nudge about right now.
 * Respects quiet hours (bedtime → wake), skips anything already logged,
 * and suggests new reminders learned from routines.
 */
import { db, getProfile, getSettings } from "./db";
import type { LogEntry, Nudge, Profile, Reminder } from "./types";
import { doseSlotsFor, waterToday } from "./stats";
import { DAY, HOUR, MIN, atTime, dayKey, fmtTime, inWindow, minutesOf, startOfDay } from "./time";

export function inQuietHours(profile: Profile | undefined, t = Date.now()) {
  if (!profile) return false;
  const d = new Date(t);
  const m = d.getHours() * 60 + d.getMinutes();
  return inWindow(m, minutesOf(profile.bedTime), minutesOf(profile.wakeTime));
}

interface Candidate {
  key: string;
  kind: Reminder["kind"];
  title: string;
  body: string;
  medId?: number;
}

/** Compute nudges that are due now and haven't fired yet. */
export async function dueNudges(now = Date.now()): Promise<Candidate[]> {
  const profile = await getProfile();
  if (!profile?.onboarded) return [];
  const short = profile.reminderStyle === "short";
  const quiet = inQuietHours(profile, now);
  const today = dayKey(now);
  const [meds, logs, fired, appts, checkin, reminders] = await Promise.all([
    db.meds.filter((m) => m.active).toArray(),
    db.logs.where("at").above(startOfDay(now) - DAY).toArray(),
    db.nudges.where("firedAt").above(now - 2 * DAY).toArray(),
    db.appointments.where("at").between(now, now + 2 * DAY).toArray(),
    db.checkins.where("date").equals(today).first(),
    db.reminders.toArray(),
  ]);
  const firedKeys = new Set(fired.map((f) => f.key));
  const disabled = new Set(reminders.filter((r) => !r.enabled).map((r) => `${r.kind}|${r.medId ?? ""}|${r.time}`));
  const out: Candidate[] = [];

  // Medication: fire once a slot is due and nothing has been logged for it
  for (const s of doseSlotsFor(now, meds, logs, now)) {
    if (s.status !== "due") continue;
    if (now < s.scheduledAt) continue;
    if (disabled.has(`med|${s.med.id}|${s.time}`)) continue;
    const key = `med|${s.med.id}|${today}|${s.time}`;
    if (firedKeys.has(key)) continue;
    if (quiet) continue; // deferred until wake time; it stays "due" for 3h and shows in-app
    out.push({
      key,
      kind: "med",
      medId: s.med.id,
      title: short ? `${s.med.name} time 💊` : `Time for ${s.med.name} ${s.med.dose}`,
      body: short
        ? `Tap when done.`
        : `It's ${fmtTime(now)}. Your ${fmtTime(s.scheduledAt)} dose of ${s.med.name}${s.med.withFood ? " goes with food" : ""}. Tell me when you've taken it and I'll log it.`,
    });
  }

  if (!quiet) {
    // Water: mid-afternoon if under half the goal
    const water = waterToday(logs, now);
    const h = new Date(now).getHours();
    if (h >= 14 && h < 20 && water < profile.waterGoalMl / 2) {
      const key = `water||${today}|afternoon`;
      if (!firedKeys.has(key) && !disabled.has("water||15:00"))
        out.push({
          key,
          kind: "water",
          title: short ? "Water break 💧" : "Quick water break?",
          body: short ? `${water} of ${profile.waterGoalMl} ml so far.` : `You've had ${water} ml today. A glass now helps keep your numbers steadier.`,
        });
    }
    // Appointment prep: the evening before, and 2h before
    for (const a of appts) {
      const dayBefore = atTime(a.at - DAY, "18:00");
      if (now >= dayBefore && now < a.at - 2 * HOUR) {
        const key = `appointment|${a.id}|eve`;
        if (!firedKeys.has(key))
          out.push({ key, kind: "appointment", title: `Tomorrow: ${a.title}`, body: `Want me to prep a summary and questions? Open it in Calendar.` });
      }
      if (now >= a.at - 2 * HOUR && now < a.at) {
        const key = `appointment|${a.id}|soon`;
        if (!firedKeys.has(key))
          out.push({ key, kind: "appointment", title: `${a.title} at ${fmtTime(a.at)}`, body: `Your doctor summary is ready in Calendar.` });
      }
    }
    // Evening check-in
    if (h >= 20 && !checkin) {
      const key = `checkin||${today}`;
      if (!firedKeys.has(key) && !disabled.has("checkin||20:00"))
        out.push({ key, kind: "checkin", title: "How was today?", body: short ? "30-second check-in." : "A quick check-in helps me spot patterns for your next visit." });
    }
    // Custom user reminders
    for (const r of reminders.filter((r) => r.enabled && (r.kind === "custom" || r.kind === "rest" || r.kind === "meal"))) {
      const at = atTime(now, r.time);
      if (now >= at && now < at + 2 * HOUR) {
        const key = `${r.kind}|${r.id}|${today}`;
        if (!firedKeys.has(key)) out.push({ key, kind: r.kind, title: r.title, body: r.reason ?? "" });
      }
    }
  }
  return out;
}

/** Fire due nudges: store them and show a system notification if allowed. */
export async function fireDueNudges(): Promise<Nudge[]> {
  const due = await dueNudges();
  if (!due.length) return [];
  const settings = await getSettings();
  const out: Nudge[] = [];
  for (const c of due) {
    const n: Nudge = { ...c, firedAt: Date.now() };
    try {
      n.id = await db.nudges.add(n);
      out.push(n);
    } catch {
      /* unique key: already fired in another tab */
    }
    if (settings.notifications && typeof Notification !== "undefined" && Notification.permission === "granted") {
      try {
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg) await reg.showNotification(c.title, { body: c.body, icon: "/icons/icon-192.png", tag: c.key });
        else new Notification(c.title, { body: c.body, icon: "/icons/icon-192.png", tag: c.key });
      } catch {}
    }
  }
  return out;
}

/** Learn reminder suggestions from routines (e.g. "walks after dinner"). */
export async function suggestReminders(): Promise<Omit<Reminder, "id">[]> {
  const since = Date.now() - 21 * DAY;
  const [acts, existing, profile] = await Promise.all([
    db.logs.where("[type+at]").between(["activity", since], ["activity", Infinity]).toArray(),
    db.reminders.toArray(),
    getProfile(),
  ]);
  const out: Omit<Reminder, "id">[] = [];
  const hourCounts = new Map<number, LogEntry[]>();
  for (const a of acts) {
    const h = new Date(a.at).getHours();
    hourCounts.set(h, [...(hourCounts.get(h) ?? []), a]);
  }
  const best = [...hourCounts.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  if (best && best[1].length >= 4) {
    const time = `${String(best[0]).padStart(2, "0")}:00`;
    if (!existing.some((r) => r.kind === "custom" && /walk/i.test(r.title)))
      out.push({
        kind: "custom",
        title: "Walk time 🚶",
        time,
        enabled: true,
        suggested: true,
        reason: `You've walked around ${fmtTime(atTime(Date.now(), time))} ${best[1].length} times in 3 weeks. A nudge could keep the streak going.`,
      });
  }
  if (profile && !existing.some((r) => r.kind === "meal" && /breakfast/i.test(r.title))) {
    const mem = await db.memories.filter((m) => /breakfast/i.test(m.text)).first();
    if (mem) {
      const time = addMinutes(profile.wakeTime, 45);
      out.push({
        kind: "meal",
        title: "Breakfast 🍳",
        time,
        enabled: true,
        suggested: true,
        reason: `You told me you feel worse when you skip breakfast.`,
      });
    }
  }
  return out;
}

function addMinutes(hhmm: string, add: number) {
  const m = (minutesOf(hhmm) + add) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export const REMINDER_TICK_MS = MIN;
