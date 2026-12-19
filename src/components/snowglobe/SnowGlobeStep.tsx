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
  Smartphone,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { GLOBE_BASE_COLORS } from '../../data/frames';
import { useBoothStore, type GlobeFigurines } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';
import { triggerDownload } from '../../utils/canvasRender';
import {
  generateStoryCardPng,
  recordStoryVideo,
  shareOrDownloadFile,
} from '../../utils/export3d';
import { generateDemoPhotos } from '../../utils/demoPhotos';
import { SnowGlobeScene } from './SnowGlobeScene';

const FIGURINE_KEYS: (keyof GlobeFigurines)[] = [
  'trees',
  'reindeer',
  'house',
  'penguin',
  'snowman',
  'candle',
];

export function SnowGlobeStep() {
  const { lang, t } = useTranslation();

  const photos = useBoothStore((s) => s.photos);
  const backdrops = useBoothStore((s) => s.backdrops);
  const caption = useBoothStore((s) => s.caption);
  const globe = useBoothStore((s) => s.globe);

  const setAllPhotos = useBoothStore((s) => s.setAllPhotos);
  const setCaption = useBoothStore((s) => s.setCaption);
  const updateGlobe = useBoothStore((s) => s.updateGlobe);
  const toggleFigurine = useBoothStore((s) => s.toggleFigurine);
  const triggerShake = useBoothStore((s) => s.triggerShake);
  const setActiveStep = useBoothStore((s) => s.setActiveStep);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const exportGroupRef = useRef<THREE.Group | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSecondsLeft, setRecordSecondsLeft] = useState(5);
  const [recordSpinSpeed, setRecordSpinSpeed] = useState(0);
  const [cleanView, setCleanView] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const hasAnyPhoto = photos.some(Boolean);

  // Allow ESC key to leave Clean View fullscreen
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

  const handleSnapshotPng = () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas) return;
    const out = document.createElement('canvas');
    out.width = glCanvas.width;
    out.height = glCanvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createRadialGradient(
      out.width * 0.5,
      out.height * 0.42,
      out.width * 0.05,
      out.width * 0.5,
      out.height * 0.5,
      out.width * 0.72,
    );
    grad.addColorStop(0, '#1d5d3f');
    grad.addColorStop(1, '#0b2b1d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(glCanvas, 0, 0);

    triggerDownload(out.toDataURL('image/png'), `merry-globe-3d-${Date.now()}.png`);
  };

  const handleStoryCard = () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas) return;
    const dataUrl = generateStoryCardPng(glCanvas, caption, globe.showWatermark);
    triggerDownload(dataUrl, `merry-globe-story-${Date.now()}.png`);
  };

  const handleRecordStoryVideo = async () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas || isRecording) return;

    setIsRecording(true);
    setRecordSecondsLeft(5);
    setRecordSpinSpeed((Math.PI * 2) / 5); // Smooth 360deg rotation over 5s
    triggerShake();

    const timer = window.setInterval(() => {
      setRecordSecondsLeft((s) => Math.max(1, s - 1));
    }, 1000);

    try {
      const { blob, extension } = await recordStoryVideo(glCanvas, {
        caption,
        showWatermark: globe.showWatermark,
        durationMs: 5000,
      });
      await shareOrDownloadFile(
        blob,
        `merry-globe-story-${Date.now()}.${extension}`,
        'Merry Globe 3D',
        caption || 'Happy Holidays 2026',
      );
    } catch {
      setFeedbackMsg(
        lang === 'es'
          ? 'Tu navegador no soporta grabación directa. Usa Foto Stories o Vista limpia.'
          : 'Your browser does not support video recording. Use Story Photo or Clean view.',
      );
      setTimeout(() => setFeedbackMsg(null), 4500);
    } finally {
      window.clearInterval(timer);
      setRecordSpinSpeed(0);
      setIsRecording(false);
    }
  };

  const handleNativeSharePhoto = async () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas) return;
    const dataUrl = generateStoryCardPng(glCanvas, caption, globe.showWatermark);
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    await shareOrDownloadFile(
      blob,
      `merry-globe-story-${Date.now()}.png`,
      'Merry Globe 3D',
      caption || 'Happy Holidays 2026',
    );
  };

  return (
    <section className="grid flex-1 grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* LEFT: Interactive 3D Snow Globe Stage (supports Fullscreen Clean View for screen-recording) */}
      <div className={cleanView ? 'fixed inset-0 z-50 flex flex-col bg-pine-950' : 'lg:col-span-7 xl:col-span-8'}>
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
          className={`relative overflow-hidden bg-gradient-to-b from-pine-850/90 via-pine-900/95 to-pine-950 ${
            cleanView
              ? 'flex h-full w-full flex-1 flex-col'
              : 'rounded-2xl border border-festive-cream/10 shadow-festive'
          }`}
        >
          {/* Optional Clean View Subtle Top Title */}
          {cleanView && (
            <div className="pointer-events-none absolute inset-x-0 top-6 z-10 text-center">
              <p className="font-festive text-3xl text-festive-cream drop-shadow">
                {t.brand}
              </p>
              <p className="mt-1 text-xs text-festive-gold/80">{t.globe.cleanViewHint}</p>
            </div>
          )}

          <div
            ref={canvasContainerRef}
            className={`w-full cursor-grab active:cursor-grabbing ${
              cleanView ? 'h-full flex-1' : 'h-[52vh] min-h-[380px] sm:h-[64vh] sm:min-h-[480px]'
            }`}
          >
            <Canvas
              shadows
              dpr={[1, 2]}
              camera={{ position: [0, 2.2, 6.8], fov: 40 }}
              gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
            >
              <SnowGlobeScene
                exportGroupRef={exportGroupRef}
                forceSpinSpeed={recordSpinSpeed}
              />
            </Canvas>
          </div>

          {/* Clean architectural viewport controls */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={triggerShake}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-lg bg-festive-gold px-4 py-2.5 font-display text-xs font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 sm:text-sm"
            >
              <Snowflake className="h-4 w-4" />
              {t.globe.shake}
            </button>

            <div className="pointer-events-auto flex items-center gap-2">
              {!cleanView && (
                <button
                  type="button"
                  onClick={() => updateGlobe({ autoRotate: !globe.autoRotate })}
                  aria-pressed={globe.autoRotate}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium backdrop-blur-md transition ${
                    globe.autoRotate
                      ? 'border-festive-gold/50 bg-pine-950/75 text-festive-gold'
                      : 'border-white/15 bg-pine-950/60 text-festive-cream/75 hover:text-white'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  {t.globe.autoRotate}
                </button>
              )}

              <button
                type="button"
                onClick={() => setCleanView((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-pine-950/65 px-3 py-2 text-xs font-medium text-festive-cream backdrop-blur-md transition hover:border-festive-gold/40 hover:text-white"
              >
                {cleanView ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5 text-festive-gold" />
                    {t.globe.exitCleanView}
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5 text-festive-gold" />
                    {t.globe.cleanView}
                  </>
                )}
              </button>
            </div>
          </div>

          {isRecording && (
            <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-red-600/90 px-3.5 py-1.5 font-display text-xs font-bold text-white shadow">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-white" />
              {t.globe.recording} ({recordSecondsLeft}s)
            </div>
          )}
        </div>

        {!cleanView && feedbackMsg && (
          <p className="mt-2 text-center text-xs font-medium text-amber-200">{feedbackMsg}</p>
        )}
      </div>

      {/* RIGHT: Snow Globe Customization & Social Export Panel */}
      {!cleanView && (
        <aside className="lg:col-span-5 xl:col-span-4">
          <div className="studio-surface space-y-5 rounded-2xl p-5">
            <div>
              <h2 className="font-festive text-2xl text-festive-cream">{t.globe.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-festive-cream/75">
                {t.globe.subtitle}
              </p>
            </div>

            {/* Base Color */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-festive-cream/85">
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
                      className={`h-9 w-9 rounded-full border-2 transition ${
                        active
                          ? 'scale-110 border-festive-gold ring-2 ring-festive-gold/50'
                          : 'border-white/35 hover:scale-105'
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
                className="mb-1.5 block text-xs font-semibold text-festive-cream/85"
              >
                {t.globe.captionLabel}
              </label>
              <input
                id="globe-caption-input"
                type="text"
                maxLength={32}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full rounded-xl bg-pine-950/70 px-3.5 py-2.5 font-festive text-base text-festive-gold focus:outline-none focus:ring-2 focus:ring-festive-gold"
              />
            </div>

            {/* Snow Density Slider */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-festive-cream/85">
                <span>{t.globe.snowIntensity}</span>
                <span className="font-display text-festive-gold">
                  {Math.round(globe.snowIntensity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1.8}
                step={0.1}
                value={globe.snowIntensity}
                onChange={(e) => updateGlobe({ snowIntensity: Number(e.target.value) })}
                className="festive-slider w-full"
              />
            </div>

            {/* Figurines Toggles */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-festive-cream/85">
                {t.globe.figurinesTitle}
              </span>
              <div className="grid grid-cols-3 gap-2">
                {FIGURINE_KEYS.map((key) => {
                  const enabled = globe.figurines[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={enabled}
                      onClick={() => toggleFigurine(key)}
                      className={`rounded-xl px-2.5 py-2 font-display text-xs font-semibold transition ${
                        enabled
                          ? 'bg-festive-gold/20 text-festive-gold ring-1 ring-festive-gold/60'
                          : 'bg-pine-950/50 text-festive-cream/55 ring-1 ring-white/10 hover:text-white'
                      }`}
                    >
                      {t.globe.figurines[key]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Watermark toggle */}
            <label className="flex cursor-pointer items-center justify-between rounded-xl bg-pine-950/45 px-3 py-2 text-xs font-medium text-festive-cream/85 ring-1 ring-white/10">
              <span>{t.globe.watermarkToggle}</span>
              <input
                type="checkbox"
                checked={globe.showWatermark}
                onChange={(e) => updateGlobe({ showWatermark: e.target.checked })}
                className="h-4 w-4 accent-festive-gold"
              />
            </label>

            {/* Export & Viral Share Buttons */}
            <div className="space-y-2.5 border-t border-festive-cream/10 pt-4">
              <button
                type="button"
                disabled={isRecording}
                onClick={handleRecordStoryVideo}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-festive-red px-4 py-3 font-display text-sm font-bold text-festive-cream ring-1 ring-festive-gold/30 transition hover:bg-[#a62229] disabled:opacity-60"
              >
                <Video className="h-4 w-4 text-festive-gold" />
                {isRecording
                  ? `${t.globe.recording} (${recordSecondsLeft}s)`
                  : t.globe.recordVideo}
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleStoryCard}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-festive-cream/15 bg-pine-950/50 px-2 py-2 text-[11px] font-semibold text-festive-cream transition hover:border-festive-gold/45 hover:text-festive-gold"
                >
                  <Smartphone className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.globe.storiesPng}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSnapshotPng}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-festive-cream/15 bg-pine-950/50 px-2 py-2 text-[11px] font-semibold text-festive-cream transition hover:border-festive-gold/45 hover:text-festive-gold"
                >
                  <Camera className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">PNG HD</span>
                </button>

                <button
                  type="button"
                  onClick={handleNativeSharePhoto}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-festive-cream/15 bg-pine-950/50 px-2 py-2 text-[11px] font-semibold text-festive-cream transition hover:border-festive-gold/45 hover:text-festive-gold"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.globe.shareNative}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveStep('print3d')}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-festive-gold px-5 py-3.5 font-display text-sm font-bold text-pine-950 shadow-glow transition hover:bg-amber-300"
              >
                <span>{t.common.nextPrint}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>
      )}
    </section>
  );
}
