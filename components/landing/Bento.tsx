"use client";
import gsap from "gsap";
import { Check, Cloud, Cpu, Sparkles } from "lucide-react";
import { Reveal, useLoopInView } from "./motion";
import { FlatIcon } from "@/components/art/FlatEmoji";
import { KinMark } from "@/components/kin/KinMark";

function Card({ title, body, children, className = "" }: { title: string; body: string; children: React.ReactNode; className?: string }) {
  return (
    <article data-reveal className={"flex flex-col overflow-hidden rounded-[28px] bg-bg-soft " + className}>
      <div className="relative flex flex-1 items-center justify-center px-6 pt-6">{children}</div>
      <div className="px-6 pt-4 pb-6">
        <h3 className="text-[18px] font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-[15px] leading-[22px] text-ink-soft">{body}</p>
      </div>
    </article>
  );
}

/* 1. Remembers: memory chips appear under a message */
function RemembersDemo() {
  const ref = useLoopInView((root) => {
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });
    const msgs = root.querySelectorAll(".rm-msg");
    const chips = root.querySelectorAll(".rm-chip");
    tl.set([msgs, chips], { opacity: 0, y: 12, scale: 0.96 })
      .to(msgs[0], { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "expo.out" })
      .to([chips[0], chips[1]], { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(2)", stagger: 0.25 }, "+=0.35")
      .to(msgs[1], { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "expo.out" }, "+=0.6")
      .to([chips[2], chips[3]], { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(2)", stagger: 0.25 }, "+=0.35")
      .to([msgs, chips], { opacity: 0, y: -8, duration: 0.5, ease: "power2.in", stagger: 0.03 }, "+=2.2");
    return tl;
  });
  const chip = (t: string, kind: "r" | "l") => (
    <span className={"rm-chip inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-medium " + (kind === "r" ? "bg-[#f0eafd] text-purple-ink" : "bg-[#e6f6ec] text-green-ink")}>
      <Sparkles size={12} /> {kind === "r" ? "Remembered" : "Logged"}: {t}
    </span>
  );
  return (
    <div ref={ref} className="flex w-full max-w-[290px] flex-col items-end gap-2 py-4">
      <p className="rm-msg rounded-[18px] rounded-br-[6px] bg-btn px-3.5 py-2 text-[14px] text-white">I usually walk after dinner with Sam</p>
      <div className="flex flex-wrap justify-end gap-1.5">{chip("walks after dinner", "r")}{chip("Walk with Sam", "l")}</div>
      <p className="rm-msg mt-3 rounded-[18px] rounded-br-[6px] bg-btn px-3.5 py-2 text-[14px] text-white">Rice always spikes me. 198 after lunch</p>
      <div className="flex flex-wrap justify-end gap-1.5">{chip("rice spikes her numbers", "r")}{chip("Glucose 198 mg/dL", "l")}</div>
      <div className="mt-4 flex w-full items-start gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e5f2ff]"><KinMark size={16} /></span>
        <p className="rounded-[18px] rounded-bl-[6px] bg-white px-3.5 py-2 text-[14px] text-ink">Got it. I&apos;ll remember. 💙</p>
      </div>
    </div>
  );
}

/* 2. Private: "Saving on device" pill with progress ring → check */
function PrivateDemo() {
  const ref = useLoopInView((root) => {
    const ring = root.querySelector(".pv-ring")!;
    const check = root.querySelector(".pv-check")!;
    const a = root.querySelector(".pv-a")!;
    const b = root.querySelector(".pv-b")!;
    const halo = root.querySelector(".pv-halo")!;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.8 });
    tl.set(ring, { strokeDashoffset: 50.3, rotation: -90, transformOrigin: "50% 50%" })
      .set(check, { scale: 0, transformOrigin: "50% 50%" })
      .set(a, { opacity: 1, y: 0 })
      .set(b, { opacity: 0, y: 14 })
      .to(halo, { scale: 1.08, opacity: 0.0, duration: 1.2, ease: "sine.out", repeat: 1 }, 0)
      .to(ring, { strokeDashoffset: 0, rotation: 270, duration: 1.8, ease: "power1.inOut" }, 0)
      .to(ring, { opacity: 0, duration: 0.15 })
      .to(check, { scale: 1, duration: 0.45, ease: "back.out(3)" }, "<")
      .to(a, { opacity: 0, y: -14, duration: 0.35, ease: "power2.in" }, "<")
      .to(b, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out" }, "-=0.1")
      .to({}, { duration: 1.6 })
      .set(ring, { opacity: 1 });
    return tl;
  });
  return (
    <div ref={ref} className="relative flex h-[160px] items-center justify-center">
      <span className="pv-halo absolute h-[72px] w-[250px] rounded-full ring-[6px] ring-[#bfe9cf]" style={{ opacity: 0.9 }} aria-hidden />
      <div className="relative flex h-[58px] w-[232px] items-center gap-3 overflow-hidden rounded-full bg-[#1f8a4c] px-4 text-white ring-[4px] ring-[#e1f5e9]">
        <svg viewBox="0 0 20 20" width={26} height={26} aria-hidden>
          <circle cx={10} cy={10} r={8} fill="none" stroke="rgba(255,255,255,.35)" strokeWidth={2.6} />
          <circle className="pv-ring" cx={10} cy={10} r={8} fill="none" stroke="#fff" strokeWidth={2.6} strokeDasharray="50.3" strokeLinecap="round" />
          <g className="pv-check"><circle cx={10} cy={10} r={9} fill="#fff" /><path d="M6 10.2 L8.8 13 L14 7.6" stroke="#1f8a4c" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
        </svg>
        <span className="relative h-[26px] flex-1 font-display text-[19px] font-semibold">
          <span className="pv-a absolute inset-0 whitespace-nowrap">Saving on device</span>
          <span className="pv-b absolute inset-0 whitespace-nowrap">Saved on device</span>
        </span>
      </div>
    </div>
  );
}

/* 3. Reminds: Scheduled → Reminder sent → Taken */
function RemindsDemo() {
  const ref = useLoopInView((root) => {
    const rows = root.querySelectorAll(".rd-row");
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.4 });
    tl.set(root.querySelectorAll(".rd-dot"), { backgroundColor: "#fff", borderColor: "#e3e1dc" })
      .set(root.querySelectorAll(".rd-tick"), { scale: 0 })
      .set(root.querySelectorAll(".rd-label"), { color: "#9a9894" })
      .set(root.querySelectorAll(".rd-time"), { opacity: 0 })
      .set(root.querySelectorAll(".rd-line"), { scaleY: 0, transformOrigin: "top" });
    rows.forEach((r, i) => {
      tl.to(r.querySelector(".rd-dot"), { backgroundColor: "#4DACFF", borderColor: "#4DACFF", duration: 0.4 }, i === 0 ? 0.3 : "+=0.75")
        .to(r.querySelector(".rd-tick"), { scale: 1, duration: 0.35, ease: "back.out(3)" }, "<0.05")
        .to(r.querySelector(".rd-label"), { color: "#1563b0", duration: 0.3 }, "<")
        .to(r.querySelector(".rd-time"), { opacity: 1, duration: 0.3 }, "<");
      const line = r.querySelector(".rd-line");
      if (line) tl.to(line, { scaleY: 1, duration: 0.5, ease: "power2.inOut" }, ">-0.05");
    });
    tl.to({}, { duration: 2 });
    return tl;
  });
  const steps = [
    ["Scheduled", "8:00 AM"],
    ["Reminder sent", "8:00 AM"],
    ["Taken", "8:12 AM"],
  ];
  return (
    <div ref={ref} className="w-full max-w-[300px] self-start rounded-[20px] bg-white px-4 py-1.5 shadow-[0_0_24px_rgba(0,0,0,0.05)]">
      <p className="pt-2 pb-1 text-[12px] font-semibold text-ink-soft">Metformin 500 mg</p>
      {steps.map(([l, t], i) => (
        <div key={l} className={"rd-row relative flex items-center gap-3 py-2.5 " + (i < 2 ? "border-b border-line" : "")}>
          {i < 2 && <span className="rd-line absolute top-[28px] left-[8px] h-[calc(100%-8px)] w-[2px] bg-blue" aria-hidden />}
          <span className="rd-dot relative z-10 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2">
            <Check size={11} strokeWidth={4} className="rd-tick text-white" />
          </span>
          <span className="rd-label flex-1 text-[15px] font-medium">{l}</span>
          <span className="rd-time text-[13px] text-ink-soft">{t}</span>
        </div>
      ))}
    </div>
  );
}

