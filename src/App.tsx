import { lazy, Suspense, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { InAppBrowserBanner } from './components/layout/InAppBrowserBanner';
import { LoadingScreen } from './components/layout/LoadingScreen';
import { MobileTabBar } from './components/layout/MobileTabBar';
import { SnowfallBg } from './components/layout/SnowfallBg';
import { useBoothStore } from './store/useBoothStore';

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

export default function App() {
  const activeStep = useBoothStore((s) => s.activeStep);

  // Start each step cleanly at the top of the screen (especially natural on Mobile)
  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }, [activeStep]);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      <SnowfallBg />
      <InAppBrowserBanner />
      <Header />

      <main className="relative mx-auto flex w-full max-w-[1380px] flex-1 flex-col px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-5 md:pb-10 md:pt-6 lg:px-8">
        <Suspense fallback={<LoadingScreen />}>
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
