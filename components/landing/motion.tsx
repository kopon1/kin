"use client";
import { useEffect, useRef, type ReactNode, type ElementType } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export const EXPO = "expo.out"; // ≈ cubic-bezier(0.19, 1, 0.22, 1), Family's reveal curve

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fade + rise when scrolled into view. Children with [data-reveal] are staggered. */
export function Reveal({
  children,
  as: Tag = "div",
  className,
  stagger = 0.08,
  y = 28,
  delay = 0,
  id,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  stagger?: number;
  y?: number;
  delay?: number;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = ref.current!;
      const items = el.querySelectorAll("[data-reveal]");
      const targets = items.length ? items : [el];
      if (reduced()) return;
      gsap.set(targets, { opacity: 0, y });
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            gsap.to(targets, { opacity: 1, y: 0, duration: 1, ease: EXPO, stagger, delay });
            io.disconnect();
          }
        },
        { rootMargin: "0px 0px -12% 0px" },
      );
      io.observe(el);
      return () => io.disconnect();
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} className={className} id={id}>
      {children}
    </Tag>
  );
}

/** Family-style headline: each word rises from a mask with a slight 3D tilt, staggered ~90ms. */
export function WordReveal({ text, className, delay = 0.25, as: Tag = "h1" }: { text: string; className?: string; delay?: number; as?: ElementType }) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (reduced()) return;
      const words = ref.current!.querySelectorAll(".w-in");
      gsap.fromTo(
        words,
        { yPercent: 100, rotateX: -45, opacity: 0 },
        { yPercent: 0, rotateX: 0, opacity: 1, duration: 0.95, ease: EXPO, stagger: 0.09, delay },
      );
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom [perspective:600px]">
          <span className="w-in inline-block origin-bottom will-change-transform">{w}</span>
          {i < text.split(" ").length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}

/** Runs a looping GSAP timeline only while the element is on screen. */
export function useLoopInView(build: (root: HTMLElement) => gsap.core.Timeline | void, deps: unknown[] = []) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let tl: gsap.core.Timeline | void;
    const ctx = gsap.context(() => {
      tl = build(el);
      if (tl) tl.pause();
    }, el);
    const io = new IntersectionObserver(([e]) => {
      if (!tl) return;
      if (e.isIntersecting && !reduced()) tl.play();
      else tl.pause();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
