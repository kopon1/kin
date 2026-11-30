/* Avatar on Home: opens a small menu (profile, memory, tour, Kin's world) instead of jumping
 * straight to settings. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Brain, ChevronRight, Map, Settings, Sparkles, UserRound } from "lucide-react";
import type { Profile } from "@/lib/types";
import { DemoAvatar, hasDemoFace, InitialAvatar } from "@/components/art/Avatar";
import { startTour } from "./Tour";
import { DEMOS, seedDemo } from "@/lib/demo";
import type { Nav } from "./nav";

export function AvatarMenu({ profile, nav }: { profile: Profile | null | undefined; nav: Nav }) {
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const first = profile?.name?.split(" ")[0] || "You";

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const go = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  const items = [
    { icon: <UserRound size={17} />, label: "Edit profile", sub: "Name, units, targets", on: () => { sessionStorage.setItem("kin-edit-profile", "1"); nav.setTab("you"); } },
    { icon: <Settings size={17} />, label: "Settings", sub: "AI mode, reminders, data", on: () => nav.setTab("you") },
    { icon: <Brain size={17} />, label: "What Kin remembers", sub: "See, edit, delete", on: () => nav.open({ name: "memory" }) },
    { icon: <Map size={17} />, label: "Kin's world", sub: "Your day as a little place", on: () => window.dispatchEvent(new Event("kin:view-world")) },
    { icon: <Sparkles size={17} />, label: "Replay the tour", sub: "Kin shows you around", on: () => startTour() },
  ];

  return (
    <div ref={ref} className="relative">
      <motion.button
        onClick={() => setOpen((o) => !o)}
        aria-label="Profile menu"
        aria-expanded={open}
        aria-haspopup="menu"
        whileTap={{ scale: 0.92 }}
        className="relative block rounded-full"
      >
        <motion.span className="block rounded-full" animate={{ boxShadow: open ? "0 0 0 4px rgba(77,172,255,0.35)" : "0 0 0 0px rgba(77,172,255,0)" }} transition={{ duration: 0.2 }}>
          {profile?.isDemo && hasDemoFace(profile.name) ? <DemoAvatar name={profile.name} size={44} /> : <InitialAvatar name={first} size={44} />}
        </motion.span>
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: "spring", damping: 28, stiffness: 420 }}
            style={{ transformOrigin: "top right" }}
            className="absolute top-[calc(100%+10px)] right-0 z-40 w-[290px] rounded-[22px] border border-line bg-white p-2 shadow-[0_16px_44px_-14px_rgba(0,0,0,0.3)]"
          >
            <div className="flex items-center gap-3 px-3 pt-2 pb-3">
              {profile?.isDemo && hasDemoFace(profile.name) ? <DemoAvatar name={profile.name} size={48} /> : <InitialAvatar name={first} size={48} />}
              <div className="min-w-0">
                <p className="truncate font-display text-[17px] font-semibold">{profile?.name ?? "You"}</p>
                <p className="text-[12.5px] text-ink-soft">
                  {`${(profile?.diabetesType ?? "").replace("type", "Type ")} · ${profile?.units === "mmol" ? "mmol/L" : "mg/dL"}`}
                </p>
              </div>
            </div>
            <div className="h-px bg-line" />
            <div className="pt-1.5">
              {items.map((it, i) => (
                <motion.button
                  key={it.label}
                  role="menuitem"
                  onClick={go(it.on)}
                  initial={{ opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.03 * i, duration: 0.25 }}
                  className="group flex w-full items-center gap-3 rounded-[14px] px-3 py-2 text-left transition-colors hover:bg-bg-soft"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bg-soft text-ink-soft transition-colors group-hover:bg-white">{it.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-medium">{it.label}</span>
                    <span className="block text-[12px] text-ink-soft">{it.sub}</span>
                  </span>
                  <ChevronRight size={16} className="text-ink-soft opacity-0 transition-opacity group-hover:opacity-100" />
                </motion.button>
              ))}
            </div>
            {profile?.isDemo && (
              <div className="mt-1 border-t border-line px-3 pt-3 pb-2">
                <p className="text-[12px] font-medium text-ink-soft">Try another sample patient</p>
                <div className="mt-2 flex gap-1.5">
                  {DEMOS.map((d) => (
                    <button
                      key={d.id}
                      disabled={switching}
                      onClick={async () => {
                        if (d.name === profile.name) return;
                        setSwitching(true);
                        await seedDemo(d.id);
                        setSwitching(false);
                        setOpen(false);
                      }}
                      title={d.blurb}
                      className={`press flex-1 rounded-full px-2 py-1.5 text-[12.5px] font-medium transition-colors disabled:opacity-50 ${d.name === profile.name ? "bg-btn text-white" : "bg-bg-soft hover:bg-btn-soft"}`}
                    >
                      {d.name}
                      <span className={`block text-[10.5px] font-normal ${d.name === profile.name ? "text-white/70" : "text-ink-soft"}`}>{d.tag}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
