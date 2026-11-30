/* Orchestrates a turn: safety → extraction (AI + regex) → memory → reply (AI or rules). */
import { db, getProfile, getSettings, patchSettings } from "./db";
import type { Appointment, Checkin, Chip, Message, ReportSection, Source } from "./types";
import { assessSafety, LOW_ALERT, type SafetyAlert } from "./safety";
import {
  regexExtract, mergeExtractions, fromModelJSON, EXTRACTION_INSTRUCTIONS, type Extraction,
} from "./extract";
import { applyExtraction, markMemoriesUsed, upsertMemory } from "./memory";
import { buildContext, KIN_PERSONA } from "./context";
import { generateText, generateJSON, analyzeImage, noDashes, NoAIError } from "./ai";
import { waitTyped } from "./typewriter";
import { normalizeVision, visionPrompt, visionToExtraction } from "./vision";
import { getActiveThread } from "./chat";
import { ruleReply, ruleBriefing } from "./rules";
import { adherence, glucoseStatsFrom } from "./stats";
import { DAY, dayKey, fmtDay, fmtTime, partOfDay } from "./time";
import { fmtGlucose, unitLabel, fromMgdl } from "./units";

export interface TurnResult {
  reply: Message;
  chips: Chip[];
  safety: SafetyAlert | null;
}

