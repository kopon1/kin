/* The "+" menu next to the chat box: quick actions plus read-aloud settings. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Brain, Camera, CalendarCheck, FileText, HeartPulse, Plus, SquarePen, PenLine } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Nav } from "./nav";


export function ChatMenu({
  nav, onNewChat, canNewChat, onLog, onScan, onAsk, disabled,
}: {
  nav: Nav;
  onNewChat: () => void;
  canNewChat: boolean;
  onLog: () => void;
  onScan: () => void;
  onAsk: (q: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);


  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  const item = "flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left text-[15px] text-ink transition-colors hover:bg-bg-soft disabled:opacity-40 disabled:hover:bg-transparent";
  const icon = "shrink-0 text-ink-soft";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        aria-label="More actions"
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn("press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-btn-soft text-ink transition-transform disabled:opacity-40", open && "rotate-45")}
      >
        <Plus size={21} strokeWidth={2} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ type: "spring", damping: 30, stiffness: 420 }}
            style={{ transformOrigin: "bottom left" }}
            className="absolute bottom-[calc(100%+10px)] left-0 z-40 w-[300px] rounded-[22px] border border-line bg-white p-2 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.25)]"
          >
            <button role="menuitem" className={item} onClick={run(onNewChat)} disabled={!canNewChat}>
              <SquarePen size={18} className={icon} /> New chat
            </button>
            <div className="my-1.5 h-px bg-line" />
            <button role="menuitem" className={item} onClick={run(onScan)}>
              <Camera size={18} className={icon} /> Scan a label, meter or meal
            </button>
            <button role="menuitem" className={item} onClick={run(onLog)}>
              <PenLine size={18} className={icon} /> Log a reading, meal or dose
            </button>
            <button role="menuitem" className={item} onClick={run(() => nav.open({ name: "checkin" }))}>
              <HeartPulse size={18} className={icon} /> Daily check-in
            </button>
            <button role="menuitem" className={item} onClick={run(() => onAsk("Help me prepare for my next appointment. What should I ask?"))}>
              <CalendarCheck size={18} className={icon} /> Prep for my next visit
            </button>
            <button role="menuitem" className={item} onClick={run(() => nav.open({ name: "summary" }))}>
              <FileText size={18} className={icon} /> Doctor summary
            </button>
            <button role="menuitem" className={item} onClick={run(() => nav.open({ name: "memory" }))}>
              <Brain size={18} className={icon} /> What Kin remembers
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
