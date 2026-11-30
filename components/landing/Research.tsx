"use client";
/* Research: the evidence behind Kin, redrawn as clean charts from published figures. Each figure is
 * its own card (made to be screenshotted), animates in when scrolled to, and every mark is hoverable.
 * Numbered references at the end; figures link to them. */
import { useEffect, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "motion/react";

/* ── References ──────────────────────────────────────────────────────── */
const REFS = [
  { id: 1, text: "International Diabetes Federation. IDF Diabetes Atlas, 11th edition. Brussels: IDF; 2025.", href: "https://diabetesatlas.org/resources/idf-diabetes-atlas-2025/" },
  { id: 2, text: "International Diabetes Federation. Over 250 million people worldwide unaware they have diabetes (news release on the 11th edition). April 2025.", href: "https://idf.org/news-and-resources/news/idf-diabetes-atlas-11th-edition/" },
  { id: 3, text: "International Diabetes Federation. IDF Diabetes Atlas, editions 1 to 10 (2000 to 2021): global estimates of adults aged 20 to 79 with diabetes.", href: "https://diabetesatlas.org/" },
  { id: 4, text: "Fang M, Wang D, Coresh J, Selvin E. Trends in Diabetes Treatment and Control in U.S. Adults, 1999–2018. N Engl J Med. 2021;384:2219–2228.", href: "https://publichealth.jhu.edu/2021/major-study-of-diabetes-trends-shows-americans-blood-sugar-control-is-getting-worse" },
  { id: 5, text: "Stratton IM, et al. Association of glycaemia with macrovascular and microvascular complications of type 2 diabetes (UKPDS 35). BMJ. 2000;321:405–412.", href: "https://pubmed.ncbi.nlm.nih.gov/10938048/" },
  { id: 6, text: "Wu Y, et al. Mobile App-Based Interventions to Support Diabetes Self-Management: A Systematic Review of Randomized Controlled Trials. JMIR mHealth uHealth. 2017;5(3):e35.", href: "https://mhealth.jmir.org/2017/3/e35" },
  { id: 7, text: "Hou C, et al. Do Mobile Phone Applications Improve Glycemic Control (HbA1c) in the Self-management of Diabetes? A Systematic Review, Meta-analysis, and GRADE of 14 Randomized Trials. Diabetes Care. 2016;39(11):2089–2095.", href: "https://orca.cardiff.ac.uk/92294" },
  { id: 8, text: "Parker ED, et al. Economic Costs of Diabetes in the U.S. in 2022. Diabetes Care. 2024;47(1):26–43.", href: "https://pubmed.ncbi.nlm.nih.gov/37909353/" },
  { id: 9, text: "World Health Organization. Diabetes: fact sheet.", href: "https://www.who.int/news-room/fact-sheets/detail/diabetes" },
  { id: 10, text: "World Health Organization. Adherence to Long-Term Therapies: Evidence for Action. Geneva: WHO; 2003.", href: "https://iris.who.int/handle/10665/42682" },
];

const BLUE = "#4DACFF";
const BLUE_DEEP = "#2F8FE6";
const ORANGE = "#FF5A1F";
const TRACK = "#E8E5E0";
const INK = "#2E2D2C";
const SOFT = "#6B6A67";
const EASE = [0.19, 1, 0.22, 1] as const;

/* ── Building blocks ─────────────────────────────────────────────────── */
function Cite({ ids }: { ids: number[] }) {
  return (
    <span>
      {ids.map((id, i) => (
        <a key={id} href={`#ref-${id}`} className="text-blue-ink hover:underline">
          {i ? "," : ""}[{id}]
        </a>
      ))}
    </span>
  );
}

function Figure({ id, n, eyebrow, title, children, refs, note, aside }: { id: string; n: number; eyebrow: string; title: string; children: React.ReactNode; refs: number[]; note?: string; aside?: { big: string; text: string; tone?: "blue" | "orange"; wide?: boolean } }) {
  return (
    <motion.figure
      id={id}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: EASE }}
      className="scroll-mt-24 rounded-[32px] bg-[#F8F7F4] p-8 md:p-12"
    >
      <p className="text-[13px] font-semibold tracking-[0.04em] text-blue-ink uppercase">Figure {n} · {eyebrow}</p>
      <h2 className="mt-3 max-w-[780px] font-display text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] text-[#121212] md:text-[40px]">{title}</h2>
      {aside ? (
        <div className="mt-8 grid items-end gap-8 md:grid-cols-[1fr_300px] md:gap-12">
          <div className={aside.wide ? "min-w-0" : "flex justify-center md:justify-start md:pl-6"}>{children}</div>
          <motion.div whileHover={{ y: -4 }} transition={{ type: "spring", damping: 20, stiffness: 300 }} className="rounded-[24px] bg-white p-7">
            <p className={`font-display text-[56px] leading-none font-semibold tracking-[-0.04em] ${aside.tone === "orange" ? "text-orange-ink" : "text-blue-ink"}`}>{aside.big}</p>
            <p className="mt-3 text-[16px] leading-[1.5] text-ink-body">{aside.text}</p>
          </motion.div>
        </div>
      ) : (
        <div className="mt-8">{children}</div>
      )}
      <figcaption className="mt-8 border-t border-line pt-4 text-[13px] leading-[1.6] text-ink-soft">
        {note && <span>{note} </span>}
        {refs.length > 0 ? <>Source: <Cite ids={refs} /></> : null}
      </figcaption>
    </motion.figure>
  );
}