export async function sendMessage(
  text: string,
  hooks: { onPhase?: (p: "extracting" | "thinking" | "streaming") => void; onDraft?: (t: string) => void; onSteps?: (s: string[]) => void; onSafety?: (level: "low" | "urgent") => void; history?: Message["history"] } = {},
): Promise<TurnResult> {
  // what Kin is doing right now, shown live under the message
  const steps: string[] = [];
  const step = (label: string) => {
    steps.push(label);
    hooks.onSteps?.([...steps]);
  };
  const now = Date.now();
  const profile = await getProfile();
  const meds = await db.meds.filter((m) => m.active).toArray();
  const thread = await getActiveThread();
  await db.messages.add({ role: "user", text, at: now, thread, ...(hooks.history?.length ? { history: hooks.history } : {}) });

  // 1. Regex safety net first (instant), then AI extraction
  hooks.onPhase?.("extracting");
  step("Reading your message");
  const rx = regexExtract(text, profile?.units ?? "mgdl", meds, now);
  let ex: Extraction = rx;
  const looksLikeEvent = /\d|took|had|ate|drank|walk|slept|feel|forgot|missed|skipped|i (usually|always|prefer|like|love|hate|never)|my /i.test(text);
  // Skip the second model pass when the quick parser already caught everything: on-device that pass
  // can take as long as the reply itself. Keep it for anything that needs understanding (memories,
  // appointments, new meds, reminders, meals described in words).
  const caught = rx.glucose.length + rx.medications.length + (rx.waterMl ? 1 : 0) + rx.activity.length > 0;
  const needsModel = /\b(i (usually|always|prefer|like|love|hate|never|tend)|my (doctor|endo|nurse|wife|husband|partner|daughter|son|mom|dad)|appointment|visit|lab|exam|check-?up|remind|tomorrow|next (week|mon|tue|wed|thu|fri|sat|sun)|prescribed|started|ate|had (a|an|some|the)|for (breakfast|lunch|dinner))\b/i.test(text);
  if (looksLikeEvent && text.length > 6 && (!caught || needsModel)) {
    step("Picking out the details");
    const ai = await generateJSON(
      `${EXTRACTION_INSTRUCTIONS}\nNow: ${new Date(now).toLocaleString("en-US", { weekday: "long", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })} (today is ${dayKey(now)}).\nUser's units: ${profile?.units === "mmol" ? "mmol/L" : "mg/dL"}. Their meds: ${meds.map((m) => m.name).join(", ") || "none"}.`,
      `Message: """${text}"""`,
    );
    if (ai) ex = mergeExtractions(fromModelJSON(ai.data, profile?.units ?? "mgdl", meds), rx);
  }

  // 2. Hardcoded safety
  const safety = assessSafety(text, ex.glucose.map((g) => g.mgdl));

  // 3. Persist logs + memories
  const chips = await applyExtraction(ex, profile, now);
  const saved = chips.filter((c) => c.kind !== "remembered").map((c) => c.text.replace(/^Added to (calendar|meds): /, ""));
  if (saved.length) step(`Saved ${saved.slice(0, 3).join(", ")}`);
  if (chips.some((c) => c.kind === "remembered")) step("Remembered something new about you");
  if (safety) step(safety.level === "low" ? "Pulled up the steps for a low" : "Flagged this for your care team");

  // 4. Reply
  let replyText = "";
  let source: Source = "local_rules";
  let ms: number | undefined;
  const ctx = await buildContext(text);
  if (!safety && ctx.memories.length) step(`Recalling ${ctx.memories.length} things I know about you`);
  if (safety) {
    // the card (fixed first-aid steps) shows at once; Gemini adds a short personal note using memory,
    // and if it's slow the written-in-advance line is used so help is never held up
    hooks.onSafety?.(safety.level);
    const fallback =
      safety.level === "low"
        ? `${profile?.name ? profile.name.split(" ")[0] + ", l" : "L"}et's treat this low now. Follow the steps on the card, and tell me your number again in 15 minutes. I'm right here.`
        : `This needs your care team now. Please follow the steps on the card. I've logged everything so you can show them.`;
    replyText = fallback;
    // repeated lows: point them to their care team, with the visit already on the calendar if there is one
    let lowNote = "";
    if (safety.level === "low") {
      const lows = await db.logs.where("[type+at]").between(["glucose", now - 14 * DAY], ["glucose", now + 1]).filter((l) => (l.value ?? 999) < 70).count();
      if (lows >= 2) {
        const visit = await db.appointments.where("at").above(now).filter((a) => a.kind === "doctor").first();
        lowNote = `This is your ${lows === 2 ? "second" : `${lows}th`} low in two weeks, which is worth raising with your doctor${visit ? `. I'll add it to your prep for ${visit.title.split("·")[0].trim()} on ${fmtDay(visit.at)}` : ""}.`;
        replyText = `${fallback} ${lowNote}`;
        if (visit) {
          const q = "Ask about the lows I've been having";
          if (!(visit.prep ?? []).includes(q)) await db.appointments.update(visit.id!, { prep: [...(visit.prep ?? []), q] });
        }
      }
    }
    if (safety.level === "low") {
      step("Writing you a note");
      try {
        const res = await withTimeout(
          generateText({
            system: KIN_PERSONA,
            prompt: `CONTEXT:\n${ctx.text}\n\nThey just told you: "${text}". Their glucose is LOW. A card with the standard treatment steps (15 g fast carbs, recheck in 15 minutes) is already on screen. Write 2 short, calm, warm sentences: tell them to follow the card now and send you their number in 15 minutes, and if MEMORIES or recent logs suggest why (for example a skipped meal), mention it gently. No other medical advice, no doses, no lists.${lowNote ? ` Then add this, in your own words: "${lowNote}"` : ""}`,
            onChunk: (t) => {
              hooks.onPhase?.("streaming");
              hooks.onDraft?.(t);
            },
          }),
          7000,
        );
        if (res.text.trim().length > 20) {
          replyText = res.text;
          source = res.source;
          ms = res.ms;
        }
      } catch {
        /* keep the fallback line */
      }
    }
  } else {
    hooks.onPhase?.("thinking");
    step("Writing your reply");
    try {
      // nudge the model to ask when the message was ambiguous and nothing could be saved for it
      const vagueMed = /\b(took|taken|had|missed|forgot|skipped)\b.*\b(my )?(pills?|meds|medicines?|medication|dose|tablets?|shot|injection)\b/i.test(text) && !ex.medications.length && meds.length > 1;
      const bareNumber = /(^|\s)\d{2,3}(\s|$|[.,!])/.test(text) && !ex.glucose.length && !ex.waterMl && !ex.activity.length;
      const askNote = vagueMed
        ? `\n\nThey take ${meds.map((m) => m.name).join(" and ")}. Ask which one they mean before anything is logged.`
        : bareNumber
          ? "\n\nThere's a number in their message that wasn't logged. If it might be a glucose reading, ask if it is (and when it was taken)."
          : "";
      const loggedNote = chips.length
        ? `\n\nYou just saved these from their message (mention briefly, don't repeat numbers unless useful): ${chips.map((c) => `${c.kind}: ${c.text}`).join("; ")}.`
        : "";
      const res = await generateText({
        system: KIN_PERSONA,
        prompt: `CONTEXT:\n${ctx.text}${loggedNote}${askNote}\n\nUser says: "${text}"\n\nReply as Kin:`,
        onChunk: (t) => {
          hooks.onPhase?.("streaming");
          hooks.onDraft?.(t);
        },
      });
      replyText = res.text;
      source = res.source;
      ms = res.ms;
      await markMemoriesUsed(ctx.memories.slice(0, 5).map((m) => m.id!).filter(Boolean));
    } catch (e) {
      if (!(e instanceof NoAIError)) console.warn("[kin] generation failed", e);
      replyText = ruleReply(text, ctx, ex, chips);
      source = "local_rules";
      await paceReply(replyText, hooks);
    }
  }
  const reply: Message = { role: "kin", text: replyText, at: Date.now(), source, ms, chips, safety: safety?.level, thread, steps: [...steps] };
  // let the step list play out and the typing effect reach the end before the saved reply takes over
  const minShow = steps.length * 520 + 300 - (Date.now() - now);
  if (minShow > 0 && !safety) await new Promise((r) => setTimeout(r, minShow));
  if (!safety) {
    hooks.onDraft?.(noDashes(replyText));
    await waitTyped(noDashes(replyText).length);
  }
  reply.id = await db.messages.add(reply);
  return { reply, chips, safety };
}

