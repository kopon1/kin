"use client";
import { clipPoster, openVideo, type VideoId } from "./VideoModal";
import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Check, Cloud, Cpu, Database, Lock, MessageCircle, Play, ShieldCheck, WifiOff } from "lucide-react";
import { Reveal, useLoopInView } from "./motion";
import { PhoneFrame } from "./Phones";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Kin } from "@/components/kin/Kin";
import { KinLogo } from "@/components/kin/KinMark";
import { Bee, Flower, Sparkle, Star, Backdrop, Dot, PALETTE } from "@/components/art/Companions";
import { GITHUB_URL } from "./Nav";
import { NOT_MEDICAL_ADVICE } from "@/lib/safety";

gsap.registerPlugin(useGSAP, MotionPathPlugin);

/* ── Soft grey two-column feature list ───────────────────────────────── */
const FEATURES = [
  { label: "Persistent memory", color: "text-blue-ink", body: "Kin remembers your routines, foods, meds and the little things you mention, across every session. All of it stays on your device, and you can edit or delete anything." },
  { label: "Smart reminders", color: "text-green-ink", body: "Dose, water and check-in nudges that respect your quiet hours and skip themselves when you've already logged. Kin also suggests new ones from patterns it notices." },
  { label: "Medication tracker", color: "text-orange-ink", body: "See every dose as a simple timeline: scheduled, reminded, taken. Streaks and weekly adherence keep you motivated without the guilt." },
  { label: "Calendar", color: "text-amber-ink", body: "Check-ups, lab tests and eye exams in one place, with prep reminders the evening before and a “Prep with Kin” list of questions built from your own data." },
  { label: "Daily check-ins", color: "text-purple-ink", body: "Thirty seconds for mood, energy, stress and sleep, plus a short journal. Kin reflects back what it notices so burnout doesn't sneak up on you." },
  { label: "Doctor summaries", color: "text-blue-ink", body: "A one-page summary of glucose, adherence, symptoms and lifestyle, with questions for your care team. Print it or share it in seconds." },
];
export function FeatureList() {
  return (
    <section className="bg-[#FBFAF9]">
      <Reveal className="mx-auto grid max-w-[1080px] gap-x-16 gap-y-14 px-6 py-24 md:grid-cols-2 md:py-32" stagger={0.07}>
        {FEATURES.map((f) => (
          <div key={f.label} data-reveal>
            <p className={"text-[16px] font-semibold " + f.color}>{f.label}</p>
            <p className="mt-3 text-body text-ink-body">{f.body}</p>
          </div>
        ))}
      </Reveal>
    </section>
  );
}

/* ── Alternating feature rows ────────────────────────────────────────── */
const DEMO_FOR: Record<string, VideoId> = { "Private by default": "private", "How Kin remembers": "memory", "A day with Kin": "day" };
function WatchDemo({ title }: { title: string }) {
  const id = DEMO_FOR[title] ?? "day";
  return (
    <a href="#video" onClick={openVideo(id)} data-reveal className="group mt-8 inline-flex items-center gap-4 rounded-[14px] p-2 pr-6 transition-shadow duration-100 hover:shadow-[0_0_0_1px_#ECEAE6]">
      <span className="relative flex h-[52px] w-[84px] items-center justify-center overflow-hidden rounded-[10px] bg-[#e5f2ff]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={clipPoster(id)} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition-colors group-hover:bg-black/30"><Play size={18} fill="white" className="text-white" /></span>
      </span>
      <span>
        <span className="block text-[16px] font-medium text-ink">{title}</span>
        <span className="block text-[14px] text-ink-soft">Watch the demo</span>
      </span>
    </a>
  );
}

function Checklist({ items, color }: { items: string[]; color: string }) {
  return (
    <ul className="mt-7 grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
      {items.map((i) => (
        <li key={i} data-reveal className={"flex items-center gap-3 text-[18px] font-medium " + color}>
          <Check size={20} strokeWidth={2.6} /> {i}
        </li>
      ))}
    </ul>
  );
}

