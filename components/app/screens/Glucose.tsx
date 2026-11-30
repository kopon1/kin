import { useState } from "react";
import { usePersisted } from "@/lib/hooks";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { useNow, useProfile } from "@/lib/hooks";
import { DAY, fmtTime, relDay, startOfDay } from "@/lib/time";
import type { LogEntry } from "@/lib/types";
import { glucoseStatsFrom } from "@/lib/stats";
import { band, bandLabel, bandTone, fromMgdl, toMgdl, unitLabel } from "@/lib/units";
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
  const [days, setDays] = usePersisted<(typeof RANGES)[number]>("glucose.days", 14);
  const [adding, setAdding] = useState(false);
  const now = useNow();
  const since = now - days * DAY;
  const all = useLiveQuery(() => db.logs.where("at").above(since - days * DAY).filter((l) => l.type === "glucose" && typeof l.value === "number").sortBy("at"), [days], [] as LogEntry[]);
  const logs = all.filter((l) => l.at >= since);
  const s = glucoseStatsFrom(logs, lo, hi);
  const prev = glucoseStatsFrom(all.filter((l) => l.at < since), lo, hi);
  const [hover, setHover] = useState<number | null>(null);
  const [editId, setEditId] = useState<number | null>(null);

  const ctxMap = new Map<string, number[]>();
  for (const l of logs) {
    const k = l.context ?? "random";
    ctxMap.set(k, [...(ctxMap.get(k) ?? []), l.value!]);
  }
  const byCtx = [...ctxMap.entries()].map(([k, v]) => ({ k, avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length), n: v.length })).sort((a, b) => b.n - a.n);

  // chart geometry
  const W = 640, H = 220, PL = 40, PR = 20, PT = 10, PB = 22;
  const yMax = Math.max(250, ...logs.map((l) => l.value!)) + 10;
  const yMin = Math.min(50, ...logs.map((l) => l.value!)) - 5;
  // start the axis at the first reading when there's less history than the range (no empty left side)
  const start = logs.length ? Math.max(since, startOfDay(logs[0].at)) : since;
  const span = Math.max(DAY, now - start);
  const spanDays = Math.ceil(span / DAY);
  const tickStep = spanDays <= 8 ? 1 : spanDays <= 16 ? 2 : 5;
  const x = (t: number) => PL + ((t - start) / span) * (W - PL - PR);
  const y = (v: number) => PT + (1 - (v - yMin) / (yMax - yMin)) * (H - PT - PB);
  const pts = logs.map((l) => [x(l.at), y(l.value!)] as const);
  const path = smooth(pts);
  const area = pts.length ? `${path} L${pts[pts.length - 1][0].toFixed(1)} ${H - PB} L${pts[0][0].toFixed(1)} ${H - PB} Z` : "";
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    pts.forEach((p, i) => Math.abs(p[0] - px) < Math.abs(pts[best][0] - px) && (best = i));
    setHover(pts.length ? best : null);
  };
  const hv = hover != null ? logs[hover] : null;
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
            <div className="relative">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-none" role="img" aria-label="Glucose chart with your target range shaded" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}>
              <defs>
                <linearGradient id="g-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#4DACFF" stopOpacity="0.22" />
                  <stop offset="1" stopColor="#4DACFF" stopOpacity="0" />
                </linearGradient>
              </defs>
              <rect x={PL} y={y(hi)} width={W - PL - PR} height={y(lo) - y(hi)} rx={8} fill="#45C37B" opacity={0.1} />
              {ticks.map((v) => (
                <g key={v}>
                  <line x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} stroke="#D9D6D0" strokeDasharray="3 4" />
                  <text x={PL - 6} y={y(v)} dy="0.35em" textAnchor="end" fontSize={11} fill="#8b8986">{fromMgdl(v, units)}</text>
                </g>
              ))}
              {Array.from({ length: spanDays + 1 }, (_, i) => i).filter((i) => i % tickStep === 0 && start + i * DAY <= now).map((i) => {
                const t = start + i * DAY;
                return <text key={i} x={x(t)} y={H - 4} textAnchor="middle" fontSize={10.5} fill="#8b8986">{new Date(t).toLocaleDateString([], { month: "numeric", day: "numeric" })}</text>;
              })}
              <motion.path key={`a${days}`} d={area} fill="url(#g-area)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.3 }} />
              <motion.path key={`l${days}`} d={path} fill="none" stroke="#4DACFF" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.19, 1, 0.22, 1] }} />
              {hv && <line x1={x(hv.at)} x2={x(hv.at)} y1={PT} y2={H - PB} stroke="#121212" strokeOpacity={0.15} strokeWidth={1} />}
              {/* plain dots, faded in as one group: per-dot motion components made hovering lag on 30 days */}
              <motion.g key={`d${days}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.5 }}>
                {pts.map(([cx, cy], i) => (
                  <circle key={logs[i].id ?? i} cx={cx} cy={cy} r={days === 30 ? 2.6 : 3.4} fill={DOT[band(logs[i].value!, lo, hi)]} stroke="#fff" strokeWidth={1.2} />
                ))}
              </motion.g>
              {hv && <circle cx={x(hv.at)} cy={y(hv.value!)} r={6} fill={DOT[band(hv.value!, lo, hi)]} stroke="#fff" strokeWidth={2.5} pointerEvents="none" />}
            </svg>
            <AnimatePresence>
              {hv && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                  className="pointer-events-none absolute top-0 rounded-[12px] bg-ink px-2.5 py-1.5 text-white shadow-lg"
                  style={{ left: `${(x(hv.at) / W) * 100}%`, transform: `translateX(${x(hv.at) / W > 0.8 ? "-100%" : x(hv.at) / W < 0.2 ? "0" : "-50%"})` }}
                >
                  <p className="font-display text-[16px] leading-tight font-semibold">{fromMgdl(hv.value!, units)} <span className="text-[11px] font-medium opacity-70">{unitLabel(units)}</span></p>
                  <p className="text-[11px] opacity-70 whitespace-nowrap">{relDay(hv.at)} {fmtTime(hv.at)}{hv.context && hv.context !== "random" ? ` · ${CTX_LABEL[hv.context]}` : ""}</p>
                </motion.div>
              )}
            </AnimatePresence>
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-3 px-1 text-[12px] text-ink-soft">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-green" /> In range {fromMgdl(lo, units)} to {fromMgdl(hi, units)}</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#F5B83D]" /> High</span>
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-orange" /> Low</span>
          </div>
        </section>

        {/* Stats */}
        {s.count > 0 && (
          <section className="grid grid-cols-2 gap-3 @2xl:grid-cols-4" aria-label={`Summary, compared with the ${days} days before`}>
            {[
              { l: "Average", v: fromMgdl(s.avg, units), u: unitLabel(units), d: prev.count ? s.avg - prev.avg : null, good: "down" as const },
              { l: "Time in range", v: `${s.tir}%`, u: `${s.count} readings`, d: prev.count ? s.tir - prev.tir : null, good: "up" as const, pct: true },
              { l: "Lowest", v: fromMgdl(s.min, units), u: unitLabel(units), d: null },
              { l: "Highest", v: fromMgdl(s.max, units), u: unitLabel(units), d: null },
            ].map((c, i) => {
              const better = c.d == null || c.d === 0 ? null : (c.good === "down") === c.d < 0;
              return (
                <motion.div key={c.l} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.5, ease: [0.19, 1, 0.22, 1] }} className="rounded-[22px] bg-bg-soft p-4">
                  <p className="text-[13px] font-medium text-ink-soft">{c.l}</p>
                  <p className="mt-1 font-display text-[28px] leading-none font-semibold tracking-[-0.02em]">{c.v}</p>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[12px]">
                    <span className="text-ink-soft">{c.u}</span>
                    {c.d != null && c.d !== 0 && (
                      <span className={cn("rounded-full px-1.5 py-px font-semibold", better ? "bg-[#e6f6ec] text-green-ink" : "bg-[#fff1e6] text-orange-ink")}>
                        {c.d > 0 ? "▲" : "▼"} {Math.abs(c.pct ? c.d : fromMgdl(Math.abs(c.d), units))}{c.pct ? "%" : ""}
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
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
          <div className="mt-2 space-y-4">
            {groupByDay([...logs].reverse().slice(0, 80)).map(([day, items]) => (
              <div key={day}>
                <p className="px-1 pb-1.5 text-[12.5px] font-semibold text-ink-soft">{day}</p>
                <ul className="overflow-hidden rounded-[20px] bg-bg-soft">
                  {items.map((l) => {
                    const b = band(l.value!, lo, hi);
                    return (
                      <li key={l.id} className="group flex items-center gap-3 border-b border-white px-4 py-3 last:border-0">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DOT[b] }} />
                        <span className="w-[64px] text-[13px] text-ink-soft tabular-nums">{fmtTime(l.at)}</span>
                        {editId === l.id ? (
                          <input
                            autoFocus
                            type="number"
                            inputMode="decimal"
                            defaultValue={fromMgdl(l.value!, units)}
                            onBlur={async (e) => {
                              const mg = toMgdl(parseFloat(e.target.value), units);
                              if (isFinite(mg) && mg >= 20 && mg <= 700) await db.logs.update(l.id!, { value: mg });
                              setEditId(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                              if (e.key === "Escape") setEditId(null);
                            }}
                            className="h-8 w-20 rounded-[10px] bg-white px-2 font-display text-[17px] font-semibold ring-1 ring-ink/15"
                            aria-label="Edit reading"
                          />
                        ) : (
                        <span className="font-display text-[18px] font-semibold tabular-nums">{fromMgdl(l.value!, units)}</span>
                        )}
                        <span className="text-[12.5px] text-ink-soft">{unitLabel(units)}</span>
                        <span className="min-w-0 flex-1 truncate text-right text-[13px] text-ink-soft">{l.context && l.context !== "random" ? CTX_LABEL[l.context] : ""}</span>
                        <Chip tone={bandTone[b]} className="hidden h-7 text-[12px] @md:inline-flex">{bandLabel[b]}</Chip>
                        <span className="flex items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100">
                          <button aria-label="Edit reading" onClick={() => setEditId(l.id!)} className="press flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-white hover:text-ink"><Pencil size={14} /></button>
                          <button
                            aria-label="Delete reading"
                            onClick={async () => {
                              if (confirm(`Delete the ${fromMgdl(l.value!, units)} reading from ${relDay(l.at)} ${fmtTime(l.at)}?`)) await db.logs.delete(l.id!);
                            }}
                            className="press flex h-8 w-8 items-center justify-center rounded-full text-ink-soft hover:bg-white hover:text-orange-ink"
                          >
                            <Trash2 size={14} />
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>
      <QuickAdd open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

/** Monotone cubic curve (Fritsch–Carlson): smooth, passes through every reading and never
 *  overshoots between them, so the line can't invent highs or lows that didn't happen. */
function smooth(p: readonly (readonly [number, number])[]) {
  const n = p.length;
  if (!n) return "";
  if (n < 3) return p.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ");
  const dx: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(Math.max(1e-6, p[i + 1][0] - p[i][0]));
    m.push((p[i + 1][1] - p[i][1]) / dx[i]);
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]));
  t.push(m[n - 2]);
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${(p[i][0] + h).toFixed(1)} ${(p[i][1] + t[i] * h).toFixed(1)} ${(p[i + 1][0] - h).toFixed(1)} ${(p[i + 1][1] - t[i + 1] * h).toFixed(1)} ${p[i + 1][0].toFixed(1)} ${p[i + 1][1].toFixed(1)}`;
  }
  return d;
}

function groupByDay(items: LogEntry[]) {
  const m = new Map<string, LogEntry[]>();
  for (const l of items) {
    const k = relDay(l.at);
    m.set(k, [...(m.get(k) ?? []), l]);
  }
  return [...m.entries()];
}
