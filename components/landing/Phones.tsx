"use client";
import gsap from "gsap";
import { useEffect, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import { CalendarDays, Check, MessageCircle, Pill, Sparkles } from "lucide-react";
import { Reveal, useLoopInView } from "./motion";
import { KinMark } from "@/components/kin/KinMark";
import { Kin } from "@/components/kin/Kin";

/** iPhone frame (public/devices/iphone-frame.svg) with live content underneath. Screen width = 393px design units. */
export function PhoneFrame({ children, width = 260, className = "" }: { children: React.ReactNode; width?: number; className?: string }) {
  const scale = (width * 0.9135) / 393;
  return (
    <div className={"relative shrink-0 " + className} style={{ width, height: (width * 906) / 435 }}>
      <div
        className="absolute overflow-hidden bg-white"
        style={{ left: "4.32%", top: "2.29%", width: "91.35%", height: "95.4%", borderRadius: `${width * 0.13}px` }}
      >
        <div className="origin-top-left" style={{ width: 393, height: 852, transform: `scale(${scale})` }}>
          <div className="flex h-[54px] items-end justify-between px-8 pb-1 text-[15px] font-semibold"><span>9:41</span><span className="tracking-tight">●●● ▮</span></div>
          {children}
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/devices/iphone-frame.svg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full select-none" draggable={false} />
    </div>
  );
}

function Tap({ className = "" }: { className?: string }) {
  return <span className={"tap pointer-events-none absolute z-20 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/15 ring-2 ring-black/20 " + className} style={{ opacity: 0 }} aria-hidden />;
}
const tapAt = (tl: gsap.core.Timeline, tap: Element, x: number, y: number, at?: string | number) =>
  tl
    .set(tap, { left: x, top: y, scale: 0.4, opacity: 0 }, at)
    .to(tap, { opacity: 1, scale: 1, duration: 0.18, ease: "power2.out" })
    .to(tap, { scale: 1.5, opacity: 0, duration: 0.45, ease: "power2.out" });

/* Chat mock */
function ChatScreen() {
  const ref = useLoopInView((root) => {
    const tap = root.querySelector(".tap")!;
    const typed = root.querySelector(".ch-typed") as HTMLElement;
    const text = "Glucose 128 after lunch, took my metformin";
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1 });
    const state = { n: 0 };
    tl.set(root.querySelectorAll(".ch-new"), { opacity: 0, y: 14 })
      .set(state, { n: 0 })
      .set(typed, { textContent: "" });
    tl.to(state, { n: text.length, duration: 1.6, ease: "none", onUpdate: () => (typed.textContent = text.slice(0, Math.round(state.n))) }, 0.4);
    tapAt(tl, tap, 352, 742, "+=0.2");
    tl.set(typed, { textContent: "" })
      .to(root.querySelector(".ch-user"), { opacity: 1, y: 0, duration: 0.5, ease: "expo.out" })
      .to(root.querySelectorAll(".ch-chip"), { opacity: 1, y: 0, duration: 0.45, ease: "back.out(2)", stagger: 0.2 }, "+=0.2")
      .to(root.querySelector(".ch-think"), { opacity: 1, y: 0, duration: 0.3 }, "+=0.1")
      .to(root.querySelector(".ch-think"), { opacity: 0, duration: 0.2 }, "+=0.9")
      .to(root.querySelector(".ch-kin"), { opacity: 1, y: 0, duration: 0.55, ease: "expo.out" })
      .to({}, { duration: 2.4 });
    return tl;
  });
  return (
    <div ref={ref} className="relative flex h-[798px] flex-col">
      <div className="flex items-center gap-3 border-b border-line px-5 pb-3">
        <Kin size={44} mood="idle" />
        <div>
          <p className="font-display text-[20px] font-semibold">Kin</p>
          <p className="text-[13px] text-ink-soft">On-device AI ready · private</p>
        </div>
      </div>
      <div className="flex-1 space-y-3 px-5 pt-4 text-[16px]">
        <div className="flex items-end gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e5f2ff]"><KinMark size={16} happy /></span>
          <p className="max-w-[78%] rounded-[20px] rounded-bl-[6px] bg-bg-soft px-4 py-2.5"><span className="block text-[12px] font-semibold text-blue-ink">Kin spoke first</span>Morning! Your 8:00 Metformin is done. Lunch with rice tends to spike you, so maybe a short walk after?</p>
        </div>
        <p className="ch-new ch-user ml-auto max-w-[78%] rounded-[20px] rounded-br-[6px] bg-btn px-4 py-2.5 text-white">Glucose 128 after lunch, took my metformin</p>
        <div className="flex flex-wrap justify-end gap-1.5">
          <span className="ch-new ch-chip rounded-full bg-[#e6f6ec] px-2.5 py-1 text-[13px] font-medium text-green-ink">✦ Logged: Glucose 128 mg/dL</span>
          <span className="ch-new ch-chip rounded-full bg-[#e6f6ec] px-2.5 py-1 text-[13px] font-medium text-green-ink">✦ Logged: Metformin taken</span>
        </div>
        <p className="ch-new ch-think w-fit rounded-[20px] bg-bg-soft px-4 py-2.5 text-ink-soft">Kin is thinking…</p>
        <div className="ch-new ch-kin flex items-end gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e5f2ff]"><KinMark size={16} /></span>
          <div className="max-w-[78%]">
            <p className="rounded-[20px] rounded-bl-[6px] bg-bg-soft px-4 py-2.5">128 is right in your range. Nice! Both doses are done today. ✓</p>
            <span className="mt-1 inline-block rounded-full bg-[#e6f6ec] px-2 py-0.5 text-[12px] font-medium text-green-ink">On-device · 0.4s</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-line px-4 py-3">
        <p className="ch-typed flex h-12 flex-1 items-center rounded-full bg-bg-soft px-4 text-[16px] text-ink" />
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-btn text-[20px] text-white">↑</span>
      </div>
      <Tap />
    </div>
  );
}

