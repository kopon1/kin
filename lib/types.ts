export type Units = "mgdl" | "mmol";
export type DiabetesType = "type2" | "type1" | "prediabetes" | "gestational" | "other";
export type Source = "on_device" | "in_cloud" | "local_rules";
export type AIMode = "auto" | "device" | "cloud";

export interface Profile {
  id: "me";
  name: string;
  diabetesType: DiabetesType;
  units: Units;
  /** stored in mg/dL */
  targetLow: number;
  targetHigh: number;
  wakeTime: string; // "07:00"
  bedTime: string; // "22:30"
  reminderStyle: "short" | "detailed";
  waterGoalMl: number;
  onboarded: boolean;
  isDemo?: boolean;
  createdAt: number;
}

export interface Med {
  id?: number;
  name: string;
  dose: string;
  times: string[]; // "08:00"
  withFood?: boolean;
  active: boolean;
  notes?: string;
  createdAt: number;
}

export type LogType = "glucose" | "meal" | "medication" | "symptom" | "water" | "activity" | "sleep" | "mood" | "note";
export type GlucoseContext = "fasting" | "before_meal" | "after_meal" | "bedtime" | "random";

export interface LogEntry {
  id?: number;
  type: LogType;
  at: number;
  /** glucose: mg/dL · water: ml · activity: minutes · sleep: hours · mood: 1-5 */
  value?: number;
  text?: string;
  medId?: number;
  /** scheduled dose time for medication logs, "08:00" */
  slot?: string;
  status?: "taken" | "skipped";
  context?: GlucoseContext;
  mealType?: "breakfast" | "lunch" | "dinner" | "snack";
  source: "chat" | "manual" | "demo" | "reminder";
}

export type MemoryCategory = "routine" | "preference" | "health" | "food" | "medication" | "goal" | "people" | "other";

export interface Memory {
  id?: number;
  text: string;
  category: MemoryCategory;
  pinned: boolean;
  uses: number;
  createdAt: number;
  updatedAt: number;
  lastUsedAt?: number;
  source: "chat" | "manual" | "demo" | "checkin";
}

export interface Chip {
  kind: "logged" | "remembered" | "scheduled";
  text: string;
}

export type SafetyLevel = "low" | "urgent";

export interface Message {
  id?: number;
  role: "user" | "kin";
  text: string;
  /** what Kin did on the way to this reply (shown folded under it) */
  steps?: string[];
  /** small JPEG data URL for a photo the person sent */
  image?: string;
  at: number;
  source?: Source;
  ms?: number;
  chips?: Chip[];
  safety?: SafetyLevel;
  proactive?: boolean;
  /** chat this message belongs to (lib/chat.ts) */
  thread?: number;
  /** earlier versions of an edited message, oldest first, with the replies they got */
  history?: { text: string; at: number; replies: { text: string; at: number }[] }[];
}

export interface Checkin {
  id?: number;
  date: string; // YYYY-MM-DD
  mood: number; // 1-5
  energy: number;
  stress: number;
  sleepHours: number;
  journal: string;
  reflection?: string;
  reflectionSource?: Source;
  at: number;
}

export interface Reminder {
  id?: number;
  kind: "med" | "meal" | "water" | "rest" | "appointment" | "checkin" | "custom";
  title: string;
  time: string;
  medId?: number;
  enabled: boolean;
  suggested?: boolean;
  reason?: string;
}

/** A reminder that actually fired (for "Reminder sent" in the dose timeline) */
export interface Nudge {
  id?: number;
  key: string; // kind|ref|date|time
  firedAt: number;
  title: string;
  body: string;
  kind: Reminder["kind"];
  medId?: number;
  dismissed?: boolean;
  /** seen in the in-app notification centre */
  read?: boolean;
}

export interface Appointment {
  id?: number;
  title: string;
  at: number;
  kind: "doctor" | "lab" | "checkup" | "eye" | "foot" | "dental" | "other";
  location?: string;
  notes?: string;
  prep?: string[];
  /** Kin's last "Prep with Kin" answer, kept on the appointment */
  prepAnswer?: { text: string; source: Source; at: number };
}

export interface ReportSection {
  title: string;
  body: string;
}
export interface Report {
  id?: number;
  createdAt: number;
  rangeDays: number;
  sections: ReportSection[];
  source: Source;
  short?: boolean;
}

export interface Settings {
  id: "app";
  aiMode: AIMode;
  notifications: boolean;
  deviceModelReady?: boolean;
  briefing?: { date: string; part?: string; text: string; source: Source };
  lastInference?: { source: Source; ms: number; at: number; kind: string };
  /** Start of the current chat thread ("New chat"). Older messages stay stored and searchable. */
  chatSince?: number;
  /** Start times of earlier chats (each "New chat" pushes the previous start). */
  chatStarts?: number[];
  /** custom chat names, by chat id */
  chatTitles?: Record<string, string>;
  /** the chat currently open (lib/chat.ts) */
  activeThread?: number;
  /** Day the demo data was last aligned to (the demo rolls forward so it always ends today). */
  demoDay?: string;
  /** Cached AI chat suggestions. */
  suggest?: { key: string; items: string[] };
  /** Read Kin's replies aloud with the browser's built-in voices (works offline). */
  speak?: { on: boolean; voice?: string; rate?: number };
}