function PrivateArt() {
  const ref = useLoopInView((root) => {
    const tl = gsap.timeline({ repeat: -1, yoyo: true });
    tl.to(root.querySelectorAll(".pa-f"), { y: -8, duration: 1.8, ease: "sine.inOut", stagger: 0.3 });
    return tl;
  });
  return (
    <div ref={ref} className="relative flex h-full min-h-[420px] items-center justify-center">
      <svg viewBox="0 0 420 420" className="absolute inset-0 h-full w-full" aria-hidden>
        <Backdrop x={210} y={220} size={150} fill="#EEF6FF" />
        <g className="pa-f"><g transform="translate(90 130)"><rect x={-26} y={-8} width={52} height={44} rx={12} fill={PALETTE.sky} /><path d="M-15 -8 V-18 A15 15 0 0 1 15 -18 V-8" stroke={PALETTE.sky} strokeWidth={9} fill="none" /><circle cy={12} r={6} fill="#fff" /></g></g>
        <g className="pa-f"><g transform="translate(335 150) rotate(12)"><path d="M0 -34 L28 -22 V2 C28 20 14 32 0 38 C-14 32 -28 20 -28 2 V-22 Z" fill={PALETTE.blue} /><path d="M-10 2 L-2 10 L12 -6" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g></g>
        <g className="pa-f"><Sparkle x={320} y={300} s={0.7} fill={PALETTE.sky} /></g>
        <g className="pa-f"><Star x={100} y={300} s={0.6} fill={PALETTE.butter} /></g>
        <Dot x={60} y={220} size={7} fill={PALETTE.blue} />
        <ellipse cx={210} cy={360} rx={120} ry={14} fill="#E3F0FF" />
      </svg>
      <div className="relative mt-6"><Kin size={200} mood="sleepy" /></div>
    </div>
  );
}

function MemoryScreenMock() {
  const rows = [
    ["Health", "bg-[#ffece4] text-orange-ink", "Feels worse when she skips breakfast", true],
    ["Routines", "bg-[#e6f6ec] text-green-ink", "Walks after dinner most days, often with Sam", false],
    ["Food", "bg-[#fff3da] text-amber-ink", "Rice pushes her afternoon numbers up", false],
    ["Goals", "bg-[#e6f6ec] text-green-ink", "A1C under 7% by spring", true],
    ["People", "bg-[#f0eafd] text-purple-ink", "Doctor is Dr. Okafor at Riverside Clinic", false],
  ] as const;
  return (
    <div className="space-y-3 px-5 pt-3">
      <p className="font-display text-[30px] leading-tight font-semibold tracking-[-0.03em]">What Kin remembers</p>
      <p className="text-[14px] text-ink-soft">Stored only on this device.</p>
      {rows.map(([c, cls, t, pinned]) => (
        <div key={t} className={"rounded-[20px] px-4 py-3 " + (pinned ? "bg-[#fff6e5]" : "bg-bg-soft")}>
          <span className={"rounded-full px-2 py-0.5 text-[12px] font-semibold " + cls}>{c}</span>
          <p className="mt-1.5 text-[16px]">{t}</p>
          <p className="text-[12px] text-ink-soft">{pinned ? "Pinned · " : ""}used {Math.floor(t.length / 6)}×</p>
        </div>
      ))}
    </div>
  );
}

function HomeScreenMock() {
  return (
    <div className="space-y-4 px-5 pt-3">
      <p className="text-[14px] text-ink-soft">Friday, November 27</p>
      <p className="-mt-3 font-display text-[28px] font-semibold tracking-[-0.03em]">Good morning, Maya</p>
      <div className="relative pt-[60px]">
        <div className="absolute top-0 left-6 h-[78px] overflow-hidden"><div className="mt-[2px]"><Kin size={86} mood="happy" /></div></div>
        <div className="relative rounded-[26px] bg-[#e5f2ff] p-5">
          <p className="text-[13px] font-semibold text-blue-ink">Kin · today&apos;s briefing</p>
          <p className="mt-2 text-[17px] leading-[1.5]">Morning, Maya! You&apos;re seeing Dr. Okafor on Sunday, so I drafted your questions. Rushed morning? A yogurt beats skipping breakfast.</p>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-[24px] bg-bg-soft p-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue text-white">💊</span>
        <div className="flex-1"><p className="font-medium">Metformin · 8:00 AM</p><p className="text-[13px] text-ink-soft">Reminder sent · tap when done</p></div>
        <span className="rounded-full bg-btn px-3 py-1.5 text-[13px] font-semibold text-white">Taken</span>
      </div>
    </div>
  );
}

