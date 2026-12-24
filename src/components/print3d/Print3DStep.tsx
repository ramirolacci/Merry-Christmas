import { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type * as THREE from 'three';
import { Box, Download, Printer, Check, Copy } from 'lucide-react';
import { useBoothStore } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';
import {
  exportGlobeToGlb,
  exportGlobeToStl,
  shareOrDownloadFile,
  triggerBlobDownload,
} from '../../utils/export3d';
import { isInAppBrowser } from '../../utils/inAppBrowser';
import { SnowGlobeScene } from '../snowglobe/SnowGlobeScene';
import { WebGLErrorBoundary } from '../snowglobe/WebGLErrorBoundary';

export function Print3DStep() {
  const { lang, t } = useTranslation();

  const photos = useBoothStore((s) => s.photos);
  const globeCaption = useBoothStore((s) => s.globeCaption);
  const strokes = useBoothStore((s) => s.strokes);
  const stickers = useBoothStore((s) => s.stickers);
  const globe = useBoothStore((s) => s.globe);

  const exportGroupRef = useRef<THREE.Group | null>(null);

  const [exportingType, setExportingType] = useState<'glb' | 'stl' | null>(null);
  const [copied, setCopied] = useState(false);

  const photoCount = photos.filter(Boolean).length;
  const decorationCount = strokes.length + stickers.length;
  const activeFigurineCount = Object.values(globe.figurines).filter(Boolean).length;

  const handleExportGlb = async () => {
    if (!exportGroupRef.current) return;
    setExportingType('glb');
    try {
      const blob = await exportGlobeToGlb(exportGroupRef.current);
      const filename = `merry-globe-${Date.now()}.glb`;
      if (isInAppBrowser()) {
        await shareOrDownloadFile(blob, filename, 'Merry Globe 3D', globeCaption || 'Merry Globe');
      } else {
        triggerBlobDownload(blob, filename);
      }
    } finally {
      setExportingType(null);
    }
  };

  const handleExportStl = async () => {
    if (!exportGroupRef.current) return;
    setExportingType('stl');
    try {
      const blob = await exportGlobeToStl(exportGroupRef.current);
      const filename = `merry-globe-printable-${Date.now()}.stl`;
      if (isInAppBrowser()) {
        await shareOrDownloadFile(blob, filename, 'Merry Globe 3D Print', globeCaption || 'Merry Globe');
      } else {
        triggerBlobDownload(blob, filename);
      }
    } finally {
      setExportingType(null);
    }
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
    <section className="grid flex-1 grid-cols-1 items-stretch gap-7 lg:grid-cols-12">
      {/* LEFT: Full-height 3D Model Inspection Stage + Minimal Spec Footer */}
      <div className="flex flex-col lg:col-span-6">
        <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-festive-cream/10 bg-gradient-to-b from-pine-850/90 via-pine-900/95 to-pine-950 shadow-festive">
          <div className="h-[42vh] min-h-[320px] w-full flex-1 touch-none cursor-grab active:cursor-grabbing sm:min-h-[380px] lg:h-auto lg:min-h-[440px]">
            <WebGLErrorBoundary>
              <Canvas
                shadows
                dpr={[1, 2]}
                camera={{ position: [0, 2.35, 10.1], fov: 38 }}
                gl={{ preserveDrawingBuffer: true, antialias: true, alpha: true }}
              >
                <SnowGlobeScene exportGroupRef={exportGroupRef} />
              </Canvas>
            </WebGLErrorBoundary>
          </div>

          {/* Clean single-line summary bar (replaces 4 dashboard metric boxes) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-festive-cream/10 bg-pine-950/75 px-5 py-3.5 text-xs text-festive-cream/75">
            <div className="flex items-center gap-4">
              <span>
                <strong className="font-mono text-festive-cream">{photoCount}/4</strong>{' '}
                {lang === 'es' ? 'fotos' : 'photos'}
              </span>
              <span className="text-festive-cream/20">·</span>
              <span>
                <strong className="font-mono text-festive-cream">{activeFigurineCount}/8</strong>{' '}
                {lang === 'es' ? 'figuras' : 'figurines'}
              </span>
              {decorationCount > 0 && (
                <>
                  <span className="text-festive-cream/20">·</span>
                  <span>
                    <strong className="font-mono text-festive-cream">{decorationCount}</strong>{' '}
                    {lang === 'es' ? 'detalles' : 'details'}
                  </span>
                </>
              )}
            </div>
            <span className="truncate font-festive text-sm text-festive-gold">
              {globeCaption || 'Happy Holidays 2026'}
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT: Unified Studio Export Panel (iOS grouped section on mobile) */}
      <div className="flex flex-col lg:col-span-6">
        <div className="flex flex-1 flex-col justify-between space-y-6 rounded-2xl bg-pine-900/55 p-4 sm:p-6 md:studio-surface">
          <div className="space-y-6">
            {/* Header */}
            <div className="border-b border-festive-cream/10 pb-4">
              <h2 className="font-festive text-3xl text-festive-cream">{t.steps.print3d}</h2>
              <p className="mt-1 text-xs leading-relaxed text-festive-cream/65 sm:text-sm">
                {t.print3d.subtitle}
              </p>
            </div>

            {/* 2 Clean 3D Export Options (.GLB and .STL) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-xl border border-festive-cream/10 bg-pine-950/55 p-4">
                <div>
                  <div className="flex items-center gap-2 text-festive-gold">
                    <Box className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase tracking-wider">
                      3D / AR (.GLB)
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-festive-cream/70">
                    {t.print3d.glbDesc}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={exportingType !== null}
                  onClick={handleExportGlb}
                  className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-festive-gold px-4 py-2.5 font-display text-[15px] font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 active:scale-[0.98] disabled:opacity-50 md:min-h-0 md:rounded-lg md:text-sm"
                >
                  <Download className="h-4 w-4" />
                  {exportingType === 'glb'
                    ? t.print3d.exporting
                    : lang === 'es'
                      ? 'Descargar .GLB'
                      : 'Download .GLB'}
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-festive-cream/10 bg-pine-950/55 p-4">
                <div>
                  <div className="flex items-center gap-2 text-festive-cream">
                    <Printer className="h-4 w-4 text-festive-gold" />
                    <span className="text-xs font-semibold uppercase tracking-wider">
                      {lang === 'es' ? 'Impresión 3D (.STL)' : '3D Print (.STL)'}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-festive-cream/70">
                    {t.print3d.stlDesc}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={exportingType !== null}
                  onClick={handleExportStl}
                  className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-pine-700/90 px-4 py-2.5 text-sm font-semibold text-festive-cream transition hover:bg-pine-600 active:scale-[0.98] disabled:opacity-50 md:min-h-0 md:rounded-lg"
                >
                  <Download className="h-4 w-4 text-festive-gold" />
                  {exportingType === 'stl'
                    ? t.print3d.exporting
                    : lang === 'es'
                      ? 'Descargar .STL'
                      : 'Download .STL'}
                </button>
              </div>
            </div>

            {/* Clean Typographic 3D Printing Guide */}
            <div className="border-t border-festive-cream/10 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-festive-cream/70">
                {t.print3d.printTipsTitle}
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-festive-cream/75">
                {t.print3d.printTips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-festive-gold/80" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Subtle Editorial Invite / Copy Link Row (no generic red hype banner) */}
          <div className="flex flex-col justify-between gap-3 border-t border-festive-cream/10 pt-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-festive-cream">{t.print3d.shareTitle}</p>
              <p className="mt-0.5 text-xs text-festive-cream/60">{t.print3d.shareDesc}</p>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-pine-700/85 px-4 py-2.5 text-sm font-semibold text-festive-cream transition hover:bg-pine-600 active:scale-[0.98] md:min-h-0 md:rounded-lg md:text-xs"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-festive-gold" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-festive-gold" />
              )}
              <span>{copied ? t.print3d.copied : t.print3d.copyLink}</span>
            </button>
          </div>
        </div>

        {/* Discreet native-app-style version on Mobile (< md) */}
        <p className="mt-4 text-center text-[11px] text-festive-cream/45 md:hidden">
          Merry Globe v1.0
        </p>
      </div>
    </section>
  );
}
