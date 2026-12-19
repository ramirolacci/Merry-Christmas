import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type * as THREE from 'three';
import {
  Sparkles,
  RotateCw,
  Camera,
  Video,
  Share2,
  ArrowRight,
  Snowflake,
  Smartphone,
  Maximize2,
  Minimize2,
  Focus,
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
  const [resetViewSignal, setResetViewSignal] = useState(0);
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
    <section className="grid flex-1 grid-cols-1 items-stretch gap-5 lg:h-[calc(100vh-96px)] lg:min-h-[600px] lg:max-h-[840px] lg:grid-cols-12">
      {/* LEFT: Interactive 3D Snow Globe Stage (supports Fullscreen Clean View for screen-recording) */}
      <div
        className={
          cleanView
            ? 'fixed inset-0 z-50 flex flex-col bg-pine-950'
            : 'flex flex-col lg:col-span-7 lg:h-full lg:min-h-0 xl:col-span-8'
        }
      >
        {!cleanView && !hasAnyPhoto && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-400/15 px-4 py-2.5 text-xs text-festive-cream ring-1 ring-festive-gold/40">
            <span>{t.decorate.emptyStripDesc}</span>
            <button
              type="button"
              onClick={() => setAllPhotos(generateDemoPhotos(backdrops))}
              className="inline-flex items-center gap-1 rounded-full bg-festive-gold px-3 py-1 font-display text-xs font-bold text-pine-950 hover:bg-yellow-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.snap.loadDemo}
            </button>
          </div>
        )}

        <div
          className={`relative flex flex-1 flex-col overflow-hidden bg-gradient-to-b from-pine-800/85 via-pine-900/95 to-pine-950 ${
            cleanView
              ? 'h-full w-full'
              : 'rounded-[2rem] shadow-festive ring-1 ring-white/15 lg:min-h-0'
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
              cleanView
                ? 'h-full flex-1'
                : 'h-[52vh] min-h-[380px] sm:h-[60vh] lg:h-full lg:min-h-0 lg:flex-1'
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
                resetViewSignal={resetViewSignal}
              />
            </Canvas>
          </div>

          {/* Floating Interactive Action Pills over the 3D viewport */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={triggerShake}
              className={`pointer-events-auto inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-display text-xs font-bold shadow-glow transition hover:scale-105 sm:text-sm ${
                cleanView
                  ? 'bg-festive-gold/85 text-pine-950 backdrop-blur-md hover:bg-festive-gold'
                  : 'bg-festive-gold text-pine-950 hover:bg-yellow-300'
              }`}
            >
              <Snowflake className="h-4 w-4 animate-spin" style={{ animationDuration: '6s' }} />
              {t.globe.shake}
            </button>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setResetViewSignal((n) => n + 1)}
                title={t.globe.resetView}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-2 font-display text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur-md transition hover:bg-black/60"
              >
                <Focus className="h-3.5 w-3.5 text-festive-gold" />
                <span className="hidden sm:inline">{t.globe.resetView}</span>
              </button>

              {!cleanView && (
                <button
                  type="button"
                  onClick={() => updateGlobe({ autoRotate: !globe.autoRotate })}
                  aria-pressed={globe.autoRotate}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-display text-xs font-semibold backdrop-blur-md transition ${
                    globe.autoRotate
                      ? 'bg-white/20 text-white ring-1 ring-festive-gold/60'
                      : 'bg-black/35 text-white/75 ring-1 ring-white/15'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  {t.globe.autoRotate}
                </button>
              )}

              <button
                type="button"
                onClick={() => setCleanView((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3.5 py-2 font-display text-xs font-semibold text-white ring-1 ring-white/20 backdrop-blur-md transition hover:bg-black/60"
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
        <aside className="flex flex-col lg:col-span-5 lg:h-full lg:min-h-0 xl:col-span-4">
          <div className="glass-panel flex-1 space-y-4 overflow-y-auto rounded-3xl p-5 shadow-festive">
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
            <div className="space-y-2 border-t border-white/10 pt-4">
              {/* Highlighted Primary Viral Action: 9:16 MP4 Story Video + Share */}
              <button
                type="button"
                disabled={isRecording}
                onClick={handleRecordStoryVideo}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 via-red-500 to-amber-500 px-4 py-3 font-display text-sm font-bold text-white shadow-lg transition hover:scale-[1.01] hover:brightness-110 disabled:opacity-60"
              >
                <Video className="h-4 w-4" />
                {isRecording
                  ? `${t.globe.recording} (${recordSecondsLeft}s)`
                  : t.globe.recordVideo}
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleStoryCard}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-festive-gold/20 px-2 py-2.5 font-display text-[11px] font-bold text-festive-gold ring-1 ring-festive-gold/50 transition hover:bg-festive-gold/30"
                >
                  <Smartphone className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.globe.storiesPng}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSnapshotPng}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/15 px-2 py-2.5 font-display text-[11px] font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/25"
                >
                  <Camera className="h-3.5 w-3.5 shrink-0 text-festive-gold" />
                  <span className="truncate">PNG HD</span>
                </button>

                <button
                  type="button"
                  onClick={handleNativeSharePhoto}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500/25 px-2 py-2.5 font-display text-[11px] font-bold text-emerald-100 ring-1 ring-emerald-400/50 transition hover:bg-emerald-500/35"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.globe.shareNative}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveStep('print3d')}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-festive-gold px-5 py-3.5 font-display text-base font-bold text-pine-950 shadow-glow transition hover:scale-[1.01] hover:bg-yellow-300"
              >
                <span>{t.common.nextPrint}</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </aside>
      )}
    </section>
  );
}
