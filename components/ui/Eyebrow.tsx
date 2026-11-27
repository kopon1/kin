import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const colors = {
  blue: "text-blue-ink",
  green: "text-green-ink",
  orange: "text-orange-ink",
  amber: "text-amber-ink",
  purple: "text-purple-ink",
};

export function Eyebrow({
  color = "blue",
  children,
  className,
}: {
  color?: keyof typeof colors;
  children: ReactNode;
  className?: string;
}) {
  return <p className={cn("text-[16px] font-semibold tracking-[-0.01em]", colors[color], className)}>{children}</p>;
}
