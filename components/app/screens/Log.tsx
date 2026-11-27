import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Activity, Droplet, Droplets, Moon, NotebookPen, Pill, Smile, Thermometer, Trash2, Utensils } from "lucide-react";
import { db, getProfile } from "@/lib/db";
import { useProfile } from "@/lib/hooks";
import { DAY, fmtTime, relDay } from "@/lib/time";
import type { LogEntry, LogType } from "@/lib/types";
import { band, bandLabel, bandTone, fromMgdl, toMgdl, unitLabel } from "@/lib/units";
import { assessSafety, type SafetyAlert } from "@/lib/safety";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Field, Input } from "@/components/ui/Field";
import { IconCircle, type IconTone } from "@/components/ui/IconCircle";
import { ScreenHeader } from "../ScreenHeader";
import { Sheet } from "../Sheet";
import { EmptyState } from "../EmptyState";
import { SafetyCard } from "../SafetyCard";

const META: Record<LogType, { icon: React.ReactNode; tone: IconTone; label: string }> = {
  glucose: { icon: <Droplet size={16} />, tone: "blue", label: "Glucose" },
  meal: { icon: <Utensils size={16} />, tone: "butter", label: "Meal" },
  medication: { icon: <Pill size={16} />, tone: "purple", label: "Medication" },
  water: { icon: <Droplets size={16} />, tone: "blue", label: "Water" },
  activity: { icon: <Activity size={16} />, tone: "green", label: "Activity" },
  symptom: { icon: <Thermometer size={16} />, tone: "orange", label: "Symptom" },
  sleep: { icon: <Moon size={16} />, tone: "purple", label: "Sleep" },
  mood: { icon: <Smile size={16} />, tone: "green", label: "Mood" },
  note: { icon: <NotebookPen size={16} />, tone: "soft", label: "Note" },
};

