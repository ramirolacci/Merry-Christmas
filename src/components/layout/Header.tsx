import { useBoothStore, type AppStep } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';

const STEP_ITEMS: { id: AppStep; num: string }[] = [
  { id: 'snap', num: '01' },
  { id: 'decorate', num: '02' },
  { id: 'snowglobe', num: '03' },
  { id: 'print3d', num: '04' },
];

export function Header() {
  const activeStep = useBoothStore((s) => s.activeStep);
  const setActiveStep = useBoothStore((s) => s.setActiveStep);
  const photoCount = useBoothStore((s) => s.photos.filter(Boolean).length);
  const { lang, setLanguage, t } = useTranslation();

  return (
    <header className="sticky top-0 z-30 w-full border-b border-festive-cream/10 bg-pine-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1380px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        {/* Bespoke Brand Identity */}
        <button
          type="button"
          onClick={() => setActiveStep('snap')}
          className="group flex items-center gap-2.5 text-left focus:outline-none sm:gap-3"
        >
          <img
            src="/logo-merry-globe.png"
            alt="Merry Globe"
            className="h-8 w-8 rounded-lg object-cover ring-1 ring-festive-gold/35 transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10"
          />
          <div className="leading-none">
            <span className="block font-festive text-xl tracking-wide text-festive-cream sm:text-2xl">
              {t.brand}
            </span>
            <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.2em] text-festive-gold/75 sm:mt-1 sm:text-[10px]">
              {t.tagline}
            </span>
          </div>
        </button>

        {/* Editorial Top Navigation Links (no generic floating pill capsule) */}
        <nav
          aria-label="Workflow steps"
          className="hidden h-full items-center gap-1 md:flex lg:gap-2"
        >
          {STEP_ITEMS.map(({ id, num }) => {
            const isActive = activeStep === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveStep(id)}
                aria-current={isActive ? 'step' : undefined}
                className={`relative flex h-full items-center gap-2 px-3.5 text-sm font-medium transition-colors lg:px-4 ${
                  isActive
                    ? 'text-festive-cream'
                    : 'text-festive-cream/60 hover:text-festive-cream/95'
                }`}
              >
                <span
                  className={`font-mono text-[11px] tracking-wider ${
                    isActive ? 'text-festive-gold' : 'text-festive-cream/35'
                  }`}
                >
                  {num}
                </span>
                <span>{t.steps[id]}</span>
                {id === 'snap' && photoCount > 0 && (
                  <span className="text-[11px] font-semibold text-festive-gold/90">
                    ({photoCount}/4)
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[2px] bg-festive-gold"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Minimal Typographic Language Switcher (ES | EN) */}
        <div
          role="group"
          aria-label="Language"
          className="flex items-center gap-1 text-xs font-semibold tracking-wider"
        >
          <button
            type="button"
            onClick={() => setLanguage('es')}
            className={`px-2 py-1 transition-colors ${
              lang === 'es'
                ? 'border-b border-festive-gold text-festive-gold'
                : 'text-festive-cream/50 hover:text-festive-cream'
            }`}
          >
            ES
          </button>
          <span className="text-festive-cream/20">/</span>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-2 py-1 transition-colors ${
              lang === 'en'
                ? 'border-b border-festive-gold text-festive-gold'
                : 'text-festive-cream/50 hover:text-festive-cream'
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Compact tactile nav row for mobile screens */}
      <nav
        aria-label="Mobile workflow steps"
        className="grid grid-cols-4 border-t border-festive-cream/10 px-1 md:hidden"
      >
        {STEP_ITEMS.map(({ id }) => {
          const isActive = activeStep === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveStep(id)}
              aria-current={isActive ? 'step' : undefined}
              className={`relative flex items-center justify-center gap-1 py-3 text-xs font-semibold transition-colors ${
                isActive ? 'text-festive-gold' : 'text-festive-cream/65'
              }`}
            >
              <span className="truncate">{t.steps[id]}</span>
              {id === 'snap' && photoCount > 0 && (
                <span className="text-[10px] text-festive-gold/90">({photoCount})</span>
              )}
              {isActive && (
                <span className="absolute inset-x-2 bottom-0 h-[2px] bg-festive-gold" />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
