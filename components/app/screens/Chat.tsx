import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, SquarePen } from "lucide-react";
import { db, patchSettings } from "@/lib/db";
import { sendMessage, maybeProactive } from "@/lib/assistant";
import { aiAvailability, noDashes } from "@/lib/ai";
import { LOW_ALERT, urgentAlert } from "@/lib/safety";
import type { Message } from "@/lib/types";
import { fmtTime, relDay } from "@/lib/time";
import { useOnline } from "@/lib/hooks";
import { Kin, type KinMood } from "@/components/kin/Kin";
import { KinMark } from "@/components/kin/KinMark";
import { SourceBadge, MemoryChip } from "@/components/ui/SourceBadge";
import { SafetyCard } from "../SafetyCard";
import { cn } from "@/lib/cn";
import { ChatMenu } from "../ChatMenu";
import { QuickAdd } from "./Log";
import { speak } from "@/lib/speech";
import { kinReact } from "@/lib/kinBus";
import type { Nav } from "../nav";

const SUGGESTIONS = [
  "Glucose 132 after lunch",
  "Took my metformin",
  "Had oatmeal with berries for breakfast",
  "How was my week?",
  "What do you remember about me?",
  "I usually walk after dinner",
];

export function Chat({ pending, onPendingUsed, nav }: { pending?: string | null; onPendingUsed?: () => void; nav: Nav }) {
  // Only the current thread is shown; "New chat" moves chatSince forward. Memories carry over.
  const since = useLiveQuery(async () => (await db.settings.get("app"))?.chatSince ?? 0, [], 0);
  const messages = useLiveQuery(() => db.messages.where("at").aboveOrEqual(since).sortBy("at"), [since], [] as Message[]);
  const memoryCount = useLiveQuery(() => db.memories.count(), [], 0);
  const earlier = useLiveQuery(() => db.messages.where("at").below(since).count(), [since], 0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<null | "extracting" | "thinking" | "streaming">(null);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("");
  const [mood, setMood] = useState<KinMood>("idle");
  const [logging, setLogging] = useState(false);
  const online = useOnline();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sentPending = useRef(false);

  useEffect(() => {
    maybeProactive();
  }, []);
  useEffect(() => {
    aiAvailability().then((a) =>
      setStatus(
        a.device === "available"
          ? "On-device AI ready · private"
          : a.firebaseConfigured && a.online
            ? "Cloud AI · on-device not ready"
            : "Offline rules · still logging and remembering",
      ),
    );
  }, [online]);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, draft, busy]);

  const send = async (raw: string) => {
    const t = raw.trim();
    if (!t || busy) return;
    setText("");
    setDraft("");
    setBusy("extracting");
    setMood("thinking");
    try {
      const r = await sendMessage(t, { onPhase: setBusy, onDraft: setDraft });
      const sp = (await db.settings.get("app"))?.speak;
      if (sp?.on) speak(r.reply.text, sp);
      setMood(r.safety ? "concerned" : r.chips.length ? "happy" : "idle");
      if (r.safety) kinReact("sad");
      else if (r.chips.some((c) => c.kind === "remembered")) kinReact("love");
      else if (r.chips.length) kinReact("success");
      setTimeout(() => setMood("idle"), 3500);
    } catch (e) {
      console.error(e);
      setMood("concerned");
      kinReact("oops");
    } finally {
      setBusy(null);
      setDraft("");
      inputRef.current?.focus();
    }
  };

  useEffect(() => {
    if (pending && !sentPending.current) {
      sentPending.current = true;
      send(pending);
      onPendingUsed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  // chips are stored on Kin's reply; show them under the user message that produced them
  const rows = messages.map((m, i) => {
    const next = messages[i + 1];
    const chips = m.role === "user" && next?.role === "kin" ? next.chips : undefined;
    const prev = messages[i - 1];
    const showDay = !prev || relDay(prev.at) !== relDay(m.at);
    return { m, chips, showDay };
  });

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 pt-2 pb-2.5">
        <div className="-my-2 -ml-1 h-[64px] w-[54px] shrink-0">
          <Kin size={54} mood={busy ? "thinking" : mood} followPointer listen playful />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[20px] leading-tight font-semibold tracking-[-0.02em]">Kin</h1>
          <p className="truncate text-[12.5px] text-ink-soft">{status || "…"}</p>
        </div>
        <button
          onClick={async () => {
            if (busy || messages.length === 0) return;
            await patchSettings({ chatSince: Date.now() });
            inputRef.current?.focus();
          }}
          disabled={!!busy || messages.length === 0}
          className="press flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-btn-soft px-3 text-[13.5px] font-semibold disabled:opacity-40"
          aria-label="Start a new chat (Kin keeps its memories)"
        >
          <SquarePen size={15} /> New chat
        </button>
      </header>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite" aria-label="Conversation">
        {messages.length === 0 && !busy && (
          <div className="flex flex-col items-center py-6 text-center">
            <Kin size={110} mood="happy" action="wave" />
            <p className="mt-2 font-display text-[20px] font-semibold">{earlier ? "Fresh chat, same Kin." : "Tell me anything."}</p>
            <p className="mt-1 max-w-[290px] text-[14px] text-ink-soft">
              {earlier
                ? `I still remember ${memoryCount} thing${memoryCount === 1 ? "" : "s"} you've told me. Ask me anything, or tell me what's new.`
                : "A reading, a meal, a dose, how you feel. I'll log it and remember what matters."}
            </p>
          </div>
        )}
        {rows.map(({ m, chips, showDay }) => (
          <div key={m.id}>
            {showDay && <p className="my-2 text-center text-[12px] font-medium text-ink-soft">{relDay(m.at)}</p>}
            <Bubble m={m} />
            {chips && chips.length > 0 && (
              <motion.div
                className="mt-1.5 flex flex-wrap justify-end gap-1.5"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
              >
                {chips.map((c, i) => (
                  <MemoryChip key={i} kind={c.kind} text={c.text} />
                ))}
              </motion.div>
            )}
          </div>
        ))}
        <AnimatePresence>
          {busy && (
            <motion.div key="busy" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-end gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e5f2ff]"><KinMark size={17} /></span>
              <div className="max-w-[80%] rounded-[20px] rounded-bl-[6px] bg-bg-soft px-4 py-2.5 text-[15.5px] leading-[1.45]">
                {draft ? (
                  <span className="whitespace-pre-wrap">{draft}</span>
                ) : (
                  <span className="shimmer text-ink-soft">{busy === "extracting" ? "Reading that…" : "Kin is thinking…"}</span>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!busy && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2" aria-label="Suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)} className="press h-8 shrink-0 rounded-full bg-btn-soft px-3 text-[13px] font-medium">
              {s}
            </button>
          ))}
        </div>
      )}
      <form
        className="flex items-end gap-2 border-t border-line bg-white px-3 py-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <ChatMenu
          nav={nav}
          disabled={!!busy}
          canNewChat={messages.length > 0}
          onNewChat={async () => {
            await patchSettings({ chatSince: Date.now() });
            inputRef.current?.focus();
          }}
          onLog={() => setLogging(true)}
          onAsk={(q) => send(q)}
          lastReply={[...messages].reverse().find((m) => m.role === "kin")?.text}
        />
        <label htmlFor="kin-input" className="sr-only">Message Kin</label>
        <textarea
          id="kin-input"
          ref={inputRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(text);
            }
          }}
          placeholder="Tell Kin a reading, meal or feeling…"
          className="max-h-32 min-h-11 flex-1 resize-none rounded-[22px] bg-bg-soft px-4 py-2.5 text-[16px] leading-[1.4] outline-none ring-1 ring-transparent transition focus:bg-white focus:ring-ink/15"
        />
        <button
          type="submit"
          disabled={!text.trim() || !!busy}
          aria-label="Send"
          className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-btn text-white disabled:opacity-30"
        >
          <ArrowUp size={20} strokeWidth={2.5} />
        </button>
      </form>
      <QuickAdd open={logging} onClose={() => setLogging(false)} />
    </div>
  );
}

