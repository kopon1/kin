"use client";
/* Kin promo, ~14.5 s, one GSAP master timeline with snappy expo/back eases.
 * Formats: ?format=wide (1920×1080, default) | square (1080×1080) | vertical (1080×1920).
 * ?capture=1 pauses everything and exposes window.__promo { duration, cues, seek(t) } so
 * scripts/render-promo.mjs can render frame by frame and scripts/promo-audio.mjs can score it.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Apple, Cloud, Cpu, HeartPulse, Pill, Repeat, Users, WifiOff } from "lucide-react";
import { Kin } from "@/components/kin/Kin";
import { HeartBuddy, PillBuddy, GlassBuddy, CalendarBuddy, StarBuddy, Standalone, Sparkle, Star } from "@/components/art/Companions";

gsap.registerPlugin(useGSAP);

type Fmt = "wide" | "square" | "vertical";
const SIZE: Record<Fmt, { w: number; h: number }> = { wide: { w: 1920, h: 1080 }, square: { w: 1080, h: 1080 }, vertical: { w: 1080, h: 1920 } };
const USER_TEXT = "Glucose 128 after lunch, took my metformin";

/* Second brain: hubs at radius R around Kin, two memory pills per hub further out. */
const HUBS = [
  { Icon: HeartPulse, c: "#FF5A1F", s: "#FFE0D3", deg: -90, mems: ["Allergic to peanuts", "Shaky if I skip breakfast"] },
  { Icon: Repeat, c: "#45C37B", s: "#DDF3E5", deg: -18, mems: ["Walks after dinner", "Rushed mornings"] },
  { Icon: Apple, c: "#F0A11A", s: "#FFF0C7", deg: 54, mems: ["Rice spikes afternoons", "Loves oatmeal"] },
  { Icon: Pill, c: "#9A72F0", s: "#ECE6FD", deg: 126, mems: ["Metformin with food", "8 AM and 7 PM"] },
  { Icon: Users, c: "#F472B6", s: "#FDE2F0", deg: 198, mems: ["Dr. Okafor", "Sister Ana, Saturdays"] },
];
const R = 200;
const R2 = 360;
const SPREAD = 19;
// memory ↔ memory links (hub index, memory index)
const LINKS: [number, number, number, number][] = [
  [1, 0, 2, 0],
  [0, 1, 1, 1],
  [3, 0, 2, 1],
  [4, 0, 3, 1],
];
const pos = (deg: number, r: number) => ({ x: Math.cos((deg * Math.PI) / 180) * r, y: Math.sin((deg * Math.PI) / 180) * r });
/** Pills near the top/bottom of the ring sit side by side horizontally and would collide,
 *  so those pairs are staggered in and out (one closer to Kin, one further). */
const memPos = (h: number, m: number) => {
  const deg = HUBS[h].deg + (m === 0 ? -SPREAD : SPREAD);
  const a = (deg * Math.PI) / 180;
  const r = Math.abs(Math.sin(a)) > 0.9 ? (Math.cos(a) > 0 ? 418 : 318) : R2;
  return pos(deg, r);
};

declare global {
  interface Window {
    __promo?: { duration: number; cues: { t: number; kind: string }[]; seek: (t: number) => void; ready: boolean };
  }
}