/** A photo sent in chat: Gemini reads it, Kin saves what's clearly there and asks about anything unclear. */
export async function sendPhoto(image: { data: string; mimeType: string; thumb: string }, caption = "", hooks: { onPhase?: (p: "extracting" | "thinking" | "streaming") => void } = {}): Promise<TurnResult> {
  const now = Date.now();
  const profile = await getProfile();
  const thread = await getActiveThread();
  await db.messages.add({ role: "user", text: caption, image: image.thumb, at: now, thread });
  hooks.onPhase?.("thinking");
  let replyText: string;
  let source: Source = "local_rules";
  let chips: Chip[] = [];
  let safety: SafetyAlert | null = null;
  try {
    const r = await analyzeImage(visionPrompt(caption), { data: image.data, mimeType: image.mimeType });
    if (!r) throw new NoAIError();
    source = r.source;
    const v = normalizeVision(r.data as never);
    const ex = visionToExtraction(v, profile?.units ?? "mgdl");
    // the caption can carry its own facts too ("took this one this morning")
    if (caption.trim()) ex.medications = regexExtract(caption, profile?.units ?? "mgdl", await db.meds.filter((m) => m.active).toArray(), now).medications;
    safety = assessSafety(caption, ex.glucose.map((g) => g.mgdl));
    chips = await applyExtraction(ex, profile, now);
    replyText = [v.summary, v.question ?? (chips.length ? "Saved it for you." : "I didn't spot anything to log. What would you like me to do with it?")].filter(Boolean).join(" ");
    if (safety) replyText += safety.level === "low" ? " That reading is low: follow the steps on the card." : " That reading needs your care team: follow the steps on the card.";
  } catch (e) {
    if (!(e instanceof NoAIError)) console.warn("[kin] photo failed", e);
    replyText = navigator.onLine ? "I couldn't read that photo. Try a closer shot in good light, or just tell me what it says." : "I need a connection, or Gemini Nano on this device, to read photos. Tell me what it says and I'll log it.";
  }
  const reply: Message = { role: "kin", text: replyText, at: Date.now(), source, chips, safety: safety?.level, thread };
  reply.id = await db.messages.add(reply);
  return { reply, chips, safety };
}

