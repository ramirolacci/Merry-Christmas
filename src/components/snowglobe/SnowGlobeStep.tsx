import { useRef, useState } from 'react';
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
} from 'lucide-react';
import { GLOBE_BASE_COLORS } from '../../data/frames';
import { useBoothStore, type GlobeFigurines } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';
import { triggerDownload } from '../../utils/canvasRender';
import { generateStoryCardPng, recordGlobeVideo } from '../../utils/export3d';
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
  const [recordSpinSpeed, setRecordSpinSpeed] = useState(0);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const hasAnyPhoto = photos.some(Boolean);

  const getWebglCanvas = (): HTMLCanvasElement | null =>
    canvasContainerRef.current?.querySelector('canvas') ?? null;

  const handleSnapshotPng = () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas) return;
    // Composite over festive emerald background for crisp PNG download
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

  const handleStoryCard = async () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas) return;
    const dataUrl = generateStoryCardPng(glCanvas, caption, globe.showWatermark);
    triggerDownload(dataUrl, `merry-globe-story-${Date.now()}.png`);
  };

  const handleRecord360 = async () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas || isRecording) return;

    setIsRecording(true);
    setRecordSpinSpeed((Math.PI * 2) / 5); // Exact 360deg in 5 seconds
    triggerShake();

    try {
      const blob = await recordGlobeVideo(glCanvas, 5000);
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `merry-globe-360-${Date.now()}.webm`);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      setFeedbackMsg(
        lang === 'es'
          ? 'Tu navegador no soporta grabación WebM. Usa Foto HD o Tarjeta Stories.'
          : 'Your browser does not support WebM recording. Use HD PNG or Story Card.',
      );
      setTimeout(() => setFeedbackMsg(null), 4000);
    } finally {
      setRecordSpinSpeed(0);
      setIsRecording(false);
    }
  };

  const handleNativeShare = async () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas) return;
    const dataUrl = generateStoryCardPng(glCanvas, caption, globe.showWatermark);

    if (navigator.share && navigator.canShare) {
      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], 'merry-globe.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Merry Globe 3D',
            text: caption || 'Happy Holidays 2026',
            files: [file],
          });
          return;
        }
      } catch {
        // User canceled or unsupported
      }
    }
    triggerDownload(dataUrl, `merry-globe-story-${Date.now()}.png`);
  };

  return (
    <section className="grid flex-1 grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* LEFT: Interactive 3D Snow Globe Stage */}
      <div className="lg:col-span-7 xl:col-span-8">
        {!hasAnyPhoto && (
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

        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-pine-800/80 via-pine-900/90 to-pine-950 shadow-festive ring-1 ring-white/15">
          <div
            ref={canvasContainerRef}
            className="h-[52vh] min-h-[380px] w-full cursor-grab active:cursor-grabbing sm:h-[64vh] sm:min-h-[480px]"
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

          {/* Floating Interactive Action Pills over the 3D viewport */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={triggerShake}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-festive-gold px-4 py-2.5 font-display text-xs font-bold text-pine-950 shadow-glow transition hover:scale-105 hover:bg-yellow-300 sm:text-sm"
            >
              <Snowflake className="h-4 w-4 animate-spin" style={{ animationDuration: '6s' }} />
              {t.globe.shake}
            </button>

            <button
              type="button"
              onClick={() => updateGlobe({ autoRotate: !globe.autoRotate })}
              aria-pressed={globe.autoRotate}
              className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-display text-xs font-semibold backdrop-blur-md transition ${
                globe.autoRotate
                  ? 'bg-white/20 text-white ring-1 ring-festive-gold/60'
                  : 'bg-black/35 text-white/75 ring-1 ring-white/15'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              {t.globe.autoRotate}
            </button>
          </div>

          {isRecording && (
            <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-red-600/90 px-3.5 py-1.5 font-display text-xs font-bold text-white shadow">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-white" />
              {t.globe.recording}
            </div>
          )}
        </div>

        {feedbackMsg && (
          <p className="mt-2 text-center text-xs font-medium text-amber-200">{feedbackMsg}</p>
        )}
      </div>

      {/* RIGHT: Snow Globe Customization & Social Export Panel */}
      <aside className="lg:col-span-5 xl:col-span-4">
        <div className="glass-panel space-y-5 rounded-3xl p-5 shadow-festive">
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
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSnapshotPng}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2.5 font-display text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/25"
              >
                <Camera className="h-3.5 w-3.5 text-festive-gold" />
                {t.globe.snapshotPng}
              </button>

              <button
                type="button"
                disabled={isRecording}
                onClick={handleRecord360}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2.5 font-display text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/25 disabled:opacity-50"
              >
                <Video className="h-3.5 w-3.5 text-red-400" />
                {isRecording ? t.globe.recording : t.globe.recordVideo}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleStoryCard}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-festive-gold/20 px-3 py-2.5 font-display text-xs font-bold text-festive-gold ring-1 ring-festive-gold/50 transition hover:bg-festive-gold/30"
              >
                <Smartphone className="h-3.5 w-3.5" />
                {t.globe.storiesPng}
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/25 px-3 py-2.5 font-display text-xs font-bold text-emerald-100 ring-1 ring-emerald-400/50 transition hover:bg-emerald-500/35"
              >
                <Share2 className="h-3.5 w-3.5" />
                {t.globe.shareNative}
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
    </section>
  );
}
