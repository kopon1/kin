import { Shaded } from "./Companions";
/* Original flat "emoji" stand-ins (placeholders for Fluent Emoji 3D, see docs/TODO-FOR-ME.md). */
const INK = "#2B2B2B";

export function MoodFace({ level, size = 40 }: { level: 1 | 2 | 3 | 4 | 5; size?: number }) {
  const fill = ["#FFB08A", "#FFC98A", "#FFD27A", "#B8E3A0", "#8FD9AE"][level - 1];
  const mouth = [
    "M13 27 Q20 21 27 27",
    "M14 26 Q20 23 26 26",
    "M14 25 L26 25",
    "M14 24 Q20 28 26 24",
    "M12 23 Q20 31 28 23",
  ][level - 1];
  const label = ["Very low", "Low", "Okay", "Good", "Great"][level - 1];
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} role="img" aria-label={label}>
      <circle cx={20} cy={20} r={18} fill={fill} />
      {level === 5 ? (
        <g stroke={INK} strokeWidth={2.4} strokeLinecap="round" fill="none">
          <path d="M11 17 Q14 13 17 17" />
          <path d="M23 17 Q26 13 29 17" />
        </g>
      ) : (
        <g fill={INK}>
          <ellipse cx={14} cy={16.5} rx={2} ry={2.6} />
          <ellipse cx={26} cy={16.5} rx={2} ry={2.6} />
        </g>
      )}
      <path d={mouth} stroke={INK} strokeWidth={2.4} strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Small flat icons for the landing carousel and log types */
/* Flat icons in the same style as the buddies: filled shapes, cel shading (darker crescent on the
 * lower-right via <Shaded>), a small highlight, rounded joins, all sized to ~30 of the 40 box. */
