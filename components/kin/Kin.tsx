"use client";
import { useCallback, useEffect, useId, useRef } from "react";
import type { KinReaction, KinReactDetail } from "@/lib/kinBus";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { BODY_PATH, FACE_PATH, HIGHLIGHT_PATH, EYE, COLORS } from "./shapes";

gsap.registerPlugin(useGSAP);

export type KinMood = "idle" | "happy" | "concerned" | "sleepy" | "thinking" | "celebrate";
export type KinAction = "wave" | "walk" | "peek" | undefined;

export interface KinProps {
  mood?: KinMood;
  action?: KinAction;
  size?: number;
  followPointer?: boolean;
  onTap?: () => void;
  /** peek: slide back down and repeat */
  peekRepeat?: boolean;
  className?: string;
  title?: string;
  /** react to app events sent with kinReact() */
  listen?: boolean;
  /** tapping plays reactions (rapid taps celebrate) */
  playful?: boolean;
  /** play a reaction whenever this object changes */
  react?: { kind: KinReaction; key: number } | null;
}

const VB = { x: -30, y: -40, w: 260, h: 310 };
const SHOULDER_L = "36 150";
const SHOULDER_R = "164 150";
const HIP_L = "86 206";
const HIP_R = "114 206";
const GROUND = "100 252";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Kin: the flat droplet mascot, and the AI itself.
 * Layers: root (hop/slide) > [legs] + bob (body/arms/face) + extras (z, dots, confetti).
 */
