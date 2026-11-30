"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";

/** "main" is the full video with voice (YouTube when NEXT_PUBLIC_DEMO_VIDEO_URL is set);
 *  the others are short silent screen recordings for each feature row. */
export type VideoId = "main" | "private" | "memory" | "day";
const CLIPS: Record<VideoId, { src: string; poster: string; title: string; sound: boolean }> = {
  main: { src: "/video/kin-demo.mp4", poster: "/video/kin-demo.jpg", title: "Kin, the video", sound: true },
  private: { src: "/video/demo-private.mp4", poster: "/video/demo-private.jpg", title: "Private by default", sound: false },
  memory: { src: "/video/demo-memory.mp4", poster: "/video/demo-memory.jpg", title: "How Kin remembers", sound: false },
  day: { src: "/video/demo-day.mp4", poster: "/video/demo-day.jpg", title: "A day with Kin", sound: false },
};
export const clipPoster = (id: VideoId) => CLIPS[id].poster;

const URL_ENV = process.env.NEXT_PUBLIC_DEMO_VIDEO_URL || "";
const yt = URL_ENV.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];

export function openVideo(id: VideoId = "main") {
  return (e?: { preventDefault(): void }) => {
    e?.preventDefault();
    window.dispatchEvent(new CustomEvent("kin:video", { detail: id }));
  };
}

export function VideoModal() {
  const [id, setId] = useState<VideoId | null>(null);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [progress, setProgress] = useState(0);
  const vRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      setId(((e as CustomEvent).detail as VideoId) ?? "main");
      setMuted(false);
      setPaused(false);
      setProgress(0);
    };
    window.addEventListener("kin:video", on);
    return () => window.removeEventListener("kin:video", on);
  }, []);
  useEffect(() => {
    if (!id) return;
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setId(null);
      if (e.key === " ") {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const clip = id ? CLIPS[id] : null;
  const useYT = id === "main" && !!yt;

  function toggle() {
    const v = vRef.current;
    if (!v || !clip) return;
    if (clip.sound) {
      v.muted = !v.muted;
      setMuted(v.muted);
    } else if (v.paused) {
      v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  }
  const label = clip?.sound ? (muted ? "Sound on" : "Sound off") : paused ? "Play" : "Pause";

  return (
    <AnimatePresence>
      {clip && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={clip.title}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0d0d0d]/80 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setId(null)}
        >
          <motion.div
            className="relative w-full max-w-[1100px]"
            initial={{ scale: 0.96, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.97, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between text-white">
              <p className="font-display text-[17px] font-semibold tracking-[-0.02em]">{clip.title}</p>
              <button ref={closeRef} onClick={() => setId(null)} aria-label="Close video" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
                <X size={20} />
              </button>
            </div>
            <div className="relative aspect-video w-full overflow-hidden rounded-[22px] bg-black shadow-[0_40px_120px_rgba(0,0,0,0.5)]">
              {useYT ? (
                <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&modestbranding=1`} title={clip.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              ) : (
                <>
                  <video
                    ref={vRef}
                    key={clip.src}
                    className="h-full w-full cursor-none object-contain"
                    src={clip.src}
                    poster={clip.poster}
                    autoPlay
                    playsInline
                    loop={!clip.sound}
                    muted={!clip.sound}
                    onClick={toggle}
                    onPointerMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setCursor({ x: e.clientX - r.left, y: e.clientY - r.top });
                    }}
                    onPointerLeave={() => setCursor(null)}
                    onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
                    onEnded={() => clip.sound && setPaused(true)}
                  />
                  {cursor && (
                    <span
                      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap text-ink shadow-lg"
                      style={{ left: cursor.x, top: cursor.y }}
                    >
                      {label}
                    </span>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/15">
                    <div className="h-full bg-white/90" style={{ width: `${progress * 100}%` }} />
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
