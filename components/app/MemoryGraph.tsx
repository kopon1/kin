"use client";
/* "Second brain": Kin's memory as a living graph.
 * Kin in the middle → one hub per memory category → memories around their hub.
 * Extra links: memories that share topics (dashed), and memories that mention real things in the
 * user's data (a med, an appointment). Layout is deterministic (seeded targets + a short relaxation),
 * then a GSAP ticker keeps every node floating and sends little "thought" pulses along the links.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { AnimatePresence, motion } from "motion/react";
import { Apple, CalendarDays, Heart, HeartPulse, Pill, Pin, PinOff, Repeat, Sparkles, Target, Trash2, Users, X } from "lucide-react";
import type { Appointment, Med, Memory, MemoryCategory } from "@/lib/types";
import { tokens } from "@/lib/extract";
import { db } from "@/lib/db";
import { relDay } from "@/lib/time";
import { Kin } from "@/components/kin/Kin";
import { cn } from "@/lib/cn";

export const CAT_STYLE: Record<MemoryCategory, { label: string; color: string; soft: string; shade: string; Icon: typeof Heart }> = {
  health: { label: "Health", color: "#FF5A1F", soft: "#FFE0D3", shade: "#FFCDB8", Icon: HeartPulse },
  routine: { label: "Routines", color: "#45C37B", soft: "#DDF3E5", shade: "#C6EBD4", Icon: Repeat },
  food: { label: "Food", color: "#F0A11A", soft: "#FFF0C7", shade: "#FFE39C", Icon: Apple },
  medication: { label: "Medication", color: "#9A72F0", soft: "#ECE6FD", shade: "#DCD0FB", Icon: Pill },
  preference: { label: "Preferences", color: "#4DACFF", soft: "#D8EDFF", shade: "#BFE0FF", Icon: Heart },
  goal: { label: "Goals", color: "#2FA862", soft: "#DDF3E5", shade: "#C6EBD4", Icon: Target },
  people: { label: "People", color: "#F472B6", soft: "#FDE2F0", shade: "#FAC9E2", Icon: Users },
  other: { label: "Other", color: "#8A857D", soft: "#F1EAE0", shade: "#E6DCCC", Icon: Sparkles },
};
const ORDER: MemoryCategory[] = ["health", "routine", "food", "medication", "goal", "people", "preference", "other"];
const GENERIC = new Set(["check", "up", "quarterly", "test", "exam", "lab", "visit", "appointment", "dr", "work", "fast", "requir", "not"]);

type Kind = "kin" | "hub" | "mem" | "ent";
interface N {
  id: string;
  kind: Kind;
  x: number;
  y: number;
  tx: number;
  ty: number;
  r: number;
  label: string;
  color: string;
  soft: string;
  shade: string;
  cat?: MemoryCategory;
  mem?: Memory;
  entKind?: "med" | "appt";
  phase: number;
}
interface E {
  a: string;
  b: string;
  kind: "spine" | "branch" | "topic" | "entity";
  color: string;
}

function buildGraph(mems: Memory[], meds: Med[], appts: Appointment[], W: number, H: number) {
  const cx = W / 2;
  const cy = H / 2;
  const wide = W > H;
  const hubRx = wide ? 175 : 120;
  const hubRy = wide ? 125 : 170;
  const nodes: N[] = [];
  const edges: E[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const add = (n: Omit<N, "x" | "y" | "phase">) => nodes.push({ ...n, x: n.tx, y: n.ty, phase: rnd() * Math.PI * 2 });

  add({ id: "kin", kind: "kin", tx: cx, ty: cy, r: 44, label: "Kin", color: "#4DACFF", soft: "#E5F2FF", shade: "#CDE6FF" });
  const cats = ORDER.filter((c) => mems.some((m) => m.category === c));
  cats.forEach((cat, i) => {
    const a = -Math.PI / 2 + (i / cats.length) * Math.PI * 2;
    const st = CAT_STYLE[cat];
    const hx = cx + Math.cos(a) * hubRx;
    const hy = cy + Math.sin(a) * hubRy;
    add({ id: `hub-${cat}`, kind: "hub", tx: hx, ty: hy, r: 24, label: st.label, color: st.color, soft: st.soft, shade: st.shade, cat });
    edges.push({ a: "kin", b: `hub-${cat}`, kind: "spine", color: "#CFE6FF" });
    const items = mems.filter((m) => m.category === cat).sort((x, y) => Number(y.pinned) - Number(x.pinned) || y.uses - x.uses);
    const spread = Math.min(0.55, 2.2 / Math.max(items.length, 1));
    items.forEach((m, j) => {
      const ang = a + (j - (items.length - 1) / 2) * spread;
      const dist = (wide ? 92 : 78) + (j % 2) * 26;
      add({
        id: `m-${m.id}`,
        kind: "mem",
        tx: hx + Math.cos(ang) * dist,
        ty: hy + Math.sin(ang) * dist,
        r: 8 + Math.min(m.uses, 8) * 0.55 + (m.pinned ? 3 : 0),
        label: m.text,
        color: st.color,
        soft: st.soft,
        shade: st.shade,
        cat,
        mem: m,
      });
      edges.push({ a: `hub-${cat}`, b: `m-${m.id}`, kind: "branch", color: st.soft });
    });
  });

  // topic links between memories (each keeps its 2 strongest)
  const tok = new Map(mems.map((m) => [m.id!, new Set(tokens(m.text).filter((w) => !GENERIC.has(w)))]));
  const seen = new Set<string>();
  for (const m of mems) {
    const A = tok.get(m.id!)!;
    const best = mems
      .filter((o) => o.id !== m.id)
      .map((o) => ({ o, s: [...tok.get(o.id!)!].filter((w) => A.has(w)).length }))
      .filter((x) => x.s > 0)
      .sort((x, y) => y.s - x.s)
      .slice(0, 2);
    for (const { o } of best) {
      const key = [m.id, o.id].sort().join("-");
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ a: `m-${m.id}`, b: `m-${o.id}`, kind: "topic", color: "#D9D2C6" });
    }
  }

  // entities from real data that memories mention
  const ents: { id: string; label: string; keys: string[]; kind: "med" | "appt" }[] = [
    ...meds.map((m) => ({ id: `med-${m.id}`, label: m.name, keys: tokens(m.name), kind: "med" as const })),
    ...appts.slice(0, 3).map((a) => ({ id: `appt-${a.id}`, label: a.title.split("·")[0].trim(), keys: tokens(a.title).filter((w) => !GENERIC.has(w)), kind: "appt" as const })),
  ];
  for (const e of ents) {
    const linked = mems.filter((m) => e.keys.some((k) => tok.get(m.id!)!.has(k)));
    if (!linked.length) continue;
    const pts = linked.map((m) => nodes.find((n) => n.id === `m-${m.id}`)!);
    const mx = pts.reduce((s, p) => s + p.tx, 0) / pts.length;
    const my = pts.reduce((s, p) => s + p.ty, 0) / pts.length;
    const ang = Math.atan2(my - cy, mx - cx);
    const isMed = e.kind === "med";
    add({
      id: e.id,
      kind: "ent",
      tx: mx + Math.cos(ang) * 70,
      ty: my + Math.sin(ang) * 70,
      r: 15,
      label: e.label,
      color: isMed ? "#9A72F0" : "#FF5A1F",
      soft: isMed ? "#ECE6FD" : "#FFE0D3",
      shade: isMed ? "#DCD0FB" : "#FFCDB8",
      entKind: e.kind,
    });
    for (const m of linked) edges.push({ a: `m-${m.id}`, b: e.id, kind: "entity", color: isMed ? "#C9B8F8" : "#FFB99C" });
  }

  // relax: push overlapping nodes apart, pull back toward targets, keep inside the frame
  const pad = 34;
  for (let it = 0; it < 220; it++) {
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const p = nodes[i];
        const q = nodes[j];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const min = p.r + q.r + (p.kind === "mem" && q.kind === "mem" ? 22 : 16);
        if (d < min) {
          const push = (min - d) / 2;
          const ux = dx / d;
          const uy = dy / d;
          if (p.kind !== "kin") {
            p.x -= ux * push;
            p.y -= uy * push;
          }
          if (q.kind !== "kin") {
            q.x += ux * push;
            q.y += uy * push;
          }
        }
      }
    // labels: memory/entity labels on the same side that would overlap get pushed apart vertically
    const labeled = nodes.filter((n) => n.kind === "mem" || n.kind === "ent");
    for (let i = 0; i < labeled.length; i++)
      for (let j = i + 1; j < labeled.length; j++) {
        const p = labeled[i];
        const q = labeled[j];
        const lp = labelSide(p, W, wide);
        const lq = labelSide(q, W, wide);
        const p0 = lp.right ? p.x : p.x - lp.w;
        const p1 = lp.right ? p.x + lp.w : p.x;
        const q0 = lq.right ? q.x : q.x - lq.w;
        const q1 = lq.right ? q.x + lq.w : q.x;
        const dy = q.y - p.y;
        if (p1 > q0 && q1 > p0 && Math.abs(dy) < 20) {
          const push = (20 - Math.abs(dy)) / 2;
          const dir = dy >= 0 ? 1 : -1;
          p.y -= dir * push;
          q.y += dir * push;
        }
      }
    for (const n of nodes) {
      if (n.kind === "kin") continue;
      const k = n.kind === "hub" ? 0.12 : 0.04;
      n.x += (n.tx - n.x) * k;
      n.y += (n.ty - n.y) * k;
      if (n.kind === "mem" || n.kind === "ent") {
        const { right, w } = labelSide(n, W, wide);
        n.x = right ? Math.min(W - 8 - w, Math.max(W / 2, n.x)) : Math.max(8 + w, Math.min(W / 2, n.x));
      } else n.x = Math.min(W - pad, Math.max(pad, n.x));
      n.y = Math.min(H - pad, Math.max(pad, n.y));
    }
  }
  return { nodes, edges };
}

const trunc = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const LABEL_CH = 6.4; // ~px per character at 12px Inter
export const labelMax = (n: { kind: Kind }, wide: boolean) => (n.kind === "ent" ? 18 : wide ? 26 : 22);
/** Labels always point away from Kin; the layout keeps nodes far enough in for them to fit. */
function labelSide(n: N, W: number, wide: boolean) {
  const w = Math.min(n.label.length, labelMax(n, wide)) * LABEL_CH + n.r + 10;
  return { right: n.x >= W / 2, w };
}

