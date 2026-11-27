"use client";
import { useState } from "react";
import { Bell, Check, Droplets, Pill, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { IconCircle } from "@/components/ui/IconCircle";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Field, Input, Select } from "@/components/ui/Field";
import { SourceBadge, MemoryChip } from "@/components/ui/SourceBadge";
import { TabBar, type Tab } from "@/components/app/TabBar";
import { KinLogo, KinMark } from "@/components/kin/KinMark";

const tokens = [
  ["--bg", "#FFFFFF"], ["--bg-soft", "#F8F7F4"], ["--line", "#ECEAE6"], ["--ink", "#2E2D2C"],
  ["--ink-soft", "#6B6A67"], ["--charcoal", "#2B2B2B"], ["--btn", "#111111"], ["--btn-soft", "#F2F1EE"],
  ["--sky", "#7EC4FF"], ["--blue", "#4DACFF"], ["--green", "#45C37B"], ["--orange", "#FF5A1F"],
  ["--butter", "#FFD27A"], ["--cream", "#F1EAE0"], ["--kin-body", "#8CC8FF"], ["--kin-face", "#5AAEFF"],
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-14">
      <h2 className="text-h3 mb-6">{title}</h2>
      {children}
    </section>
  );
}

export default function Styleguide() {
  const [tab, setTab] = useState<Tab>("home");
  const [sel, setSel] = useState("Breakfast");
  return (
    <main className="mx-auto max-w-[1080px] px-6 py-16">
      <KinLogo />
      <h1 className="text-hero mt-8">Styleguide</h1>
      <p className="text-body mt-4 max-w-xl text-ink-soft">
        Kin&apos;s tokens and components. Family-school minimalism: warm greys, black pills, flat fills, almost no shadows.
      </p>

      <Section title="Colors">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {tokens.map(([n, v]) => (
            <div key={n}>
              <div className="h-20 rounded-[18px] ring-1 ring-line" style={{ background: v }} />
              <p className="mt-2 text-[13px] font-medium">{n}</p>
              <p className="text-[12px] text-ink-soft">{v}</p>
            </div>
          ))}
        </div>
        <p className="text-small mt-6 text-ink-soft">Glucose colors carry meaning only:</p>
        <div className="mt-2 flex gap-2">
          <Chip tone="green">In range 112</Chip>
          <Chip tone="amber">Above range 214</Chip>
          <Chip tone="orange">Low 64</Chip>
        </div>
      </Section>

      <Section title="Type">
        <div className="space-y-5">
          <p className="text-hero">Your health, remembered.</p>
          <p className="text-h2">Diabetes care in a whole new way.</p>
          <p className="text-h3">Card title 22</p>
          <p className="text-body text-ink-soft">Body 18 in Inter. Kin remembers your meds, meals and routines.</p>
          <p className="text-small text-ink-soft">Small 14: metadata, timestamps, hints.</p>
          <div className="flex flex-wrap gap-6">
            <Eyebrow color="blue">Private by design</Eyebrow>
            <Eyebrow color="green">Memory</Eyebrow>
            <Eyebrow color="orange">Proactive</Eyebrow>
            <Eyebrow color="amber">Doctor-ready</Eyebrow>
            <Eyebrow color="purple">Friendly</Eyebrow>
          </div>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">Open Kin</Button>
          <Button size="lg" variant="soft">Try the demo</Button>
          <Button>Primary</Button>
          <Button variant="soft">Soft</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Reset data</Button>
          <Button size="sm">Small</Button>
          <Button size="sm" variant="soft" icon={<Plus size={16} />}>Add</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Section>

      <Section title="Cards">
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="p-6">
            <h3 className="text-h3">Soft card</h3>
            <p className="text-small mt-2 text-ink-soft">#F8F7F4 fill, 28px radius, no shadow.</p>
          </Card>
          <Card tone="line" className="p-6">
            <h3 className="text-h3">Line card</h3>
            <p className="text-small mt-2 text-ink-soft">White with a hairline. For lists in the app.</p>
          </Card>
          <Card className="flex items-center justify-center p-6">
            <Card tone="white" className="w-full rounded-[20px] p-4">
              <div className="flex items-center gap-3">
                <IconCircle tone="blue"><Send size={17} /></IconCircle>
                <div>
                  <p className="font-medium">Floating panel</p>
                  <p className="text-small text-ink-soft">Only floating UI gets a shadow</p>
                </div>
              </div>
            </Card>
          </Card>
        </div>
      </Section>

      <Section title="Chips, icons and badges">
        <div className="flex flex-wrap items-center gap-2">
          {["Breakfast", "Lunch", "Dinner", "Snack"].map((c) => (
            <Chip key={c} selected={sel === c} onClick={() => setSel(c)}>{c}</Chip>
          ))}
          <Chip tone="blue" icon={<Droplets size={14} />}>Water</Chip>
          <Chip tone="purple">Memory</Chip>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <IconCircle tone="blue"><Send size={17} /></IconCircle>
          <IconCircle tone="green"><Check size={17} /></IconCircle>
          <IconCircle tone="orange"><Bell size={17} /></IconCircle>
          <IconCircle tone="butter"><Pill size={17} /></IconCircle>
          <IconCircle tone="purple"><Droplets size={17} /></IconCircle>
          <SourceBadge source="on_device" ms={420} />
          <SourceBadge source="in_cloud" ms={1300} />
          <SourceBadge source="local_rules" />
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <MemoryChip kind="logged" text="Glucose 128 mg/dL" />
          <MemoryChip kind="remembered" text="walks after dinner" />
        </div>
      </Section>

      <Section title="Inputs">
        <div className="grid max-w-xl gap-4">
          <Field label="Your name">{(id) => <Input id={id} placeholder="Maya" />}</Field>
          <Field label="Glucose units" hint="You can change this later in Settings.">
            {(id) => (
              <Select id={id} defaultValue="mgdl">
                <option value="mgdl">mg/dL</option>
                <option value="mmol">mmol/L</option>
              </Select>
            )}
          </Field>
        </div>
      </Section>

      <Section title="Tab bar">
        <div className="mx-auto max-w-[393px] overflow-hidden rounded-[28px] bg-bg-soft pt-24 ring-1 ring-line">
          <TabBar active={tab} onChange={setTab} />
        </div>
        <div className="mt-6 flex items-end gap-4">
          <KinMark size={24} /><KinMark size={40} /><KinMark size={64} happy />
        </div>
      </Section>
    </main>
  );
}
