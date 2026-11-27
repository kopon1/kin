import Link from "next/link";
import { BookHeart, CalendarDays, FileText, HeartPulse, House, Pill, Plus, Smartphone, UserRound } from "lucide-react";
import { KinLogo, KinMark } from "@/components/kin/KinMark";
import { cn } from "@/lib/cn";
import type { Tab } from "./TabBar";
import type { Nav } from "./nav";
import { setView } from "./view";

const MAIN: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "home", label: "Home", icon: <House size={19} /> },
  { id: "chat", label: "Ask Kin", icon: <KinMark size={20} /> },
  { id: "calendar", label: "Calendar", icon: <CalendarDays size={19} /> },
  { id: "meds", label: "Meds", icon: <Pill size={19} /> },
  { id: "you", label: "You", icon: <UserRound size={19} /> },
];

const item = "press flex h-11 w-full items-center gap-3 rounded-[14px] px-3 text-[15px] font-medium transition-colors";

/** Desktop navigation for the web layout. Hidden below md, where the tab bar takes over. */
export function Sidebar({ tab, nav }: { tab: Tab; nav: Nav }) {
  return (
    <aside className="no-print hidden h-dvh flex-col border-r border-line bg-bg-soft px-4 py-6 md:flex" aria-label="Kin">
      <Link href="/" className="mb-8 inline-block px-2"><KinLogo /></Link>

      <nav aria-label="Main" className="space-y-1">
        {MAIN.map((it) => (
          <button
            key={it.id}
            onClick={() => nav.setTab(it.id)}
            aria-current={tab === it.id ? "page" : undefined}
            className={cn(item, tab === it.id ? "bg-white text-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-line" : "text-ink-soft hover:bg-white/70 hover:text-ink")}
          >
            <span className="flex w-5 justify-center">{it.icon}</span>
            {it.label}
          </button>
        ))}
      </nav>

      <p className="mt-8 mb-2 px-3 text-[12px] font-semibold tracking-[0.04em] text-ink-soft uppercase">Shortcuts</p>
      <div className="space-y-1">
        {[
          { label: "Log something", icon: <Plus size={18} />, on: () => nav.open({ name: "log" }) },
          { label: "Evening check-in", icon: <HeartPulse size={18} />, on: () => nav.open({ name: "checkin" }) },
          { label: "Doctor summary", icon: <FileText size={18} />, on: () => nav.open({ name: "summary" }) },
          { label: "What Kin remembers", icon: <BookHeart size={18} />, on: () => nav.open({ name: "memory" }) },
        ].map((s) => (
          <button key={s.label} onClick={s.on} className={cn(item, "text-ink-soft hover:bg-white/70 hover:text-ink")}>
            <span className="flex w-5 justify-center">{s.icon}</span>
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-auto space-y-3">
        <button onClick={() => setView("phone")} className="press flex h-10 w-full items-center justify-center gap-2 rounded-full bg-white text-[14px] font-semibold ring-1 ring-line hover:bg-btn-soft">
          <Smartphone size={16} /> Phone preview
        </button>
        <p className="px-2 text-[12px] leading-snug text-ink-soft">Your data stays in this browser. Kin is not medical advice.</p>
      </div>
    </aside>
  );
}

/** Floating control shown on desktop while the phone preview is active. */
export function ExitPhonePreview() {
  return (
    <button
      onClick={() => setView("web")}
      className="press no-print fixed top-5 right-5 z-50 hidden h-10 items-center gap-2 rounded-full bg-btn px-4 text-[14px] font-semibold text-white shadow-[0_6px_20px_rgba(0,0,0,0.15)] md:inline-flex"
    >
      Exit phone preview
    </button>
  );
}
