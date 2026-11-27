/** Original flat avatar for the fictional demo patient "Maya". */
export function MayaAvatar({ size = 44 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="Maya, demo patient">
      <circle cx={32} cy={32} r={32} fill="#FFD27A" />
      <path d="M14 30 C12 14 24 8 33 8 C44 8 52 16 50 32 C50 40 48 46 46 50 L18 50 C16 44 14 38 14 30 Z" fill="#3B2A22" />
      <ellipse cx={32} cy={33} rx={13} ry={15} fill="#C98B62" />
      <path d="M19 28 C22 18 34 16 45 24 C40 22 30 22 19 28 Z" fill="#3B2A22" />
      <circle cx={27} cy={33} r={1.8} fill="#2B2B2B" />
      <circle cx={37} cy={33} r={1.8} fill="#2B2B2B" />
      <path d="M28 40 Q32 43 36 40" stroke="#2B2B2B" strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <path d="M12 64 C12 52 20 47 32 47 C44 47 52 52 52 64 Z" fill="#4DACFF" />
    </svg>
  );
}
