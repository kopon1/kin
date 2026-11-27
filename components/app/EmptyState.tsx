import type { ReactNode } from "react";
import { Kin, type KinMood } from "@/components/kin/Kin";

export function EmptyState({ title, body, mood = "idle", action }: { title: string; body: string; mood?: KinMood; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[28px] bg-bg-soft px-6 py-8 text-center">
      <Kin size={92} mood={mood} />
      <p className="mt-2 font-display text-[18px] font-semibold">{title}</p>
      <p className="mt-1 max-w-[260px] text-[14px] text-ink-soft">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