/* 4. Offline: Cloud badge flips to On-device */
function OfflineDemo() {
  const ref = useLoopInView((root) => {
    const a = root.querySelector(".of-a")!;
    const b = root.querySelector(".of-b")!;
    const wifi = root.querySelector(".of-wifi")!;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
    tl.set(a, { rotateX: 0, opacity: 1 })
      .set(b, { rotateX: -90, opacity: 0 })
      .set(wifi, { opacity: 1 })
      .to(wifi, { opacity: 0.25, duration: 0.25, repeat: 3, yoyo: true }, 0.8)
      .to(a, { rotateX: 90, opacity: 0, duration: 0.35, ease: "power2.in" }, "+=0.2")
      .to(b, { rotateX: 0, opacity: 1, duration: 0.5, ease: "back.out(2)" })
      .to({}, { duration: 2 })
      .to(b, { rotateX: 90, opacity: 0, duration: 0.35, ease: "power2.in" })
      .to(a, { rotateX: 0, opacity: 1, duration: 0.5, ease: "back.out(2)" });
    return tl;
  });
  return (
    <div ref={ref} className="flex h-[160px] w-full max-w-[290px] items-center justify-between gap-3 rounded-[20px] bg-white px-5 shadow-[0_0_24px_rgba(0,0,0,0.05)] [perspective:400px]">
      <div>
        <p className="font-display text-[22px] font-semibold">Fast</p>
        <p className="text-[15px] whitespace-nowrap text-ink-soft">~ 0.4s on device</p>
      </div>
      <div className="relative h-[34px] w-[118px]">
        <span className="of-a absolute inset-0 flex items-center justify-center gap-1.5 rounded-full bg-[#e5f2ff] text-[14px] font-semibold text-blue-ink [backface-visibility:hidden]">
          <Cloud size={15} /> Cloud
        </span>
        <span className="of-b absolute inset-0 flex items-center justify-center gap-1.5 rounded-full bg-[#e6f6ec] text-[14px] font-semibold text-green-ink [backface-visibility:hidden]">
          <Cpu size={15} /> On-device
        </span>
        <span className="of-wifi absolute -top-5 right-1 text-[11px] font-medium text-ink-soft">signal lost</span>
      </div>
    </div>
  );
}