/* Meds mock */
function MedsScreen() {
  const ref = useLoopInView((root) => {
    const tap = root.querySelector(".tap")!;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
    tl.set(root.querySelector(".md-btn"), { opacity: 1 })
      .set(root.querySelector(".md-done"), { opacity: 0 })
      .set(root.querySelectorAll(".md-step3 .dot"), { backgroundColor: "#fff", borderColor: "#e3e1dc" })
      .set(root.querySelectorAll(".md-step3 .t"), { color: "#9a9894" })
      .set(root.querySelector(".md-time3"), { opacity: 0 })
      .set(root.querySelector(".md-streak"), { textContent: "6" });
    tapAt(tl, tap, 305, 254, 1);
    tl.to(root.querySelector(".md-btn"), { opacity: 0, duration: 0.2 })
      .to(root.querySelector(".md-done"), { opacity: 1, duration: 0.3 }, "<")
      .to(root.querySelectorAll(".md-step3 .dot"), { backgroundColor: "#4DACFF", borderColor: "#4DACFF", duration: 0.35 })
      .to(root.querySelectorAll(".md-step3 .t"), { color: "#1563b0", duration: 0.3 }, "<")
      .to(root.querySelector(".md-time3"), { opacity: 1, duration: 0.3 }, "<")
      .set(root.querySelector(".md-streak"), { textContent: "7" }, "+=0.3")
      .fromTo(root.querySelector(".md-streak"), { scale: 1.5 }, { scale: 1, duration: 0.6, ease: "elastic.out(1,0.4)" }, "<")
      .to({}, { duration: 2.5 });
    return tl;
  });
  const step = (label: string, time: string, done: boolean, cls = "", timeCls = "") => (
    <div className={"flex items-center gap-3 border-b border-line py-3 last:border-0 " + cls}>
      <span className={"dot flex h-5 w-5 items-center justify-center rounded-full border-2 " + (done ? "border-blue bg-blue" : "")}><Check size={12} strokeWidth={4} className="text-white" /></span>
      <span className={"t flex-1 text-[16px] font-medium " + (done ? "text-blue-ink" : "")}>{label}</span>
      <span className={"text-[14px] text-ink-soft " + timeCls}>{time}</span>
    </div>
  );
  return (
    <div ref={ref} className="relative h-[798px] space-y-4 px-5 pt-3">
      <p className="font-display text-[32px] font-semibold tracking-[-0.03em]">Meds</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[24px] bg-bg-soft p-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange text-white">🔥</span>
          <p className="mt-2 font-display text-[30px] font-semibold"><span className="md-streak inline-block">6</span> <span className="text-[15px] text-ink-soft">days</span></p>
          <p className="text-[13px] text-ink-soft">Perfect-dose streak</p>
        </div>
        <div className="rounded-[24px] bg-bg-soft p-4">
          <p className="text-[13px] text-ink-soft">This week</p>
          <p className="font-display text-[30px] font-semibold">96%</p>
          <div className="mt-1 flex h-9 items-end gap-1.5">{[1, 1, 1, 0.5, 1, 1, 1].map((v, i) => <span key={i} className={"flex-1 rounded-full " + (v === 1 ? "bg-green" : "bg-butter")} style={{ height: v * 34 }} />)}</div>
        </div>
      </div>
      <div className="rounded-[24px] bg-bg-soft p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[16px] font-medium">Metformin · 7:00 PM</p>
          <span className="relative h-10 w-[104px]">
            <span className="md-btn absolute inset-0 flex items-center justify-center gap-1 rounded-full bg-btn text-[15px] font-semibold text-white"><Check size={15} /> Taken</span>
            <span className="md-done absolute inset-0 flex items-center justify-center rounded-full bg-[#e6f6ec] text-[15px] font-semibold text-green-ink">Done ✓</span>
          </span>
        </div>
        <div className="rounded-[18px] bg-white px-3">
          {step("Scheduled", "7:00 PM", true)}
          {step("Reminder sent", "7:00 PM", true)}
          {step("Taken", "7:04 PM", false, "md-step3", "md-time3")}
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-[22px] px-4 py-3 ring-1 ring-line">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-butter"><Pill size={18} /></span>
        <div><p className="font-medium">Metformin <span className="text-ink-soft">500 mg</span></p><p className="text-[13px] text-ink-soft">8:00 AM · 7:00 PM · with food</p></div>
      </div>
      <Tap />
    </div>
  );
}

