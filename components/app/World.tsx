/* Kin's World: the dashboard as a little living place.
 * Every companion stands for one part of the user's health and shows its live status. Tap one to
 * see the details and act (it reacts too). The scene follows the day: sky by time of day, a pond
 * that fills with today's water, a rain cloud over Kin when glucose is out of range.
 */
import { useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { db } from "@/lib/db";
import { useMeds, useNow, useProfile } from "@/lib/hooks";
import { DAY, HOUR, dayKey, fmtTime, relDay, startOfDay } from "@/lib/time";
import { doseSlotsFor, glucoseStatsFrom, waterToday } from "@/lib/stats";
import { band, bandLabel, fromMgdl, unitLabel } from "@/lib/units";
import { kinReact } from "@/lib/kinBus";
import { Kin } from "@/components/kin/Kin";
import { Bee, CalendarBuddy, GlassBuddy, HeartBuddy, PillBuddy, PlateBuddy, Standalone, StarBuddy } from "@/components/art/Companions";
import { addWater, markDose } from "./actions";
import type { Nav } from "./nav";
import { cn } from "@/lib/cn";

type Who = "kin" | "water" | "meds" | "checkin" | "visit" | "meal" | "streak";
type Tone = "good" | "warn" | "calm";

export function World({ nav, onLog }: { nav: Nav; onLog: () => void }) {
  const now = useNow();
  const profile = useProfile();
  const meds = useMeds();
  const logs = useLiveQuery(() => db.logs.where("at").above(Date.now() - 7 * DAY).toArray(), [], []);
  const nextAppt = useLiveQuery(() => db.appointments.where("at").above(Date.now()).first(), []);
  const checkin = useLiveQuery(() => db.checkins.where("date").equals(dayKey()).first(), []);
  const [open, setOpen] = useState<Who | null>(null);
  const [poke, setPoke] = useState<{ who: Who; key: number } | null>(null);

  const units = profile?.units ?? "mgdl";
  const lo = profile?.targetLow ?? 70, hi = profile?.targetHigh ?? 180;
  const stats = glucoseStatsFrom(logs, lo, hi);
  const latest = stats.latest;
  const gBand = latest ? band(latest.value!, lo, hi) : null;
  const outOfRangeRecently = !!latest && gBand !== "in" && now - latest.at < 6 * HOUR;
  const slots = doseSlotsFor(now, meds, logs, now);
  const taken = slots.filter((s) => s.status === "taken").length;
  const pending = slots.find((s) => s.status === "due" || s.status === "missed");
  const nextSlot = slots.find((s) => s.status === "upcoming");
  const water = waterToday(logs, now);
  const goal = profile?.waterGoalMl ?? 2000;
  const today = startOfDay(now);
  const meals = logs.filter((l) => l.type === "meal" && l.at >= today);
  const lastMeal = meals.sort((a, b) => b.at - a.at)[0];
  const streak = (() => {
    let n = 0;
    for (let d = 1; d <= 7; d++) {
      const day = today - d * DAY;
      const s = doseSlotsFor(day, meds, logs, day + DAY - 1);
      if (s.length && s.every((x) => x.status === "taken")) n++;
      else break;
    }
    return n;
  })();

  const hour = new Date(now).getHours();
  const tod = hour < 6 || hour >= 20 ? "night" : hour < 10 ? "morning" : hour < 17 ? "day" : "evening";
  const SKY = {
    morning: ["#BFE3FF", "#FFF1D6"],
    day: ["#86CBFF", "#E3F4FF"],
    evening: ["#FFA77A", "#FFE0B8"],
    night: ["#22305A", "#46598E"],
  }[tod];

  // status for each companion
  const S: Record<Who, { tone: Tone; badge: string; title: string; line: string; actions: { label: string; on: () => void; primary?: boolean }[] }> = {
    kin: {
      tone: !latest ? "calm" : gBand === "in" ? "good" : "warn",
      badge: latest ? `${fromMgdl(latest.value!, units)}` : "–",
      title: "Glucose · Kin",
      line: latest
        ? `${fromMgdl(latest.value!, units)} ${unitLabel(units)}, ${bandLabel[gBand!].toLowerCase()}, ${relDay(latest.at).toLowerCase()} at ${fmtTime(latest.at)}. ${stats.tir}% in range this week.`
        : "No readings yet. Tell me your number and I'll keep track.",
      actions: [
        { label: "Log a reading", on: onLog, primary: true },
        { label: "History", on: () => nav.open({ name: "glucose" }) },
      ],
    },
    water: {
      tone: water >= goal ? "good" : water >= goal / 2 ? "calm" : "warn",
      badge: `${(water / 1000).toFixed(1)} L`,
      title: "Water · Sip",
      line: water >= goal ? `Goal reached: ${(water / 1000).toFixed(1)} of ${goal / 1000} L. The pond is full!` : `${(water / 1000).toFixed(1)} of ${goal / 1000} L today. ${Math.ceil((goal - water) / 250)} more glasses fills the pond.`,
      actions: [
        { label: "+ Glass", on: () => addWater(250), primary: true },
        { label: "Tracker", on: () => nav.open({ name: "water" }) },
      ],
    },
    meds: {
      tone: pending ? "warn" : slots.length && taken === slots.length ? "good" : "calm",
      badge: slots.length ? `${taken}/${slots.length}` : "–",
      title: "Meds · Pip",
      line: pending
        ? `${pending.med.name} ${pending.med.dose} at ${fmtTime(pending.scheduledAt)} is ${pending.status === "missed" ? "not logged yet" : "due now"}.`
        : nextSlot
          ? `All caught up. Next: ${nextSlot.med.name} at ${fmtTime(nextSlot.scheduledAt)}.`
          : slots.length
            ? "Every dose today is done. Nice work."
            : "No meds set up yet.",
      actions: [
        ...(pending ? [{ label: `Mark ${pending.med.name} taken`, on: () => markDose(pending), primary: true }] : []),
        { label: "All meds", on: () => nav.setTab("meds"), primary: !pending },
      ],
    },
    checkin: {
      tone: checkin ? "good" : hour >= 17 ? "warn" : "calm",
      badge: checkin ? `${checkin.mood}/5` : "?",
      title: "Check-in · Bea",
      line: checkin ? `You checked in today: mood ${checkin.mood}/5, energy ${checkin.energy}/5, ${checkin.sleepHours} h sleep.` : "Thirty seconds on mood, energy, stress and sleep helps Kin spot patterns.",
      actions: [{ label: checkin ? "Update check-in" : "Check in now", on: () => nav.open({ name: "checkin" }), primary: true }],
    },
    visit: {
      tone: nextAppt && nextAppt.at - now < 2 * DAY ? "warn" : "calm",
      badge: nextAppt ? relDay(nextAppt.at).replace(/,.*/, "") : "–",
      title: "Visits · Cal",
      line: nextAppt ? `${nextAppt.title}, ${relDay(nextAppt.at)} at ${fmtTime(nextAppt.at)}.` : "No visits coming up.",
      actions: nextAppt
        ? [{ label: "Prep with Kin", on: () => nav.open({ name: "appointment", id: nextAppt.id! }), primary: true }, { label: "Calendar", on: () => nav.setTab("calendar") }]
        : [{ label: "Calendar", on: () => nav.setTab("calendar"), primary: true }],
    },
    meal: {
      tone: meals.length ? "good" : "calm",
      badge: `${meals.length}`,
      title: "Meals · Plato",
      line: lastMeal ? `Last meal: ${lastMeal.text ?? "logged"} at ${fmtTime(lastMeal.at)}. ${meals.length} logged today.` : "Nothing logged yet today. Tell Kin what you ate.",
      actions: [{ label: "Log a meal", on: onLog, primary: true }, { label: "Ask Kin", on: () => nav.ask("What should I eat for my next meal?") }],
    },
    streak: {
      tone: streak >= 3 ? "good" : "calm",
      badge: `${streak}d`,
      title: "Streak · Star",
      line: streak ? `${streak} day${streak === 1 ? "" : "s"} in a row with every dose taken.` : "Take every dose today to start a streak.",
      actions: [{ label: "All meds", on: () => nav.setTab("meds"), primary: true }],
    },
  };

  const tap = (who: Who) => {
    setOpen(who);
    setPoke({ who, key: Date.now() });
    const t = S[who].tone;
    if (who === "kin") kinReact(t === "good" ? "love" : t === "warn" ? "surprise" : "success");
  };

  const night = tod === "night";
  const pond = Math.min(1, water / goal);

  return (
    <div className="relative overflow-hidden rounded-[32px] bg-white @container" aria-label="Kin's world: your health as a little place">
      <div className="relative aspect-[6/7] w-full @lg:aspect-[16/11] @3xl:aspect-[16/9]">
        {/* ── backdrop: sky, sun/moon, clouds, hills, trees ── */}
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <defs>
            <linearGradient id="w-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={SKY[0]} />
              <stop offset="0.6" stopColor={SKY[1]} />
            </linearGradient>
          </defs>
          <rect width="1000" height="1000" fill="url(#w-sky)" />
          {night &&
            Array.from({ length: 26 }, (_, i) => (
              <circle key={i} cx={(i * 137) % 1000} cy={40 + ((i * 71) % 380)} r={i % 4 ? 1.6 : 2.6} fill="#fff" className="animate-pulse" style={{ animationDelay: `${(i % 7) * 0.4}s`, animationDuration: "3s" }} />
            ))}
          <g className="origin-center animate-[spin_60s_linear_infinite]" style={{ transformBox: "fill-box" }}>
            <circle cx={800} cy={300} r={night ? 42 : 54} fill={night ? "#F5F1E0" : "#FFD27A"} />
          </g>
          {!night && <circle cx={800} cy={300} r={80} fill="#FFD27A" opacity={0.25} className="animate-pulse" />}
          {night && <circle cx={816} cy={290} r={36} fill={SKY[0]} />}
          {[
            [120, 300, 0.9, 70], [520, 250, 0.7, 95], [380, 380, 0.55, 80],
          ].map(([x, y, s, dur], i) => (
            <g key={i} style={{ animation: `cloud ${dur}s linear infinite`, animationDelay: `${-i * 23}s` }}>
              <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity={night ? 0.25 : 0.92}>
                <ellipse cx={0} cy={0} rx={70} ry={30} />
                <ellipse cx={-40} cy={8} rx={44} ry={24} />
                <ellipse cx={44} cy={10} rx={50} ry={22} />
              </g>
            </g>
          ))}
          {/* far hills */}
          <path d="M0 560 C140 470 300 500 420 540 C560 470 760 470 1000 540 V1000 H0 Z" fill={night ? "#2F5A49" : "#9ADBA9"} />
          {/* trees */}
          {[[90, 560, 1], [930, 560, 1.15], [600, 520, 0.8]].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`} className="buddy-sway" style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animationDuration: `${4 + i}s` }}>
              <rect x={-7} y={-10} width={14} height={60} rx={6} fill="#8A5A3B" />
              <circle cx={0} cy={-40} r={46} fill={night ? "#24503F" : "#45C37B"} />
              <circle cx={-14} cy={-52} r={20} fill={night ? "#2E6450" : "#62D394"} />
            </g>
          ))}
          {/* near hill + path */}
          <path d="M0 660 C200 600 420 640 560 620 C740 596 880 630 1000 610 V1000 H0 Z" fill={night ? "#3B7258" : "#7ED08F"} />
          <path d="M480 1000 C500 880 560 800 520 700 C510 676 540 650 570 640" stroke={night ? "#8C7B5E" : "#F1E3C6"} strokeWidth={46} fill="none" strokeLinecap="round" />
          {Array.from({ length: 18 }, (_, i) => (
            <circle key={i} cx={(i * 211) % 1000} cy={700 + ((i * 97) % 280)} r={6} fill={["#FFD27A", "#FF8FB1", "#fff"][i % 3]} />
          ))}
        </svg>

        {/* ── pond: fills with today's water ── */}
        <div className="absolute" style={{ left: "6%", top: "74%", width: "38%", height: "16%" }}>
          <svg viewBox="0 0 200 80" className="h-full w-full overflow-visible" aria-hidden>
            <defs>
              <clipPath id="w-pond"><ellipse cx={100} cy={40} rx={96} ry={34} /></clipPath>
            </defs>
            <ellipse cx={100} cy={42} rx={100} ry={37} fill={night ? "#5E5240" : "#D9C49B"} />
            <ellipse cx={100} cy={40} rx={96} ry={34} fill={night ? "#2A3B55" : "#CFE6FF"} />
            <g clipPath="url(#w-pond)">
              <motion.g initial={false} animate={{ y: 74 - pond * 66 }} transition={{ type: "spring", damping: 20, stiffness: 120 }}>
                <g style={{ animation: "wave 2.4s linear infinite" }}>
                  <path d="M0 4 Q12.5 0 25 4 T50 4 T75 4 T100 4 T125 4 T150 4 T175 4 T200 4 T225 4 T250 4 T275 4 T300 4 T325 4 T350 4 T375 4 T400 4 V100 H0 Z" fill="#4DACFF" />
                </g>
              </motion.g>
              <ellipse cx={70} cy={30} rx={18} ry={4} fill="#fff" opacity={0.35} className="animate-pulse" />
            </g>
          </svg>
        </div>

        {/* ── rain cloud over Kin when glucose is out of range ── */}
        <AnimatePresence>
          {outOfRangeRecently && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute" style={{ left: "50%", top: "40%", transform: "translateX(-50%)" }}>
              <svg width={120} height={90} viewBox="0 0 120 90" aria-hidden>
                <g fill="#B7C3D6">
                  <ellipse cx={60} cy={30} rx={40} ry={20} />
                  <ellipse cx={34} cy={36} rx={24} ry={15} />
                  <ellipse cx={86} cy={37} rx={26} ry={14} />
                </g>
                {[36, 54, 72, 88].map((x, i) => (
                  <path key={i} d={`M${x} 56 l-3 10`} stroke="#7EC4FF" strokeWidth={3} strokeLinecap="round" style={{ animation: "rain 0.9s linear infinite", animationDelay: `${i * 0.2}s` }} />
                ))}
              </svg>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── the bee wanders ── */}
        <div className="pointer-events-none absolute" style={{ left: "60%", top: "34%", animation: "bee-path 14s ease-in-out infinite" }} aria-hidden>
          <Standalone size={46}><Bee s={1.2} /></Standalone>
        </div>

        {/* ── companions ── */}
        <Spot who="streak" x={60} y={52} size={0.8} s={S.streak} onTap={tap} poke={poke}><StarBuddy /></Spot>
        <Spot who="checkin" x={30} y={60} s={S.checkin} onTap={tap} poke={poke}><HeartBuddy happy={!!checkin && checkin.mood >= 3} /></Spot>
        <Spot who="visit" x={80} y={58} s={S.visit} onTap={tap} poke={poke}><CalendarBuddy /></Spot>
        <Spot who="water" x={14} y={80} s={S.water} onTap={tap} poke={poke}><GlassBuddy /></Spot>
        <Spot who="meds" x={72} y={78} s={S.meds} onTap={tap} poke={poke}><PillBuddy /></Spot>
        <Spot who="meal" x={89} y={90} size={0.9} s={S.meal} onTap={tap} poke={poke}><PlateBuddy /></Spot>
        <div className="absolute" style={{ left: "50%", top: "77%", transform: "translate(-50%, -100%)" }}>
          <button onClick={() => tap("kin")} className="press relative block" aria-label={`Kin, glucose: ${S.kin.line}`}>
            <Badge tone={S.kin.tone}>{S.kin.badge}</Badge>
            <Kin size={118} mood={gBand === "low" ? "concerned" : outOfRangeRecently ? "concerned" : stats.tir >= 70 ? "happy" : "idle"} listen />
          </button>
        </div>

        {/* time-of-day label */}
        <p className={cn("absolute top-4 left-5 text-[13px] font-semibold", night ? "text-white/80" : "text-ink/60")}>
          {tod === "morning" ? "Good morning" : tod === "day" ? "Afternoon" : tod === "evening" ? "Evening" : "Night"} in Kin&apos;s world
        </p>

        {/* ── detail card ── */}
        <AnimatePresence>
          {open && (
            <motion.div
              key={open}
              initial={{ y: 30, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ type: "spring", damping: 26, stiffness: 360 }}
              className="absolute inset-x-3 bottom-3 z-20 rounded-[24px] bg-white/95 p-4 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.35)] backdrop-blur @lg:top-4 @lg:right-4 @lg:bottom-auto @lg:left-auto @lg:w-[360px]"
              role="dialog"
              aria-label={S[open].title}
            >
              <div className="flex items-start gap-3">
                <span className={cn("mt-1 h-2.5 w-2.5 shrink-0 rounded-full", S[open].tone === "good" ? "bg-green" : S[open].tone === "warn" ? "bg-orange" : "bg-blue")} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-ink-soft">{S[open].title}</p>
                  <p className="mt-0.5 text-[15.5px] leading-snug text-ink">{S[open].line}</p>
                </div>
                <button onClick={() => setOpen(null)} className="press -mt-1 -mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-btn-soft" aria-label="Close">
                  <X size={15} />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {S[open].actions.map((a) => (
                  <button key={a.label} onClick={a.on} className={cn("press h-9 rounded-full px-4 text-[14px] font-semibold", a.primary ? "bg-btn text-white" : "bg-btn-soft")}>
                    {a.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {!open && (
          <p className={cn("pointer-events-none absolute inset-x-0 bottom-3 text-center text-[12.5px] font-medium", night ? "text-white/70" : "text-ink/55")}>
            Tap a friend to see how it&apos;s going
          </p>
        )}
      </div>
    </div>
  );
}

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[12.5px] font-bold whitespace-nowrap shadow-[0_4px_12px_-4px_rgba(0,0,0,0.3)] ring-2 ring-white",
        tone === "good" ? "bg-green text-white" : tone === "warn" ? "bg-orange text-white" : "bg-white text-ink",
      )}
    >
      {tone === "warn" && <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 animate-ping rounded-full bg-orange" />}
      {children}
    </span>
  );
}

function Spot({
  who, x, y, size = 1, s, onTap, poke, children,
}: {
  who: Who; x: number; y: number; size?: number;
  s: { tone: Tone; badge: string; title: string; line: string };
  onTap: (w: Who) => void;
  poke: { who: Who; key: number } | null;
  children: ReactNode;
}) {
  const poked = poke?.who === who ? poke.key : 0;
  return (
    <div className="absolute" style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -100%)" }}>
      <motion.button
        key={poked}
        onClick={() => onTap(who)}
        className="press relative block"
        aria-label={`${s.title}: ${s.line}`}
        initial={poked ? { scaleY: 0.8, scaleX: 1.15, y: 0 } : false}
        animate={poked ? { scaleY: [0.8, 1.1, 0.96, 1], scaleX: [1.15, 0.92, 1.03, 1], y: [0, -26, 0, 0] } : undefined}
        transition={{ duration: 0.65, ease: "easeOut" }}
        style={{ transformOrigin: "50% 100%" }}
      >
        <Badge tone={s.tone}>{s.badge}</Badge>
        <div className={cn(s.tone === "warn" && "animate-[nudge_2.4s_ease-in-out_infinite]")}>
          <Standalone size={Math.round(92 * size)}>{children}</Standalone>
        </div>
      </motion.button>
    </div>
  );
}
