/* Original flat companions and confetti for Kin's world.
 * Each part is an SVG <g> centered near 0,0 so it can be placed inside a bigger scene,
 * or wrapped by <Standalone>. Flat fills with cel shading (darker crescent lower-right),
 * charcoal noodle limbs that sway, dot eyes that blink. Motion is CSS (globals.css, buddy-*).
 */
import { cloneElement, useId, type ReactElement, type ReactNode, type SVGProps } from "react";
import { STAR_D, SPARKLE_D } from "@/components/kin/Kin";

const INK = "#2B2B2B";
export const PALETTE = {
  sky: "#7EC4FF",
  blue: "#4DACFF",
  green: "#45C37B",
  orange: "#FF5A1F",
  butter: "#FFD27A",
  cream: "#F1EAE0",
  pink: "#FF8FB1",
  white: "#FFFFFF",
};

type G = SVGProps<SVGGElement> & { x?: number; y?: number; s?: number; r?: number };
function T({ x = 0, y = 0, s = 1, r = 0, children, ...rest }: G & { children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} {...rest}>
      {children}
    </g>
  );
}

/** Dot eyes that blink every few seconds (CSS `buddy-blink`, staggered by `delay`). */
function DotEyes({ dx = 7, y = 0, r = 2.6, happy = false, delay = 0 }: { dx?: number; y?: number; r?: number; happy?: boolean; delay?: number }) {
  if (happy)
    return (
      <g stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none">
        <path d={`M${-dx - 3.5} ${y + 1.5} Q${-dx} ${y - 3.5} ${-dx + 3.5} ${y + 1.5}`} />
        <path d={`M${dx - 3.5} ${y + 1.5} Q${dx} ${y - 3.5} ${dx + 3.5} ${y + 1.5}`} />
      </g>
    );
  return (
    <g fill={INK} className="buddy-blink" style={{ animationDelay: `${delay}s` }}>
      <ellipse cx={-dx} cy={y} rx={r} ry={r * 1.3} />
      <ellipse cx={dx} cy={y} rx={r} ry={r * 1.3} />
    </g>
  );
}

const limb = { stroke: INK, strokeWidth: 5, strokeLinecap: "round" as const, fill: "none" };

/** A noodle arm that swings from its shoulder (CSS `buddy-wave`). Drawn behind the body. */
function Arm({ d, wave = false, delay = 0 }: { d: string; wave?: boolean; delay?: number }) {
  return <path d={d} {...limb} className={wave ? "buddy-wave" : "buddy-sway"} style={{ animationDelay: `${delay}s` }} />;
}

/** Flat cel shading: the shape in a darker tone, with a lit copy shifted up-left on top and
 *  clipped to the shape, so a crescent of shade is left on the lower-right edge. */