/** Dark tooltip pill, positioned in % of its relative parent. */
function Tip({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18 }}
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-[12px] bg-ink px-3 py-2 text-[13px] whitespace-nowrap text-white shadow-lg"
      style={{ left: `${x}%`, top: `${y}%`, marginTop: -12 }}
    >
      {children}
    </motion.div>
  );
}

/** Counts up from 0 when scrolled into view. */
function CountUp({ to, decimals = 0, prefix = "" }: { to: number; decimals?: number; prefix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: "-60px" });
  const reduced = useReducedMotion();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen || reduced) return;
    const c = animate(0, to, { duration: 1.6, ease: EASE, onUpdate: setV });
    return () => c.stop();
  }, [seen, to, reduced]);
  return <span ref={ref} className="tabular-nums">{prefix}{(reduced ? to : v).toFixed(decimals)}</span>;
}

function Hero({ to, decimals, unit, prefix, label }: { to: number; decimals?: number; unit?: string; prefix?: string; label: string }) {
  return (
    <motion.div whileHover={{ y: -4 }} transition={{ type: "spring", damping: 20, stiffness: 300 }} className="rounded-[24px] bg-white p-6 shadow-[0_1px_0_rgba(0,0,0,0.03)] transition-shadow hover:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.25)]">
      <p className="font-display text-[48px] leading-none font-semibold tracking-[-0.04em] text-[#121212]">
        <CountUp to={to} decimals={decimals} prefix={prefix} />
        {unit && <span className="ml-1 text-[22px] text-ink-soft">{unit}</span>}
      </p>
      <p className="mt-3 text-[15px] leading-snug text-ink-soft">{label}</p>
    </motion.div>
  );
}

/** Horizontal part-of-whole bar that grows in, with hover on each side. */
function SplitBar({ part, partLabel, restLabel, color = ORANGE, detail }: { part: number; partLabel: string; restLabel: string; color?: string; detail?: [string, string] }) {
  const [hover, setHover] = useState<0 | 1 | null>(null);
  return (
    <div>
      <div className="relative flex h-16 w-full gap-[3px]" role="img" aria-label={`${partLabel}: ${part}%. ${restLabel}: ${100 - part}%.`}>
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${part}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: EASE, delay: 0.15 }}
          onPointerEnter={() => setHover(0)}
          onPointerLeave={() => setHover(null)}
          className="flex cursor-default items-center overflow-hidden rounded-[12px] pl-5 text-[17px] font-semibold text-white transition-[filter]"
          style={{ background: color, filter: hover === 1 ? "saturate(0.5) opacity(0.6)" : undefined }}
        >
          {part}%
        </motion.div>
        <div
          onPointerEnter={() => setHover(1)}
          onPointerLeave={() => setHover(null)}
          className="flex flex-1 cursor-default items-center justify-end rounded-[12px] pr-5 text-[15px] font-medium text-ink-soft transition-colors"
          style={{ background: hover === 1 ? "#DCD8D1" : TRACK }}
        >
          {100 - part}%
        </div>
        {hover != null && (
          <Tip x={hover === 0 ? part / 2 : part + (100 - part) / 2} y={0}>
            <b>{hover === 0 ? partLabel : restLabel}</b> · {hover === 0 ? part : 100 - part}%{detail ? <span className="opacity-70"> · {detail[hover]}</span> : null}
          </Tip>
        )}
      </div>
      <div className="mt-3 flex justify-between gap-4 text-[15px]">
        <span className="flex items-center gap-2 font-medium text-ink"><i className="h-3 w-3 rounded-full" style={{ background: color }} />{partLabel}</span>
        <span className="flex items-center gap-2 text-ink-soft"><i className="h-3 w-3 rounded-full" style={{ background: TRACK }} />{restLabel}</span>
      </div>
    </div>
  );
}

