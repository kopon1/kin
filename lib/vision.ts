/* Reading photos: shared by the Scan sheet and photos sent in chat. */
import type { Extraction } from "./extract";
import { emptyExtraction } from "./extract";
import { toMgdl } from "./units";
import type { Units } from "./types";

export interface VisionResult {
  kind: string;
  summary: string;
  meds: { name: string; dose: string; times: string[]; with_food?: boolean }[];
  glucose: { value: number; unit: string } | null;
  meal: { description: string; carbs_g?: number } | null;
  water_ml: number | null;
  appointment: { title: string; date: string; time: string } | null;
  /** set when something important is unclear: Kin asks instead of guessing */
  question: string | null;
}

export const visionPrompt = (caption = "") => `You help a person with diabetes log things from a photo.${caption ? ` They wrote: """${caption}""".` : ""} Look at the image and answer with JSON only:
{"kind": "prescription" | "medicine" | "glucose_meter" | "meal" | "drink" | "appointment" | "other",
 "summary": one short friendly sentence saying what the photo shows, e.g. "A prescription label for Metformin 500 mg, twice daily with meals." Never say you logged, saved or added anything,
 "meds": [{"name": "Metformin", "dose": "500 mg", "times": ["08:00","20:00"], "with_food": true}],
 "glucose": {"value": 142, "unit": "mg/dL"} or null,
 "meal": {"description": "Oatmeal with berries", "carbs_g": 45} or null,
 "water_ml": 500 or null (water, tea or another unsweetened drink: estimate the amount from the bottle or glass size, e.g. a standard bottle is 500, a glass 250),
 "appointment": {"title": "Eye exam · Dr. Lee", "date": "YYYY-MM-DD", "time": "HH:MM"} or null,
 "question": null, or ONE short question if something you need is unclear (blurry dose, can't tell the time, is this their medicine?). When you ask, leave the unclear item out.}
Rules: only include what is clearly visible. For prescriptions and medicine labels: "name" is only the drug name (no strength or form), "dose" is the strength as printed, and turn the directions into 24h times ("twice daily" = 08:00 and 20:00, "once daily" = 08:00, "at bedtime" = 21:00). Never invent or change a dose. For a meter, read the big number on the screen. For a meal, a short description and a rough carbohydrate estimate in grams. Use empty arrays and nulls when something isn't there. Today is ${new Date().toDateString()}.`;

export function normalizeVision(d: Partial<VisionResult>): VisionResult {
  return {
    kind: d.kind ?? "other",
    summary: d.summary ?? "",
    meds: (d.meds ?? []).map(cleanMed),
    glucose: d.glucose?.value ? d.glucose : null,
    meal: d.meal?.description ? d.meal : null,
    water_ml: Number(d.water_ml) > 0 ? Math.min(3000, Math.round(Number(d.water_ml))) : null,
    appointment: d.appointment?.title && d.appointment.date ? d.appointment : null,
    question: typeof d.question === "string" && d.question.trim() ? d.question.trim() : null,
  };
}

/** "ATORVASTATIN 20 MG TABLET" + "1 tablet" → name "Atorvastatin", dose "20 mg" */
export function cleanMed(m: VisionResult["meds"][number]) {
  const raw = String(m.name ?? "");
  const strength = raw.match(/\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|units?|iu)\b/i)?.[0];
  const name = raw
    .replace(/\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|units?|iu)\b/gi, "")
    .replace(/\b(tablets?|tabs?|capsules?|caps?|oral|solution|er|xr|sr|hcl|extended[- ]release)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
  const dose = /\d\s?(mg|mcg|g|ml|unit|iu)/i.test(m.dose ?? "") ? m.dose : strength?.replace(/\s?(mg|mcg|g|ml)/i, " $1").toLowerCase() ?? m.dose ?? "";
  const times = (m.times?.length ? m.times : ["08:00"]).map((t) => t.padStart(5, "0"));
  return { ...m, name: name || raw, dose, times };
}

export function apptKind(title: string): Extraction["appointments"][number]["kind"] {
  return /eye|retina|optom/i.test(title) ? "eye" : /foot|podiat/i.test(title) ? "foot" : /lab|blood|a1c/i.test(title) ? "lab" : "doctor";
}

/** Everything the photo clearly shows, as an extraction the normal logging path can save. */
export function visionToExtraction(r: VisionResult, units: Units): Extraction {
  const ex = emptyExtraction();
  ex.newMeds = r.meds.map((m) => ({ name: m.name, dose: m.dose ?? "", times: m.times, withFood: !!m.with_food }));
  if (r.glucose) ex.glucose = [{ mgdl: toMgdl(r.glucose.value, /mmol/i.test(r.glucose.unit) ? "mmol" : units), context: "random" }];
  if (r.meal) ex.meals = [{ description: r.meal.carbs_g ? `${r.meal.description} (~${r.meal.carbs_g} g carbs)` : r.meal.description }];
  if (r.water_ml) ex.waterMl = r.water_ml;
  if (r.appointment) {
    const at = new Date(`${r.appointment.date}T${(r.appointment.time || "09:00").padStart(5, "0")}`).getTime();
    if (isFinite(at)) ex.appointments = [{ title: r.appointment.title, at, kind: apptKind(r.appointment.title) }];
  }
  return ex;
}

/** Downscale to keep the request small and fast; also returns a small thumbnail for the chat bubble. */
export async function toJpeg(file: File): Promise<{ data: string; mimeType: string; url: string; thumb: string }> {
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = url;
  });
  const draw = (max: number, q: number) => {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", q);
  };
  return { data: draw(1280, 0.85).split(",")[1], mimeType: "image/jpeg", url, thumb: draw(360, 0.7) };
}