/** Offline rule replies are computed instantly. Give them the same rhythm as a model reply
 *  (a short "thinking" beat, then a word-by-word stream) so the chat feels consistent.
 *  Never used for safety replies, which must appear immediately. */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function paceReply(full: string, hooks: { onPhase?: (p: "thinking" | "streaming") => void; onDraft?: (t: string) => void }) {
  if (!hooks.onDraft) return;
  const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  hooks.onPhase?.("thinking");
  await sleep(reduced ? 250 : 550 + Math.random() * 450);
  if (reduced) return;
  hooks.onPhase?.("streaming");
  const words = full.split(/(\s+)/);
  const perWord = Math.max(14, Math.min(38, 1100 / Math.max(1, words.length / 2))); // whole reply in ≈1.1 s max
  let out = "";
  for (let i = 0; i < words.length; i += 2) {
    out += words[i] + (words[i + 1] ?? "");
    hooks.onDraft(out);
    await sleep(perWord + (/[.,!?]$/.test(words[i]) ? 60 : 0));
  }
}

// ── Daily briefing (Kin speaks first) ───────────────────────────────────────
export async function getBriefing(force = false): Promise<{ text: string; source: Source }> {
  const s = await getSettings();
  const today = dayKey();
  if (!force && s.briefing?.date === today && s.briefing.part === partOfDay()) return s.briefing;
  const ctx = await buildContext("today morning briefing meds glucose appointment breakfast", { turns: 0, logsDays: 2 });
  let out: { text: string; source: Source };
  try {
    const res = await generateText({
      system: KIN_PERSONA,
      prompt: `CONTEXT:\n${ctx.text}\n\nWrite today's briefing for them in 2 or 3 short sentences: greet them, mention the single most useful thing for today (next dose, a pattern you noticed, an upcoming appointment), and one gentle encouragement. Speak first, warmly. No lists.`,
    });
    out = { text: res.text, source: res.source };
  } catch {
    out = { text: ruleBriefing(ctx), source: "local_rules" };
  }
  await patchSettings({ briefing: { date: today, part: partOfDay(), ...out } });
  return out;
}

// ── Check-in reflection ─────────────────────────────────────────────────────
export async function reflectOnCheckin(c: Checkin): Promise<{ text: string; source: Source }> {
  const ctx = await buildContext(`${c.journal} mood energy stress sleep`, { turns: 0, logsDays: 1 });
  try {
    const res = await generateText({
      system: KIN_PERSONA,
      prompt: `CONTEXT:\n${ctx.text}\n\nToday's check-in: mood ${c.mood}/5, energy ${c.energy}/5, stress ${c.stress}/5, sleep ${c.sleepHours} h. Journal: "${c.journal}".\nWrite a warm 2-sentence reflection: notice one pattern or link to what you remember, and one tiny suggestion for tomorrow. No medical advice.`,
    });
    return { text: res.text, source: res.source };
  } catch {
    const t =
      c.mood <= 2
        ? "Sounds like a heavy day. Be gentle with yourself tonight. Tomorrow, one small win is enough."
        : c.stress >= 4
          ? "Lots of stress today. A short walk or a few slow breaths before bed can help your numbers and your mood."
          : c.sleepHours < 6
            ? "Short sleep can nudge glucose up the next morning. An earlier wind-down could help tonight."
            : "Nice steady day. Keep the rhythm going tomorrow.";
    return { text: t, source: "local_rules" };
  }
}

