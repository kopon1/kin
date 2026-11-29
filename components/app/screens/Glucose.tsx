import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { useProfile } from "@/lib/hooks";
import { DAY, fmtTime, relDay } from "@/lib/time";
import type { LogEntry } from "@/lib/types";
import { glucoseStatsFrom } from "@/lib/stats";
import { band, bandLabel, bandTone, fromMgdl, unitLabel } from "@/lib/units";
import { Chip } from "@/components/ui/Chip";
import { ScreenHeader } from "../ScreenHeader";
import { QuickAdd } from "./Log";
import { cn } from "@/lib/cn";

const RANGES = [7, 14, 30] as const;
const CTX_LABEL: Record<string, string> = { fasting: "Fasting", before_meal: "Before meals", after_meal: "After meals", bedtime: "Bedtime", random: "Other" };
const DOT = { low: "#FF5A1F", urgent: "#E5484D", in: "#45C37B", high: "#F5B83D" } as const;

export function Glucose({ onBack }: { onBack: () => void }) {
  const profile = useProfile();
  const units = profile?.units ?? "mgdl";
  const lo = profile?.targetLow ?? 70;
  const hi = profile?.targetHigh ?? 180;
  const [days, setDays] = useState<(typeof RANGES)[number]>(14);
  const [adding, setAdding] = useState(false);
  const since = Date.now() - days * DAY;
  const logs = useLiveQuery(() => db.logs.where("at").above(since - 1).filter((l) => l.type === "glucose" && typeof l.value === "number").sortBy("at"), [days], [] as LogEntry[]);
  const s = glucoseStatsFrom(logs, lo, hi);

  const byCtx = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const l of logs) {
      const k = l.context ?? "random";
      m.set(k, [...(m.get(k) ?? []), l.value!]);
    }
    return [...m.entries()].map(([k, v]) => ({ k, avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length), n: v.length })).sort((a, b) => b.n - a.n);
  }, [logs]);

  // chart geometry
  const W = 640, H = 220, PL = 34, PR = 8, PT = 10, PB = 22;
  const yMax = Math.max(250, ...logs.map((l) => l.value!)) + 10;
  const yMin = Math.min(50, ...logs.map((l) => l.value!)) - 5;
  const x = (t: number) => PL + ((t - since) / (days * DAY)) * (W - PL - PR);
  const y = (v: number) => PT + (1 - (v - yMin) / (yMax - yMin)) * (H - PT - PB);
  const path = logs.map((l, i) => `${i ? "L" : "M"}${x(l.at).toFixed(1)} ${y(l.value!).toFixed(1)}`).join(" ");
  const ticks = [lo, hi, 250].filter((v) => v < yMax);

  return (
    <div className="pb-10">
      <ScreenHeader
        title="Glucose"
        onBack={onBack}
        right={
          <button onClick={() => setAdding(true)} className="press mb-1 flex h-10 items-center gap-1.5 rounded-full bg-btn px-4 text-[14px] font-semibold text-white">
            <Plus size={16} /> Reading
          </button>
        }
      />
      <div className="space-y-4 px-5">
        <div className="flex gap-2" role="radiogroup" aria-label="Range">
          {RANGES.map((r) => (
            <button key={r} role="radio" aria-checked={days === r} onClick={() => setDays(r)} className={cn("press h-9 rounded-full px-4 text-[14px] font-semibold", days === r ? "bg-btn text-white" : "bg-btn-soft")}>
              {r} days
            </button>
          ))}
        </div>

        {/* Chart */}
        <section className="rounded-[28px] bg-bg-soft p-4" aria-label={`Readings over the last ${days} days`}>
          {logs.length < 2 ? (
            <p className="p-6 text-center text-[14px] text-ink-soft">Not enough readings yet. Tell Kin your number, or tap Reading.</p>
          ) : (
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Glucose chart with your target range shaded">
              <rect x={PL} y={y(hi)} width={W - PL - PR} height={y(lo) - y(hi)} rx={8} fill="#45C37B" opacity={0.12} />
              {ticks.map((v) => (
                <g key={v}>
                  <line x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} stroke="#D9D6D0" strokeDasharray="3 4" />
                  <text x={PL - 6} y={y(v)} dy="0.35em" textAnchor="end" fontSize={11} fill="#8b8986">{fromMgdl(v, units)}</text>
                </g>
              ))}
              {Array.from({ length: days + 1 }, (_, i) => i).filter((i) => i % (days === 7 ? 1 : days === 14 ? 2 : 5) === 0).map((i) => {
                const t = since + i * DAY;
                return <text key={i} x={x(t)} y={H - 4} textAnchor={i === days ? "end" : i === 0 ? "start" : "middle"} fontSize={10.5} fill="#8b8986">{new Date(t).toLocaleDateString([], { month: "numeric", day: "numeric" })}</text>;
              })}
              <motion.path d={path} fill="none" stroke="#4DACFF" strokeWidth={2} strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.19, 1, 0.22, 1] }} />
              {logs.map((l) => (
                <circle key={l.id} cx={x(l.at)} cy={y(l.value!)} r={days === 30 ? 2.6 : 3.4} fill={DOT[band(l.value!, lo, hi)]} stroke="#fff" strokeWidth={1.2}>
                  <title>{`${fromMgdl(l.value!, units)} ${unitLabel(units)} · ${relDay(l.at)} ${fmtTime(l.at)}`}</title>
                </circle>
              ))}
            </svg>
          )}
          <div className="mt-2 flex flex-wrap gap-3 px-1 text-[12px] text-ink-soft">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-green" /> In range {fromMgdl(lo, units)} to {fromMgdl(hi, units)}</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#F5B83D]" /> High</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-orange" /> Low</span>
          </div>
        </section>

        {/* Stats */}
        {s.count > 0 && (
          <section className="grid grid-cols-2 gap-3 @2xl:grid-cols-4" aria-label="Summary">
            {[
              { l: "Average", v: `${fromMgdl(s.avg, units)}`, u: unitLabel(units) },
              { l: "Time in range", v: `${s.tir}%`, u: `${s.count} readings` },
              { l: "Lowest", v: `${fromMgdl(s.min, units)}`, u: unitLabel(units) },
              { l: "Highest", v: `${fromMgdl(s.max, units)}`, u: unitLabel(units) },
            ].map((c) => (
              <div key={c.l} className="rounded-[22px] bg-bg-soft p-4">
                <p className="text-[13px] font-medium text-ink-soft">{c.l}</p>
                <p className="mt-1 font-display text-[26px] leading-none font-semibold tracking-[-0.02em]">{c.v}</p>
                <p className="mt-1 text-[12px] text-ink-soft">{c.u}</p>
              </div>
            ))}
          </section>
        )}

        {/* TIR bar */}
        {s.count > 0 && (
          <section className="rounded-[22px] bg-bg-soft p-4" aria-label="Time in range breakdown">
            <div className="flex h-3 overflow-hidden rounded-full">
              <div className="bg-orange" style={{ width: `${s.below}%` }} />
              <div className="bg-green" style={{ width: `${s.tir}%` }} />
              <div className="bg-[#F5B83D]" style={{ width: `${s.above}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[12.5px]">
              <span className="text-orange-ink">Below {s.below}%</span>
              <span className="font-semibold text-green-ink">In range {s.tir}%</span>
              <span className="text-amber-ink">Above {s.above}%</span>
            </div>
          </section>
        )}

        {/* By time of day */}
        {byCtx.length > 1 && (
          <section className="rounded-[22px] bg-bg-soft p-4" aria-label="Averages by context">
            <h2 className="font-display text-[17px] font-semibold">By context</h2>
            <ul className="mt-2 divide-y divide-line">
              {byCtx.map((c) => (
                <li key={c.k} className="flex items-center justify-between py-2.5 text-[14.5px]">
                  <span>{CTX_LABEL[c.k] ?? c.k} <span className="text-ink-soft">· {c.n}</span></span>
                  <Chip tone={bandTone[band(c.avg, lo, hi)]} className="h-7 text-[12.5px]">{fromMgdl(c.avg, units)} {unitLabel(units)}</Chip>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Readings */}
        <section aria-label="All readings">
          <h2 className="px-1 font-display text-[18px] font-semibold">Readings</h2>
          <ul className="mt-2 space-y-2">
            {[...logs].reverse().slice(0, 60).map((l) => {
              const b = band(l.value!, lo, hi);
              return (
                <li key={l.id} className="flex items-center gap-3 rounded-[18px] bg-bg-soft px-4 py-3">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DOT[b] }} />
                  <span className="font-display text-[18px] font-semibold">{fromMgdl(l.value!, units)}</span>
                  <span className="text-[12.5px] text-ink-soft">{unitLabel(units)}</span>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink-soft">{l.context && l.context !== "random" ? CTX_LABEL[l.context] : ""}</span>
                  <span className="text-[13px] text-ink-soft">{relDay(l.at)} {fmtTime(l.at)}</span>
                  <Chip tone={bandTone[b]} className="hidden h-7 text-[12px] @md:inline-flex">{bandLabel[b]}</Chip>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <QuickAdd open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
