import Dexie, { type Table } from "dexie";
import type {
  Profile, Med, LogEntry, Memory, Message, Checkin, Reminder, Nudge, Appointment, Report, Settings,
} from "./types";

export class KinDB extends Dexie {
  profile!: Table<Profile, string>;
  meds!: Table<Med, number>;
  logs!: Table<LogEntry, number>;
  memories!: Table<Memory, number>;
  messages!: Table<Message, number>;
  checkins!: Table<Checkin, number>;
  reminders!: Table<Reminder, number>;
  nudges!: Table<Nudge, number>;
  appointments!: Table<Appointment, number>;
  reports!: Table<Report, number>;
  settings!: Table<Settings, string>;

  constructor() {
    super("kin");
    this.version(1).stores({
      profile: "id",
      meds: "++id, active",
      logs: "++id, type, at, [type+at], medId",
      memories: "++id, category, pinned, updatedAt",
      messages: "++id, at, role",
      checkins: "++id, &date, at",
      reminders: "++id, kind, medId",
      nudges: "++id, &key, firedAt, medId",
      appointments: "++id, at",
      reports: "++id, createdAt",
      settings: "id",
    });
  }
}

export const db = new KinDB();

export const DEFAULT_SETTINGS: Settings = { id: "app", aiMode: "auto", notifications: false };

export async function getSettings(): Promise<Settings> {
  return (await db.settings.get("app")) ?? DEFAULT_SETTINGS;
}
export async function patchSettings(p: Partial<Settings>) {
  const s = await getSettings();
  await db.settings.put({ ...s, ...p, id: "app" });
}
export async function getProfile(): Promise<Profile | undefined> {
  return db.profile.get("me");
}

export const ALL_TABLES = [
  "profile", "meds", "logs", "memories", "messages", "checkins", "reminders", "nudges", "appointments", "reports", "settings",
] as const;

export async function exportAll() {
  const out: Record<string, unknown[]> = {};
  for (const t of ALL_TABLES) out[t] = await db.table(t).toArray();
  return { app: "kin", version: 1, exportedAt: new Date().toISOString(), data: out };
}

export async function importAll(json: { app?: string; data?: Record<string, unknown[]> }) {
  if (json?.app !== "kin" || !json.data) throw new Error("This file isn't a Kin export.");
  await db.transaction("rw", ALL_TABLES.map((t) => db.table(t)), async () => {
    for (const t of ALL_TABLES) {
      await db.table(t).clear();
      const rows = json.data![t];
      if (Array.isArray(rows) && rows.length) await db.table(t).bulkAdd(rows);
    }
  });
}

export async function resetAll() {
  await db.transaction("rw", ALL_TABLES.map((t) => db.table(t)), async () => {
    for (const t of ALL_TABLES) await db.table(t).clear();
  });
}
