"use client";
import { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  BellRing, Brain, ClipboardList, CloudOff, Cpu, Droplet, KeyRound, Lock, MessageCircle,
  NotebookPen, ShieldCheck, Signal, Stethoscope, Utensils, WifiOff,
} from "lucide-react";
import { Reveal, WordReveal, EXPO } from "./motion";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { PillLink } from "@/components/ui/Button";
import { Kin } from "@/components/kin/Kin";
import { HeartBuddy, PillBuddy, CalendarBuddy, Standalone } from "@/components/art/Companions";

import { WhyHelps } from "./WhyHelps";

gsap.registerPlugin(useGSAP);

const SRC = {
  idf: "https://diabetesatlas.org/resources/idf-diabetes-atlas-2025/",
  idfNews: "https://idf.org/news-and-resources/news/idf-diabetes-atlas-11th-edition/",
  who: "https://www.who.int/news-room/fact-sheets/detail/diabetes",
  adherence: "https://iris.who.int/handle/10665/42682",
};

/* ── Hero ─────────────────────────────────────────────────────────────── */
function Hero() {
  return (
    <section className="relative mx-auto max-w-[1080px] px-6 pt-16 pb-20 text-center md:pt-24 md:pb-28">
      <Reveal><div data-reveal><Eyebrow color="blue">Why Kin exists</Eyebrow></div></Reveal>
      <WordReveal text="Diabetes is lived between appointments." className="text-hero mx-auto mt-4 max-w-[760px] text-ink" />
      <Reveal delay={0.5}>
        <p data-reveal className="mx-auto mt-6 max-w-[560px] text-[17px] leading-[1.6] font-medium text-[#55534f] md:text-[19px]">
          A few hours a year with a doctor. Every other hour, you&apos;re on your own with the numbers, the meals and the meds. Kin is built for those hours.
        </p>
      </Reveal>
      <div className="pointer-events-none mx-auto mt-10 flex items-end justify-center gap-6" aria-hidden>
        <Standalone size={92}><PillBuddy /></Standalone>
        <Kin size={120} mood="happy" />
        <Standalone size={92}><HeartBuddy /></Standalone>
      </div>
    </section>
  );
}

/* ── What is diabetes ─────────────────────────────────────────────────── */
function WhatIs() {
  const steps = [
    { icon: <Utensils size={22} />, tone: "bg-orange", title: "Food becomes glucose", body: "Your body breaks food down into glucose, a sugar that every cell uses for energy." },
    { icon: <KeyRound size={22} />, tone: "bg-blue", title: "Insulin is the key", body: "Insulin, a hormone from the pancreas, unlocks your cells so glucose can get in." },
    { icon: <Droplet size={22} />, tone: "bg-purple-ink", title: "With diabetes, the key fails", body: "There's too little insulin, or the body stops responding to it. Glucose builds up in the blood." },
  ];
  return (
    <section id="what" className="scroll-mt-10 bg-[#FBFAF9]">
      <div className="mx-auto max-w-[1080px] px-6 py-24 md:py-32">
        <Reveal>
          <div data-reveal><Eyebrow color="purple">What is diabetes?</Eyebrow></div>
          <h2 data-reveal className="text-h2 mt-4 max-w-[680px] text-[#121212]">A problem with how the body uses sugar.</h2>
          <p data-reveal className="text-body mt-5 max-w-[640px] text-ink-body">
            Diabetes is a long-term condition where blood glucose stays too high. Over years, that damages blood vessels and nerves. Glucose that drops too low is dangerous too, within minutes.
          </p>
        </Reveal>
        <Reveal className="mt-12 grid gap-4 md:grid-cols-3" stagger={0.1}>
          {steps.map((s, i) => (
            <div key={s.title} data-reveal className="relative rounded-[28px] bg-white p-7">
              <span className="text-[13px] font-semibold text-ink-soft">0{i + 1}</span>
              <span className={`mt-4 flex h-12 w-12 items-center justify-center rounded-full text-white ${s.tone}`}>{s.icon}</span>
              <p className="mt-5 text-[19px] font-semibold tracking-[-0.01em] text-ink">{s.title}</p>
              <p className="mt-2 text-[15.5px] leading-[1.55] text-ink-body">{s.body}</p>
            </div>
          ))}
        </Reveal>
        <Reveal className="mt-4 grid gap-4 md:grid-cols-2" stagger={0.1}>
          <div data-reveal className="rounded-[28px] bg-white p-7">
            <p className="text-[13px] font-semibold text-blue-ink">Type 1</p>
            <p className="mt-2 text-[19px] font-semibold text-ink">The body stops making insulin.</p>
            <p className="mt-2 text-[15.5px] leading-[1.55] text-ink-body">An autoimmune condition, often found in childhood or young adulthood. It needs insulin every day.</p>
          </div>
          <div data-reveal className="rounded-[28px] bg-white p-7">
            <p className="text-[13px] font-semibold text-green-ink">Type 2 · the vast majority</p>
            <p className="mt-2 text-[19px] font-semibold text-ink">The body can&apos;t use insulin well.</p>
            <p className="mt-2 text-[15.5px] leading-[1.55] text-ink-body">
              Over 95% of people with diabetes have type 2, according to the WHO. It&apos;s managed day to day with food, movement, tablets and sometimes insulin. That daily management is what Kin helps with.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ── Scale: count-up stats ────────────────────────────────────────────── */
function Stat({ value, suffix, label, sub }: { value: number; suffix: string; label: string; sub: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    const el = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const o = { v: 0 };
    el.textContent = "0";
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      gsap.to(o, { v: value, duration: 1.6, ease: EXPO, onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString("en-US")) });
      io.disconnect();
    }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  });
  return (
    <div data-reveal className="rounded-[28px] bg-bg-soft p-7">
      <p className="font-display text-[52px] leading-none font-semibold tracking-[-0.04em] text-ink md:text-[60px]">
        <span ref={ref}>{value.toLocaleString("en-US")}</span>
        <span className="text-[0.6em]">{suffix}</span>
      </p>
      <p className="mt-4 text-[16px] font-semibold text-ink">{label}</p>
      <p className="mt-1 text-[14.5px] leading-[1.5] text-ink-soft">{sub}</p>
    </div>
  );
}

