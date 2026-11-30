import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { runJob, useJob } from "@/lib/jobs";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Clock, FileText, MapPin, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { prepAppointment } from "@/lib/assistant";
import { useNow, usePersisted } from "@/lib/hooks";
import { DAY, atTime, dayKey, fmtTime, relDay, startOfDay } from "@/lib/time";
import type { Appointment } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { IconCircle } from "@/components/ui/IconCircle";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { ScreenHeader } from "../ScreenHeader";
import { Sheet } from "../Sheet";
import { EmptyState } from "../EmptyState";
import { Kin } from "@/components/kin/Kin";
import type { Nav } from "../nav";
import { cn } from "@/lib/cn";

const KIND_LABEL: Record<Appointment["kind"], string> = {
  doctor: "Doctor", lab: "Lab test", checkup: "Check-up", eye: "Eye exam", foot: "Foot check", dental: "Dental", other: "Other",
};
const KIND_TONE: Record<Appointment["kind"], "orange" | "blue" | "green" | "purple" | "butter"> = {
  doctor: "orange", lab: "blue", checkup: "green", eye: "purple", foot: "butter", dental: "blue", other: "butter",
};

export function Calendar({ nav }: { nav: Nav }) {
  const [view, setView] = usePersisted<"week" | "month">("calendar.view", "week");
  const [sel, setSel] = useState(() => startOfDay());
  const [cursor, setCursor] = useState(() => startOfDay());
  const [dir, setDir] = useState(0);
  const now = useNow();
  const [adding, setAdding] = useState(false);
  const apptsQ = useLiveQuery(() => db.appointments.orderBy("at").toArray(), []);
  const appts: Appointment[] = apptsQ ?? [];
  const byDay = new Map<string, Appointment[]>();
  for (const a of appts) byDay.set(dayKey(a.at), [...(byDay.get(dayKey(a.at)) ?? []), a]);

  const weekStart = cursor - ((new Date(cursor).getDay() + 6) % 7) * DAY;
  const days =
    view === "week"
      ? Array.from({ length: 7 }, (_, i) => weekStart + i * DAY)
      : (() => {
          const d = new Date(cursor);
          const first = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
          const start = first - ((new Date(first).getDay() + 6) % 7) * DAY;
          return Array.from({ length: 42 }, (_, i) => start + i * DAY);
        })();
  const month = new Date(cursor).getMonth();
  const selected = byDay.get(dayKey(sel)) ?? [];
  const upcoming = appts.filter((a) => a.at >= now).slice(0, 5);
  const next = upcoming[0];
  const showsToday = days.some((d) => dayKey(d) === dayKey());

  const shift = (d: number) => {
    setDir(d);
    if (view === "week") setCursor(cursor + d * 7 * DAY);
    else {
      const c = new Date(cursor);
      setCursor(new Date(c.getFullYear(), c.getMonth() + d, 1).getTime());
    }
  };
  const goToday = () => {
    setDir(cursor < startOfDay() ? 1 : -1);
    setCursor(startOfDay());
    setSel(startOfDay());
  };

  if (!apptsQ) return <div className="min-h-[70vh]" aria-busy="true" />;

  return (
    <div className="pb-8">
      <ScreenHeader title="Calendar" right={<Button size="sm" icon={<Plus size={16} />} onClick={() => setAdding(true)}>Add</Button>} />
      <div className="space-y-4 px-4">
        {next && <NextUp a={next} onOpen={() => nav.open({ name: "appointment", id: next.id! })} />}
        <div className="rounded-[28px] bg-bg-soft p-4">
          <div className="mb-3 flex items-center justify-between">
            <button onClick={() => shift(-1)} aria-label="Previous" className="press flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white"><ChevronLeft size={18} /></button>
            <div className="flex items-center gap-2">
              <p className="font-display text-[17px] font-semibold tabular-nums">{new Date(view === "week" ? weekStart : cursor).toLocaleDateString([], { month: "long", year: "numeric" })}</p>
              {!showsToday && (
                <motion.button initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} onClick={goToday} className="press rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-line">
                  Today
                </motion.button>
              )}
            </div>
            <button onClick={() => shift(1)} aria-label="Next" className="press flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white"><ChevronRight size={18} /></button>
          </div>
          <div className="mb-3 flex justify-center gap-1 rounded-full bg-white p-1" role="tablist">
            {(["week", "month"] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} onClick={() => { setDir(0); setView(v); }} className={cn("press relative h-8 flex-1 rounded-full text-[13.5px] font-semibold capitalize transition-colors", view === v ? "text-white" : "text-ink-soft hover:text-ink")}>
                {view === v && <motion.span layoutId="cal-view" className="absolute inset-0 rounded-full bg-btn" transition={{ type: "spring", damping: 30, stiffness: 420 }} />}
                <span className="relative">{v}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i} className="text-[11px] font-semibold text-ink-soft">{d}</span>
            ))}
          </div>
          <motion.div
            key={`${view}${view === "week" ? weekStart : month}`}
            initial={dir ? { x: dir * 28, opacity: 0 } : { y: 6, opacity: 0 }}
            animate={{ x: 0, y: 0, opacity: 1 }}
            transition={{ duration: 0.38, ease: [0.19, 1, 0.22, 1] }}
            className="mt-1 grid grid-cols-7 gap-1 text-center"
          >
            {days.map((d) => {
              const has = byDay.get(dayKey(d));
              const isSel = dayKey(d) === dayKey(sel);
              const isToday = dayKey(d) === dayKey();
              const out = view === "month" && new Date(d).getMonth() !== month;
              return (
                <button
                  key={d}
                  onClick={() => setSel(d)}
                  aria-label={`${new Date(d).toDateString()}${has ? `, ${has.length} appointment${has.length > 1 ? "s" : ""}` : ""}`}
                  aria-pressed={isSel}
                  className={cn(
                    "press relative flex flex-col items-center justify-center rounded-[14px] text-[15px] font-medium transition-colors",
                    view === "week" ? "h-16" : "h-11",
                    !isSel && "hover:bg-white/70",
                    isSel ? "text-white" : out ? "text-ink-soft/40" : "text-ink",
                  )}
                >
                  {isSel && <motion.span layoutId="cal-sel" className="absolute inset-0 rounded-[14px] bg-btn" transition={{ type: "spring", damping: 32, stiffness: 460 }} />}
                  {isToday && !isSel && <span className="absolute inset-0 rounded-[14px] bg-white ring-1 ring-line" />}
                  {view === "week" && <span className={cn("relative text-[10.5px] font-semibold uppercase", isSel ? "text-white/70" : "text-ink-soft")}>{new Date(d).toLocaleDateString([], { month: "short" })}</span>}
                  <span className="relative tabular-nums">{new Date(d).getDate()}</span>
                  {has && (
                    <span className="relative mt-0.5 flex gap-[3px]">
                      {has.slice(0, 3).map((a) => (
                        <span key={a.id} className="h-1.5 w-1.5 rounded-full" style={{ background: isSel ? "#FFD27A" : DOT[KIND_TONE[a.kind]] }} />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>
          <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11.5px] text-ink-soft">
            {(["doctor", "lab", "eye", "foot"] as const).map((k) => (
              <span key={k} className="flex items-center gap-1"><i className="h-1.5 w-1.5 rounded-full" style={{ background: DOT[KIND_TONE[k]] }} />{KIND_LABEL[k]}</span>
            ))}
          </div>
        </div>

        <section aria-label="Selected day">
          <h2 className="mb-2 px-1 font-display text-[18px] font-semibold">{relDay(sel)}</h2>
          {selected.length ? (
            <motion.ul key={dayKey(sel)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.19, 1, 0.22, 1] }} className="space-y-2">{selected.map((a) => <ApptRow key={a.id} a={a} onOpen={() => nav.open({ name: "appointment", id: a.id! })} />)}</motion.ul>
          ) : (
            <button onClick={() => setAdding(true)} className="press flex w-full items-center gap-3 rounded-[22px] px-4 py-3.5 text-left text-[14px] text-ink-soft border border-dashed border-line transition-colors hover:bg-bg-soft">
              <Plus size={16} /> Nothing planned. Add a visit, lab test or check.
            </button>
          )}
        </section>

        <section aria-label="Upcoming">
          <h2 className="mb-2 px-1 font-display text-[18px] font-semibold">Upcoming</h2>
          {upcoming.length ? (
            <ul className="space-y-2">{upcoming.map((a) => <ApptRow key={a.id} a={a} onOpen={() => nav.open({ name: "appointment", id: a.id! })} />)}</ul>
          ) : (
            <EmptyState mood="sleepy" title="All clear" body="Add check-ups, lab tests and eye exams. I'll remind you and help you prep." />
          )}
        </section>
      </div>
      <AddAppointment open={adding} day={sel} onClose={() => setAdding(false)} />
    </div>
  );
}

const DOT: Record<(typeof KIND_TONE)[Appointment["kind"]], string> = { orange: "#FF5A1F", blue: "#4DACFF", green: "#45C37B", purple: "#9B7BF2", butter: "#E9B23C" };

function countdown(at: number) {
  const days = Math.round((startOfDay(at) - startOfDay()) / DAY);
  return days === 0 ? `Today at ${fmtTime(at)}` : days === 1 ? `Tomorrow at ${fmtTime(at)}` : `In ${days} days · ${new Date(at).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}, ${fmtTime(at)}`;
}

/** The next visit, front and centre, one tap from prep. */
function NextUp({ a, onOpen }: { a: Appointment; onOpen: () => void }) {
  const days = Math.round((startOfDay(a.at) - startOfDay()) / DAY);
  return (
    <motion.button
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
      onClick={onOpen}
      className="press group relative flex w-full items-center gap-4 overflow-hidden rounded-[28px] bg-[#eaf5ff] p-5 text-left transition-colors hover:bg-[#e0f0ff]"
    >
      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-[20px] bg-white shadow-[0_6px_20px_-10px_rgba(0,0,0,0.25)]">
        <span className="text-[11px] font-semibold text-orange uppercase">{new Date(a.at).toLocaleDateString([], { month: "short" })}</span>
        <span className="font-display text-[26px] leading-none font-semibold tabular-nums">{new Date(a.at).getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-semibold text-blue-ink">{days <= 0 ? "Today" : days === 1 ? "Tomorrow" : "Next up"}</p>
        <p className="truncate font-display text-[18px] leading-tight font-semibold">{a.title}</p>
        <p className="mt-0.5 truncate text-[13px] text-ink-soft">{countdown(a.at)}{a.location ? ` · ${a.location}` : ""}</p>
      </div>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-btn px-3 py-2 text-[13px] font-semibold text-white transition-transform group-hover:translate-x-0.5">
        <Sparkles size={14} /> Prep
      </span>
    </motion.button>
  );
}

function ApptRow({ a, onOpen }: { a: Appointment; onOpen: () => void }) {
  return (
    <li>
      <button onClick={onOpen} className="press flex w-full items-center gap-3 rounded-[22px] px-4 py-3 text-left ring-1 ring-line hover:bg-bg-soft">
        <IconCircle tone={KIND_TONE[a.kind]} size={40}><span className="text-[13px] font-bold">{new Date(a.at).getDate()}</span></IconCircle>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{a.title}</p>
          <p className="text-[13px] text-ink-soft">{relDay(a.at)} · {fmtTime(a.at)}{a.location ? ` · ${a.location}` : ""}</p>
        </div>
        <ChevronRight size={18} className="text-ink-soft" />
      </button>
    </li>
  );
}

function AddAppointment({ open, day, onClose, edit }: { open: boolean; day: number; onClose: () => void; edit?: Appointment }) {
  const hhmm = (t: number) => `${String(new Date(t).getHours()).padStart(2, "0")}:${String(new Date(t).getMinutes()).padStart(2, "0")}`;
  const [title, setTitle] = useState(edit?.title ?? "");
  const [kind, setKind] = useState<Appointment["kind"]>(edit?.kind ?? "doctor");
  const [date, setDate] = useState(dayKey(edit?.at ?? day));
  const [time, setTime] = useState(edit ? hhmm(edit.at) : "10:00");
  const [location, setLocation] = useState(edit?.location ?? "");
  const [notes, setNotes] = useState(edit?.notes ?? "");
  const [lastDay, setLastDay] = useState(day);
  if (!edit && day !== lastDay) {
    setLastDay(day);
    setDate(dayKey(day));
  }
  return (
    <Sheet open={open} onClose={onClose} title={edit ? "Edit appointment" : "New appointment"}>
      <div className="space-y-4">
        <Field label="Title">{(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Dr. Okafor check-up" />}</Field>
        <Field label="Type">
          {(id) => (
            <Select id={id} value={kind} onChange={(e) => setKind(e.target.value as Appointment["kind"])}>
              {Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </Select>
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">{(id) => <Input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
          <Field label="Time">{(id) => <Input id={id} type="time" value={time} onChange={(e) => setTime(e.target.value)} />}</Field>
        </div>
        <Field label="Location (optional)">{(id) => <Input id={id} value={location} onChange={(e) => setLocation(e.target.value)} />}</Field>
        <Field label="Notes (optional)">{(id) => <Textarea id={id} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
        <Button
          className="w-full"
          disabled={!title.trim()}
          onClick={async () => {
            const data = { title: title.trim(), kind, at: atTime(new Date(date + "T12:00").getTime(), time), location: location || undefined, notes: notes || undefined };
            if (edit?.id != null) await db.appointments.update(edit.id, data);
            else {
              await db.appointments.add(data);
              setTitle("");
              setNotes("");
              setLocation("");
            }
            onClose();
          }}
        >
          Save
        </Button>
      </div>
    </Sheet>
  );
}

export function AppointmentDetail({ id, onBack, nav }: { id: number; onBack: () => void; nav: Nav }) {
  const a = useLiveQuery(() => db.appointments.get(id), [id]);
  // prep runs as a background job and is saved on the appointment, so leaving the screen is fine
  const job = useJob(`prep:${id}`);
  const loading = job?.status === "running";
  const prep = a?.prepAnswer ?? null;
  const [editing, setEditing] = useState(false);
  if (!a) return <ScreenHeader title="Appointment" onBack={onBack} />;
  return (
    <div className="pb-10">
      <ScreenHeader title={a.title} onBack={onBack} eyebrow={<Chip tone={KIND_TONE[a.kind] === "butter" ? "amber" : (KIND_TONE[a.kind] as "orange")} className="mb-2 h-7 text-[12px]">{KIND_LABEL[a.kind]}</Chip>} />
      <div className="space-y-4 px-4">
        <div className="space-y-2 rounded-[28px] bg-bg-soft p-5 text-[15px]">
          <p className="flex items-center gap-2"><Clock size={16} className="text-ink-soft" /> {relDay(a.at)}, {new Date(a.at).toLocaleDateString([], { month: "long", day: "numeric" })} at {fmtTime(a.at)}</p>
          {a.location && <p className="flex items-center gap-2"><MapPin size={16} className="text-ink-soft" /> {a.location}</p>}
          {a.notes && <p className="text-ink-soft">{a.notes}</p>}
          {a.prep?.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[14px]">{a.prep.map((p, i) => <li key={i}>{p}</li>)}</ul>
          ) : null}
        </div>

        <div className="relative overflow-hidden rounded-[28px] bg-[#e5f2ff] p-5">
          <div className="flex items-start gap-3">
            <div className="-mt-2 -ml-2 shrink-0"><Kin size={64} mood={loading ? "thinking" : prep ? "happy" : "idle"} /></div>
            <div className="flex-1">
              <p className="font-display text-[18px] font-semibold">Prep with Kin</p>
              <p className="text-[14px] text-ink-soft">What to bring and questions to ask, from your own data.</p>
            </div>
          </div>
          {prep ? (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-[20px] bg-white p-4">
              <p className="text-[15px] leading-[1.55] whitespace-pre-wrap">{prep.text}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <SourceBadge source={prep.source} />
                <button
                  disabled={loading}
                  onClick={() =>
                    runJob(`prep:${id}`, async () => {
                      const r = await prepAppointment(a);
                      await db.appointments.update(id, { prepAnswer: { text: r.text, source: r.source, at: Date.now() } });
                      return r;
                    })
                  }
                  className="press text-[13px] font-semibold text-blue-ink disabled:opacity-40"
                >
                  {loading ? "Updating…" : "Refresh"}
                </button>
              </div>
            </motion.div>
          ) : (
            <Button
              className="mt-3 w-full"
              icon={<Sparkles size={16} />}
              disabled={loading}
              onClick={() =>
                runJob(`prep:${id}`, async () => {
                  const r = await prepAppointment(a);
                  await db.appointments.update(id, { prepAnswer: { text: r.text, source: r.source, at: Date.now() } });
                  return r;
                })
              }
            >
              {loading ? "Kin is preparing…" : "Prep with Kin"}
            </Button>
          )}
        </div>
        <Button variant="soft" className="w-full" icon={<FileText size={16} />} onClick={() => nav.open({ name: "summary" })}>
          Doctor-visit summary
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="soft" className="w-full" icon={<Pencil size={16} />} onClick={() => setEditing(true)}>
            Edit
          </Button>
          <Button
            variant="ghost"
            className="w-full text-orange-ink"
            icon={<Trash2 size={16} />}
            onClick={async () => {
              if (!confirm("Delete this appointment?")) return;
              await db.appointments.delete(id);
              onBack();
            }}
          >
            Delete
          </Button>
        </div>
        {a && editing && <AddAppointment open={editing} day={a.at} edit={a} onClose={() => setEditing(false)} />}
      </div>
    </div>
  );
}
