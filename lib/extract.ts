import type { GlucoseContext, Med, MemoryCategory, Units } from "./types";
import { toMgdl, MMOL } from "./units";

/** Structured result of reading one user message. Shared by the AI extractor and the regex safety net. */
export interface Extraction {
  glucose: { mgdl: number; context: GlucoseContext }[];
  meals: { description: string; mealType?: "breakfast" | "lunch" | "dinner" | "snack" }[];
  medications: { name: string; medId?: number; status: "taken" | "skipped" }[];
  waterMl: number;
  activity: { description: string; minutes: number }[];
  symptoms: string[];
  sleepHours?: number;
  mood?: number; // 1-5
  memories: { fact: string; category: MemoryCategory }[];
  /** appointments to put on the calendar ("dentist tomorrow 10:30am") */
  appointments: { title: string; at: number; kind: AppointmentKind }[];
  /** medications they say they've started ("I started Paracetamol 500 mg twice a day") */
  newMeds: { name: string; dose: string; times: string[]; withFood?: boolean }[];
  /** reminders they ask for ("remind me to drink water at 3pm") */
  reminders: { title: string; time: string; kind: "med" | "meal" | "water" | "rest" | "checkin" | "custom" }[];
}
type AppointmentKind = "doctor" | "lab" | "checkup" | "eye" | "foot" | "dental" | "other";

export const emptyExtraction = (): Extraction => ({
  glucose: [],
  meals: [],
  medications: [],
  waterMl: 0,
  activity: [],
  symptoms: [],
  memories: [],
  appointments: [],
  newMeds: [],
  reminders: [],
});

/** JSON schema for on-device responseConstraint (also mirrored with firebase Schema for cloud) */
export const EXTRACTION_JSON_SCHEMA = {
  type: "object",
  properties: {
    glucose: {
      type: "array",
      items: {
        type: "object",
        properties: {
          value: { type: "number" },
          unit: { type: "string", enum: ["mg/dL", "mmol/L"] },
          context: { type: "string", enum: ["fasting", "before_meal", "after_meal", "bedtime", "random"] },
        },
        required: ["value", "unit", "context"],
      },
    },
    meals: {
      type: "array",
      items: {
        type: "object",
        properties: {
          description: { type: "string" },
          mealType: { type: "string", enum: ["breakfast", "lunch", "dinner", "snack"] },
        },
        required: ["description", "mealType"],
      },
    },
    medications: {
      type: "array",
      items: {
        type: "object",
        properties: { name: { type: "string" }, status: { type: "string", enum: ["taken", "skipped"] } },
        required: ["name", "status"],
      },
    },
    water_ml: { type: "number" },
    activity: {
      type: "array",
      items: {
        type: "object",
        properties: { description: { type: "string" }, minutes: { type: "number" } },
        required: ["description", "minutes"],
      },
    },
    symptoms: { type: "array", items: { type: "string" } },
    sleep_hours: { type: "number" },
    mood: { type: "number" },
    new_meds: {
      type: "array",
      items: {
        type: "object",
        properties: { name: { type: "string" }, dose: { type: "string" }, times: { type: "array", items: { type: "string" } }, with_food: { type: "boolean" } },
        required: ["name", "dose", "times"],
      },
    },
    reminders: {
      type: "array",
      items: {
        type: "object",
        properties: { title: { type: "string" }, time: { type: "string" }, kind: { type: "string", enum: ["med", "meal", "water", "rest", "checkin", "custom"] } },
        required: ["title", "time", "kind"],
      },
    },
    appointments: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          date: { type: "string" },
          time: { type: "string" },
          kind: { type: "string", enum: ["doctor", "lab", "checkup", "eye", "foot", "dental", "other"] },
        },
        required: ["title", "date", "time", "kind"],
      },
    },
    memories: {
      type: "array",
      items: {
        type: "object",
        properties: {
          fact: { type: "string" },
          category: {
            type: "string",
            enum: ["routine", "preference", "health", "food", "medication", "goal", "people", "other"],
          },
        },
        required: ["fact", "category"],
      },
    },
  },
  required: ["glucose", "meals", "medications", "water_ml", "activity", "symptoms", "memories"],
} as const;