function Scale() {
  return (
    <section id="scale" className="scroll-mt-10">
      <div className="mx-auto max-w-[1080px] px-6 py-24 md:py-32">
        <Reveal>
          <div data-reveal><Eyebrow color="orange">How big is it?</Eyebrow></div>
          <h2 data-reveal className="text-h2 mt-4 max-w-[680px] text-[#121212]">One in nine adults. And growing.</h2>
        </Reveal>
        <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" stagger={0.08}>
          <Stat value={589} suffix="M" label="adults live with diabetes" sub="About 1 in 9 adults aged 20 to 79, worldwide." />
          <Stat value={853} suffix="M" label="expected by 2050" sub="A 46% rise in about 25 years." />
          <Stat value={252} suffix="M" label="don't know they have it" sub="Roughly 4 in 10 are undiagnosed." />
          <Stat value={81} suffix="%" label="live in low- and middle-income countries" sub="Where clinics are stretched and mobile data isn't always cheap." />
        </Reveal>
        <p className="mt-5 text-[13px] text-ink-soft">
          Source: <a className="underline underline-offset-2 hover:text-ink" href={SRC.idf} target="_blank" rel="noreferrer">IDF Diabetes Atlas, 11th edition (2025)</a>.
        </p>
      </div>
    </section>
  );
}

