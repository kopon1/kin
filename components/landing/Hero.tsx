"use client";
import { openVideo } from "./VideoModal";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Play } from "lucide-react";
import { Kin } from "@/components/kin/Kin";
import {
  PillBuddy, HeartBuddy, CalendarBuddy, GlassBuddy, StarBuddy, Bee, PlateBuddy,
  Star, Sparkle, Dot, Backdrop, Flower, Petal, Trail, PALETTE,
} from "@/components/art/Companions";
import { PillLink } from "@/components/ui/Button";
import { WordReveal } from "./motion";
import { FlatIcon } from "@/components/art/FlatEmoji";

gsap.registerPlugin(useGSAP);


function Floaty({ depth = 1, children }: { depth?: number; children: React.ReactNode }) {
  return (
    <g className="floaty" data-depth={depth}>
      {children}
    </g>
  );
}

function LeftCluster() {
  return (
    <div className="relative h-[460px] w-[440px]">
      <svg viewBox="0 0 440 460" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <Floaty depth={0.4}><Backdrop x={205} y={250} size={150} fill="#F4EFE7" /></Floaty>
        <Floaty depth={0.3}><Backdrop x={70} y={360} size={56} fill="#F4EFE7" /></Floaty>
        <Floaty depth={1.2}><HeartBuddy x={360} y={170} s={1.05} r={8} /></Floaty>
        <Floaty depth={1.4}><PillBuddy x={70} y={180} s={1.1} r={-6} /></Floaty>
        <Floaty depth={0.9}><Star x={300} y={70} s={0.9} /></Floaty>
        <Floaty depth={1.6}><Sparkle x={150} y={60} s={0.7} fill={PALETTE.sky} /></Floaty>
        <Floaty depth={1.1}><Dot x={60} y={90} size={14} fill={PALETTE.green} /></Floaty>
        <Floaty depth={1.3}><Dot x={392} y={300} size={9} fill={PALETTE.orange} /></Floaty>
        <Floaty depth={0.8}><Flower x={360} y={400} s={0.9} petal={PALETTE.butter} center={PALETTE.orange} /></Floaty>
        <Floaty depth={1.5}><Star x={40} y={290} s={0.5} fill={PALETTE.orange} /></Floaty>
        <Floaty depth={1}><Sparkle x={250} y={420} s={0.55} fill={PALETTE.butter} /></Floaty>
        <Floaty depth={1.2}><Petal x={410} y={90} r={30} /></Floaty>
        <Floaty depth={0.7}><g transform="translate(120 20) scale(0.7)"><Trail className="hero-trail" /></g></Floaty>
      </svg>
      <div className="floaty-kin absolute top-[92px] left-[118px]" data-depth={0.6}>
        <Kin size={190} mood="happy" action="wave" followPointer onTap={() => {}} title="Kin waving hello" />
      </div>
    </div>
  );
}

