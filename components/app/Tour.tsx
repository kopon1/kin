/* First-run guided tour: dims the app, spotlights one thing at a time and Kin explains it.
 * Targets are elements with data-tour="…". Starts once after onboarding (or the demo) and can be
 * replayed from You → Replay the tour (window event "kin:tour").
 */
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Kin } from "@/components/kin/Kin";
import { kinReact } from "@/lib/kinBus";
import { cn } from "@/lib/cn";

export const TOUR_KEY = "kin-tour-done";
export const startTour = () => window.dispatchEvent(new Event("kin:tour"));

type Step = { target: string; title: string; body: string };
const STEPS: Step[] = [
  { target: "kin", title: "Hi, I'm Kin", body: "I'm your diabetes companion. Tap me any time, I react to what you do." },
  { target: "briefing", title: "I speak first", body: "Every morning I write you a short briefing from your own data: next dose, patterns, visits." },
  { target: "glucose", title: "Your glucose at a glance", body: "Latest reading and time in range for the week. Tap for the full history and chart." },
  { target: "meds", title: "Tap when you take a dose", body: "Doses fill in as you take them. I remind you, and skip the reminder if you already logged it." },
  { target: "water", title: "Water in one tap", body: "Use + and − here. Hit your goal and I'll celebrate with you." },
  { target: "actions", title: "Log, check in, ask", body: "Quick ways to log anything, do a 30-second check-in, chat with me or make a doctor summary." },
  { target: "view-toggle", title: "Visit my world", body: "Switch to Kin's world to see your whole day as a little place. Every friend there is one part of your health." },
];

type Rect = { top: number; left: number; width: number; height: number };

