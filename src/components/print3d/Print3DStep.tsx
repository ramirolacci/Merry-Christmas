import { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type * as THREE from 'three';
import {
  Box,
  Download,
  Printer,
  Image as ImageIcon,
  Smartphone,
  Check,
  Copy,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useBoothStore } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';
import { exportStripAsPng, triggerDownload } from '../../utils/canvasRender';
import {
  exportGlobeToGlb,
  exportGlobeToStl,
  generateStoryCardPng,
  triggerBlobDownload,
} from '../../utils/export3d';
import { SnowGlobeScene } from '../snowglobe/SnowGlobeScene';

export function Print3DStep() {
  const { t } = useTranslation();

  const photos = useBoothStore((s) => s.photos);
  const frameId = useBoothStore((s) => s.frameId);
  const caption = useBoothStore((s) => s.caption);
  const strokes = useBoothStore((s) => s.strokes);
  const stickers = useBoothStore((s) => s.stickers);
  const globe = useBoothStore((s) => s.globe);

  const exportGroupRef = useRef<THREE.Group | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);

  const [exportingType, setExportingType] = useState<'glb' | 'stl' | 'strip' | null>(null);
  const [copied, setCopied] = useState(false);

  const photoCount = photos.filter(Boolean).length;
  const decorationCount = strokes.length + stickers.length;
  const activeFigurineCount = Object.values(globe.figurines).filter(Boolean).length;

  const handleExportGlb = async () => {
    if (!exportGroupRef.current) return;
    setExportingType('glb');
    try {
      const blob = await exportGlobeToGlb(exportGroupRef.current);
      triggerBlobDownload(blob, `merry-globe-${Date.now()}.glb`);
    } finally {
      setExportingType(null);
    }
  };

  const handleExportStl = async () => {
    if (!exportGroupRef.current) return;
    setExportingType('stl');
    try {
      const blob = await exportGlobeToStl(exportGroupRef.current);
      triggerBlobDownload(blob, `merry-globe-printable-${Date.now()}.stl`);
    } finally {
      setExportingType(null);
    }
  };

  const handleExportStrip = async () => {
    setExportingType('strip');
    try {
      const dataUrl = await exportStripAsPng({
        photos,
        frameId,
        caption,
        strokes,
        stickers,
        showWatermark: globe.showWatermark,
      });
      triggerDownload(dataUrl, `merry-globe-strip-${Date.now()}.png`);
    } finally {
      setExportingType(null);
    }
  };

  const handleExportStory = () => {
    const glCanvas = canvasContainerRef.current?.querySelector('canvas');
    if (!glCanvas) return;
    const dataUrl = generateStoryCardPng(glCanvas, caption, globe.showWatermark);
    triggerDownload(dataUrl, `merry-globe-story-${Date.now()}.png`);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <section className="grid flex-1 grid-cols-1 items-stretch gap-5 lg:h-[calc(100vh-96px)] lg:min-h-[600px] lg:max-h-[840px] lg:grid-cols-12">
      {/* LEFT: Live 3D Print & Model Inspection Preview + Specs */}
      <div className="flex flex-col gap-4 lg:col-span-5 lg:h-full lg:min-h-0">
        <div className="flex-1 overflow-hidden rounded-[2rem] bg-gradient-to-b from-pine-800/80 via-pine-900/90 to-pine-950 shadow-festive ring-1 ring-white/15 lg:min-h-0">
          <div ref={canvasContainerRef} className="h-[340px] w-full sm:h-[380px] lg:h-full">
            <Canvas
              shadows
              dpr={[1, 2]}
              camera={{ position: [0, 2.3, 6.9], fov: 40 }}
              gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
            >
              <SnowGlobeScene exportGroupRef={exportGroupRef} />
            </Canvas>
          </div>
        </div>

        {/* Live Specs Card */}
        <div className="glass-panel rounded-3xl p-5 shadow-festive">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-festive-gold">
            {t.print3d.specsTitle}
          </h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-pine-950/55 p-3 ring-1 ring-white/10">
              <dt className="text-xs text-festive-cream/65">{t.print3d.specPhotos}</dt>
              <dd className="mt-0.5 font-display text-lg font-bold text-white">{photoCount} / 4</dd>
            </div>
            <div className="rounded-2xl bg-pine-950/55 p-3 ring-1 ring-white/10">
              <dt className="text-xs text-festive-cream/65">{t.print3d.specDecorations}</dt>
              <dd className="mt-0.5 font-display text-lg font-bold text-white">
                {decorationCount}
              </dd>
            </div>
            <div className="rounded-2xl bg-pine-950/55 p-3 ring-1 ring-white/10">
              <dt className="text-xs text-festive-cream/65">{t.print3d.specFigurines}</dt>
              <dd className="mt-0.5 font-display text-lg font-bold text-white">
                {activeFigurineCount} / 6
              </dd>
            </div>
            <div className="rounded-2xl bg-pine-950/55 p-3 ring-1 ring-white/10">
              <dt className="text-xs text-festive-cream/65">{t.print3d.specMessage}</dt>
              <dd className="mt-0.5 truncate font-festive text-base text-festive-gold">
                {caption || 'Happy Holidays 2026'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* RIGHT: 3D Export Hub, 3D Printing Guide & Viral Share */}
      <div className="flex flex-col gap-4 overflow-y-auto lg:col-span-7 lg:h-full lg:min-h-0">
        <div className="glass-panel rounded-3xl p-5 shadow-festive sm:p-6">
          <h2 className="font-festive text-3xl text-festive-cream">{t.print3d.title}</h2>
          <p className="mt-1 text-sm text-festive-cream/80">{t.print3d.subtitle}</p>

          {/* 3D Model Export Cards (.GLB & .STL) */}
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* GLB Card */}
            <div className="flex flex-col justify-between rounded-2xl bg-pine-950/60 p-4 ring-1 ring-festive-gold/35">
              <div>
                <div className="flex items-center gap-2 text-festive-gold">
                  <Box className="h-5 w-5" />
                  <span className="font-display text-base font-bold">3D / AR (.GLB)</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-festive-cream/75">
                  {t.print3d.glbDesc}
                </p>
              </div>
              <button
                type="button"
                disabled={exportingType !== null}
                onClick={handleExportGlb}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-festive-gold px-4 py-2.5 font-display text-sm font-bold text-pine-950 shadow-glow transition hover:bg-yellow-300 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {exportingType === 'glb' ? t.print3d.exporting : t.print3d.exportGlb}
              </button>
            </div>

            {/* STL Card */}
            <div className="flex flex-col justify-between rounded-2xl bg-pine-950/60 p-4 ring-1 ring-emerald-400/35">
              <div>
                <div className="flex items-center gap-2 text-emerald-300">
                  <Printer className="h-5 w-5" />
                  <span className="font-display text-base font-bold">3D Print (.STL)</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-festive-cream/75">
                  {t.print3d.stlDesc}
                </p>
              </div>
              <button
                type="button"
                disabled={exportingType !== null}
                onClick={handleExportStl}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 font-display text-sm font-bold text-pine-950 shadow transition hover:bg-emerald-300 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                {exportingType === 'stl' ? t.print3d.exporting : t.print3d.exportStl}
              </button>
            </div>
          </div>

          {/* 2D Social & Print Strip Quick Exports */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={exportingType !== null}
              onClick={handleExportStrip}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 font-display text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20 sm:text-sm"
            >
              <ImageIcon className="h-4 w-4 text-festive-gold" />
              {t.print3d.exportStrip}
            </button>

            <button
              type="button"
              onClick={handleExportStory}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 font-display text-xs font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20 sm:text-sm"
            >
              <Smartphone className="h-4 w-4 text-festive-gold" />
              {t.print3d.exportStories}
            </button>
          </div>
        </div>

        {/* 3D Printing Practical Guide */}
        <div className="glass-panel rounded-3xl p-5 shadow-festive">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-festive-gold">
            <Printer className="h-4 w-4" />
            {t.print3d.printTipsTitle}
          </h3>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-festive-cream/85 sm:text-sm">
            {t.print3d.printTips.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Viral Share & Marketing Card */}
        <div className="rounded-3xl bg-gradient-to-r from-festive-redDark/90 via-festive-red/85 to-amber-600/80 p-5 shadow-festive ring-1 ring-festive-gold/40">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
                <Sparkles className="h-5 w-5 text-festive-gold" />
                {t.print3d.shareTitle}
              </h3>
              <p className="mt-1 text-xs text-festive-cream/90 sm:text-sm">
                {t.print3d.shareDesc}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-festive-gold px-5 py-2.5 font-display text-sm font-bold text-pine-950 shadow-glow transition hover:scale-105 hover:bg-yellow-300"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? t.print3d.copied : t.print3d.copyLink}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
