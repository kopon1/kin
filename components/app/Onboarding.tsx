import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Check, Cpu, Plus, Trash2 } from "lucide-react";
import { Kin } from "@/components/kin/Kin";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Field, Input } from "@/components/ui/Field";
import { db, patchSettings } from "@/lib/db";
import { seedDemo, DEMOS } from "@/lib/demo";
import { initializeDeviceModel, deviceStatus } from "@/lib/ai";
import type { DiabetesType, Med, Units } from "@/lib/types";
import { fromMgdl, toMgdl, unitLabel } from "@/lib/units";
import { NOT_MEDICAL_ADVICE } from "@/lib/safety";
import { fmtHHMM } from "@/lib/time";
import { cn } from "@/lib/cn";

type DraftMed = Omit<Med, "id" | "createdAt" | "active">;

/** `replay`: walk through it again from Settings without changing anything that's saved. */
export function Onboarding({ onDone, replay = false }: { onDone: () => void; replay?: boolean }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [type, setType] = useState<DiabetesType>("type2");
  const [units, setUnits] = useState<Units>("mgdl");
  const [low, setLow] = useState(70);
  const [high, setHigh] = useState(180);
  const [meds, setMeds] = useState<DraftMed[]>([]);
  const [medName, setMedName] = useState("");
  const [medDose, setMedDose] = useState("");
  const [medTimes, setMedTimes] = useState<string[]>(["08:00"]);
  const [wake, setWake] = useState("07:00");
  const [bed, setBed] = useState("22:30");
  const [style, setStyle] = useState<"short" | "detailed">("short");
  const [notif, setNotif] = useState<NotificationPermission | "unsupported">("default");
  const [ai, setAi] = useState<{ state: "idle" | "loading" | "ready" | "unsupported" | "error"; p: number }>({ state: "idle", p: 0 });
  const [loadingDemo, setLoadingDemo] = useState(false);

  const addMed = () => {
    if (!medName.trim()) return;
    setMeds((m) => [...m, { name: medName.trim(), dose: medDose.trim() || "1 dose", times: [...medTimes].sort(), withFood: false }]);
    setMedName("");
    setMedDose("");
    setMedTimes(["08:00"]);
  };

  const finish = async () => {
    if (replay) return onDone();
    const now = Date.now();
    await db.profile.put({
      id: "me",
      name: name.trim(),
      diabetesType: type,
      units,
      targetLow: toMgdl(low, units),
      targetHigh: toMgdl(high, units),
      wakeTime: wake,
      bedTime: bed,
      reminderStyle: style,
      waterGoalMl: 2000,
      onboarded: true,
      createdAt: now,
    });
    const pending = medName.trim() ? [...meds, { name: medName.trim(), dose: medDose || "1 dose", times: medTimes }] : meds;
    for (const m of pending) {
      const id = await db.meds.add({ ...m, active: true, createdAt: now });
      for (const t of m.times) await db.reminders.add({ kind: "med", title: m.name, time: t, medId: id, enabled: true });
    }
    await db.reminders.bulkAdd([
      { kind: "water", title: "Water break", time: "15:00", enabled: true },
      { kind: "checkin", title: "Evening check-in", time: "20:00", enabled: true },
    ]);
    await patchSettings({ notifications: notif === "granted" });
    onDone();
  };

  const turnOnAI = async () => {
    setAi({ state: "loading", p: 0 });
    const s = await deviceStatus();
    if (s === "unsupported" || s === "unavailable") return setAi({ state: "unsupported", p: 0 });
    try {
      const r = await initializeDeviceModel((p) => setAi({ state: "loading", p }));
      setAi({ state: r === "available" ? "ready" : "error", p: 1 });
    } catch {
      setAi({ state: "error", p: 0 });
    }
  };

  const pages = [
    // 1. Welcome
    <div key="w" className="flex flex-1 flex-col items-center justify-center text-center">
      <div className="relative">
        <div className="absolute inset-0 -z-10 m-auto h-56 w-56 rounded-full bg-cream/70" />
        <Kin size={190} mood="happy" action="wave" followPointer onTap={() => {}} />
      </div>
      <h1 className="text-hero mt-4">Hi, I&apos;m Kin.</h1>
      <p className="text-body mt-3 max-w-[300px] text-ink-body">I remember everything about your health, so you don&apos;t have to.</p>
      <Button size="lg" className="mt-8 w-full max-w-[300px]" onClick={() => setStep(1)}>
        Get started
      </Button>
      <button
        className="mt-4 text-[15px] font-medium text-blue-ink underline-offset-4 hover:underline disabled:opacity-50"
        disabled={loadingDemo}
        onClick={async () => {
          setLoadingDemo(true);
          await seedDemo();
          onDone();
        }}
      >
        {loadingDemo ? "Loading demo…" : "Try the demo (meet Maya)"}
      </button>
      <p className="mt-2 text-[13px] text-ink-soft">
        or see{" "}
        {DEMOS.filter((p) => p.id !== "maya").map((p, i) => (
          <span key={p.id}>
            {i > 0 && " · "}
            <button
              className="font-medium text-blue-ink underline-offset-4 hover:underline disabled:opacity-50"
              disabled={loadingDemo}
              onClick={async () => {
                setLoadingDemo(true);
                await seedDemo(p.id);
                onDone();
              }}
            >
              {p.name} ({p.tag.toLowerCase()})
            </button>
          </span>
        ))}
      </p>
      <p className="mt-8 max-w-[300px] text-[12px] text-ink-soft">{NOT_MEDICAL_ADVICE}</p>
    </div>,

    // 2. About you
    <div key="a" className="flex flex-1 flex-col gap-5">
      <div>
        <h1 className="font-display text-[32px] leading-tight font-semibold tracking-[-0.03em]">About you</h1>
        <p className="mt-1 text-[15px] text-ink-soft">So I can talk to you the right way.</p>
      </div>
      <Field label="What should I call you?">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" autoComplete="given-name" />}</Field>
      <fieldset>
        <legend className="mb-2 text-[14px] font-medium">Diabetes type</legend>
        <div className="flex flex-wrap gap-2">
          {([["type2", "Type 2"], ["type1", "Type 1"], ["prediabetes", "Prediabetes"], ["gestational", "Gestational"], ["other", "Other"]] as const).map(([v, l]) => (
            <Chip key={v} selected={type === v} onClick={() => setType(v)}>{l}</Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-[14px] font-medium">Glucose units</legend>
        <div className="flex gap-2">
          {(["mgdl", "mmol"] as const).map((u) => (
            <Chip
              key={u}
              selected={units === u}
              onClick={() => {
                if (u === units) return;
                setLow(fromMgdl(toMgdl(low, units), u));
                setHigh(fromMgdl(toMgdl(high, units), u));
                setUnits(u);
              }}
            >
              {unitLabel(u)}
            </Chip>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label={`Target low (${unitLabel(units)})`}>{(id) => <Input id={id} type="number" inputMode="decimal" value={low} onChange={(e) => setLow(Number(e.target.value))} />}</Field>
        <Field label={`Target high (${unitLabel(units)})`}>{(id) => <Input id={id} type="number" inputMode="decimal" value={high} onChange={(e) => setHigh(Number(e.target.value))} />}</Field>
      </div>
      <p className="text-[13px] text-ink-soft">Common targets are 70 to 180 mg/dL (3.9 to 10 mmol/L). Use what your care team gave you.</p>
    </div>,

    // 3. Meds and routine
    <div key="m" className="flex flex-1 flex-col gap-5">
      <div>
        <h1 className="font-display text-[32px] leading-tight font-semibold tracking-[-0.03em]">Meds and routine</h1>
        <p className="mt-1 text-[15px] text-ink-soft">I&apos;ll remind you at the right moments, and never during sleep.</p>
      </div>
      {meds.length > 0 && (
        <ul className="space-y-2">
          {meds.map((m, i) => (
            <li key={i} className="flex items-center justify-between rounded-[18px] bg-bg-soft px-4 py-3">
              <div>
                <p className="font-medium">{m.name} <span className="text-ink-soft">{m.dose}</span></p>
                <p className="text-[13px] text-ink-soft">{m.times.map(fmtHHMM).join(" · ")}</p>
              </div>
              <button aria-label={`Remove ${m.name}`} onClick={() => setMeds(meds.filter((_, j) => j !== i))} className="press flex h-9 w-9 items-center justify-center rounded-full hover:bg-white">
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="space-y-3 rounded-[22px] ring-1 ring-line p-4">
        <div className="grid grid-cols-[1.4fr_1fr] gap-2">
          <Field label="Medication">{(id) => <Input id={id} value={medName} onChange={(e) => setMedName(e.target.value)} placeholder="e.g. Metformin" />}</Field>
          <Field label="Dose">{(id) => <Input id={id} value={medDose} onChange={(e) => setMedDose(e.target.value)} placeholder="500 mg" />}</Field>
        </div>
        <div>
          <p className="mb-2 text-[14px] font-medium">Times</p>
          <div className="flex flex-wrap items-center gap-2">
            {medTimes.map((t, i) => (
              <input
                key={i}
                type="time"
                aria-label={`Dose time ${i + 1}`}
                value={t}
                onChange={(e) => setMedTimes(medTimes.map((x, j) => (j === i ? e.target.value : x)))}
                className="h-10 rounded-full bg-bg-soft px-3 text-[15px]"
              />
            ))}
            <Chip onClick={() => setMedTimes([...medTimes, "19:00"])} icon={<Plus size={14} />}>Time</Chip>
          </div>
        </div>
        <Button variant="soft" size="sm" onClick={addMed} disabled={!medName.trim()} icon={<Plus size={16} />}>Add medication</Button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Wake up">{(id) => <Input id={id} type="time" value={wake} onChange={(e) => setWake(e.target.value)} />}</Field>
        <Field label="Bedtime">{(id) => <Input id={id} type="time" value={bed} onChange={(e) => setBed(e.target.value)} />}</Field>
      </div>
      <p className="text-[13px] text-ink-soft">Quiet hours: {fmtHHMM(bed)} to {fmtHHMM(wake)}. No pings while you sleep.</p>
    </div>,

    // 4. All set
    <div key="s" className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col items-center text-center">
        <Kin size={130} mood={ai.state === "ready" ? "celebrate" : "happy"} />
        <h1 className="mt-1 font-display text-[32px] leading-tight font-semibold tracking-[-0.03em]">All set{name ? `, ${name}` : ""}!</h1>
      </div>
      <fieldset>
        <legend className="mb-2 text-[14px] font-medium">Reminder style</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["short", "detailed"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStyle(s)}
              aria-pressed={style === s}
              className={cn("press rounded-[18px] p-3 text-left ring-1", style === s ? "bg-btn text-white ring-btn" : "bg-white ring-line")}
            >
              <p className="font-medium capitalize">{s}</p>
              <p className={cn("text-[12.5px]", style === s ? "text-white/70" : "text-ink-soft")}>
                {s === "short" ? "“Metformin time 💊”" : "“Time for your 8:00 dose of Metformin, with food.”"}
              </p>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center justify-between gap-3 rounded-[22px] bg-bg-soft p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange text-white"><Bell size={18} /></span>
          <div>
            <p className="font-medium">Notifications</p>
            <p className="text-[13px] text-ink-soft">{notif === "granted" ? "On" : notif === "denied" ? "Blocked in browser" : notif === "unsupported" ? "Not supported here" : "For dose reminders"}</p>
          </div>
        </div>
        <Button
          size="sm"
          variant={notif === "granted" ? "soft" : "primary"}
          disabled={notif === "granted" || notif === "denied"}
          onClick={async () => {
            if (typeof Notification === "undefined") return setNotif("unsupported");
            setNotif(await Notification.requestPermission());
          }}
        >
          {notif === "granted" ? <Check size={16} /> : "Allow"}
        </Button>
      </div>
      <div className="rounded-[22px] bg-bg-soft p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-green text-white"><Cpu size={18} /></span>
            <div>
              <p className="font-medium">On-device AI</p>
              <p className="text-[13px] text-ink-soft">Private and offline, with Gemini Nano in Chrome.</p>
            </div>
          </div>
          <Button size="sm" onClick={turnOnAI} disabled={ai.state === "loading" || ai.state === "ready"}>
            {ai.state === "ready" ? <Check size={16} /> : ai.state === "loading" ? "…" : "Turn me on"}
          </Button>
        </div>
        {ai.state === "loading" && (
          <div className="mt-3">
            <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-green transition-all" style={{ width: `${Math.max(4, ai.p * 100)}%` }} /></div>
            <p className="mt-1 text-[12px] text-ink-soft">Downloading the model… {Math.round(ai.p * 100)}%</p>
          </div>
        )}
        {ai.state === "unsupported" && <p className="mt-2 text-[12.5px] text-ink-soft">Not available right now. Chrome needs version 139+, the Prompt API flag and about 22 GB of free disk space. Kin will use the cloud when online and its offline rules otherwise.</p>}
        {ai.state === "error" && <p className="mt-2 text-[12.5px] text-orange-ink">Couldn&apos;t start the model. You can try again in Settings.</p>}
      </div>
    </div>,
  ];

  return (
    <div className="flex min-h-full flex-1 flex-col px-6 pt-6 pb-8">
      {step > 0 && (
        <div className="mb-6 flex items-center gap-3">
          <button onClick={() => setStep(step - 1)} className="press text-[15px] font-medium text-ink-soft">Back</button>
          <div className="flex flex-1 justify-center gap-1.5" aria-label={`Step ${step + 1} of 4`}>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={cn("h-1.5 rounded-full transition-all", i <= step ? "w-6 bg-btn" : "w-1.5 bg-line")} />
            ))}
          </div>
          <span className="w-10" />
        </div>
      )}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          className="flex flex-1 flex-col"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.35, ease: [0.19, 1, 0.22, 1] }}
        >
          {pages[step]}
        </motion.div>
      </AnimatePresence>
      {step > 0 && (
        <Button size="lg" className="mt-6 w-full" disabled={!replay && step === 1 && !name.trim()} onClick={() => (step < 3 ? setStep(step + 1) : finish())}>
          {step < 3 ? "Continue" : "Start using Kin"}
        </Button>
      )}
    </div>
  );
}