export function Promo() {
  const root = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  // Read the URL only on the client: the page is prerendered, and a hydration mismatch would keep
  // the server's (wide) layout. null on the server → render nothing until the client knows.
  const search = useSyncExternalStore(
    () => () => {},
    () => window.location.search,
    () => null,
  );
  const params = new URLSearchParams(search ?? "");
  const capture = params.has("capture");
  const fmt = (["wide", "square", "vertical"].includes(params.get("format") ?? "") ? params.get("format") : "wide") as Fmt;
  const { w: W, h: H } = SIZE[fmt];
  const wide = fmt === "wide";
  const vertical = fmt === "vertical";

  useEffect(() => {
    if (capture) return;
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [capture, W, H]);

  useGSAP(
    () => {
      if (search === null) return;
      const q = gsap.utils.selector(root);
      const typed = q(".p-typed")[0] as HTMLElement;
      const state = { n: 0 };
      const cues: { t: number; kind: string }[] = [];
      const cue = (t: number, kind: string) => cues.push({ t, kind });
      if (capture) gsap.globalTimeline.pause();
      const base = gsap.globalTimeline.time();
      const tl = gsap.timeline({ defaults: { ease: "expo.out" }, repeat: capture ? 0 : -1, repeatDelay: 0.8 });

      tl.set(".p-scene", { autoAlpha: 0 })
        .set(".s1", { autoAlpha: 1 })
        .set(".p-dot", { y: -H * 0.62, scale: 1, autoAlpha: 1 })
        .set(".p-disc", { scale: 0 })
        .set(".p-kin1", { y: 520, scale: 0.7 })
        .set(".p-word span", { yPercent: 115 })
        .set(".p-tag .p-w", { yPercent: 115 })
        .set(".p-lockup", { x: 0, y: 0, scale: 1 })
        .set(".p-card", { y: 260, autoAlpha: 0, scale: 0.94 })
        .set(".p-user, .p-chip, .p-reply", { autoAlpha: 0, y: 24, scale: 0.9 })
        .set(".p-cap .p-w", { yPercent: 115 })
        .set(".p-sub", { autoAlpha: 0, y: 14 })
        .set(".p-hub, .p-mem", { scale: 0 })
        .set(".p-gkin", { scale: 0 })
        .set(".p-ring", { scale: 1, autoAlpha: 0 })
        .set(".p-line", { strokeDashoffset: 1 })
        .set(".p-pulse", { autoAlpha: 0 })
        .set(".p-graph", { scale: 0.94, rotate: -3 })
        .set(".p-badge", { y: 80, autoAlpha: 0, rotate: -6 })
        .set(".p-end-mark", { scale: 0, rotate: -20 })
        .set(".p-end-word span", { yPercent: 115 })
        .set(".p-end-sub", { autoAlpha: 0, y: 16 })
        .set(".p-buddy", { scale: 0, rotate: () => gsap.utils.random(-40, 40) })
        .set(typed, { textContent: "" });

      // ── S1: dot drops, squashes, blooms into a disc; Kin pops up into it
      tl.to(".p-dot", { y: 0, duration: 0.5, ease: "power3.in" }, 0.15)
        .to(".p-dot", { scaleX: 1.6, scaleY: 0.55, duration: 0.08, ease: "power2.out" })
        .to(".p-dot", { scaleX: 1, scaleY: 1, y: -60, duration: 0.22, ease: "power2.out" })
        .to(".p-dot", { y: 0, duration: 0.18, ease: "power2.in" })
        .to(".p-dot", { scale: 0, duration: 0.25, ease: "power2.in" }, ">")
        .to(".p-disc", { scale: 1, duration: 0.7, ease: "back.out(1.7)" }, "<0.05")
        .to(".p-kin1", { y: 0, scale: 1, duration: 0.75, ease: "back.out(1.9)" }, "<0.12")
        .to(".p-kin1", { scaleY: 0.86, scaleX: 1.1, duration: 0.09, transformOrigin: "50% 100%", ease: "power2.out" }, ">-0.05")
        .to(".p-kin1", { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" });
      cue(0.65, "pop-low");
      cue(1.05, "tick");
      cue(1.15, "bloom");
      cue(1.78, "pop");

      // ── S2: lockup moves aside (left, or up when stacked); wordmark + tagline snap in
      tl.addLabel("s2", 1.95)
        .to(".p-lockup", wide ? { x: -330, duration: 0.8, ease: "expo.inOut" } : { y: vertical ? -300 : -250, scale: vertical ? 0.9 : 0.72, duration: 0.8, ease: "expo.inOut" }, "s2")
        .to(".p-word span", { yPercent: 0, duration: 0.8, stagger: 0.06 }, "s2+=0.35")
        .to(".p-tag .p-w", { yPercent: 0, duration: 0.75, stagger: 0.05 }, "s2+=0.55");
      cue(1.95, "whoosh");
      [0, 1, 2].forEach((i) => cue(2.32 + i * 0.06, "tick"));

      // ── S3: chat card
      tl.addLabel("s3", 3.85)
        .to(".s1", { y: -160, autoAlpha: 0, duration: 0.5, ease: "power3.in" }, "s3")
        .set(".s3", { autoAlpha: 1 }, "s3+=0.35")
        .to(".s3 .p-cap .p-w", { yPercent: 0, duration: 0.75, stagger: 0.06 }, "s3+=0.4")
        .to(".p-card", { y: 0, autoAlpha: 1, scale: 1, duration: 0.8, ease: "back.out(1.4)" }, "s3+=0.45")
        .to(state, { n: USER_TEXT.length, duration: 1.0, ease: "none", onUpdate: () => (typed.textContent = USER_TEXT.slice(0, Math.round(state.n))) }, "s3+=0.8")
        .to(".p-user", { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(2)" }, "s3+=1.85")
        .to(".p-chip", { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(2.6)", stagger: 0.12 }, "s3+=2.1")
        .to(".p-reply", { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(2)" }, "s3+=2.45");
      cue(3.85, "whoosh");
      cue(4.3, "swish");
      for (let i = 0; i < 10; i++) cue(4.68 + i * 0.1, "key");
      cue(5.7, "pop");
      cue(5.95, "pop-hi");
      cue(6.07, "pop-hi");
      cue(6.3, "pop");

      // ── S4: second brain
      const S4 = 6.9;
      tl.addLabel("s4", S4)
        .to(".s3", { x: wide ? -220 : 0, y: wide ? 0 : -160, autoAlpha: 0, duration: 0.45, ease: "power3.in" }, "s4")
        .set(".s4", { autoAlpha: 1 }, "s4+=0.3")
        .to(".p-graph", { scale: 1, rotate: 0, duration: 3.2, ease: "power2.out" }, "s4+=0.3")
        .to(".s4 .p-cap .p-w", { yPercent: 0, duration: 0.75, stagger: 0.06 }, "s4+=0.35")
        .to(".p-sub", { autoAlpha: 1, y: 0, duration: 0.6 }, "s4+=0.9")
        .to(".p-gkin", { scale: 1, duration: 0.6, ease: "back.out(2)" }, "s4+=0.35")
        .to(".p-spine", { strokeDashoffset: 0, duration: 0.4, stagger: 0.05, ease: "power2.out" }, "s4+=0.55")
        .to(".p-hub", { scale: 1, duration: 0.5, stagger: 0.06, ease: "back.out(2.4)" }, "s4+=0.68")
        .to(".p-branch", { strokeDashoffset: 0, duration: 0.35, stagger: 0.035, ease: "power2.out" }, "s4+=1.0")
        .to(".p-mem", { scale: 1, duration: 0.5, stagger: 0.045, ease: "back.out(2.2)" }, "s4+=1.1")
        .to(".p-link", { strokeDashoffset: 0, duration: 0.6, stagger: 0.1, ease: "power2.inOut" }, "s4+=1.65");
      cue(S4, "whoosh");
      cue(S4 + 0.4, "pop");
      HUBS.forEach((_, i) => cue(S4 + 0.72 + i * 0.06, "pop-hi"));
      for (let i = 0; i < 10; i++) cue(S4 + 1.15 + i * 0.045, "tick");
      // pulses: memory → hub → Kin
      q(".p-pulse").forEach((p, i) => {
        const h = i % HUBS.length;
        const m = Math.floor(i / HUBS.length) % 2;
        const a = memPos(h, m);
        const b = pos(HUBS[h].deg, R);
        const c = pos(HUBS[h].deg, 96);
        const at = S4 + 2.0 + i * 0.09;
        tl.fromTo(p, { attr: { cx: a.x, cy: a.y }, autoAlpha: 1 }, { attr: { cx: b.x, cy: b.y }, duration: 0.3, ease: "power1.in", immediateRender: false }, at)
          .to(p, { attr: { cx: c.x, cy: c.y }, duration: 0.3, ease: "power2.in" }, ">")
          .to(p, { autoAlpha: 0, duration: 0.08 }, ">");
        if (i % 2 === 0) cue(at + 0.6, "chime" + (i % 5));
      });
      tl.to(".p-gkin", { scale: 1.14, duration: 0.15, ease: "power2.out" }, S4 + 2.95)
        .to(".p-gkin", { scale: 1, duration: 0.55, ease: "elastic.out(1, 0.4)" })
        .fromTo(".p-ring", { scale: 1, autoAlpha: 0.55 }, { scale: 2.4, autoAlpha: 0, duration: 0.9, ease: "expo.out", immediateRender: false }, S4 + 2.95);
      cue(S4 + 2.95, "pop");

      // ── S5: hybrid badges
      const S5 = 10.2;
      tl.addLabel("s5", S5)
        .to(".s4", { scale: 0.92, autoAlpha: 0, duration: 0.45, ease: "power3.in" }, "s5")
        .set(".s5", { autoAlpha: 1 }, "s5+=0.3")
        .to(".p-badge", { y: 0, autoAlpha: 1, rotate: 0, duration: 0.6, stagger: 0.14, ease: "back.out(2.2)" }, "s5+=0.35")
        .to(".s5 .p-cap .p-w", { yPercent: 0, duration: 0.7, stagger: 0.05 }, "s5+=0.45");
      cue(S5, "whoosh");
      [0, 1, 2].forEach((i) => cue(S5 + 0.42 + i * 0.14, "pop-hi"));

      // ── S6: end card
      const S6 = 11.9;
      tl.addLabel("s6", S6)
        .to(".s5", { y: -120, autoAlpha: 0, duration: 0.45, ease: "power3.in" }, "s6")
        .set(".s6", { autoAlpha: 1 }, "s6+=0.3")
        .to(".p-end-mark", { scale: 1, rotate: 0, duration: 0.75, ease: "back.out(2)" }, "s6+=0.35")
        .to(".p-end-word span", { yPercent: 0, duration: 0.75, stagger: 0.06 }, "s6+=0.5")
        .to(".p-end-sub", { autoAlpha: 1, y: 0, duration: 0.6 }, "s6+=0.8")
        .to(".p-buddy", { scale: 1, rotate: 0, duration: 0.7, stagger: 0.07, ease: "back.out(2.4)" }, "s6+=0.55")
        .to({}, { duration: 1.1 });
      cue(S6, "whoosh");
      cue(S6 + 0.45, "pop");
      for (let i = 0; i < 8; i++) cue(S6 + 0.6 + i * 0.07, "tick");
      cue(S6 + 0.85, "end");

      if (capture) {
        window.__promo = {
          duration: tl.duration(),
          cues: cues.sort((a, b) => a.t - b.t),
          ready: false,
          seek: (t: number) => {
            gsap.globalTimeline.time(base + t, false);
            document.getAnimations().forEach((a) => {
              a.pause();
              a.currentTime = t * 1000;
            });
          },
        };
        document.fonts.ready.then(() => window.__promo && (window.__promo.ready = true));
      }
    },
    { scope: root, dependencies: [search], revertOnUpdate: true },
  );

  const letters = (s: string) =>
    s.split("").map((c, i) => (
      <span key={i} className="inline-block">
        {c === " " ? " " : c}
      </span>
    ));
  const words = (s: string) =>
    s.split(" ").map((w, i) => (
      <span key={i} className="mr-[0.24em] inline-block overflow-hidden pb-[0.12em] align-top">
        <span className="p-w inline-block">{w}</span>
      </span>
    ));
  const cap = wide ? "text-[104px]" : "text-[88px]";
  const graphScale = wide ? 1 : vertical ? 0.98 : 0.8;

  if (search === null) return <div className="fixed inset-0 bg-white" />;
  return (
    <div className="fixed inset-0 overflow-hidden bg-white">
      <div
        ref={root}
        className="absolute top-1/2 left-1/2 overflow-hidden bg-white"
        style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${capture ? 1 : scale})` }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(#EFEAE3_1.5px,transparent_1.8px)] [background-size:36px_36px] opacity-60" />

        {/* S1 + S2 */}
        <div className="p-scene s1 absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="p-lockup">
              <div className="p-dot absolute top-1/2 left-1/2 -mt-[28px] -ml-[28px] h-14 w-14 rounded-full bg-[#4DACFF]" />
              <div className="p-disc relative h-[420px] w-[420px] rounded-full bg-[#E5F2FF]">
                <div className="absolute inset-0 rounded-full bg-[#D3E9FF] [clip-path:circle(50%_at_56%_56%)]" />
                <div className="p-kin1 absolute inset-0 flex items-center justify-center pt-6">
                  <Kin size={250} mood="happy" />
                </div>
              </div>
            </div>
          </div>
          {wide ? (
            <div className="absolute top-1/2 left-1/2 ml-[-40px] -translate-y-1/2">
              <p className="p-word overflow-hidden pb-4 font-display text-[200px] leading-[0.9] font-bold tracking-[-0.05em] text-[#1E1E1E]">{letters("Kin")}</p>
              <p className="p-tag mt-2 font-display text-[54px] font-semibold tracking-[-0.03em] text-[#474645]">{words("Your health, remembered.")}</p>
            </div>
          ) : (
            <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: vertical ? H / 2 + 20 : H / 2 + 10 }}>
              <p className="p-word overflow-hidden pb-4 font-display text-[190px] leading-[0.9] font-bold tracking-[-0.05em] text-[#1E1E1E]">{letters("Kin")}</p>
              <p className="p-tag mt-1 font-display text-[52px] font-semibold tracking-[-0.03em] text-[#474645]">{words("Your health, remembered.")}</p>
            </div>
          )}
        </div>

        {/* S3: chat */}
        <div className={"p-scene s3 absolute inset-0 flex items-center justify-center " + (wide ? "gap-24 px-40" : "flex-col gap-14 px-16")}>
          <h2 className={`p-cap ${wide ? "w-[620px]" : "text-center"} font-display ${cap} leading-[1.02] font-semibold tracking-[-0.045em] text-[#121212]`}>{words("Just tell Kin.")}</h2>
          <div className="p-card w-[760px] rounded-[48px] bg-white p-10 shadow-[0_40px_120px_rgba(30,40,60,0.14)] ring-1 ring-[#EEEBE6]" style={{ zoom: fmt === "square" ? 0.86 : 1 }}>
            <div className="mb-8 flex items-center gap-4">
              <div className="h-[86px] w-[72px]">
                <Kin size={72} mood="happy" />
              </div>
              <div>
                <p className="font-display text-[34px] font-semibold tracking-[-0.02em]">Kin</p>
                <p className="text-[20px] text-[#6b6a67]">Your health companion</p>
              </div>
            </div>
            <div className="mb-5 min-h-[72px] rounded-[28px] bg-[#F6F4F0] px-7 py-5 text-[26px] text-[#6b6a67]">
              <span className="p-typed" />
              <span className="ml-0.5 inline-block h-[30px] w-[3px] translate-y-1 bg-[#4DACFF]" />
            </div>
            <div className="p-user mb-4 ml-auto w-fit max-w-[560px] rounded-[30px] rounded-br-[10px] bg-[#111] px-7 py-5 text-[26px] text-white">{USER_TEXT}</div>
            <div className="mb-6 flex justify-end gap-3">
              <span className="p-chip rounded-full bg-[#e6f6ec] px-5 py-2.5 text-[21px] font-semibold text-[#17703c]">✦ Logged: Glucose 128 mg/dL</span>
              <span className="p-chip rounded-full bg-[#e6f6ec] px-5 py-2.5 text-[21px] font-semibold text-[#17703c]">✦ Metformin taken</span>
            </div>
            <div className="p-reply w-fit max-w-[600px]">
              <div className="rounded-[30px] rounded-bl-[10px] bg-[#F6F4F0] px-7 py-5 text-[26px] leading-snug">Nice, 128 is right in range. Your after-lunch walk is working.</div>
              <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#e6f6ec] px-4 py-2 text-[19px] font-semibold text-[#17703c]">
                <Cpu size={18} strokeWidth={2.4} /> On-device · 0.4s
              </span>
            </div>
          </div>
        </div>

        {/* S4: second brain */}
        <div className={"p-scene s4 absolute inset-0 flex items-center justify-center " + (wide ? "gap-6 pr-40 pl-10" : "flex-col-reverse gap-4")}>
          <div className="relative shrink-0" style={{ width: 1000 * graphScale, height: 920 * graphScale }}>
            {/* format scale on the wrapper; GSAP animates .p-graph inside (it would overwrite a CSS scale) */}
            <div className="absolute top-1/2 left-1/2" style={{ width: 1000, height: 920, marginLeft: -500, marginTop: -460, transform: `scale(${graphScale})` }}>
            <div className="p-graph absolute inset-0">
              <svg viewBox="-500 -460 1000 920" className="absolute inset-0 h-full w-full overflow-visible">
                {LINKS.map(([h1, m1, h2, m2], i) => {
                  const a = memPos(h1, m1);
                  const b = memPos(h2, m2);
                  const mx = ((a.x + b.x) / 2) * 0.72;
                  const my = ((a.y + b.y) / 2) * 0.72;
                  return <path key={i} className="p-line p-link" pathLength={1} strokeDasharray="1" d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`} stroke="#E2D9CB" strokeWidth={3} fill="none" strokeLinecap="round" />;
                })}
                {HUBS.map((h, i) => {
                  const a = pos(h.deg, 104);
                  const b = pos(h.deg, R - 46);
                  return <line key={i} className="p-line p-spine" pathLength={1} strokeDasharray="1" x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#CFE6FF" strokeWidth={7} strokeLinecap="round" />;
                })}
                {HUBS.flatMap((h, i) =>
                  [0, 1].map((m) => {
                    const a = pos(h.deg, R + 46);
                    const b = memPos(i, m);
                    return <line key={`${i}-${m}`} className="p-line p-branch" pathLength={1} strokeDasharray="1" x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={h.s} strokeWidth={5} strokeLinecap="round" />;
                  }),
                )}
                {Array.from({ length: 10 }, (_, i) => (
                  <circle key={i} className="p-pulse" cx={0} cy={0} r={9} fill={HUBS[i % HUBS.length].c} />
                ))}
              </svg>
              {/* Kin */}
              <div className="absolute top-1/2 left-1/2 -mt-[100px] -ml-[100px] h-[200px] w-[200px]">
                <div className="p-ring absolute inset-0 rounded-full ring-[6px] ring-[#4DACFF]" />
                <div className="p-gkin flex h-full w-full items-center justify-center rounded-full bg-[#E5F2FF] ring-[6px] ring-[#4DACFF]">
                  <Kin size={124} mood="happy" />
                </div>
              </div>
              {/* hubs */}
              {HUBS.map((h, i) => {
                const p = pos(h.deg, R);
                return (
                  <div key={i} className="absolute" style={{ left: 500 + p.x - 46, top: 460 + p.y - 46 }}>
                    <div className="p-hub flex h-[92px] w-[92px] items-center justify-center rounded-full shadow-[0_14px_40px_rgba(0,0,0,0.08)] ring-[7px] ring-white" style={{ background: h.s }}>
                      <h.Icon size={40} color={h.c} strokeWidth={2.2} />
                    </div>
                  </div>
                );
              })}
              {/* memory pills */}
              {HUBS.flatMap((h, i) =>
                h.mems.map((text, m) => {
                  const p = memPos(i, m);
                  return (
                    <div key={`${i}-${m}`} className="absolute flex -translate-x-1/2 -translate-y-1/2 justify-center" style={{ left: 500 + p.x, top: 460 + p.y }}>
                      <div className="p-mem flex items-center gap-2.5 rounded-full bg-white py-3 pr-5 pl-3.5 text-[22px] font-semibold whitespace-nowrap text-[#2e2d2c] shadow-[0_10px_30px_rgba(0,0,0,0.08)] ring-1 ring-[#EEEBE6]">
                        <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: h.c }} />
                        {text}
                      </div>
                    </div>
                  );
                }),
              )}
            </div>
            </div>
          </div>
          <div className={wide ? "w-[620px] shrink-0" : "text-center"}>
            <h2 className={`p-cap font-display ${cap} leading-[1.02] font-semibold tracking-[-0.045em] text-[#121212]`}>
              <span className="block whitespace-nowrap">{words("It remembers")}</span>
              <span className="block whitespace-nowrap">{words("what matters.")}</span>
            </h2>
            <p className="p-sub mt-6 text-[34px] text-[#6b6a67]">A second brain for your health.</p>
          </div>
        </div>

        {/* S5: hybrid */}
        <div className="p-scene s5 absolute inset-0 flex flex-col items-center justify-center px-10">
          <div className={"flex " + (vertical ? "flex-col items-center gap-6" : wide ? "gap-8" : "gap-4")}>
            {[
              { Icon: Cpu, label: "On-device", bg: "#e6f6ec", fg: "#17703c" },
              { Icon: Cloud, label: "Cloud", bg: "#e5f2ff", fg: "#1563b0" },
              { Icon: WifiOff, label: "Offline", bg: "#F2F1EE", fg: "#474645" },
            ].map((b) => (
              <span
                key={b.label}
                className={"p-badge inline-flex items-center rounded-full font-display font-semibold tracking-[-0.02em] " + (wide || vertical ? "h-[112px] gap-4 px-12 text-[50px]" : "h-[84px] gap-3 px-7 text-[36px]")}
                style={{ background: b.bg, color: b.fg }}
              >
                <b.Icon size={wide || vertical ? 48 : 34} strokeWidth={2.2} /> {b.label}
              </span>
            ))}
          </div>
          <h2 className={`p-cap mt-16 text-center font-display ${wide ? "text-[84px]" : "text-[72px]"} leading-[1.05] font-semibold tracking-[-0.045em] text-[#121212]`}>
            <span className="block">{words("On-device first.")}</span>
            <span className="block">{words("Cloud when it helps.")}</span>
            <span className="block text-[#4DACFF]">{words("Offline, always.")}</span>
          </h2>
        </div>

        {/* S6: end card */}
        <div className="p-scene s6 absolute inset-0 flex flex-col items-center justify-center">
          {[
            { el: <HeartBuddy />, x: 0.19, y: 0.23, s: 150 },
            { el: <PillBuddy />, x: 0.8, y: 0.21, s: 150 },
            { el: <GlassBuddy />, x: 0.81, y: 0.72, s: 150 },
            { el: <CalendarBuddy />, x: 0.17, y: 0.72, s: 150 },
            { el: <StarBuddy />, x: 0.64, y: 0.12, s: 110 },
            { el: <Star />, x: 0.33, y: 0.14, s: 70 },
            { el: <Sparkle fill="#4DACFF" />, x: 0.67, y: 0.86, s: 70 },
            { el: <Sparkle />, x: 0.29, y: 0.87, s: 60 },
          ].map((b, i) => (
            <div key={i} className="absolute" style={{ left: b.x * W - b.s / 2, top: b.y * H - b.s / 2 }}>
              <div className="p-buddy">
                <Standalone size={wide ? b.s : b.s * 0.85}>{b.el}</Standalone>
              </div>
            </div>
          ))}
          <div className={"flex items-center " + (wide ? "gap-10" : "gap-6")} style={{ zoom: wide ? 1 : 0.78 }}>
            <div className="p-end-mark h-[260px] w-[220px]">
              <Kin size={220} mood="happy" action="wave" />
            </div>
            <p className="p-end-word overflow-hidden pb-4 font-display text-[220px] leading-[0.9] font-bold tracking-[-0.05em] text-[#1E1E1E]">{letters("Kin")}</p>
          </div>
          <p className={`p-end-sub mt-6 font-display ${wide ? "text-[50px]" : "text-[44px]"} font-semibold tracking-[-0.03em] text-[#474645]`}>Your health, remembered.</p>
          <p className={`p-end-sub mt-5 px-10 text-center ${wide ? "text-[26px]" : "text-[24px]"} text-[#8a857d]`}>Built with Firebase AI Logic · Gemini on-device + cloud</p>
        </div>
      </div>
    </div>
  );
}
