import { CHARACTERS, type HeadwearStyle, type TerritoryId } from "@13k/engine";
import { kingLook } from "../world/HeroModel";
import { customKey, heroLook, useHeroCustom } from "../world/heroCustom";
import { usePortrait } from "../world/portraits";

interface Props {
  characterId: TerritoryId;
  avatarDataUrl?: string;
  size?: number;
  className?: string;
  /** Show the player's customised look instead of the kingdom default */
  custom?: boolean;
}

function Headwear({ style, color, accent }: { style: HeadwearStyle; color: string; accent: string }) {
  switch (style) {
    case "crown":
      return (
        <g>
          <path d="M26 36 L30 14 L42 26 L50 10 L58 26 L70 14 L74 36 Z" fill={accent} stroke="#5c3d0c" strokeWidth="2" />
          <circle cx="50" cy="24" r="3.5" fill="#e63946" />
        </g>
      );
    case "blangkon":
      return (
        <g>
          <path d="M25 38 Q50 16 75 38 L73 44 Q50 36 27 44 Z" fill="#6b3e1e" stroke="#2c1608" strokeWidth="2" />
          <path d="M30 34 Q50 24 70 34" fill="none" stroke={accent} strokeWidth="2.5" />
        </g>
      );
    case "suntiang":
      return (
        <g>
          <path d="M22 36 Q50 4 78 36 Z" fill={accent} stroke="#7c5308" strokeWidth="2" />
          <path d="M28 34 Q50 12 72 34" fill="none" stroke="#e63946" strokeWidth="2" />
          <circle cx="50" cy="18" r="4" fill="#fff3b0" />
        </g>
      );
    case "udeng":
      return (
        <g>
          <path d="M24 38 L34 18 L50 28 L66 18 L76 38 Z" fill="#f8f4e6" stroke="#b09c6d" strokeWidth="2" />
          <path d="M26 37 Q50 30 74 37" fill="none" stroke={accent} strokeWidth="3" />
        </g>
      );
    case "dayak":
      return (
        <g>
          <path d="M30 36 L20 10 L36 26 L50 8 L64 26 L80 10 L70 36 Z" fill={accent} stroke="#1a1a1a" strokeWidth="1.5" />
          <rect x="27" y="33" width="46" height="8" rx="2" fill={color} stroke="#1a1a1a" strokeWidth="1.5" />
        </g>
      );
    case "cendrawasih":
      return (
        <g>
          <path d="M28 36 Q18 12 38 22 Q50 4 62 22 Q82 12 72 36 Z" fill="#ffb703" stroke="#9c4200" strokeWidth="1.8" />
          <path d="M35 34 Q50 16 65 34" fill="none" stroke="#fb8500" strokeWidth="3" />
        </g>
      );
    case "sorban":
      return (
        <g>
          <ellipse cx="50" cy="30" rx="27" ry="15" fill="#f1faee" stroke="#90a9b7" strokeWidth="2" />
          <path d="M28 33 Q50 24 72 33" fill="none" stroke={accent} strokeWidth="3" />
          <circle cx="50" cy="24" r="3.5" fill={color} />
        </g>
      );
    case "odheng":
    case "iket":
    case "sapuk":
    case "siga":
    case "passapu":
    case "sortali":
    default:
      return (
        <g>
          <path d="M24 38 Q50 15 76 38 L74 44 Q50 35 26 44 Z" fill={color} stroke="#1a1a1a" strokeWidth="1.8" />
          <path d="M36 26 L50 16 L64 26" fill={accent} stroke="#1a1a1a" strokeWidth="1.4" />
        </g>
      );
  }
}

export function KingPortrait({
  characterId,
  avatarDataUrl,
  size = 64,
  className = "",
  custom = false,
}: Props) {
  const c = CHARACTERS[characterId];
  const tweaks = useHeroCustom((s) => s.custom);
  const portrait = usePortrait(
    custom ? `hero-${characterId}-${customKey(tweaks)}` : `king-${characterId}`,
    avatarDataUrl ? null : custom ? heroLook(characterId, tweaks) : kingLook(characterId),
  );

  if (!avatarDataUrl && portrait) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-xl border-2 border-gold/80 shadow-md ${className}`}
        style={{
          width: size,
          height: size,
          background: `radial-gradient(circle at 50% 35%, ${c.color} 0%, ${c.color}55 45%, #0c1220 100%)`,
        }}
      >
        <img src={portrait} alt={c.kingName} className="h-full w-full object-cover" draggable={false} />
      </div>
    );
  }

  if (avatarDataUrl) {
    return (
      <div
        className={`relative overflow-hidden rounded-sm border-2 border-gold shadow-md ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={avatarDataUrl}
          alt={c.kingName}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 rounded-sm border-2 border-gold/80 shadow-md ${className}`}
      role="img"
      aria-label={c.kingName}
    >
      <defs>
        <radialGradient id={`bg-${c.id}`} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor={c.color} stopOpacity="0.85" />
          <stop offset="100%" stopColor="#0c1220" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#bg-${c.id})`} />

      {/* Royal robe / shoulders */}
      <path d="M14 100 Q22 72 50 70 Q78 72 86 100 Z" fill="#1b1510" stroke={c.accent} strokeWidth="2.5" />
      <path d="M36 73 L50 96 L64 73" fill="none" stroke={c.accent} strokeWidth="3" />
      <circle cx="50" cy="84" r="4" fill={c.accent} />

      {/* Neck & face */}
      <rect x="43" y="60" width="14" height="15" rx="4" fill={c.skin} />
      <ellipse cx="50" cy="48" rx="19" ry="22" fill={c.skin} stroke="#3b2313" strokeWidth="1.5" />

      {/* Eyes & brows */}
      <path d="M37 42 Q41 39 45 42" fill="none" stroke="#1b1109" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M55 42 Q59 39 63 42" fill="none" stroke="#1b1109" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="41" cy="46" r="2.5" fill="#1b1109" />
      <circle cx="59" cy="46" r="2.5" fill="#1b1109" />
      <circle cx="42" cy="45.2" r="0.8" fill="#ffffff" />
      <circle cx="60" cy="45.2" r="0.8" fill="#ffffff" />

      {/* Mustache or smile */}
      {c.gender === "m" ? (
        <path d="M38 56 Q44 52 50 56 Q56 52 62 56" fill="none" stroke="#1b1109" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M44 57 Q50 61 56 57" fill="none" stroke="#8d2b2b" strokeWidth="2.2" strokeLinecap="round" />
      )}

      {/* Traditional Headwear */}
      <Headwear style={c.headwear} color={c.color} accent={c.accent} />
    </svg>
  );
}
