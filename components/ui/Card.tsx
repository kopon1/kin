import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({
  className,
  tone = "soft",
  ...rest
}: HTMLAttributes<HTMLDivElement> & { tone?: "soft" | "white" | "line" }) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)]",
        tone === "soft" && "bg-bg-soft",
        tone === "white" && "bg-white shadow-[0_0_24px_rgba(0,0,0,0.06)]",
        tone === "line" && "bg-white ring-1 ring-line",
        className,
      )}
      {...rest}
    />
  );
}
