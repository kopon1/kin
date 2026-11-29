/* Kin's World: the dashboard as a floating cartoon island.
 * Each companion stands for one part of the user's health, wanders its corner of the island and
 * wears a live status badge. Tap one for details and actions. Healthy steps today grow flowers,
 * and you can plant your own (Anna's-garden style). The island makes an entrance every time.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Droplet, Flower2, GlassWater, HeartPulse, CalendarDays, Pill, Star, Utensils, X } from "lucide-react";
import { db } from "@/lib/db";
import { useMeds, useNow, useProfile } from "@/lib/hooks";
import { DAY, HOUR, dayKey, fmtTime, relDay, startOfDay } from "@/lib/time";
import { doseSlotsFor, glucoseStatsFrom, waterToday } from "@/lib/stats";
import { band, bandLabel, fromMgdl, unitLabel } from "@/lib/units";
import { kinReact } from "@/lib/kinBus";
import { Kin } from "@/components/kin/Kin";
import { CalendarBuddy, GlassBuddy, HeartBuddy, PillBuddy, PlateBuddy, Standalone, StarBuddy, Bee } from "@/components/art/Companions";
import { addWater, markDose } from "./actions";
import type { Nav } from "./nav";
import { cn } from "@/lib/cn";

gsap.registerPlugin(useGSAP);

type Who = "kin" | "water" | "meds" | "checkin" | "visit" | "meal" | "streak";
type Tone = "good" | "warn" | "calm";

const W = 1000, H = 720;
const ISLAND =
  "M150 250 C120 160 260 108 380 128 C470 88 600 94 690 138 C820 148 905 228 884 330 C908 420 842 522 720 542 C640 604 500 612 388 578 C268 594 138 532 128 442 C88 382 108 300 150 250 Z";
const POND = { cx: 285, cy: 432, rx: 98, ry: 50 };
const HOMES: Record<Who, { x: number; y: number; w: number }> = {
  kin: { x: 545, y: 455, w: 10.5 },
  water: { x: 400, y: 440, w: 7.6 },
  meds: { x: 690, y: 345, w: 7.6 },
  checkin: { x: 330, y: 272, w: 7.6 },
  visit: { x: 772, y: 478, w: 7.6 },
  meal: { x: 610, y: 548, w: 7 },
  streak: { x: 500, y: 240, w: 6.4 },
};
const TREES: { x: number; y: number; s: number; kind: "round" | "pine" }[] = [
  { x: 205, y: 262, s: 1.05, kind: "round" },
  { x: 420, y: 178, s: 0.8, kind: "pine" },
  { x: 640, y: 172, s: 0.95, kind: "pine" },
  { x: 770, y: 222, s: 1.1, kind: "round" },
  { x: 852, y: 392, s: 0.85, kind: "pine" },
  { x: 175, y: 410, s: 0.8, kind: "pine" },
  { x: 455, y: 560, s: 0.75, kind: "round" },
];
const PETALS = ["#FF5A4E", "#FF9A3C", "#FFD45C", "#FF9EC4", "#B48CFF", "#4DACFF"];
const BLOOM_COLOR = { water: "#4DACFF", meds: "#FF9A3C", glucose: "#FF5A4E", activity: "#FFD45C", checkin: "#FF9EC4" } as const;
type Bloom = { id: string; color: string; label: string };

// seeded random so spots stay put between renders
const rnd = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

export function World({ nav, onLog }: { nav: Nav; onLog: () => void }) {
  const now = useNow();
  const profile = useProfile();
  const meds = useMeds();
  const logs = useLiveQuery(() => db.logs.where("at").above(Date.now() - 8 * DAY).toArray(), [], []);
  const nextAppt = useLiveQuery(() => db.appointments.where("at").above(Date.now()).first(), []);
  const checkin = useLiveQuery(() => db.checkins.where("date").equals(dayKey()).first(), []);
  const [open, setOpen] = useState<Who | null>(null);
  const [plantColor, setPlantColor] = useState<string | null>(null);
  const [planted, setPlanted] = useState<{ x: number; y: number; c: string; at: number }[]>([]);
  const [tip, setTip] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number; w: number; h: number; cw: number; ch: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const islandPath = useRef<SVGPathElement>(null);
  const wander = useRef<Partial<Record<Who, gsap.core.Timeline>>>({});

  useEffect(() => {
    try {
      setPlanted(JSON.parse(localStorage.getItem("kin-garden") ?? "[]"));
    } catch {}
  }, []);
  const savePlanted = (p: typeof planted) => {
    setPlanted(p);
    try {
      localStorage.setItem("kin-garden", JSON.stringify(p.slice(-60)));
    } catch {}
  };

  // ── live status ─────────────────────────────────────────────────────────
  const units = profile?.units ?? "mgdl";
  const lo = profile?.targetLow ?? 70, hi = profile?.targetHigh ?? 180;
  const stats = glucoseStatsFrom(logs.filter((l) => l.at > now - 7 * DAY), lo, hi);
  const latest = stats.latest;
  const gBand = latest ? band(latest.value!, lo, hi) : null;
  const outOfRange = !!latest && gBand !== "in" && now - latest.at < 6 * HOUR;
  const slots = doseSlotsFor(now, meds, logs, now);
  const taken = slots.filter((s) => s.status === "taken").length;
  const pending = slots.find((s) => s.status === "due" || s.status === "missed");
  const nextSlot = slots.find((s) => s.status === "upcoming");
  const water = waterToday(logs, now);
  const goal = profile?.waterGoalMl ?? 2000;
  const today = startOfDay(now);
  const meals = logs.filter((l) => l.type === "meal" && l.at >= today).sort((a, b) => b.at - a.at);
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
  const night = tod === "night";

  const S: Record<Who, { tone: Tone; badge: string; title: string; line: string; icon: ReactNode; stat: string; actions: { label: string; on: () => void; primary?: boolean }[] }> = {
    kin: {
      tone: !latest ? "calm" : gBand === "in" ? "good" : "warn",
      badge: latest ? `${fromMgdl(latest.value!, units)}` : "–",
      icon: <Droplet size={15} />,
      stat: latest ? `${fromMgdl(latest.value!, units)} ${unitLabel(units)} · ${stats.tir}% in range` : "No readings yet",
      title: "Glucose · Kin",
      line: latest
        ? `${fromMgdl(latest.value!, units)} ${unitLabel(units)}, ${bandLabel[gBand!].toLowerCase()}, ${relDay(latest.at).toLowerCase()} at ${fmtTime(latest.at)}. ${stats.tir}% in range this week.`
        : "No readings yet. Tell me your number and I'll keep track.",
      actions: [{ label: "Log a reading", on: onLog, primary: true }, { label: "History", on: () => nav.open({ name: "glucose" }) }],
    },
    water: {
      tone: water >= goal ? "good" : water >= goal / 2 ? "calm" : "warn",
      badge: `${(water / 1000).toFixed(1)} L`,
      icon: <GlassWater size={15} />,
      stat: `${(water / 1000).toFixed(1)} of ${goal / 1000} L`,
      title: "Water · Sip",
      line: water >= goal ? `Goal reached: ${(water / 1000).toFixed(1)} of ${goal / 1000} L. The pond is full!` : `${(water / 1000).toFixed(1)} of ${goal / 1000} L today. ${Math.ceil((goal - water) / 250)} more glasses fills the pond.`,
      actions: [{ label: "+ Glass", on: () => addWater(250), primary: true }, { label: "Tracker", on: () => nav.open({ name: "water" }) }],
    },
    meds: {
      tone: pending ? "warn" : slots.length && taken === slots.length ? "good" : "calm",
      badge: slots.length ? `${taken}/${slots.length}` : "–",
      icon: <Pill size={15} />,
      stat: slots.length ? `${taken} of ${slots.length} doses${pending ? " · one waiting" : ""}` : "No meds set up",
      title: "Meds · Pip",
      line: pending
        ? `${pending.med.name} ${pending.med.dose} at ${fmtTime(pending.scheduledAt)} is ${pending.status === "missed" ? "not logged yet" : "due now"}.`
        : nextSlot ? `All caught up. Next: ${nextSlot.med.name} at ${fmtTime(nextSlot.scheduledAt)}.` : slots.length ? "Every dose today is done. Nice work." : "No meds set up yet.",
      actions: [...(pending ? [{ label: `Mark ${pending.med.name} taken`, on: () => markDose(pending), primary: true }] : []), { label: "All meds", on: () => nav.setTab("meds"), primary: !pending }],
    },
    checkin: {
      tone: checkin ? "good" : hour >= 17 ? "warn" : "calm",
      badge: checkin ? `${checkin.mood}/5` : "?",
      icon: <HeartPulse size={15} />,
      stat: checkin ? `Mood ${checkin.mood}/5 · sleep ${checkin.sleepHours} h` : "Not yet today",
      title: "Check-in · Bea",
      line: checkin ? `You checked in today: mood ${checkin.mood}/5, energy ${checkin.energy}/5, ${checkin.sleepHours} h sleep.` : "Thirty seconds on mood, energy, stress and sleep helps Kin spot patterns.",
      actions: [{ label: checkin ? "Update check-in" : "Check in now", on: () => nav.open({ name: "checkin" }), primary: true }],
    },
    visit: {
      tone: nextAppt && nextAppt.at - now < 2 * DAY ? "warn" : "calm",
      badge: nextAppt ? relDay(nextAppt.at).replace(/,.*/, "") : "–",
      icon: <CalendarDays size={15} />,
      stat: nextAppt ? `${relDay(nextAppt.at)} · ${fmtTime(nextAppt.at)}` : "Nothing booked",
      title: "Visits · Cal",
      line: nextAppt ? `${nextAppt.title}, ${relDay(nextAppt.at)} at ${fmtTime(nextAppt.at)}.` : "No visits coming up.",
      actions: nextAppt
        ? [{ label: "Prep with Kin", on: () => nav.open({ name: "appointment", id: nextAppt.id! }), primary: true }, { label: "Calendar", on: () => nav.setTab("calendar") }]
        : [{ label: "Calendar", on: () => nav.setTab("calendar"), primary: true }],
    },
    meal: {
      tone: meals.length ? "good" : "calm",
      badge: `${meals.length}`,
      icon: <Utensils size={15} />,
      stat: meals.length ? `${meals.length} logged · last ${fmtTime(meals[0].at)}` : "None logged today",
      title: "Meals · Plato",
      line: meals[0] ? `Last meal: ${meals[0].text ?? "logged"} at ${fmtTime(meals[0].at)}. ${meals.length} logged today.` : "Nothing logged yet today. Tell Kin what you ate.",
      actions: [{ label: "Log a meal", on: onLog, primary: true }, { label: "Ask Kin", on: () => nav.ask("What should I eat for my next meal?") }],
    },
    streak: {
      tone: streak >= 3 ? "good" : "calm",
      badge: `${streak}d`,
      icon: <Star size={15} />,
      stat: streak ? `${streak} perfect-dose day${streak === 1 ? "" : "s"}` : "Starts with today",
      title: "Streak · Star",
      line: streak ? `${streak} day${streak === 1 ? "" : "s"} in a row with every dose taken.` : "Take every dose today to start a streak.",
      actions: [{ label: "All meds", on: () => nav.setTab("meds"), primary: true }],
    },
  };

  // ── flowers grown by today's healthy steps ──────────────────────────────
  const blooms: Bloom[] = useMemo(() => {
    const out: Bloom[] = [];
    if (checkin) out.push({ id: `c${checkin.id}`, color: BLOOM_COLOR.checkin, label: "Checked in today" });
    for (const l of logs.filter((l) => l.at >= today).sort((a, b) => a.at - b.at)) {
      const t = fmtTime(l.at);
      if (l.type === "water") out.push({ id: `l${l.id}`, color: BLOOM_COLOR.water, label: `+${l.value} ml water · ${t}` });
      else if (l.type === "medication" && l.status === "taken") out.push({ id: `l${l.id}`, color: BLOOM_COLOR.meds, label: `${l.text ?? "Dose"} taken · ${t}` });
      else if (l.type === "glucose" && band(l.value!, lo, hi) === "in") out.push({ id: `l${l.id}`, color: BLOOM_COLOR.glucose, label: `${fromMgdl(l.value!, units)} in range · ${t}` });
      else if (l.type === "activity") out.push({ id: `l${l.id}`, color: BLOOM_COLOR.activity, label: `${l.value ?? ""} min ${l.text ?? "activity"} · ${t}` });
    }
    return out;
  }, [logs, checkin, today, lo, hi, units]);

  // spots for those flowers: on the island, off the pond, path, trees and friends
  const [spots, setSpots] = useState<{ x: number; y: number }[]>([]);
  useEffect(() => {
    const p = islandPath.current;
    if (!p) return;
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; pts.length < 40 && i < 800; i++) {
      const x = 150 + rnd(i) * 720, y = 150 + rnd(i + 1000) * 420;
      const inPond = ((x - POND.cx) / (POND.rx + 22)) ** 2 + ((y - POND.cy) / (POND.ry + 18)) ** 2 < 1;
      const nearHome = Object.values(HOMES).some((h) => Math.hypot(h.x - x, h.y - y) < 60);
      const nearTree = TREES.some((t) => Math.hypot(t.x - x, t.y - y) < 46);
      const ok = p.isPointInFill?.(new DOMPoint(x, y)) && p.isPointInFill?.(new DOMPoint(x, y + 26));
      if (ok && !inPond && !nearHome && !nearTree && pts.every((q) => Math.hypot(q.x - x, q.y - y) > 34)) pts.push({ x, y });
    }
    setSpots(pts);
  }, []);
  const all = [
    ...blooms.slice(0, spots.length).map((b, i) => ({ ...b, x: spots[i].x, y: spots[i].y })),
    ...planted.map((p, i) => ({ id: `p${p.at}${i}`, color: p.c, label: `You planted this ${relDay(p.at).toLowerCase()}`, x: p.x, y: p.y })),
  ].sort((a, b) => a.y - b.y);

  // ── entrance + life ─────────────────────────────────────────────────────
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const q = gsap.utils.selector(root);
      gsap
        .timeline({ defaults: { ease: "expo.out" } })
        .from(q(".w-island"), { y: 160, scale: 0.72, opacity: 0, svgOrigin: "500 380", duration: 1.1, ease: "back.out(1.25)" })
        .from(q(".w-shadow"), { scale: 0.3, opacity: 0, svgOrigin: "500 650", duration: 1 }, "<")
        .from(q(".w-tree"), { scale: 0, transformOrigin: "50% 100%", duration: 0.7, stagger: 0.06, ease: "back.out(2.2)" }, 0.55)
        .from(q(".w-tuft"), { scale: 0, transformOrigin: "50% 100%", duration: 0.4, stagger: 0.008, ease: "back.out(3)" }, 0.6)
        .from(q(".w-water"), { scale: 0, transformOrigin: "50% 50%", duration: 0.7, ease: "back.out(1.6)" }, 0.75)
        .from(q(".w-path"), { strokeDashoffset: 900, duration: 1, ease: "power2.out" }, 0.6)
        .from(q(".w-drop"), { y: -260, opacity: 0, duration: 0.75, stagger: 0.08, ease: "bounce.out" }, 0.9)
        .from(q(".w-badge"), { scale: 0, duration: 0.4, stagger: 0.05, ease: "back.out(3)" }, 1.6)
        .from(q(".w-panel > *"), { x: 24, opacity: 0, duration: 0.6, stagger: 0.05 }, 0.8);

      q(".w-ripple").forEach((r, i) =>
        gsap.fromTo(r, { scale: 0.3, opacity: 0.7, transformOrigin: "50% 50%" }, { scale: 1.6, opacity: 0, duration: 2.6, repeat: -1, delay: i * 1.3, ease: "sine.out" }),
      );
      q(".w-fly").forEach((b, i) => {
        const pts = [[180, 200], [420, 120], [700, 180], [820, 300], [600, 380], [300, 330]];
        const t = gsap.timeline({ repeat: -1, delay: i * 2 });
        pts.forEach(([x, y], k) => t.to(b, { x: x + (i ? 40 : 0), y: y + (i ? 60 : 0), duration: 2.4 + ((k + i) % 3) * 0.6, ease: "sine.inOut" }));
      });
      gsap.to(q(".w-wing"), { scaleY: 0.25, transformOrigin: "50% 100%", duration: 0.12, yoyo: true, repeat: -1, ease: "sine.inOut" });
      gsap.to(q(".w-tree-sway"), { rotation: 2.5, transformOrigin: "50% 100%", duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut", stagger: { each: 0.4, from: "random" } });

      // each friend wanders a small loop around its home, facing where it walks
      (Object.keys(HOMES) as Who[]).forEach((who, i) => {
        const wrap = q(`[data-who="${who}"]`)[0];
        const face = q(`[data-who="${who}"] .w-face`)[0];
        const bob = q(`[data-who="${who}"] .w-bob`)[0];
        if (!wrap) return;
        const h = HOMES[who];
        const R = who === "kin" ? 46 : 38;
        const pts = Array.from({ length: 4 }, (_, k) => ({ x: h.x + (rnd(i * 10 + k) - 0.5) * R * 2, y: h.y + (rnd(i * 10 + k + 50) - 0.5) * R }));
        pts.push({ x: h.x, y: h.y });
        const t = gsap.timeline({ repeat: -1, delay: 2.2 + i * 0.35 });
        let prev = { x: h.x, y: h.y };
        for (const p of pts) {
          const d = Math.hypot(p.x - prev.x, p.y - prev.y);
          const dur = Math.max(0.8, d / 34);
          t.set(face, { scaleX: p.x < prev.x ? -1 : 1 })
            .to(wrap, { left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%`, duration: dur, ease: "sine.inOut" })
            .to(bob, { y: -5, duration: 0.16, yoyo: true, repeat: Math.max(1, Math.round(dur / 0.16) | 1), ease: "sine.inOut" }, "<")
            .to({}, { duration: 1.2 + rnd(i + p.x) * 2.2 });
          prev = p;
        }
        wander.current[who] = t;
      });
    },
    { scope: root },
  );

  // pause a friend while you're looking at it
  useEffect(() => {
    (Object.keys(wander.current) as Who[]).forEach((w) => (w === open ? wander.current[w]?.pause() : wander.current[w]?.resume()));
  }, [open]);

  const tap = (who: Who) => {
    setTip(null);
    // anchor the card to where the friend is standing right now
    const wrap = root.current?.querySelector<HTMLElement>(`[data-who="${who}"]`);
    const host = wrap?.parentElement;
    if (wrap && host) {
      const r = wrap.getBoundingClientRect(), hr = host.getBoundingClientRect();
      setAnchor({ x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height, cw: hr.width, ch: hr.height });
    }
    setOpen(who);
    const bob = root.current?.querySelector(`[data-who="${who}"] .w-hop`);
    if (bob)
      gsap.fromTo(
        bob,
        { y: 0, scaleY: 0.82, scaleX: 1.14, transformOrigin: "50% 100%" },
        { keyframes: [{ y: -26, scaleY: 1.08, scaleX: 0.93, duration: 0.22, ease: "power2.out" }, { y: 0, scaleY: 1, scaleX: 1, duration: 0.5, ease: "bounce.out" }] },
      );
    if (who === "kin") kinReact(S.kin.tone === "good" ? "love" : S.kin.tone === "warn" ? "surprise" : "success");
  };

  const plant = (e: React.MouseEvent<SVGSVGElement>) => {
    setTip(null);
    if (!plantColor) setOpen(null);
    if (!plantColor || !islandPath.current) return;
    const svg = e.currentTarget;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    if (!islandPath.current.isPointInFill(pt)) return;
    savePlanted([...planted, { x: Math.round(pt.x), y: Math.round(pt.y), c: plantColor, at: Date.now() }]);
    kinReact("love", "Planted!");
  };

  const BG = { morning: "from-[#EAF5FF] to-[#FFF6E4]", day: "from-[#E4F3FF] to-[#F4FBFF]", evening: "from-[#FFE6D4] to-[#FFF4E8]", night: "from-[#1F2A4A] to-[#33426B]" }[tod];
  const pondFill = Math.min(1, water / goal);
  const friends: { who: Who; el: ReactNode }[] = [
    { who: "streak", el: <StarBuddy /> },
    { who: "checkin", el: <HeartBuddy happy={!!checkin && checkin.mood >= 3} /> },
    { who: "meds", el: <PillBuddy /> },
    { who: "water", el: <GlassBuddy /> },
    { who: "visit", el: <CalendarBuddy /> },
    { who: "meal", el: <PlateBuddy /> },
  ];
  const tipFlower = tip ? all.find((x) => x.id === tip) : null;

  return (
    <div ref={root} className={cn("@container relative overflow-hidden rounded-[32px] bg-gradient-to-b", BG)} aria-label="Kin's world: your health as a little island">
      <div className="grid @3xl:grid-cols-[minmax(0,1fr)_280px] @3xl:items-center">
        {/* ── island ── */}
        <div className="pt-8 @3xl:pt-0">
          <p className={cn("absolute top-4 left-5 z-10 text-[13px] font-semibold", night ? "text-white/80" : "text-ink/55")}>
            {tod === "morning" ? "Morning" : tod === "day" ? "Afternoon" : tod === "evening" ? "Evening" : "Night"} on Kin&apos;s island
          </p>
          <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
            <svg viewBox={`0 0 ${W} ${H}`} className={cn("absolute inset-0 h-full w-full", plantColor && "cursor-crosshair")} onClick={plant} role="img" aria-label="The island">
              <defs>
                <radialGradient id="w-top" cx="45%" cy="38%" r="70%">
                  <stop offset="0" stopColor={night ? "#6E9F57" : "#A8DC76"} />
                  <stop offset="0.7" stopColor={night ? "#58864A" : "#8CCB5E"} />
                  <stop offset="1" stopColor={night ? "#4C7A40" : "#7DBE52"} />
                </radialGradient>
                <linearGradient id="w-side" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={night ? "#3B5E2C" : "#5A8F3A"} />
                  <stop offset="1" stopColor={night ? "#2A4320" : "#3F6A28"} />
                </linearGradient>
                <linearGradient id="w-soil" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#8A5E3C" />
                  <stop offset="1" stopColor="#5E3D26" />
                </linearGradient>
                <radialGradient id="w-pond" cx="40%" cy="35%" r="70%">
                  <stop offset="0" stopColor="#8FD0FF" />
                  <stop offset="1" stopColor="#3E95E8" />
                </radialGradient>
                <filter id="w-blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14" /></filter>
                <filter id="w-glow"><feGaussianBlur stdDeviation="3" /></filter>
                <clipPath id="w-clip"><path d={ISLAND} /></clipPath>
                {PETALS.map((c, i) => (
                  <radialGradient key={c} id={`w-pet-${i}`} cx="50%" cy="85%" r="85%">
                    <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
                    <stop offset="0.45" stopColor={c} />
                    <stop offset="1" stopColor={c} />
                  </radialGradient>
                ))}
              </defs>

              {night && Array.from({ length: 30 }, (_, i) => <circle key={i} cx={rnd(i) * W} cy={rnd(i + 7) * 260} r={rnd(i + 3) * 1.8 + 0.6} fill="#fff" opacity={0.7} className="animate-pulse" style={{ animationDelay: `${rnd(i) * 3}s`, animationDuration: "3s" }} />)}

              <ellipse className="w-shadow" cx={500} cy={655} rx={360} ry={38} fill="#1d2b12" opacity={night ? 0.35 : 0.16} filter="url(#w-blur)" />

              <g className="w-island">
                {/* thickness: soil, grass side, then the top */}
                <path d={ISLAND} transform="translate(0 62)" fill="url(#w-soil)" />
                <path d={ISLAND} transform="translate(0 40)" fill="url(#w-side)" />
                <path ref={islandPath} d={ISLAND} fill="url(#w-top)" />
                <path d={ISLAND} fill="none" stroke={night ? "#86B06A" : "#C2EC93"} strokeWidth={4} opacity={0.7} />

                {/* grass texture: darker patches, clover, tufts */}
                <g clipPath="url(#w-clip)">
                  {Array.from({ length: 14 }, (_, i) => (
                    <ellipse key={i} cx={170 + rnd(i + 200) * 680} cy={160 + rnd(i + 300) * 400} rx={30 + rnd(i) * 50} ry={14 + rnd(i + 1) * 20} fill="#6FAE45" opacity={0.28} />
                  ))}
                  {Array.from({ length: 34 }, (_, i) => (
                    <g key={i} transform={`translate(${160 + rnd(i + 400) * 700} ${150 + rnd(i + 500) * 420})`} fill="#78B84E" opacity={0.85}>
                      <circle cx={-3} cy={0} r={3.4} /><circle cx={3} cy={0} r={3.4} /><circle cx={0} cy={-4.5} r={3.4} />
                    </g>
                  ))}
                </g>
                {Array.from({ length: 46 }, (_, i) => {
                  const x = 170 + rnd(i + 600) * 680, y = 160 + rnd(i + 700) * 410;
                  if (((x - POND.cx) / (POND.rx + 10)) ** 2 + ((y - POND.cy) / (POND.ry + 10)) ** 2 < 1) return null;
                  return (
                    <g key={i} className="w-tuft" transform={`translate(${x} ${y})`}>
                      <path d="M-6 0 Q-7 -10 -10 -15 M0 0 Q0 -12 1 -19 M5 0 Q7 -9 11 -13" stroke={i % 3 ? "#5E9E3A" : "#4E8A30"} strokeWidth={2.6} strokeLinecap="round" fill="none" />
                    </g>
                  );
                })}

                {/* path */}
                <path d="M520 600 C540 540 600 510 575 455 C552 405 470 380 500 320 C525 270 600 260 605 200" transform="translate(0 4)" stroke="#BFA06A" strokeWidth={40} strokeLinecap="round" fill="none" clipPath="url(#w-clip)" />
                <path className="w-path" d="M520 600 C540 540 600 510 575 455 C552 405 470 380 500 320 C525 270 600 260 605 200" stroke="#F0DDB0" strokeWidth={36} strokeLinecap="round" fill="none" strokeDasharray="900" clipPath="url(#w-clip)" />
                {[[548, 470], [510, 340], [585, 230]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={7} ry={4} fill="#D9C08A" />)}

                {/* pond: bank, water that grows with today's water, ripples, lily pad */}
                <ellipse cx={POND.cx} cy={POND.cy + 6} rx={POND.rx + 12} ry={POND.ry + 10} fill="#6E8F44" />
                <ellipse cx={POND.cx} cy={POND.cy} rx={POND.rx + 6} ry={POND.ry + 6} fill="#7A5A3A" />
                <g className="w-water">
                  <ellipse cx={POND.cx} cy={POND.cy + (1 - pondFill) * 8} rx={POND.rx * (0.72 + pondFill * 0.28)} ry={POND.ry * (0.72 + pondFill * 0.28)} fill="url(#w-pond)" style={{ transition: "all 900ms cubic-bezier(.19,1,.22,1)" }} />
                  <ellipse className="w-ripple" cx={POND.cx - 20} cy={POND.cy - 4} rx={26} ry={10} fill="none" stroke="#E6F5FF" strokeWidth={2} />
                  <ellipse className="w-ripple" cx={POND.cx + 30} cy={POND.cy + 8} rx={22} ry={8} fill="none" stroke="#E6F5FF" strokeWidth={2} />
                  <ellipse cx={POND.cx - 38} cy={POND.cy - 16} rx={22} ry={6} fill="#fff" opacity={0.35} />
                  <g transform={`translate(${POND.cx + 44} ${POND.cy - 6})`}>
                    <path d="M0 0 L14 -4 A16 8 0 1 1 13 4 Z" fill="#5FB65A" />
                    <circle cx={-4} cy={-3} r={4} fill="#FF9EC4" />
                  </g>
                </g>

                {/* trees */}
                {TREES.map((t, i) => (
                  <g key={i} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
                    <g className="w-tree">
                      <ellipse cx={8} cy={4} rx={34} ry={10} fill="#3F6A28" opacity={0.35} />
                      <g className="w-tree-sway">
                        {t.kind === "round" ? (
                          <>
                            <rect x={-6} y={-40} width={12} height={44} rx={5} fill="#8A5A3B" />
                            <circle cx={0} cy={-70} r={40} fill={night ? "#2F6B4C" : "#3FA866"} />
                            <circle cx={-16} cy={-58} r={26} fill={night ? "#2A5E43" : "#36985B"} />
                            <circle cx={-12} cy={-84} r={22} fill={night ? "#3C8460" : "#5CC983"} />
                            <circle cx={-18} cy={-90} r={8} fill="#9BE8B6" opacity={0.6} />
                          </>
                        ) : (
                          <>
                            <rect x={-5} y={-22} width={10} height={26} rx={4} fill="#7A4E33" />
                            <path d="M0 -112 L30 -60 H-30 Z" fill={night ? "#2E6A55" : "#2F9A72"} />
                            <path d="M0 -88 L38 -30 H-38 Z" fill={night ? "#285D4A" : "#2A8A65"} />
                            <path d="M0 -112 L-30 -60 H-6 Z M0 -88 L-38 -30 H-10 Z" fill="#7EDDB6" opacity={0.35} />
                          </>
                        )}
                      </g>
                    </g>
                  </g>
                ))}

                {/* flowers: healthy steps today + the ones you planted */}
                {all.map((f, i) => {
                  const ci = Math.max(0, PETALS.indexOf(f.color));
                  return (
                    <g key={f.id} transform={`translate(${f.x} ${f.y})`}>
                      <motion.g
                        className="cursor-pointer"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", damping: 10, stiffness: 200, delay: 1 + Math.min(i, 30) * 0.035 }}
                        style={{ transformOrigin: "0px 0px" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setTip(tip === f.id ? null : f.id);
                        }}
                      >
                        <g className="buddy-sway" style={{ transformBox: "fill-box", transformOrigin: "50% 100%", animationDuration: `${3 + (f.x % 3)}s` }}>
                          <ellipse cx={0} cy={1} rx={10} ry={3.5} fill="#3F6A28" opacity={0.3} />
                          <path d="M0 0 Q-2 -12 0 -24" stroke="#3E8A3A" strokeWidth={3} fill="none" strokeLinecap="round" />
                          <path d="M0 -8 Q-10 -14 -13 -8 Q-8 -4 0 -8 Z" fill="#4FAE4A" />
                          <path d="M0 -12 Q9 -18 12 -12 Q7 -8 0 -12 Z" fill="#5CC055" />
                          <g transform="translate(0 -28)">
                            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-7} rx={6} ry={8} fill={`url(#w-pet-${ci})`} transform={`rotate(${a})`} />)}
                            <circle r={5} fill="#FFE07A" />
                            <circle cx={-1.5} cy={-1.5} r={1.8} fill="#fff" opacity={0.8} />
                          </g>
                        </g>
                      </motion.g>
                    </g>
                  );
                })}
              </g>

              {/* butterflies */}
              {[PETALS[3], PETALS[4]].map((c, i) => (
                <g key={i} className="w-fly" transform="translate(300 200)" style={{ pointerEvents: "none" }}>
                  <g className="w-wing">
                    <ellipse cx={-6} cy={-4} rx={7} ry={9} fill={c} />
                    <ellipse cx={6} cy={-4} rx={7} ry={9} fill={c} />
                  </g>
                  <rect x={-1.5} y={-10} width={3} height={14} rx={1.5} fill="#2B2B2B" />
                </g>
              ))}
              {night && Array.from({ length: 10 }, (_, i) => <circle key={i} cx={200 + rnd(i + 50) * 600} cy={200 + rnd(i + 60) * 320} r={3} fill="#FFF3A0" filter="url(#w-glow)" className="animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />)}
            </svg>

            {tipFlower && (
              <span className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap shadow" style={{ left: `${Math.min(85, Math.max(15, (tipFlower.x / W) * 100))}%`, top: `${((tipFlower.y - 58) / H) * 100}%` }}>
                {tipFlower.label}
              </span>
            )}

            <div className="pointer-events-none absolute w-[5cqw] [&>svg]:h-auto [&>svg]:w-full" style={{ left: "62%", top: "16%", animation: "bee-path 14s ease-in-out infinite" }} aria-hidden>
              <Standalone size={40}><Bee s={1.2} /></Standalone>
            </div>

            {friends.map(({ who, el }) => (
              <Friend key={who} who={who} s={S[who]} onTap={tap}>
                <div className="[&>svg]:h-auto [&>svg]:w-full"><Standalone size={90}>{el}</Standalone></div>
              </Friend>
            ))}
            <Friend who="kin" s={S.kin} onTap={tap}>
              <div className="relative [&>svg]:h-auto [&>svg]:w-full">
                {outOfRange && (
                  <svg className="absolute -top-[70%] left-1/2 w-[120%] -translate-x-1/2" viewBox="0 0 120 90" aria-hidden>
                    <g fill="#B7C3D6"><ellipse cx={60} cy={30} rx={40} ry={20} /><ellipse cx={34} cy={36} rx={24} ry={15} /><ellipse cx={86} cy={37} rx={26} ry={14} /></g>
                    {[36, 54, 72, 88].map((x, i) => <path key={i} d={`M${x} 56 l-3 10`} stroke="#7EC4FF" strokeWidth={3} strokeLinecap="round" style={{ animation: "rain 0.9s linear infinite", animationDelay: `${i * 0.2}s` }} />)}
                  </svg>
                )}
                <Kin size={120} mood={outOfRange ? "concerned" : stats.tir >= 70 ? "happy" : "idle"} listen />
              </div>
            </Friend>

            <AnimatePresence>
              {open && anchor && (() => {
                const cw = Math.min(320, anchor.cw - 24);
                const cx = anchor.x + anchor.w / 2;
                const above = anchor.y > 175;
                const left = Math.min(anchor.cw - cw - 12, Math.max(12, cx - cw / 2));
                const arrow = Math.min(cw - 24, Math.max(24, cx - left));
                return (
                <motion.div
                  key={open}
                  initial={{ y: above ? 10 : -10, opacity: 0, scale: 0.94 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: above ? 6 : -6, opacity: 0, scale: 0.97 }}
                  transition={{ type: "spring", damping: 26, stiffness: 380 }}
                  style={{
                    left,
                    width: cw,
                    top: above ? anchor.y - 8 : anchor.y + anchor.h + 8,
                    translateY: above ? "-100%" : "0%",
                    transformOrigin: `${arrow}px ${above ? "100%" : "0%"}`,
                  }}
                  className="absolute z-30 rounded-[22px] bg-white p-4 shadow-[0_18px_44px_-14px_rgba(0,0,0,0.4)]"
                  role="dialog"
                  aria-label={S[open].title}
                >
                  <span className={cn("absolute h-4 w-4 rotate-45 bg-white", above ? "-bottom-2" : "-top-2")} style={{ left: arrow - 8 }} />
                  <div className="relative flex items-start gap-3">
                    <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", S[open].tone === "good" ? "bg-green" : S[open].tone === "warn" ? "bg-orange" : "bg-blue")} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-ink-soft">{S[open].title}</p>
                      <p className="mt-0.5 text-[15px] leading-snug text-ink">{S[open].line}</p>
                    </div>
                    <button onClick={() => setOpen(null)} className="press -mt-1 -mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-btn-soft" aria-label="Close"><X size={15} /></button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {S[open].actions.map((a) => (
                      <button key={a.label} onClick={a.on} className={cn("press h-9 rounded-full px-4 text-[14px] font-semibold", a.primary ? "bg-btn text-white" : "bg-btn-soft")}>{a.label}</button>
                    ))}
                  </div>
                </motion.div>
                );
              })()}
            </AnimatePresence>
          </div>
        </div>

        {/* ── stats + planting ── */}
        <aside className="w-panel space-y-3 p-4 @3xl:py-6 @3xl:pr-6 @3xl:pl-0">
          <p className={cn("px-1 font-display text-[18px] font-semibold", night && "text-white")}>Today on the island</p>
          <ul className="grid grid-cols-2 gap-1.5 @3xl:grid-cols-1">
            {(["kin", "water", "meds", "checkin", "meal", "visit", "streak"] as Who[]).map((w) => (
              <li key={w}>
                <button onClick={() => tap(w)} className={cn("press flex h-full w-full items-center gap-2.5 rounded-[16px] px-2.5 py-2 text-left transition-colors @3xl:gap-3 @3xl:px-3", open === w ? "bg-white shadow-sm" : night ? "bg-white/10 hover:bg-white/20" : "bg-white/60 hover:bg-white")}>
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white", S[w].tone === "good" ? "bg-green" : S[w].tone === "warn" ? "bg-orange" : "bg-blue")}>{S[w].icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block text-[12.5px] font-semibold", open === w || !night ? "text-ink-soft" : "text-white/70")}>{S[w].title.split(" · ")[0]}</span>
                    <span className={cn("line-clamp-2 block text-[13px] leading-snug font-medium @3xl:truncate @3xl:text-[14px]", open === w || !night ? "text-ink" : "text-white")}>{S[w].stat}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className={cn("rounded-[20px] p-3.5", night ? "bg-white/10" : "bg-white/70")}>
            <div className="flex items-center gap-2">
              <Flower2 size={16} className={night ? "text-white" : "text-green-ink"} />
              <p className={cn("flex-1 text-[14px] font-semibold", night && "text-white")}>Plant a flower</p>
              <span className={cn("text-[12px]", night ? "text-white/70" : "text-ink-soft")}>{all.length} growing</span>
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              {PETALS.map((c) => (
                <button
                  key={c}
                  onClick={() => setPlantColor(plantColor === c ? null : c)}
                  aria-label="Choose this flower colour"
                  aria-pressed={plantColor === c}
                  className={cn("press h-7 w-7 rounded-full transition-transform", plantColor === c ? "scale-110 ring-2 ring-ink ring-offset-2" : "ring-1 ring-black/10")}
                  style={{ background: c }}
                />
              ))}
            </div>
            <p className={cn("mt-2 text-[12.5px] leading-snug", night ? "text-white/70" : "text-ink-soft")}>
              {plantColor ? "Tap anywhere on the island to plant it. Tap the colour again to stop." : "Pick a colour, then tap the island. Healthy steps grow flowers on their own too."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Friend({ who, s, onTap, children }: { who: Who; s: { tone: Tone; badge: string; title: string; line: string }; onTap: (w: Who) => void; children: ReactNode }) {
  const h = HOMES[who];
  return (
    <div data-who={who} className="absolute z-10" style={{ left: `${(h.x / W) * 100}%`, top: `${(h.y / H) * 100}%`, width: `max(${h.w}cqw, ${who === "kin" ? 52 : who === "streak" ? 34 : 40}px)`, transform: "translate(-50%, -96%)" }}>
      <div className="w-drop">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onTap(who);
          }}
          className="relative block w-full"
          aria-label={`${s.title}: ${s.line}`}
        >
          <span
            className={cn(
              "w-badge absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full px-[max(0.8cqw,6px)] py-px text-[clamp(10px,1.25cqw,13px)] font-bold whitespace-nowrap shadow-[0_4px_12px_-4px_rgba(0,0,0,0.3)] ring-2 ring-white",
              s.tone === "good" ? "bg-green text-white" : s.tone === "warn" ? "bg-orange text-white" : "bg-white text-ink",
            )}
          >
            {s.tone === "warn" && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 animate-ping rounded-full bg-orange" />}
            {s.badge}
          </span>
          <div className="w-hop" style={{ transformOrigin: "50% 100%" }}>
            <div className="w-bob">
              <div className="w-face">
                <div className={cn(s.tone === "warn" && "animate-[nudge_2.4s_ease-in-out_infinite]")}>{children}</div>
              </div>
            </div>
          </div>
          <span className="pointer-events-none absolute -bottom-[0.3cqw] left-1/2 -z-10 h-[1.2cqw] w-[70%] -translate-x-1/2 rounded-[50%] bg-[#2c4a1a]/25 blur-[2px]" />
        </button>
      </div>
    </div>
  );
}
