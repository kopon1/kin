import { useId } from "react";

type Look = { bg: [string, string]; skin: [string, string, string]; neck: [string, string]; ear: string; shade: string; nose: string; hair: [string, string]; hairFront: [string, string, string]; shirt: [string, string]; collar: string; long: boolean; bun?: boolean; stubble?: boolean; earrings: boolean };
const LOOKS: Record<string, Look> = {
  Maya: { bg: ["#FFE7A8", "#FFC85C"], skin: ["#E0A57C", "#C88A60", "#A86E48"], neck: ["#9C6440", "#BC7F57"], ear: "#B97A52", shade: "#9C6440", nose: "#A0633F", hair: ["#4A3226", "#24170F"], hairFront: ["#5C3E2E", "#3A271C", "#24170F"], shirt: ["#7CC2FF", "#3D97F0"], collar: "#2E86E0", long: true, earrings: true },
  Daniel: { bg: ["#FFD3C2", "#FF9F7A"], skin: ["#F2C4A0", "#DDA57F", "#C08660"], neck: ["#B9805C", "#D39B75"], ear: "#D29872", shade: "#B9805C", nose: "#B77650", hair: ["#3A3A3A", "#1C1C1C"], hairFront: ["#4A4A4A", "#2C2C2C", "#1A1A1A"], shirt: ["#6E7F8F", "#46566A"], collar: "#3A4858", long: false, stubble: true, earrings: false },
  Rosa: { bg: ["#C9F0D7", "#7FD6A1"], skin: ["#B07A52", "#956240", "#7A4D30"], neck: ["#6E4528", "#8C5A38"], ear: "#8A5A3A", shade: "#6E4528", nose: "#6E4126", hair: ["#2A1A12", "#120A06"], hairFront: ["#33201A", "#22140D", "#120A06"], shirt: ["#FF9A6B", "#FF6A33"], collar: "#E0552A", long: false, bun: true, earrings: true },
};
export const hasDemoFace = (name?: string) => !!name && name in LOOKS;
export const MayaAvatar = ({ size = 44 }: { size?: number }) => <DemoAvatar name="Maya" size={size} />;