/* Calendar mock */
function CalendarScreen() {
  const ref = useLoopInView((root) => {
    const tap = root.querySelector(".tap")!;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
    tl.set(root.querySelectorAll(".cl-prep"), { opacity: 0, y: 10 }).set(root.querySelector(".cl-btn"), { opacity: 1 });
    tapAt(tl, tap, 196, 362, 1);
    tl.to(root.querySelector(".cl-btn"), { opacity: 0, duration: 0.2 })
      .to(root.querySelectorAll(".cl-prep"), { opacity: 1, y: 0, duration: 0.5, ease: "expo.out", stagger: 0.25 })
      .to({}, { duration: 2.6 });
    return tl;
  });
  const days = [23, 24, 25, 26, 27, 28, 29];
  return (
    <div ref={ref} className="relative h-[798px] space-y-4 px-5 pt-3">
      <p className="font-display text-[32px] font-semibold tracking-[-0.03em]">Calendar</p>
      <div className="rounded-[24px] bg-bg-soft p-4">
        <div className="grid grid-cols-7 gap-1 text-center">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className="text-[12px] font-semibold text-ink-soft">{d}</span>)}
          {days.map((d) => (
            <span key={d} className={"relative flex h-14 items-center justify-center rounded-[14px] text-[16px] font-medium " + (d === 29 ? "bg-btn text-white" : d === 27 ? "bg-white ring-1 ring-line" : "")}>
              {d}
              {d === 29 && <span className="absolute bottom-1.5 h-1.5 w-1.5 rounded-full bg-butter" />}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-[22px] px-4 py-3 ring-1 ring-line">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-orange text-[14px] font-bold text-white">29</span>
        <div><p className="font-medium">Dr. Okafor · check-up</p><p className="text-[13px] text-ink-soft">Sunday · 10:30 AM · Riverside</p></div>
      </div>
      <div className="relative rounded-[24px] bg-[#e5f2ff] p-4">
        <div className="flex items-center gap-2">
          <KinMark size={22} />
          <p className="font-display text-[18px] font-semibold">Prep with Kin</p>
        </div>
        <div className="relative mt-3 min-h-[170px]">
          <span className="cl-btn absolute inset-x-0 top-0 flex h-12 items-center justify-center gap-2 rounded-full bg-btn text-[16px] font-semibold text-white"><Sparkles size={16} /> Prep with Kin</span>
          <div className="space-y-2 text-[15px]">
            <p className="cl-prep rounded-[16px] bg-white px-3 py-2">Bring your meter and med list.</p>
            <p className="cl-prep rounded-[16px] bg-white px-3 py-2">• I had 2 lows on skipped-breakfast days. What should I change?</p>
            <p className="cl-prep rounded-[16px] bg-white px-3 py-2">• Is my after-dinner walk enough exercise?</p>
          </div>
        </div>
      </div>
      <Tap />
    </div>
  );
}

const ITEMS = [
  { label: "Chat", color: "text-blue-ink", icon: <MessageCircle size={18} />, el: <ChatScreen /> },
  { label: "Meds", color: "text-green-ink", icon: <Pill size={18} />, el: <MedsScreen /> },
  { label: "Calendar", color: "text-orange-ink", icon: <CalendarDays size={18} />, el: <CalendarScreen /> },
];

const SNAP = { type: "spring", stiffness: 260, damping: 26, mass: 0.9 } as const;
const MD = "(min-width: 768px)";
function useIsMd() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(MD);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(MD).matches,
    () => true,
  );
}

