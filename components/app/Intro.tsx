"use client";
/* Opening animation for /app.
 * 1. A ring draws itself and Kin rises from below into it.
 * 2. Health "parts" (glucose, meds, water, heart, calendar) fly in and get wired to Kin:
 *    connector lines draw, then pulses of light travel along them into the center.
 * 3. Everything is pulled into Kin, the ring flashes, sparks burst, and an iris blows open from
 *    the center to reveal the dashboard. The iris is a transparent circle whose huge white
 *    box-shadow is the cover, so growing the circle opens the hole.
 * Plays once per session. Tap to skip. `?intro=1` forces it, `&introSpeed=0.2` slows it down.
 * Reduced motion: quick fade only.
 */
import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CalendarDays, Droplet, GlassWater, HeartPulse, Pill } from "lucide-react";
import { Kin, type KinMood } from "@/components/kin/Kin";
import { IconCircle, type IconTone } from "@/components/ui/IconCircle";

gsap.registerPlugin(useGSAP);

const KEY = "kin-intro-seen";
const U = 400; // stage units (viewBox -200..200)
const RING = 74; // ring radius in units
const ORBIT = 150; // node distance from center
const NODE_R = 25; // node radius in units

const NODES: { icon: React.ReactNode; tone: IconTone; deg: number; label: string }[] = [
  { icon: <Droplet size={20} />, tone: "blue", deg: -90, label: "Glucose" },
  { icon: <Pill size={20} />, tone: "orange", deg: -18, label: "Meds" },
  { icon: <HeartPulse size={20} />, tone: "green", deg: 54, label: "Check-ins" },
  { icon: <CalendarDays size={20} />, tone: "purple", deg: 126, label: "Appointments" },
  { icon: <GlassWater size={20} />, tone: "butter", deg: 198, label: "Water" },
];
const SPARKS = 14;

// Periodic wave from x=-3W..3W (wavelength WL) filled down to y=+260, so sliding it by WL loops seamlessly.
const WL = 56;
function wavePath(amp: number, phase = 0) {
  let d = `M${-3 * RING} 260 L${-3 * RING} 0`;
  for (let x = -3 * RING; x <= 3 * RING; x += WL / 2) {
    const up = Math.round((x + phase) / (WL / 2)) % 2 === 0;
    d += ` Q${x + WL / 4} ${up ? -amp : amp} ${x + WL / 2} 0`;
  }
  return `${d} L${3 * RING} 260 Z`;
}

const rad = (d: number) => (d * Math.PI) / 180;
const pos = (deg: number, r: number) => ({ x: Math.cos(rad(deg)) * r, y: Math.sin(rad(deg)) * r });
const pct = (v: number) => `${((v + U / 2) / U) * 100}%`;

function shouldPlay() {
  if (typeof window === "undefined") return true;
  const q = new URLSearchParams(window.location.search).get("intro");
  if (q === "1") return true;
  if (q === "0") return false;
  try {
    return sessionStorage.getItem(KEY) !== "1";
  } catch {
    return true;
  }
}