export async function saveCheckin(c: Omit<Checkin, "id" | "reflection" | "reflectionSource">) {
  const existing = await db.checkins.where("date").equals(c.date).first();
  const id = existing?.id ?? (await db.checkins.add({ ...c }));
  if (existing) await db.checkins.update(id, { ...c });
  await db.logs.add({ type: "mood", at: c.at, value: c.mood, source: "manual" });
  if (c.sleepHours) await db.logs.add({ type: "sleep", at: c.at, value: c.sleepHours, source: "manual" });
  const r = await reflectOnCheckin({ ...c, id });
  await db.checkins.update(id, { reflection: r.text, reflectionSource: r.source });
  if (/breakfast|walk|sleep|stress/i.test(c.journal) && c.journal.length > 20) {
    const m = c.journal.match(/i (usually|always|tend to|feel \w+ when) [^.]+/i);
    if (m) await upsertMemory(m[0].replace(/^i /i, "").replace(/^./, (x) => x.toUpperCase()), "health", "checkin");
  }
  return r;
}

// ── Doctor-visit summary (deep model, cloud) ────────────────────────────────
export const REPORT_SECTIONS = ["Overview", "Glucose", "Medication adherence", "Symptoms", "Lifestyle", "Questions for the care team"];

export async function buildReportFacts(days: number) {
  const now = Date.now();
  const profile = await getProfile();
  const units = profile?.units ?? "mgdl";
  const [meds, logs, checkins, memories] = await Promise.all([
    db.meds.toArray(),
    db.logs.where("at").above(now - days * DAY).toArray(),
    db.checkins.where("at").above(now - days * DAY).toArray(),
    db.memories.toArray(),
  ]);
  const g = glucoseStatsFrom(logs, profile?.targetLow, profile?.targetHigh);
  const adh = adherence(meds.filter((m) => m.active), logs, days, now);
  const lows = logs.filter((l) => l.type === "glucose" && (l.value ?? 999) < 70);
  const highs = logs.filter((l) => l.type === "glucose" && (l.value ?? 0) > (profile?.targetHigh ?? 180));
  const byCtx = (c: string) => glucoseStatsFrom(logs.filter((l) => l.context === c), profile?.targetLow, profile?.targetHigh);
  const symptoms = logs.filter((l) => l.type === "symptom");
  const symptomCounts = new Map<string, number>();
  for (const s of symptoms) for (const w of (s.text ?? "").split(/,\s*/)) if (w) symptomCounts.set(w, (symptomCounts.get(w) ?? 0) + 1);
  const walks = logs.filter((l) => l.type === "activity");
  const sleep = logs.filter((l) => l.type === "sleep");
  const avgSleep = sleep.length ? Math.round((sleep.reduce((a, l) => a + (l.value ?? 0), 0) / sleep.length) * 10) / 10 : 0;
  const water = logs.filter((l) => l.type === "water").reduce((a, l) => a + (l.value ?? 0), 0);
  const avgMood = checkins.length ? Math.round((checkins.reduce((a, c) => a + c.mood, 0) / checkins.length) * 10) / 10 : 0;

  const facts = [
    `Patient: ${profile?.name ?? "Patient"}, ${profile?.diabetesType.replace("type", "type ")} diabetes. Period: last ${days} days (${fmtDay(now - days * DAY)} to ${fmtDay(now)}).`,
    `Meds: ${meds.filter((m) => m.active).map((m) => `${m.name} ${m.dose} at ${m.times.join(" & ")}`).join("; ") || "none recorded"}.`,
    `Glucose: ${g.count} readings, average ${fmtGlucose(g.avg, units)}, range ${fromMgdl(g.min, units)} to ${fromMgdl(g.max, units)} ${unitLabel(units)}, time in range ${g.tir}%, below ${g.below}%, above ${g.above}%.`,
    `Fasting average ${byCtx("fasting").count ? fmtGlucose(byCtx("fasting").avg, units) : "n/a"}; after-meal average ${byCtx("after_meal").count ? fmtGlucose(byCtx("after_meal").avg, units) : "n/a"}.`,
    `Lows (<70 mg/dL): ${lows.length}${lows.length ? ` on ${lows.map((l) => `${fmtDay(l.at)} ${fmtTime(l.at)} (${fromMgdl(l.value!, units)})`).join(", ")}` : ""}. Highs above target: ${highs.length}.`,
    `Adherence: ${adh.taken}/${adh.scheduled} doses taken (${adh.pct}%).`,
    `Symptoms: ${[...symptomCounts.entries()].map(([k, v]) => `${k} ×${v}`).join(", ") || "none logged"}.`,
    `Activity: ${walks.length} sessions, avg ${walks.length ? Math.round(walks.reduce((a, l) => a + (l.value ?? 0), 0) / walks.length) : 0} min. Avg sleep ${avgSleep} h. Avg water ${Math.round(water / days)} ml/day. Avg mood ${avgMood}/5 over ${checkins.length} check-ins.`,
    `Things the patient told Kin: ${memories.slice(0, 10).map((m) => m.text).join("; ")}.`,
  ];
  return { facts: facts.join("\n"), g, adh, lows, symptomCounts, walks, avgSleep, avgMood, units, profile };
}

