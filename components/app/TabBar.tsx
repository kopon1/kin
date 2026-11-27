import { CalendarDays, House, Pill, UserRound } from "lucide-react";
import { KinMark } from "@/components/kin/KinMark";
import { cn } from "@/lib/cn";

export type Tab = "home" | "calendar" | "chat" | "meds" | "you";

const items: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "home", label: "Home", icon: <House size={22} /> },
  { id: "calendar", label: "Calendar", icon: <CalendarDays size={22} /> },
  { id: "chat", label: "Kin", icon: null },
  { id: "meds", label: "Meds", icon: <Pill size={22} /> },
  { id: "you", label: "You", icon: <UserRound size={22} /> },
];

export function TabBar({ active, onChange, className }: { active: Tab; onChange: (t: Tab) => void; className?: string }) {
  return (
    <nav
      aria-label="Main"
      className={cn("no-print relative z-30 grid grid-cols-5 items-end border-t border-line bg-white/95 px-2 pt-1.5 pb-[max(10px,env(safe-area-inset-bottom))] backdrop-blur", className)}
    >
      {items.map((it) =>
        it.id === "chat" ? (
          <button
            key={it.id}
            onClick={() => onChange(it.id)}
            aria-current={active === it.id ? "page" : undefined}
            className="press -mt-7 flex flex-col items-center gap-1"
          >
            <span
              className={cn(
                "flex h-[62px] w-[62px] items-center justify-center rounded-full ring-[5px] ring-white transition-colors",
                active === "chat" ? "bg-btn" : "bg-[#e5f2ff]",
              )}
            >
              <KinMark size={30} happy={active === "chat"} />
            </span>
            <span className={cn("text-[11.5px] font-semibold", active === "chat" ? "text-ink" : "text-ink-soft")}>
              Ask Kin
            </span>
          </button>
        ) : (
          <button
            key={it.id}
            onClick={() => onChange(it.id)}
            aria-current={active === it.id ? "page" : undefined}
            className={cn(
              "press flex flex-col items-center gap-1 rounded-2xl py-1.5",
              active === it.id ? "text-ink" : "text-ink-soft",
            )}
          >
            {it.icon}
            <span className="text-[11.5px] font-semibold">{it.label}</span>
          </button>
        ),
      )}
    </nav>
  );
}