/* 5. Doctor-ready: report assembles line by line */
function ReportDemo() {
  const ref = useLoopInView((root) => {
    const lines = root.querySelectorAll(".rp-line");
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });
    tl.set(lines, { scaleX: 0, opacity: 0, transformOrigin: "left center" })
      .to(lines, { scaleX: 1, opacity: 1, duration: 0.55, ease: "expo.out", stagger: 0.16 })
      .to({}, { duration: 2 })
      .to(lines, { opacity: 0, duration: 0.4 });
    return tl;
  });
  const bar = (w: string, c = "#ECEAE6") => <span className="rp-line block h-[7px] rounded-full" style={{ width: w, background: c }} />;
  return (
    <div ref={ref} className="w-full max-w-[290px] space-y-2.5 rounded-[20px] bg-white p-4 shadow-[0_0_24px_rgba(0,0,0,0.05)]">
      <p className="rp-line text-[11px] font-semibold tracking-wide text-orange-ink uppercase">Glucose · 14 days</p>
      <div className="rp-line flex items-baseline gap-2"><span className="font-display text-[22px] font-semibold">78%</span><span className="text-[12px] text-ink-soft">in range · avg 145</span></div>
      {bar("92%")}
      {bar("70%")}
      <p className="rp-line pt-1 text-[11px] font-semibold tracking-wide text-orange-ink uppercase">Questions for Dr. Okafor</p>
      {bar("84%", "#FFE6A8")}
      {bar("58%", "#FFE6A8")}
    </div>
  );
}