export function FlatIcon({ name, size = 40 }: { name: "apple" | "water" | "sun" | "moon" | "sprout" | "heart" | "pill" | "walk" | "star" | "tea"; size?: number }) {
  const hi = (d: string, c = "#fff", o = 0.55) => <path d={d} stroke={c} strokeOpacity={o} strokeWidth={2.4} strokeLinecap="round" fill="none" />;
  const shapes: Record<string, React.ReactNode> = {
    apple: (
      <>
        <path d="M20 11.5 C20 8 21.5 5.8 24.5 4.8" stroke="#5B3A1E" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        <Shaded shape={<path d="M21 10 C23.5 5.8 29.5 5.6 31 6.4 C30 11 25 12.4 21 10 Z" />} fill="#45C37B" shade="#2FA862" dx={-1.5} dy={-1.5} />
        <Shaded shape={<path d="M20 12.5 C13.5 8.6 6.5 12.4 7.4 20.8 C8.3 29.4 14.6 35.4 20 32.2 C25.4 35.4 31.7 29.4 32.6 20.8 C33.5 12.4 26.5 8.6 20 12.5 Z" />} fill="#FF5A1F" shade="#D9400C" dx={-3} dy={-3} />
        {hi("M12 17.5 C11.6 20 12 22.6 13 24.6")}
      </>
    ),
    water: (
      <>
        <Shaded shape={<path d="M20 4.5 C26.5 13.5 31.5 19 31.5 25 C31.5 31.4 26.4 35.5 20 35.5 C13.6 35.5 8.5 31.4 8.5 25 C8.5 19 13.5 13.5 20 4.5 Z" />} fill="#7EC4FF" shade="#4FA6EE" dx={-3} dy={-3} />
        {hi("M14.2 22.5 C13.6 25 14 27.6 15.4 29.4", "#fff", 0.75)}
      </>
    ),
    sun: (
      <>
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={18.6} y={2.5} width={2.8} height={6.5} rx={1.4} fill="#FFB020" transform={`rotate(${i * 45} 20 20)`} />
        ))}
        <Shaded shape={<circle cx={20} cy={20} r={9.5} />} fill="#FFD27A" shade="#F5B13A" dx={-2.5} dy={-2.5} />
        {hi("M15.4 17.6 C16 16 17.2 14.9 18.8 14.4")}
      </>
    ),
    moon: (
      <>
        <Shaded shape={<path d="M26 5.5 C17.4 5.5 9.5 12 9.5 21 C9.5 29.6 16.6 35.8 25.4 34.6 C19 31.6 15.6 26.4 15.6 20.2 C15.6 13.8 19.8 8.6 26 5.5 Z" />} fill="#9A72F0" shade="#7651D9" dx={-2.5} dy={-2.5} />
        <circle cx={28} cy={13} r={1.6} fill="#FFD27A" />
        <circle cx={31.5} cy={21} r={1.1} fill="#FFD27A" />
      </>
    ),
    sprout: (
      <>
        <path d="M20 34 V19" stroke="#2FA862" strokeWidth={3.2} strokeLinecap="round" />
        <Shaded shape={<path d="M20 21 C11.5 21 8 14.6 8 9.6 C15.8 9.6 20 14 20 21 Z" />} fill="#45C37B" shade="#2FA862" dx={-2} dy={-2} />
        <Shaded shape={<path d="M20 18 C26.6 18 32 13.6 32 6.6 C24.6 6.6 20 11 20 18 Z" />} fill="#6FD69A" shade="#45C37B" dx={-2} dy={-2} />
        <ellipse cx={20} cy={34.5} rx={7} ry={1.8} fill="#2FA862" opacity={0.25} />
      </>
    ),
    heart: (
      <>
        <Shaded shape={<path d="M20 33.5 C11.6 27.6 5.5 21.6 5.5 14.4 C5.5 9.2 9.4 5.8 13.8 5.8 C16.8 5.8 18.9 7.6 20 10 C21.1 7.6 23.2 5.8 26.2 5.8 C30.6 5.8 34.5 9.2 34.5 14.4 C34.5 21.6 28.4 27.6 20 33.5 Z" />} fill="#FF5A1F" shade="#D9400C" dx={-3} dy={-3} />
        {hi("M10.4 13.6 C10.6 11.6 11.8 10.4 13.6 10")}
      </>
    ),
    pill: (
      <g transform="rotate(-38 20 20)">
        <Shaded shape={<rect x={12.5} y={4} width={15} height={32} rx={7.5} />} fill="#FFFFFF" shade="#E6E0D6" dx={-2} dy={-2} />
        <Shaded shape={<path d="M12.5 20 H27.5 V28.5 A7.5 7.5 0 0 1 12.5 28.5 Z" />} fill="#4DACFF" shade="#2F8FE6" dx={-2} dy={-2} />
        <rect x={12.5} y={4} width={15} height={32} rx={7.5} fill="none" stroke="#DCD5CA" strokeWidth={1.2} />
        {hi("M16 9 V15", "#fff", 0.9)}
      </g>
    ),
    walk: (
      <>
        {/* sneaker = activity */}
        <Shaded shape={<path d="M6 27 C6 22 8 18.5 11 16.5 L14.5 14 C16 16.5 18.6 17.6 21.4 17.2 L23.5 19.6 C26.8 20.6 32 22 33.6 25 C34.4 26.6 34 28.5 32.4 29 H8.6 C7 29 6 28.4 6 27 Z" />} fill="#45C37B" shade="#2FA862" dx={-2.5} dy={-2.5} />
        <path d="M6.4 29 H33.4 C33.6 30.6 32.6 32 31 32 H9 C7.4 32 6.2 30.8 6.4 29 Z" fill="#fff" stroke="#DCD5CA" strokeWidth={1} />
        <path d="M15.5 19.6 L18 19.2 M17.2 22 L19.8 21.6" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" />
      </>
    ),
    star: (
      <>
        <Shaded
          shape={<path d="M20 4.5 C21 4.5 21.6 5.2 22 6.2 L24.8 13.4 L32.4 13.8 C34.6 14 35.4 16.6 33.8 18 L27.8 22.9 L29.9 30.4 C30.4 32.6 28.1 34.2 26.2 33 L20 28.7 L13.8 33 C11.9 34.2 9.6 32.6 10.1 30.4 L12.2 22.9 L6.2 18 C4.6 16.6 5.4 14 7.6 13.8 L15.2 13.4 L18 6.2 C18.4 5.2 19 4.5 20 4.5 Z" />}
          fill="#FFD27A"
          shade="#F2B13A"
          dx={-2.5}
          dy={-2.5}
        />
        {hi("M14 17.4 L16.4 17.2")}
      </>
    ),
    tea: (
      <>
        <path d="M14 4.5 C12 7.5 16 9 14 12 M20 4.5 C18 7.5 22 9 20 12" stroke="#B9A68C" strokeWidth={2} strokeLinecap="round" fill="none" />
        <path d="M28 17.5 C34.5 17.5 34.5 27 28 27" stroke="#E9845A" strokeWidth={3.2} strokeLinecap="round" fill="none" />
        <Shaded shape={<path d="M7.5 15 H29.5 V24.5 C29.5 31 25 35 18.5 35 C12 35 7.5 31 7.5 24.5 Z" />} fill="#FF8A5C" shade="#E2683A" dx={-2.5} dy={-2.5} />
        <ellipse cx={18.5} cy={15} rx={11} ry={2.4} fill="#7A4A2A" />
        {hi("M11.5 20 V26")}
      </>
    ),
  };
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      {shapes[name]}
    </svg>
  );
}
