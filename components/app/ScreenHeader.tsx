import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

export function ScreenHeader({ title, onBack, right, eyebrow }: { title: string; onBack?: () => void; right?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 px-5 pt-4 pb-3 @3xl:pt-10 @3xl:pb-5">
      <div className="min-w-0">
        {onBack && (
          <button onClick={onBack} className="press -ml-2 mb-1 flex h-9 items-center gap-0.5 rounded-full pr-3 pl-1 text-[15px] font-medium text-ink-soft hover:bg-btn-soft">
            <ChevronLeft size={20} /> Back
          </button>
        )}
        {eyebrow}
        <h1 className="font-display text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] @3xl:text-[38px]">{title}</h1>
      </div>
      {right}
    </header>
  );
}