/** Family-style phone row: one card is active (taller, phone lifted, coloured label),
 *  auto-advancing every few seconds; hover pauses, click selects. On mobile all cards are open. */
export function Phones() {
  const [active, setActive] = useState(1);
  const [paused, setPaused] = useState(false);
  const md = useIsMd();

  useEffect(() => {
    if (paused || !md) return;
    const id = setInterval(() => setActive((a) => (a + 1) % ITEMS.length), 5500);
    return () => clearInterval(id);
  }, [paused, md]);

  return (
    <section id="phones" className="scroll-mt-10 border-t border-[#F2F0ED]">
      <div className="mx-auto max-w-[1080px] px-6 py-24 md:py-32">
        <Reveal>
          <h2 data-reveal className="text-h2 max-w-[700px] text-[#121212]">Glucose, meds, meals and visits. All in one place.</h2>
        </Reveal>
        <Reveal className="mt-12 grid items-start gap-8 md:grid-cols-3 md:gap-6" stagger={0.1}>
          {ITEMS.map((it, i) => {
            const on = !md || i === active;
            return (
              <div
                key={it.label}
                data-reveal
                className="flex flex-col items-center"
                onMouseEnter={() => {
                  setPaused(true);
                  setActive(i);
                }}
                onMouseLeave={() => setPaused(false)}
              >
                <motion.button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={on}
                  aria-label={`Show ${it.label}`}
                  className="relative flex w-full cursor-pointer items-start justify-center overflow-hidden rounded-[28px] bg-bg-soft pt-8 text-left outline-offset-4"
                  initial={false}
                  animate={{ height: on ? 500 : 420 }}
                  transition={SNAP}
                >
                  <motion.div initial={false} animate={{ y: on ? -46 : 0 }} transition={SNAP} className="origin-top">
                    <PhoneFrame width={236}>{it.el}</PhoneFrame>
                  </motion.div>
                </motion.button>
                <motion.p
                  initial={false}
                  animate={{ opacity: on ? 1 : 0.55, y: on ? 0 : -4 }}
                  transition={SNAP}
                  className={"mt-5 flex items-center gap-2 text-[18px] font-medium transition-colors duration-300 " + (on ? it.color : "text-ink-soft")}
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-current/10">{it.icon}</span>
                  {it.label}
                </motion.p>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