/** Vertical bars that grow in; hover lifts one and shows its note. */
function Columns({ items, max = 100, unit = "%", height = 260 }: { items: { label: string; v: number; color: string; note: string }[]; max?: number; unit?: string; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="flex items-end gap-6 md:gap-10">
      {items.map((it, i) => (
        <div key={it.label} className="relative flex w-[130px] shrink-0 flex-col items-center md:w-[150px]" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
          {hover === i && <Tip x={50} y={0}>{it.note}</Tip>}
          <p className="mb-2 font-display text-[28px] font-semibold text-[#121212]">
            <CountUp to={it.v} decimals={(String(it.v).split(".")[1] ?? "").length} />{unit}
          </p>
          <div className="flex w-full items-end rounded-[14px]" style={{ height, background: TRACK }}>
            <motion.div
              className="w-full rounded-[14px]"
              initial={{ height: 0 }}
              whileInView={{ height: `${(it.v / max) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.1, ease: EASE, delay: 0.15 + i * 0.12 }}
              animate={{ filter: hover != null && hover !== i ? "saturate(0.4) opacity(0.55)" : "none" }}
              style={{ background: it.color }}
            />
          </div>
          <p className="mt-3 text-center text-[15px] whitespace-nowrap text-ink-soft">{it.label}</p>
        </div>
      ))}
    </div>
  );
}

/** Horizontal bars (risk reductions etc.), growing in, hoverable. */
function Rows({ items, max }: { items: { label: string; v: number; color: string; note: string; display: string }[]; max: number }) {
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="space-y-6">
      {items.map((it, i) => (
        <div key={it.label} className="relative" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
          <div className="flex items-baseline justify-between gap-4 text-[16px]">
            <span className="font-medium text-ink">{it.label}</span>
            <span className="font-display text-[22px] font-semibold text-[#121212]">{it.display}</span>
          </div>
          <div className="mt-2 h-11 rounded-[12px]" style={{ background: TRACK }}>
            <motion.div
              className="h-full rounded-[12px]"
              initial={{ width: 0 }}
              whileInView={{ width: `${Math.max(0.6, (it.v / max) * 100)}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, ease: EASE, delay: 0.15 + i * 0.12 }}
              animate={{ filter: hover != null && hover !== i ? "saturate(0.4) opacity(0.55)" : "none" }}
              style={{ background: it.color }}
            />
          </div>
          {hover === i && <Tip x={Math.min(80, Math.max(20, (it.v / max) * 50))} y={55}>{it.note}</Tip>}
        </div>
      ))}
    </div>
  );
}