export function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  const [mood, setMood] = useState<KinMood>("happy");
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const finish = () => {
        try {
          sessionStorage.setItem(KEY, "1");
        } catch {}
        setDone(true);
      };
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Skip: already seen this session, or reduced motion → short fade, no motion
      if (!shouldPlay() || reduced) {
        gsap.to(el, { autoAlpha: 0, duration: reduced ? 0.4 : 0.25, delay: reduced ? 0.6 : 0, onComplete: finish });
        if (reduced) gsap.set(".i-stage, .i-word", { autoAlpha: 1 });
        return;
      }

      const q = gsap.utils.selector(el);
      const lines = q<SVGLineElement>(".i-line");
      const ring = q<SVGCircleElement>(".i-ring")[0];
      const ringLen = 2 * Math.PI * RING;

      gsap.set(".i-stage, .i-word", { autoAlpha: 1 });
      gsap.set(ring, { strokeDasharray: ringLen, strokeDashoffset: ringLen, rotate: -90, transformOrigin: "50% 50%" });
      const lens = lines.map((l) =>
        Math.hypot(+l.getAttribute("x2")! - +l.getAttribute("x1")!, +l.getAttribute("y2")! - +l.getAttribute("y1")!),
      );
      lines.forEach((l, i) => gsap.set(l, { strokeDasharray: lens[i], strokeDashoffset: lens[i] }));
      gsap.set(".i-kin", { y: "70vh", scale: 0.6 });
      gsap.set(".i-pulse, .i-spark", { autoAlpha: 0 });
      gsap.set(".i-glow", { scale: 0.4, autoAlpha: 0 });
      // nodes start far outside, each from its own direction, spun
      q(".i-node").forEach((n, i) => {
        const p = pos(NODES[i].deg, 900);
        gsap.set(n, { x: p.x, y: p.y, rotate: gsap.utils.random(-200, 200), scale: 0.3 });
      });
      gsap.set(".i-letter", { yPercent: 110 });
      gsap.set(".i-sub", { autoAlpha: 0, y: 8 });
      gsap.set(".i-water", { y: RING + 8 });
      // waves slide forever (one wavelength per loop = seamless)
      gsap.to(".i-wave-front", { x: -WL, duration: 1.1, ease: "none", repeat: -1 });
      gsap.to(".i-wave-back", { x: WL, duration: 1.7, ease: "none", repeat: -1 });
      q(".i-bub").forEach((b, i) =>
        gsap.fromTo(b, { y: 0, opacity: 0 }, { keyframes: [{ opacity: 0.8, duration: 0.3 }, { opacity: 0, duration: 0.3, delay: 0.5 }], y: -70, duration: 1.1, repeat: -1, delay: 0.5 + i * 0.35, ease: "sine.in" }),
      );
      const pctEl = el.querySelector(".i-pct");
      const prog = { v: 0 };

      const tl = gsap.timeline({ defaults: { ease: "expo.out" }, onComplete: finish });
      tlRef.current = tl;
      // ?introSpeed=0.2 plays it in slow motion (for checking timing)
      const speed = Number(new URLSearchParams(window.location.search).get("introSpeed"));
      if (speed > 0) tl.timeScale(speed);

      // 1. ring + Kin rises
      tl.to(ring, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, 0)
        .to(".i-kin", { y: 0, scale: 1, duration: 0.85, ease: "back.out(1.6)" }, 0.15)
        .to(".i-kin", { scaleY: 0.86, scaleX: 1.12, duration: 0.1, ease: "power2.out", transformOrigin: "50% 100%" }, 0.88)
        .to(".i-kin", { scaleY: 1, scaleX: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" }, 0.98)
        .to(".i-letter", { yPercent: 0, duration: 0.8, stagger: 0.05 }, 0.5)

        // loading: water rises 0 → 100% while the parts connect
        .to(".i-water", { y: -RING + 6, duration: 2.1, ease: "power1.inOut" }, 0.25)
        .to(prog, { v: 100, duration: 2.1, ease: "power1.inOut", onUpdate: () => pctEl && (pctEl.textContent = `${Math.round(prog.v)}%`) }, 0.25)

        // 2. parts fly in and lock into orbit
        .to(".i-node", { x: 0, y: 0, rotate: 0, scale: 1, duration: 0.9, stagger: 0.07, ease: "back.out(1.4)" }, 0.55)
        .to(".i-sub", { autoAlpha: 1, y: 0, duration: 0.5 }, 0.9)
        // connectors draw from Kin outwards
        .to(lines, { strokeDashoffset: 0, duration: 0.45, stagger: 0.06, ease: "power2.out" }, 1.25)
        // pulses travel from each part into Kin
        .add("pulse", 1.6);
      q(".i-pulse").forEach((p, i) => {
        const from = pos(NODES[i].deg, ORBIT - NODE_R);
        const to = pos(NODES[i].deg, RING);
        tl.fromTo(
          p,
          { attr: { cx: from.x, cy: from.y }, autoAlpha: 1 },
          { attr: { cx: to.x, cy: to.y }, duration: 0.42, ease: "power2.in", immediateRender: false },
          `pulse+=${i * 0.06}`,
        ).to(p, { autoAlpha: 0, duration: 0.1 }, ">");
      });
      tl.to(".i-node", { scale: 1.12, duration: 0.18, stagger: 0.06, yoyo: true, repeat: 1, ease: "power1.inOut" }, "pulse")
        .to(".i-glow", { autoAlpha: 1, scale: 1, duration: 0.5, ease: "power2.out" }, "pulse+=0.35")
        .call(() => setMood("celebrate"), [], "pulse+=0.45")

        // 3. collapse into Kin, flash, sparks
        .add("collapse", 2.35)
        .to(lines, { strokeDashoffset: (i: number) => -lens[i], duration: 0.3, ease: "power2.in" }, "collapse")
        .to(".i-sub, .i-word", { autoAlpha: 0, y: -6, duration: 0.25, ease: "power2.in" }, "collapse");
      q(".i-node").forEach((n, i) => {
        const p = pos(NODES[i].deg, ORBIT);
        tl.to(n, { x: -p.x, y: -p.y, scale: 0, rotate: 90, duration: 0.38, ease: "power3.in" }, `collapse+=${i * 0.03}`);
      });
      tl.to(ring, { attr: { "stroke-width": 10 }, duration: 0.2, ease: "power2.out" }, "collapse+=0.3")
        .to(".i-kin", { scale: 1.15, duration: 0.2, ease: "power2.out" }, "collapse+=0.3")
        .add("boom", 2.85);
      q(".i-spark").forEach((s, i) => {
        const a = (360 / SPARKS) * i + gsap.utils.random(-10, 10);
        const d = gsap.utils.random(140, 230);
        const p = pos(a, d);
        tl.fromTo(
          s,
          { x: 0, y: 0, autoAlpha: 1, scale: gsap.utils.random(0.6, 1.4) },
          { x: p.x, y: p.y, autoAlpha: 0, scale: 0.2, duration: 0.7, ease: "expo.out", immediateRender: false },
          "boom",
        );
      });

      // 4. iris reveal of the dashboard
      tl.fromTo(".i-iris", { width: 0, height: 0 }, { width: "300vmax", height: "300vmax", duration: 1.0, ease: "expo.in" }, "boom")
        .to(".i-backdrop", { autoAlpha: 0, duration: 0.5 }, "boom")
        .to(".i-stage", { scale: 2.4, autoAlpha: 0, duration: 0.8, ease: "expo.in" }, "boom+=0.1")
        .addLabel("end");
    },
    { scope: root },
  );

  const skip = () => {
    const tl = tlRef.current;
    if (!tl) return;
    // jump to the reveal so the "boom" still plays, just sooner
    if (tl.time() < tl.labels.boom) tl.seek("boom");
  };

  if (done) return null;

  const lineEnds = NODES.map((n) => ({ a: pos(n.deg, RING + 6), b: pos(n.deg, ORBIT - NODE_R - 4) }));

  return (
    <div
      ref={root}
      onClick={skip}
      aria-hidden
      className="no-print fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center overflow-hidden"
    >
      {/* iris: the white cover is this circle's box-shadow; growing the circle opens the hole */}
      <div className="i-iris pointer-events-none absolute top-1/2 left-1/2 h-0 w-0 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_200vmax_#fff]" />
      <div className="i-backdrop pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#eef6ff_0,transparent_55%)]" />

      <div className="i-stage invisible relative aspect-square w-[min(400px,88vw)]">
        <svg viewBox={`${-U / 2} ${-U / 2} ${U} ${U}`} className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <radialGradient id="i-glow-g">
              <stop offset="0%" stopColor="#7ec4ff" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#7ec4ff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle className="i-glow" r={RING + 40} fill="url(#i-glow-g)" />
          {lineEnds.map((l, i) => (
            <line key={i} className="i-line" x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke="#cfe6ff" strokeWidth={3} strokeLinecap="round" />
          ))}
          <circle className="i-ring" r={RING} fill="#f3f9ff" stroke="#4dacff" strokeWidth={5} strokeLinecap="round" />
          {/* water fills the ring as the loading progress */}
          <clipPath id="i-ring-clip"><circle r={RING - 2.5} /></clipPath>
          <g clipPath="url(#i-ring-clip)">
            <g className="i-water">
              <path className="i-wave-back" d={wavePath(5, WL / 2)} fill="#cfe6ff" />
              <path className="i-wave-front" d={wavePath(6)} fill="#a9d4ff" transform="translate(0 5)" />
              {[-30, -8, 22, 40].map((x, i) => (
                <circle key={i} className="i-bub" cx={x} cy={70} r={i % 2 ? 2.5 : 3.5} fill="#ffffff" opacity={0} />
              ))}
            </g>
          </g>
          {NODES.map((_, i) => (
            <circle key={i} className="i-pulse" cx={0} cy={0} r={5} fill="#4dacff" />
          ))}
          {Array.from({ length: SPARKS }, (_, i) => (
            <circle key={i} className="i-spark" r={i % 3 === 0 ? 6 : 4} fill={["#4dacff", "#ffd27a", "#45c37b", "#ff5a1f"][i % 4]} />
          ))}
        </svg>

        {/* Kin rising into the ring */}
        {/* centering lives on the outer box; GSAP animates the inner one (it would overwrite CSS translate) */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[46%]">
          <div className="i-kin">
            <Kin size={104} mood={mood} />
          </div>
        </div>

        {/* health parts in orbit */}
        {NODES.map((n) => {
          const p = pos(n.deg, ORBIT);
          return (
            <div key={n.label} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: pct(p.x), top: pct(p.y) }}>
              <div className="i-node">
                <IconCircle tone={n.tone} size={50} className="shadow-[0_8px_24px_rgba(0,0,0,0.12)] ring-4 ring-white">
                  {n.icon}
                </IconCircle>
              </div>
            </div>
          );
        })}
      </div>

      {/* the stage is the only thing in flow, so the ring sits at the exact center of the screen */}
      <div className="pointer-events-none absolute inset-x-0 top-[calc(50%+min(200px,44vw)+8px)] flex justify-center">
        <div className="i-word invisible flex flex-col items-center">
          <p className="overflow-hidden font-display text-[40px] leading-none font-semibold tracking-[-0.04em]">
            {"Kin".split("").map((c, i) => (
              <span key={i} className="i-letter inline-block">
                {c}
              </span>
            ))}
          </p>
          <p className="i-sub mt-3 flex items-center gap-2 text-[15px] text-ink-soft">
            Connecting your day <span className="i-pct w-[3.2ch] text-right font-semibold text-blue-ink tabular-nums">0%</span>
          </p>
        </div>
      </div>

      <p className="absolute bottom-6 text-[12.5px] text-ink-soft/70">Tap to skip</p>
    </div>
  );
}
