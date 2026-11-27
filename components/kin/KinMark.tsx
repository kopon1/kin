import { BODY_PATH, FACE_PATH, HIGHLIGHT_PATH, EYE, COLORS } from "./shapes";

/** Static Kin face: logo, tab icon, avatars. No limbs, no animation. */
export function KinMark({
  size = 28,
  happy = false,
  className,
  title,
}: {
  size?: number;
  happy?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="20 8 160 210"
      width={size}
      height={(size * 210) / 160}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d={BODY_PATH} fill={COLORS.body} />
      <path d={FACE_PATH} fill={COLORS.face} />
      <path d={HIGHLIGHT_PATH} fill={COLORS.highlight} />
      {happy ? (
        <g stroke={COLORS.eye} strokeWidth={7} strokeLinecap="round" fill="none">
          <path d={`M${EYE.lx - 8} ${EYE.y + 4} Q${EYE.lx} ${EYE.y - 8} ${EYE.lx + 8} ${EYE.y + 4}`} />
          <path d={`M${EYE.rx - 8} ${EYE.y + 4} Q${EYE.rx} ${EYE.y - 8} ${EYE.rx + 8} ${EYE.y + 4}`} />
        </g>
      ) : (
        <g fill={COLORS.eye}>
          <ellipse cx={EYE.lx} cy={EYE.y} rx={EYE.rxR * 1.25} ry={EYE.ryR * 1.25} />
          <ellipse cx={EYE.rx} cy={EYE.y} rx={EYE.rxR * 1.25} ry={EYE.ryR * 1.25} />
        </g>
      )}
    </svg>
  );
}

export function KinLogo({ className }: { className?: string }) {
  return (
    <span className={"inline-flex items-center gap-2 " + (className ?? "")}>
      <KinMark size={22} />
      <span className="font-display text-[22px] font-bold tracking-[-0.03em] text-ink">Kin</span>
    </span>
  );
}