export function Kin({
  mood = "idle",
  action,
  size = 160,
  followPointer = false,
  onTap,
  peekRepeat = false,
  className,
  title = "Kin",
  listen = false,
  playful = false,
  react,
}: KinProps) {
  const scope = useRef<SVGSVGElement>(null);
  const uid = "k" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const q = (sel: string) => scope.current?.querySelector(sel) ?? null;

  // ── Mood + action timelines ──────────────────────────────────────────────
  useGSAP(
    () => {
      const reduced = prefersReducedMotion();
      const root = q(".k-root");
      const bob = q(".k-bob");
      const eyes = q(".k-eyes");
      const eyeL = q(".k-eye-l");
      const eyeR = q(".k-eye-r");
      const open = q(".k-eyes-open");
      const happy = q(".k-eyes-happy");
      const closed = q(".k-eyes-closed");
      const smile = q(".k-mouth-smile");
      const frown = q(".k-mouth-frown");
      const grin = q(".k-mouth-grin");
      const cheeks = q(".k-cheeks");
      const brows = q(".k-brows");
      const armL = q(".k-arm-l");
      const armR = q(".k-arm-r");
      const legL = q(".k-leg-l");
      const legR = q(".k-leg-r");
      const zs = gsap.utils.toArray<SVGElement>(".k-z", scope.current);
      const dots = gsap.utils.toArray<SVGElement>(".k-dot", scope.current);
      const confetti = gsap.utils.toArray<SVGElement>(".k-confetti", scope.current);

      // reset to neutral
      gsap.set([root, bob, eyes, eyeL, eyeR, legL, legR], { clearProps: "transform" });
      gsap.set(armL, { rotation: 0, svgOrigin: SHOULDER_L });
      gsap.set(armR, { rotation: 0, svgOrigin: SHOULDER_R });
      gsap.set([zs, dots, confetti], { opacity: 0 });

      const eyeState = mood === "happy" || mood === "celebrate" ? "happy" : mood === "sleepy" ? "closed" : "open";
      gsap.set(open, { opacity: eyeState === "open" ? 1 : 0 });
      gsap.set(happy, { opacity: eyeState === "happy" ? 1 : 0 });
      gsap.set(closed, { opacity: eyeState === "closed" ? 1 : 0 });
      gsap.set(smile, { opacity: mood === "idle" || mood === "thinking" ? 1 : 0 });
      gsap.set(frown, { opacity: mood === "concerned" ? 1 : 0 });
      gsap.set(grin, { opacity: mood === "happy" || mood === "celebrate" ? 1 : 0 });
      gsap.set(cheeks, { opacity: mood === "happy" || mood === "celebrate" ? 1 : 0 });
      gsap.set(brows, { opacity: mood === "concerned" ? 1 : 0 });

      // Idle breathing, everything in one beat
      const bobDur = mood === "concerned" ? 3.5 : mood === "sleepy" ? 4 : 2.4;
      if (!reduced && action !== "walk") {
        gsap
          .timeline({ repeat: -1, defaults: { ease: "sine.inOut" } })
          .to(bob, { y: -4, scaleY: 1.012, scaleX: 0.994, svgOrigin: GROUND, duration: bobDur / 2 })
          .to(bob, { y: 0, scaleY: 0.985, scaleX: 1.01, svgOrigin: GROUND, duration: bobDur / 2 });
      }
      // arms follow the beat slightly late (only arms no other animation owns)
      const freeArms = mood === "celebrate" ? [] : action === "wave" ? [armL] : [armL, armR];
      if (!reduced && action !== "walk" && freeArms.length) {
        gsap.to(freeArms, {
          rotation: (i: number) => (i === 0 ? -4 : 4),
          svgOrigin: (i: number) => (i === 0 ? SHOULDER_L : SHOULDER_R),
          duration: bobDur / 2,
          yoyo: true,
          repeat: -1,
          ease: "sine.inOut",
          delay: 0.15,
        });
      }

      // ── Moods
      if (mood === "concerned") {
        gsap.set(root, { y: 3 });
        gsap.set(eyeL, { rotation: -10, svgOrigin: `${EYE.lx} ${EYE.y}` });
        gsap.set(eyeR, { rotation: 10, svgOrigin: `${EYE.rx} ${EYE.y}` });
        gsap.set(eyes, { y: 2 });
      }

      if (mood === "sleepy") {
        if (!reduced)
          gsap.to(bob, { rotation: 3, svgOrigin: GROUND, duration: 2.2, yoyo: true, repeat: -1, ease: "sine.inOut" });
        zs.forEach((z, i) => {
          gsap.fromTo(
            z,
            { opacity: 0, x: 0, y: 0, scale: 0.6, transformOrigin: "50% 50%" },
            {
              keyframes: [
                { opacity: 1, duration: 0.4 },
                { opacity: 0, duration: 0.6, delay: 1.2 },
              ],
              x: 18,
              y: -46,
              scale: 1.1,
              duration: 2.2,
              ease: "sine.out",
              repeat: -1,
              delay: i * 0.75,
              repeatDelay: 0.05,
            },
          );
        });
      }

      if (mood === "thinking") {
        gsap.set(eyes, { x: 2.5, y: -3 });
        if (!reduced)
          gsap.to(bob, { rotation: -3, svgOrigin: GROUND, duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" });
        gsap
          .timeline({ repeat: -1 })
          .set(dots, { opacity: 0.25 })
          .to(dots[0], { opacity: 1, y: -3, duration: 0.15 }, 0)
          .to(dots[0], { opacity: 0.25, y: 0, duration: 0.15 }, 0.3)
          .to(dots[1], { opacity: 1, y: -3, duration: 0.15 }, 0.3)
          .to(dots[1], { opacity: 0.25, y: 0, duration: 0.15 }, 0.6)
          .to(dots[2], { opacity: 1, y: -3, duration: 0.15 }, 0.6)
          .to(dots[2], { opacity: 0.25, y: 0, duration: 0.15 }, 0.9)
          .to({}, { duration: 0.15 });
      }

      if ((mood === "happy" || mood === "celebrate") && !reduced) {
        const celebrate = mood === "celebrate";
        const tl = gsap.timeline({ repeat: -1, repeatDelay: celebrate ? 0.5 : 1.6 });
        tl.to(root, { scaleY: 0.9, scaleX: 1.06, svgOrigin: GROUND, duration: 0.1, ease: "power3.in" })
          .to(root, { y: celebrate ? -34 : -18, scaleY: 1.05, scaleX: 0.97, svgOrigin: GROUND, duration: 0.28, ease: "sine.out" })
          .addLabel("peak")
          .to(root, { y: 0, scaleY: 1, scaleX: 1, svgOrigin: GROUND, duration: 0.22, ease: "power3.in" })
          .to(root, { scaleY: 0.94, scaleX: 1.04, svgOrigin: GROUND, duration: 0.07, ease: "power2.out" })
          .to(root, { scaleY: 1, scaleX: 1, svgOrigin: GROUND, duration: 0.35, ease: "elastic.out(1, 0.4)" });
        if (celebrate) {
          tl.to(armL, { rotation: 110, svgOrigin: SHOULDER_L, duration: 0.2, ease: "back.out(2)" }, 0.05)
            .to(armR, { rotation: -110, svgOrigin: SHOULDER_R, duration: 0.2, ease: "back.out(2)" }, 0.05)
            .to(armL, { rotation: 20, svgOrigin: SHOULDER_L, duration: 0.3 }, "peak+=0.25")
            .to(armR, { rotation: -20, svgOrigin: SHOULDER_R, duration: 0.3 }, "peak+=0.25");
          confetti.forEach((c, i) => {
            const ang = (i / confetti.length) * Math.PI * 2 - Math.PI / 2;
            const dist = 120 + (i % 3) * 22;
            tl.fromTo(
              c,
              { x: 0, y: 0, scale: 0.2, opacity: 1, rotation: 0, transformOrigin: "50% 50%" },
              {
                x: Math.cos(ang) * dist,
                y: Math.sin(ang) * dist * 0.75 - 20,
                scale: 1,
                rotation: i % 2 ? 90 : -90,
                duration: 0.6,
                ease: "expo.out",
              },
              "peak-=0.05",
            ).to(c, { opacity: 0, duration: 0.3 }, "peak+=0.45");
          });
        }
      }

      // ── Actions
      if (action === "wave") {
        const w = gsap.timeline({ repeat: -1, repeatDelay: 1.4 });
        w.to(armR, { rotation: -120, svgOrigin: SHOULDER_R, duration: 0.25, ease: "back.out(1.6)" });
        for (let i = 0; i < 3; i++) {
          w.to(armR, { rotation: -95, svgOrigin: SHOULDER_R, duration: 0.18, ease: "sine.inOut" }).to(armR, {
            rotation: -135,
            svgOrigin: SHOULDER_R,
            duration: 0.18,
            ease: "sine.inOut",
          });
        }
        w.to(armR, { rotation: 0, svgOrigin: SHOULDER_R, duration: 0.35, ease: "power2.inOut" });
      }

      if (action === "walk" && !reduced) {
        const step = 0.32;
        gsap
          .timeline({ repeat: -1, defaults: { ease: "sine.inOut", duration: step } })
          .to(legL, { rotation: 22, svgOrigin: HIP_L }, 0)
          .to(legR, { rotation: -22, svgOrigin: HIP_R }, 0)
          .to(bob, { y: -5, svgOrigin: GROUND, duration: step / 2, yoyo: true, repeat: 1 }, 0)
          .to(legL, { rotation: -22, svgOrigin: HIP_L }, step)
          .to(legR, { rotation: 22, svgOrigin: HIP_R }, step)
          .to(bob, { y: -5, svgOrigin: GROUND, duration: step / 2, yoyo: true, repeat: 1 }, step);
        gsap.to(armL, { rotation: -16, svgOrigin: SHOULDER_L, duration: step, yoyo: true, repeat: -1, ease: "sine.inOut" });
        gsap.fromTo(
          armR,
          { rotation: -16 },
          { rotation: 16, svgOrigin: SHOULDER_R, duration: step, yoyo: true, repeat: -1, ease: "sine.inOut" },
        );
        gsap.set(root, { rotation: 4, svgOrigin: GROUND });
      }

      if (action === "peek") {
        const p = gsap.timeline({ repeat: peekRepeat ? -1 : 0, repeatDelay: 1.2 });
        p.fromTo(root, { y: 170 }, { y: 0, duration: reduced ? 0.01 : 0.8, ease: "back.out(1.4)" })
          .to(eyes, { x: -3, duration: 0.25, ease: "power2.out" }, "+=0.2")
          .to(eyes, { x: 3, duration: 0.3, ease: "power2.inOut" }, "+=0.5")
          .to(eyes, { x: 0, duration: 0.25, ease: "power2.out" }, "+=0.5");
        if (peekRepeat) p.to(root, { y: 170, duration: 0.6, ease: "power3.in" }, "+=2.2");
      }
    },
    { scope, dependencies: [mood, action, peekRepeat], revertOnUpdate: true },
  );

  // ── Blink: 80ms close, 120ms open, every 3 to 6s, sometimes double ────────
  useEffect(() => {
    if (mood === "sleepy") return;
    let call: gsap.core.Tween | null = null;
    const blink = () => {
      const eyes = scope.current?.querySelector(".k-eyes-open");
      if (!eyes) return;
      const tl = gsap.timeline();
      const once = () =>
        tl
          .to(eyes, { scaleY: 0.1, svgOrigin: `100 ${EYE.y}`, duration: 0.08, ease: "power2.in" })
          .to(eyes, { scaleY: 1, svgOrigin: `100 ${EYE.y}`, duration: 0.12, ease: "power2.out" });
      once();
      if (Math.random() < 0.25) {
        tl.to({}, { duration: 0.08 });
        once();
      }
      call = gsap.delayedCall(gsap.utils.random(3, 6), blink);
    };
    call = gsap.delayedCall(gsap.utils.random(1, 3), blink);
    return () => {
      call?.kill();
    };
  }, [mood]);

  // ── Micro-expressions: every 2.5 to 5s a small random face change, then back ──
  useEffect(() => {
    if (mood === "sleepy" || action === "walk" || action === "peek" || prefersReducedMotion()) return;
    const el = scope.current;
    if (!el) return;
    const $ = (sel: string) => el.querySelector(sel);
    const eyes = $(".k-eyes"), open = $(".k-eyes-open"), happyEyes = $(".k-eyes-happy"), eyeR = $(".k-eye-r");
    const smile = $(".k-mouth-smile"), grin = $(".k-mouth-grin"), frown = $(".k-mouth-frown"), mouthO = $(".k-mouth-o");
    const cheeks = $(".k-cheeks"), bob = $(".k-bob");
    const happyMood = mood === "happy" || mood === "celebrate";
    const baseMouth = mood === "concerned" ? frown : happyMood ? grin : smile;
    const restX = mood === "thinking" ? 2.5 : 0;
    const swap = (tl: gsap.core.Timeline, from: Element | null, to: Element | null, at: number | string, d = 0.12) =>
      tl.to(from, { opacity: 0, duration: d }, at).to(to, { opacity: 1, duration: d }, "<");

    const glance = () => {
      const dir = Math.random() < 0.5 ? -5 : 5;
      return gsap
        .timeline()
        .to(eyes, { x: dir, duration: 0.16, ease: "power3.out" })
        .to(eyes, { x: -dir * 0.6, duration: 0.2, ease: "power3.out" }, "+=0.55")
        .to(eyes, { x: restX, duration: 0.3, ease: "back.out(2)" }, "+=0.45");
    };
    const wink = () => {
      const tl = gsap.timeline();
      tl.to(eyeR, { scaleY: 0.1, svgOrigin: `${EYE.rx} ${EYE.y}`, duration: 0.09, ease: "power2.in" });
      if (baseMouth !== grin) swap(tl, baseMouth, grin, "<");
      tl.to(eyeR, { scaleY: 1, svgOrigin: `${EYE.rx} ${EYE.y}`, duration: 0.16, ease: "back.out(3)" }, "+=0.32");
      if (baseMouth !== grin) swap(tl, grin, baseMouth, "+=0.25");
      return tl;
    };
    const surprise = () => {
      const tl = gsap.timeline();
      swap(tl, baseMouth, mouthO, 0, 0.08);
      tl.to(eyes, { scale: 1.16, svgOrigin: `100 ${EYE.y}`, duration: 0.14, ease: "back.out(3)" }, 0)
        .to(bob, { y: -5, duration: 0.14, ease: "power2.out" }, 0)
        .to(bob, { y: 0, duration: 0.45, ease: "elastic.out(1, 0.45)" }, 0.2)
        .to(eyes, { scale: 1, svgOrigin: `100 ${EYE.y}`, duration: 0.3, ease: "power2.inOut" }, 0.85);
      swap(tl, mouthO, baseMouth, 0.85, 0.12);
      return tl;
    };
    const delight = () => {
      const tl = gsap.timeline();
      swap(tl, open, happyEyes, 0);
      swap(tl, baseMouth, grin, 0);
      tl.to(cheeks, { opacity: 1, duration: 0.25 }, 0).to(bob, { rotation: -4, svgOrigin: "100 250", duration: 0.3, ease: "sine.inOut" }, 0);
      tl.to(bob, { rotation: 0, svgOrigin: "100 250", duration: 0.45, ease: "back.out(2)" }, 1.1);
      swap(tl, happyEyes, open, 1.15);
      swap(tl, grin, baseMouth, 1.15);
      tl.to(cheeks, { opacity: 0, duration: 0.3 }, 1.15);
      return tl;
    };
    const hum = () =>
      gsap
        .timeline()
        .to(bob, { rotation: 5, svgOrigin: "100 250", duration: 0.35, ease: "sine.inOut" })
        .to(bob, { rotation: -4, svgOrigin: "100 250", duration: 0.5, ease: "sine.inOut" })
        .to(bob, { rotation: 0, svgOrigin: "100 250", duration: 0.4, ease: "back.out(2)" });
    const blush = () =>
      gsap.timeline().to(cheeks, { scale: 1.25, svgOrigin: "100 158", duration: 0.2, ease: "back.out(3)" }).to(cheeks, { scale: 1, svgOrigin: "100 158", duration: 0.4, ease: "power2.out" }, "+=0.5");
    const sigh = () =>
      gsap
        .timeline()
        .to(eyes, { y: 4, duration: 0.4, ease: "sine.inOut" })
        .to(bob, { scaleY: 0.96, svgOrigin: "100 250", duration: 0.4, ease: "sine.inOut" }, "<")
        .to(eyes, { y: 2, duration: 0.6, ease: "sine.inOut" }, "+=0.3")
        .to(bob, { scaleY: 1, svgOrigin: "100 250", duration: 0.6, ease: "sine.inOut" }, "<");

    const pool =
      mood === "concerned"
        ? [glance, sigh, glance]
        : happyMood
          ? [hum, blush, glance, surprise]
          : mood === "thinking"
            ? [glance, hum, surprise]
            : [glance, wink, surprise, delight, hum, glance];
    let call: gsap.core.Tween | null = null;
    let current: gsap.core.Timeline | null = null;
    const next = () => {
      call = gsap.delayedCall(gsap.utils.random(2.5, 5), () => {
        current = pool[Math.floor(Math.random() * pool.length)]();
        next();
      });
    };
    next();
    return () => {
      call?.kill();
      current?.progress(1).kill();
    };
  }, [mood, action]);

  // ── Look toward the pointer (max 2px), return after 2s idle ──────────────
  useEffect(() => {
    if (!followPointer || mood === "sleepy" || mood === "thinking") return;
    const look = scope.current?.querySelector(".k-look");
    let back: gsap.core.Tween | null = null;
    const onMove = (e: PointerEvent) => {
      const svg = scope.current;
      if (!svg || !look) return;
      const r = svg.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 300);
      gsap.to(look, { x: (dx / d) * 2.6 * k, y: (dy / d) * 2.2 * k, duration: 0.35, ease: "power2.out", overwrite: true });
      back?.kill();
      back = gsap.delayedCall(2, () => gsap.to(look, { x: 0, y: 0, duration: 0.6, ease: "power2.out" }));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      back?.kill();
    };
  }, [followPointer, mood]);

  // ── Water life: bubbles, gloss sweep and a jelly wobble so Kin never looks static ──
  useEffect(() => {
    const el = scope.current;
    if (!el || prefersReducedMotion() || mood === "sleepy") return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<SVGElement>(".k-bubble", el).forEach((b, i) => {
        const side = Number(b.getAttribute("cx")) < 100 ? -1 : Number(b.getAttribute("cx")) > 100 ? 1 : 0;
        gsap.fromTo(
          b,
          { y: 0, x: 0, opacity: 0, scale: 0.4, transformOrigin: "50% 50%" },
          {
            keyframes: [
              { opacity: 0.55, scale: 1, duration: 0.5, ease: "sine.out" },
              { opacity: 0, duration: 0.6, delay: 1.4, ease: "sine.in" },
            ],
            y: side === 0 ? -150 : -110 - i * 6,
            x: side * -6,
            duration: 2.6,
            repeat: -1,
            repeatDelay: 1.2 + i * 0.7,
            delay: i * 0.9,
            ease: "sine.inOut",
          },
        );
      });
      gsap.fromTo(
        ".k-gloss",
        { x: 0, opacity: 0 },
        { keyframes: [{ opacity: 0.22, duration: 0.3 }, { opacity: 0, duration: 0.4, delay: 0.5 }], x: 280, duration: 1.2, ease: "power1.inOut", repeat: -1, repeatDelay: 5.5, delay: 2 },
      );
      const bob = el.querySelector(".k-bob");
      gsap.timeline({ repeat: -1, repeatDelay: 4.2, delay: 3 })
        .to(bob, { skewX: 3, scaleY: 0.98, svgOrigin: GROUND, duration: 0.18, ease: "sine.out" })
        .to(bob, { skewX: -2.2, scaleY: 1.01, svgOrigin: GROUND, duration: 0.22, ease: "sine.inOut" })
        .to(bob, { skewX: 1, scaleY: 1, svgOrigin: GROUND, duration: 0.2, ease: "sine.inOut" })
        .to(bob, { skewX: 0, svgOrigin: GROUND, duration: 0.3, ease: "sine.out" });
    }, el);
    return () => ctx.revert();
  }, [mood]);

  // ── One-shot reactions (success, celebrate, oops, sad, love, surprise) ───
  // Layered on the .k-squish group and the face, so the mood loop keeps running underneath.
  const moodRef = useRef(mood);
  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);
  const reactTl = useRef<gsap.core.Timeline | null>(null);
  const play = useCallback((kind: KinReaction) => {
    const s = scope.current;
    if (!s) return;
    const $ = (c: string) => s.querySelector(c);
    const sq = $(".k-squish");
    const f = {
      open: $(".k-eyes-open"), happy: $(".k-eyes-happy"), closed: $(".k-eyes-closed"),
      smile: $(".k-mouth-smile"), frown: $(".k-mouth-frown"), grin: $(".k-mouth-grin"), o: $(".k-mouth-o"),
      cheeks: $(".k-cheeks"), brows: $(".k-brows"), eyes: $(".k-eyes"),
    };
    const confetti = gsap.utils.toArray<SVGElement>(".k-confetti", s);
    const heart = $(".k-heart");
    const sweat = $(".k-sweat");
    type Face = { eyes: "open" | "happy" | "closed"; mouth: "smile" | "grin" | "frown" | "o"; cheeks?: boolean; brows?: boolean };
    const faceVars = (x: Face) => [
      [f.open, x.eyes === "open"], [f.happy, x.eyes === "happy"], [f.closed, x.eyes === "closed"],
      [f.smile, x.mouth === "smile"], [f.grin, x.mouth === "grin"], [f.frown, x.mouth === "frown"], [f.o, x.mouth === "o"],
      [f.cheeks, !!x.cheeks], [f.brows, !!x.brows],
    ] as const;
    const m = moodRef.current;
    const moodFace: Face = {
      eyes: m === "happy" || m === "celebrate" ? "happy" : m === "sleepy" ? "closed" : "open",
      mouth: m === "concerned" ? "frown" : m === "happy" || m === "celebrate" ? "grin" : "smile",
      cheeks: m === "happy" || m === "celebrate",
      brows: m === "concerned",
    };
    const setFace = (tl: gsap.core.Timeline, x: Face, at: number | string) =>
      faceVars(x).forEach(([el, on]) => el && tl.set(el, { opacity: on ? 1 : 0 }, at));

    reactTl.current?.progress(1).kill();
    const tl = gsap.timeline();
    reactTl.current = tl;
    const reduced = prefersReducedMotion();
    const O = { svgOrigin: GROUND };
    const burst = (n: number, dist: number, at: string | number) =>
      confetti.slice(0, n).forEach((c, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        tl.fromTo(c, { x: 0, y: -10, scale: 0.2, opacity: 1, rotation: 0, transformOrigin: "50% 50%" },
          { x: Math.cos(a) * dist, y: Math.sin(a) * dist * 0.7 - 30, scale: 1, rotation: i % 2 ? 120 : -120, duration: 0.55, ease: "expo.out" }, at)
          .to(c, { opacity: 0, duration: 0.25 }, `>-0.15`);
      });

    const splash = (at: string | number, big = false) =>
      gsap.utils.toArray<SVGElement>(".k-splash", s).forEach((d, i) => {
        const side = Number(d.getAttribute("data-side"));
        const far = i % 2 ? 1 : 0.6;
        tl.fromTo(d, { x: 0, y: 0, opacity: 1, scale: big ? 1.2 : 0.9, transformOrigin: "50% 50%" },
          { keyframes: [{ x: side * 22 * far, y: -22 * far, duration: 0.18, ease: "power2.out" }, { x: side * 34 * far, y: 0, opacity: 0, duration: 0.24, ease: "power2.in" }] }, at);
      });

    if (kind === "success") {
      setFace(tl, { eyes: "happy", mouth: "grin", cheeks: true }, 0);
      if (!reduced)
        tl.to(sq, { scaleY: 0.86, scaleX: 1.1, ...O, duration: 0.09, ease: "power2.in" }, 0)
          .to(sq, { y: -28, scaleY: 1.06, scaleX: 0.96, ...O, duration: 0.24, ease: "power2.out" })
          .addLabel("peak")
          .to(sq, { y: 0, scaleY: 1, scaleX: 1, ...O, duration: 0.2, ease: "power2.in" })
          .addLabel("land")
          .to(sq, { scaleY: 0.92, scaleX: 1.06, ...O, duration: 0.06 })
          .to(sq, { scaleY: 1, scaleX: 1, ...O, duration: 0.5, ease: "elastic.out(1, 0.4)" });
      if (!reduced) {
        burst(6, 95, "peak-=0.1");
        splash("land");
      }
      setFace(tl, moodFace, 1.3);
    } else if (kind === "celebrate") {
      setFace(tl, { eyes: "happy", mouth: "grin", cheeks: true }, 0);
      if (!reduced)
        tl.to(sq, { scaleY: 0.82, scaleX: 1.12, ...O, duration: 0.12, ease: "power2.in" }, 0)
          .to(sq, { y: -52, scaleY: 1.08, scaleX: 0.94, ...O, duration: 0.32, ease: "power3.out" })
          .addLabel("peak")
          .to(sq, { rotation: 360, svgOrigin: "100 150", duration: 0.5, ease: "power2.inOut" }, "peak-=0.2")
          .to(sq, { y: 0, scaleY: 1, scaleX: 1, ...O, duration: 0.24, ease: "power2.in" }, "peak+=0.25")
          .addLabel("land")
          .to(sq, { scaleY: 0.9, scaleX: 1.08, ...O, duration: 0.07 })
          .to(sq, { scaleY: 1, scaleX: 1, ...O, duration: 0.6, ease: "elastic.out(1, 0.35)" })
          .set(sq, { rotation: 0, svgOrigin: "100 150" });
      if (!reduced) {
        burst(confetti.length, 140, "peak-=0.1");
        splash("land", true);
      }
      setFace(tl, moodFace, 1.9);
    } else if (kind === "oops") {
      setFace(tl, { eyes: "open", mouth: "o", brows: true }, 0);
      if (!reduced) {
        tl.to(sq, { keyframes: { x: [0, -7, 7, -5, 5, -2, 0] }, duration: 0.5, ease: "none" }, 0.05);
        if (sweat) tl.fromTo(sweat, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.2 }, 0.1).to(sweat, { y: 18, opacity: 0, duration: 0.6, ease: "power1.in" }, 0.6);
      }
      setFace(tl, moodFace, 1.3);
    } else if (kind === "sad") {
      setFace(tl, { eyes: "open", mouth: "frown", brows: true }, 0);
      tl.to(f.eyes, { y: 3, duration: 0.3 }, 0);
      if (!reduced) tl.to(sq, { y: 5, scaleY: 0.95, scaleX: 1.03, ...O, duration: 0.5, ease: "power2.out" }, 0).to(sq, { y: 0, scaleY: 1, scaleX: 1, ...O, duration: 0.5, ease: "power2.inOut" }, 1.5);
      tl.to(f.eyes, { y: 0, duration: 0.3 }, 1.6);
      setFace(tl, moodFace, 1.9);
    } else if (kind === "love") {
      setFace(tl, { eyes: "happy", mouth: "smile", cheeks: true }, 0);
      if (!reduced) {
        tl.to(sq, { scale: 1.07, ...O, duration: 0.14, yoyo: true, repeat: 3, ease: "sine.inOut" }, 0);
        if (heart) tl.fromTo(heart, { opacity: 0, y: 10, scale: 0.4, transformOrigin: "50% 50%" }, { opacity: 1, y: -18, scale: 1, duration: 0.45, ease: "back.out(2)" }, 0.05).to(heart, { y: -48, opacity: 0, duration: 0.6, ease: "power1.in" }, 0.9);
      }
      setFace(tl, moodFace, 1.4);
    } else if (kind === "surprise") {
      setFace(tl, { eyes: "open", mouth: "o" }, 0);
      tl.fromTo(f.eyes, { scale: 1, transformOrigin: "50% 50%" }, { scale: 1.25, duration: 0.12, yoyo: true, repeat: 1, repeatDelay: 0.35, ease: "power2.out" }, 0);
      if (!reduced) tl.to(sq, { y: -14, ...O, duration: 0.14, ease: "power2.out" }, 0).to(sq, { y: 0, ...O, duration: 0.45, ease: "bounce.out" });
      setFace(tl, moodFace, 0.9);
    }
  }, []);

  useEffect(() => {
    if (!listen) return;
    const on = (e: Event) => play((e as CustomEvent<KinReactDetail>).detail.kind);
    window.addEventListener("kin:react", on);
    return () => window.removeEventListener("kin:react", on);
  }, [listen, play]);
  useEffect(() => {
    if (react) play(react.kind);
  }, [react, play]);

  // ── Tap: squish; playful Kins react, and rapid taps make him celebrate ──
  const taps = useRef<number[]>([]);
  const handleTap = () => {
    if (playful) {
      const now = performance.now();
      taps.current = [...taps.current.filter((t) => now - t < 1400), now];
      const n = taps.current.length;
      if (n >= 4) {
        taps.current = [];
        play("celebrate");
      } else play((["love", "success", "surprise"] as const)[(n - 1) % 3]);
    } else {
      const bob = scope.current?.querySelector(".k-squish");
      if (bob)
        gsap
          .timeline()
          .to(bob, { scaleY: 0.85, scaleX: 1.12, svgOrigin: GROUND, duration: 0.08, ease: "power2.out" })
          .to(bob, { scaleY: 1, scaleX: 1, svgOrigin: GROUND, duration: 0.7, ease: "elastic.out(1, 0.4)" });
    }
    onTap?.();
  };

  const interactive = !!onTap || playful;
  return (
    <svg
      ref={scope}
      viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
      width={size}
      height={(size * VB.h) / VB.w}
      className={className}
      role={interactive ? "button" : "img"}
      aria-label={interactive ? `${title}, tap to play` : title}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? handleTap : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleTap();
              }
            }
          : undefined
      }
      style={{ overflow: "visible", cursor: interactive ? "pointer" : undefined, touchAction: "manipulation" }}
      data-kin-listen={listen ? "" : undefined}
    >
      {/* extras: z's, thinking dots, confetti */}
      <g className="k-extras">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            className="k-z"
            d="M150 40 h14 l-14 16 h14"
            transform={`translate(${i * 4} ${-i * 4}) scale(${1 - i * 0.12})`}
            stroke="#9fb8d6"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={0}
          />
        ))}
        {[0, 1, 2].map((i) => (
          <circle key={i} className="k-dot" cx={176 + i * 14} cy={66} r={5} fill={COLORS.limb} opacity={0} />
        ))}
        {/* splash droplets at the feet when Kin lands */}
        {[-1, -1, 1, 1].map((side, i) => (
          <path key={i} className="k-splash" data-side={side} data-i={i} transform="translate(100 250)" d="M0 -6 C3 -2 5 1 5 3 A5 5 0 0 1 -5 3 C-5 1 -3 -2 0 -6 Z" fill="#8CC8FF" opacity={0} />
        ))}
        {/* reaction extras: heart (love) and sweat drop (oops) */}
        <path className="k-heart" transform="translate(152 52)" d="M0 6 C-10 -4 -18 4 -12 12 L0 24 L12 12 C18 4 10 -4 0 6 Z" fill="#FF6B8A" opacity={0} />
        <path className="k-sweat" transform="translate(168 96)" d="M0 -10 C4 -3 7 2 7 6 A7 7 0 0 1 -7 6 C-7 2 -4 -3 0 -10 Z" fill="#9AD4FF" opacity={0} />
        <g transform="translate(100 100)">
          {Array.from({ length: 10 }).map((_, i) => {
            const fill = ["#FFD27A", "#FF5A1F", "#7EC4FF", "#45C37B", "#F1EAE0"][i % 5];
            return i % 3 === 0 ? (
              <path key={i} className="k-confetti" d={STAR_D} transform="scale(0.5)" fill={fill} opacity={0} />
            ) : i % 3 === 1 ? (
              <path key={i} className="k-confetti" d={SPARKLE_D} transform="scale(0.45)" fill={fill} opacity={0} />
            ) : (
              <circle key={i} className="k-confetti" r={5} fill={fill} opacity={0} />
            );
          })}
        </g>
      </g>
      <g className="k-root">
        <g className="k-squish">
          {/* legs: behind the body, outside the bob so the feet stay planted */}
          <g className="k-leg-l">
            <path d="M86 200 Q83 224 80 242" stroke={COLORS.limb} strokeWidth={10} strokeLinecap="round" fill="none" />
            <rect x={64} y={238} width={26} height={14} rx={7} fill={COLORS.shoe} />
          </g>
          <g className="k-leg-r">
            <path d="M114 200 Q117 224 120 242" stroke={COLORS.limb} strokeWidth={10} strokeLinecap="round" fill="none" />
            <rect x={110} y={238} width={26} height={14} rx={7} fill={COLORS.shoe} />
          </g>

          <g className="k-bob">
            {/* arms behind the body */}
            <path
              className="k-arm-l"
              d="M40 150 Q14 156 6 188"
              stroke={COLORS.limb}
              strokeWidth={10}
              strokeLinecap="round"
              fill="none"
            />
            <path
              className="k-arm-r"
              d="M160 150 Q186 156 194 188"
              stroke={COLORS.limb}
              strokeWidth={10}
              strokeLinecap="round"
              fill="none"
            />
            {/* cel shading: darker body underneath, lit body shifted up-left on top, clipped to the
                silhouette, leaves a shaded crescent on the lower-right; same trick for the face */}
            <clipPath id={`${uid}-b`}>
              <path d={BODY_PATH} />
            </clipPath>
            <clipPath id={`${uid}-f`}>
              <path d={FACE_PATH} />
            </clipPath>
            <path className="k-body" d={BODY_PATH} fill={COLORS.bodyShade} />
            <path d={BODY_PATH} fill={COLORS.body} clipPath={`url(#${uid}-b)`} transform="translate(-9 -7)" />
            {/* water life: bubbles rising in the rim and a gloss sweep, clipped to the droplet */}
            <g clipPath={`url(#${uid}-b)`} className="k-water">
              {[
                [44, 6], [52, 4.5], [150, 5.5], [158, 4], [100, 3.5],
              ].map(([cx, r], i) => (
                <circle key={i} className="k-bubble" cx={cx} cy={196} r={r} fill="#FFFFFF" opacity={0} />
              ))}
              <rect className="k-gloss" x={-60} y={0} width={34} height={240} fill="#FFFFFF" opacity={0} transform="skewX(-20)" />
            </g>
            <path className="k-face" d={FACE_PATH} fill={COLORS.faceShade} />
            <path d={FACE_PATH} fill={COLORS.face} clipPath={`url(#${uid}-f)`} transform="translate(-6 -5)" />
            <path d={HIGHLIGHT_PATH} fill={COLORS.highlight} />

            <g className="k-look">
              <g className="k-eyes">
                <g className="k-brows" stroke={COLORS.eye} strokeWidth={3.6} strokeLinecap="round" opacity={0}>
                  <path d={`M${EYE.lx - 8} ${EYE.y - 16} L${EYE.lx + 6} ${EYE.y - 20}`} />
                  <path d={`M${EYE.rx + 8} ${EYE.y - 16} L${EYE.rx - 6} ${EYE.y - 20}`} />
                </g>
                <g className="k-eyes-open" fill={COLORS.eye}>
                  <g className="k-eye-l">
                    <ellipse cx={EYE.lx} cy={EYE.y} rx={EYE.rxR} ry={EYE.ryR} />
                    <circle cx={EYE.lx + 2} cy={EYE.y - 3.5} r={1.6} fill="#fff" />
                  </g>
                  <g className="k-eye-r">
                    <ellipse cx={EYE.rx} cy={EYE.y} rx={EYE.rxR} ry={EYE.ryR} />
                    <circle cx={EYE.rx + 2} cy={EYE.y - 3.5} r={1.6} fill="#fff" />
                  </g>
                </g>
                <g className="k-eyes-happy" stroke={COLORS.eye} strokeWidth={4.6} strokeLinecap="round" fill="none" opacity={0}>
                  <path d={`M${EYE.lx - 7} ${EYE.y + 3} Q${EYE.lx} ${EYE.y - 7} ${EYE.lx + 7} ${EYE.y + 3}`} />
                  <path d={`M${EYE.rx - 7} ${EYE.y + 3} Q${EYE.rx} ${EYE.y - 7} ${EYE.rx + 7} ${EYE.y + 3}`} />
                </g>
                <g className="k-eyes-closed" stroke={COLORS.eye} strokeWidth={4} strokeLinecap="round" fill="none" opacity={0}>
                  <path d={`M${EYE.lx - 7} ${EYE.y} Q${EYE.lx} ${EYE.y + 6} ${EYE.lx + 7} ${EYE.y}`} />
                  <path d={`M${EYE.rx - 7} ${EYE.y} Q${EYE.rx} ${EYE.y + 6} ${EYE.rx + 7} ${EYE.y}`} />
                </g>
              </g>
              <g className="k-cheeks" fill={COLORS.cheek} opacity={0}>
                <ellipse cx={EYE.lx - 12} cy={EYE.y + 14} rx={6} ry={3.6} />
                <ellipse cx={EYE.rx + 12} cy={EYE.y + 14} rx={6} ry={3.6} />
              </g>
              <path className="k-mouth-smile" d="M94 160 Q100 165 106 160" stroke={COLORS.eye} strokeWidth={3.4} strokeLinecap="round" fill="none" />
              <path className="k-mouth-frown" d="M94 164 Q100 159 106 164" stroke={COLORS.eye} strokeWidth={3.4} strokeLinecap="round" fill="none" opacity={0} />
              <path className="k-mouth-grin" d="M91 158 Q100 158 109 158 Q107 170 100 170 Q93 170 91 158 Z" fill={COLORS.eye} opacity={0} />
              <ellipse className="k-mouth-o" cx={100} cy={163} rx={4.2} ry={5.2} fill={COLORS.eye} opacity={0} />
            </g>
          </g>
        </g>
      </g>

    </svg>
  );
}

// Rounded 5-point star and 4-point sparkle centered on 0,0 (r≈20)
export const STAR_D =
  "M0 -20 C2 -20 3 -18 4 -16 L8 -7 L18 -6 C22 -5 23 -1 20 2 L13 9 L15 19 C16 23 12 25 9 23 L0 18 L-9 23 C-12 25 -16 23 -15 19 L-13 9 L-20 2 C-23 -1 -22 -5 -18 -6 L-8 -7 L-4 -16 C-3 -18 -2 -20 0 -20 Z";
export const SPARKLE_D = "M0 -20 C2 -6 6 -2 20 0 C6 2 2 6 0 20 C-2 6 -6 2 -20 0 C-6 -2 -2 -6 0 -20 Z";
