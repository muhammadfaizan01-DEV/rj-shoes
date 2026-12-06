import { useId } from 'react';

export function LogoEmblem({ className = 'w-10 h-10' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const goldId = `rjGold-${uid}`;
  const goldLightId = `rjGoldLight-${uid}`;
  const shieldBgId = `rjShieldBg-${uid}`;
  const glowId = `rjGlow-${uid}`;

  return (
    <svg viewBox="0 0 84 84" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5DF98" />
          <stop offset="45%" stopColor="#C49A3A" />
          <stop offset="100%" stopColor="#9E7621" />
        </linearGradient>
        <linearGradient id={goldLightId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF6D1" />
          <stop offset="100%" stopColor="#C49A3A" />
        </linearGradient>
        <linearGradient id={shieldBgId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1B1B22" />
          <stop offset="100%" stopColor="#0B0B0E" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="35%" r="55%">
          <stop offset="0%" stopColor="#C49A3A" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#C49A3A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer Brushed Gold Shield */}
      <path
        d="M42 4 L74 14 V40 C74 59 59 73 42 80 C25 73 10 59 10 40 V14 Z"
        fill={`url(#${goldId})`}
      />
      {/* Inner Obsidian Shield */}
      <path
        d="M42 8.5 L70 17.2 V40 C70 56.5 57 68.8 42 75.2 C27 68.8 14 56.5 14 40 V17.2 Z"
        fill={`url(#${shieldBgId})`}
      />
      {/* Hairline Inner Gold Trim */}
      <path
        d="M42 11.5 L67 19.2 V40 C67 54.6 55.5 65.8 42 71.6 C28.5 65.8 17 54.6 17 40 V19.2 Z"
        fill={`url(#${glowId})`}
        stroke={`url(#${goldId})`}
        strokeWidth="0.9"
        strokeOpacity="0.65"
      />

      {/* Sculpted 5-Point Royal Crown */}
      <path
        d="M25 32 L23 21 L32 26 L42 17 L52 26 L61 21 L59 32 Z"
        fill={`url(#${goldLightId})`}
        stroke="#6B4707"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <rect x="25.5" y="33" width="33" height="2.6" rx="1.3" fill={`url(#${goldId})`} />
      <circle cx="23" cy="19.5" r="1.7" fill="#FFF4C4" />
      <circle cx="61" cy="19.5" r="1.7" fill="#FFF4C4" />
      <polygon points="42,13 44.3,15.4 42,17.8 39.7,15.4" fill="#FFF7D6" />

      {/* Royal Monogram Letters */}
      <text
        x="42"
        y="58"
        textAnchor="middle"
        fill={`url(#${goldId})`}
        fontFamily="Cormorant Garamond, Playfair Display, Georgia, serif"
        fontWeight="700"
        fontSize="25"
        letterSpacing="-0.5"
      >
        RJ
      </text>

      {/* Subtle Bottom Accent */}
      <path
        d="M27 63 Q42 67.5 57 63"
        fill="none"
        stroke={`url(#${goldId})`}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.88"
      />
    </svg>
  );
}

export function Logo({
  size = 'md',
  variant = 'light',
  showTagline = true,
}: {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dark' | 'light';
  showTagline?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const swooshId = `rjSwoosh-${uid}`;
  const isDarkText = variant === 'dark';

  const emblemClass =
    size === 'lg'
      ? 'w-14 h-14 sm:w-16 sm:h-16'
      : size === 'sm'
        ? 'w-8 h-8 sm:w-9 sm:h-9'
        : 'w-11 h-11';

  const rjClass = size === 'lg' ? 'text-3xl sm:text-4xl' : size === 'sm' ? 'text-lg sm:text-xl' : 'text-2xl';
  const shoesClass = size === 'lg' ? 'text-xl sm:text-2xl' : size === 'sm' ? 'text-xs sm:text-sm' : 'text-base';

  return (
    <div className="inline-flex items-center gap-2 sm:gap-2.5 select-none">
      <LogoEmblem className={`${emblemClass} shrink-0 drop-shadow-sm`} />

      <div className="flex flex-col leading-none">
        <div className="flex items-baseline gap-1.5">
          <span
            className={`font-display font-bold tracking-tight ${rjClass} ${
              isDarkText ? 'rj-gold-text-dark' : 'rj-gold-text'
            }`}
          >
            RJ
          </span>
          <span
            className={`font-extrabold uppercase tracking-[0.2em] ${shoesClass} ${
              isDarkText ? 'text-[#0E0E11]' : 'text-white'
            }`}
          >
            Shoes
          </span>
        </div>

        <svg viewBox="0 0 120 5" aria-hidden="true" className="w-full h-1 mt-0.5">
          <defs>
            <linearGradient id={swooshId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={isDarkText ? '#C49A3A' : '#F3DF98'} />
              <stop offset="65%" stopColor="#C49A3A" />
              <stop offset="100%" stopColor="#C49A3A" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 3 Q55 0.5 118 3 Q60 5 0 3 Z" fill={`url(#${swooshId})`} />
        </svg>

        {showTagline && (
          <span
            className={`italic font-medium tracking-wide ${
              isDarkText ? 'text-zinc-500' : 'text-[#E7CFA0]'
            } ${size === 'lg' ? 'text-xs sm:text-sm mt-1' : 'text-[10px] sm:text-[11px] mt-0.5'}`}
          >
            Fashion bhi, Aaram bhi
          </span>
        )}
      </div>
    </div>
  );
}