function Row({ flip, eyebrow, color, check, title, body, items, art, demo }: {
  flip?: boolean; eyebrow: string; color: "blue" | "green" | "orange"; check: string; title: string; body: string; items: string[]; art: React.ReactNode; demo: string;
}) {
  return (
    <Reveal className="grid items-center gap-12 border-t border-[#F2F0ED] py-24 md:grid-cols-2 md:gap-24 md:py-28" stagger={0.06}>
      <div data-reveal className={"overflow-hidden rounded-[28px] bg-bg-soft " + (flip ? "md:order-2" : "")}>{art}</div>
      <div className={flip ? "md:order-1" : ""}>
        <div data-reveal><Eyebrow color={color}>{eyebrow}</Eyebrow></div>
        <h2 data-reveal className="text-h2 mt-4 text-[#121212] lg:text-[46px]">{title}</h2>
        <p data-reveal className="mt-6 text-[19px] leading-[1.6] text-ink-body">{body}</p>
        <Checklist items={items} color={check} />
        <WatchDemo title={demo} />
      </div>
    </Reveal>
  );
}

export function FeatureRows() {
  return (
    <section id="privacy" className="mx-auto max-w-[1080px] scroll-mt-10 px-6">
      <Row
        eyebrow="Private by design"
        color="blue"
        check="text-blue-ink"
        title="Runs on your device. Calls the cloud only when you ask."
        body="Kin uses Gemini Nano built into Chrome, so most replies never leave your computer. Your memories and logs live in your browser. The cloud is a backup, not a default."
        items={["On-device Gemini Nano", "Works offline", "Your history stays with you", "Export anytime"]}
        art={<PrivateArt />}
        demo="Private by default"
      />
      <Row
        flip
        eyebrow="Memory"
        color="green"
        check="text-green-ink"
        title="An assistant that actually knows you."
        body="Mention something once and Kin keeps it: the walk after dinner, the breakfast you shouldn't skip, the doctor's name. Every answer is built from what you've told it, and you're always in control."
        items={["Learns from chat", "Edit, pin or delete", "Updates, never duplicates", "Recalls what matters"]}
        art={<div className="flex h-[480px] justify-center pt-10"><PhoneFrame width={250}><MemoryScreenMock /></PhoneFrame></div>}
        demo="How Kin remembers"
      />
      <Row
        eyebrow="Proactive"
        color="orange"
        check="text-orange-ink"
        title="Kin speaks up before you have to ask."
        body="Every morning Kin writes your briefing from memory. It nudges you when a dose is due, stays quiet while you sleep, and gets you ready the evening before a visit."
        items={["Morning briefing", "Smart dose reminders", "Quiet hours", "Visit prep"]}
        art={<div className="flex h-[480px] justify-center pt-10"><PhoneFrame width={250}><HomeScreenMock /></PhoneFrame></div>}
        demo="A day with Kin"
      />
    </section>
  );
}

/* ── How it's built ─────────────────────────────────────────────────── */
const Box = ({ icon, title, sub, tone }: { icon: React.ReactNode; title: string; sub: string; tone: string }) => (
  <div data-reveal className="flex items-start gap-3 rounded-[22px] bg-white p-4 ring-1 ring-line">
    <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white " + tone}>{icon}</span>
    <div>
      <p className="text-[16px] font-semibold">{title}</p>
      <p className="text-[14px] leading-snug text-ink-soft">{sub}</p>
    </div>
  </div>
);
const Arrow = () => <div className="flex items-center justify-center py-1 text-ink-soft md:py-0" aria-hidden><ArrowRight className="rotate-90 md:rotate-0" size={22} /></div>;

