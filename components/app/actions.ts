import { db, getProfile } from "@/lib/db";
import { doseSlotsFor, type DoseSlot } from "@/lib/stats";
import { kinReact } from "@/lib/kinBus";

async function todaysWater() {
  const today = new Date().setHours(0, 0, 0, 0);
  return (await db.logs.where("at").aboveOrEqual(today).filter((l) => l.type === "water").toArray()).reduce((a, l) => a + (l.value ?? 0), 0);
}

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
  if (status !== "taken") return kinReact("surprise", "Skipped, noted");
  const meds = await db.meds.filter((m) => m.active).toArray();
  const logs = await db.logs.where("at").above(Date.now() - 86400000).toArray();
  const slots = doseSlotsFor(Date.now(), meds, logs);
  if (slots.length && slots.every((x) => x.status === "taken")) kinReact("celebrate", "All of today's doses done!");
  else kinReact("success", `${slot.med.name} taken`);
}
export async function undoDose(slot: DoseSlot) {
  if (slot.log?.id) await db.logs.delete(slot.log.id);
  kinReact("surprise", "Undone");
}
export async function addWater(ml = 250) {
  const goal = (await getProfile())?.waterGoalMl ?? 2000;
  const before = await todaysWater();
  await db.logs.add({ type: "water", at: Date.now(), value: ml, source: "manual" });
  if (before < goal && before + ml >= goal) kinReact("celebrate", "Water goal reached!");
  else kinReact("success", `+${ml} ml`);
}

/** Undo the most recent drink logged today. */
export async function removeLastWater() {
  const today = new Date().setHours(0, 0, 0, 0);
  const last = (await db.logs.where("at").aboveOrEqual(today).filter((l) => l.type === "water").sortBy("at")).pop();
  if (last?.id != null) {
    await db.logs.delete(last.id);
    kinReact("surprise", `−${last.value} ml`);
  }
}
