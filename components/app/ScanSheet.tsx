/* Scan: snap a prescription, pill bottle, glucose meter, meal or appointment card and Gemini reads it
 * (multimodal through Firebase AI Logic). Nothing is saved until you confirm each item. */
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarPlus, Camera, Check, Droplet, ImageUp, Pill, RotateCcw, Utensils } from "lucide-react";
import { analyzeImage } from "@/lib/ai";
import { getProfile } from "@/lib/db";
import { emptyExtraction, type Extraction } from "@/lib/extract";
import { applyExtraction } from "@/lib/memory";
import { kinReact } from "@/lib/kinBus";
import { runJob, useJob } from "@/lib/jobs";
import { fmtDay, fmtTime } from "@/lib/time";
import { toMgdl } from "@/lib/units";
import type { Source } from "@/lib/types";
import { Sheet } from "./Sheet";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { cn } from "@/lib/cn";

interface ScanResult {
  kind: string;
  summary: string;
  meds: { name: string; dose: string; times: string[]; with_food?: boolean }[];
  glucose: { value: number; unit: string } | null;
  meal: { description: string; carbs_g?: number } | null;
  appointment: { title: string; date: string; time: string } | null;
}

const PROMPT = `You help a person with diabetes log things from a photo. Look at the image and answer with JSON only:
{"kind": "prescription" | "medicine" | "glucose_meter" | "meal" | "appointment" | "other",
 "summary": one short sentence saying what the photo shows, e.g. "A prescription label for Atorvastatin 20 mg, once daily at bedtime." Never say you logged, saved or added anything: the person confirms that,
 "meds": [{"name": "Metformin", "dose": "500 mg", "times": ["08:00","20:00"], "with_food": true}],
 "glucose": {"value": 142, "unit": "mg/dL"} or null,
 "meal": {"description": "Oatmeal with berries", "carbs_g": 45} or null,
 "appointment": {"title": "Dentist · Dr. Jake", "date": "YYYY-MM-DD", "time": "HH:MM"} or null}
Rules: only include what is clearly visible. For prescriptions and medicine labels: "name" is only the drug name (e.g. "Atorvastatin", no strength or form), "dose" is the strength as printed (e.g. "20 mg"), and turn the directions into 24h times ("twice daily" = 08:00 and 20:00, "once daily" = 08:00, "at bedtime" = 21:00). Never invent or change a dose. For a meter, read the big number on the screen. For a meal, a short description and a rough carbohydrate estimate in grams. Use empty arrays and nulls when something isn't there. Today is ${new Date().toDateString()}.`;

/** "ATORVASTATIN 20 MG TABLET" + "1 tablet" → name "Atorvastatin", dose "20 mg" */
function cleanMed(m: ScanResult["meds"][number]) {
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
  return { ...m, name: name || raw, dose };
}

/** Downscale to keep the request small and fast. */
async function toJpeg(file: File): Promise<{ data: string; mimeType: string; url: string }> {
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = url;
  });
  const max = 1280;
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const data = c.toDataURL("image/jpeg", 0.85).split(",")[1];
  return { data, mimeType: "image/jpeg", url };
}

