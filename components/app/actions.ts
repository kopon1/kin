import { db } from "@/lib/db";
import type { DoseSlot } from "@/lib/stats";

export async function markDose(slot: DoseSlot, status: "taken" | "skipped" = "taken") {
  if (slot.log?.id) {
    await db.logs.update(slot.log.id, { status });
    return;
  }
  await db.logs.add({
    type: "medication",
    at: Date.now(),
    medId: slot.med.id,
    slot: slot.time,
    status,
    text: slot.med.name,
    source: "manual",
  });
}
export async function undoDose(slot: DoseSlot) {
  if (slot.log?.id) await db.logs.delete(slot.log.id);
}
export async function addWater(ml = 250) {
  await db.logs.add({ type: "water", at: Date.now(), value: ml, source: "manual" });
}