/* ── Figure 2: growth line with crosshair ────────────────────────────── */
const GROWTH: [number, number][] = [[2000, 151], [2003, 194], [2006, 246], [2011, 366], [2013, 382], [2015, 415], [2017, 425], [2019, 463], [2021, 537], [2024, 589]];
const PROJ: [number, number] = [2050, 853];
function GrowthChart() {
  const W = 960, H = 380, L = 56, R = 40, T = 30, B = 40;
  const x = (yr: number) => L + ((yr - 2000) / 50) * (W - L - R);
  const y = (v: number) => T + (1 - v / 900) * (H - T - B);
  const line = GROWTH.map(([a, b], i) => `${i ? "L" : "M"}${x(a)} ${y(b)}`).join(" ");
  const area = `${line} L${x(2024)} ${y(0)} L${x(2000)} ${y(0)} Z`;
  const pts: [number, number, boolean][] = [...GROWTH.map(([a, b]) => [a, b, false] as [number, number, boolean]), [PROJ[0], PROJ[1], true]];
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const onMove = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    pts.forEach((p, i) => Math.abs(x(p[0]) - px) < Math.abs(x(pts[best][0]) - px) && (best = i));
    setHover(best);
  };
  const hp = hover != null ? pts[hover] : null;
  return (
    <div className="relative">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full touch-none" role="img" aria-label="Adults with diabetes worldwide grew from 151 million in 2000 to 589 million in 2024, projected 853 million by 2050" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        {[0, 300, 600, 900].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={TRACK} strokeDasharray={v ? "3 5" : undefined} />
            <text x={L - 10} y={y(v)} dy="0.35em" textAnchor="end" fontSize={13} fill={SOFT}>{v}M</text>
          </g>
        ))}
        {[2000, 2010, 2020, 2030, 2040, 2050].map((yr) => (
          <text key={yr} x={x(yr)} y={H - 12} textAnchor="middle" fontSize={13} fill={SOFT}>{yr}</text>
        ))}
        <motion.path d={area} fill={BLUE} initial={{ opacity: 0 }} whileInView={{ opacity: 0.13 }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.9 }} />
        <motion.path d={line} fill="none" stroke={BLUE} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: EASE }} />
        <motion.path d={`M${x(2024)} ${y(589)} L${x(2050)} ${y(853)}`} fill="none" stroke={ORANGE} strokeWidth={3} strokeDasharray="7 7" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 1.5 }} />
        {hp && <line x1={x(hp[0])} x2={x(hp[0])} y1={T} y2={H - B} stroke={INK} strokeOpacity={0.15} />}
        {pts.map(([a, b, proj], i) => (
          <motion.circle
            key={a}
            cx={x(a)}
            cy={y(b)}
            fill={proj ? ORANGE : BLUE}
            stroke="#F8F7F4"
            strokeWidth={2.5}
            initial={{ r: 0 }}
            whileInView={{ r: 5.5 }}
            animate={{ r: hover === i ? 9 : 5.5 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: hover == null ? 0.2 + i * 0.12 : 0 }}
          />
        ))}
        <text x={x(2000)} y={y(151) - 16} fontSize={15} fontWeight={600} fill={INK}>151M</text>
        <text x={x(2024) - 8} y={y(589) - 18} textAnchor="end" fontSize={15} fontWeight={600} fill={INK}>589M today</text>
        <text x={x(2050)} y={y(853) - 18} textAnchor="end" fontSize={15} fontWeight={600} fill={INK}>853M by 2050</text>
      </svg>
      {hp && (
        <Tip x={(x(hp[0]) / W) * 100} y={(y(hp[1]) / H) * 100}>
          <b className="font-display text-[16px]">{hp[1]} million</b>
          <span className="opacity-70"> · {hp[0]}{hp[2] ? " projection" : ""}</span>
        </Tip>
      )}
    </div>
  );
}

