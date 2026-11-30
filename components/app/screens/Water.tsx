import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import { Droplets, Minus, Plus, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { useNow, useProfile } from "@/lib/hooks";
import { DAY, fmtTime, startOfDay } from "@/lib/time";
import type { LogEntry } from "@/lib/types";
import { IconCircle } from "@/components/ui/IconCircle";
import { ScreenHeader } from "../ScreenHeader";
import { addWater, removeLastWater } from "../actions";
import { cn } from "@/lib/cn";

const AMOUNTS = [150, 250, 500];

export function Water({ onBack }: { onBack: () => void }) {
  const profile = useProfile();
  const goal = profile?.waterGoalMl ?? 2000;
  const now = useNow();
  const today = startOfDay(now);
  const logs = useLiveQuery(() => db.logs.where("at").above(today - 6 * DAY).filter((l) => l.type === "water").sortBy("at"), [today], [] as LogEntry[]);
  const [step, setStep] = useState(250);
  const [picked, setPicked] = useState<number | null>(null); // a past day tapped in the week chart

  const todays = logs.filter((l) => l.at >= today);
  const total = todays.reduce((a, l) => a + (l.value ?? 0), 0);
  const pct = Math.min(1, total / goal);
  const days = Array.from({ length: 7 }, (_, i) => {
    const s = today - (6 - i) * DAY;
    const ml = logs.filter((l) => l.at >= s && l.at < s + DAY).reduce((a, l) => a + (l.value ?? 0), 0);
    return { s, ml, label: new Date(s).toLocaleDateString([], { weekday: "narrow" }) };
  });
  const max = Math.max(goal * 1.2, ...days.map((d) => d.ml * 1.08));
  const hitDays = days.filter((d) => d.ml >= goal).length;
  const avg = Math.round(days.reduce((a, d) => a + d.ml, 0) / 7);
  const selDay = picked != null && picked !== today ? picked : today;
  const isToday = selDay === today;
  const selLogs = isToday ? todays : logs.filter((l) => l.at >= selDay && l.at < selDay + DAY);
  const selTotal = selLogs.reduce((a, l) => a + (l.value ?? 0), 0);
  const L = (ml: number) => (ml / 1000).toFixed(1).replace(/\.0$/, "");

  const setGoal = (ml: number) => db.profile.update("me", { waterGoalMl: Math.max(500, Math.min(5000, ml)) });

  return (
    <div className="pb-10">
      <ScreenHeader title="Water" onBack={onBack} />
      <div className="space-y-4 px-5">
        {/* Today */}
        <section className="rounded-[28px] bg-[#e5f2ff] p-6" aria-label="Water today">
          <div className="flex items-center gap-5">
            <div className="relative h-[132px] w-[92px] shrink-0 overflow-hidden rounded-b-[30px] rounded-t-[14px] border-[3px] border-white bg-white/50">
              <motion.div
                className="absolute inset-x-0 bottom-0 bg-blue"
                initial={false}
                animate={{ height: `${pct * 100}%` }}
                transition={{ type: "spring", damping: 22, stiffness: 140 }}
              >
                {/* live water surface: two waves sliding in opposite directions */}
                <svg className="absolute -top-[7px] left-0 h-[10px] w-[200%] animate-[wave_2.2s_linear_infinite]" viewBox="0 0 184 10" preserveAspectRatio="none" aria-hidden>
                  <path d="M0 5 Q11.5 0 23 5 T46 5 T69 5 T92 5 T115 5 T138 5 T161 5 T184 5 V10 H0 Z" fill="#4DACFF" />
                </svg>
                <svg className="absolute -top-[9px] left-0 h-[10px] w-[200%] animate-[wave_3.4s_linear_infinite_reverse] opacity-50" viewBox="0 0 184 10" preserveAspectRatio="none" aria-hidden>
                  <path d="M0 5 Q11.5 10 23 5 T46 5 T69 5 T92 5 T115 5 T138 5 T161 5 T184 5 V10 H0 Z" fill="#8CC8FF" />
                </svg>
                {[22, 48, 70].map((l, i) => (
                  <span key={i} className="absolute bottom-0 h-1.5 w-1.5 rounded-full bg-white/70 animate-[bubble_2.6s_ease-in_infinite]" style={{ left: `${l}%`, animationDelay: `${i * 0.8}s` }} />
                ))}
              </motion.div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-blue-ink">Today</p>
              <p className="font-display text-[44px] leading-none font-semibold tracking-[-0.03em]">
                {(total / 1000).toFixed(2).replace(/0$/, "")}
                <span className="ml-1 text-[16px] font-medium text-ink-soft">/ {goal / 1000} L</span>
              </p>
              <p className="mt-2 text-[14px] text-ink-soft">
                {total >= goal ? "Goal reached. Nice work." : `${Math.ceil((goal - total) / step)} more ${step === 250 ? "glasses" : `× ${step} ml`} to go`}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              onClick={() => removeLastWater()}
              disabled={!todays.length}
              aria-label="Remove the last drink"
              className="press flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-ink disabled:opacity-40"
            >
              <Minus size={20} />
            </button>
            <button onClick={() => addWater(step)} className="press flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-btn text-[15px] font-semibold text-white">
              <Plus size={18} /> Add {step} ml
            </button>
          </div>
          <div className="mt-3 flex justify-center gap-2" role="radiogroup" aria-label="Drink size">
            {AMOUNTS.map((a) => (
              <button
                key={a}
                role="radio"
                aria-checked={step === a}
                onClick={() => setStep(a)}
                className={cn("press relative h-8 rounded-full px-3 text-[13px] font-semibold transition-colors", step === a ? "text-ink" : "text-blue-ink hover:text-ink")}
              >
                {step === a && <motion.span layoutId="water-size" className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", damping: 30, stiffness: 420 }} />}
                <span className="relative">{a === 150 ? "Cup 150 ml" : a === 250 ? "Glass 250 ml" : "Bottle 500 ml"}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Week */}
        <section className="rounded-[28px] bg-bg-soft p-5" aria-label="Last 7 days">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-[18px] font-semibold">Last 7 days</h2>
            <p className="text-[13px] text-ink-soft">Goal hit {hitDays} of 7 · avg {L(avg)} L</p>
          </div>
          <div className="relative mt-6 flex h-[160px] items-end gap-2">
            <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-blue/60" style={{ bottom: `${(goal / max) * 100}%` }}>
              <span className="absolute -top-5 right-0 text-[11px] font-medium text-blue-ink">{goal / 1000} L goal</span>
            </div>
            {days.map((d, i) => {
              const on = d.s === selDay;
              return (
                <button
                  key={d.s}
                  onClick={() => setPicked(d.s)}
                  aria-pressed={on}
                  aria-label={`${new Date(d.s).toLocaleDateString([], { weekday: "long" })}: ${L(d.ml)} litres`}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <span className={cn("text-[11px] font-semibold tabular-nums transition-colors", on ? "text-ink" : "text-ink-soft/70 group-hover:text-ink-soft")}>{d.ml ? L(d.ml) : ""}</span>
                  <motion.div
                    className={cn("w-full max-w-[34px] rounded-[10px] transition-[box-shadow,background-color]", d.ml >= goal ? "bg-blue" : "bg-[#b9dcff] group-hover:bg-[#a6d2ff]", on && "ring-2 ring-blue ring-offset-2 ring-offset-bg-soft")}
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(3, (d.ml / max) * 100)}%` }}
                    transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1], delay: i * 0.04 }}
                  />
                  <span className={cn("text-[12px] transition-colors", on ? "font-semibold text-ink" : "text-ink-soft")}>{i === 6 ? "Today" : d.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Goal */}
        <section className="flex items-center justify-between rounded-[22px] bg-bg-soft px-5 py-4" aria-label="Daily goal">
          <div>
            <p className="font-medium">Daily goal</p>
            <p className="text-[13px] text-ink-soft">Ask your care team what&apos;s right for you.</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setGoal(goal - 250)} aria-label="Lower goal" className="press flex h-9 w-9 items-center justify-center rounded-full bg-white"><Minus size={16} /></button>
            <span className="w-14 text-center font-display text-[17px] font-semibold">{goal / 1000} L</span>
            <button onClick={() => setGoal(goal + 250)} aria-label="Raise goal" className="press flex h-9 w-9 items-center justify-center rounded-full bg-white"><Plus size={16} /></button>
          </div>
        </section>

        {/* Drinks for the selected day */}
        <section aria-label={isToday ? "Today's drinks" : "Drinks that day"}>
          <div className="flex items-baseline justify-between px-1">
            <h2 className="font-display text-[18px] font-semibold">{isToday ? "Today's drinks" : new Date(selDay).toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}</h2>
            {!isToday ? (
              <button onClick={() => setPicked(null)} className="press text-[13px] font-semibold text-blue-ink">Back to today</button>
            ) : (
              selLogs.length > 0 && <span className="text-[13px] text-ink-soft tabular-nums">{selLogs.length} drinks · {L(selTotal)} L</span>
            )}
          </div>
          {!isToday && <p className="px-1 text-[13px] text-ink-soft tabular-nums">{selLogs.length} drinks · {L(selTotal)} L of {L(goal)} L{selTotal >= goal ? " · goal reached" : ""}</p>}
          {selLogs.length === 0 ? (
            <p className="mt-2 px-1 text-[14px] text-ink-soft">{isToday ? <>Nothing yet. Tap Add, or tell Kin &quot;had a glass of water&quot;.</> : "No drinks logged that day."}</p>
          ) : (
            <motion.ul key={selDay} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.19, 1, 0.22, 1] }} className="mt-2 space-y-2">
              {[...selLogs].reverse().map((l) => (
                <li key={l.id} className="flex items-center gap-3 rounded-[18px] bg-bg-soft px-4 py-3">
                  <IconCircle tone="blue" size={32}><Droplets size={15} /></IconCircle>
                  <span className="flex-1 font-medium">{l.value} ml</span>
                  <span className="text-[13px] text-ink-soft">{fmtTime(l.at)}</span>
                  {isToday && (
                    <button onClick={() => db.logs.delete(l.id!)} aria-label={`Delete ${l.value} ml at ${fmtTime(l.at)}`} className="press flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-white">
                      <Trash2 size={15} />
                    </button>
                  )}
                </li>
              ))}
            </motion.ul>
          )}
        </section>
      </div>
    </div>
  );
}
