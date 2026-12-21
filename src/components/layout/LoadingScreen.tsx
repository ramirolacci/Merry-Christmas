import { useBoothStore, type AppStep } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';

const STEP_NUMBERS: Record<AppStep, string> = {
  snap: '01',
  decorate: '02',
  snowglobe: '03',
  print3d: '04',
};

export function LoadingScreen() {
  const activeStep = useBoothStore((s) => s.activeStep);
  const { t } = useTranslation();
  const stepNum = STEP_NUMBERS[activeStep];
  const stepLabel = t.steps[activeStep];

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-[60vh] flex-1 flex-col items-center justify-center px-4 py-10 text-center"
    >
      {/* Soft ambient golden aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-2/3 rounded-full bg-festive-gold/12 blur-3xl"
      />

      {/* Miniature animated snow globe */}
      <div className="relative mb-5 flex h-28 w-28 items-center justify-center">
          {/* Slow orbital dashed gold ring */}
          <svg
            aria-hidden="true"
            viewBox="0 0 112 112"
            className="animate-spin-slow absolute inset-0 h-full w-full text-festive-gold/35"
          >
            <circle
              cx="56"
              cy="56"
              r="52"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 6"
              strokeLinecap="round"
            />
          </svg>

          {/* Snow globe illustration */}
          <svg
            aria-hidden="true"
            viewBox="0 0 96 104"
            className="relative h-24 w-24 drop-shadow-[0_10px_20px_rgba(3,14,9,0.75)]"
          >
            <defs>
              <radialGradient id="globeGlass" cx="38%" cy="30%" r="68%">
                <stop offset="0%" stopColor="#27674a" stopOpacity="0.55" />
                <stop offset="55%" stopColor="#103122" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#081d14" stopOpacity="0.98" />
              </radialGradient>
              <linearGradient id="globePedestal" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6b1217" />
                <stop offset="50%" stopColor="#8f1d23" />
                <stop offset="100%" stopColor="#6b1217" />
              </linearGradient>
              <linearGradient id="goldTrim" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#d4a72c" />
                <stop offset="50%" stopColor="#f7e08b" />
                <stop offset="100%" stopColor="#d4a72c" />
              </linearGradient>
              <clipPath id="domeClip">
                <circle cx="48" cy="44" r="34" />
              </clipPath>
            </defs>

            {/* Glass dome */}
            <circle
              cx="48"
              cy="44"
              r="34"
              fill="url(#globeGlass)"
              stroke="rgba(247, 243, 227, 0.28)"
              strokeWidth="1.5"
            />

            {/* Scene inside dome */}
            <g clipPath="url(#domeClip)">
              {/* Snowy ground */}
              <ellipse cx="48" cy="73" rx="34" ry="11" fill="#f7f3e3" opacity="0.95" />
              <ellipse cx="48" cy="75" rx="32" ry="9" fill="#e5dec4" opacity="0.5" />

              {/* Evergreen pine tree */}
              <rect x="45.5" y="59" width="5" height="7" rx="1" fill="#5c3a21" />
              <polygon points="48,32 33,51 63,51" fill="#1d5039" />
              <polygon points="48,25 36,42 60,42" fill="#27674a" />
              <polygon points="48,20 39.5,33 56.5,33" fill="#35805e" />

              {/* Golden tree topper star */}
              <path
                d="M48 13.5 L49.6 17 L53.4 17.4 L50.5 19.9 L51.4 23.6 L48 21.6 L44.6 23.6 L45.5 19.9 L42.6 17.4 L46.4 17 Z"
                fill="#ecc44d"
              />

              {/* Twinkling stars */}
              <circle
                cx="30"
                cy="29"
                r="1.3"
                fill="#ecc44d"
                className="animate-twinkle"
              />
              <circle
                cx="65"
                cy="31"
                r="1.1"
                fill="#f7f3e3"
                className="animate-twinkle"
                style={{ animationDelay: '0.8s' }}
              />

              {/* Gently falling snow inside dome */}
              <circle
                cx="34"
                cy="26"
                r="1.5"
                fill="#f7f3e3"
                className="animate-globe-snow"
              />
              <circle
                cx="59"
                cy="22"
                r="1.3"
                fill="#f7f3e3"
                className="animate-globe-snow"
                style={{ animationDelay: '0.9s' }}
              />
              <circle
                cx="42"
                cy="18"
                r="1.1"
                fill="#f7f3e3"
                className="animate-globe-snow"
                style={{ animationDelay: '1.7s' }}
              />
              <circle
                cx="54"
                cy="32"
                r="1.4"
                fill="#ecc44d"
                className="animate-globe-snow"
                style={{ animationDelay: '0.45s' }}
              />
            </g>

            {/* Glass specular highlight */}
            <path
              d="M24 34 A 27 27 0 0 1 42 16"
              fill="none"
              stroke="rgba(247, 243, 227, 0.48)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="21.5" cy="40" r="1.3" fill="rgba(247, 243, 227, 0.42)" />

            {/* Pedestal base */}
            <rect x="24" y="75" width="48" height="4.5" rx="2.25" fill="url(#goldTrim)" />
            <path
              d="M26 79.5 H70 L74 91 C74.5 92.6 73.3 94 71.6 94 H24.4 C22.7 94 21.5 92.6 22 91 Z"
              fill="url(#globePedestal)"
            />
            <rect x="37" y="83.5" width="22" height="5" rx="2.5" fill="url(#goldTrim)" />
          </svg>
        </div>

        {/* Step eyebrow matching Header's editorial 01-04 style */}
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-festive-gold/85">
          <span className="font-mono">{stepNum}</span>
          <span aria-hidden="true" className="text-festive-cream/30">
            ·
          </span>
          <span>{stepLabel}</span>
        </div>

        {/* Festive brand title */}
        <p className="mt-1 font-festive text-2xl tracking-wide text-festive-cream">
          {t.brand}
        </p>

        {/* Loading status text */}
        <p className="mt-1.5 font-display text-xs tracking-wide text-festive-cream/70">
          {t.common.loading}
        </p>

      {/* Indeterminate golden shimmer progress bar */}
      <div
        aria-hidden="true"
        className="mt-4 h-1 w-36 overflow-hidden rounded-full bg-festive-cream/10"
      >
        <div className="animate-shimmer-slide h-full w-16 rounded-full bg-gradient-to-r from-transparent via-festive-gold to-transparent shadow-glow" />
      </div>
    </div>
  );
}