function RightCluster() {
  return (
    <div className="relative h-[460px] w-[440px]">
      <svg viewBox="0 0 440 460" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <Floaty depth={0.4}><Backdrop x={230} y={230} size={140} fill="#F4EFE7" /></Floaty>
        <Floaty depth={0.3}><Backdrop x={380} y={110} size={48} fill="#F4EFE7" /></Floaty>
        <Floaty depth={1.3}><CalendarBuddy x={150} y={150} s={1.2} r={-8} /></Floaty>
        <Floaty depth={1.1}><GlassBuddy x={320} y={260} s={1.15} r={6} /></Floaty>
        <Floaty depth={1.5}><StarBuddy x={190} y={330} s={1.1} r={-10} /></Floaty>
        <Floaty depth={1.7}><Bee x={360} y={80} s={1.3} r={-8} /></Floaty>
        <Floaty depth={1}><PlateBuddy x={90} y={330} s={0.9} r={-4} /></Floaty>
        <Floaty depth={0.9}><Sparkle x={70} y={60} s={0.65} fill={PALETTE.butter} /></Floaty>
        <Floaty depth={1.2}><Dot x={250} y={60} size={12} fill={PALETTE.sky} /></Floaty>
        <Floaty depth={1.4}><Dot x={410} y={370} size={14} fill={PALETTE.green} /></Floaty>
        <Floaty depth={1.1}><Star x={30} y={210} s={0.6} fill={PALETTE.butter} /></Floaty>
        <Floaty depth={0.8}><Flower x={290} y={420} s={0.8} /></Floaty>
        <Floaty depth={1.6}><Sparkle x={420} y={200} s={0.5} fill={PALETTE.orange} /></Floaty>
        <Floaty depth={0.7}><g transform="translate(240 120) scale(0.55) rotate(15)"><Trail /></g></Floaty>
      </svg>
    </div>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const floaties = gsap.utils.toArray<HTMLElement>(".floaty, .floaty-kin");
      // entrance: pop in from the cluster centers
      gsap.from(".cluster", { opacity: 0, scale: 0.92, duration: 1.2, ease: "expo.out", stagger: 0.12, delay: 0.15 });
      if (reduced) return;
      gsap.from(".floaty", { scale: 0, transformOrigin: "50% 50%", duration: 0.9, ease: "back.out(1.8)", stagger: { each: 0.03, from: "random" }, delay: 0.35 });
      // gentle independent float
      floaties.forEach((el) => {
        const d = Number(el.dataset.depth ?? 1);
        gsap.to(el, {
          y: `+=${gsap.utils.random(5, 11) * (d > 0.5 ? 1 : 0.5)}`,
          rotation: el.classList.contains("floaty-kin") ? 0 : gsap.utils.random(-5, 5),
          transformOrigin: "50% 50%",
          duration: gsap.utils.random(2.2, 3.8),
          ease: "sine.inOut",
          yoyo: true,
          repeat: -1,
          delay: gsap.utils.random(0, 1.5),
        });
      });
      // pointer parallax on the cluster wrappers (separate layer so it doesn't fight the float)
      const layers = gsap.utils.toArray<HTMLElement>(".parallax");
      const onMove = (e: PointerEvent) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        layers.forEach((l) => {
          const k = Number(l.dataset.k ?? 1);
          gsap.to(l, { x: nx * 18 * k, y: ny * 12 * k, duration: 1.2, ease: "expo.out", overwrite: "auto" });
        });
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      // scroll parallax: clusters drift up slightly slower than the page
      const onScroll = () => {
        const y = window.scrollY;
        if (y > 900) return;
        gsap.set(".cluster", { y: -y * 0.12 });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("scroll", onScroll);
      };
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="relative overflow-hidden pt-6 pb-20 md:pt-10 md:pb-28">
      {/* side clusters on wide screens */}
      <div className="pointer-events-none absolute inset-0 hidden xl:block" aria-hidden={false}>
        <div className="cluster absolute top-[10px] left-[max(-80px,calc(50%-730px))]">
          <div className="parallax pointer-events-auto" data-k="1"><LeftCluster /></div>
        </div>
        <div className="cluster absolute top-[10px] right-[max(-80px,calc(50%-730px))]">
          <div className="parallax" data-k="-1"><RightCluster /></div>
        </div>
      </div>
      {/* compact cluster for small screens */}
      <div className="relative mx-auto flex h-[210px] max-w-[393px] items-end justify-center xl:hidden">
        <svg viewBox="0 0 360 210" className="absolute inset-0 h-full w-full" aria-hidden>
          <Backdrop x={180} y={120} size={92} fill="#F4EFE7" />
          <PillBuddy x={60} y={110} s={0.8} r={-8} />
          <HeartBuddy x={300} y={90} s={0.75} r={8} />
          <Star x={250} y={30} s={0.55} />
          <Sparkle x={100} y={30} s={0.5} fill={PALETTE.sky} />
          <Dot x={40} y={40} size={8} fill={PALETTE.green} />
          <Dot x={330} y={170} size={7} fill={PALETTE.orange} />
          <Bee x={300} y={180} s={0.9} />
        </svg>
        <div className="relative -mb-2"><Kin size={130} mood="happy" action="wave" title="Kin waving hello" /></div>
      </div>

      <div className="relative mx-auto max-w-[620px] px-6 text-center xl:pt-24">
        <WordReveal text="Your diabetes, remembered." className="text-hero mx-auto max-w-[560px] text-ink" />
        <p className="mx-auto mt-5 max-w-[470px] text-[16px] leading-[1.55] font-medium md:text-[18px] text-[#55534f]">
          Kin is a personal AI assistant for diabetes. It remembers your meds, meals and routines, reminds you at the right moments, and works offline.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <PillLink href="/app/" size="lg" icon={<span className="-ml-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/15"><FlatIcon name="water" size={18} /></span>}>
            Open Kin
          </PillLink>
          <PillLink href="#video" onClick={openVideo("main")} size="lg" variant="soft" icon={<Play size={17} fill="currentColor" />}>
            Watch the video
          </PillLink>
        </div>
        <p className="mt-5 text-[13px] text-ink-soft">Powered by Gemini Nano on your device, and Gemini in the cloud when it helps</p>
      </div>
    </section>
  );
}
