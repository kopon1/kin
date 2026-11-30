import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import { CalendarDays, Camera, Check, ChevronRight, Droplets, FileText, HeartPulse, MessageCircle, Minus, Plus, RefreshCw } from "lucide-react";
import { db } from "@/lib/db";
import { useMeds, useNow, useProfile } from "@/lib/hooks";
import { doseSlotsFor, glucoseStatsFrom, waterToday } from "@/lib/stats";
import { getBriefing } from "@/lib/assistant";
import { DAY, HOUR, fmtTime, partOfDay, relDay, startOfDay } from "@/lib/time";
import { band, bandLabel, bandTone, fromMgdl, unitLabel } from "@/lib/units";
import { LOW_ALERT } from "@/lib/safety";
import type { Source } from "@/lib/types";
import { Kin } from "@/components/kin/Kin";
import { Chip } from "@/components/ui/Chip";
import { IconCircle } from "@/components/ui/IconCircle";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { TIRRing, Progress } from "../Ring";
import { SafetyCard } from "../SafetyCard";
import { markDose, undoDose, addWater, removeLastWater } from "../actions";
import { World } from "../World";
import { ScanSheet } from "../ScanSheet";
import { AvatarMenu } from "../AvatarMenu";
import { NotificationBell } from "../NotificationBell";
import { Tour } from "../Tour";
import { QuickAdd } from "./Log";
import type { Nav } from "../nav";
import { cn } from "@/lib/cn";

// Cards rise in once per session; later visits show the dashboard straight away (the tab fade covers it).
let introPlayed = false;
let briefCache: { text: string; source: Source } | null = null;
const rise = (i: number) =>
  introPlayed
    ? { initial: false as const }
    : {
        initial: { opacity: 0, y: 16 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.8, ease: [0.19, 1, 0.22, 1] as const, delay: 0.05 + i * 0.06 },
      };

