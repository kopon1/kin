import { Phone, ShieldAlert } from "lucide-react";
import type { SafetyAlert } from "@/lib/safety";
import { cn } from "@/lib/cn";

export function SafetyCard({ alert, className }: { alert: SafetyAlert; className?: string }) {
  const urgent = alert.level === "urgent";
  return (
    <div
      role="alert"
      className={cn("rounded-[22px] p-4 ring-1", urgent ? "bg-[#fff1eb] ring-[#ffc9b3]" : "bg-[#fff6e5] ring-[#ffe0a3]", className)}
    >
      <div className="flex items-center gap-2">
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-full", urgent ? "bg-orange text-white" : "bg-butter text-[#5c3d00]")}>
          <ShieldAlert size={17} />
        </span>
        <p className="font-display text-[17px] font-semibold">{alert.title}</p>
      </div>
      <p className="mt-2 text-[14px] text-ink">{alert.body}</p>
      <ol className="mt-2 space-y-1.5 text-[14px] text-ink">
        {alert.steps.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold", urgent ? "bg-orange text-white" : "bg-butter text-[#5c3d00]")}>
              {i + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      {urgent && (
        <a href="tel:911" className="press mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-orange-ink px-4 text-[14px] font-semibold text-white">
          <Phone size={16} /> Call emergency services
        </a>
      )}
      <p className="mt-3 text-[12px] text-ink-soft">Standard first-aid steps for diabetes. Your care team&apos;s plan always comes first.</p>
    </div>
  );
}
