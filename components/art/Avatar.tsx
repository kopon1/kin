import { useId } from "react";

/** Original avatar for the fictional demo patient "Maya": soft 3D shading, drawn in SVG (no third-party art). */
export function MayaAvatar({ size = 44 }: { size?: number }) {
  const u = useId().replace(/:/g, "");
  const id = (n: string) => `${u}-${n}`;
  const url = (n: string) => `url(#${id(n)})`;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="Maya, demo patient">
      <defs>
        <radialGradient id={id("bg")} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#FFE7A8" />
          <stop offset="1" stopColor="#FFC85C" />
        </radialGradient>
        <radialGradient id={id("skin")} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#E0A57C" />
          <stop offset="0.65" stopColor="#C88A60" />
          <stop offset="1" stopColor="#A86E48" />
        </radialGradient>
        <linearGradient id={id("neck")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9C6440" />
          <stop offset="1" stopColor="#BC7F57" />
        </linearGradient>
        <linearGradient id={id("hair")} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#4A3226" />
          <stop offset="1" stopColor="#24170F" />
        </linearGradient>
        <linearGradient id={id("hairFront")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5C3E2E" />
          <stop offset="0.6" stopColor="#3A271C" />
          <stop offset="1" stopColor="#24170F" />
        </linearGradient>
        <linearGradient id={id("shirt")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7CC2FF" />
          <stop offset="1" stopColor="#3D97F0" />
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
        <path d="M30 60 C26 34 40 20 60 20 C82 20 95 34 90 62 C89 76 92 88 96 100 L24 100 C28 88 31 76 30 60 Z" fill={url("hair")} />

        {/* shoulders and shirt */}
        <path d="M14 124 C14 104 30 94 60 94 C90 94 106 104 106 124 Z" fill={url("shirt")} />
        <path d="M46 95 C50 103 70 103 74 95 C70 98 50 98 46 95 Z" fill="#2E86E0" opacity={0.6} />

        {/* neck */}
        <path d="M50 76 L70 76 L70 92 C66 99 54 99 50 92 Z" fill={url("neck")} />
        <path d="M50 84 C55 88 65 88 70 84 L70 80 L50 80 Z" fill="#8A5636" opacity={0.35} />

        {/* ears + earrings */}
        <ellipse cx={37} cy={62} rx={5} ry={7} fill="#B97A52" />
        <ellipse cx={83} cy={62} rx={5} ry={7} fill="#B97A52" />
        <circle cx={37} cy={71} r={2.2} fill="#F7C948" />
        <circle cx={83} cy={71} r={2.2} fill="#F7C948" />
        <circle cx={36.4} cy={70.4} r={0.8} fill="#FFF3C4" />

        {/* face */}
        <path d="M38 56 C38 40 47 32 60 32 C73 32 82 40 82 56 C82 72 74 86 60 86 C46 86 38 72 38 56 Z" fill={url("skin")} />
        {/* jaw shade */}
        <path d="M40 66 C44 80 52 86 60 86 C68 86 76 80 80 66 C76 78 68 83 60 83 C52 83 44 78 40 66 Z" fill="#9C6440" opacity={0.25} />

        {/* hair, front: side-swept fringe */}
        <path d="M35 60 C31 36 45 22 62 23 C79 24 89 37 85 58 C84 48 80 41 74 36 C66 42 54 50 37 60 C36 60 35.5 60 35 60 Z" fill={url("hairFront")} />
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
        <path d="M61 61 C61.6 64 62.4 66.4 62.8 67.8" stroke="#A0633F" strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.55} />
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