function localReport(f: Awaited<ReturnType<typeof buildReportFacts>>, days: number): ReportSection[] {
  const u = f.units;
  return [
    { title: "Overview", body: `${f.profile?.name ?? "Patient"} logged ${f.g.count} glucose readings over ${days} days with ${f.g.tir}% time in range and ${f.adh.pct}% medication adherence.` },
    {
      title: "Glucose",
      body: `Average ${fmtGlucose(f.g.avg, u)} (range ${fromMgdl(f.g.min, u)} to ${fromMgdl(f.g.max, u)}). In range ${f.g.tir}%, below ${f.g.below}%, above ${f.g.above}%. ${f.lows.length} low reading${f.lows.length === 1 ? "" : "s"}${f.lows.length ? ": " + f.lows.map((l) => fmtDay(l.at)).join(", ") : ""}.`,
    },
    { title: "Medication adherence", body: `${f.adh.taken} of ${f.adh.scheduled} scheduled doses logged as taken (${f.adh.pct}%).` },
    { title: "Symptoms", body: [...f.symptomCounts.entries()].map(([k, v]) => `${k} (${v}×)`).join(", ") || "No symptoms logged." },
    { title: "Lifestyle", body: `${f.walks.length} activity sessions. Average sleep ${f.avgSleep} h. Average mood ${f.avgMood || "n/a"}/5.` },
    {
      title: "Questions for the care team",
      body: [
        f.lows.length ? "• What should I do differently on mornings I can't eat breakfast?" : "",
        f.g.above > 25 ? "• Are my after-meal numbers something to work on?" : "",
        f.adh.pct < 90 ? "• Any tips for remembering doses on busy days?" : "",
        "• Is my current activity level enough?",
        "• When should I next check my A1C?",
      ]
        .filter(Boolean)
        .join("\n"),
    },
  ];
}

