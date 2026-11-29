/* In-app notification centre: every reminder and nudge Kin fired, with one-tap actions.
 * Browser notifications are optional extras (Settings); this list is always here. */
import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { Bell, CalendarDays, Droplets, HeartPulse, Pill, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { useNow } from "@/lib/hooks";
import { DAY, fmtTime, relDay, startOfDay } from "@/lib/time";
import { doseSlotsFor } from "@/lib/stats";
import type { Nudge } from "@/lib/types";
import { addWater, markDose } from "./actions";
import type { Nav } from "./nav";
import { cn } from "@/lib/cn";

const ICON: Record<string, { el: React.ReactNode; tone: string }> = {
  med: { el: <Pill size={15} />, tone: "bg-orange" },
  water: { el: <Droplets size={15} />, tone: "bg-blue" },
  checkin: { el: <HeartPulse size={15} />, tone: "bg-green" },
  appointment: { el: <CalendarDays size={15} />, tone: "bg-purple-ink" },
};

export function NotificationBell({ nav }: { nav: Nav }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const items = useLiveQuery(() => db.nudges.where("firedAt").above(Date.now() - 3 * DAY).reverse().sortBy("firedAt"), [], [] as Nudge[]);
  const unread = items.filter((n) => !n.read).length;
  const now = useNow();
  const today = startOfDay(now);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    // opening the list marks everything as seen (after a beat, so the dots are visible first)
    const t = setTimeout(() => db.nudges.where("firedAt").above(Date.now() - 3 * DAY).modify({ read: true }), 1500);
    return () => {
      clearTimeout(t);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const act = async (n: Nudge) => {
    setOpen(false);
    if (n.kind === "med") {
      const meds = await db.meds.filter((m) => m.active).toArray();
      const logs = await db.logs.where("at").above(now - DAY).toArray();
      const slot = doseSlotsFor(now, meds, logs).find((s) => s.med.id === n.medId && (s.status === "due" || s.status === "missed"));
      if (slot) await markDose(slot);
      else nav.setTab("meds");
    } else if (n.kind === "water") await addWater(250);
    else if (n.kind === "checkin") nav.open({ name: "checkin" });
    else if (n.kind === "appointment") nav.setTab("calendar");
  };
  // actions only make sense for today's reminders (yesterday's dose can't be "marked taken" now)
  const actLabel = (n: Nudge) =>
    n.firedAt < today && n.kind !== "appointment" ? null : n.kind === "med" ? "Mark taken" : n.kind === "water" ? "+ Glass" : n.kind === "checkin" ? "Check in" : n.kind === "appointment" ? "Open" : null;


  return (
    <div ref={ref} className="relative">
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={() => setOpen((o) => !o)}
        className={cn("relative flex h-11 w-11 items-center justify-center rounded-full transition-colors", open ? "bg-btn text-white" : "bg-btn-soft text-ink")}
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        aria-expanded={open}
      >
        <motion.span key={unread} animate={unread ? { rotate: [0, -14, 12, -8, 5, 0] } : {}} transition={{ duration: 0.6 }} style={{ transformOrigin: "50% 10%" }}>
          <Bell size={19} />
        </motion.span>
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", damping: 14, stiffness: 400 }}
              className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange px-1 text-[11px] font-bold text-white ring-2 ring-white"
            >
              {unread > 9 ? "9+" : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Notifications"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: "spring", damping: 28, stiffness: 420 }}
            style={{ transformOrigin: "top right" }}
            className="absolute top-[calc(100%+10px)] -right-[52px] z-40 flex max-h-[min(520px,70vh)] w-[340px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_16px_44px_-14px_rgba(0,0,0,0.3)]"
          >
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <p className="font-display text-[17px] font-semibold">Notifications</p>
              <span className="text-[12px] text-ink-soft">Last 3 days</span>
            </div>
            {items.length === 0 ? (
              <div className="flex flex-col items-center px-6 pt-4 pb-8 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bg-soft text-ink-soft"><Sparkles size={20} /></span>
                <p className="mt-3 text-[14.5px] font-medium">All quiet</p>
                <p className="mt-1 text-[13px] text-ink-soft">Dose, water, check-in and visit reminders show up here.</p>
              </div>
            ) : (
              <ul className="flex-1 overflow-y-auto px-2 pb-2">
                {items.map((n, i) => {
                  const ic = ICON[n.kind] ?? { el: <Bell size={15} />, tone: "bg-ink-soft" };
                  const label = actLabel(n);
                  const showDay = i === 0 || (items[i - 1].firedAt >= today) !== (n.firedAt >= today);
                  return (
                    <li key={n.id}>
                      {showDay && <p className="px-2 pt-2 pb-1 text-[11.5px] font-semibold tracking-wide text-ink-soft uppercase">{n.firedAt >= today ? "Today" : "Earlier"}</p>}
                      <motion.div
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: Math.min(i, 8) * 0.03 }}
                        className={cn("flex items-start gap-3 rounded-[14px] px-2 py-2.5", !n.read && "bg-[#f2f8ff]")}
                      >
                        <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white", ic.tone)}>{ic.el}</span>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 text-[14px] font-medium">
                            <span className="truncate">{n.title.replace(/\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]+/gu, "")}</span>
                            {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-blue" />}
                          </p>
                          {n.body && <p className="text-[12.5px] leading-snug text-ink-soft">{n.body}</p>}
                          <p className="mt-0.5 text-[11.5px] text-ink-soft">{relDay(n.firedAt)} · {fmtTime(n.firedAt)}</p>
                        </div>
                        {label && (
                          <button onClick={() => act(n)} className="press mt-0.5 h-8 shrink-0 rounded-full bg-btn-soft px-3 text-[12.5px] font-semibold">{label}</button>
                        )}
                      </motion.div>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