export function Tour() {
  const [i, setI] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [vw, setVw] = useState(0);
  const [vh, setVh] = useState(0);

  const steps = STEPS;
  const close = useCallback((done = true) => {
    setI(null);
    if (done) {
      try {
        localStorage.setItem(TOUR_KEY, "1");
      } catch {}
    }
  }, []);

  // start: first time after the intro is gone, or on request
  useEffect(() => {
    const begin = () => setI(0);
    window.addEventListener("kin:tour", begin);
    let seen = true;
    try {
      seen = localStorage.getItem(TOUR_KEY) === "1";
    } catch {}
    let t: ReturnType<typeof setInterval> | undefined;
    if (!seen) {
      t = setInterval(() => {
        if (!document.querySelector(".i-stage") && document.querySelector('[data-tour="view-toggle"]')) {
          clearInterval(t);
          setTimeout(startTour, 900); // also switches Home to the dashboard view
        }
      }, 300);
    }
    return () => {
      window.removeEventListener("kin:tour", begin);
      clearInterval(t);
    };
  }, []);

  const next = () => {
    if (i == null) return;
    if (i < steps.length - 1) setI(i + 1);
    else {
      close();
      setTimeout(() => kinReact("celebrate", "You're all set!"), 250);
    }
  };

  // follow the target (scroll, resize, layout changes)
  useLayoutEffect(() => {
    if (i == null) return;
    const el = document.querySelector<HTMLElement>(`[data-tour="${steps[i].target}"]`);
    if (!el) {
      // target not on screen (e.g. a hidden card): skip this step on the next frame
      const t = requestAnimationFrame(() => (i < steps.length - 1 ? setI(i + 1) : close()));
      return () => cancelAnimationFrame(t);
    }
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    let raf = 0;
    const tick = () => {
      const r = el.getBoundingClientRect();
      setRect((p) => (p && Math.abs(p.top - r.top) < 0.5 && Math.abs(p.left - r.left) < 0.5 && Math.abs(p.width - r.width) < 0.5 && Math.abs(p.height - r.height) < 0.5 ? p : { top: r.top, left: r.left, width: r.width, height: r.height }));
      setVw(window.innerWidth);
      setVh(window.innerHeight);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [i, steps, close]);

  useEffect(() => {
    if (i == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight" || e.key === "Enter") next();
      if (e.key === "ArrowLeft") setI((x) => (x ? x - 1 : x));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });



  if (typeof document === "undefined") return null;
  const last = i === steps.length - 1;
  const PAD = 10;
  const hole = rect && { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 };
  const CARD_W = Math.min(340, vw - 24);
  const below = hole ? hole.top + hole.height + 230 < vh || hole.top < 240 : true;
  const cardTop = hole ? (below ? Math.min(vh - 220, hole.top + hole.height + 14) : Math.max(12, hole.top - 14 - 190)) : vh / 2;
  const cardLeft = hole ? Math.min(vw - CARD_W - 12, Math.max(12, hole.left + hole.width / 2 - CARD_W / 2)) : 12;
  const arrowX = hole ? Math.min(CARD_W - 28, Math.max(28, hole.left + hole.width / 2 - cardLeft)) : CARD_W / 2;

  return createPortal(
    <AnimatePresence>
      {i != null && hole && (
        <motion.div key="tour" className="fixed inset-0 z-[90]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} role="dialog" aria-modal="true" aria-label="Tour">
          {/* spotlight: a rounded hole whose huge shadow dims everything else */}
          <motion.div
            className="pointer-events-none absolute rounded-[26px] shadow-[0_0_0_200vmax_rgba(17,17,17,0.55)]"
            initial={false}
            animate={hole}
            transition={{ type: "spring", damping: 30, stiffness: 260 }}
          >
            <span className="absolute inset-0 animate-[tour-ring_1.8s_ease-out_infinite] rounded-[26px] ring-2 ring-white/80" />
          </motion.div>
          {/* clicks outside the card are swallowed (no accidental taps), except on the target itself */}
          <div className="absolute inset-0" onClick={() => next()} />

          <motion.div
            key={i}
            className="absolute rounded-[24px] bg-white p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.5)]"
            style={{ width: CARD_W }}
            initial={{ opacity: 0, y: below ? 10 : -10, scale: 0.96, top: cardTop, left: cardLeft }}
            animate={{ opacity: 1, y: 0, scale: 1, top: cardTop, left: cardLeft }}
            transition={{ type: "spring", damping: 26, stiffness: 340 }}
          >
            {/* arrow pointing at the target */}
            <span className={cn("absolute h-4 w-4 rotate-45 bg-white", below ? "-top-2" : "-bottom-2")} style={{ left: arrowX - 8 }} />
            <div className="relative flex gap-3">
              <div className="-mt-1 -ml-1 shrink-0">
                <Kin size={52} mood={i === steps.length - 1 ? "happy" : "idle"} action={i === 0 ? "wave" : undefined} />
              </div>
              <div className="min-w-0">
                <p className="font-display text-[17px] font-semibold tracking-[-0.01em]">{steps[i].title}</p>
                <p className="mt-1 text-[14.5px] leading-[1.45] text-ink-body">{steps[i].body}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <div className="flex min-w-0 flex-1 gap-1.5" aria-label={`Step ${i + 1} of ${steps.length}`}>
                {steps.map((_, k) => (
                  <motion.span key={k} className={cn("h-1.5 rounded-full", k === i ? "bg-btn" : "bg-line")} animate={{ width: k === i ? 18 : 6 }} />
                ))}
              </div>
              {last ? (
                <>
                  <button onClick={() => { close(); setTimeout(() => kinReact("celebrate", "You're all set!"), 250); }} className="press h-9 shrink-0 rounded-full bg-btn-soft px-3.5 text-[13.5px] font-semibold whitespace-nowrap">Done</button>
                  <button
                    onClick={() => {
                      close();
                      window.dispatchEvent(new Event("kin:view-world"));
                      setTimeout(() => kinReact("celebrate", "Welcome to my world!"), 450);
                    }}
                    className="press h-9 shrink-0 rounded-full bg-btn px-4 text-[13.5px] font-semibold whitespace-nowrap text-white"
                  >
                    Visit my world
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => close()} className="press h-9 shrink-0 rounded-full px-3 text-[13.5px] font-medium whitespace-nowrap text-ink-soft">Skip</button>
                  {i > 0 && <button onClick={() => setI(i - 1)} className="press h-9 shrink-0 rounded-full bg-btn-soft px-3.5 text-[13.5px] font-semibold whitespace-nowrap">Back</button>}
                  <button onClick={next} className="press h-9 shrink-0 rounded-full bg-btn px-4 text-[13.5px] font-semibold whitespace-nowrap text-white">Next</button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
