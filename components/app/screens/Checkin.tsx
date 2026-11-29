import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import { db } from "@/lib/db";
import { saveCheckin } from "@/lib/assistant";
import { runJob, useJob } from "@/lib/jobs";
import { kinReact } from "@/lib/kinBus";
import { dayKey, fmtDay } from "@/lib/time";
import type { Source } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { Kin } from "@/components/kin/Kin";
import { MoodFace } from "@/components/art/FlatEmoji";
import { ScreenHeader } from "../ScreenHeader";
import { cn } from "@/lib/cn";

function Scale({ label, value, onChange, low, high }: { label: string; value: number; onChange: (n: number) => void; low: string; high: string }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[15px] font-semibold">{label}</legend>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => onChange(n)}
            aria-pressed={value === n}
            aria-label={`${label} ${n} of 5`}
            className={cn("press h-11 rounded-[14px] text-[15px] font-semibold", value === n ? "bg-btn text-white" : "bg-white ring-1 ring-line")}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11.5px] text-ink-soft"><span>{low}</span><span>{high}</span></div>
    </fieldset>
  );
}

export function Checkin({ onBack }: { onBack: () => void }) {
  const today = dayKey();
  const existing = useLiveQuery(() => db.checkins.where("date").equals(today).first(), [today]);
  const history = useLiveQuery(() => db.checkins.orderBy("at").reverse().limit(7).toArray(), [], []);
  const [mood, setMood] = useState(4);
  const [energy, setEnergy] = useState(3);
  const [stress, setStress] = useState(2);
  const [sleep, setSleep] = useState(7);
  const [journal, setJournal] = useState("");
  const job = useJob("checkin");
  const busy = job?.status === "running";
  const [redo, setRedo] = useState(false);
  const [result, setResult] = useState<{ text: string; source: Source } | null>(null);

  const submit = async () => {
    const r = await runJob("checkin", () => saveCheckin({ date: today, mood, energy, stress, sleepHours: sleep, journal, at: Date.now() }));
    if (!r) return;
    setResult(r);
    kinReact("celebrate", "Check-in saved");
    setRedo(false);
  };

  return (
    <div className="pb-10">
      <ScreenHeader title="Daily check-in" onBack={onBack} />
      <div className="space-y-5 px-4">
        {(result || existing?.reflection) && !busy && !redo ? (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center rounded-[28px] bg-[#e6f6ec] p-6 text-center">
            <Kin size={120} mood="celebrate" listen playful />
            <p className="mt-2 font-display text-[22px] font-semibold">Thanks for checking in</p>
            <p className="mt-2 text-[16px] leading-[1.5]">{result?.text ?? existing?.reflection}</p>
            <div className="mt-3"><SourceBadge source={result?.source ?? existing?.reflectionSource ?? "local_rules"} /></div>
            <Button variant="soft" size="sm" className="mt-4" onClick={() => { setResult(null); setRedo(true); }}>Update today&apos;s check-in</Button>
          </motion.div>
        ) : (
          <div className="space-y-5 rounded-[28px] bg-bg-soft p-5">
            <fieldset>
              <legend className="mb-2 text-[15px] font-semibold">How are you feeling?</legend>
              <div className="flex justify-between">
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <button key={n} onClick={() => setMood(n)} aria-pressed={mood === n} className={cn("press rounded-full p-1 transition", mood === n ? "scale-110 ring-[3px] ring-btn" : "opacity-60")}>
                    <MoodFace level={n} size={46} />
                  </button>
                ))}
              </div>
            </fieldset>
            <Scale label="Energy" value={energy} onChange={setEnergy} low="Drained" high="Full" />
            <Scale label="Stress" value={stress} onChange={setStress} low="Calm" high="Very stressed" />
            <fieldset>
              <legend className="mb-2 text-[15px] font-semibold">Sleep last night: {sleep} h</legend>
              <input type="range" min={3} max={11} step={0.5} value={sleep} onChange={(e) => setSleep(Number(e.target.value))} className="w-full accent-black" aria-label="Hours of sleep" />
            </fieldset>
            <div>
              <label htmlFor="journal" className="mb-2 block text-[15px] font-semibold">Journal <span className="font-normal text-ink-soft">(optional)</span></label>
              <Textarea id="journal" value={journal} onChange={(e) => setJournal(e.target.value)} placeholder="What happened today? Anything Kin should know?" className="bg-white" />
            </div>
            <Button size="lg" className="w-full" onClick={submit} disabled={busy}>{busy ? "Kin is reflecting…" : "Save check-in"}</Button>
          </div>
        )}
        {history.length > 0 && (
          <section>
            <h2 className="mb-2 px-1 font-display text-[18px] font-semibold">Recent</h2>
            <ul className="space-y-2">
              {history.map((c) => (
                <li key={c.id} className="flex gap-3 rounded-[22px] p-3 ring-1 ring-line">
                  <MoodFace level={Math.min(5, Math.max(1, c.mood)) as 1} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold">{fmtDay(new Date(c.date + "T12:00").getTime())} · energy {c.energy}/5 · stress {c.stress}/5 · {c.sleepHours} h</p>
                    {c.journal && <p className="truncate text-[13.5px] text-ink-soft">“{c.journal}”</p>}
                    {c.reflection && <p className="mt-1 text-[13.5px]"><span className="font-semibold text-blue-ink">Kin:</span> {c.reflection}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