/* 6. Friendly: carousel of flat icons in colored circles */
const CAROUSEL: { icon: Parameters<typeof FlatIcon>[0]["name"]; bg: string }[] = [
  { icon: "sun", bg: "#FFE7A8" }, { icon: "apple", bg: "#FFD9CB" }, { icon: "water", bg: "#D8EDFF" }, { icon: "walk", bg: "#DDF3E5" },
  { icon: "heart", bg: "#FFE0D3" }, { icon: "pill", bg: "#E8E0FB" }, { icon: "moon", bg: "#ECE6FD" }, { icon: "sprout", bg: "#DDF3E5" },
  { icon: "star", bg: "#FFF0C7" }, { icon: "tea", bg: "#F1EAE0" },
];
function FriendlyDemo() {
  const ref = useLoopInView((root) => {
    const track = root.querySelector(".fc-track") as HTMLElement;
    const items = gsap.utils.toArray<HTMLElement>(".fc-item", root);
    const icons = gsap.utils.toArray<HTMLElement>(".fc-icon", root);
    const step = 96;
    const n = CAROUSEL.length;
    const tl = gsap.timeline({ repeat: -1 });
    for (let i = 0; i < n; i++) {
      tl.to(track, { x: -(i + 1) * step, duration: 0.75, ease: "expo.out" }, i * 1.6)
        .to(items, { scale: (j: number) => (j === i + 3 ? 1.22 : 0.92), duration: 0.6, ease: "back.out(2.2)" }, i * 1.6)
        // the newly centered icon does a little hop + wiggle when it snaps in
        .fromTo(icons[(i + 3) % icons.length], { y: 0, rotate: 0 }, { keyframes: [{ y: -6, rotate: -8, duration: 0.16, ease: "power2.out" }, { y: 0, rotate: 0, duration: 0.5, ease: "elastic.out(1, 0.35)" }] }, i * 1.6 + 0.12);
    }
    tl.set(track, { x: 0 }).set(items, { scale: (j: number) => (j === 2 ? 1.22 : 0.92) });
    gsap.set(items, { scale: (j: number) => (j === 2 ? 1.22 : 0.92) });
    return tl;
  });
  const list = [...CAROUSEL, ...CAROUSEL];
  return (
    <div ref={ref} className="relative h-[140px] w-full overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div className="fc-track absolute top-1/2 left-[calc(50%-232px)] flex -translate-y-1/2 gap-4">
        {list.map((c, i) => (
          <span key={i} className="fc-item flex h-[80px] w-[80px] shrink-0 items-center justify-center rounded-full" style={{ background: c.bg }}>
            <span className="fc-icon inline-flex">
              <FlatIcon name={c.icon} size={46} />
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Bento() {
  return (
    <section id="features" className="mx-auto max-w-[1080px] scroll-mt-10 px-6 pt-10 pb-24 md:pb-32">
      <Reveal>
        <h2 data-reveal className="text-h2 text-center text-[#121212]">Diabetes care in a whole new way.</h2>
      </Reveal>
      <Reveal className="mt-12 grid gap-6 md:mt-14 md:grid-cols-3 md:gap-8" stagger={0.09}>
        <Card className="md:row-span-2" title="Remembers" body="Tell Kin once. It keeps your routines, foods and meds in mind, for good.">
          <RemembersDemo />
        </Card>
        <Card title="Private" body="Your readings and history live on your device, and Kin thinks there too.">
          <PrivateDemo />
        </Card>
        <Card title="Reminds" body="Nudges at the right moment, and stays quiet once you've logged it.">
          <RemindsDemo />
        </Card>
        <Card title="Offline" body="No signal? Kin keeps working with Gemini Nano on your device.">
          <OfflineDemo />
        </Card>
        <Card title="Doctor-ready" body="Readings, time in range and missed doses on one page, ready for your next visit.">
          <ReportDemo />
        </Card>
        <Card className="md:col-span-3" title="Friendly" body="Living with diabetes feels less like a chore and more like a friend who checks in.">
          <FriendlyDemo />
        </Card>
      </Reveal>
    </section>
  );
}
