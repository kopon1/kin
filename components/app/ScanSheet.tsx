/* Scan: snap a prescription, pill bottle, glucose meter, meal or appointment card and Gemini reads it
 * (multimodal through Firebase AI Logic). Nothing is saved until you confirm each item. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarPlus, Camera, Check, Droplet, GlassWater, ImageUp, Pill, RotateCcw, Utensils } from "lucide-react";
import { analyzeImage } from "@/lib/ai";
import { getProfile } from "@/lib/db";
import { emptyExtraction, type Extraction } from "@/lib/extract";
import { applyExtraction } from "@/lib/memory";
import { kinReact } from "@/lib/kinBus";
import { runJob, useJob } from "@/lib/jobs";
import { fmtDay, fmtTime } from "@/lib/time";
import { toMgdl } from "@/lib/units";
import type { Source } from "@/lib/types";
import { apptKind, normalizeVision, toJpeg, visionPrompt, type VisionResult } from "@/lib/vision";
import { Sheet } from "./Sheet";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { cn } from "@/lib/cn";

type ScanResult = VisionResult;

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
        const r = await analyzeImage(visionPrompt(), { data: img.data, mimeType: img.mimeType });
        if (!r) throw new Error("no model");
        const d = r.data as Partial<ScanResult>;
        return {
          result: normalizeVision(d),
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
    r.meds.forEach((m, i) => {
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
    if (r.water_ml)
      items.push({
        key: "water", icon: <GlassWater size={17} />, tone: "bg-blue", title: `Water ${r.water_ml} ml`, sub: "Counts toward today's goal", action: "Log water",
        run: () => confirm("water", { waterMl: r.water_ml! }, `${r.water_ml} ml logged`),
      });
    if (r.appointment?.date) {
      const [y, mo, d] = r.appointment.date.split("-").map(Number);
      const [h, mi] = (r.appointment.time || "09:00").split(":").map(Number);
      const at = new Date(y, mo - 1, d, h || 9, mi || 0).getTime();
      if (isFinite(at))
        items.push({
          key: "appt", icon: <CalendarPlus size={17} />, tone: "bg-purple-ink", title: r.appointment.title, sub: `${fmtDay(at)} · ${fmtTime(at)}`, action: "Add to calendar",
          run: () => confirm("appt", { appointments: [{ title: r.appointment!.title, at, kind: apptKind(r.appointment!.title) }] }, "Added to calendar"),
        });
    }
  }

  // paste a photo straight in while the sheet is open
  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/"));
      if (f) {
        e.preventDefault();
        pick(f);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
     
  }, [open]);
  const [over, setOver] = useState(false);
  const dropProps = {
    onDragOver: (e: React.DragEvent) => {
      if ([...e.dataTransfer.items].some((i) => i.type.startsWith("image/"))) {
        e.preventDefault();
        setOver(true);
      }
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setOver(false);
      pick([...e.dataTransfer.files].find((f) => f.type.startsWith("image/")));
    },
  };

  return (
    <Sheet open={open} onClose={() => { onClose(); }} title="Scan with Kin">
      <div {...dropProps} className={cn("rounded-[24px] transition-colors", over && "bg-[#f2f8ff] ring-2 ring-blue/50")}>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      {!preview ? (
        <div className="space-y-4">
          <button
            onClick={() => fileRef.current?.click()}
            className="press flex w-full flex-col items-center gap-3 rounded-[24px] border-2 border-dashed border-line bg-bg-soft px-6 py-9 text-center transition-colors hover:border-blue/50 hover:bg-[#f2f8ff]"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-btn text-white"><Camera size={24} /></span>
            <span className="font-display text-[18px] font-semibold">{over ? "Drop it here" : "Take, choose or drop a photo"}</span>
            <span className="max-w-[300px] text-[14px] text-ink-soft">Drag a photo here or paste one. Gemini reads it and Kin offers to log it. Nothing is saved until you confirm.</span>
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
                <div>
                  <p className="text-[15.5px] leading-snug">{r.summary || "Here's what Kin found."}</p>
                  {r.question && <p className="mt-2 rounded-[14px] bg-[#fff6e0] px-3 py-2 text-[14px]">{r.question} <span className="text-ink-soft">Tell Kin in chat, or retake a clearer photo.</span></p>}
                </div>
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
      </div>
    </Sheet>
  );
}
