import { db } from "./db";
import type { LogEntry, Med, Profile } from "./types";
import { DAY, atTime, dayKey, startOfDay } from "./time";

export interface GlucoseStats {
  count: number;
  avg: number;
  min: number;
  max: number;
  tir: number; // 0-100
  below: number;
  above: number;
  latest?: LogEntry;
}

export function glucoseStatsFrom(logs: LogEntry[], low = 70, high = 180): GlucoseStats {
  const g = logs.filter((l) => l.type === "glucose" && typeof l.value === "number").sort((a, b) => a.at - b.at);
  if (!g.length) return { count: 0, avg: 0, min: 0, max: 0, tir: 0, below: 0, above: 0 };
  const vals = g.map((l) => l.value!);
  const inR = vals.filter((v) => v >= low && v <= high).length;
  const below = vals.filter((v) => v < low).length;
  return {
    count: vals.length,
    avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
    min: Math.min(...vals),
    max: Math.max(...vals),
    tir: Math.round((inR / vals.length) * 100),
    below: Math.round((below / vals.length) * 100),
    above: Math.round(((vals.length - inR - below) / vals.length) * 100),
    latest: g[g.length - 1],
  };
}

export async function glucoseStats(days: number, profile?: Profile) {
  const since = Date.now() - days * DAY;
  const logs = await db.logs.where("[type+at]").between(["glucose", since], ["glucose", Infinity]).toArray();
  return glucoseStatsFrom(logs, profile?.targetLow ?? 70, profile?.targetHigh ?? 180);
}

export interface DoseSlot {
  med: Med;
  time: string;
  scheduledAt: number;
  status: "taken" | "skipped" | "missed" | "due" | "upcoming";
  log?: LogEntry;
}

/** Match medication logs to scheduled slots for one day */
export function doseSlotsFor(day: number, meds: Med[], logs: LogEntry[], now = Date.now()): DoseSlot[] {
  const dayStart = startOfDay(day);
  const dayLogs = logs.filter((l) => l.type === "medication" && l.at >= dayStart && l.at < dayStart + DAY);
  const used = new Set<number>();
  const slots: DoseSlot[] = [];
  for (const med of meds.filter((m) => m.active)) {
    for (const time of [...med.times].sort()) {
      const scheduledAt = atTime(dayStart, time);
      // explicit slot match first, otherwise nearest unmatched log within 5h
      let log = dayLogs.find((l) => l.medId === med.id && l.slot === time && !used.has(l.id!));
      if (!log) {
        log = dayLogs
          .filter((l) => l.medId === med.id && !l.slot && !used.has(l.id!) && Math.abs(l.at - scheduledAt) < 5 * 3600_000)
          .sort((a, b) => Math.abs(a.at - scheduledAt) - Math.abs(b.at - scheduledAt))[0];
      }
      if (log?.id != null) used.add(log.id);
      let status: DoseSlot["status"];
      if (log) status = log.status === "skipped" ? "skipped" : "taken";
      else if (now < scheduledAt - 30 * 60_000) status = "upcoming";
      else if (now < scheduledAt + 3 * 3600_000) status = "due";
      else status = "missed";
      slots.push({ med, time, scheduledAt, status, log });
    }
  }
  return slots.sort((a, b) => a.scheduledAt - b.scheduledAt);
}

export function adherence(meds: Med[], logs: LogEntry[], days: number, now = Date.now()) {
  let scheduled = 0;
  let taken = 0;
  const perDay: { date: string; taken: number; scheduled: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = startOfDay(now) - i * DAY;
    const slots = doseSlotsFor(day, meds, logs, now).filter((s) => s.status !== "upcoming" && s.status !== "due");
    const t = slots.filter((s) => s.status === "taken").length;
    scheduled += slots.length;
    taken += t;
    perDay.push({ date: dayKey(day), taken: t, scheduled: slots.length });
  }
  return { pct: scheduled ? Math.round((taken / scheduled) * 100) : 100, taken, scheduled, perDay };
}

/** consecutive days (ending today/yesterday) where every past dose was taken */
export function streak(meds: Med[], logs: LogEntry[], now = Date.now()) {
  let n = 0;
  for (let i = 0; i < 120; i++) {
    const day = startOfDay(now) - i * DAY;
    const slots = doseSlotsFor(day, meds, logs, now);
    const past = slots.filter((s) => s.status !== "upcoming" && s.status !== "due");
    if (i === 0 && past.length === 0) continue;
    if (!slots.length) break;
    if (past.every((s) => s.status === "taken") && past.length) n++;
    else break;
  }
  return n;
}

export function waterToday(logs: LogEntry[], now = Date.now()) {
  const s = startOfDay(now);
  return logs.filter((l) => l.type === "water" && l.at >= s).reduce((a, l) => a + (l.value ?? 0), 0);
}
