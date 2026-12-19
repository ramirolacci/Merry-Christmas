import { Camera, Sparkles, Globe, Box, Languages } from 'lucide-react';
import { useBoothStore, type AppStep } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';

const STEP_ITEMS: { id: AppStep; icon: typeof Camera }[] = [
  { id: 'snap', icon: Camera },
  { id: 'decorate', icon: Sparkles },
  { id: 'snowglobe', icon: Globe },
  { id: 'print3d', icon: Box },
];

export function Header() {
  const activeStep = useBoothStore((s) => s.activeStep);
  const setActiveStep = useBoothStore((s) => s.setActiveStep);
  const photoCount = useBoothStore((s) => s.photos.filter(Boolean).length);
  const { lang, setLanguage, t } = useTranslation();

  return (
    <header className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:py-3">
      {/* Brand */}
      <button
        type="button"
        onClick={() => setActiveStep('snap')}
        className="group flex items-center gap-2.5 text-left focus:outline-none"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pine-800/90 shadow-md ring-2 ring-festive-gold/50 transition-transform group-hover:scale-105">
          <span className="text-xl" role="img" aria-label="Snow globe">
            ❄️
          </span>
        </div>
        <div>
          <h1 className="font-festive text-2xl leading-none tracking-wide text-festive-cream drop-shadow sm:text-3xl">
            {t.brand}
          </h1>
          <p className="text-[11px] font-medium uppercase tracking-widest text-festive-gold/90">
            {t.tagline}
          </p>
        </div>
      </button>

      {/* Navigation Pill Stepper */}
      <nav
        aria-label="Workflow steps"
        className="order-3 flex w-full items-center justify-center gap-1 rounded-full bg-pine-950/65 p-1.5 shadow-inner ring-1 ring-white/10 sm:order-2 sm:w-auto sm:gap-1.5"
      >
        {STEP_ITEMS.map(({ id, icon: Icon }) => {
          const isActive = activeStep === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveStep(id)}
              aria-current={isActive ? 'step' : undefined}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 font-display text-xs font-semibold transition-all sm:flex-none sm:px-4 sm:text-sm ${
                isActive
                  ? 'bg-festive-gold text-pine-950 shadow-glow'
                  : 'text-festive-cream/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate">{t.steps[id]}</span>
              {id === 'snap' && photoCount > 0 && (
                <span
                  className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    isActive ? 'bg-pine-950/20 text-pine-950' : 'bg-emerald-500/30 text-emerald-100'
                  }`}
                >
                  {photoCount}/4
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Language Toggle */}
      <div className="order-2 flex items-center gap-2 sm:order-3">
        <button
          type="button"
          onClick={() => setLanguage(lang === 'es' ? 'en' : 'es')}
          title={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
          className="flex items-center gap-1.5 rounded-full bg-pine-950/65 px-3 py-1.5 font-display text-xs font-semibold text-festive-cream ring-1 ring-white/15 transition hover:bg-pine-800 hover:ring-festive-gold/50"
        >
          <Languages className="h-3.5 w-3.5 text-festive-gold" />
          <span>{lang === 'es' ? 'ES' : 'EN'}</span>
        </button>
      </div>
    </header>
  );
}
