"use client";
import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { KinLogo } from "@/components/kin/KinMark";
import { PillLink } from "@/components/ui/Button";

export const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_URL || "https://github.com/kopon1/kin";

const links = [
  { href: "/why/", label: "Why Kin" },
  { href: "/research/", label: "Research" },
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
  { href: "/#privacy", label: "Privacy" },
  { href: GITHUB_URL, label: "GitHub" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="relative z-20">
      <nav className="mx-auto flex h-[88px] max-w-[1080px] items-center justify-between px-6" aria-label="Main">
        <div className="flex items-center gap-10">
          <Link href="/" aria-label="Kin home"><KinLogo /></Link>
          <ul className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  {...(l.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                  className="rounded-full px-3 py-2 text-[16px] font-medium text-ink-body transition-colors duration-200 hover:bg-[#f6f4ef]"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="hidden items-center gap-2.5 md:flex">
          <PillLink href="/app/?demo=1" variant="soft" size="sm">Try the demo</PillLink>
          <PillLink href="/app/" size="sm">Open Kin</PillLink>
        </div>
        <button className="press flex h-10 w-10 items-center justify-center rounded-full bg-btn-soft md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </nav>
      {open && (
        <div className="absolute inset-x-4 top-[80px] rounded-[24px] bg-white p-3 shadow-[0_10px_40px_rgba(0,0,0,0.1)] ring-1 ring-line md:hidden">
          {links.map((l) => (
            <a key={l.label} href={l.href} onClick={() => setOpen(false)} className="block rounded-2xl px-4 py-3 text-[16px] font-medium hover:bg-bg-soft">{l.label}</a>
          ))}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <PillLink href="/app/?demo=1" variant="soft">Try the demo</PillLink>
            <PillLink href="/app/">Open Kin</PillLink>
          </div>
        </div>
      )}
    </header>
  );
}