export function Shaded({ shape, fill, shade, dx = -5, dy = -5 }: { shape: ReactElement<SVGProps<SVGElement>>; fill: string; shade: string; dx?: number; dy?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <g>
      <clipPath id={id}>{shape}</clipPath>
      {cloneElement(shape, { fill: shade })}
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${dx} ${dy})`}>{cloneElement(shape, { fill })}</g>
      </g>
    </g>
  );
}

const SHADE = {
  orange: "#E2450E",
  white: "#E9E4DC",
  sky: "#5FB0F2",
  glass: "#CFE4F7",
  butter: "#F2B94F",
};

/** Pill capsule with arms and legs */
export function PillBuddy(p: G) {
  return (
    <T {...p}>
      <Arm d="M-14 -2 Q-28 2 -32 14" delay={0.3} />
      <Arm d="M14 -8 Q28 -16 31 -30" wave delay={0.9} />
      <path d="M-6 26 Q-8 36 -12 42" {...limb} />
      <path d="M6 26 Q9 36 12 41" {...limb} />
      <rect x={-19} y={38} width={13} height={7} rx={3.5} fill={PALETTE.butter} />
      <rect x={7} y={37} width={13} height={7} rx={3.5} fill={PALETTE.butter} />
      <g transform="rotate(-18)">
        <Shaded shape={<rect x={-18} y={-34} width={36} height={68} rx={18} />} fill={PALETTE.white} shade={SHADE.white} dx={-4} dy={-3} />
        <Shaded shape={<path d="M-18 0 H18 V16 A18 18 0 0 1 -18 16 Z" />} fill={PALETTE.orange} shade={SHADE.orange} dx={-4} dy={-3} />
        <rect x={-11} y={-26} width={5} height={16} rx={2.5} fill={PALETTE.white} opacity={0.9} />
        <rect x={-18} y={-34} width={36} height={68} rx={18} fill="none" stroke="#E4DFD6" strokeWidth={2} />
      </g>
      <DotEyes y={-10} dx={6} delay={0.4} />
    </T>
  );
}

const HEART_D =
  "M0 30 C-8 24 -34 8 -34 -10 C-34 -24 -24 -32 -14 -32 C-7 -32 -2 -28 0 -23 C2 -28 7 -32 14 -32 C24 -32 34 -24 34 -10 C34 8 8 24 0 30 Z";

/** Heart buddy */
export function HeartBuddy({ happy = true, ...p }: G & { happy?: boolean }) {
  return (
    <T {...p}>
      <Arm d="M-28 6 Q-40 12 -42 26" delay={0.2} />
      <Arm d="M28 0 Q42 -6 46 -20" wave delay={1.4} />
      <Shaded shape={<path d={HEART_D} />} fill={PALETTE.orange} shade={SHADE.orange} dx={-5} dy={-5} />
      <path d="M-24 -16 C-24 -22 -20 -26 -15 -26" stroke="#FF8A5C" strokeWidth={5} strokeLinecap="round" fill="none" />
      <DotEyes y={-6} dx={8} happy={happy} delay={1.1} />
    </T>
  );
}

/** Little calendar page */
export function CalendarBuddy(p: G) {
  return (
    <T {...p}>
      <Arm d="M-28 8 Q-42 12 -44 24" delay={0.6} />
      <Arm d="M28 8 Q42 2 45 -12" wave delay={0.1} />
      <Shaded shape={<rect x={-30} y={-28} width={60} height={58} rx={14} />} fill={PALETTE.white} shade={SHADE.white} dx={-5} dy={-4} />
      <Shaded
        shape={<path d="M-30 -14 V-16 A12 12 0 0 1 -18 -28 H18 A12 12 0 0 1 30 -16 V-10 H-30 Z" />}
        fill={PALETTE.orange}
        shade={SHADE.orange}
        dx={-4}
        dy={-3}
      />
      <rect x={-30} y={-28} width={60} height={58} rx={14} fill="none" stroke="#E4DFD6" strokeWidth={2} />
      <rect x={-16} y={-36} width={6} height={14} rx={3} fill={INK} />
      <rect x={10} y={-36} width={6} height={14} rx={3} fill={INK} />
      <DotEyes y={6} dx={9} delay={2.2} />
      <path d="M-5 16 Q0 20 5 16" stroke={INK} strokeWidth={2.6} strokeLinecap="round" fill="none" />
    </T>
  );
}

/** Water glass */
export function GlassBuddy(p: G) {
  return (
    <T {...p}>
      <Arm d="M-20 6 Q-32 10 -34 22" delay={0.8} />
      <Arm d="M20 6 Q32 0 35 -12" wave delay={2} />
      <path d="M-24 -30 L24 -30 L18 32 Q17 38 11 38 L-11 38 Q-17 38 -18 32 Z" fill="#E5F2FF" />
      <Shaded
        shape={<path d="M-21.5 -6 L21.5 -6 L18 32 Q17 38 11 38 L-11 38 Q-17 38 -18 32 Z" />}
        fill={PALETTE.sky}
        shade={SHADE.sky}
        dx={-5}
        dy={-4}
      />
      <path d="M-21.5 -6 Q-11 -10 0 -6 T21.5 -6" fill="none" stroke="#B8DDFF" strokeWidth={2.5} strokeLinecap="round" className="buddy-ripple" />
      <rect x={-17} y={-24} width={5} height={14} rx={2.5} fill="#fff" />
      <DotEyes y={10} dx={7} delay={1.6} />
    </T>
  );
}

/** Star buddy */
export function StarBuddy(p: G) {
  return (
    <T {...p}>
      <g transform="scale(1.6)">
        <Shaded shape={<path d={STAR_D} />} fill={PALETTE.butter} shade={SHADE.butter} dx={-2.5} dy={-2.5} />
      </g>
      <DotEyes y={2} dx={6} r={2.2} happy />
    </T>
  );
}

/** Bee with wings */
export function Bee(p: G) {
  return (
    <T {...p}>
      <ellipse cx={-4} cy={-14} rx={8} ry={10} fill={PALETTE.cream} transform="rotate(-20 -4 -14)" />
      <ellipse cx={6} cy={-15} rx={7} ry={9} fill={PALETTE.cream} transform="rotate(15 6 -15)" />
      <Shaded shape={<rect x={-18} y={-11} width={36} height={22} rx={11} />} fill={PALETTE.butter} shade={SHADE.butter} dx={-3} dy={-3} />
      <path d="M2 -11 H8 V11 H2 Z M11 -10 H15 V10 H11 Z" fill={PALETTE.orange} />
      <path d="M18 0 L25 -3 L25 3 Z" fill={INK} />
      <circle cx={-10} cy={-2} r={2} fill={INK} />
      <circle cx={-4} cy={-2} r={2} fill={INK} />
    </T>
  );
}

/** Plate with food (meal) */
export function PlateBuddy(p: G) {
  return (
    <T {...p}>
      <Shaded shape={<ellipse cx={0} cy={6} rx={36} ry={14} />} fill={PALETTE.white} shade={SHADE.white} dx={-3} dy={-4} />
      <ellipse cx={0} cy={6} rx={36} ry={14} fill="none" stroke="#ECEAE6" strokeWidth={2} />
      <circle cx={-10} cy={-2} r={10} fill={PALETTE.green} />
      <circle cx={8} cy={-4} r={9} fill={PALETTE.orange} />
      <ellipse cx={14} cy={4} rx={8} ry={5} fill={PALETTE.butter} />
    </T>
  );
}

// ── Confetti set ─────────────────────────────────────────────────────────
export function Star({ fill = PALETTE.butter, ...p }: G & { fill?: string }) {
  return (
    <T {...p}>
      <path d={STAR_D} fill={fill} />
    </T>
  );
}
export function Sparkle({ fill = PALETTE.butter, ...p }: G & { fill?: string }) {
  return (
    <T {...p}>
      <path d={SPARKLE_D} fill={fill} />
    </T>
  );
}
export function Dot({ fill = PALETTE.green, size = 6, ...p }: G & { fill?: string; size?: number }) {
  return (
    <T {...p}>
      <circle r={size} fill={fill} />
    </T>
  );
}
export function Backdrop({ size = 80, fill = "#F4EFE7", ...p }: G & { size?: number; fill?: string }) {
  return (
    <T {...p}>
      <circle r={size} fill={fill} />
    </T>
  );
}
export function Flower({ petal = PALETTE.sky, center = PALETTE.butter, ...p }: G & { petal?: string; center?: string }) {
  return (
    <T {...p}>
      {Array.from({ length: 6 }).map((_, i) => (
        <circle key={i} cx={Math.round(Math.cos((i * Math.PI) / 3) * 1400) / 100} cy={Math.round(Math.sin((i * Math.PI) / 3) * 1400) / 100} r={10} fill={petal} />
      ))}
      <circle r={9} fill={center} />
    </T>
  );
}
export function Petal({ fill = PALETTE.pink, ...p }: G & { fill?: string }) {
  return (
    <T {...p}>
      <path d="M0 -12 C8 -6 8 6 0 12 C-8 6 -8 -6 0 -12 Z" fill={fill} />
    </T>
  );
}
/** Cream motion trail with a small loop */
export function Trail({ d, className, width = 6 }: { d?: string; className?: string; width?: number }) {
  return (
    <path
      className={className}
      d={d ?? "M0 0 C40 -30 90 -30 120 -4 C140 14 120 36 106 22 C94 10 120 -6 150 -2 C190 4 220 20 240 40"}
      stroke={PALETTE.cream}
      strokeWidth={width}
      strokeLinecap="round"
      fill="none"
    />
  );
}

export function Standalone({
  children,
  size = 96,
  vb = "-50 -50 100 100",
  label,
}: {
  children: ReactNode;
  size?: number;
  vb?: string;
  label?: string;
}) {
  return (
    <svg viewBox={vb} width={size} height={size} role={label ? "img" : undefined} aria-label={label} aria-hidden={!label}>
      {children}
    </svg>
  );
}