/** Parse markdown "## Title" sections progressively */
export function parseSections(md: string): ReportSection[] {
  const out: ReportSection[] = [];
  const re = /^#{1,3}\s*(.+)$/gm;
  const heads = [...md.matchAll(re)];
  heads.forEach((h, i) => {
    const start = h.index! + h[0].length;
    const end = i + 1 < heads.length ? heads[i + 1].index! : md.length;
    out.push({ title: h[1].replace(/[*#]/g, "").trim(), body: md.slice(start, end).trim() });
  });
  return out;
}

export async function generateDoctorSummary(days: number, onSections: (s: ReportSection[], source?: Source) => void) {
  const facts = await buildReportFacts(days);
  const prompt = `Facts (computed from the patient's own logs; use only these):\n${facts.facts}\n\nWrite a concise doctor-visit summary in markdown with exactly these sections as "## " headings: ${REPORT_SECTIONS.join(", ")}. Plain, clinical but friendly language. Bullets are fine. No diagnosis or dosing advice. Max 260 words.`;
  const system = "You prepare clear, factual pre-visit summaries for a diabetes care team from patient-logged data. Never invent numbers. Never give medical advice.";
  let short = false;
  let source: Source = "local_rules";
  let sections: ReportSection[] = [];
  try {
    // Hard cap: a slow or stuck deep model must never leave the button spinning.
    let streamed = "";
    const res = await withTimeout(
      generateText({ system, prompt, kind: "deep", onChunk: (t) => { streamed = t; onSections(parseSections(t), "in_cloud"); } }),
      45_000,
    ).catch((e) => {
      // timed out mid-stream: keep what arrived if it's a usable summary
      if (parseSections(streamed).length >= 4) return { text: streamed, source: "in_cloud" as Source, ms: 45_000 };
      throw e;
    });
    sections = parseSections(res.text);
    source = res.source;
    short = res.source === "on_device";
  } catch {
    try {
      const res = await withTimeout(generateText({
        system,
        prompt: prompt.replace("Max 260 words", "Max 140 words, keep it short"),
        kind: "everyday",
        onChunk: (t) => onSections(parseSections(t), "on_device"),
      }), 25_000);
      sections = parseSections(res.text);
      source = res.source;
      short = true;
    } catch {
      sections = [];
      const all = localReport(facts, days);
      for (let i = 0; i < all.length; i++) {
        sections = all.slice(0, i + 1);
        onSections(sections, "local_rules");
        await new Promise((r) => setTimeout(r, 260));
      }
      source = "local_rules";
    }
  }
  if (sections.length < 3) sections = localReport(facts, days);
  onSections(sections, source);
  const id = await db.reports.add({ createdAt: Date.now(), rangeDays: days, sections, source, short });
  return { id, sections, source, short };
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timed out")), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

// ── Appointment prep ────────────────────────────────────────────────────────
export async function prepAppointment(a: Appointment): Promise<{ text: string; source: Source }> {
  const ctx = await buildContext(`${a.title} ${a.notes ?? ""} questions doctor visit`, { turns: 0, logsDays: 7 });
  try {
    const res = await generateText({
      system: KIN_PERSONA,
      prompt: `CONTEXT:\n${ctx.text}\n\nThey have "${a.title}" on ${fmtDay(a.at)} at ${fmtTime(a.at)}. Their notes: ${(a.prep ?? []).join("; ") || "none"}.\nWrite: one line of what to bring, then 3 to 5 short questions they might ask, based on their real data and memories. Use "• " bullets. No medical advice.`,
    });
    return res;
  } catch {
    const qs = [
      ...(a.prep ?? []),
      ctx.stats7.below > 0 ? "I had some lows. What should I change on those days?" : "",
      ctx.stats7.above > 20 ? "Are my after-meal numbers okay?" : "",
      "Is my current medication still right for me?",
    ].filter(Boolean);
    return {
      text: `Bring: your meter or phone, your med list, and this app's doctor summary.\n${qs.map((q) => "• " + q).join("\n")}`,
      source: "local_rules",
    };
  }
}

// ── Proactive: Kin speaks first in chat once per day when something matters ──
let proactiveRun: Promise<Message | null> | null = null;
export function maybeProactive(): Promise<Message | null> {
  proactiveRun ??= runProactive().finally(() => setTimeout(() => (proactiveRun = null), 5000));
  return proactiveRun;
}
async function runProactive(): Promise<Message | null> {
  const today = dayKey();
  const already = await db.messages.filter((m) => !!m.proactive && dayKey(m.at) === today).count();
  if (already) return null;
  const b = await getBriefing();
  const m: Message = { role: "kin", text: b.text, at: Date.now(), source: b.source, proactive: true, thread: await getActiveThread() };
  m.id = await db.messages.add(m);
  return m;
}

export { LOW_ALERT };
