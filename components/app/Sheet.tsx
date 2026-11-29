import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Bottom sheet in a narrow column; a centred dialog when the container is wide. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // keep the latest onClose without re-running the focus effect (it's a new function every render,
  // and re-running would steal focus from whatever field you're typing in)
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    // focus the first field if there is one, otherwise the dialog
    const first = ref.current?.querySelector<HTMLElement>("input:not([type=hidden]), textarea, select");
    (first ?? ref.current)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.({ preventScroll: true });
    };
  }, [open]);
  // Render into the app shell's overlay layer so the backdrop always covers the whole app,
  // even when the page underneath is scrolled.
  // render into the app shell's overlay layer (sheets open after the app has mounted)
  const layer = typeof document !== "undefined" ? document.getElementById("kin-layer") : null;
  // wide container → centred dialog that fades and scales in; narrow → bottom sheet that slides up
  const wide = (layer?.clientWidth ?? 0) >= 672;
  const tree = (
    <AnimatePresence>
      {open && (
        <div className="pointer-events-auto absolute inset-0 z-50 flex flex-col justify-end @2xl:items-center @2xl:justify-center @2xl:p-8">
          <motion.button
            aria-label="Close"
            className="absolute inset-0 bg-black/25"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          />
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative max-h-[88%] overflow-y-auto rounded-t-[28px] bg-white px-5 pt-3 pb-8 outline-none @2xl:w-full @2xl:max-w-[540px] @2xl:rounded-[28px] @2xl:px-7 @2xl:pt-6 @2xl:shadow-[0_30px_80px_rgba(0,0,0,0.18)]"
            initial={wide ? { opacity: 0, scale: 0.96, y: 12 } : { y: "100%" }}
            animate={wide ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={wide ? { opacity: 0, scale: 0.97, y: 8 } : { y: "100%" }}
            transition={wide ? { type: "spring", damping: 30, stiffness: 380, mass: 0.8 } : { type: "spring", damping: 32, stiffness: 340 }}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line @2xl:hidden" />
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-h3">{title}</h2>
              <button onClick={onClose} className="press flex h-9 w-9 items-center justify-center rounded-full bg-btn-soft" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
  return layer ? createPortal(tree, layer) : tree;
}
