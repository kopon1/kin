"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

/** Set NEXT_PUBLIC_DEMO_VIDEO_URL to the YouTube demo; until then the built-in promo clip plays. */
const URL_ENV = process.env.NEXT_PUBLIC_DEMO_VIDEO_URL || "";
const yt = URL_ENV.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];

export function openVideo(e?: { preventDefault(): void }) {
  e?.preventDefault();
  window.dispatchEvent(new Event("kin:video"));
}

export function VideoModal() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener("kin:video", on);
    return () => window.removeEventListener("kin:video", on);
  }, []);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [open]);
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Kin video" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="relative w-full max-w-[1100px]" onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} onClick={() => setOpen(false)} aria-label="Close video" className="absolute -top-12 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25">
          <X size={20} />
        </button>
        <div className="aspect-video w-full overflow-hidden rounded-[20px] bg-black">
          {yt ? (
            <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`} title="Kin demo" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          ) : (
            <video className="h-full w-full" src="/video/kin-promo.mp4" poster="/video/kin-promo.jpg" autoPlay loop muted playsInline controls />
          )}
        </div>
      </div>
    </div>
  );
}
