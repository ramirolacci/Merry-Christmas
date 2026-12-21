import type { GlobeFigurines } from '../../store/useBoothStore';

export function FigurineIcon({
  type,
}: {
  type: keyof GlobeFigurines;
  active?: boolean;
}) {
  return (
    <span className="inline-flex h-8 w-8 items-center justify-center transition-transform duration-150 group-hover:scale-105">
      {type === 'trees' && (
        <svg viewBox="0 0 40 40" className="h-8 w-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
          <defs>
            <linearGradient id="fiTree" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
          </defs>
          <rect x="17.5" y="30" width="5" height="6" rx="1" fill="#78350f" />
          <polygon points="20,16 8,31 32,31" fill="url(#fiTree)" />
          <polygon points="20,11 10.5,24 29.5,24" fill="#16a34a" />
          <polygon points="20,6.5 13.5,17 26.5,17" fill="#22c55e" />
          <path
            d="M20 2.5 L21.1 5 L23.8 5.3 L21.8 7.1 L22.3 9.7 L20 8.3 L17.7 9.7 L18.2 7.1 L16.2 5.3 L18.9 5 Z"
            fill="#facc15"
          />
          <circle cx="16" cy="21" r="1.7" fill="#ef4444" />
          <circle cx="24" cy="22" r="1.7" fill="#38bdf8" />
          <circle cx="20" cy="27" r="1.8" fill="#ecc44d" />
          <circle cx="14" cy="28" r="1.5" fill="#f472b6" />
        </svg>
      )}

      {type === 'reindeer' && (
        <svg viewBox="0 0 40 40" className="h-8 w-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
          {/* Antlers */}
          <path
            d="M15 13 L12 6 M13 9 L10 8 M25 13 L28 6 M27 9 L30 8"
            stroke="#5c280a"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          {/* Ears */}
          <ellipse cx="12.5" cy="14.5" rx="2.5" ry="1.4" transform="rotate(-25 12.5 14.5)" fill="#9a5b13" />
          <ellipse cx="27.5" cy="14.5" rx="2.5" ry="1.4" transform="rotate(25 27.5 14.5)" fill="#9a5b13" />
          {/* Body & neck */}
          <rect x="16" y="23" width="8" height="10" rx="4" fill="#9a5b13" />
          <path d="M15 26 Q20 29 25 26" stroke="#b91c1c" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="28.5" r="1.8" fill="#ecc44d" />
          {/* Head */}
          <circle cx="20" cy="18" r="6.8" fill="#b45309" />
          <ellipse cx="20" cy="20.5" rx="4.2" ry="3.1" fill="#d97706" />
          {/* Eyes */}
          <circle cx="17.2" cy="16.5" r="1.1" fill="#0f172a" />
          <circle cx="22.8" cy="16.5" r="1.1" fill="#0f172a" />
          {/* Glowing Rudolph nose */}
          <circle cx="20" cy="20.2" r="2.2" fill="#ef4444" />
          <circle cx="19.3" cy="19.5" r="0.7" fill="#fecaca" />
        </svg>
      )}

      {type === 'house' && (
        <svg viewBox="0 0 40 40" className="h-8 w-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
          {/* Chimney */}
          <rect x="25" y="8" width="4.5" height="9" rx="0.8" fill="#cbd5e1" />
          <rect x="24.2" y="7" width="6" height="2" rx="1" fill="#f8fafc" />
          {/* Walls */}
          <rect x="9" y="18" width="22" height="16" rx="1.5" fill="#9a4a16" />
          {/* Door */}
          <rect x="17" y="24" width="6" height="10" rx="1" fill="#451a03" />
          <circle cx="21.5" cy="29" r="0.8" fill="#ecc44d" />
          {/* Warm glowing windows */}
          <rect x="11.5" y="21.5" width="4.2" height="4.2" rx="0.6" fill="#fef08a" stroke="#451a03" strokeWidth="0.9" />
          <rect x="24.3" y="21.5" width="4.2" height="4.2" rx="0.6" fill="#fef08a" stroke="#451a03" strokeWidth="0.9" />
          {/* Roof + snow */}
          <polygon points="20,6 5.5,19 34.5,19" fill="#9f2d14" />
          <path
            d="M6.5 18.5 L20 6.5 L33.5 18.5"
            stroke="#f8fafc"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <circle cx="20" cy="14" r="2" fill="#fef9c3" stroke="#451a03" strokeWidth="0.8" />
        </svg>
      )}

      {type === 'penguin' && (
        <svg viewBox="0 0 40 40" className="h-8 w-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
          {/* Feet */}
          <ellipse cx="15.5" cy="34.5" rx="3.2" ry="1.6" fill="#f59e0b" />
          <ellipse cx="24.5" cy="34.5" rx="3.2" ry="1.6" fill="#f59e0b" />
          {/* Body */}
          <ellipse cx="20" cy="24" rx="9.5" ry="10.5" fill="#1e293b" />
          <ellipse cx="20" cy="25.5" rx="6.5" ry="8" fill="#f8fafc" />
          {/* Red scarf */}
          <path d="M12.5 18.5 Q20 21.5 27.5 18.5" stroke="#dc2626" strokeWidth="3" strokeLinecap="round" fill="none" />
          {/* Eyes & cheeks */}
          <circle cx="16.8" cy="15.5" r="1.2" fill="#0f172a" />
          <circle cx="23.2" cy="15.5" r="1.2" fill="#0f172a" />
          <circle cx="14.5" cy="17.2" r="1.3" fill="#fda4af" opacity="0.85" />
          <circle cx="25.5" cy="17.2" r="1.3" fill="#fda4af" opacity="0.85" />
          {/* Beak */}
          <polygon points="20,19.5 17.5,16.8 22.5,16.8" fill="#f59e0b" />
          {/* Santa hat */}
          <polygon points="20,4 12.5,12.5 27.5,12.5" fill="#dc2626" />
          <rect x="11.5" y="11.5" width="17" height="3" rx="1.5" fill="#ffffff" />
          <circle cx="20" cy="4" r="2.2" fill="#ffffff" />
        </svg>
      )}

      {type === 'snowman' && (
        <svg viewBox="0 0 40 40" className="h-8 w-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
          {/* Twig arms */}
          <path d="M12 24 L6 20 M28 24 L34 20" stroke="#78350f" strokeWidth="1.8" strokeLinecap="round" />
          {/* Snowballs */}
          <circle cx="20" cy="30" r="7.5" fill="#f1f5f9" />
          <circle cx="20" cy="21" r="5.6" fill="#f8fafc" />
          <circle cx="20" cy="13.5" r="4.3" fill="#ffffff" />
          {/* Coal buttons */}
          <circle cx="20" cy="20" r="0.9" fill="#0f172a" />
          <circle cx="20" cy="23" r="0.9" fill="#0f172a" />
          {/* Scarf */}
          <rect x="14.5" y="16.5" width="11" height="2.6" rx="1.3" fill="#dc2626" />
          <rect x="22" y="18" width="2.4" height="5.5" rx="1" fill="#dc2626" />
          {/* Carrot nose & eyes */}
          <circle cx="18.3" cy="12.5" r="0.85" fill="#0f172a" />
          <circle cx="21.7" cy="12.5" r="0.85" fill="#0f172a" />
          <polygon points="20,13.6 25,14.5 20,15.2" fill="#f97316" />
          {/* Top hat */}
          <rect x="13" y="9" width="14" height="1.8" rx="0.9" fill="#1e293b" />
          <rect x="15.2" y="3.5" width="9.6" height="6" rx="1" fill="#1e293b" />
          <rect x="15.2" y="7.5" width="9.6" height="1.5" fill="#b91c1c" />
        </svg>
      )}

      {type === 'candle' && (
        <svg viewBox="0 0 40 40" className="h-8 w-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
          {/* Flame glow */}
          <circle cx="20" cy="10" r="6" fill="#facc15" opacity="0.22" />
          <path d="M20 4.5 C23 8.5 23 12 20 13 C17 12 17 8.5 20 4.5 Z" fill="#f59e0b" />
          <path d="M20 7.5 C21.5 9.5 21.5 11.8 20 12.4 C18.5 11.8 18.5 9.5 20 7.5 Z" fill="#fef9c3" />
          {/* Wick */}
          <rect x="19.5" y="12.5" width="1" height="3" fill="#1f2937" />
          {/* Red wax pillar */}
          <rect x="15.5" y="15" width="9" height="16" rx="2" fill="#dc2626" />
          <ellipse cx="20" cy="15.5" rx="4.5" ry="1.3" fill="#ef4444" />
          {/* Holly saucer */}
          <ellipse cx="20" cy="31.5" rx="10" ry="3.2" fill="#15803d" />
          <ellipse cx="20" cy="33.2" rx="11" ry="2.6" fill="#78350f" />
          <circle cx="15" cy="30.5" r="1.4" fill="#ef4444" />
          <circle cx="25" cy="30.5" r="1.4" fill="#ef4444" />
        </svg>
      )}

      {type === 'gifts' && (
        <svg viewBox="0 0 40 40" className="h-8 w-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
          {/* Secondary green gift */}
          <rect x="6" y="19" width="13" height="14" rx="1.5" fill="#15803d" />
          <rect x="11.2" y="19" width="2.6" height="14" fill="#dc2626" />
          <rect x="5.2" y="17.5" width="14.6" height="3.2" rx="1" fill="#166534" />
          {/* Main red gift */}
          <rect x="15" y="15" width="18" height="18" rx="1.8" fill="#b91c1c" />
          <rect x="22.3" y="15" width="3.4" height="18" fill="#ecc44d" />
          <rect x="14" y="13.5" width="20" height="4" rx="1.2" fill="#991b1b" />
          <rect x="22.3" y="13.5" width="3.4" height="4" fill="#ecc44d" />
          {/* Gold bow */}
          <ellipse cx="21" cy="11.2" rx="3.2" ry="2.2" transform="rotate(-20 21 11.2)" fill="none" stroke="#facc15" strokeWidth="2" />
          <ellipse cx="27" cy="11.2" rx="3.2" ry="2.2" transform="rotate(20 27 11.2)" fill="none" stroke="#facc15" strokeWidth="2" />
          <circle cx="24" cy="12" r="1.8" fill="#facc15" />
        </svg>
      )}

      {type === 'lantern' && (
        <svg viewBox="0 0 40 40" className="h-8 w-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]">
          {/* Warm glow */}
          <circle cx="20" cy="12.5" r="7" fill="#facc15" opacity="0.22" />
          {/* Top finial & cap */}
          <circle cx="20" cy="4.2" r="1.3" fill="none" stroke="#ecc44d" strokeWidth="1.2" />
          <polygon points="20,5.5 13.5,10 26.5,10" fill="#1e293b" />
          <path d="M15 9.2 L20 6 L25 9.2" stroke="#f8fafc" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          {/* Glowing glass housing + iron cage */}
          <polygon points="15,10 25,10 23.5,17 16.5,17" fill="#fef08a" />
          <line x1="15.5" y1="10" x2="16.8" y2="17" stroke="#1e293b" strokeWidth="1.3" />
          <line x1="20" y1="10" x2="20" y2="17" stroke="#1e293b" strokeWidth="1.2" />
          <line x1="24.5" y1="10" x2="23.2" y2="17" stroke="#1e293b" strokeWidth="1.3" />
          {/* Brass collar & post */}
          <rect x="16.5" y="17" width="7" height="1.8" rx="0.9" fill="#ecc44d" />
          <rect x="18.6" y="18.8" width="2.8" height="14" fill="#1e293b" />
          <rect x="14.5" y="32" width="11" height="3.5" rx="1.2" fill="#1e293b" />
        </svg>
      )}
    </span>
  );
}
