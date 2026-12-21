import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type * as THREE from 'three';
import {
  RotateCw,
  Camera,
  Video,
  Share2,
  ArrowRight,
  Snowflake,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from 'lucide-react';
import { GLOBE_BASE_COLORS } from '../../data/frames';
import {
  DEFAULT_FIGURINE_POSITIONS,
  DEFAULT_FIGURINE_ROTATIONS,
  useBoothStore,
  type DraggableFigurineId,
  type GlobeFigurines,
} from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';
import {
  generateStoryCardPng,
  shareOrDownloadFile,
} from '../../utils/export3d';
import { generateDemoPhotos } from '../../utils/demoPhotos';
import { FigurineIcon } from './FigurineIcon';
import { SnowGlobeScene } from './SnowGlobeScene';
import { StoryPreviewModal } from './StoryPreviewModal';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

const FIGURINE_KEYS: (keyof GlobeFigurines)[] = [
  'trees',
  'reindeer',
  'house',
  'penguin',
  'snowman',
  'candle',
  'gifts',
  'lantern',
];

export function SnowGlobeStep() {
  const { lang, t } = useTranslation();

  const photos = useBoothStore((s) => s.photos);
  const backdrops = useBoothStore((s) => s.backdrops);
  const globeCaption = useBoothStore((s) => s.globeCaption);
  const globe = useBoothStore((s) => s.globe);

  const setAllPhotos = useBoothStore((s) => s.setAllPhotos);
  const setGlobeCaption = useBoothStore((s) => s.setGlobeCaption);
  const updateGlobe = useBoothStore((s) => s.updateGlobe);
  const toggleFigurine = useBoothStore((s) => s.toggleFigurine);
  const setFigurineRotation = useBoothStore((s) => s.setFigurineRotation);
  const resetFigurinePositions = useBoothStore((s) => s.resetFigurinePositions);
  const triggerShake = useBoothStore((s) => s.triggerShake);
  const setActiveStep = useBoothStore((s) => s.setActiveStep);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const exportGroupRef = useRef<THREE.Group | null>(null);
  const snapToFrontRef = useRef<(() => void) | null>(null);
  const dropFigurineAtRef = useRef<
    ((id: DraggableFigurineId, clientX: number, clientY: number) => void) | null
  >(null);

  const [recordSpinSpeed, setRecordSpinSpeed] = useState(0);
  const [cleanView, setCleanView] = useState(false);
  const [previewModalMode, setPreviewModalMode] = useState<'photo' | 'video' | null>(null);
  const [selectedFigurineId, setSelectedFigurineId] = useState<DraggableFigurineId | null>(null);
  const [draggingPalette, setDraggingPalette] = useState<{
    key: keyof GlobeFigurines;
    x: number;
    y: number;
  } | null>(null);
  const [showSnowPopup, setShowSnowPopup] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const snowPopupTimerRef = useRef<number | null>(null);
  const paletteDragRef = useRef<{
    key: keyof GlobeFigurines;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!isDesktop) return;

    const onPointerMove = (ev: PointerEvent) => {
      const drag = paletteDragRef.current;
      if (!drag) return;
      if (!drag.active && Math.hypot(ev.clientX - drag.startX, ev.clientY - drag.startY) > 6) {
        drag.active = true;
        document.body.style.cursor = 'grabbing';
      }
      if (drag.active) {
        setDraggingPalette({ key: drag.key, x: ev.clientX, y: ev.clientY });
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      const drag = paletteDragRef.current;
      if (!drag) return;
      paletteDragRef.current = null;
      setDraggingPalette(null);
      document.body.style.cursor = '';

      if (!drag.active) return;
      suppressNextClickRef.current = true;
      window.setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 60);

      const container = canvasContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const inside =
        ev.clientX >= rect.left &&
        ev.clientX <= rect.right &&
        ev.clientY >= rect.top &&
        ev.clientY <= rect.bottom;

      if (inside) {
        const curFigurines = useBoothStore.getState().globe.figurines;
        if (!curFigurines[drag.key]) {
          toggleFigurine(drag.key);
        }
        const targetId: DraggableFigurineId =
          drag.key === 'trees' ? 'tree2' : (drag.key as DraggableFigurineId);
        dropFigurineAtRef.current?.(targetId, ev.clientX, ev.clientY);
        setSelectedFigurineId(targetId);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.body.style.cursor = '';
    };
  }, [isDesktop, toggleFigurine]);

  const hasMovedFigurines = (Object.keys(DEFAULT_FIGURINE_POSITIONS) as DraggableFigurineId[]).some(
    (id) => {
      const cur = globe.figurinePositions[id];
      const def = DEFAULT_FIGURINE_POSITIONS[id];
      const rot = globe.figurineRotations[id] ?? 0;
      const defRot = DEFAULT_FIGURINE_ROTATIONS[id] ?? 0;
      return (
        Math.abs(cur[0] - def[0]) > 0.01 ||
        Math.abs(cur[1] - def[1]) > 0.01 ||
        Math.abs(rot - defRot) > 0.01
      );
    },
  );

  const getFigurineCategory = (id: DraggableFigurineId): keyof GlobeFigurines =>
    id.startsWith('tree') ? 'trees' : id.startsWith('gifts') ? 'gifts' : (id as keyof GlobeFigurines);

  const selectedFigurineVisible =
    selectedFigurineId !== null && globe.figurines[getFigurineCategory(selectedFigurineId)];

  const hasAnyPhoto = photos.some(Boolean);

  const triggerSnowPopup = () => {
    setShowSnowPopup(true);
    if (snowPopupTimerRef.current) window.clearTimeout(snowPopupTimerRef.current);
    snowPopupTimerRef.current = window.setTimeout(() => {
      setShowSnowPopup(false);
    }, 900);
  };

  useEffect(
    () => () => {
      if (snowPopupTimerRef.current) window.clearTimeout(snowPopupTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!cleanView) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCleanView(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cleanView]);

  const getWebglCanvas = (): HTMLCanvasElement | null =>
    canvasContainerRef.current?.querySelector('canvas') ?? null;

  const handleNativeSharePhoto = async () => {
    snapToFrontRef.current?.();
    const glCanvas = getWebglCanvas();
    if (!glCanvas) return;
    const dataUrl = generateStoryCardPng(glCanvas, {
      caption: globeCaption,
      lang,
      showTitle: true,
      showSubtitle: true,
      showBorder: true,
      showWatermark: true,
    });
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    await shareOrDownloadFile(
      blob,
      `merry-globe-story-${Date.now()}.png`,
      'Merry Globe 3D',
      globeCaption || 'Happy Holidays 2026',
    );
  };

  const snowRatio = (globe.snowIntensity - 0.4) / (1.8 - 0.4);
  const snowTrackPct = snowRatio * 100;
  const snowDisplayPct = Math.round(globe.snowIntensity * 100);

  return (
    <section className="grid flex-1 grid-cols-1 items-stretch gap-7 lg:grid-cols-12">
      {/* LEFT: Full-height 3D Snow Globe Stage with non-overlapping left vertical dock */}
      <div
        className={
          cleanView
            ? 'fixed inset-0 z-50 flex flex-col bg-pine-950'
            : 'flex flex-col lg:col-span-7 xl:col-span-8'
        }
      >
        {!cleanView && !hasAnyPhoto && (
          <div className="mb-3 flex items-center justify-between gap-3 border-b border-festive-cream/15 pb-2.5 text-xs text-festive-cream/75">
            <span>{t.decorate.emptyStripDesc}</span>
            <button
              type="button"
              onClick={() => setAllPhotos(generateDemoPhotos(backdrops))}
              className="shrink-0 font-semibold text-festive-gold underline decoration-festive-gold/40 underline-offset-4 hover:text-amber-200"
            >
              {t.snap.loadDemo}
            </button>
          </div>
        )}

        <div
          className={`relative flex flex-col overflow-hidden bg-gradient-to-b from-pine-850/90 via-pine-900/95 to-pine-950 ${
            cleanView
              ? 'h-full w-full flex-1 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]'
              : 'h-[50vh] min-h-[360px] max-h-[50vh] rounded-2xl sm:h-[58vh] sm:max-h-[58vh] md:border md:border-festive-cream/10 md:shadow-festive lg:h-auto lg:max-h-none lg:min-h-[540px] lg:flex-1'
          }`}
        >
          {cleanView && (
            <div className="pointer-events-none absolute inset-x-14 top-[max(1.25rem,env(safe-area-inset-top))] z-10 text-center md:inset-x-6">
              <p className="font-festive text-2xl text-festive-cream drop-shadow sm:text-3xl">
                {t.brand}
              </p>
              <p className="mx-auto mt-1 max-w-[240px] text-[11px] leading-snug text-festive-gold/85 sm:max-w-md sm:text-xs">
                {t.globe.cleanViewHint}
              </p>
            </div>
          )}

          {/* Mobile iOS/Instagram-style circular floating controls (< md) */}
          <div className="absolute right-3 top-3 z-20 flex flex-col items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={triggerShake}
              aria-label={t.globe.shake}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-festive-gold/35 bg-pine-950/75 text-festive-gold shadow-md backdrop-blur-md active:scale-90"
            >
              <Snowflake className="h-4 w-4" />
            </button>
            {!cleanView && (
              <button
                type="button"
                onClick={() => updateGlobe({ autoRotate: !globe.autoRotate })}
                aria-pressed={globe.autoRotate}
                aria-label={t.globe.autoRotate}
                className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md backdrop-blur-md active:scale-90 ${
                  globe.autoRotate
                    ? 'border-festive-gold/40 bg-pine-800/90 text-festive-gold'
                    : 'border-festive-cream/15 bg-pine-950/70 text-festive-cream/75'
                }`}
              >
                <RotateCw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setCleanView((v) => !v)}
              aria-label={cleanView ? t.globe.exitCleanView : t.globe.cleanView}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-festive-cream/15 bg-pine-950/75 text-festive-cream shadow-md backdrop-blur-md active:scale-90"
            >
              {cleanView ? (
                <Minimize2 className="h-4 w-4 text-festive-gold" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Desktop left vertical studio dock (>= md, untouched!) */}
          <div className="absolute left-3.5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-1 rounded-lg border border-festive-cream/12 bg-pine-900/90 p-1.5 text-festive-cream shadow-lg backdrop-blur-sm md:flex">
            <button
              type="button"
              onClick={triggerShake}
              title={t.globe.shake}
              className="flex flex-col items-center gap-0.5 rounded px-2 py-1.5 text-[10px] font-semibold text-festive-gold transition hover:bg-white/10"
            >
              <Snowflake className="h-4 w-4" />
              <span>{lang === 'es' ? 'Agitar' : 'Shake'}</span>
            </button>

            <div className="my-0.5 h-px w-7 bg-festive-cream/15" />

            {!cleanView && (
              <>
                <button
                  type="button"
                  onClick={() => updateGlobe({ autoRotate: !globe.autoRotate })}
                  aria-pressed={globe.autoRotate}
                  title={t.globe.autoRotate}
                  className={`flex flex-col items-center gap-0.5 rounded px-2 py-1.5 text-[10px] font-medium transition ${
                    globe.autoRotate
                      ? 'bg-pine-800 text-festive-gold'
                      : 'text-festive-cream/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>{lang === 'es' ? 'Girar' : 'Spin'}</span>
                </button>
                <div className="my-0.5 h-px w-7 bg-festive-cream/15" />
              </>
            )}

            <button
              type="button"
              onClick={() => setCleanView((v) => !v)}
              title={cleanView ? t.globe.exitCleanView : t.globe.cleanView}
              className="flex flex-col items-center gap-0.5 rounded px-2 py-1.5 text-[10px] font-medium text-festive-cream/80 transition hover:bg-white/10 hover:text-white"
            >
              {cleanView ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5 text-festive-gold" />
                  <span>{t.globe.exitCleanView}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>{lang === 'es' ? 'Limpia' : 'Clean'}</span>
                </>
              )}
            </button>
          </div>

          <div
            ref={canvasContainerRef}
            className={`relative min-h-0 w-full flex-1 touch-none cursor-grab active:cursor-grabbing ${
              cleanView ? 'h-full' : 'lg:min-h-[480px]'
            }`}
          >
            <WebGLErrorBoundary>
              <Canvas
                shadows
                dpr={[1, 2]}
                camera={{ position: [0, 2.35, 10.1], fov: 38 }}
                gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
                style={{ width: '100%', height: '100%' }}
                onPointerMissed={() => setSelectedFigurineId(null)}
              >
                <SnowGlobeScene
                  exportGroupRef={exportGroupRef}
                  snapToFrontRef={snapToFrontRef}
                  dropFigurineAtRef={dropFigurineAtRef}
                  forceSpinSpeed={recordSpinSpeed}
                  pauseAutoRotate={previewModalMode !== null}
                  cleanView={cleanView}
                  allowFigurineDrag={isDesktop && !cleanView && previewModalMode === null}
                  selectedFigurineId={selectedFigurineVisible ? selectedFigurineId : null}
                  onSelectFigurine={setSelectedFigurineId}
                />
              </Canvas>
            </WebGLErrorBoundary>
          </div>

          {/* Unified studio rotation dock: Right vertical dock on Desktop (symmetrical with left dock), compact bottom bar on Mobile */}
          {!cleanView && selectedFigurineVisible && selectedFigurineId && (() => {
            const rawRad = globe.figurineRotations[selectedFigurineId] ?? 0;
            const deg = Math.round((((rawRad * 180) / Math.PI + 540) % 360) - 180);
            const pct = ((deg + 180) / 360) * 100;
            const label = t.globe.figurines[getFigurineCategory(selectedFigurineId)];
            const sliderBg = `linear-gradient(to right, #ecc44d 0%, #ecc44d ${pct}%, rgba(247, 243, 227, 0.18) ${pct}%, rgba(247, 243, 227, 0.18) 100%)`;

            return (
              <>
                {/* Desktop: Right vertical dock matching Decorate & left SnowGlobe dock */}
                <div className="absolute right-3.5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-2 rounded-lg border border-festive-cream/12 bg-pine-900/90 px-2 py-2.5 text-festive-cream shadow-lg backdrop-blur-sm md:flex">
                  <RotateCw className="h-3.5 w-3.5 text-festive-gold" />
                  <span className="max-w-[54px] truncate text-[10px] font-semibold text-festive-gold">
                    {label}
                  </span>

                  <div className="flex h-28 w-6 items-center justify-center">
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      aria-label={lang === 'es' ? 'Rotar figura' : 'Rotate figurine'}
                      value={deg}
                      onChange={(e) => {
                        const nextDeg = Number(e.target.value);
                        setFigurineRotation(selectedFigurineId, (nextDeg * Math.PI) / 180);
                      }}
                      style={{ background: sliderBg }}
                      className="festive-slider w-24 -rotate-90"
                    />
                  </div>

                  <span className="font-mono text-[10px] font-semibold text-festive-cream/85">
                    {deg}°
                  </span>

                  <div className="h-px w-7 bg-festive-cream/15" />

                  <button
                    type="button"
                    aria-label={lang === 'es' ? 'Cerrar selección' : 'Deselect'}
                    onClick={() => setSelectedFigurineId(null)}
                    className="rounded p-1 text-festive-cream/65 transition hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Mobile: Compact bottom bar */}
                <div className="absolute bottom-3 left-1/2 z-20 flex w-[calc(100%-1.5rem)] max-w-[330px] -translate-x-1/2 items-center gap-2.5 rounded-lg border border-festive-cream/12 bg-pine-900/90 px-3 py-2 text-xs text-festive-cream shadow-lg backdrop-blur-sm md:hidden">
                  <div className="flex shrink-0 items-center gap-1.5 text-festive-gold">
                    <RotateCw className="h-3.5 w-3.5" />
                    <span className="font-semibold">{label}</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    aria-label={lang === 'es' ? 'Rotar figura' : 'Rotate figurine'}
                    value={deg}
                    onChange={(e) => {
                      const nextDeg = Number(e.target.value);
                      setFigurineRotation(selectedFigurineId, (nextDeg * Math.PI) / 180);
                    }}
                    style={{ background: sliderBg }}
                    className="festive-slider w-full"
                  />
                  <span className="w-9 shrink-0 text-right font-mono text-[11px] font-semibold text-festive-cream/85">
                    {deg}°
                  </span>
                  <button
                    type="button"
                    aria-label={lang === 'es' ? 'Cerrar selección' : 'Deselect'}
                    onClick={() => setSelectedFigurineId(null)}
                    className="shrink-0 rounded p-1 text-festive-cream/65 transition hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            );
          })()}
        </div>
      </div>

      {/* RIGHT: Unified Editorial Customization & Export Panel (iOS grouped section on mobile) */}
      {!cleanView && (
        <aside className="flex flex-col lg:col-span-5 xl:col-span-4">
          <div className="flex flex-1 flex-col justify-between space-y-5 rounded-2xl bg-pine-900/55 p-4 sm:p-5 md:studio-surface">
            <div className="space-y-5">
              <div className="border-b border-festive-cream/10 pb-3.5">
                <h2 className="font-festive text-2xl text-festive-cream">{t.globe.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-festive-cream/65">
                  {t.globe.subtitle}
                </p>
              </div>

              {/* Base Color */}
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-festive-cream/70">
                  {t.globe.baseColor}
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {GLOBE_BASE_COLORS.map((c) => {
                    const active = globe.baseColorId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        title={lang === 'es' ? c.nameEs : c.nameEn}
                        onClick={() => updateGlobe({ baseColorId: c.id })}
                        style={{ backgroundColor: c.hex }}
                        className={`h-8 w-8 rounded-md border transition ${
                          active
                            ? 'scale-105 border-festive-gold ring-2 ring-festive-gold/50 ring-offset-2 ring-offset-pine-900'
                            : 'border-white/25 hover:scale-105'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Engraved Gold Caption */}
              <div>
                <label
                  htmlFor="globe-caption-input"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-festive-cream/70"
                >
                  {t.globe.captionLabel}
                </label>
                <input
                  id="globe-caption-input"
                  type="text"
                  maxLength={32}
                  value={globeCaption}
                  onChange={(e) => setGlobeCaption(e.target.value)}
                  className="w-full rounded-lg border border-festive-cream/12 bg-pine-950/65 px-3.5 py-2.5 font-festive text-base text-festive-gold focus:border-festive-gold focus:outline-none"
                />
              </div>

              {/* Snow Density Slider with filled golden track & dynamic percentage popup */}
              <div>
                <span className="mb-2.5 block text-xs font-semibold uppercase tracking-wider text-festive-cream/70">
                  {t.globe.snowIntensity}
                </span>
                <div className="flex items-center gap-3">
                  <Snowflake className="h-3.5 w-3.5 shrink-0 text-festive-cream/40" />
                  <div className="relative flex w-full items-center">
                    <div
                      aria-live="polite"
                      style={{ left: `calc(${snowTrackPct}% + ${8 - snowRatio * 16}px)` }}
                      className={`pointer-events-none absolute -top-9 z-20 -translate-x-1/2 rounded-md border border-festive-gold/40 bg-pine-950 px-2 py-0.5 font-mono text-[11px] font-semibold text-festive-gold shadow-md transition-opacity duration-150 ${
                        showSnowPopup ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      {snowDisplayPct}%
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r border-festive-gold/40 bg-pine-950"
                      />
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={1.8}
                      step={0.1}
                      value={globe.snowIntensity}
                      onPointerDown={() => setShowSnowPopup(true)}
                      onPointerUp={triggerSnowPopup}
                      onChange={(e) => {
                        updateGlobe({ snowIntensity: Number(e.target.value) });
                        triggerSnowPopup();
                      }}
                      style={{
                        background: `linear-gradient(to right, #ecc44d 0%, #ecc44d ${snowTrackPct}%, rgba(247, 243, 227, 0.18) ${snowTrackPct}%, rgba(247, 243, 227, 0.18) 100%)`,
                      }}
                      className="festive-slider w-full"
                    />
                  </div>
                  <Snowflake className="h-4 w-4 shrink-0 text-festive-gold/80" />
                </div>
              </div>

              {/* Figurines Visual Icon Cards (matching Decorate sticker/brush cards) */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-festive-cream/70">
                    {t.globe.figurinesTitle}
                  </span>
                  {hasMovedFigurines && (
                    <button
                      type="button"
                      onClick={resetFigurinePositions}
                      className="hidden items-center gap-1 text-[11px] font-medium text-festive-gold/85 underline decoration-festive-gold/40 underline-offset-4 transition hover:text-amber-200 md:inline-flex"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{t.common.reset}</span>
                    </button>
                  )}
                </div>
                <p className="mb-2 hidden text-[11px] text-festive-cream/55 md:block">
                  {lang === 'es'
                    ? 'Toca o arrastra una figura hacia la esfera; haz clic dentro para moverla o girarla.'
                    : 'Click or drag a figurine into the globe; click inside to move or rotate.'}
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {FIGURINE_KEYS.map((key) => {
                    const enabled = globe.figurines[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onPointerDown={(e) => {
                          if (!isDesktop || e.pointerType === 'touch' || e.button !== 0) return;
                          paletteDragRef.current = {
                            key,
                            startX: e.clientX,
                            startY: e.clientY,
                            active: false,
                          };
                        }}
                        aria-pressed={enabled}
                        onClick={() => {
                          if (suppressNextClickRef.current) return;
                          toggleFigurine(key);
                        }}
                        className={`group relative flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-medium transition ${
                          enabled
                            ? 'bg-pine-800/95 text-festive-cream shadow-md'
                            : 'bg-pine-950/60 text-festive-cream/90 hover:bg-pine-900/85'
                        } ${isDesktop ? 'cursor-grab active:cursor-grabbing' : ''}`}
                      >
                        <FigurineIcon type={key} active={enabled} />
                        <span>{t.globe.figurines[key]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Clean 2x2 Export & Primary Actions (48px native tactile buttons on mobile) */}
            <div className="space-y-2.5 border-t border-festive-cream/10 pt-4">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviewModalMode('photo')}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-pine-700/80 px-3 py-2.5 text-sm font-semibold text-festive-cream transition hover:bg-pine-600/90 active:scale-[0.98] md:min-h-0 md:rounded-lg"
                >
                  <Camera className="h-4 w-4 shrink-0 text-festive-gold" />
                  <span>{t.globe.storiesPng}</span>
                </button>

                <button
                  type="button"
                  onClick={handleNativeSharePhoto}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-pine-700/80 px-3 py-2.5 text-sm font-semibold text-festive-cream transition hover:bg-pine-600/90 active:scale-[0.98] md:min-h-0 md:rounded-lg"
                >
                  <Share2 className="h-4 w-4 shrink-0 text-festive-gold" />
                  <span>{t.globe.shareNative}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviewModalMode('video')}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-festive-red px-3 py-3 font-display text-[15px] font-bold text-festive-cream transition hover:bg-[#a62229] active:scale-[0.98] md:min-h-0 md:rounded-lg md:text-sm"
                >
                  <Video className="h-4 w-4 text-festive-gold" />
                  <span>{t.globe.recordVideo}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveStep('print3d')}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-festive-gold px-3 py-3 font-display text-[15px] font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 active:scale-[0.98] md:min-h-0 md:rounded-lg md:text-sm"
                >
                  <span>{t.steps.print3d}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Crisp transparent floating figurine while dragging from panel on Desktop */}
      {draggingPalette && (
        <div
          aria-hidden="true"
          style={{ left: draggingPalette.x, top: draggingPalette.y }}
          className="pointer-events-none fixed z-[70] -translate-x-1/2 -translate-y-1/2 scale-150 drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]"
        >
          <FigurineIcon type={draggingPalette.key} />
        </div>
      )}

      {/* 9:16 Story Preview Modal (Photo & Video with individual text/border toggles) */}
      {previewModalMode && (
        <StoryPreviewModal
          mode={previewModalMode}
          lang={lang}
          caption={globeCaption}
          getWebglCanvas={getWebglCanvas}
          onSnapToFront={() => snapToFrontRef.current?.()}
          onStartVideoSpin={setRecordSpinSpeed}
          onTriggerShake={triggerShake}
          onClose={() => setPreviewModalMode(null)}
        />
      )}
    </section>
  );
}
