import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import { Check, Flame, Pencil, Pill, Plus, Trash2, Camera } from "lucide-react";
import { db } from "@/lib/db";
import { useMeds, useNow } from "@/lib/hooks";
import { adherence, doseSlotsFor, streak, type DoseSlot } from "@/lib/stats";
import { DAY, dayKey, fmtHHMM, fmtTime } from "@/lib/time";
import type { Med, Nudge } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Field, Input } from "@/components/ui/Field";
import { IconCircle } from "@/components/ui/IconCircle";
import { ScreenHeader } from "../ScreenHeader";
import { ScanSheet } from "../ScanSheet";
import { Sheet } from "../Sheet";
import { EmptyState } from "../EmptyState";
import { markDose, undoDose } from "../actions";
import { cn } from "@/lib/cn";

export function Meds() {
  const [scanning, setScanning] = useState(false);
  const now = useNow();
  const meds = useMeds();
  const logs = useLiveQuery(() => db.logs.where("[type+at]").between(["medication", Date.now() - 60 * DAY], ["medication", Infinity]).toArray(), [], []);
  const nudges = useLiveQuery(() => db.nudges.where("firedAt").above(Date.now() - DAY).toArray(), [], [] as Nudge[]);
  const [edit, setEdit] = useState<Partial<Med> | null>(null);

  const slots = doseSlotsFor(now, meds, logs, now);
  const adh = adherence(meds, logs, 7, now);
  const st = streak(meds, logs, now);

  return (
    <div className="pb-8">
      <ScreenHeader
        title="Meds"
        right={
          <div className="flex gap-2">
            <Button size="sm" variant="soft" icon={<Camera size={16} />} onClick={() => setScanning(true)}>Scan label</Button>
            <Button size="sm" icon={<Plus size={16} />} onClick={() => setEdit({ name: "", dose: "", times: ["08:00"], withFood: false })}>Add</Button>
          </div>
        }
      />
      <div className="space-y-4 px-4">
        {meds.length === 0 ? (
          <EmptyState title="No meds yet" body="Add your medications and I'll remind you at the right time, and skip reminders when you've already taken them." action={<Button onClick={() => setEdit({ name: "", dose: "", times: ["08:00"] })}>Add a medication</Button>} />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[28px] bg-bg-soft p-4">
                <IconCircle tone="orange" size={32}><Flame size={16} /></IconCircle>
                <p className="mt-3 font-display text-[28px] leading-none font-semibold">{st} <span className="text-[14px] font-medium text-ink-soft">day{st === 1 ? "" : "s"}</span></p>
                <p className="mt-1 text-[13px] text-ink-soft">Perfect-dose streak</p>
              </div>
              <div className="rounded-[28px] bg-bg-soft p-4">
                <p className="text-[13px] font-medium text-ink-soft">This week</p>
                <p className="font-display text-[28px] leading-tight font-semibold">{adh.pct}%</p>
                <div className="mt-2 flex h-12 items-end gap-1.5" aria-label="Doses taken per day, last 7 days">
                  {adh.perDay.map((d, i) => {
                    const pct = d.scheduled ? d.taken / d.scheduled : 0;
                    return (
                      <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                        <motion.div
                          className={cn("w-full rounded-full", pct === 1 ? "bg-green" : pct > 0 ? "bg-butter" : "bg-line")}
                          initial={{ height: 4 }}
                          animate={{ height: Math.max(4, pct * 36) }}
                          transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1], delay: i * 0.04 }}
                          title={`${d.date}: ${d.taken}/${d.scheduled}`}
                        />
                        <span className="text-[9.5px] text-ink-soft">{new Date(d.date + "T12:00").toLocaleDateString([], { weekday: "narrow" })}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <section aria-label="Today's doses">
              <h2 className="mb-2 px-1 font-display text-[18px] font-semibold">Today</h2>
              <div className="space-y-3">
                {slots.map((s) => (
                  <DoseTimeline key={`${s.med.id}-${s.time}`} slot={s} nudge={nudges.find((n) => n.key === `med|${s.med.id}|${dayKey(now)}|${s.time}`)} />
                ))}
              </div>
            </section>

            <section aria-label="Your medications">
              <h2 className="mb-2 px-1 font-display text-[18px] font-semibold">Your medications</h2>
              <ul className="space-y-2">
                {meds.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 rounded-[22px] px-4 py-3 ring-1 ring-line">
                    <IconCircle tone="butter" size={38}><Pill size={18} /></IconCircle>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{m.name} <span className="text-ink-soft">{m.dose}</span></p>
                      <p className="text-[13px] text-ink-soft">{m.times.map(fmtHHMM).join(" · ")}{m.withFood ? " · with food" : ""}</p>
                    </div>
                    <button onClick={() => setEdit(m)} aria-label={`Edit ${m.name}`} className="press flex h-9 w-9 items-center justify-center rounded-full hover:bg-btn-soft"><Pencil size={16} /></button>
                  </li>
                ))}
              </ul>
              <p className="mt-3 px-1 text-[12px] text-ink-soft">Kin never changes doses. Questions about your medication go to your care team.</p>
            </section>
          </>
        )}
      </div>
      <MedEditor value={edit} onClose={() => setEdit(null)} />
      <ScanSheet open={scanning} onClose={() => setScanning(false)} />
    </div>
  );
}

