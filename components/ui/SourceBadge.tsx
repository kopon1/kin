import { Cloud, Cpu, ShieldCheck, Sparkles, WifiOff } from "lucide-react";
import { cn } from "@/lib/cn";

export type Source = "on_device" | "in_cloud" | "local_rules";

export function SourceBadge({ source, ms, className, safety }: { source: Source; ms?: number; className?: string; safety?: boolean }) {
  const map = safety && source === "local_rules" ? { label: "Safety plan", icon: <ShieldCheck size={12} strokeWidth={2.4} />, cls: "bg-[#fff6e0] text-orange-ink" } : {
    on_device: { label: "On-device", icon: <Cpu size={12} strokeWidth={2.4} />, cls: "bg-[#e6f6ec] text-green-ink" },
    in_cloud: { label: "Cloud", icon: <Cloud size={12} strokeWidth={2.4} />, cls: "bg-[#e5f2ff] text-blue-ink" },
    local_rules: { label: "Offline rules", icon: <WifiOff size={12} strokeWidth={2.4} />, cls: "bg-btn-soft text-ink-soft" },
  }[source];
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full px-2 h-6 text-[12px] font-medium", map.cls, className)}
      title={source === "local_rules" ? "Answered by Kin's built-in offline rules" : `Answered ${map.label.toLowerCase()}`}
    >
      {map.icon}
      {map.label}
      {ms != null && <span className="opacity-70">· {(ms / 1000).toFixed(1)}s</span>}
    </span>
  );
}

export function MemoryChip({ kind, text }: { kind: "logged" | "remembered" | "scheduled"; text: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 h-7 text-[12.5px] font-medium",
        kind === "logged" ? "bg-[#e6f6ec] text-green-ink" : kind === "scheduled" ? "bg-[#fff1e6] text-orange-ink" : "bg-[#f0eafd] text-purple-ink",
      )}
    >
      <Sparkles size={12} />
      {kind === "scheduled" ? text : `${kind === "logged" ? "Logged" : "Remembered"}: ${kind === "remembered" ? text.replace(/^their\b/i, "Your") : text}`}
    </span>
  );
}
