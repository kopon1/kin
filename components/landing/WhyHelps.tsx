"use client";
/* Why Kin → "How Kin helps": a day with Kin (24-hour strip of the moments Kin steps in) and the
 * research findings mapped to the feature that answers each one. Animated in view, hoverable. */
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";

const EASE = [0.19, 1, 0.22, 1] as const;
const C = { remind: "#FF5A1F", log: "#4DACFF", ask: "#45C37B", prep: "#9B7BF2" };
type Kind = keyof typeof C;
const KIND_LABEL: Record<Kind, string> = { remind: "Reminds", log: "Logs from chat", ask: "Speaks first", prep: "Prepares" };

const DAY: { t: number; kind: Kind; title: string; body: string }[] = [
  { t: 7, kind: "ask", title: "7:00 · Morning briefing", body: "Writes your day from memory: readings, meds, the visit on Thursday." },
  { t: 8, kind: "remind", title: "8:00 · Metformin", body: "A short nudge. It stays quiet if you've already logged it." },
  { t: 8.4, kind: "log", title: "8:25 · \"Oatmeal, took my metformin\"", body: "Logged the meal and ticked off the dose from one sentence." },
  { t: 11.5, kind: "ask", title: "11:30 · Rushed morning?", body: "Skipped breakfast tends to bring a low before lunch. A heads-up." },
  { t: 14.7, kind: "log", title: "14:40 · \"142 after lunch\"", body: "Reading saved and compared with your usual afternoons." },
  { t: 15, kind: "remind", title: "15:00 · Water break", body: "Counts toward today's goal." },
  { t: 19, kind: "remind", title: "19:00 · Metformin with dinner", body: "Timed with the meal, as prescribed." },
  { t: 19.6, kind: "ask", title: "19:40 · Walk after dinner?", body: "Learned from your routine: walks bring your evening numbers down." },
  { t: 20.5, kind: "prep", title: "20:30 · Ready for tomorrow's visit", body: "Questions for Dr. Okafor and a one-page summary." },
  { t: 21, kind: "log", title: "21:00 · Evening check-in", body: "Mood, energy, sleep, and a short reflection back." },
];