function DoseTimeline({ slot, nudge }: { slot: DoseSlot; nudge?: Nudge }) {
  const taken = slot.status === "taken";
  const steps = [
    { label: "Scheduled", time: fmtTime(slot.scheduledAt), done: true },
    { label: "Reminder sent", time: nudge ? fmtTime(nudge.firedAt) : taken ? "not needed" : "", done: !!nudge || taken },
    {
      label: slot.status === "skipped" ? "Skipped" : slot.status === "missed" ? "Missed" : "Taken",
      time: slot.log ? fmtTime(slot.log.at) : "",
      done: taken || slot.status === "skipped",
      bad: slot.status === "missed" || slot.status === "skipped",
    },
  ];
  return (
    <div className="rounded-[24px] bg-bg-soft p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium">{slot.med.name} <span className="text-ink-soft">· {fmtTime(slot.scheduledAt)}</span></p>
        {taken ? (
          <Button size="sm" variant="ghost" onClick={() => undoDose(slot)}>Undo</Button>
        ) : (
          <div className="flex gap-1.5">
            <Button size="sm" variant="soft" onClick={() => markDose(slot, "skipped")}>Skip</Button>
            <Button size="sm" onClick={() => markDose(slot, "taken")} icon={<Check size={15} />}>Taken</Button>
          </div>
        )}
      </div>
      <ol className="relative rounded-[18px] bg-white px-3 py-1">
        {steps.map((st, i) => (
          <li key={st.label} className={cn("relative flex items-center gap-3 py-2", i < steps.length - 1 && "border-b border-line")}>
            {i < steps.length - 1 && (
              <span className={cn("absolute top-[26px] left-[8px] h-[calc(100%-6px)] w-[2px]", steps[i + 1].done ? "bg-blue" : "bg-line")} aria-hidden />
            )}
            <motion.span
              className={cn(
                "relative z-10 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2",
                st.done ? (st.bad ? "border-orange bg-orange" : "border-blue bg-blue") : "border-line bg-white",
              )}
              initial={false}
              animate={{ scale: st.done ? [0.6, 1.15, 1] : 1 }}
              transition={{ duration: 0.4 }}
            >
              {st.done && <Check size={11} strokeWidth={4} className="text-white" />}
            </motion.span>
            <span className={cn("flex-1 text-[14px] font-medium", st.done ? (st.bad ? "text-orange-ink" : "text-blue-ink") : "text-ink-soft")}>{st.label}</span>
            <span className="text-[12.5px] text-ink-soft">{st.time}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function MedEditor({ value, onClose }: { value: Partial<Med> | null; onClose: () => void }) {
  const [draft, setDraft] = useState<Partial<Med>>({});
  const [lastId, setLastId] = useState<unknown>(undefined);
  if (value && value !== lastId) {
    setLastId(value);
    setDraft({ ...value, times: [...(value.times ?? ["08:00"])] });
  }
  const save = async () => {
    if (!draft.name?.trim()) return;
    const times = [...(draft.times ?? [])].filter(Boolean).sort();
    if (draft.id) {
      await db.meds.update(draft.id, { name: draft.name.trim(), dose: draft.dose ?? "", times, withFood: !!draft.withFood });
      await db.reminders.where("medId").equals(draft.id).delete();
      for (const t of times) await db.reminders.add({ kind: "med", title: draft.name.trim(), time: t, medId: draft.id, enabled: true });
    } else {
      const id = await db.meds.add({ name: draft.name.trim(), dose: draft.dose ?? "", times, withFood: !!draft.withFood, active: true, createdAt: Date.now() });
      for (const t of times) await db.reminders.add({ kind: "med", title: draft.name.trim(), time: t, medId: id, enabled: true });
    }
    onClose();
  };
  return (
    <Sheet open={!!value} onClose={onClose} title={draft.id ? "Edit medication" : "Add medication"}>
      <div className="space-y-4">
        <Field label="Name">{(id) => <Input id={id} value={draft.name ?? ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Metformin" />}</Field>
        <Field label="Dose">{(id) => <Input id={id} value={draft.dose ?? ""} onChange={(e) => setDraft({ ...draft, dose: e.target.value })} placeholder="500 mg" />}</Field>
        <div>
          <p className="mb-2 text-[14px] font-medium">Times</p>
          <div className="flex flex-wrap items-center gap-2">
            {(draft.times ?? []).map((t, i) => (
              <span key={i} className="flex items-center gap-1 rounded-full bg-bg-soft pr-1">
                <input type="time" aria-label={`Time ${i + 1}`} value={t} onChange={(e) => setDraft({ ...draft, times: draft.times!.map((x, j) => (j === i ? e.target.value : x)) })} className="h-10 rounded-full bg-transparent px-3 text-[15px]" />
                <button aria-label="Remove time" onClick={() => setDraft({ ...draft, times: draft.times!.filter((_, j) => j !== i) })} className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white"><Trash2 size={13} /></button>
              </span>
            ))}
            <Chip icon={<Plus size={14} />} onClick={() => setDraft({ ...draft, times: [...(draft.times ?? []), "12:00"] })}>Time</Chip>
          </div>
        </div>
        <label className="flex items-center gap-3 text-[15px]">
          <input type="checkbox" checked={!!draft.withFood} onChange={(e) => setDraft({ ...draft, withFood: e.target.checked })} className="h-5 w-5 accent-black" />
          Take with food
        </label>
        <div className="flex gap-2 pt-2">
          {draft.id && (
            <Button
              variant="soft"
              onClick={async () => {
                await db.meds.update(draft.id!, { active: false });
                await db.reminders.where("medId").equals(draft.id!).delete();
                onClose();
              }}
            >
              Remove
            </Button>
          )}
          <Button className="flex-1" onClick={save} disabled={!draft.name?.trim()}>Save</Button>
        </div>
      </div>
    </Sheet>
  );
}
