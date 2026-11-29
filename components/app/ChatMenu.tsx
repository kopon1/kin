/* The "+" menu next to the chat box: quick actions plus read-aloud settings. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Brain, CalendarCheck, FileText, HeartPulse, Plus, RotateCcw, SquarePen, Volume2, VolumeX, PenLine } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, patchSettings } from "@/lib/db";
import { canSpeak, englishVoices, speak, stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/cn";
import type { Nav } from "./nav";
import type { Settings } from "@/lib/types";

type SpeakCfg = NonNullable<Settings["speak"]>;

export function ChatMenu({
  nav, onNewChat, canNewChat, onLog, onAsk, lastReply, disabled,
}: {
  nav: Nav;
  onNewChat: () => void;
  canNewChat: boolean;
  onLog: () => void;
  onAsk: (q: string) => void;
  lastReply?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const OFF: SpeakCfg = { on: false, rate: 1 };
  const speakCfg = useLiveQuery(async () => (await db.settings.get("app"))?.speak ?? OFF, [], OFF);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!canSpeak()) return;
    const load = () => setVoices(englishVoices());
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const setSpeak = (p: Partial<SpeakCfg>) => {
    const next = { ...speakCfg, ...p };
    patchSettings({ speak: next });
    if (p.on === false) stopSpeaking();
    return next;
  };
  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  const item = "flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left text-[15px] text-ink transition-colors hover:bg-bg-soft disabled:opacity-40 disabled:hover:bg-transparent";
  const icon = "shrink-0 text-ink-soft";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        aria-label="More actions"
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn("press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-btn-soft text-ink transition-transform disabled:opacity-40", open && "rotate-45")}
      >
        <Plus size={21} strokeWidth={2} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ type: "spring", damping: 30, stiffness: 420 }}
            style={{ transformOrigin: "bottom left" }}
            className="absolute bottom-[calc(100%+10px)] left-0 z-40 w-[300px] rounded-[22px] border border-line bg-white p-2 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.25)]"
          >
            <button role="menuitem" className={item} onClick={run(onNewChat)} disabled={!canNewChat}>
              <SquarePen size={18} className={icon} /> New chat
            </button>
            <div className="my-1.5 h-px bg-line" />
            <button role="menuitem" className={item} onClick={run(onLog)}>
              <PenLine size={18} className={icon} /> Log a reading, meal or dose
            </button>
            <button role="menuitem" className={item} onClick={run(() => nav.open({ name: "checkin" }))}>
              <HeartPulse size={18} className={icon} /> Daily check-in
            </button>
            <button role="menuitem" className={item} onClick={run(() => onAsk("Help me prepare for my next appointment. What should I ask?"))}>
              <CalendarCheck size={18} className={icon} /> Prep for my next visit
            </button>
            <button role="menuitem" className={item} onClick={run(() => nav.open({ name: "summary" }))}>
              <FileText size={18} className={icon} /> Doctor summary
            </button>
            <button role="menuitem" className={item} onClick={run(() => nav.open({ name: "memory" }))}>
              <Brain size={18} className={icon} /> What Kin remembers
            </button>
            {canSpeak() && (
              <>
                <div className="my-1.5 h-px bg-line" />
                <label className="flex cursor-pointer items-center gap-3 rounded-[12px] px-3 py-2.5 hover:bg-bg-soft">
                  {speakCfg.on ? <Volume2 size={18} className={icon} /> : <VolumeX size={18} className={icon} />}
                  <span className="flex-1 text-[15px]">Read replies aloud</span>
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={speakCfg.on}
                    onChange={(e) => setSpeak({ on: e.target.checked })}
                  />
                  <span className="relative h-6 w-10 rounded-full bg-line transition peer-checked:bg-green after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
                </label>
                {speakCfg.on && (
                  <div className="space-y-2.5 px-3 pt-1 pb-2">
                    <label className="block">
                      <span className="text-[12.5px] text-ink-soft">Voice</span>
                      <select
                        value={speakCfg.voice ?? ""}
                        onChange={(e) => {
                          const n = setSpeak({ voice: e.target.value || undefined });
                          speak("Hi, I'm Kin.", n);
                        }}
                        className="mt-1 h-10 w-full rounded-[12px] bg-bg-soft px-3 text-[14px]"
                      >
                        <option value="">Default voice</option>
                        {voices.map((v) => (
                          <option key={v.name} value={v.name}>{v.name}{v.localService ? "" : " (online)"}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-[12.5px] text-ink-soft">Speed: {(speakCfg.rate ?? 1).toFixed(1)}x</span>
                      <input
                        type="range" min={0.7} max={1.5} step={0.1}
                        value={speakCfg.rate ?? 1}
                        onChange={(e) => setSpeak({ rate: Number(e.target.value) })}
                        className="mt-1 w-full accent-[#111]"
                      />
                    </label>
                    {lastReply && (
                      <button type="button" className="flex items-center gap-2 text-[13.5px] font-medium text-blue-ink" onClick={() => speak(lastReply, speakCfg)}>
                        <RotateCcw size={14} /> Hear the last reply again
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
