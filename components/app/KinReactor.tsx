/* When something happens and no listening Kin is on screen, a small Kin pops up in the corner,
 * plays the reaction and says one line, then ducks away. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Kin } from "@/components/kin/Kin";
import type { KinReactDetail } from "@/lib/kinBus";

function kinVisible() {
  const vh = window.innerHeight, vw = window.innerWidth;
  return [...document.querySelectorAll("[data-kin-listen]")].some((el) => {
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw)) return false;
    // not covered by an overlay page: the topmost element at Kin's center must be Kin himself
    const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2));
    const y = Math.min(vh - 1, Math.max(0, r.top + r.height * 0.3));
    const top = document.elementFromPoint(x, y);
    return !!top && el.contains(top);
  });
}

export function KinReactor({ className }: { className?: string }) {
  const [shown, setShown] = useState<(KinReactDetail & { key: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<KinReactDetail>).detail;
      if (kinVisible()) return;
      clearTimeout(timer.current);
      setShown({ ...d, key: Date.now() });
      timer.current = setTimeout(() => setShown(null), d.kind === "celebrate" ? 2600 : 2000);
    };
    window.addEventListener("kin:react", on);
    return () => window.removeEventListener("kin:react", on);
  }, []);

  return (
    <div className={className} aria-live="polite">
      <AnimatePresence>
        {shown && (
          <motion.div
            key="reactor"
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 120, opacity: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 300 }}
            className="pointer-events-none flex items-end gap-1"
          >
            {shown.text && (
              <motion.span
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", damping: 18, stiffness: 380, delay: 0.12 }}
                style={{ transformOrigin: "100% 100%" }}
                className="mb-10 max-w-[200px] rounded-[18px] rounded-br-[6px] bg-white px-3.5 py-2 text-[14px] font-semibold text-ink shadow-[0_8px_24px_-10px_rgba(0,0,0,0.3)] ring-1 ring-line"
              >
                {shown.text}
              </motion.span>
            )}
            <Kin size={84} react={{ kind: shown.kind, key: shown.key }} mood={shown.kind === "sad" ? "concerned" : "idle"} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
