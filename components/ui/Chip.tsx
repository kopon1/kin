import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ChipTone = "neutral" | "green" | "blue" | "amber" | "orange" | "purple";

const tones: Record<ChipTone, string> = {
  neutral: "bg-btn-soft text-ink",
  green: "bg-[#e6f6ec] text-green-ink",
  blue: "bg-[#e5f2ff] text-blue-ink",
  amber: "bg-[#fff3da] text-amber-ink",
  orange: "bg-[#ffece4] text-orange-ink",
  purple: "bg-[#f0eafd] text-purple-ink",
};

export function Chip({
  tone = "neutral",
  icon,
  children,
  className,
  selected,
  ...rest
}: { tone?: ChipTone; icon?: ReactNode; selected?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const Tag = rest.onClick ? "button" : "span";
  return (
    <Tag
      {...(rest as object)}
      type={Tag === "button" ? "button" : undefined}
      aria-pressed={Tag === "button" && selected !== undefined ? selected : undefined}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-[14px] font-medium whitespace-nowrap",
        Tag === "button" && "press",
        selected ? "bg-btn text-white" : tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </Tag>
  );
}
