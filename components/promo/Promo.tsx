"use client";
/* Kin promo, 1920×1080, ~13 s. One GSAP master timeline; snappy expo/back eases.
 * ?capture=1 pauses everything and exposes window.__promo.seek(t) so scripts/render-promo.mjs
 * can render it frame by frame (deterministic, perfectly smooth 60 fps).
 */
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Apple, Cloud, Cpu, HeartPulse, Pill, Repeat, Users, WifiOff } from "lucide-react";
import { Kin } from "@/components/kin/Kin";
import { HeartBuddy, PillBuddy, GlassBuddy, CalendarBuddy, StarBuddy, Standalone, Sparkle, Star } from "@/components/art/Companions";

gsap.registerPlugin(useGSAP);

const W = 1920;
const H = 1080;
const USER_TEXT = "Glucose 128 after lunch, took my metformin";
const HUBS = [
  { Icon: HeartPulse, c: "#FF5A1F", s: "#FFE0D3", deg: -90 },
  { Icon: Repeat, c: "#45C37B", s: "#DDF3E5", deg: -18 },
  { Icon: Apple, c: "#F0A11A", s: "#FFF0C7", deg: 54 },
  { Icon: Pill, c: "#9A72F0", s: "#ECE6FD", deg: 126 },
  { Icon: Users, c: "#F472B6", s: "#FDE2F0", deg: 198 },
];
const R = 250;
const pos = (deg: number, r: number) => ({ x: Math.cos((deg * Math.PI) / 180) * r, y: Math.sin((deg * Math.PI) / 180) * r });

declare global {
  interface Window {
    __promo?: { duration: number; seek: (t: number) => void; ready: boolean };
  }
}