export function ScanSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Set<string>>(new Set());
  const job = useJob<{ result: ScanResult; source: Source }>("scan");
  const reading = job?.status === "running";
  const result = job?.status === "done" ? job.result : null;

  const pick = async (f?: File | null) => {
    if (!f) return;
    setError("");
    setDone(new Set());
    const img = await toJpeg(f);
    setPreview(img.url);
    try {
      await runJob("scan", async () => {
        const r = await analyzeImage(PROMPT, { data: img.data, mimeType: img.mimeType });
        if (!r) throw new Error("no model");
        const d = r.data as Partial<ScanResult>;
        return {
          result: { kind: d.kind ?? "other", summary: d.summary ?? "", meds: d.meds ?? [], glucose: d.glucose ?? null, meal: d.meal ?? null, appointment: d.appointment ?? null },
          source: r.source,
        };
      });
    } catch {
      setError(navigator.onLine ? "Kin couldn't read that photo. Try a clearer, closer shot in good light." : "Reading photos offline needs Gemini Nano on this device.");
    }
  };

  const confirm = async (key: string, ex: Partial<Extraction>, toast: string) => {
    const profile = await getProfile();
    await applyExtraction({ ...emptyExtraction(), ...ex }, profile);
    setDone((d) => new Set(d).add(key));
    kinReact("success", toast);
  };

  const reset = () => {
    setPreview(null);
    setError("");
    setDone(new Set());
    if (fileRef.current) fileRef.current.value = "";
  };

  const r = result?.result;
  const items: { key: string; icon: React.ReactNode; tone: string; title: string; sub: string; action: string; run: () => void }[] = [];
  if (r) {
    r.meds.map(cleanMed).forEach((m, i) => {
      const times = (m.times?.length ? m.times : ["08:00"]).map((t) => t.padStart(5, "0"));
      items.push({
        key: `med${i}`, icon: <Pill size={17} />, tone: "bg-orange",
        title: `${m.name}${m.dose ? " " + m.dose : ""}`,
        sub: `${times.map((t) => fmtTime(new Date(`2000-01-01T${t}`).getTime())).join(" & ")}${m.with_food ? " · with food" : ""}`,
        action: "Add to meds",
        run: () => confirm(`med${i}`, { newMeds: [{ name: m.name, dose: m.dose ?? "", times, withFood: !!m.with_food }] }, `${m.name} added`),
      });
    });
    if (r.glucose?.value) {
      const mg = toMgdl(r.glucose.value, /mmol/i.test(r.glucose.unit) ? "mmol" : "mgdl");
      items.push({
        key: "g", icon: <Droplet size={17} />, tone: "bg-blue", title: `${r.glucose.value} ${r.glucose.unit}`, sub: "Glucose reading", action: "Log reading",
        run: () => confirm("g", { glucose: [{ mgdl: mg, context: "random" }] }, `${r.glucose!.value} logged`),
      });
    }
    if (r.meal?.description)
      items.push({
        key: "meal", icon: <Utensils size={17} />, tone: "bg-green", title: r.meal.description, sub: r.meal.carbs_g ? `About ${Math.round(r.meal.carbs_g)} g carbs (estimate)` : "Meal", action: "Log meal",
        run: () => confirm("meal", { meals: [{ description: r.meal!.description + (r.meal!.carbs_g ? ` (~${Math.round(r.meal!.carbs_g)} g carbs)` : "") }] }, "Meal logged"),
      });
    if (r.appointment?.date) {
      const [y, mo, d] = r.appointment.date.split("-").map(Number);
      const [h, mi] = (r.appointment.time || "09:00").split(":").map(Number);
      const at = new Date(y, mo - 1, d, h || 9, mi || 0).getTime();
      if (isFinite(at))
        items.push({
          key: "appt", icon: <CalendarPlus size={17} />, tone: "bg-purple-ink", title: r.appointment.title, sub: `${fmtDay(at)} · ${fmtTime(at)}`, action: "Add to calendar",
          run: () => confirm("appt", { appointments: [{ title: r.appointment!.title, at, kind: /dent/i.test(r.appointment!.title) ? "dental" : /eye/i.test(r.appointment!.title) ? "eye" : /lab|blood/i.test(r.appointment!.title) ? "lab" : "doctor" }] }, "Added to calendar"),
        });
    }
  }

  return (
    <Sheet open={open} onClose={() => { onClose(); }} title="Scan with Kin">
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {!preview ? (
        <div className="space-y-4">
          <button
            onClick={() => fileRef.current?.click()}
            className="press flex w-full flex-col items-center gap-3 rounded-[24px] border-2 border-dashed border-line bg-bg-soft px-6 py-9 text-center transition-colors hover:border-blue/50 hover:bg-[#f2f8ff]"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-btn text-white"><Camera size={24} /></span>
            <span className="font-display text-[18px] font-semibold">Take or choose a photo</span>
            <span className="max-w-[300px] text-[14px] text-ink-soft">Gemini reads it and Kin offers to log it. Nothing is saved until you confirm.</span>
          </button>
          <div className="grid grid-cols-2 gap-2 text-[13.5px]">
            {[
              [<Pill key="p" size={15} />, "Prescription or pill bottle", "adds your meds and times"],
              [<Droplet key="d" size={15} />, "Glucose meter", "logs the reading"],
              [<Utensils key="u" size={15} />, "Your meal", "logs it with a carb estimate"],
              [<CalendarPlus key="c" size={15} />, "Appointment card", "adds it to your calendar"],
            ].map(([icon, t, s], i) => (
              <div key={i} className="rounded-[16px] bg-bg-soft px-3 py-2.5">
                <p className="flex items-center gap-1.5 font-semibold">{icon}{t as string}</p>
                <p className="text-[12.5px] text-ink-soft">{s as string}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-[22px] bg-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Your photo" className={cn("max-h-[280px] w-full object-contain transition-opacity", reading && "opacity-80")} />
            {reading && (
              <motion.div
                className="pointer-events-none absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-[#7ec4ff]/60 to-transparent"
                initial={{ top: "-20%" }}
                animate={{ top: ["-20%", "100%"] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
              />
            )}
          </div>
          {reading && <p className="shimmer text-center text-[15px] font-medium text-ink-soft">Gemini is reading your photo…</p>}
          {error && <p className="rounded-[16px] bg-[#fff1e6] px-4 py-3 text-[14px] text-orange-ink">{error}</p>}
          {r && (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[15.5px] leading-snug">{r.summary || "Here's what Kin found."}</p>
                {result && <SourceBadge source={result.source} />}
              </div>
              <AnimatePresence initial>
                {items.length ? (
                  items.map((it, i) => (
                    <motion.div
                      key={it.key}
                      initial={{ y: 14, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ type: "spring", damping: 24, stiffness: 380, delay: i * 0.06 }}
                      className="flex items-center gap-3 rounded-[18px] bg-bg-soft px-3.5 py-3"
                    >
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white", it.tone)}>{it.icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{it.title}</p>
                        <p className="truncate text-[12.5px] text-ink-soft">{it.sub}</p>
                      </div>
                      {done.has(it.key) ? (
                        <span className="flex h-9 items-center gap-1 rounded-full bg-[#e6f6ec] px-3 text-[13px] font-semibold text-green-ink"><Check size={15} /> Done</span>
                      ) : (
                        <button onClick={it.run} className="press h-9 shrink-0 rounded-full bg-btn px-3.5 text-[13px] font-semibold text-white">{it.action}</button>
                      )}
                    </motion.div>
                  ))
                ) : (
                  <p className="text-[14px] text-ink-soft">Nothing to log in this one. Try a prescription label, a meter screen or a meal.</p>
                )}
              </AnimatePresence>
            </div>
          )}
          {!reading && (
            <div className="flex gap-2">
              <button onClick={() => { reset(); setTimeout(() => fileRef.current?.click(), 50); }} className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-btn-soft text-[14px] font-semibold">
                <ImageUp size={16} /> Scan another
              </button>
              <button onClick={reset} className="press flex h-11 w-11 items-center justify-center rounded-full bg-btn-soft" aria-label="Start over"><RotateCcw size={16} /></button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