export function MemoryGraph({ mems, meds, appts }: { mems: Memory[]; meds: Med[]; appts: Appointment[] }) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [wide, setWide] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const [focusCat, setFocusCat] = useState<MemoryCategory | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 560));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const W = wide ? 820 : 440;
  const H = wide ? 560 : 640;
  // structural key: positions only change when the set of things changes, not on pin/uses edits
  const shape = mems.map((m) => `${m.id}:${m.category}:${m.text}:${m.pinned}`).join("|") + meds.map((m) => m.id).join() + appts.map((a) => a.id).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const graph = useMemo(() => buildGraph(mems, meds, appts, W, H), [shape, W, H]);
  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);

  const neighbors = useMemo(() => {
    if (!sel) return null;
    const s = new Set([sel]);
    for (const e of graph.edges) {
      if (e.a === sel) s.add(e.b);
      if (e.b === sel) s.add(e.a);
    }
    return s;
  }, [sel, graph]);
  const dim = (id: string) => {
    if (neighbors) return !neighbors.has(id);
    if (focusCat) {
      const n = byId.get(id);
      return !(n?.cat === focusCat || n?.kind === "kin");
    }
    return false;
  };

  // build-in animation + continuous float + thought pulses
  useEffect(() => {
    const root = svg.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);
      if (!reduced) {
        gsap.fromTo(q(".g-edge"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.out", stagger: 0.012, delay: 0.25 });
        gsap.fromTo(q(".g-kin"), { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.7, ease: "back.out(1.8)" });
        gsap.fromTo(q(".g-hub"), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(2.2)", stagger: 0.06, delay: 0.15 });
        gsap.fromTo(q(".g-node"), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.55, ease: "back.out(2.4)", stagger: 0.025, delay: 0.45 });
      } else gsap.set(q(".g-edge"), { strokeDashoffset: 0 });
    }, root);

    if (reduced) return () => ctx.revert();
    const els = new Map<string, SVGGElement>();
    root.querySelectorAll<SVGGElement>("[data-node]").forEach((g) => els.set(g.dataset.node!, g));
    const lines = [...root.querySelectorAll<SVGPathElement>("[data-edge]")];
    const pulses = [...root.querySelectorAll<SVGCircleElement>(".g-pulse")];
    const pulseState = pulses.map((_, i) => ({ edge: -1, t: 1, delay: i * 0.9 }));
    const pos = (n: N, t: number) => {
      if (n.kind === "kin") return { x: n.x, y: n.y + Math.sin(t * 1.2) * 2 };
      const amp = n.kind === "hub" ? 3 : 4.5;
      return { x: n.x + Math.cos(t * 0.7 + n.phase) * amp, y: n.y + Math.sin(t * 0.9 + n.phase) * amp };
    };
    const curve = (a: { x: number; y: number }, b: { x: number; y: number }, bend: number) => {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      return { cx: mx - dy * bend, cy: my + dx * bend };
    };
    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      const P = new Map<string, { x: number; y: number }>();
      for (const n of graph.nodes) {
        const p = pos(n, t);
        P.set(n.id, p);
        const g = els.get(n.id);
        if (g) g.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      }
      lines.forEach((l) => {
        const e = graph.edges[Number(l.dataset.edge)];
        const a = P.get(e.a)!;
        const b = P.get(e.b)!;
        const c = curve(a, b, e.kind === "topic" ? 0.18 : e.kind === "entity" ? -0.12 : 0.04);
        l.setAttribute("d", `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${c.cx.toFixed(1)} ${c.cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
      });
      // thought pulses travel Kin → hub → memory and along topic links
      pulseState.forEach((s, i) => {
        const el = pulses[i];
        if (s.delay > 0) {
          s.delay -= 1 / 60;
          return;
        }
        if (s.edge < 0 || s.t >= 1) {
          s.edge = Math.floor(Math.random() * graph.edges.length);
          s.t = 0;
        }
        s.t += 0.012;
        const e = graph.edges[s.edge];
        const a = P.get(e.a)!;
        const b = P.get(e.b)!;
        const c = curve(a, b, e.kind === "topic" ? 0.18 : e.kind === "entity" ? -0.12 : 0.04);
        const u = s.t;
        const x = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.cx + u * u * b.x;
        const y = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.cy + u * u * b.y;
        el.setAttribute("cx", x.toFixed(1));
        el.setAttribute("cy", y.toFixed(1));
        el.setAttribute("opacity", String(Math.sin(u * Math.PI) * 0.9));
        el.setAttribute("fill", e.kind === "spine" ? "#4DACFF" : byId.get(e.b)?.color ?? "#4DACFF");
      });
    };
    gsap.ticker.add(tick);
    tick();
    return () => {
      gsap.ticker.remove(tick);
      ctx.revert();
    };
  }, [graph, byId]);

  const selectedNode = sel ? byId.get(sel) : null;
  // read the live memory (pin state etc.), not the copy captured in the layout
  const selected = selectedNode && selectedNode.kind === "mem" ? { ...selectedNode, mem: mems.find((m) => `m-${m.id}` === selectedNode.id) ?? selectedNode.mem } : selectedNode;
  const linkedTo = selected
    ? graph.edges
        .filter((e) => e.a === sel || e.b === sel)
        .map((e) => byId.get(e.a === sel ? e.b : e.a)!)
        .filter((n) => n.kind === "mem" || n.kind === "ent")
    : [];
  const cats = ORDER.filter((c) => mems.some((m) => m.category === c));

  return (
    <div ref={wrap} className="relative">
      <div className="relative overflow-hidden rounded-[28px] bg-[#FBFAF8] ring-1 ring-line">
        {/* dotted paper */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#E9E4DC_1px,transparent_1.2px)] [background-size:22px_22px] opacity-70" />
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="relative block h-auto w-full" role="img" aria-label={`Memory graph with ${mems.length} memories`} onClick={() => setSel(null)}>
          {/* edges */}
          <g fill="none" strokeLinecap="round">
            {graph.edges.map((e, i) => (
              <path
                key={i}
                data-edge={i}
                pathLength={1}
                strokeDasharray={e.kind === "topic" || e.kind === "entity" ? "0.02 0.025" : "1"}
                className={cn("g-edge transition-opacity duration-300", (dim(e.a) || dim(e.b)) && "opacity-15")}
                stroke={sel && (e.a === sel || e.b === sel) ? (byId.get(sel)?.color ?? e.color) : e.color}
                strokeWidth={e.kind === "spine" ? 4 : e.kind === "branch" ? 2.4 : 1.8}
                style={{ strokeDashoffset: 0 }}
              />
            ))}
          </g>
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} className="g-pulse" r={3.4} opacity={0} />
          ))}

          {/* nodes */}
          {graph.nodes.map((n) => {
            const isSel = sel === n.id;
            const right = labelSide(n, W, wide).right;
            if (n.kind === "kin")
              return (
                <g key={n.id} data-node={n.id} transform={`translate(${n.x} ${n.y})`}>
                  <g className="g-kin" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
                    <circle r={n.r} fill={n.shade} />
                    <circle r={n.r} cx={-3} cy={-3} fill={n.soft} />
                    <circle r={n.r} fill="none" stroke="#4DACFF" strokeWidth={3} />
                    <foreignObject x={-36} y={-44} width={72} height={86} className="pointer-events-none">
                      <div className="flex h-full w-full items-center justify-center">
                        <Kin size={66} mood={sel ? "happy" : "idle"} />
                      </div>
                    </foreignObject>
                  </g>
                </g>
              );
            if (n.kind === "hub") {
              const st = CAT_STYLE[n.cat!];
              return (
                <g key={n.id} data-node={n.id} transform={`translate(${n.x} ${n.y})`} className={cn("transition-opacity duration-300", dim(n.id) && "opacity-25")}>
                  <g
                    className="g-hub cursor-pointer"
                    style={{ transformBox: "fill-box", transformOrigin: "center" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSel(null);
                      setFocusCat((c) => (c === n.cat ? null : n.cat!));
                    }}
                  >
                    <circle r={n.r + 6} fill="#fff" />
                    <circle r={n.r} fill={n.shade} />
                    <circle r={n.r - 1} cx={-2.5} cy={-2.5} fill={n.soft} />
                    <st.Icon x={-10} y={-10} width={20} height={20} color={n.color} strokeWidth={2} />
                    <text y={n.r + 22} textAnchor="middle" className="fill-ink font-display text-[14px] font-semibold">
                      {n.label}
                    </text>
                  </g>
                </g>
              );
            }
            const isEnt = n.kind === "ent";
            return (
              <g key={n.id} data-node={n.id} transform={`translate(${n.x} ${n.y})`} className={cn("transition-opacity duration-300", dim(n.id) && "opacity-20")}>
                <g
                  className="g-node cursor-pointer"
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFocusCat(null);
                    setSel((s) => (s === n.id ? null : n.id));
                  }}
                >
                  {isSel && <circle r={n.r + 9} fill={n.color} opacity={0.18} className="animate-pulse" />}
                  {isEnt ? (
                    <>
                      <rect x={-n.r} y={-n.r} width={n.r * 2} height={n.r * 2} rx={9} fill={n.shade} />
                      <rect x={-n.r} y={-n.r} width={n.r * 2 - 2} height={n.r * 2 - 2} rx={8} fill={n.soft} />
                      {n.entKind === "med" ? (
                        <Pill x={-8} y={-8} width={16} height={16} color={n.color} strokeWidth={2.2} />
                      ) : (
                        <CalendarDays x={-8} y={-8} width={16} height={16} color={n.color} strokeWidth={2.2} />
                      )}
                    </>
                  ) : (
                    <>
                      <circle r={n.r} fill="#fff" stroke={n.color} strokeWidth={isSel ? 3.5 : 2.5} />
                      <circle r={n.r * 0.42} fill={n.color} />
                      {n.mem?.pinned && <path d="M0 -5 L1.5 -1.5 L5 -1.2 L2.3 1.1 L3.1 4.6 L0 2.7 L-3.1 4.6 L-2.3 1.1 L-5 -1.2 L-1.5 -1.5 Z" transform={`translate(${n.r * 0.8} ${-n.r * 0.8}) scale(1.1)`} fill="#FFD27A" stroke="#fff" strokeWidth={1} />}
                    </>
                  )}
                  <text
                    x={right ? n.r + 7 : -n.r - 7}
                    y={4}
                    textAnchor={right ? "start" : "end"}
                    className={cn("text-[12px] transition-opacity", isEnt ? "fill-ink font-semibold" : "fill-ink-soft", !wide && !isSel && !isEnt && "opacity-0")}
                  >
                    {trunc(n.label, labelMax(n, wide))}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* legend / filter */}
        <div className="relative flex flex-wrap items-center gap-1.5 border-t border-line/70 bg-white/70 px-4 py-3 backdrop-blur">
          {cats.map((c) => {
            const st = CAT_STYLE[c];
            const on = focusCat === c;
            return (
              <button
                key={c}
                onClick={() => {
                  setSel(null);
                  setFocusCat(on ? null : c);
                }}
                className={cn("press flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors", on ? "text-white" : "text-ink")}
                style={{ background: on ? st.color : st.soft }}
              >
                <st.Icon size={13} color={on ? "#fff" : st.color} />
                {st.label}
                <span className={on ? "text-white/80" : "text-ink-soft"}>{mems.filter((m) => m.category === c).length}</span>
              </button>
            );
          })}
          <span className="ml-auto text-[12px] text-ink-soft">{graph.edges.filter((e) => e.kind === "topic" || e.kind === "entity").length} connections</span>
        </div>
      </div>

      {/* detail card */}
      <AnimatePresence>
        {selected && (selected.kind === "mem" || selected.kind === "ent") && (
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="mt-3 rounded-[22px] bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.07)] ring-1 ring-line"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 h-3 w-3 shrink-0 rounded-full" style={{ background: selected.color }} />
              <div className="min-w-0 flex-1">
                <p className="text-[15.5px] leading-snug">{selected.kind === "ent" ? selected.label : selected.mem!.text}</p>
                <p className="mt-1 text-[12.5px] text-ink-soft">
                  {selected.kind === "ent"
                    ? selected.entKind === "med"
                      ? "Medication in your list"
                      : "Upcoming appointment"
                    : `${CAT_STYLE[selected.cat!].label} · used ${selected.mem!.uses}× · updated ${/^(Today|Yesterday)$/.test(relDay(selected.mem!.updatedAt)) ? relDay(selected.mem!.updatedAt).toLowerCase() : relDay(selected.mem!.updatedAt)}${selected.mem!.pinned ? " · pinned" : ""}`}
                </p>
                {linkedTo.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {linkedTo.slice(0, 6).map((n) => (
                      <button
                        key={n.id}
                        onClick={() => setSel(n.id)}
                        className="press max-w-full truncate rounded-full px-2.5 py-1 text-[12px] font-medium"
                        style={{ background: n.soft, color: "#2e2d2c" }}
                      >
                        {trunc(n.kind === "ent" ? n.label : n.mem!.text, 34)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {selected.kind === "mem" && (
                <>
                  <button aria-label={selected.mem!.pinned ? "Unpin" : "Pin"} onClick={() => db.memories.update(selected.mem!.id!, { pinned: !selected.mem!.pinned })} className="press flex h-8 w-8 items-center justify-center rounded-full hover:bg-bg-soft">
                    {selected.mem!.pinned ? <PinOff size={15} /> : <Pin size={15} />}
                  </button>
                  <button
                    aria-label="Delete memory"
                    onClick={async () => {
                      await db.memories.delete(selected.mem!.id!);
                      setSel(null);
                    }}
                    className="press flex h-8 w-8 items-center justify-center rounded-full text-orange-ink hover:bg-bg-soft"
                  >
                    <Trash2 size={15} />
                  </button>
                </>
              )}
              <button aria-label="Close" onClick={() => setSel(null)} className="press flex h-8 w-8 items-center justify-center rounded-full hover:bg-bg-soft">
                <X size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
