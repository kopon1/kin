import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const fills = {
  blue: "bg-[#4dacff] text-white",
  green: "bg-[#45c37b] text-white",
  orange: "bg-[#ff5a1f] text-white",
  butter: "bg-[#ffd27a] text-[#5c3d00]",
  purple: "bg-[#9a72f0] text-white",
  pink: "bg-[#f472b6] text-white",
  ink: "bg-btn text-white",
  soft: "bg-btn-soft text-ink",
};

export type IconTone = keyof typeof fills;

export function IconCircle({
  tone = "blue",
  size = 36,
  children,
  className,
}: {
  tone?: IconTone;
  size?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full", fills[tone], className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {children}
    </span>
  );
}
