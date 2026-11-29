import { motion } from "motion/react";

/** Time-in-range ring. Green = in range, butter = above, orange = below. */
export function TIRRing({ tir, below, above, size = 116, children }: { tir: number; below: number; above: number; size?: number; children?: React.ReactNode }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const segs = [
    { v: tir, color: "#45C37B" },
    { v: above, color: "#FFD27A" },
    { v: below, color: "#FF5A1F" },
  ];
  // Flat ends with an equal small gap between colours, so segments line up exactly.
  const shown = segs.filter((s) => s.v > 0);
  const GAP = shown.length > 1 ? 2.2 : 0;
  let offset = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 110 110" width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={55} cy={55} r={r} fill="none" stroke="#ECEAE6" strokeWidth={11} />
        {shown.map((s, i) => {
          const len = (s.v / 100) * c;
          const start = offset + GAP / 2;
          const el = (
            <motion.circle
              key={s.color}
              cx={55}
              cy={55}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={11}
              strokeLinecap="butt"
              strokeDasharray={`${Math.max(0.5, len - GAP)} ${c}`}
              initial={{ strokeDashoffset: -start + len }}
              animate={{ strokeDashoffset: -start }}
              transition={{ duration: 1, ease: [0.19, 1, 0.22, 1], delay: 0.1 + i * 0.08 }}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function Progress({ value, color = "#4DACFF", label }: { value: number; color?: string; label: string }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, value * 100)}%` }} transition={{ duration: 0.9, ease: [0.19, 1, 0.22, 1] }} />
    </div>
  );
}