function Bubble({ m }: { m: Message }) {
  const user = m.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
      className={cn("flex items-end gap-2", user && "justify-end")}
    >
      {!user && (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e5f2ff]">
          <KinMark size={17} happy={m.proactive} />
        </span>
      )}
      <div className={cn("max-w-[80%]", user && "items-end")}>
        <div
          className={cn(
            "rounded-[20px] px-4 py-2.5 text-[15.5px] leading-[1.45] whitespace-pre-wrap",
            user ? "rounded-br-[6px] bg-btn text-white" : "rounded-bl-[6px] bg-bg-soft text-ink",
          )}
        >
          {m.proactive && <span className="mb-0.5 block text-[12px] font-semibold text-blue-ink">Kin spoke first</span>}
          {user ? m.text : noDashes(m.text)}
        </div>
        {!user && m.safety && <SafetyCard alert={m.safety === "low" ? LOW_ALERT : urgentAlert("")} className="mt-2" />}
        <div className={cn("mt-1 flex items-center gap-1.5 px-1 text-[11.5px] text-ink-soft", user && "justify-end")}>
          {!user && m.source && <SourceBadge source={m.source} ms={m.ms} />}
          <span>{fmtTime(m.at)}</span>
        </div>
      </div>
    </motion.div>
  );
}