export function Architecture() {
  return (
    <section id="how" className="scroll-mt-10 bg-[#FBFAF9]">
      <div className="mx-auto max-w-[1080px] px-6 py-24 md:py-32">
        <Reveal>
          <div data-reveal><Eyebrow color="purple">How it&apos;s built</Eyebrow></div>
          <h2 data-reveal className="text-h2 mt-4 max-w-[640px] text-[#121212]">Hybrid AI with Firebase AI Logic.</h2>
          <p data-reveal className="mt-5 max-w-[640px] text-body text-ink-body">
            Every message goes through the same path. Kin builds context from on-device memory, then Firebase AI Logic routes it to Gemini Nano in Chrome when it can, and to cloud Gemini when it must. With no model available at all, a built-in rule engine still logs, remembers and keeps you safe.
          </p>
        </Reveal>
        <Reveal className="mt-12 grid items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1.25fr]" stagger={0.08}>
          <div className="space-y-3">
            <Box icon={<MessageCircle size={18} />} title="You" sub="Chat, check-ins, quick logs" tone="bg-btn" />
            <Box icon={<ShieldCheck size={18} />} title="Safety rules first" sub="Hardcoded lows and highs, never AI" tone="bg-orange" />
          </div>
          <Arrow />
          <div className="space-y-3">
            <Box icon={<Database size={18} />} title="Memory (IndexedDB)" sub="Profile, meds, logs, memories, via Dexie" tone="bg-purple-ink" />
            <Box icon={<Lock size={18} />} title="Context builder" sub="Ranked memories + 3 days of logs, under 9k tokens" tone="bg-[#9a72f0]" />
          </div>
          <Arrow />
          <div className="space-y-3">
            <Box icon={<Cpu size={18} />} title="Gemini Nano · on-device" sub="InferenceMode.PREFER_ON_DEVICE · chat, briefing, JSON extraction" tone="bg-green" />
            <Box icon={<Cloud size={18} />} title="Gemini · cloud" sub="Fallback for everyday · ONLY_IN_CLOUD for doctor summaries" tone="bg-blue" />
            <Box icon={<WifiOff size={18} />} title="Local rule engine" sub="Offline and no Nano: still logs and answers from memory" tone="bg-[#8b8986]" />
          </div>
        </Reveal>
        <Reveal className="mt-8">
          <p data-reveal className="text-[14px] text-ink-soft">
            Every reply shows its source: <span className="rounded-full bg-[#e6f6ec] px-2 py-0.5 font-medium text-green-ink">On-device</span>{" "}
            <span className="rounded-full bg-[#e5f2ff] px-2 py-0.5 font-medium text-blue-ink">Cloud</span>{" "}
            <span className="rounded-full bg-btn-soft px-2 py-0.5 font-medium">Offline rules</span>, read from <code className="rounded bg-white px-1">response.inferenceSource</code>.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ── Footer scene + footer ───────────────────────────────────────────── */
function FooterScene() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.to(".fs-bee", {
        motionPath: { path: ".fs-trail", align: ".fs-trail", alignOrigin: [0.5, 0.5], autoRotate: false, start: 1, end: 0 },
        duration: 7,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });
      gsap.to(".fs-flower", { rotation: 6, transformOrigin: "50% 100%", duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut", stagger: 0.4 });
      gsap.to(".fs-spark", { scale: 1.3, opacity: 0.5, transformOrigin: "50% 50%", duration: 1.2, yoyo: true, repeat: -1, ease: "sine.inOut", stagger: 0.3 });
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className="relative h-[300px] w-full max-w-[560px]" aria-label="Kin relaxing on the grass while a bee flies by" role="img">
      <svg viewBox="0 0 560 300" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <path className="fs-trail" d="M40 120 C90 80 160 70 210 110 C240 135 225 170 200 160 C175 150 200 110 260 95 C320 80 360 110 380 150" stroke={PALETTE.cream} strokeWidth={7} strokeLinecap="round" fill="none" />
        <g className="fs-spark"><Star x={260} y={40} s={0.55} /></g>
        <g className="fs-spark"><Sparkle x={330} y={60} s={0.5} fill={PALETTE.cream} /></g>
        <g className="fs-spark"><Sparkle x={130} y={50} s={0.4} fill={PALETTE.butter} /></g>
        <g className="fs-spark"><Star x={490} y={70} s={0.45} fill={PALETTE.butter} /></g>
        <path d="M30 268 C30 210 70 180 110 190 C120 160 170 160 180 200 C200 196 214 214 214 268 Z" fill={PALETTE.green} />
        <path d="M170 268 C170 236 190 222 214 228 C226 214 256 218 258 244 C270 244 280 254 280 268 Z" fill="#5BB37C" />
        <g className="fs-flower"><path d="M120 268 V200" stroke={PALETTE.green} strokeWidth={6} strokeLinecap="round" /><Flower x={120} y={188} s={1.6} petal={PALETTE.butter} center={PALETTE.orange} /></g>
        <g className="fs-flower"><path d="M246 268 V226" stroke={PALETTE.green} strokeWidth={5} strokeLinecap="round" /><Flower x={246} y={218} s={1.1} petal={PALETTE.sky} center={PALETTE.butter} /></g>
        <ellipse cx={440} cy={268} rx={110} ry={14} fill={PALETTE.green} />
        <g className="fs-bee"><Bee s={1.4} /></g>
      </svg>
      <div className="absolute right-[44px] bottom-[18px]"><Kin size={170} mood="sleepy" title="Kin" /></div>
    </div>
  );
}

export function Footer() {
  return (
    <footer>
      <section className="bg-[#FBFAF9]">
        <Reveal className="mx-auto grid max-w-[1080px] items-center gap-10 px-6 py-20 md:grid-cols-2 md:py-24">
          <div>
            <h2 data-reveal className="text-h2 text-[#121212]">Meet Kin.</h2>
            <p data-reveal className="mt-5 max-w-[440px] text-body text-ink-body">
              A private AI companion for living with diabetes. It remembers, reminds and works offline, so you can get on with your day.
            </p>
            <Link data-reveal href="/app/" className="mt-6 inline-flex items-center gap-2 text-[18px] font-medium text-blue-ink hover:gap-3 transition-[gap]">
              Open Kin <ArrowRight size={18} />
            </Link>
          </div>
          <div data-reveal className="flex justify-center md:justify-end"><FooterScene /></div>
        </Reveal>
      </section>
      <div className="mx-auto grid max-w-[1080px] gap-10 px-6 py-14 md:grid-cols-[1fr_auto_auto_auto]">
        <div>
          <KinLogo />
          <p className="mt-4 max-w-[300px] text-[13px] leading-relaxed text-ink-soft">{NOT_MEDICAL_ADVICE}</p>
          <p className="mt-2 text-[13px] text-ink-soft">Built for #BuildHybridAI 2026. Apache-2.0 licensed.</p>
        </div>
        {[
          ["Product", [["Open Kin", "/app/"], ["Try the demo", "/app/?demo=1"], ["Why Kin", "/why/"], ["Research", "/research/"], ["Features", "/#features"], ["Privacy", "/#privacy"]]],
          ["Build", [["How it works", "/#how"], ["GitHub", GITHUB_URL], ["Meet the mascot", "/mascot/"], ["Styleguide", "/styleguide/"]]],
          ["Legal", [["Apache-2.0 License", GITHUB_URL + "/blob/main/LICENSE"], ["Not medical advice", "/why/"]]],
        ].map(([h, ls]) => (
          <div key={h as string}>
            <p className="text-[15px] font-medium text-ink">{h as string}</p>
            <ul className="mt-3 space-y-2">
              {(ls as string[][]).map(([l, href]) => (
                <li key={l}><a href={href} className="text-[15px] text-ink-soft transition-colors hover:text-ink">{l}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="pb-10 text-center text-[12px] text-ink-soft">© 2026 Kin. Illustrations and characters are original.</p>
    </footer>
  );
}