export const EXTRACTION_INSTRUCTIONS = `You turn one message from a person with diabetes into structured health data.
Rules:
- Only extract what the message actually says happened. Questions, plans and reminder requests are not events.
- glucose: numbers that are blood sugar readings. Use mmol/L if the value is under 35 and no unit is given and the user's units are mmol/L.
- medications: only when they say they took or skipped/forgot a dose.
- water_ml: only water they say they already drank (a glass = 250, a bottle = 500). Plans and reminders ("remind me to drink water") are 0.
- memories: durable facts worth remembering for weeks (routines, preferences, how foods affect them, people, goals). Write them in third person, short, e.g. "Walks after dinner most days". Not one-off events.
- mood: 1 (very low) to 5 (great) only if they describe how they feel.
- appointments: future visits they tell you about or ask you to add (doctor, dentist, lab, eye exam). title like "Dentist · Dr. Jake", date as YYYY-MM-DD, time as 24h HH:MM (use 09:00 if no time). Work out the date from "today", "tomorrow", weekdays and the current date given below. Don't add a memory for the appointment itself, but do remember who their doctors are (e.g. "Their dentist is Dr. Jake").
- memories: always keep names exactly as written (Dr. Jake, Sister Ana).
- new_meds: only when they say they started, were prescribed or want to add a medication. dose like "500 mg"; times as 24h HH:MM ("twice a day" = 08:00 and 20:00, "once a day" = 08:00). Never change or suggest doses.
- reminders: only when they ask to be reminded. time as 24h HH:MM. title short ("Drink water").
- Use empty arrays when nothing applies.`;