/* ── The gap: a year in hours ─────────────────────────────────────────── */
function Hours() {
  const bar = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const el = bar.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.set(el, { scaleX: 0 });
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      gsap.to(el, { scaleX: 1, duration: 1.8, ease: EXPO, delay: 0.2 });
      io.disconnect();
    }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(el);
    return () => io.disconnect();
  });
  return (
    <section className="bg-[#FBFAF9]">
      <div className="mx-auto max-w-[1080px] px-6 py-24 md:py-32">
        <Reveal>
          <div data-reveal><Eyebrow color="green">The real problem</Eyebrow></div>
          <h2 data-reveal className="text-h2 mt-4 max-w-[720px] text-[#121212]">Care happens in the clinic. Diabetes happens everywhere else.</h2>
          <p data-reveal className="text-body mt-5 max-w-[640px] text-ink-body">
            Four check-ups a year is about two hours with a care team. The other 8,758 hours are spent alone with the readings, the meals, the doses and the worry.
          </p>
        </Reveal>
        <Reveal className="mt-12" y={16}>
          <div data-reveal className="rounded-[28px] bg-white p-6 md:p-8">
            <div className="flex items-baseline justify-between text-[13px] font-semibold">
              <span className="text-blue-ink">With your care team · ~2 h</span>
              <span className="text-ink-soft">One year · 8,760 h</span>
            </div>
            <div className="relative mt-3 h-14 overflow-hidden rounded-[16px] bg-line">
              <div ref={bar} className="absolute inset-0 origin-left rounded-[16px] bg-green" />
              <div className="absolute inset-y-0 left-0 w-[3px] bg-blue" />
              <span className="absolute inset-0 flex items-center justify-center text-[15px] font-semibold text-white">On your own · 8,758 h</span>
            </div>
            <p className="mt-3 text-[12.5px] text-ink-soft">Illustrative: four 30-minute visits a year.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ── Problems → what Kin does ─────────────────────────────────────────── */
const PAIRS = [
  {
    icon: <NotebookPen size={20} />, problem: "Tracking feels like homework.",
    detail: "Most apps are forms and spreadsheets. People stop logging within weeks.",
    kin: "Just say it. \"Had 142 after lunch, took my metformin\" becomes a reading and a dose, logged.",
    kicon: <MessageCircle size={18} />,
  },
  {
    icon: <BellRing size={20} />, problem: "Doses get missed.",
    detail: <>For long-term conditions, only about half of people take treatment as prescribed (<a className="underline underline-offset-2" href={SRC.adherence} target="_blank" rel="noreferrer">WHO</a>).</>,
    kin: "Gentle reminders that skip themselves when you've already logged the dose, plus a clear daily timeline.",
    kicon: <ClipboardList size={18} />,
  },
  {
    icon: <Brain size={20} />, problem: "Nothing remembers you.",
    detail: "Every app and every chatbot starts from zero. You repeat your story again and again.",
    kin: "Persistent memory you can see as a second brain. Kin remembers your routines, family, allergies and goals, even in a new chat.",
    kicon: <Brain size={18} />,
  },
  {
    icon: <Stethoscope size={20} />, problem: "Appointments start from scratch.",
    detail: "Short visits, scattered notes, and three months of details that are hard to recall.",
    kin: "A one-page doctor summary from your own data, with questions ready for your care team.",
    kicon: <Stethoscope size={18} />,
  },
  {
    icon: <Lock size={20} />, problem: "Health data is personal.",
    detail: "Glucose readings, moods and meds are not something everyone wants on a stranger's server.",
    kin: "Everything is stored in your browser. With Gemini Nano, replies are generated on your device too.",
    kicon: <Cpu size={18} />,
  },
  {
    icon: <Signal size={20} />, problem: "Connection isn't guaranteed.",
    detail: "Most people with diabetes live where mobile data can be patchy or costly.",
    kin: "Kin works offline. On-device AI first, the cloud only when it helps, and a local rule engine when there's no model at all.",
    kicon: <WifiOff size={18} />,
  },
];

function Pairs() {
  return (
    <section id="kin" className="scroll-mt-10">
      <div className="mx-auto max-w-[1080px] px-6 py-24 md:py-32">
        <Reveal>
          <div data-reveal><Eyebrow color="blue">Why we built Kin</Eyebrow></div>
          <h2 data-reveal className="text-h2 mt-4 max-w-[720px] text-[#121212]">Six everyday problems. One companion.</h2>
          <p data-reveal className="text-body mt-5 max-w-[640px] text-ink-body">
            Kin doesn&apos;t replace your care team. It fills the hours between visits, so the next visit starts with the full picture.
          </p>
        </Reveal>
        <div className="mt-12 space-y-3">
          {PAIRS.map((p) => (
            <Reveal key={p.problem} className="grid gap-3 md:grid-cols-2" stagger={0.08} y={20}>
              <div data-reveal className="flex gap-4 rounded-[24px] bg-bg-soft p-6">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-ink-soft">{p.icon}</span>
                <div>
                  <p className="text-[17px] font-semibold text-ink">{p.problem}</p>
                  <p className="mt-1 text-[15px] leading-[1.55] text-ink-soft">{p.detail}</p>
                </div>
              </div>
              <div data-reveal className="flex gap-4 rounded-[24px] bg-[#e5f2ff] p-6">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue text-white">{p.kicon}</span>
                <div>
                  <p className="text-[13px] font-semibold text-blue-ink">Kin</p>
                  <p className="mt-1 text-[15.5px] leading-[1.55] text-ink">{p.kin}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Why it matters ───────────────────────────────────────────────────── */
function Matters() {
  return (
    <section className="bg-[#FBFAF9]">
      <div className="mx-auto grid max-w-[1080px] items-center gap-12 px-6 py-24 md:grid-cols-[1.2fr_1fr] md:py-32">
        <Reveal>
          <div data-reveal><Eyebrow color="orange">Why it matters</Eyebrow></div>
          <h2 data-reveal className="text-h2 mt-4 text-[#121212]">Small days add up to big outcomes.</h2>
          <p data-reveal className="text-body mt-5 text-ink-body">
            Over time, diabetes is a major cause of blindness, kidney failure, heart attacks, stroke and lower-limb amputation (<a className="underline underline-offset-2" href={SRC.who} target="_blank" rel="noreferrer">WHO</a>). Steady everyday care lowers those risks. That everyday part is the one with the least support.
          </p>
          <p data-reveal className="text-body mt-4 text-ink-body">
            A companion that listens, remembers and nudges at the right moment won&apos;t cure anything. It can make the right thing a little easier, every day, for years.
          </p>
        </Reveal>
        <Reveal className="space-y-3" stagger={0.1}>
          {[
            { icon: <ShieldCheck size={18} />, t: "Calm help in a low", s: "Clear steps on screen the moment a reading drops, then a check-in 15 minutes later." },
            { icon: <Stethoscope size={18} />, t: "Better visits", s: "Your doctor sees a month of readings, meds and symptoms on one page." },
            { icon: <CloudOff size={18} />, t: "Works anywhere", s: "Thinks on your device with Gemini Nano, even without a signal." },
          ].map((x) => (
            <div key={x.t} data-reveal className="flex items-start gap-4 rounded-[24px] bg-white p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green text-white">{x.icon}</span>
              <div>
                <p className="text-[16px] font-semibold text-ink">{x.t}</p>
                <p className="mt-0.5 text-[14.5px] leading-[1.5] text-ink-soft">{x.s}</p>
              </div>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* ── CTA + sources ────────────────────────────────────────────────────── */
function Cta() {
  return (
    <section>
      <Reveal className="mx-auto max-w-[1080px] px-6 py-24 text-center md:py-28">
        <div data-reveal className="flex justify-center" aria-hidden>
          <Standalone size={104}><CalendarBuddy /></Standalone>
        </div>
        <h2 data-reveal className="text-h2 mx-auto mt-6 max-w-[600px] text-[#121212]">See it for yourself.</h2>
        <p data-reveal className="text-body mx-auto mt-4 max-w-[480px] text-ink-body">Open Kin with a month of Maya&apos;s readings, meds and visits, and ask it anything.</p>
        <div data-reveal className="mt-8 flex flex-wrap justify-center gap-3">
          <PillLink href="/app/?demo=1">Try the demo</PillLink>
          <PillLink href="/" variant="soft">Back to Kin</PillLink>
        </div>
        <div data-reveal className="mx-auto mt-16 max-w-[640px] text-left text-[13px] leading-[1.6] text-ink-soft">
          <p className="font-semibold text-ink">Sources · <a href="/research/" className="underline underline-offset-2 hover:text-ink">see the charts</a></p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li><a className="underline underline-offset-2 hover:text-ink" href={SRC.idf} target="_blank" rel="noreferrer">IDF Diabetes Atlas, 11th edition (2025)</a>: prevalence, 2050 projection, undiagnosed and income-level figures. See also the <a className="underline underline-offset-2 hover:text-ink" href={SRC.idfNews} target="_blank" rel="noreferrer">IDF announcement</a>.</li>
            <li><a className="underline underline-offset-2 hover:text-ink" href={SRC.who} target="_blank" rel="noreferrer">WHO diabetes fact sheet</a>: type 2 share and complications.</li>
            <li><a className="underline underline-offset-2 hover:text-ink" href={SRC.adherence} target="_blank" rel="noreferrer">WHO, Adherence to Long-Term Therapies (2003)</a>: about 50% adherence to long-term treatment in developed countries.</li>
          </ul>
          <p className="mt-4">Kin is not a medical device and does not give medical advice. Always follow your care team.</p>
        </div>
        <Link href="/app/" className="sr-only">Open Kin</Link>
      </Reveal>
    </section>
  );
}

export function WhyPage() {
  return (
    <>
      <Hero />
      <WhatIs />
      <Scale />
      <Hours />
      <Pairs />
      <WhyHelps />
      <Matters />
      <Cta />
    </>
  );
}

