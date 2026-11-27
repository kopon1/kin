import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { Printer, Share2, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { generateDoctorSummary } from "@/lib/assistant";
import { useOnline, useProfile } from "@/lib/hooks";
import { fmtDay } from "@/lib/time";
import type { ReportSection, Source } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { Kin } from "@/components/kin/Kin";
import { ScreenHeader } from "../ScreenHeader";

function renderBody(body: string) {
  const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
  const bullets = lines.every((l) => /^[-*•]/.test(l));
  const clean = (l: string) => l.replace(/^[-*•]\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1");
  if (bullets) return <ul className="list-disc space-y-1 pl-5">{lines.map((l, i) => <li key={i}>{clean(l)}</li>)}</ul>;
  return lines.map((l, i) => <p key={i} className={/^[-*•]/.test(l) ? "pl-3" : ""}>{/^[-*•]/.test(l) ? "• " : ""}{clean(l)}</p>);
}

export function Summary({ onBack }: { onBack: () => void }) {
  const profile = useProfile();
  const online = useOnline();
  const [days, setDays] = useState(14);
  const [sections, setSections] = useState<ReportSection[]>([]);
  const [source, setSource] = useState<Source | null>(null);
  const [short, setShort] = useState(false);
  const [busy, setBusy] = useState(false);
  const [generatedAt, setGeneratedAt] = useState(0);
  const last = useLiveQuery(() => db.reports.orderBy("createdAt").reverse().first(), []);

  const run = async () => {
    setBusy(true);
    setGeneratedAt(Date.now());
    setSections([]);
    setSource(null);
    const r = await generateDoctorSummary(days, (s, src) => {
      setSections(s);
      if (src) setSource(src);
    });
    setSections(r.sections);
    setSource(r.source);
    setShort(!!r.short);
    setGeneratedAt(Date.now());
    setBusy(false);
  };

  const shown = sections.length ? sections : last?.sections ?? [];
  const shownSource = sections.length ? source : last?.source;
  const asText = () =>
    `Kin doctor-visit summary for ${profile?.name ?? ""} (last ${days} days, ${new Date().toLocaleDateString()})\n\n` +
    shown.map((s) => `${s.title}\n${s.body}`).join("\n\n") +
    "\n\nGenerated from patient-logged data by Kin. Not medical advice.";

  return (
    <div className="pb-10">
      <div className="no-print"><ScreenHeader title="Doctor summary" onBack={onBack} /></div>
      <div className="space-y-4 px-4">
        <div className="no-print rounded-[28px] bg-[#fff6e5] p-5">
          <div className="flex items-start gap-3">
            <div className="-mt-1 -ml-1"><Kin size={60} mood={busy ? "thinking" : shown.length ? "happy" : "idle"} /></div>
            <div>
              <p className="font-display text-[18px] font-semibold">Ready for your visit</p>
              <p className="text-[14px] text-ink-soft">Kin turns your logs into a one-page summary for your care team. This uses the cloud model when you ask; your data is sent only for this.</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            {[7, 14, 30].map((d) => <Chip key={d} selected={days === d} onClick={() => setDays(d)}>{d} days</Chip>)}
          </div>
          <Button className="mt-3 w-full" icon={<Sparkles size={16} />} onClick={run} disabled={busy}>
            {busy ? "Assembling…" : shown.length ? "Regenerate" : "Create summary"}
          </Button>
          {!online && <p className="mt-2 text-[12.5px] text-amber-ink">You&apos;re offline, so Kin will write a shorter on-device version.</p>}
        </div>

        {shown.length > 0 && (
          <article className="rounded-[28px] p-5 ring-1 ring-line print:ring-0" aria-label="Summary">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display text-[20px] font-semibold">{profile?.name ?? "Patient"}</p>
                <p className="text-[12.5px] text-ink-soft">
                  {profile?.diabetesType.replace("type", "Type ")} · last {sections.length ? days : last?.rangeDays} days · {fmtDay(last && !sections.length ? last.createdAt : generatedAt || last?.createdAt || 0)}
                </p>
              </div>
              {shownSource && <SourceBadge source={shownSource} />}
            </div>
            {(short || shownSource === "on_device") && <p className="mb-3 rounded-[14px] bg-[#fff6e5] px-3 py-2 text-[12.5px] text-amber-ink">Short on-device version: the cloud model wasn&apos;t reachable.</p>}
            {shownSource === "local_rules" && <p className="mb-3 rounded-[14px] bg-btn-soft px-3 py-2 text-[12.5px] text-ink-soft">Built from your numbers by Kin&apos;s offline rules (no AI available).</p>}
            <div className="space-y-4">
              <AnimatePresence initial={false}>
                {shown.map((s, i) => (
                  <motion.section key={s.title + i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.19, 1, 0.22, 1] }}>
                    <h3 className="mb-1 text-[13px] font-semibold tracking-wide text-orange-ink uppercase">{s.title}</h3>
                    <div className="space-y-1 text-[14.5px] leading-[1.55]">{renderBody(s.body)}</div>
                  </motion.section>
                ))}
              </AnimatePresence>
            </div>
            <p className="mt-5 border-t border-line pt-3 text-[11.5px] text-ink-soft">Generated from patient-logged data by Kin. Not medical advice; numbers come from self-reported readings.</p>
          </article>
        )}
        {shown.length > 0 && !busy && (
          <div className="no-print flex gap-2">
            <Button
              variant="soft"
              className="flex-1"
              icon={<Share2 size={16} />}
              onClick={async () => {
                const t = asText();
                if (navigator.share) await navigator.share({ title: "Kin summary", text: t }).catch(() => {});
                else {
                  await navigator.clipboard.writeText(t);
                  alert("Summary copied to clipboard");
                }
              }}
            >
              Share
            </Button>
            <Button variant="soft" className="flex-1" icon={<Printer size={16} />} onClick={() => window.print()}>Print</Button>
          </div>
        )}
      </div>
    </div>
  );
}
