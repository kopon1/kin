import { AnimatePresence, motion } from "motion/react";
import { WifiOff, X } from "lucide-react";
import type { Nudge } from "@/lib/types";
import { KinMark } from "@/components/kin/KinMark";

export function OfflineBanner({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="overflow-hidden"
          role="status"
        >
          <div className="flex items-center gap-2 bg-[#e6f6ec] px-5 py-2 text-[13px] font-medium text-green-ink">
            <WifiOff size={14} /> You&apos;re offline. Kin keeps working on your device.
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ReminderBanner({ nudge, onDone, onDismiss, onOpen }: { nudge: Nudge | null; onDone?: () => void; onDismiss: () => void; onOpen?: () => void }) {
  return (
    <AnimatePresence>
      {nudge && (
        <motion.div
          key={nudge.key}
          initial={{ y: -90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -90, opacity: 0 }}
          transition={{ type: "spring", damping: 26, stiffness: 320 }}
          className="absolute inset-x-3 top-3 z-40 @2xl:right-6 @2xl:left-auto @2xl:w-[420px]"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-3 rounded-[22px] bg-white p-3 pr-2 shadow-[0_8px_30px_rgba(0,0,0,0.12)] ring-1 ring-line">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e5f2ff]">
              <KinMark size={24} />
            </span>
            <button className="min-w-0 flex-1 text-left" onClick={onOpen}>
              <p className="truncate text-[15px] font-semibold">{nudge.title}</p>
              <p className="truncate text-[13px] text-ink-soft">{nudge.body}</p>
            </button>
            {onDone && (
              <button onClick={onDone} className="press h-9 rounded-full bg-btn px-3.5 text-[13px] font-semibold text-white">
                Taken
              </button>
            )}
            <button onClick={onDismiss} aria-label="Dismiss reminder" className="press flex h-9 w-9 items-center justify-center rounded-full text-ink-soft hover:bg-btn-soft">
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
