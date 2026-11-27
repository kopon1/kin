import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from "react";
import { useId } from "react";
import { cn } from "@/lib/cn";

const base =
  "w-full rounded-[16px] bg-bg-soft px-4 h-12 text-[16px] text-ink placeholder:text-ink-soft/70 ring-1 ring-transparent focus:ring-blue-ink focus:bg-white outline-none transition";

export function Field({
  label,
  hint,
  children,
  id,
}: {
  label: string;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
  id?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fid} className="text-[14px] font-medium text-ink">
        {label}
      </label>
      {children(fid)}
      {hint && <p className="text-[13px] text-ink-soft">{hint}</p>}
    </div>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, className)} {...rest} />;
}
export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(base, "appearance-none pr-10", className)} {...rest} />;
}
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, "h-auto min-h-28 py-3 leading-relaxed", className)} {...rest} />;
}