/** Normalise the raw JSON returned by a model into an Extraction */
export function fromModelJSON(raw: unknown, units: Units, meds: Med[]): Extraction {
  const r = (raw ?? {}) as Record<string, unknown>;
  const out = emptyExtraction();
  const arr = (x: unknown) => (Array.isArray(x) ? x : []);
  for (const g of arr(r.glucose)) {
    const v = Number(g?.value);
    if (!isFinite(v) || v <= 0) continue;
    const unit: Units = g?.unit === "mmol/L" || (v < 35 && units === "mmol") ? "mmol" : "mgdl";
    const mg = toMgdl(v, unit);
    if (mg >= 20 && mg <= 700) out.glucose.push({ mgdl: mg, context: (g?.context as GlucoseContext) ?? "random" });
  }
  for (const m of arr(r.meals))
    if (m?.description) out.meals.push({ description: String(m.description).slice(0, 140), mealType: m.mealType });
  for (const m of arr(r.medications)) {
    if (!m?.name) continue;
    const med = matchMed(String(m.name), meds);
    out.medications.push({ name: med?.name ?? String(m.name), medId: med?.id, status: m.status === "skipped" ? "skipped" : "taken" });
  }
  out.waterMl = Math.max(0, Math.min(4000, Number(r.water_ml) || 0));
  for (const a of arr(r.activity))
    if (a?.description) out.activity.push({ description: String(a.description).slice(0, 80), minutes: Math.max(0, Number(a.minutes) || 0) });
  out.symptoms = arr(r.symptoms).map(String).filter(Boolean).slice(0, 8);
  const sl = Number(r.sleep_hours);
  if (isFinite(sl) && sl > 0 && sl < 20) out.sleepHours = sl;
  const mo = Number(r.mood);
  if (isFinite(mo) && mo >= 1 && mo <= 5) out.mood = Math.round(mo);
  for (const m of arr(r.memories))
    if (m?.fact && String(m.fact).length > 3)
      out.memories.push({ fact: String(m.fact).slice(0, 160), category: (m.category as MemoryCategory) ?? "other" });
  for (const m of arr(r.new_meds)) {
    if (!m?.name) continue;
    const times = arr(m.times).map(String).filter((t: string) => /^\d{1,2}:\d{2}$/.test(t)).map((t: string) => t.padStart(5, "0"));
    out.newMeds.push({ name: cap(String(m.name).slice(0, 40)), dose: String(m.dose ?? "").slice(0, 30), times: times.length ? times : ["08:00"], withFood: !!m.with_food });
  }
  for (const rm of arr(r.reminders)) {
    const tm = String(rm?.time ?? "").match(/^(\d{1,2}):(\d{2})$/);
    if (!rm?.title || !tm) continue;
    out.reminders.push({ title: String(rm.title).slice(0, 50), time: `${tm[1].padStart(2, "0")}:${tm[2]}`, kind: (["med", "meal", "water", "rest", "checkin", "custom"].includes(rm.kind) ? rm.kind : "custom") as Extraction["reminders"][number]["kind"] });
  }
  for (const a of arr(r.appointments)) {
    const d = String(a?.date ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const t = String(a?.time ?? "09:00").match(/^(\d{1,2}):(\d{2})/);
    if (!d || !a?.title) continue;
    const at = new Date(+d[1], +d[2] - 1, +d[3], t ? +t[1] : 9, t ? +t[2] : 0).getTime();
    if (at < Date.now() - 3600_000) continue; // only upcoming
    out.appointments.push({ title: String(a.title).slice(0, 80), at, kind: (["doctor", "lab", "checkup", "eye", "foot", "dental", "other"].includes(a.kind) ? a.kind : "doctor") as AppointmentKind });
  }
  return out;
}

export function matchMed(name: string, meds: Med[]) {
  const n = name.toLowerCase();
  return meds.find((m) => {
    const mn = m.name.toLowerCase();
    return n.includes(mn) || mn.includes(n) || n.includes(mn.slice(0, 5));
  });
}

// ── Regex safety net ───────────────────────────────────────────────────────
const SYMPTOMS = [
  "dizzy", "dizziness", "shaky", "shaking", "sweaty", "sweating", "headache", "tired", "fatigue", "exhausted",
  "thirsty", "blurry vision", "blurred vision", "nausea", "nauseous", "vomiting", "tingling", "numb", "numbness",
  "confused", "chest pain", "trouble breathing", "short of breath", "cramps", "foot pain", "hungry",
];

function mealTypeFor(text: string, hour: number): Extraction["meals"][number]["mealType"] {
  if (/breakfast/i.test(text)) return "breakfast";
  if (/lunch/i.test(text)) return "lunch";
  if (/dinner|supper/i.test(text)) return "dinner";
  if (/snack/i.test(text)) return "snack";
  return hour < 11 ? "breakfast" : hour < 16 ? "lunch" : hour < 21 ? "dinner" : "snack";
}

export function regexExtract(text: string, units: Units, meds: Med[], now = Date.now()): Extraction {
  const out = emptyExtraction();
  const t = text.trim();
  const lower = t.toLowerCase();
  const isQuestion = /\?\s*$/.test(t) || /^(what|when|how|did|do|does|should|can|could|is|are|why|which)\b/i.test(t);

  // glucose: keyword or unit required, to avoid matching times and amounts
  const gRe =
    /(?:(?:glucose|sugar|bg|blood sugar|reading|cgm|meter|levels?|number|fasting)\D{0,24}?(\d{2,3}(?:[.,]\d)?)(\s*(?:mg\/?dl|mmol(?:\/l)?))?)|(?:(\d{1,3}(?:[.,]\d)?)\s*(mg\/?dl|mmol(?:\/l)?))/gi;
  if (!isQuestion || /\b(i'?m|was|is|at|got|reads?)\b/i.test(t)) {
    for (const m of t.matchAll(gRe)) {
      const num = parseFloat((m[1] ?? m[3] ?? "").replace(",", "."));
      const unitStr = (m[2] ?? m[4] ?? "").toLowerCase();
      if (!isFinite(num)) continue;
      const unit: Units = unitStr.includes("mmol") ? "mmol" : unitStr.includes("mg") ? "mgdl" : num < 35 ? "mmol" : units;
      if (unit === "mmol" && num > 40) continue;
      const mg = unit === "mmol" ? Math.round(num * MMOL) : Math.round(num);
      if (mg < 20 || mg > 700) continue;
      const context: GlucoseContext = /fasting|woke|wake|morning before/i.test(lower)
        ? "fasting"
        : /after (breakfast|lunch|dinner|eating|a meal|meal|food)|post[- ]?meal|\b\d ?h(ours?)? after/i.test(lower)
          ? "after_meal"
          : /before (breakfast|lunch|dinner|eating|meal)/i.test(lower)
            ? "before_meal"
            : /bed ?time|before bed/i.test(lower)
              ? "bedtime"
              : "random";
      if (!out.glucose.some((g) => g.mgdl === mg)) out.glucose.push({ mgdl: mg, context });
    }
  }
  // number + meal timing: "142 after breakfast", "fasting 118", "98 before lunch", "165 2h after dinner"
  if (!out.glucose.length) {
    const m =
      t.match(/\b(\d{2,3}(?:[.,]\d)?|\d[.,]\d)\s+(?:\d ?h(?:ours?)?\s+)?(?:after|before|post|pre)[- ]?(?:breakfast|lunch|dinner|eating|a meal|meals?|food|bed|workout|my walk|walk|run)\b/i) ??
      t.match(/\b(?:fasting|bedtime|before bed|this morning)\s*(?:was|is|:|-)?\s*(\d{2,3}(?:[.,]\d)?)\b/i);
    const num = m ? parseFloat(m[1].replace(",", ".")) : NaN;
    if (isFinite(num)) {
      const unit: Units = num < 35 ? "mmol" : units === "mmol" && num <= 33 ? "mmol" : "mgdl";
      const mg = unit === "mmol" ? Math.round(num * MMOL) : Math.round(num);
      if (mg >= 40 && mg <= 600) {
        const context: GlucoseContext = /fasting|woke|wake|this morning/i.test(lower) ? "fasting" : /after|post/i.test(lower) ? "after_meal" : /before bed|bedtime/i.test(lower) ? "bedtime" : /before|pre/i.test(lower) ? "before_meal" : "random";
        out.glucose.push({ mgdl: mg, context });
      }
    }
  }
  // bare reading: "I had 142 after lunch", "I'm at 64", "dropped to 58", "woke up at 130"
  if (!out.glucose.length) {
    const bare = t.match(
      /\b(?:i(?:'m| am)?\s+(?:had|at|got|was|hit)|i'm|im|it'?s|was|hit|dropped to|went up to|spiked to|woke up (?:at|with)|came (?:in|back) at)\s+(?:a\s+)?(\d{2,3})\b(?!\s*(?:[:.]\d|min|minutes|ml|g\b|grams|cups?|glass|steps|hours?|hrs?|h\b|am\b|pm\b|kcal|cal|%|units?|mg\b|x\b|times|years?|kg|lbs?|pounds|o'?clock))/i,
    );
    const mg = bare ? Number(bare[1]) : 0;
    if (mg >= 40 && mg <= 600 && units === "mgdl") {
      const context: GlucoseContext = /fasting|woke|wake/i.test(lower) ? "fasting" : /after (breakfast|lunch|dinner|eating|a meal|meal|food)/i.test(lower) ? "after_meal" : /before (breakfast|lunch|dinner|eating|meal)/i.test(lower) ? "before_meal" : /bed ?time|before bed/i.test(lower) ? "bedtime" : "random";
      out.glucose.push({ mgdl: mg, context });
    }
  }
  if (isQuestion && !out.glucose.length && !/\b(i (took|had|ate|drank|walked|slept|forgot|missed))\b/i.test(t)) return out;

  // medications
  for (const med of meds.filter((m) => m.active)) {
    const nm = med.name.toLowerCase().split(" ")[0];
    const re = new RegExp(`\\b${nm.slice(0, Math.max(4, nm.length - 1))}`, "i");
    const generic = /\b(my )?(meds|medication|pills?|dose)\b/i.test(lower) && meds.filter((m) => m.active).length === 1;
    if (re.test(lower) || generic) {
      if (/(forgot|missed|skipped|didn'?t take|did not take|no )/i.test(lower))
        out.medications.push({ name: med.name, medId: med.id, status: "skipped" });
      else if (/(took|taken|had|take|just did|swallowed|done)/i.test(lower))
        out.medications.push({ name: med.name, medId: med.id, status: "taken" });
    }
  }

  // water
  const w = lower.match(/(\d+(?:\.\d)?|a|one|two|three|four)\s*(glass(?:es)?|cups?|bottles?|ml|l|liters?|litres?)\s*(?:of\s*)?water/);
  if (w) {
    const words: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4 };
    const n = words[w[1]] ?? parseFloat(w[1]);
    const u = w[2];
    out.waterMl = Math.round(
      u.startsWith("ml") ? n : u.startsWith("l") ? n * 1000 : u.startsWith("bottle") ? n * 500 : n * 250,
    );
  } else if (/\b(drank|had) (some |a glass of )?water\b/.test(lower) && !/remind me/.test(lower)) out.waterMl = 250;

  // meals
  const meal = t.match(
    /\b(?:i\s+)?(?:had|ate|eating|just ate|for (?:breakfast|lunch|dinner))\s+(?!my\b|a walk|water|some water|\d+ ?(?:glass|ml|cups?))([^.!?,;]{3,80})/i,
  );
  if (meal && !/\b(metformin|pill|med|dose)\b/i.test(meal[1]) && !/^\s*\d{2,3}\b/.test(meal[1])) {
    const desc = meal[1].trim().replace(/\s+for (breakfast|lunch|dinner|a snack|snack)$/i, "").replace(/^(a|an|some)\s+/i, "");
    out.meals.push({ description: desc.charAt(0).toUpperCase() + desc.slice(1), mealType: mealTypeFor(t, new Date(now).getHours()) });
  } else if (/\b(skipped|no) (breakfast|lunch|dinner)\b/i.test(t)) {
    const mt = t.match(/(breakfast|lunch|dinner)/i)![1].toLowerCase() as "breakfast";
    out.meals.push({ description: `Skipped ${mt}`, mealType: mt });
  }

  // activity
  const act = lower.match(
    /\b(walk(?:ed)?|ran|run|jog(?:ged)?|gym|swim(?:ming)?|swam|yoga|bike|biked|cycl(?:ed|ing)|workout|worked out|danced|hike|hiked)\b[^.!?]*?(\d+)\s*(min(?:ute)?s?|h(?:ou)?rs?|hour)/,
  );
  if (act) {
    const mins = /h/.test(act[3]) ? Number(act[2]) * 60 : Number(act[2]);
    out.activity.push({ description: act[1].replace(/ed$/, "").replace(/^ran$/, "run"), minutes: mins });
  } else {
    const a2 = lower.match(/\b(went for a walk|walked|did yoga|went to the gym|went swimming|went for a run)\b/);
    if (a2) out.activity.push({ description: a2[1], minutes: 20 });
  }

  // symptoms
  out.symptoms = SYMPTOMS.filter((s) => lower.includes(s));

  // sleep
  const sl = lower.match(/slept\s+(?:about|around|like|only|for)?\s*(\d+(?:\.\d)?)\s*(?:h|hours?|hrs?)/);
  if (sl) out.sleepHours = parseFloat(sl[1]);

  // mood
  if (/\b(feel(ing)?|i'?m)\s+(great|amazing|fantastic|really good)\b/.test(lower)) out.mood = 5;
  else if (/\b(feel(ing)?|i'?m)\s+(good|fine|well|okay|ok)\b/.test(lower)) out.mood = 4;
  else if (/\b(feel(ing)?|i'?m)\s+(meh|so-so|tired|stressed|anxious)\b/.test(lower)) out.mood = 3;
  else if (/\b(feel(ing)?|i'?m)\s+(awful|terrible|down|sad|bad|low|burn(t|ed) out|exhausted)\b/.test(lower)) out.mood = 2;

  // durable memory facts (first-person habit / preference statements)
  // split into sentences, but not after titles like "Dr." / "Mrs." (so "Dr. Jake" stays whole)
  const facts = t.split(/(?<!\b(?:dr|mr|mrs|ms|st|prof|jr|sr))(?<=[.!?])\s+|\s*(?:,\s*)?\b(?:and|but)\s+(?=i\b)/i);
  for (const s of facts) {
    const m = s.match(
      /^\s*i\s+(usually|always|often|normally|never|tend to|prefer|like|love|hate|don'?t like|can'?t stand|try to|work|live)\s+(.{3,120}?)[.!]?\s*$/i,
    );
    if (m) {
      const verb = m[1].toLowerCase();
      const rest = m[2].replace(/\bmy\b/gi, "their").replace(/\bme\b/gi, "them").replace(/\bi'?m\b/gi, "they're");
      const third = (w: string) => (/(s|sh|ch|x|o)$/.test(w) ? w + "es" : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + "ies" : w + "s");
      const adverb = /^(usually|always|often|normally|never)$/.test(verb);
      const body = adverb ? rest.replace(/^(\w+)/, (w) => (w === "have" ? "has" : third(w))) : rest;
      const v = adverb || /^(tend to|try to)$/.test(verb) ? verb : verb === "don't like" || verb === "dont like" ? "doesn't like" : verb === "can't stand" ? "can't stand" : third(verb);
      const fact = cap(`${v.replace(/^tend to$/, "tends to").replace(/^try to$/, "tries to")} ${body}`);
      const category: MemoryCategory = /prefer|like|love|hate|don'?t like|can'?t stand/.test(verb)
        ? /eat|food|breakfast|lunch|dinner|carb|rice|bread|coffee|tea|sugar/i.test(rest)
          ? "food"
          : "preference"
        : /work|live/.test(verb)
          ? "other"
          : "routine";
      out.memories.push({ fact, category });
    }
    const f2 = s.match(/^\s*(?:i\s+)?(?:always\s+)?feel\s+(worse|better|sick|shaky|tired)\s+when\s+(?:i\s+)?(.{3,100}?)[.!]?\s*$/i);
    if (f2)
      out.memories.push({
        fact: cap(`Feels ${f2[1].toLowerCase()} when they ${f2[2].replace(/\bmy\b/gi, "their")}`),
        category: "health",
      });
    const p = s.match(
      /^\s*(?:and\s+)?my\s+(doctor|endo(?:crinologist)?|nurse|pharmacist|daughter|son|wife|husband|partner|boyfriend|girlfriend|mom|mum|dad|sister|brother|grandma|grandpa|grandmother|grandfather|aunt|uncle|cousin|friend|best friend|neighbou?r|coach|dog|cat)(?:'s name)?\s+is\s+(?:called\s+|named\s+)?(.{2,60}?)[.!]?\s*$/i,
    );
    if (p) out.memories.push({ fact: cap(`Their ${p[1].toLowerCase()} is ${p[2]}`), category: "people" });
    // "Remember that …" / "Please remember …": explicit requests always become memories
    const r = s.match(/^\s*(?:please\s+|can you\s+|kin,?\s+)?remember\s+(?:that\s+)?(.{4,160}?)[.!?]?\s*$/i);
    if (r) {
      const fact = r[1]
        .replace(/^i'?m\b/i, "they're")
        .replace(/^i\s+am\b/i, "they are")
        .replace(/^i\s+/i, "they ")
        .replace(/\bmy\b/gi, "their")
        .replace(/\bme\b/gi, "them");
      out.memories.push({ fact: cap(fact), category: /eat|food|breakfast|lunch|dinner|snack/i.test(fact) ? "food" : /\b(mom|dad|sister|brother|wife|husband|friend|doctor|son|daughter)\b/i.test(fact) ? "people" : "other" });
    }
    const al = s.match(/^\s*i'?m\s+(?:allergic|intolerant)\s+to\s+(.{2,60}?)[.!]?\s*$|^\s*i\s+am\s+(?:allergic|intolerant)\s+to\s+(.{2,60}?)[.!]?\s*$/i);
    if (al) out.memories.push({ fact: cap(`Allergic to ${al[1] ?? al[2]}`), category: "health" });
    const fav = s.match(/^\s*my\s+fav(?:ou?rite)?\s+(.{2,30}?)\s+is\s+(.{2,60}?)[.!]?\s*$/i);
    if (fav)
      out.memories.push({
        fact: cap(`Their favorite ${fav[1].toLowerCase()} is ${fav[2]}`),
        category: /food|meal|snack|drink|fruit|breakfast|dish/i.test(fav[1]) ? "food" : "preference",
      });
  }
  const rem = parseReminder(t);
  if (rem) out.reminders.push(rem);
  const nm = parseNewMed(t);
  if (nm && !meds.some((m) => m.name.toLowerCase() === nm.name.toLowerCase())) out.newMeds.push(nm);
  const appt = parseAppointment(t, now);
  if (appt) {
    out.appointments.push(appt);
    const doc = appt.title.match(/^(\w[\w ]*?) · (Dr\. .+)$/);
    if (doc) out.memories.push({ fact: `Their ${doc[1].toLowerCase() === "dentist" ? "dentist" : doc[1].toLowerCase() + " doctor"} is ${doc[2]}`, category: "people" });
    // the appointment goes on the calendar, not into long-term memory
    out.memories = out.memories.filter((m) => !/appointment|check-?up|tomorrow|today/i.test(m.fact));
  }
  return out;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Merge AI + regex extractions; regex fills gaps the model missed. */
export function mergeExtractions(a: Extraction, b: Extraction): Extraction {
  const out = { ...a };
  for (const g of b.glucose) if (!out.glucose.some((x) => Math.abs(x.mgdl - g.mgdl) <= 1)) out.glucose = [...out.glucose, g];
  for (const m of b.medications)
    if (!out.medications.some((x) => x.medId === m.medId || x.name.toLowerCase() === m.name.toLowerCase()))
      out.medications = [...out.medications, m];
  if (!out.waterMl && b.waterMl) out.waterMl = b.waterMl;
  if (!out.meals.length) out.meals = b.meals;
  if (!out.activity.length) out.activity = b.activity;
  out.symptoms = Array.from(new Set([...out.symptoms.map((s) => s.toLowerCase()), ...b.symptoms]));
  if (!out.appointments.length) out.appointments = b.appointments;
  if (!out.newMeds.length) out.newMeds = b.newMeds;
  if (!out.reminders.length) out.reminders = b.reminders;
  out.sleepHours ??= b.sleepHours;
  out.mood ??= b.mood;
  for (const m of b.memories)
    if (!out.memories.some((x) => similarity(x.fact, m.fact) > 0.5)) out.memories = [...out.memories, m];
  return out;
}

// ── text similarity helpers (also used for memory dedupe + retrieval) ──────
const STOP = new Set(
  "a an the and or but if then so to of in on at for with from by is are was were be been it its this that these those i you he she they we my your their our me them us usually always often normally most days when after before about just really very".split(
    " ",
  ),
);
export function tokens(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => w.replace(/(ing|ed|es|s)$/, ""));
}
export function similarity(a: string, b: string) {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / Math.min(A.size, B.size);
}

// ── appointments from plain words: "dentist tomorrow 10:30am with Dr. Jake" ──
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export function parseAppointment(text: string, now = Date.now()): Extraction["appointments"][number] | null {
  const t = text.toLowerCase();
  if (!/(appointment|appt|check-?up|dentist|doctor|dr\.?\s|clinic|lab test|blood (test|work)|eye exam|visit)/.test(t)) return null;
  // questions about appointments ("when is my next appointment?") aren't new ones
  if (/^(when|what|where|do|did|is|are|which)\b/.test(t.trim()) && !/(add|put|schedule|book|remind)/.test(t)) return null;
  const base = new Date(now);
  let day: Date | null = null;
  if (/\btomorrow\b/.test(t)) day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
  else if (/\b(today|tonight|this (afternoon|evening|morning))\b/.test(t)) day = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  else {
    const wd = t.match(/\b(?:on |next |this )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
    if (wd) {
      const target = WEEKDAYS.indexOf(wd[1]);
      let add = (target - base.getDay() + 7) % 7 || 7;
      if (/next\s/.test(wd[0]) && add < 7) add += 0;
      day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + add);
    }
    const inN = t.match(/\bin (\d{1,2}) days?\b/);
    if (!day && inN) day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + +inN[1]);
    const md = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b|\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/);
    if (!day && md) {
      const mi = MONTHS.indexOf((md[1] ?? md[4]).slice(0, 3));
      const dd = +(md[2] ?? md[3]);
      day = new Date(base.getFullYear(), mi, dd);
      if (day.getTime() < base.getTime() - 86400000) day = new Date(base.getFullYear() + 1, mi, dd);
    }
  }
  if (!day) return null;
  const tm = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)/) ?? t.match(/\bat (\d{1,2}):(\d{2})\b/);
  let h = 9, mi = 0;
  if (tm) {
    h = +tm[1] % 12;
    mi = tm[2] ? +tm[2] : 0;
    if (tm[3]?.startsWith("p")) h += 12;
    if (!tm[3]) h = +tm[1];
  }
  const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, mi).getTime();
  if (at < now - 3600_000) return null;
  const who = text.match(/\b(?:with|see|seeing)\s+(dr\.?\s*[a-z][a-z'-]+|doctor\s+[a-z][a-z'-]+)/i)?.[1]?.replace(/^dr\.?\s*/i, "Dr. ").replace(/^doctor\s+/i, "Dr. ");
  const kind: Extraction["appointments"][number]["kind"] = /dentist|teeth|tooth|dental/.test(t) ? "dental" : /eye|optom/.test(t) ? "eye" : /lab|blood/.test(t) ? "lab" : /foot|podiat/.test(t) ? "foot" : /check-?up/.test(t) ? "checkup" : "doctor";
  const label = { dental: "Dentist", eye: "Eye exam", lab: "Lab test", foot: "Foot check", checkup: "Check-up", doctor: "Doctor", other: "Appointment" }[kind];
  const name = who ? who.replace(/\b([a-z])/g, (c) => c.toUpperCase()).replace(/^Dr\. /, "Dr. ") : null;
  return { title: name ? `${label} · ${name}` : label, at, kind };
}

// ── "remind me to drink water at 3pm" ──
export function parseReminder(text: string): Extraction["reminders"][number] | null {
  const m = text.match(/remind me (?:to |about )?(.{2,60}?)\s+(?:at|@|every day at|daily at)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?/i);
  if (!m) return null;
  let h = +m[2] % 24;
  const mi = m[3] ? +m[3] : 0;
  if (m[4]) h = (h % 12) + (m[4].toLowerCase().startsWith("p") ? 12 : 0);
  const what = m[1].replace(/^(to|about)\s+/i, "").trim();
  const t = what.toLowerCase();
  const kind = /water|drink|hydrat/.test(t) ? "water" : /pill|med|metformin|insulin|dose|take my/.test(t) ? "med" : /check.?in|journal/.test(t) ? "checkin" : /eat|meal|lunch|dinner|breakfast|snack/.test(t) ? "meal" : /walk|rest|sleep|stretch/.test(t) ? "rest" : "custom";
  return { title: cap(what), time: `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`, kind };
}

// ── "I started Paracetamol 500 mg twice a day" ──
export function parseNewMed(text: string): Extraction["newMeds"][number] | null {
  const m = text.match(/\b(?:i (?:just )?(?:started|am starting|'m starting|was prescribed|got prescribed|am now on|'m now on)|add (?:a |the )?(?:med(?:ication)?|medicine|pill)(?: called)?:?)\s+([a-z][a-z-]{2,30})\b(?:\s+(\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|units?|iu)))?/i);
  if (!m) return null;
  const t = text.toLowerCase();
  const times: string[] = [];
  for (const x of t.matchAll(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/g)) times.push(`${String((+x[1] % 12) + (x[3] === "pm" ? 12 : 0)).padStart(2, "0")}:${x[2] ?? "00"}`);
  if (!times.length) {
    if (/three times|3 times|thrice/.test(t)) times.push("08:00", "14:00", "20:00");
    else if (/twice|2 times|two times|morning and (?:night|evening)/.test(t)) times.push("08:00", "20:00");
    else if (/once|every (?:morning|day|night|evening)|daily|nightly|at night|before bed|at bedtime/.test(t)) times.push(/night|evening|bed/.test(t) ? "21:00" : "08:00");
  }
  if (!m[2] && !times.length) return null; // too vague to add
  return { name: cap(m[1].toLowerCase()), dose: m[2]?.replace(/\s?(mg|mcg|g|ml)/i, " $1") ?? "", times: times.length ? times : ["08:00"], withFood: /with (food|meals?)/.test(t) };
}
