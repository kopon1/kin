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
export function FlatIcon({ name, size = 40 }: { name: "apple" | "water" | "sun" | "moon" | "sprout" | "heart" | "pill" | "walk" | "star" | "tea"; size?: number }) {
  const shapes: Record<string, React.ReactNode> = {
    apple: (
      <>
        <path d="M20 12 C14 8 7 12 8 20 C9 29 15 34 20 31 C25 34 31 29 32 20 C33 12 26 8 20 12 Z" fill="#FF5A1F" />
        <path d="M20 12 C20 8 22 6 25 5" stroke="#2B2B2B" strokeWidth={2.2} strokeLinecap="round" fill="none" />
        <path d="M21 10 C24 6 29 7 29 7 C28 11 24 12 21 10 Z" fill="#45C37B" />
        <ellipse cx={13} cy={18} rx={2} ry={3.5} fill="#FF8A5C" />
      </>
    ),
    water: (
      <>
        <path d="M20 5 C26 14 31 19 31 25 C31 31 26 35 20 35 C14 35 9 31 9 25 C9 19 14 14 20 5 Z" fill="#7EC4FF" />
        <ellipse cx={15} cy={24} rx={2} ry={4} fill="#B9DEFF" />
      </>
    ),
    sun: (
      <>
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={19} y={3} width={2.6} height={7} rx={1.3} fill="#FFB020" transform={`rotate(${i * 45} 20 20)`} />
        ))}
        <circle cx={20} cy={20} r={9} fill="#FFD27A" />
      </>
    ),
    moon: <path d="M25 6 C17 6 10 12 10 21 C10 29 17 35 25 34 C19 31 16 26 16 20 C16 14 20 9 25 6 Z" fill="#9A72F0" />,
    sprout: (
      <>
        <path d="M20 34 V18" stroke="#45C37B" strokeWidth={3} strokeLinecap="round" />
        <path d="M20 20 C12 20 9 14 9 10 C16 10 20 14 20 20 Z" fill="#45C37B" />
        <path d="M20 17 C26 17 31 13 31 7 C24 7 20 11 20 17 Z" fill="#6FD69A" />
      </>
    ),
    heart: <path d="M20 33 C12 27 6 21 6 14 C6 9 10 6 14 6 C17 6 19 8 20 10 C21 8 23 6 26 6 C30 6 34 9 34 14 C34 21 28 27 20 33 Z" fill="#FF5A1F" />,
    pill: (
      <g transform="rotate(-35 20 20)">
        <rect x={13} y={5} width={14} height={30} rx={7} fill="#fff" stroke="#ECEAE6" strokeWidth={1.5} />
        <path d="M13 20 H27 V28 A7 7 0 0 1 13 28 Z" fill="#4DACFF" />
      </g>
    ),
    walk: (
      <>
        <circle cx={22} cy={8} r={4} fill="#2B2B2B" />
        <path d="M21 13 L18 23 L24 29 M18 23 L13 33 M20 16 L27 19 M20 16 L13 20" stroke="#2B2B2B" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </>
    ),
    star: <path d="M20 5 L24 15 L35 15 L26 22 L29 33 L20 26 L11 33 L14 22 L5 15 L16 15 Z" fill="#FFD27A" strokeLinejoin="round" stroke="#FFD27A" strokeWidth={3} />,
    tea: (
      <>
        <path d="M8 16 H28 V24 C28 30 24 33 18 33 C12 33 8 30 8 24 Z" fill="#F1EAE0" />
        <path d="M28 18 C34 18 34 26 28 26" stroke="#F1EAE0" strokeWidth={3} fill="none" />
        <path d="M14 7 C12 10 16 11 14 14 M20 7 C18 10 22 11 20 14" stroke="#C9BBA6" strokeWidth={2} strokeLinecap="round" fill="none" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      {shapes[name]}
    </svg>
  );
}