export function Promo() {
  const root = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const capture = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("capture");

  useEffect(() => {
    if (capture) return;
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [capture]);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const typed = q(".p-typed")[0] as HTMLElement;
      const state = { n: 0 };
      if (capture) gsap.globalTimeline.pause();
      const base = gsap.globalTimeline.time();
      const tl = gsap.timeline({ defaults: { ease: "expo.out" }, repeat: capture ? 0 : -1, repeatDelay: 0.8 });

      // initial states
      tl.set(".p-scene", { autoAlpha: 0 })
        .set(".s1", { autoAlpha: 1 })
        .set(".p-dot", { y: -700, scale: 1, autoAlpha: 1 })
        .set(".p-disc", { scale: 0 })
        .set(".p-kin1", { y: 520, scale: 0.7 })
        .set(".p-word span", { yPercent: 115 })
        .set(".p-tag .p-w", { yPercent: 115 })
        .set(".p-lockup", { x: 0 })
        .set(".p-card", { y: 260, autoAlpha: 0, scale: 0.94 })
        .set(".p-user, .p-chip, .p-reply", { autoAlpha: 0, y: 24, scale: 0.9 })
        .set(".p-cap .p-w", { yPercent: 115 })
        .set(".p-hub", { scale: 0 })
        .set(".p-gkin", { scale: 0 })
        .set(".p-line", { strokeDashoffset: 1 })
        .set(".p-pulse", { autoAlpha: 0 })
        .set(".p-badge", { y: 80, autoAlpha: 0, rotate: -6 })
        .set(".p-end-mark", { scale: 0, rotate: -20 })
        .set(".p-end-word span", { yPercent: 115 })
        .set(".p-end-sub", { autoAlpha: 0, y: 16 })
        .set(".p-buddy", { scale: 0, rotate: () => gsap.utils.random(-40, 40) })
        .set(typed, { textContent: "" });

      // ── S1: dot drops, squashes, blooms into a disc; Kin pops up into it (0 → 2.2)
      tl.to(".p-dot", { y: 0, duration: 0.5, ease: "power3.in" }, 0.15)
        .to(".p-dot", { scaleX: 1.6, scaleY: 0.55, duration: 0.08, ease: "power2.out" })
        .to(".p-dot", { scaleX: 1, scaleY: 1, y: -60, duration: 0.22, ease: "power2.out" })
        .to(".p-dot", { y: 0, duration: 0.18, ease: "power2.in" })
        .to(".p-dot", { scale: 0, duration: 0.25, ease: "power2.in" }, ">")
        .to(".p-disc", { scale: 1, duration: 0.7, ease: "back.out(1.7)" }, "<0.05")
        .to(".p-kin1", { y: 0, scale: 1, duration: 0.75, ease: "back.out(1.9)" }, "<0.12")
        .to(".p-kin1", { scaleY: 0.86, scaleX: 1.1, duration: 0.09, transformOrigin: "50% 100%", ease: "power2.out" }, ">-0.05")
        .to(".p-kin1", { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" })

        // ── S2: lockup slides left, wordmark + tagline snap in (1.9 → 3.9)
        .addLabel("s2", 1.95)
        .to(".p-lockup", { x: -330, duration: 0.8, ease: "expo.inOut" }, "s2")
        .to(".p-word span", { yPercent: 0, duration: 0.8, stagger: 0.06 }, "s2+=0.35")
        .to(".p-tag .p-w", { yPercent: 0, duration: 0.75, stagger: 0.05 }, "s2+=0.55")

        // ── S3: chat card (3.9 → 6.9)
        .addLabel("s3", 3.85)
        .to(".s1", { y: -160, autoAlpha: 0, duration: 0.5, ease: "power3.in" }, "s3")
        .set(".s3", { autoAlpha: 1 }, "s3+=0.35")
        .to(".s3 .p-cap .p-w", { yPercent: 0, duration: 0.75, stagger: 0.06 }, "s3+=0.4")
        .to(".p-card", { y: 0, autoAlpha: 1, scale: 1, duration: 0.8, ease: "back.out(1.4)" }, "s3+=0.45")
        .to(state, { n: USER_TEXT.length, duration: 1.0, ease: "none", onUpdate: () => (typed.textContent = USER_TEXT.slice(0, Math.round(state.n))) }, "s3+=0.8")
        .to(".p-user", { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(2)" }, "s3+=1.85")
        .to(".p-chip", { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(2.6)", stagger: 0.12 }, "s3+=2.1")
        .to(".p-reply", { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(2)" }, "s3+=2.45")

        // ── S4: memory graph (6.9 → 9.3)
        .addLabel("s4", 6.9)
        .to(".s3", { x: -220, autoAlpha: 0, duration: 0.45, ease: "power3.in" }, "s4")
        .set(".s4", { autoAlpha: 1 }, "s4+=0.3")
        .to(".s4 .p-cap .p-w", { yPercent: 0, duration: 0.75, stagger: 0.06 }, "s4+=0.35")
        .to(".p-gkin", { scale: 1, duration: 0.6, ease: "back.out(2)" }, "s4+=0.35")
        .to(".p-line", { strokeDashoffset: 0, duration: 0.5, stagger: 0.06, ease: "power2.out" }, "s4+=0.6")
        .to(".p-hub", { scale: 1, duration: 0.55, stagger: 0.07, ease: "back.out(2.4)" }, "s4+=0.75");
      q(".p-pulse").forEach((p, i) => {
        const b = pos(HUBS[i].deg, R - 46);
        const a = pos(HUBS[i].deg, 96);
        tl.fromTo(p, { attr: { cx: b.x, cy: b.y }, autoAlpha: 1 }, { attr: { cx: a.x, cy: a.y }, duration: 0.45, ease: "power2.in", immediateRender: false }, `s4+=${1.35 + i * 0.08}`).to(
          p,
          { autoAlpha: 0, duration: 0.1 },
          ">",
        );
      });
      tl.to(".p-gkin", { scale: 1.12, duration: 0.15, ease: "power2.out" }, "s4+=1.85").to(".p-gkin", { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" })

        // ── S5: hybrid badges (9.3 → 10.9)
        .addLabel("s5", 9.3)
        .to(".s4", { scale: 0.92, autoAlpha: 0, duration: 0.45, ease: "power3.in" }, "s5")
        .set(".s5", { autoAlpha: 1 }, "s5+=0.3")
        .to(".p-badge", { y: 0, autoAlpha: 1, rotate: 0, duration: 0.6, stagger: 0.14, ease: "back.out(2.2)" }, "s5+=0.35")
        .to(".s5 .p-cap .p-w", { yPercent: 0, duration: 0.7, stagger: 0.05 }, "s5+=0.4")

        // ── S6: end card (10.9 → 13)
        .addLabel("s6", 10.95)
        .to(".s5", { y: -120, autoAlpha: 0, duration: 0.45, ease: "power3.in" }, "s6")
        .set(".s6", { autoAlpha: 1 }, "s6+=0.3")
        .to(".p-end-mark", { scale: 1, rotate: 0, duration: 0.75, ease: "back.out(2)" }, "s6+=0.35")
        .to(".p-end-word span", { yPercent: 0, duration: 0.75, stagger: 0.06 }, "s6+=0.5")
        .to(".p-end-sub", { autoAlpha: 1, y: 0, duration: 0.6 }, "s6+=0.8")
        .to(".p-buddy", { scale: 1, rotate: 0, duration: 0.7, stagger: 0.07, ease: "back.out(2.4)" }, "s6+=0.55")
        .to({}, { duration: 0.9 });

      if (capture) {
        window.__promo = {
          duration: tl.duration(),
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
    { scope: root },
  );

  const letters = (s: string, cls = "") =>
    s.split("").map((c, i) => (
      <span key={i} className={"inline-block " + cls}>
        {c === " " ? " " : c}
      </span>
    ));
  const words = (s: string) =>
    s.split(" ").map((w, i) => (
      <span key={i} className="mr-[0.24em] inline-block overflow-hidden pb-[0.12em] align-top">
        <span className="p-w inline-block">{w}</span>
      </span>
    ));

  return (
    <div className="fixed inset-0 overflow-hidden bg-white">
      <div
        ref={root}
        className="absolute top-1/2 left-1/2 overflow-hidden bg-white"
        style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${capture ? 1 : scale})` }}
      >
        {/* soft paper dots */}
        <div className="absolute inset-0 bg-[radial-gradient(#EFEAE3_1.5px,transparent_1.8px)] [background-size:36px_36px] opacity-60" />

        {/* S1 + S2: dot → disc → Kin, then lockup */}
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
          <div className="absolute top-1/2 left-1/2 ml-[-40px] -translate-y-1/2">
            <p className="p-word overflow-hidden pb-4 font-display text-[200px] leading-[0.9] font-bold tracking-[-0.05em] text-[#1E1E1E]">{letters("Kin")}</p>
            <p className="p-tag mt-2 font-display text-[54px] font-semibold tracking-[-0.03em] text-[#474645]">{words("Your health, remembered.")}</p>
          </div>
        </div>

        {/* S3: chat */}
        <div className="p-scene s3 absolute inset-0 flex items-center justify-center gap-24 px-40">
          <h2 className="p-cap w-[620px] font-display text-[104px] leading-[1.02] font-semibold tracking-[-0.045em] text-[#121212]">{words("Just tell Kin.")}</h2>
          <div className="p-card w-[760px] rounded-[48px] bg-white p-10 shadow-[0_40px_120px_rgba(30,40,60,0.14)] ring-1 ring-[#EEEBE6]">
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

        {/* S4: memory graph */}
        <div className="p-scene s4 absolute inset-0 flex items-center justify-center gap-28 px-40">
          <div className="relative h-[680px] w-[680px]">
            <svg viewBox="-340 -340 680 680" className="absolute inset-0 overflow-visible">
              {HUBS.map((h, i) => {
                const a = pos(h.deg, 100);
                const b = pos(h.deg, R - 50);
                return <line key={i} className="p-line" pathLength={1} strokeDasharray="1" x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#CFE6FF" strokeWidth={7} strokeLinecap="round" />;
              })}
              {HUBS.map((h, i) => (
                <circle key={i} className="p-pulse" cx={0} cy={0} r={9} fill={h.c} />
              ))}
            </svg>
            <div className="p-gkin absolute top-1/2 left-1/2 -mt-[100px] -ml-[100px] flex h-[200px] w-[200px] items-center justify-center rounded-full bg-[#E5F2FF] ring-[6px] ring-[#4DACFF]">
              <Kin size={124} mood="happy" />
            </div>
            {HUBS.map((h, i) => {
              const p = pos(h.deg, R);
              return (
                <div key={i} className="absolute" style={{ left: 340 + p.x - 52, top: 340 + p.y - 52 }}>
                  <div className="p-hub flex h-[104px] w-[104px] items-center justify-center rounded-full ring-[8px] ring-white shadow-[0_14px_40px_rgba(0,0,0,0.08)]" style={{ background: h.s }}>
                    <h.Icon size={46} color={h.c} strokeWidth={2.2} />
                  </div>
                </div>
              );
            })}
          </div>
          <h2 className="p-cap w-[760px] font-display text-[104px] leading-[1.02] font-semibold tracking-[-0.045em] text-[#121212]">
            <span className="block whitespace-nowrap">{words("It remembers")}</span>
            <span className="block whitespace-nowrap">{words("what matters.")}</span>
          </h2>
        </div>

        {/* S5: hybrid */}
        <div className="p-scene s5 absolute inset-0 flex flex-col items-center justify-center">
          <div className="flex gap-8">
            {[
              { Icon: Cpu, label: "On-device", bg: "#e6f6ec", fg: "#17703c" },
              { Icon: Cloud, label: "Cloud", bg: "#e5f2ff", fg: "#1563b0" },
              { Icon: WifiOff, label: "Offline", bg: "#F2F1EE", fg: "#474645" },
            ].map((b) => (
              <span key={b.label} className="p-badge inline-flex h-[112px] items-center gap-4 rounded-full px-12 font-display text-[50px] font-semibold tracking-[-0.02em]" style={{ background: b.bg, color: b.fg }}>
                <b.Icon size={48} strokeWidth={2.2} /> {b.label}
              </span>
            ))}
          </div>
          <h2 className="p-cap mt-16 text-center font-display text-[84px] leading-[1.05] font-semibold tracking-[-0.045em] text-[#121212]">
            <span className="block">{words("On-device first. Cloud when it helps.")}</span>
            <span className="block text-[#4DACFF]">{words("Offline, always.")}</span>
          </h2>
        </div>

        {/* S6: end card */}
        <div className="p-scene s6 absolute inset-0 flex flex-col items-center justify-center">
          {[
            { el: <HeartBuddy />, x: 360, y: 250, s: 150 },
            { el: <PillBuddy />, x: 1500, y: 230, s: 150 },
            { el: <GlassBuddy />, x: 1560, y: 760, s: 150 },
            { el: <CalendarBuddy />, x: 330, y: 760, s: 150 },
            { el: <StarBuddy />, x: 1240, y: 130, s: 110 },
            { el: <Star />, x: 640, y: 150, s: 70 },
            { el: <Sparkle fill="#4DACFF" />, x: 1290, y: 900, s: 70 },
            { el: <Sparkle />, x: 560, y: 920, s: 60 },
          ].map((b, i) => (
            <div key={i} className="absolute" style={{ left: b.x - b.s / 2, top: b.y - b.s / 2 }}>
              <div className="p-buddy">
                <Standalone size={b.s}>{b.el}</Standalone>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-10">
            <div className="p-end-mark h-[260px] w-[220px]">
              <Kin size={220} mood="happy" action="wave" />
            </div>
            <p className="p-end-word overflow-hidden pb-4 font-display text-[220px] leading-[0.9] font-bold tracking-[-0.05em] text-[#1E1E1E]">{letters("Kin")}</p>
          </div>
          <p className="p-end-sub mt-6 font-display text-[50px] font-semibold tracking-[-0.03em] text-[#474645]">Your health, remembered.</p>
          <p className="p-end-sub mt-5 text-[26px] text-[#8a857d]">Built with Firebase AI Logic · Gemini on-device + cloud</p>
        </div>
      </div>
    </div>
  );
}
