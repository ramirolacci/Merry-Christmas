import { Camera, Paintbrush, Globe, Box } from 'lucide-react';
import { useBoothStore, type AppStep } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';

const TAB_ITEMS: { id: AppStep; icon: typeof Camera }[] = [
  { id: 'snap', icon: Camera },
  { id: 'decorate', icon: Paintbrush },
  { id: 'snowglobe', icon: Globe },
  { id: 'print3d', icon: Box },
];

/**
 * Native iOS / Android-style fixed Bottom Tab Bar (visible ONLY on mobile < md).
 * Desktop (>= md) continues using the editorial top navbar unchanged.
 */
export function MobileTabBar() {
  const activeStep = useBoothStore((s) => s.activeStep);
  const setActiveStep = useBoothStore((s) => s.setActiveStep);
  const photoCount = useBoothStore((s) => s.photos.filter(Boolean).length);
  const { t } = useTranslation();

  return (
    <nav
      aria-label="Mobile workflow steps"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-festive-cream/12 bg-pine-950/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="grid h-16 grid-cols-4 items-center px-1">
        {TAB_ITEMS.map(({ id, icon: Icon }) => {
          const isActive = activeStep === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveStep(id)}
              aria-current={isActive ? 'step' : undefined}
              className={`relative flex h-full flex-col items-center justify-center gap-1 transition-transform active:scale-95 ${
                isActive ? 'text-festive-gold' : 'text-festive-cream/55'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-10 rounded-full bg-festive-gold"
                />
              )}
              <div className="relative">
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.75} />
                {id === 'snap' && photoCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-festive-gold px-1 font-mono text-[9px] font-bold text-pine-950">
                    {photoCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold tracking-wide">
                {t.steps[id]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