export function Log({ onBack }: { onBack: () => void }) {
  const profile = useProfile();
  const units = profile?.units ?? "mgdl";
  const [filter, setFilter] = useState<LogType | "all">("all");
  const [adding, setAdding] = useState(false);
  const logs = useLiveQuery(() => db.logs.where("at").above(Date.now() - 14 * DAY).reverse().sortBy("at"), [], [] as LogEntry[]);
  const meds = useLiveQuery(() => db.meds.toArray(), [], []);
  const shown = logs.filter((l) => filter === "all" || l.type === filter);
  const groups = useMemo(() => {
    const g = new Map<string, LogEntry[]>();
    for (const l of shown) g.set(relDay(l.at), [...(g.get(relDay(l.at)) ?? []), l]);
    return [...g.entries()];
  }, [shown]);

  const describe = (l: LogEntry) => {
    switch (l.type) {
      case "glucose": {
        const b = band(l.value!, profile?.targetLow, profile?.targetHigh);
        return (
          <span className="flex flex-wrap items-center gap-1.5">
            <b className="font-semibold">{fromMgdl(l.value!, units)} {unitLabel(units)}</b>
            <Chip tone={bandTone[b]} className="h-6 px-2 text-[11.5px]">{bandLabel[b]}</Chip>
            {l.context && l.context !== "random" && <span className="text-ink-soft">{l.context.replace("_", " ")}</span>}
          </span>
        );
      }
      case "medication":
        return `${meds.find((m) => m.id === l.medId)?.name ?? l.text ?? "Medication"} ${l.status ?? "taken"}`;
      case "water":
        return `${l.value} ml water`;
      case "activity":
        return `${l.text ?? "Activity"}${l.value ? `, ${l.value} min` : ""}`;
      case "sleep":
        return `Slept ${l.value} h`;
      case "mood":
        return `Mood ${l.value}/5`;
      case "meal":
        return `${l.mealType ? l.mealType[0].toUpperCase() + l.mealType.slice(1) + ": " : ""}${l.text}`;
      default:
        return l.text;
    }
  };

  return (
    <div className="pb-10">
      <ScreenHeader title="Health log" onBack={onBack} right={<Button size="sm" onClick={() => setAdding(true)}>Quick add</Button>} />
      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto px-4">
        {(["all", "glucose", "meal", "medication", "water", "activity", "symptom", "sleep"] as const).map((f) => (
          <Chip key={f} selected={filter === f} onClick={() => setFilter(f)} className="shrink-0 capitalize">{f === "all" ? "All" : META[f].label}</Chip>
        ))}
      </div>
      <div className="space-y-5 px-4">
        {groups.length === 0 && <EmptyState title="Nothing logged yet" body="Tell Kin in chat, or use Quick add. Everything you log stays on this device." />}
        {groups.map(([day, items]) => (
          <section key={day}>
            <h2 className="mb-2 px-1 text-[13px] font-semibold text-ink-soft">{day}</h2>
            <ol className="relative space-y-1 rounded-[24px] bg-bg-soft p-2">
              {items.map((l) => (
                <li key={l.id} className="group flex items-center gap-3 rounded-[18px] px-2 py-2 hover:bg-white">
                  <IconCircle tone={META[l.type].tone} size={34}>{META[l.type].icon}</IconCircle>
                  <div className="min-w-0 flex-1 text-[14.5px]">{describe(l)}</div>
                  <span className="text-[12px] text-ink-soft">{fmtTime(l.at)}</span>
                  <button onClick={() => db.logs.delete(l.id!)} aria-label="Delete entry" className="press flex h-8 w-8 items-center justify-center rounded-full text-ink-soft opacity-60 hover:bg-btn-soft hover:opacity-100">
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
      <QuickAdd open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

export function QuickAdd({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [type, setType] = useState<"glucose" | "meal" | "water" | "activity" | "symptom" | "sleep" | "note">("glucose");
  const [val, setVal] = useState("");
  const [text, setText] = useState("");
  const [ctx, setCtx] = useState<LogEntry["context"]>("random");
  const [alert, setAlert] = useState<SafetyAlert | null>(null);
  const profile = useProfile();
  const units = profile?.units ?? "mgdl";

  const save = async () => {
    const p = await getProfile();
    const now = Date.now();
    const e: LogEntry = { type, at: now, source: "manual" };
    if (type === "glucose") {
      const mg = toMgdl(parseFloat(val), p?.units ?? "mgdl");
      if (!isFinite(mg) || mg < 20 || mg > 700) return;
      e.value = mg;
      e.context = ctx;
      const s = assessSafety("", [mg]);
      if (s) setAlert(s);
    } else if (type === "water") e.value = Number(val) || 250;
    else if (type === "activity") {
      e.value = Number(val) || 20;
      e.text = text || "walk";
    } else if (type === "sleep") e.value = Number(val) || 7;
    else e.text = text;
    if (type === "meal") e.mealType = (["breakfast", "lunch", "dinner", "snack"].find((m) => text.toLowerCase().includes(m)) as LogEntry["mealType"]) ?? undefined;
    await db.logs.add(e);
    setVal("");
    setText("");
    if (type !== "glucose" || !assessSafety("", [e.value!])) onClose();
  };

  const numeric = ["glucose", "water", "activity", "sleep"].includes(type);
  return (
    <Sheet open={open} onClose={() => { setAlert(null); onClose(); }} title="Quick add">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(["glucose", "meal", "water", "activity", "symptom", "sleep", "note"] as const).map((t) => (
            <Chip key={t} selected={type === t} onClick={() => { setType(t); setAlert(null); }} icon={META[t].icon}>{META[t].label}</Chip>
          ))}
        </div>
        {numeric && (
          <Field label={type === "glucose" ? `Reading (${unitLabel(units)})` : type === "water" ? "Amount (ml)" : type === "activity" ? "Minutes" : "Hours slept"}>
            {(id) => <Input id={id} type="number" inputMode="decimal" value={val} onChange={(e) => setVal(e.target.value)} placeholder={type === "glucose" ? (units === "mmol" ? "6.4" : "118") : type === "water" ? "250" : type === "activity" ? "20" : "7"} />}
          </Field>
        )}
        {type === "water" && (
          <div className="flex gap-2">{[250, 500, 750].map((m) => <Chip key={m} onClick={() => setVal(String(m))}>{m} ml</Chip>)}</div>
        )}
        {type === "glucose" && (
          <div className="flex flex-wrap gap-2">
            {(["fasting", "before_meal", "after_meal", "bedtime", "random"] as const).map((c) => (
              <Chip key={c} selected={ctx === c} onClick={() => setCtx(c)}>{c.replace("_", " ")}</Chip>
            ))}
          </div>
        )}
        {(type === "meal" || type === "symptom" || type === "note" || type === "activity") && (
          <Field label={type === "meal" ? "What did you eat?" : type === "symptom" ? "How do you feel?" : type === "activity" ? "Activity" : "Note"}>
            {(id) => <Input id={id} value={text} onChange={(e) => setText(e.target.value)} placeholder={type === "meal" ? "Lunch: lentil soup" : type === "symptom" ? "Headache, a bit dizzy" : type === "activity" ? "walk" : ""} />}
          </Field>
        )}
        {type === "meal" && <div className="flex flex-wrap gap-2">{["Breakfast: ", "Lunch: ", "Dinner: ", "Snack: "].map((m) => <Chip key={m} onClick={() => setText(m)}>{m.replace(": ", "")}</Chip>)}</div>}
        {alert && <SafetyCard alert={alert} />}
        <Button className="w-full" onClick={save}>{alert ? "Log another" : "Save"}</Button>
      </div>
    </Sheet>
  );
}