function DayStrip() {
  const [hover, setHover] = useState<number | null>(null);
  const x = (t: number) => ((t - 5) / 19) * 100; // 5:00 → 24:00
  return (
    <div>
      <div className="relative h-[170px]">
        {/* quiet hours */}
        <div className="absolute top-[64px] h-12 rounded-l-[14px] bg-[#EEF0F6]" style={{ left: 0, width: `${x(6.75)}%` }} />
        <div className="absolute top-[64px] h-12 rounded-r-[14px] bg-[#EEF0F6]" style={{ left: `${x(22.5)}%`, right: 0 }} />
        <span className="absolute top-[112px] text-[12px] text-ink-soft" style={{ left: `${x(22.6)}%` }}>Quiet hours</span>
        {/* track */}
        <motion.div
          className="absolute top-[86px] h-[4px] origin-left rounded-full bg-[#DCD8D1]"
          style={{ left: `${x(6.75)}%`, width: `${x(22.5) - x(6.75)}%` }}
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: EASE }}
        />
        {DAY.map((d, i) => (
          <div key={d.t} className="absolute top-[88px] -translate-x-1/2 -translate-y-1/2" style={{ left: `${x(d.t)}%` }}>
            <motion.button
              aria-label={`${d.title}. ${d.body}`}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className="flex h-10 w-10 items-center justify-center"
              initial={{ scale: 0 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", damping: 14, stiffness: 300, delay: 0.5 + i * 0.09 }}
            >
              <span
                className="block rounded-full ring-[3px] ring-white transition-all duration-200"
                style={{ background: C[d.kind], width: hover === i ? 24 : 16, height: hover === i ? 24 : 16, opacity: hover != null && hover !== i ? 0.45 : 1 }}
              />
            </motion.button>
          </div>
        ))}
        {hover != null && (
          <motion.div
            key={hover}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-none absolute top-0 z-10 w-[260px] -translate-x-1/2 rounded-[14px] bg-ink px-3.5 py-2.5 text-white shadow-lg"
            style={{ left: `${Math.min(82, Math.max(18, x(DAY[hover].t)))}%` }}
          >
            <p className="text-[13.5px] font-semibold">{DAY[hover].title}</p>
            <p className="mt-0.5 text-[12.5px] leading-snug opacity-75">{DAY[hover].body}</p>
          </motion.div>
        )}
        {[6, 9, 12, 15, 18, 21].map((h) => (
          <span key={h} className="absolute top-[140px] -translate-x-1/2 text-[12px] whitespace-nowrap text-ink-soft tabular-nums" style={{ left: `${x(h)}%` }}>
            {h === 24 ? "12 AM" : h === 12 ? "12 PM" : h > 12 ? `${h - 12} PM` : `${h} AM`}
          </span>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-ink-body">
        {(Object.keys(C) as Kind[]).map((k) => (
          <span key={k} className="flex items-center gap-2"><i className="h-3 w-3 rounded-full" style={{ background: C[k] }} />{KIND_LABEL[k]} · {DAY.filter((d) => d.kind === k).length}</span>
        ))}
      </div>
    </div>
  );
}

/** Each finding → what Kin does about it, with a small chart of the finding. */
const MAP: { stat: number; max: number; display: string; finding: string; cite: string; fig: string; does: string; feature: string; color: string }[] = [
  { stat: 50, max: 100, display: "~50%", finding: "take long-term treatment as prescribed", cite: "WHO 2003", fig: "adherence", feature: "Smart reminders", does: "Dose nudges at the right moment, quiet once it's logged, learned from your routine.", color: "#FF5A1F" },
  { stat: 0.67, max: 1, display: "−0.67", finding: "points lower A1C with self-management apps in type 2", cite: "JMIR 2017", fig: "apps", feature: "Logging by conversation", does: "Readings, meals and doses from one sentence or a photo, so tracking actually happens.", color: "#4DACFF" },
  { stat: 37, max: 100, display: "37%", finding: "fewer eye, kidney and nerve complications per 1-point A1C drop", cite: "UKPDS, BMJ 2000", fig: "every-point", feature: "Patterns it remembers", does: "Connects a high or a low to what you told it weeks ago, and suggests one small change.", color: "#45C37B" },
  { stat: 50.5, max: 100, display: "50.5%", finding: "of U.S. adults reach their A1C target", cite: "NEJM 2021", fig: "control", feature: "Doctor-ready summary", does: "A one-page report of readings, time in range and missed doses for every visit.", color: "#9B7BF2" },
];

function EvidenceMap() {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {MAP.map((m, i) => (
        <motion.div
          key={m.feature}
          onPointerEnter={() => setHover(i)}
          onPointerLeave={() => setHover(null)}
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          whileHover={{ y: -4 }}
          transition={{ duration: 0.6, ease: EASE, delay: i * 0.08 }}
          className="flex flex-col rounded-[26px] bg-[#F8F7F4] p-6 transition-shadow hover:shadow-[0_20px_44px_-22px_rgba(0,0,0,0.28)]"
        >
          <div className="flex items-baseline gap-3">
            <p className="font-display text-[40px] leading-none font-semibold tracking-[-0.04em] text-[#121212] tabular-nums">{m.display}</p>
            <p className="text-[14px] leading-snug text-ink-soft">{m.finding}</p>
          </div>
          <div className="mt-4 h-2.5 rounded-full bg-[#E8E5E0]">
            <motion.div
              className="h-full rounded-full"
              style={{ background: m.color }}
              initial={{ width: 0 }}
              whileInView={{ width: `${(m.stat / m.max) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.1, ease: EASE, delay: 0.3 + i * 0.08 }}
            />
          </div>
          <Link href={`/research/#${m.fig}`} className="mt-2 text-[12.5px] text-ink-soft underline-offset-2 hover:text-ink hover:underline">{m.cite} · see the chart</Link>
          <div className="mt-5 flex items-start gap-3 border-t border-line pt-5">
            <motion.span
              className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-bold text-white"
              style={{ background: m.color }}
              animate={{ x: hover === i ? 3 : 0 }}
            >
              →
            </motion.span>
            <div>
              <p className="text-[17px] font-semibold text-ink">{m.feature}</p>
              <p className="mt-1 text-[15px] leading-[1.5] text-ink-body">{m.does}</p>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export function WhyHelps() {
  return (
    <section id="helps" className="scroll-mt-10">
      <div className="mx-auto max-w-[1080px] px-6 py-24 md:py-32">
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE }}>
          <p className="text-[13px] font-semibold tracking-[0.04em] text-blue-ink uppercase">How Kin helps</p>
          <h2 className="text-h2 mt-4 max-w-[760px] text-[#121212]">Ten small moments a day, so the big numbers move.</h2>
          <p className="text-body mt-5 max-w-[640px] text-ink-body">This is a day with Kin for Maya, who has type 2 diabetes. Hover any moment to see what Kin did.</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="mt-10 rounded-[32px] bg-[#F8F7F4] p-6 md:p-10"
        >
          <DayStrip />
        </motion.div>

        <h3 className="mt-20 max-w-[760px] font-display text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] text-[#121212] md:text-[40px]">What the research says, and what Kin does about it.</h3>
        <div className="mt-8"><EvidenceMap /></div>
        <p className="mt-6 text-[14px] text-ink-soft">
          All figures, with sources, are on the <Link href="/research/" className="font-medium text-blue-ink underline underline-offset-2">Research</Link> page.
        </p>
      </div>
    </section>
  );
}
