"use client";
import { useEffect, useState } from "react";
import gsap from "gsap";
import { Kin, type KinMood, type KinAction } from "@/components/kin/Kin";
import {
  PillBuddy, HeartBuddy, CalendarBuddy, GlassBuddy, StarBuddy, Bee, PlateBuddy,
  Star, Sparkle, Dot, Backdrop, Flower, Petal, Trail, Standalone, PALETTE,
} from "@/components/art/Companions";
import { KinLogo } from "@/components/kin/KinMark";
import { cn } from "@/lib/cn";

const moods: KinMood[] = ["idle", "happy", "concerned", "sleepy", "thinking", "celebrate"];
const actions: { a: KinAction; label: string }[] = [
  { a: "wave", label: "wave" },
  { a: "walk", label: "walk" },
];

export default function MascotPage() {
  const [speed, setSpeed] = useState(1);
  const [dark, setDark] = useState(false);
  const [taps, setTaps] = useState(0);
  useEffect(() => {
    gsap.globalTimeline.timeScale(speed);
    return () => {
      gsap.globalTimeline.timeScale(1);
    };
  }, [speed]);

  const tile = cn("flex flex-col items-center gap-3 rounded-[28px] p-6", dark ? "bg-[#1d1d1c]" : "bg-bg-soft");
  const label = cn("text-[14px] font-medium", dark ? "text-white/80" : "text-ink-soft");

  return (
    <main className={cn("min-h-screen transition-colors", dark ? "bg-[#111]" : "bg-white")}>
      <div className="mx-auto max-w-[1080px] px-6 py-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <KinLogo className={dark ? "[&>span]:text-white" : ""} />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Playback speed">
            {[1, 0.5, 0.3].map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                aria-pressed={speed === s}
                className={cn("press h-9 rounded-full px-4 text-[14px] font-medium", speed === s ? "bg-btn text-white ring-1 ring-white/20" : "bg-btn-soft text-ink")}
              >
                {s}x
              </button>
            ))}
            <button onClick={() => setDark((d) => !d)} className="press h-9 rounded-full bg-btn-soft px-4 text-[14px] font-medium text-ink">
              {dark ? "Light" : "Dark"} background
            </button>
          </div>
        </div>
        <h1 className={cn("text-hero mt-10", dark && "text-white")}>Meet Kin.</h1>
        <p className={cn("text-body mt-3 max-w-xl", dark ? "text-white/70" : "text-ink-soft")}>
          A soft droplet with noodle limbs. Kin is the assistant, so every reply, reminder and briefing comes from this little face.
          Move your pointer: Kin looks at it. Tap the big one.
        </p>

        <div className="mt-10 grid place-items-center rounded-[28px] py-6">
          <Kin size={220} mood="idle" action="wave" followPointer onTap={() => setTaps((t) => t + 1)} />
          <p className={label} aria-live="polite">{taps ? `Tapped ${taps}×` : "idle + wave + followPointer"}</p>
        </div>

        <h2 className={cn("text-h3 mt-12 mb-5", dark && "text-white")}>Moods</h2>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
          {moods.map((m) => (
            <div key={m} className={tile}>
              <Kin size={150} mood={m} followPointer onTap={() => {}} />
              <span className={label}>{m}</span>
            </div>
          ))}
        </div>

        <h2 className={cn("text-h3 mt-12 mb-5", dark && "text-white")}>Actions</h2>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
          {actions.map(({ a, label: l }) => (
            <div key={l} className={tile}>
              <Kin size={150} action={a} mood={a === "walk" ? "happy" : "idle"} />
              <span className={label}>{l}</span>
            </div>
          ))}
          <div className={tile}>
            <div className="relative h-[190px] w-full overflow-hidden">
              <div className="absolute inset-x-0 bottom-0 flex justify-center">
                <Kin size={150} action="peek" peekRepeat />
              </div>
              <div className={cn("absolute inset-x-2 bottom-0 h-[70px] rounded-t-[20px]", dark ? "bg-[#2a2a29]" : "bg-white ring-1 ring-line")} />
            </div>
            <span className={label}>peek (clipped by the card edge)</span>
          </div>
        </div>

        <h2 className={cn("text-h3 mt-12 mb-5", dark && "text-white")}>Friends</h2>
        <div className="grid grid-cols-3 gap-5 sm:grid-cols-4 md:grid-cols-7">
          {[
            ["pill", <PillBuddy key="p" s={1} />],
            ["heart", <HeartBuddy key="h" />],
            ["calendar", <CalendarBuddy key="c" />],
            ["water", <GlassBuddy key="g" />],
            ["star", <StarBuddy key="s" />],
            ["bee", <Bee key="b" s={1.4} />],
            ["meal", <PlateBuddy key="m" />],
          ].map(([n, el]) => (
            <div key={n as string} className={tile}>
              <Standalone size={88}>{el}</Standalone>
              <span className={label}>{n as string}</span>
            </div>
          ))}
        </div>

        <h2 className={cn("text-h3 mt-12 mb-5", dark && "text-white")}>Confetti</h2>
        <div className={tile}>
          <svg viewBox="0 0 640 160" className="w-full max-w-[640px]" aria-hidden>
            <Backdrop x={90} y={80} size={60} />
            <Star x={60} y={60} s={0.9} />
            <Sparkle x={130} y={110} s={0.7} fill={PALETTE.sky} />
            <Dot x={170} y={50} fill={PALETTE.green} />
            <Flower x={230} y={90} s={0.9} />
            <Petal x={290} y={60} r={30} />
            <Dot x={310} y={115} size={9} fill={PALETTE.orange} />
            <g transform="translate(350 70) scale(0.9)"><Trail /></g>
            <Star x={600} y={110} s={0.6} fill={PALETTE.orange} />
          </svg>
        </div>
        <p className={cn("text-small mt-10", dark ? "text-white/60" : "text-ink-soft")}>
          prefers-reduced-motion keeps blinks and moods, and drops hops, walks and confetti.
        </p>
      </div>
    </main>
  );
}
