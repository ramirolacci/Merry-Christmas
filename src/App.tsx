import { lazy, Suspense } from 'react';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { MobileTabBar } from './components/layout/MobileTabBar';
import { SnowfallBg } from './components/layout/SnowfallBg';
import { useBoothStore } from './store/useBoothStore';
import { useTranslation } from './i18n/useTranslation';

const SnapStep = lazy(() =>
  import('./components/snap/SnapStep').then((m) => ({ default: m.SnapStep })),
);
const DecorateStep = lazy(() =>
  import('./components/decorate/DecorateStep').then((m) => ({ default: m.DecorateStep })),
);
const SnowGlobeStep = lazy(() =>
  import('./components/snowglobe/SnowGlobeStep').then((m) => ({ default: m.SnowGlobeStep })),
);
const Print3DStep = lazy(() =>
  import('./components/print3d/Print3DStep').then((m) => ({ default: m.Print3DStep })),
);

function StepFallback() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-festive-cream/85">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-festive-gold/30 border-t-festive-gold" />
      <p className="font-display text-sm tracking-wide">{t.common.loading}</p>
    </div>
  );
}

export default function App() {
  const activeStep = useBoothStore((s) => s.activeStep);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      <SnowfallBg />
      <Header />

      <main className="relative z-10 mx-auto flex w-full max-w-[1380px] flex-1 flex-col px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-5 md:pb-10 md:pt-6 lg:px-8">
        <Suspense fallback={<StepFallback />}>
          <div key={activeStep} className="animate-step-enter flex flex-1 flex-col">
            {activeStep === 'snap' && <SnapStep />}
            {activeStep === 'decorate' && <DecorateStep />}
            {activeStep === 'snowglobe' && <SnowGlobeStep />}
            {activeStep === 'print3d' && <Print3DStep />}
          </div>
        </Suspense>
      </main>

      <Footer />
      <MobileTabBar />
    </div>
  );
}