export function Home({ nav }: { nav: Nav }) {
  const now = useNow();
  const profile = useProfile();
  const meds = useMeds();
  const logsQ = useLiveQuery(() => db.logs.where("at").above(Date.now() - 7 * DAY).toArray(), []);
  const logs = logsQ ?? [];
  const nextAppt = useLiveQuery(() => db.appointments.where("at").above(Date.now()).first(), []);
  const [brief, setBrief] = useState<{ text: string; source: Source } | null>(briefCache);
  const [briefLoading, setBriefLoading] = useState(false);
  const [logging, setLogging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [view, setViewState] = useState<"cards" | "world">(() => (typeof localStorage !== "undefined" && localStorage.getItem("kin-home-view") === "world" ? "world" : "cards"));

  const setView = (v: "cards" | "world") => {
    setViewState(v);
    try {
      localStorage.setItem("kin-home-view", v);
    } catch {}
  };
  useEffect(() => {
    const toCards = () => setViewState("cards");
    const toWorld = () => setView("world");
    window.addEventListener("kin:tour", toCards);
    window.addEventListener("kin:view-world", toWorld);
    return () => {
      window.removeEventListener("kin:tour", toCards);
      window.removeEventListener("kin:view-world", toWorld);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    getBriefing().then((b) => {
      briefCache = b;
      if (alive) setBrief(b);
    });
    return () => {
      alive = false;
    };
  }, []);
  const ready = logsQ !== undefined && profile !== null;
  const firstVisit = !introPlayed;
  // Clip Kin only while he peeks up from behind the card, so later reactions (jumps, confetti) aren't cut off.
  const [peeking, setPeeking] = useState(firstVisit);
  useEffect(() => {
    if (!peeking) return;
    const t = setTimeout(() => setPeeking(false), 1400);
    return () => clearTimeout(t);
  }, [peeking]);
  useEffect(() => {
    if (ready) setTimeout(() => (introPlayed = true), 50);
  }, [ready]);

  const units = profile?.units ?? "mgdl";
  const stats = glucoseStatsFrom(logs, profile?.targetLow, profile?.targetHigh);
  const latest = stats.latest;
  const latestBand = latest ? band(latest.value!, profile?.targetLow, profile?.targetHigh) : null;
  const slots = doseSlotsFor(now, meds, logs, now);
  const water = waterToday(logs, now);
  const goal = profile?.waterGoalMl ?? 2000;
  const recentLow = latest && latest.value! < 70 && now - latest.at < HOUR;
  const firstName = profile?.name?.split(" ")[0] ?? "";

  // Wait for local data so the first frame is the real dashboard (no empty-state flash, no re-peek).
  if (!ready) return <div className="min-h-[70vh]" aria-busy="true" />;

  return (
    <div className="flex flex-col gap-4 px-4 pt-3 pb-8 @3xl:grid @3xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] @3xl:items-start @3xl:gap-x-6 @3xl:gap-y-5 @3xl:px-10 @3xl:pt-10">
      <motion.header {...rise(0)} className="flex items-center justify-between px-1 @3xl:col-span-2">
        <div>
          <p className="text-[14px] font-medium text-ink-soft">
            {new Date(now).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="font-display text-[28px] leading-tight font-semibold tracking-[-0.03em] @3xl:text-[40px]">
            Good {partOfDay(now)}{firstName ? `, ${firstName}` : ""}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell nav={nav} />
          <AvatarMenu profile={profile} nav={nav} />
        </div>
      </motion.header>

      {recentLow && <div className="@3xl:col-span-2"><SafetyCard alert={LOW_ALERT} /></div>}

      {/* Dashboard | World */}
      <div className="order-0 flex px-1 @3xl:col-span-2" data-tour="view-toggle">
        <div className="relative flex rounded-full bg-btn-soft p-1" role="tablist" aria-label="Home view">
          {(["cards", "world"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={cn("relative z-10 h-9 rounded-full px-4 text-[14px] font-semibold transition-colors", view === v ? "text-white" : "text-ink-soft")}
            >
              {view === v && <motion.span layoutId="home-view-pill" className="absolute inset-0 -z-10 rounded-full bg-btn" transition={{ type: "spring", damping: 30, stiffness: 420 }} />}
              {v === "cards" ? "Dashboard" : "Kin's world"}
            </button>
          ))}
        </div>
      </div>

      {view === "world" ? (
        <motion.div key="world" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }} className="order-1 @3xl:order-none @3xl:col-span-2">
          <World nav={nav} onLog={() => setLogging(true)} />
        </motion.div>
      ) : (
      <>
      {/* Left column on wide screens; "contents" keeps phone order via order-* */}
      <div className="contents @3xl:flex @3xl:flex-col @3xl:gap-5">
      {/* Briefing: Kin peeks over the card and speaks first */}
      <motion.section {...rise(1)} className="relative order-1 pt-[66px] @3xl:order-none" aria-label="Today's briefing from Kin" data-tour="briefing">
        <div className={cn("pointer-events-none absolute inset-x-0 top-0 h-[84px] [&_svg]:pointer-events-auto", peeking && "overflow-hidden")}>
          <div className="absolute bottom-[-12px] left-6" data-tour="kin">
            <Kin size={96} action={firstVisit ? "peek" : undefined} mood={latestBand === "low" ? "concerned" : "idle"} followPointer listen playful />
          </div>
        </div>
        <div className="relative rounded-[28px] bg-[#e5f2ff] p-5 @3xl:p-7">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-blue-ink">Kin · today&apos;s briefing</p>
            <div className="flex items-center gap-1">
              {brief && <SourceBadge source={brief.source} />}
              <button
                aria-label="Refresh briefing"
                className="press flex h-8 w-8 items-center justify-center rounded-full text-blue-ink hover:bg-white/60"
                onClick={async () => {
                  setBriefLoading(true);
                  setBrief((briefCache = await getBriefing(true)));
                  setBriefLoading(false);
                }}
              >
                <RefreshCw size={15} className={briefLoading ? "animate-spin" : ""} />
              </button>
            </div>
          </div>
          <p className="mt-2 min-h-[48px] text-[16.5px] leading-[1.5] text-ink @3xl:text-[18px]" aria-live="polite">
            {brief ? brief.text : <span className="shimmer text-ink-soft">Kin is reading your week…</span>}
          </p>
          <button onClick={() => nav.setTab("chat")} className="press mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[14px] font-semibold">
            <MessageCircle size={15} /> Reply to Kin
          </button>
        </div>
      </motion.section>

      {/* Meds */}
      <motion.section {...rise(3)} className="order-3 rounded-[28px] bg-bg-soft p-5 @3xl:order-none" aria-label="Today's meds" data-tour="meds">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-[18px] font-semibold">Today&apos;s meds</h2>
          <button className="press text-[14px] font-medium text-blue-ink" onClick={() => nav.setTab("meds")}>See all</button>
        </div>
        {slots.length === 0 ? (
          <p className="text-[14px] text-ink-soft">No meds yet. Add them in the Meds tab.</p>
        ) : (
          <ul className="space-y-2">
            {slots.map((s) => {
              const done = s.status === "taken";
              return (
                <li key={`${s.med.id}-${s.time}`} className="flex items-center gap-3 rounded-[18px] bg-white px-3 py-2.5">
                  <button
                    onClick={() => (done ? undoDose(s) : markDose(s))}
                    aria-label={done ? `Undo ${s.med.name} ${s.time}` : `Mark ${s.med.name} ${s.time} taken`}
                    className={cn(
                      "press flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-2 transition-colors",
                      done ? "bg-green text-white ring-green" : "ring-line text-transparent hover:ring-green",
                    )}
                  >
                    <Check size={18} strokeWidth={3} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cn("font-medium", done && "text-ink-soft line-through decoration-1")}>{s.med.name} <span className="text-ink-soft">{s.med.dose}</span></p>
                    <p className="text-[12.5px] text-ink-soft">
                      {fmtTime(s.scheduledAt)}
                      {done && s.log ? ` · taken ${fmtTime(s.log.at)}` : ""}
                    </p>
                  </div>
                  <Chip
                    className="h-7 text-[12px]"
                    tone={s.status === "taken" ? "green" : s.status === "missed" ? "orange" : s.status === "due" ? "blue" : s.status === "skipped" ? "amber" : "neutral"}
                  >
                    {s.status === "due" ? "Due now" : s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                  </Chip>
                </li>
              );
            })}
          </ul>
        )}
      </motion.section>

      </div>

      {/* Right column on wide screens */}
      <div className="contents @3xl:flex @3xl:flex-col @3xl:gap-5">
      {/* Glucose */}
      <motion.button {...rise(2)} onClick={() => nav.open({ name: "glucose" })} className="press order-2 flex items-center gap-4 rounded-[28px] bg-bg-soft p-5 text-left transition-colors hover:bg-[#f1efeb] @3xl:order-none" aria-label="Glucose: open history" data-tour="glucose">
        <TIRRing tir={stats.tir} below={stats.below} above={stats.above} size={108}>
          <span className={cn("font-display leading-none font-semibold tracking-[-0.03em] tabular-nums", stats.tir >= 100 ? "text-[20px]" : "text-[24px]")}>{stats.count ? `${stats.tir}%` : "–"}</span>
          <span className="text-[11px] leading-tight text-ink-soft">in range</span>
          <span className="text-[10.5px] leading-tight text-ink-soft">7 days</span>
        </TIRRing>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-ink-soft">Latest glucose</p>
          {latest ? (
            <>
              <p className="font-display text-[34px] leading-none font-semibold tracking-[-0.03em]">
                {fromMgdl(latest.value!, units)}
                <span className="ml-1 text-[14px] font-medium text-ink-soft">{unitLabel(units)}</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Chip tone={bandTone[latestBand!]} className="h-7 text-[12.5px]">{bandLabel[latestBand!]}</Chip>
                <span className="text-[12.5px] text-ink-soft">{relDay(latest.at)} {fmtTime(latest.at)}</span>
              </div>
              <Spark logs={logs} low={profile?.targetLow ?? 70} high={profile?.targetHigh ?? 180} />
              <p className="mt-1 text-[12.5px] text-ink-soft tabular-nums">
                7-day avg {fromMgdl(stats.avg, units)}{stats.count >= 14 && <> · est. A1C <span className="font-semibold text-ink">{(3.31 + 0.02392 * stats.avg).toFixed(1)}%</span></>}
              </p>
            </>
          ) : (
            <p className="mt-1 text-[14px] text-ink-soft">No readings yet. Tell Kin your number.</p>
          )}
        </div>
        <ChevronRight size={20} className="shrink-0 self-center text-ink-soft" />
      </motion.button>

      {/* Water + appointment */}
      <motion.div {...rise(4)} className="order-4 grid grid-cols-2 gap-3 @3xl:order-none">
        <section className="flex flex-col rounded-[28px] bg-bg-soft p-4" aria-label="Water" data-tour="water">
          <button onClick={() => nav.open({ name: "water" })} className="press text-left" aria-label="Water: open tracker">
            <div className="flex items-center gap-2">
              <IconCircle tone="blue" size={32}><Droplets size={16} /></IconCircle>
              <span className="flex-1 text-[13.5px] font-semibold">Water</span>
              <ChevronRight size={18} className="text-ink-soft" />
            </div>
            <p className="mt-3 font-display text-[22px] leading-none font-semibold">{(water / 1000).toFixed(1)} <span className="text-[13px] font-medium text-ink-soft">/ {goal / 1000} L</span></p>
            <div className="mt-2.5"><Progress value={water / goal} label="Water today" /></div>
          </button>
          <div className="mt-3 flex items-center gap-2">
            <button onClick={() => removeLastWater()} disabled={water <= 0} className="press flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white disabled:opacity-40" aria-label="Remove a glass of water">
              <Minus size={16} />
            </button>
            <button onClick={() => addWater(250)} className="press flex h-9 flex-1 items-center justify-center gap-1 rounded-full bg-white text-[13px] font-semibold" aria-label="Add a glass of water">
              <Plus size={15} /> Glass
            </button>
          </div>
        </section>
        <button onClick={() => (nextAppt ? nav.open({ name: "appointment", id: nextAppt.id! }) : nav.setTab("calendar"))} className="press flex flex-col items-stretch justify-start rounded-[28px] bg-bg-soft p-4 text-left" aria-label="Next appointment">
          <div className="flex items-center gap-2">
            <IconCircle tone="orange" size={32}><CalendarDays size={16} /></IconCircle>
            <span className="flex-1 text-[13.5px] font-semibold">Next visit</span>
            <ChevronRight size={18} className="text-ink-soft" />
          </div>
          {nextAppt ? (
            <>
              <p className="mt-3 text-[12.5px] font-semibold text-orange-ink">{relDay(nextAppt.at)} · {fmtTime(nextAppt.at)}</p>
              <p className="line-clamp-2 text-[14.5px] leading-snug font-medium">{nextAppt.title}</p>
            </>
          ) : (
            <p className="mt-3 text-[14px] text-ink-soft">No upcoming appointments</p>
          )}
        </button>
      </motion.div>

      {/* Quick actions */}
      <motion.section {...rise(5)} className="order-5 @3xl:order-none" aria-label="Quick actions" data-tour="actions">
        <div className="grid grid-cols-5 gap-2">
          {[
            { label: "Log", icon: <Plus size={20} />, tone: "ink" as const, on: () => nav.open({ name: "log" }) },
            { label: "Check in", icon: <HeartPulse size={20} />, tone: "green" as const, on: () => nav.open({ name: "checkin" }) },
            { label: "Ask Kin", icon: <MessageCircle size={20} />, tone: "blue" as const, on: () => nav.setTab("chat") },
            { label: "Scan", icon: <Camera size={20} />, tone: "purple" as const, on: () => setScanning(true) },
            { label: "Summary", icon: <FileText size={20} />, tone: "butter" as const, on: () => nav.open({ name: "summary" }) },
          ].map((a) => (
            <button key={a.label} onClick={a.on} className="press flex flex-col items-center gap-1.5 rounded-[22px] bg-bg-soft py-3">
              <IconCircle tone={a.tone} size={42}>{a.icon}</IconCircle>
              <span className="text-[12.5px] font-semibold">{a.label}</span>
            </button>
          ))}
        </div>
      </motion.section>

      <button onClick={() => nav.open({ name: "memory" })} className="press order-6 flex w-full @3xl:order-none items-center justify-between rounded-[22px] px-4 py-3 text-left ring-1 ring-line hover:bg-bg-soft">
        <span className="text-[14px]"><b className="font-semibold">What Kin remembers</b> <span className="text-ink-soft">· see, edit, delete</span></span>
        <ChevronRight size={18} className="text-ink-soft" />
      </button>
      </div>
      </>
      )}
      <span className="sr-only">{startOfDay(now)}</span>
      <QuickAdd open={logging} onClose={() => setLogging(false)} />
      <ScanSheet open={scanning} onClose={() => setScanning(false)} />
      <Tour />
    </div>
  );
}

/** Tiny 7-day glucose trace over the target band, coloured by band at each reading. */
function Spark({ logs, low, high }: { logs: { type: string; at: number; value?: number }[]; low: number; high: number }) {
  const g = logs.filter((l) => l.type === "glucose" && typeof l.value === "number").sort((a, b) => a.at - b.at);
  if (g.length < 3) return null;
  const W = 200, H = 34, lo = 40, hi = 320;
  const t0 = g[0].at, t1 = g[g.length - 1].at || t0 + 1;
  const x = (t: number) => ((t - t0) / Math.max(1, t1 - t0)) * W;
  const y = (v: number) => H - ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * H;
  const color = (v: number) => (v < low ? "#FF5A1F" : v > high ? "#E0A31A" : "#45C37B");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-2.5 h-[34px] w-full" aria-hidden>
      <rect x={0} y={y(high)} width={W} height={y(low) - y(high)} rx={4} fill="#45C37B" opacity={0.12} />
      <polyline points={g.map((l) => `${x(l.at)},${y(l.value!)}`).join(" ")} fill="none" stroke="#2E2D2C" strokeOpacity={0.25} strokeWidth={1} vectorEffect="non-scaling-stroke" />
      {g.map((l, i) => <circle key={i} cx={x(l.at)} cy={y(l.value!)} r={1.6} fill={color(l.value!)} />)}
    </svg>
  );
}