/** Original avatars for the sample patients: soft 3D shading, drawn in SVG (no third-party art). */
export function DemoAvatar({ name, size = 44 }: { name: string; size?: number }) {
  const L = LOOKS[name] ?? LOOKS.Maya;
  const u = useId().replace(/:/g, "");
  const id = (n: string) => `${u}-${n}`;
  const url = (n: string) => `url(#${id(n)})`;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={name}>
      <defs>
        <radialGradient id={id("bg")} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor={L.bg[0]} />
          <stop offset="1" stopColor={L.bg[1]} />
        </radialGradient>
        <radialGradient id={id("skin")} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor={L.skin[0]} />
          <stop offset="0.65" stopColor={L.skin[1]} />
          <stop offset="1" stopColor={L.skin[2]} />
        </radialGradient>
        <linearGradient id={id("neck")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={L.neck[0]} />
          <stop offset="1" stopColor={L.neck[1]} />
        </linearGradient>
        <linearGradient id={id("hair")} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={L.hair[0]} />
          <stop offset="1" stopColor={L.hair[1]} />
        </linearGradient>
        <linearGradient id={id("hairFront")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={L.hairFront[0]} />
          <stop offset="0.6" stopColor={L.hairFront[1]} />
          <stop offset="1" stopColor={L.hairFront[2]} />
        </linearGradient>
        <linearGradient id={id("shirt")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={L.shirt[0]} />
          <stop offset="1" stopColor={L.shirt[1]} />
        </linearGradient>
        <radialGradient id={id("iris")} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#7A4A2A" />
          <stop offset="1" stopColor="#3A2214" />
        </radialGradient>
        <radialGradient id={id("blush")}>
          <stop offset="0" stopColor="#F2797A" stopOpacity="0.45" />
          <stop offset="1" stopColor="#F2797A" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id("clip")}><circle cx={60} cy={60} r={60} /></clipPath>
      </defs>

      <g clipPath={url("clip")}>
        <circle cx={60} cy={60} r={60} fill={url("bg")} />

        {/* hair, back layer */}
        {L.long && <path d="M30 60 C26 34 40 20 60 20 C82 20 95 34 90 62 C89 76 92 88 96 100 L24 100 C28 88 31 76 30 60 Z" fill={url("hair")} />}
        {L.bun && <circle cx={60} cy={18} r={12} fill={url("hair")} />}

        {/* shoulders and shirt */}
        <path d="M14 124 C14 104 30 94 60 94 C90 94 106 104 106 124 Z" fill={url("shirt")} />
        <path d="M46 95 C50 103 70 103 74 95 C70 98 50 98 46 95 Z" fill={L.collar} opacity={0.6} />

        {/* neck */}
        <path d="M50 76 L70 76 L70 92 C66 99 54 99 50 92 Z" fill={url("neck")} />
        <path d="M50 84 C55 88 65 88 70 84 L70 80 L50 80 Z" fill={L.shade} opacity={0.35} />

        {/* ears + earrings */}
        <ellipse cx={37} cy={62} rx={5} ry={7} fill={L.ear} />
        <ellipse cx={83} cy={62} rx={5} ry={7} fill={L.ear} />
        {L.earrings && <>
          <circle cx={37} cy={71} r={2.2} fill="#F7C948" />
          <circle cx={83} cy={71} r={2.2} fill="#F7C948" />
          <circle cx={36.4} cy={70.4} r={0.8} fill="#FFF3C4" />
        </>}

        {/* face */}
        <path d="M38 56 C38 40 47 32 60 32 C73 32 82 40 82 56 C82 72 74 86 60 86 C46 86 38 72 38 56 Z" fill={url("skin")} />
        {/* jaw shade */}
        <path d="M40 66 C44 80 52 86 60 86 C68 86 76 80 80 66 C76 78 68 83 60 83 C52 83 44 78 40 66 Z" fill={L.shade} opacity={0.25} />
        {L.stubble && <path d="M42 68 C46 82 53 87 60 87 C67 87 74 82 78 68 C74 74 68 78 60 78 C52 78 46 74 42 68 Z" fill="#2A2A2A" opacity={0.18} />}

        {/* hair, front: side-swept fringe */}
        {L.long ? (
          <path d="M35 60 C31 36 45 22 62 23 C79 24 89 37 85 58 C84 48 80 41 74 36 C66 42 54 50 37 60 C36 60 35.5 60 35 60 Z" fill={url("hairFront")} />
        ) : (
          <path d="M36 54 C34 34 46 24 61 24 C76 24 87 33 84 54 C82 46 78 41 72 39 C64 41 52 41 44 39 C40 42 37 47 36 54 Z" fill={url("hairFront")} />
        )}
        <path d="M72 26 C68 31 66 34 64 38" stroke="#24170F" strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.6} />
        <path d="M44 33 C52 27 62 26 70 28" stroke="#8A6148" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.55} />
        <path d="M41 44 C47 40 53 38 58 37" stroke="#8A6148" strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.4} />

        {/* brows */}
        <path d="M44.5 51 C47.5 48.6 52 48.4 55 49.6" stroke="#2E1E15" strokeWidth={2.2} strokeLinecap="round" fill="none" />
        <path d="M65 49.6 C68 48.4 72.5 48.6 75.5 51" stroke="#2E1E15" strokeWidth={2.2} strokeLinecap="round" fill="none" />

        {/* eyes */}
        {[50, 70].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={58} rx={5.2} ry={4.4} fill="#FFFFFF" />
            <circle cx={x + 0.4} cy={58.4} r={3.4} fill={url("iris")} />
            <circle cx={x + 0.4} cy={58.4} r={1.6} fill="#1A0F09" />
            <circle cx={x + 1.6} cy={57} r={1.1} fill="#FFFFFF" />
            <circle cx={x - 0.9} cy={59.8} r={0.5} fill="#FFFFFF" opacity={0.8} />
            <path d={`M${x - 5.6} 57.4 C${x - 3} 53 ${x + 3} 53 ${x + 5.6} 57.2`} stroke="#1F140D" strokeWidth={1.7} strokeLinecap="round" fill="none" />
            <path d={`M${x + 4.6} 55.6 L${x + 6.4} 54.4`} stroke="#1F140D" strokeWidth={1.3} strokeLinecap="round" />
          </g>
        ))}

        {/* nose */}
        <path d="M61 61 C61.6 64 62.4 66.4 62.8 67.8" stroke={L.nose} strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.55} />
        <path d="M57.2 68.6 C58.8 69.8 61.2 69.8 62.8 68.6" stroke="#8E5434" strokeWidth={1.5} strokeLinecap="round" fill="none" opacity={0.8} />

        {/* cheeks */}
        <circle cx={45} cy={68} r={6} fill={url("blush")} />
        <circle cx={75} cy={68} r={6} fill={url("blush")} />

        {/* smile */}
        <path d="M52.5 73.5 C55 78.6 65 78.6 67.5 73.5 C63 75 57 75 52.5 73.5 Z" fill="#8E2F2C" />
        <path d="M54.4 74.3 C57.4 75.2 62.6 75.2 65.6 74.3 L65 75.6 C62 76.2 58 76.2 55 75.6 Z" fill="#FFFFFF" />
        <path d="M52 73.2 C56.5 75 63.5 75 68 73.2" stroke="#7A2A26" strokeWidth={1.2} strokeLinecap="round" fill="none" />

      </g>
    </svg>
  );
}

/** Friendly initial avatar for real users (no photo, no account). */
export function InitialAvatar({ name, size = 56 }: { name: string; size?: number }) {
  const u = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={name}>
      <defs>
        <radialGradient id={`${u}-g`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#FFE7A8" />
          <stop offset="1" stopColor="#FFC85C" />
        </radialGradient>
      </defs>
      <circle cx={60} cy={60} r={60} fill={`url(#${u}-g)`} />
      <ellipse cx={46} cy={36} rx={22} ry={9} fill="#FFFFFF" opacity={0.25} transform="rotate(-20 46 36)" />
      <text x={60} y={60} dy="0.36em" textAnchor="middle" fontFamily="var(--font-display)" fontWeight={700} fontSize={50} fill="#5A3D10">
        {(name.trim().charAt(0) || "?").toUpperCase()}
      </text>
    </svg>
  );
}
