import { forwardRef, type ButtonHTMLAttributes, type AnchorHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

type Variant = "primary" | "soft" | "ghost" | "outline" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-btn text-white hover:bg-[#2a2a2a]",
  soft: "bg-btn-soft text-ink hover:bg-[#e9e7e2]",
  ghost: "bg-transparent text-ink hover:bg-btn-soft",
  outline: "bg-white text-ink ring-1 ring-line hover:bg-bg-soft",
  danger: "bg-orange-ink text-white hover:bg-[#a83208]",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3.5 text-[15px] gap-1.5",
  md: "h-11 px-5 text-[16px] gap-2",
  lg: "h-12 px-6 text-[17px] gap-2",
};

export function pillClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cn(
    "press inline-flex select-none items-center justify-center rounded-full font-medium whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none",
    variants[variant],
    sizes[size],
    extra,
  );
}

type Common = { variant?: Variant; size?: Size; icon?: ReactNode; className?: string; children?: ReactNode };

export const Button = forwardRef<HTMLButtonElement, Common & ButtonHTMLAttributes<HTMLButtonElement>>(
  function Button({ variant, size, icon, className, children, type = "button", ...rest }, ref) {
    return (
      <button ref={ref} type={type} className={pillClass(variant, size, className)} {...rest}>
        {icon}
        {children}
      </button>
    );
  },
);

export function PillLink({
  href,
  variant,
  size,
  icon,
  className,
  children,
  ...rest
}: Common & { href: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const external = href.startsWith("http");
  if (external)
    return (
      <a href={href} className={pillClass(variant, size, className)} target="_blank" rel="noreferrer" {...rest}>
        {icon}
        {children}
      </a>
    );
  return (
    <Link href={href} className={pillClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