/* ── Page ────────────────────────────────────────────────────────────── */
export function Research() {
  return (
    <div className="bg-white pt-20">
      <main className="mx-auto max-w-[1120px] space-y-8 px-6 pb-24">
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE }} className="py-10 md:py-16">
          <p className="text-[13px] font-semibold tracking-[0.04em] text-orange-ink uppercase">Research</p>
          <h1 className="mt-3 max-w-[820px] font-display text-[44px] leading-[1.02] font-semibold tracking-[-0.04em] text-[#121212] md:text-[72px]">The evidence behind Kin.</h1>
          <p className="mt-5 max-w-[640px] text-[18px] leading-[1.55] text-ink-body">
            Diabetes is one of the largest health problems in the world, and almost all of its care happens at home, between visits. These charts are redrawn from the published sources listed at the end. Hover any chart for the numbers.
          </p>
          <nav className="mt-8 flex flex-wrap gap-2 text-[14px] font-medium" aria-label="Figures">
            {[["scale", "Scale"], ["growth", "Growth"], ["undiagnosed", "Undiagnosed"], ["control", "Control"], ["every-point", "Why A1C matters"], ["apps", "Apps help"], ["alone", "Time alone"], ["cost", "Cost"], ["references", "References"]].map(([id, l]) => (
              <a key={id} href={`#${id}`} className="press rounded-full bg-bg-soft px-3.5 py-1.5 text-ink-soft transition-colors hover:bg-btn-soft hover:text-ink">{l}</a>
            ))}
          </nav>
        </motion.section>

        <Figure id="scale" n={1} eyebrow="Scale" title="1 in 9 adults live with diabetes." refs={[1, 2]} note="Adults aged 20 to 79; 2024 estimates published in 2025.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Hero to={589} unit="M" label="adults living with diabetes worldwide" />
            <Hero to={853} unit="M" label="expected by 2050" />
            <Hero to={252} unit="M" label="don't know they have it" />
            <Hero to={3.4} decimals={1} unit="M" label="deaths a year attributed to diabetes" />
          </div>
        </Figure>

        <Figure id="growth" n={2} eyebrow="Growth" title="Nearly four times as many adults as in 2000, and still rising." refs={[3, 1]} note="Adults aged 20 to 79, millions, as reported in each edition of the Atlas; methods were refined between editions. Dashed line: IDF's 2050 projection.">
          <GrowthChart />
        </Figure>

        <Figure id="undiagnosed" n={3} eyebrow="Hidden" title="More than 4 in 10 people with diabetes don't know they have it." refs={[1, 2]} aside={{ big: "252M", text: "adults living with diabetes without knowing it, so complications can build for years before anyone looks.", tone: "orange", wide: true }}>
          <SplitBar part={43} partLabel="Undiagnosed" restLabel="Diagnosed" detail={["252 million adults", "337 million adults"]} />
        </Figure>

        <Figure id="control" n={4} eyebrow="Control" title="Only about half of U.S. adults with diabetes reach their blood sugar target, and it's slipping." refs={[4]} aside={{ big: "−6.9", text: "percentage points in about eight years: fewer people reaching an A1C under 7%, after a decade of progress.", tone: "orange" }} note="Share of U.S. adults with diagnosed diabetes whose A1C is under 7%, from national survey data (NHANES).">
          <Columns
            items={[
              { label: "2007–2010", v: 57.4, color: BLUE, note: "57.4% at target in 2007–2010" },
              { label: "2015–2018", v: 50.5, color: ORANGE, note: "Down to 50.5% in 2015–2018" },
            ]}
          />
        </Figure>

        <Figure id="every-point" n={5} eyebrow="Why A1C matters" title="Every 1-point drop in A1C counts." refs={[5]} note="UK Prospective Diabetes Study (4,585 people with type 2 diabetes): risk lower per 1-point reduction in A1C. An association from observational analysis, with no threshold below which lowering stopped helping.">
          <Rows
            max={40}
            items={[
              { label: "Fewer diabetes-related deaths", v: 21, display: "21%", color: BLUE, note: "21% lower (95% CI 15% to 27%)" },
              { label: "Fewer microvascular complications (eyes, kidneys, nerves)", v: 37, display: "37%", color: BLUE_DEEP, note: "37% lower (95% CI 33% to 41%)" },
            ]}
          />
        </Figure>

        <Figure id="apps" n={6} eyebrow="Apps help" title="Self-management apps lower A1C, most of all in type 2 diabetes." refs={[6, 7]} aside={{ big: "0.67", text: "points lower A1C on average in type 2 diabetes, in randomized trials. Figure 5 shows why even small drops matter." }} note="Average A1C reduction in randomized trials of app-based interventions, in percentage points. A separate meta-analysis of 14 trials (1,360 people) found every type 2 study reported a reduction.">
          <Columns
            max={1}
            unit=""
            height={220}
            items={[
              { label: "Type 2 diabetes", v: 0.67, color: BLUE, note: "0.67 points lower (95% CI 0.30 to 1.03)" },
              { label: "Type 1 diabetes", v: 0.37, color: "#9CCBF5", note: "0.37 points lower (not statistically significant)" },
            ]}
          />
        </Figure>

        <Figure id="alone" n={7} eyebrow="Time" title="About 2 hours a year with a care team. 8,758 hours on your own." refs={[]} note="Kin's illustration: four check-ups of about 30 minutes each, against the 8,760 hours in a year. Drawn to scale." aside={{ big: "99.98%", text: "of the year is lived between appointments. That is where Kin works.", tone: "orange", wide: true }}>
          <Rows
            max={8760}
            items={[
              { label: "With a care team", v: 2, display: "~2 h", color: BLUE, note: "Four 30-minute visits" },
              { label: "On your own", v: 8758, display: "8,758 h", color: ORANGE, note: "Meals, readings, doses, decisions" },
            ]}
          />
        </Figure>

        <Figure id="cost" n={8} eyebrow="Cost" title="$412.9 billion a year in the U.S. alone: about 1 in 4 health care dollars." refs={[8]} note="Total estimated cost of diagnosed diabetes in the U.S. in 2022.">
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <Hero to={412.9} decimals={1} prefix="$" unit="B" label="total cost in 2022" />
            <Hero to={306.6} decimals={1} prefix="$" unit="B" label="direct medical costs" />
            <Hero to={106.3} decimals={1} prefix="$" unit="B" label="lost productivity and other indirect costs" />
          </div>
          <SplitBar part={74} partLabel="Direct medical" restLabel="Indirect" color={BLUE_DEEP} detail={["$306.6 billion", "$106.3 billion"]} />
        </Figure>

        <div className="grid gap-8 lg:grid-cols-2">
          <Figure id="type2" n={9} eyebrow="Type" title="Over 95% have type 2, managed day to day." refs={[9]}>
            <SplitBar part={95} partLabel="Type 2" restLabel="Other types" color={BLUE} />
          </Figure>
          <Figure id="adherence" n={10} eyebrow="Adherence" title="Only about half take long-term treatment as prescribed." refs={[10]} note="WHO estimate for long-term therapies in developed countries; lower elsewhere.">
            <SplitBar part={50} partLabel="As prescribed" restLabel="Not as prescribed" color={BLUE} />
          </Figure>
        </div>

        <motion.section initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE }} className="rounded-[32px] bg-[#e5f2ff] p-8 md:p-12">
          <h2 className="font-display text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] text-[#121212] md:text-[40px]">What this means for Kin.</h2>
          <ul className="mt-6 grid gap-4 text-[17px] leading-[1.5] text-ink-body md:grid-cols-3">
            {[
              ["Care happens at home.", "Kin is there for the 8,758 hours between visits: logging, reminding, remembering."],
              ["Small changes in A1C matter.", "Apps that support daily self-management lower A1C, and every point lower means fewer complications."],
              ["Connections are uneven.", "Most people with diabetes live in low- and middle-income countries. With Gemini Nano on the device, Kin keeps working without a signal."],
            ].map(([b, t], i) => (
              <motion.li key={b} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, ease: EASE, delay: 0.1 + i * 0.1 }} whileHover={{ y: -4 }} className="rounded-[22px] bg-white p-6">
                <b className="text-ink">{b}</b> {t}
              </motion.li>
            ))}
          </ul>
        </motion.section>

        <section id="references" className="scroll-mt-24 pt-8">
          <h2 className="font-display text-[26px] font-semibold tracking-[-0.02em] text-[#121212]">References</h2>
          <ol className="mt-4 space-y-2.5 text-[14px] leading-[1.6] text-ink-soft">
            {REFS.map((r) => (
              <li key={r.id} id={`ref-${r.id}`} className="scroll-mt-24 flex gap-3 rounded-[12px] px-2 py-1 target:bg-[#fff6e0]">
                <span className="w-7 shrink-0 font-semibold text-ink">[{r.id}]</span>
                <span>
                  {r.text}{" "}
                  <a href={r.href} target="_blank" rel="noreferrer" className="font-medium text-blue-ink underline underline-offset-2 hover:text-ink">Link</a>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-[13px] text-ink-soft">Charts are redrawn by the Kin team from the figures in these sources, for illustration. Figure 7 is Kin&apos;s own estimate. Kin is not medical advice.</p>
        </section>
      </main>
    </div>
  );
}
