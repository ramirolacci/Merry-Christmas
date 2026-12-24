import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Undo2,
  Redo2,
  Trash2,
  Download,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ArrowRight,
  Paintbrush,
  Sticker as StickerIcon,
  Crown,
  RotateCw,
  RotateCcw,
  Plus,
  Minus,
} from 'lucide-react';
import {
  useBoothStore,
  type BrushType,
  type DrawStroke,
  type StrokePoint,
} from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';
import { FRAME_STYLES } from '../../data/frames';
import { STICKER_ASSETS } from '../../data/stickers';
import {
  STRIP_HEIGHT,
  STRIP_WIDTH,
  exportStripAsPng,
  renderPhotoStripToCanvas,
  triggerDownload,
} from '../../utils/canvasRender';
import { generateDemoPhotos } from '../../utils/demoPhotos';
import { shareOrDownloadFile } from '../../utils/export3d';
import { isInAppBrowser } from '../../utils/inAppBrowser';
import { BrushPreview } from './BrushPreview';

const BRUSH_LIST: BrushType[] = ['glossy', 'candy', 'polka', 'glitter', 'lights', 'eraser'];

const COLOR_SWATCHES = [
  '#dc2626', // festive red
  '#ffffff', // snow white
  '#ecc44d', // champagne gold
  '#16a34a', // pine green
  '#38bdf8', // ice blue
  '#f472b6', // berry pink
  '#1e293b', // charcoal
  '#a855f7', // winter violet
];

type StudioTab = 'draw' | 'stickers' | 'cutouts';

export function DecorateStep() {
  const { lang, t } = useTranslation();

  const photos = useBoothStore((s) => s.photos);
  const backdrops = useBoothStore((s) => s.backdrops);
  const frameId = useBoothStore((s) => s.frameId);
  const caption = useBoothStore((s) => s.caption);
  const strokes = useBoothStore((s) => s.strokes);
  const redoStrokes = useBoothStore((s) => s.redoStrokes);
  const stickers = useBoothStore((s) => s.stickers);
  const selectedStickerId = useBoothStore((s) => s.selectedStickerId);
  const activeBrush = useBoothStore((s) => s.activeBrush);
  const brushColor = useBoothStore((s) => s.brushColor);
  const brushSize = useBoothStore((s) => s.brushSize);
  const showWatermark = useBoothStore((s) => s.globe.showWatermark);

  const setAllPhotos = useBoothStore((s) => s.setAllPhotos);
  const setFrameId = useBoothStore((s) => s.setFrameId);
  const setCaption = useBoothStore((s) => s.setCaption);
  const setActiveBrush = useBoothStore((s) => s.setActiveBrush);
  const setBrushColor = useBoothStore((s) => s.setBrushColor);
  const setBrushSize = useBoothStore((s) => s.setBrushSize);
  const addStroke = useBoothStore((s) => s.addStroke);
  const undoStroke = useBoothStore((s) => s.undoStroke);
  const redoStroke = useBoothStore((s) => s.redoStroke);
  const clearStrokes = useBoothStore((s) => s.clearStrokes);
  const addSticker = useBoothStore((s) => s.addSticker);
  const updateSticker = useBoothStore((s) => s.updateSticker);
  const removeSticker = useBoothStore((s) => s.removeSticker);
  const setSelectedStickerId = useBoothStore((s) => s.setSelectedStickerId);
  const setActiveStep = useBoothStore((s) => s.setActiveStep);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const activeStrokeRef = useRef<DrawStroke | null>(null);
  const draggingStickerRef = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const [tab, setTab] = useState<StudioTab>('draw');
  const [zoom, setZoom] = useState<number>(1);
  const [stageHeight, setStageHeight] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth < 1024 ? 500 : 720,
  );
  const [isNarrow, setIsNarrow] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [inAppStripPreview, setInAppStripPreview] = useState<string | null>(null);
  const [liveTick, setLiveTick] = useState(0);
  const [showSizePopup, setShowSizePopup] = useState(false);
  const sizePopupTimerRef = useRef<number | null>(null);

  const triggerSizePopup = () => {
    setShowSizePopup(true);
    if (sizePopupTimerRef.current) window.clearTimeout(sizePopupTimerRef.current);
    sizePopupTimerRef.current = window.setTimeout(() => {
      setShowSizePopup(false);
    }, 900);
  };

  useEffect(
    () => () => {
      if (sizePopupTimerRef.current) window.clearTimeout(sizePopupTimerRef.current);
    },
    [],
  );

  const hasAnyPhoto = photos.some(Boolean);
  const selectedSticker = stickers.find((s) => s.id === selectedStickerId) ?? null;

  // Measure left stage height on Desktop only; Mobile uses a stable 460px base so it never shrinks on mount
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 1024);
    window.addEventListener('resize', onResize);

    const el = stageRef.current;
    if (!el) return () => window.removeEventListener('resize', onResize);

    const update = () => {
      if (window.innerWidth >= 1024 && el.clientHeight > 200) {
        setStageHeight(el.clientHeight);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Desktop keyboard shortcuts (Undo, Redo, Delete selected sticker, Zoom)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undoStroke();
      } else if (
        (mod && e.key.toLowerCase() === 'y') ||
        (mod && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        redoStroke();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedStickerId) {
        e.preventDefault();
        removeSticker(selectedStickerId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undoStroke, redoStroke, removeSticker, selectedStickerId]);

  // Render composite strip canvas whenever state or live stroke changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const allStrokes = activeStrokeRef.current
      ? [...strokes, activeStrokeRef.current]
      : strokes;

    renderPhotoStripToCanvas(canvas, {
      photos,
      frameId,
      caption,
      strokes: allStrokes,
      stickers,
      showWatermark,
    }).catch(() => {
      if (!cancelled) {
        // Ignore transient decode cancellation
      }
    });

    return () => {
      cancelled = true;
    };
  }, [photos, frameId, caption, strokes, stickers, showWatermark, liveTick]);

  const getNormalizedPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0.5, y: 0.5 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  }, []);

  const findStickerAtPoint = useCallback(
    (pt: StrokePoint) => {
      for (let i = stickers.length - 1; i >= 0; i--) {
        const s = stickers[i];
        const hitW = 0.14 * s.scale;
        const hitH = 0.048 * s.scale;
        if (Math.abs(pt.x - s.x) <= hitW && Math.abs(pt.y - s.y) <= hitH) {
          return s;
        }
      }
      return null;
    },
    [stickers],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);

    if (tab !== 'draw') {
      const hit = findStickerAtPoint(pt);
      if (hit) {
        setSelectedStickerId(hit.id);
        draggingStickerRef.current = {
          id: hit.id,
          offsetX: pt.x - hit.x,
          offsetY: pt.y - hit.y,
        };
      } else {
        setSelectedStickerId(null);
      }
      return;
    }

    setSelectedStickerId(null);
    activeStrokeRef.current = {
      id: `str_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      brush: activeBrush,
      color: brushColor,
      size: brushSize,
      points: [pt],
    };
    setLiveTick((v) => v + 1);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedPoint(e);

    if (draggingStickerRef.current) {
      const { id, offsetX, offsetY } = draggingStickerRef.current;
      updateSticker(id, {
        x: Math.max(0.05, Math.min(0.95, pt.x - offsetX)),
        y: Math.max(0.03, Math.min(0.96, pt.y - offsetY)),
      });
      return;
    }

    if (activeStrokeRef.current) {
      const pts = activeStrokeRef.current.points;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, (pt.y - last.y) * 3) > 0.004) {
        activeStrokeRef.current.points = [...pts, pt];
        setLiveTick((v) => v + 1);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }

    if (draggingStickerRef.current) {
      draggingStickerRef.current = null;
      return;
    }

    if (activeStrokeRef.current) {
      addStroke(activeStrokeRef.current);
      activeStrokeRef.current = null;
      setLiveTick((v) => v + 1);
    }
  };

  const handleSavePng = async () => {
    setIsSaving(true);
    try {
      const dataUrl = await exportStripAsPng({
        photos,
        frameId,
        caption,
        strokes,
        stickers,
        showWatermark,
      });
      if (isInAppBrowser()) {
        setInAppStripPreview(dataUrl);
        return;
      }
      triggerDownload(dataUrl, `merry-globe-strip-${Date.now()}.png`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleShareStripInApp = async () => {
    if (!inAppStripPreview) return;
    const res = await fetch(inAppStripPreview);
    const blob = await res.blob();
    await shareOrDownloadFile(
      blob,
      `merry-globe-strip-${Date.now()}.png`,
      'Merry Globe',
      caption || 'Happy Holidays 2026',
    );
  };

  const filteredAssets = STICKER_ASSETS.filter((a) =>
    tab === 'cutouts' ? a.category === 'cutout' : a.category === 'sticker',
  );

  // Mobile uses a rock-solid 460px base height from frame 1 (zero shrink); Desktop fills full panel height
  const baseStripHeight = isNarrow ? 460 : Math.max(540, stageHeight - 40);
  const stripHeightPx = Math.round(baseStripHeight * zoom);
  const stripWidthPx = Math.round(stripHeightPx / 3);

  return (
    <section className="grid flex-1 grid-cols-1 items-stretch gap-7 lg:grid-cols-12">
      {/* LEFT WORKSPACE: Matches full height of right options panel + vertical Zoom dock on the left */}
      <div className="flex flex-col lg:col-span-7">
        {!hasAnyPhoto && (
          <div className="mb-3 flex w-full items-center justify-between gap-4 border-b border-festive-cream/15 pb-3 text-xs text-festive-cream/75">
            <span>
              <strong className="font-semibold text-festive-cream">
                {t.decorate.emptyStripTitle}.
              </strong>{' '}
              {t.decorate.emptyStripDesc}
            </span>
            <div className="flex shrink-0 items-center gap-4">
              <button
                type="button"
                onClick={() => setAllPhotos(generateDemoPhotos(backdrops))}
                className="font-semibold text-festive-gold underline decoration-festive-gold/40 underline-offset-4 hover:text-amber-200"
              >
                {t.snap.loadDemo}
              </button>
              <button
                type="button"
                onClick={() => setActiveStep('snap')}
                className="text-festive-cream/80 underline decoration-festive-cream/30 underline-offset-4 hover:text-white"
              >
                {t.steps.snap}
              </button>
            </div>
          </div>
        )}

        <div
          ref={stageRef}
          className="relative flex min-h-[500px] flex-1 items-center justify-center overflow-hidden rounded-2xl bg-pine-950/60 sm:min-h-[540px] md:border md:border-festive-cream/10 md:shadow-festive lg:min-h-[640px]"
        >
          {/* Mobile circular floating sticker controls (< md) */}
          {selectedSticker && tab !== 'draw' && (
            <div className="absolute right-2.5 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-2 md:hidden">
              <button
                type="button"
                aria-label={`${t.decorate.scaleLabel} +`}
                onClick={() =>
                  updateSticker(selectedSticker.id, {
                    scale: Math.min(2.2, Number((selectedSticker.scale + 0.15).toFixed(2))),
                  })
                }
                className="flex h-9 w-9 items-center justify-center rounded-full border border-festive-cream/15 bg-pine-950/75 text-festive-cream shadow-md backdrop-blur-md active:scale-90"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={`${t.decorate.scaleLabel} -`}
                onClick={() =>
                  updateSticker(selectedSticker.id, {
                    scale: Math.max(0.4, Number((selectedSticker.scale - 0.15).toFixed(2))),
                  })
                }
                className="flex h-9 w-9 items-center justify-center rounded-full border border-festive-cream/15 bg-pine-950/75 text-festive-cream shadow-md backdrop-blur-md active:scale-90"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={`${t.decorate.rotateLabel} +15°`}
                onClick={() =>
                  updateSticker(selectedSticker.id, {
                    rotation: ((selectedSticker.rotation + 15 + 180) % 360) - 180,
                  })
                }
                className="flex h-9 w-9 items-center justify-center rounded-full border border-festive-cream/15 bg-pine-950/75 text-festive-cream shadow-md backdrop-blur-md active:scale-90"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={t.decorate.deleteSelected}
                onClick={() => removeSticker(selectedSticker.id)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-red-400/30 bg-red-950/75 text-red-300 shadow-md backdrop-blur-md active:scale-90"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Desktop symmetrical right-side vertical dock (>= md, untouched!) */}
          {selectedSticker && tab !== 'draw' && (
            <div className="absolute right-3.5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-1 rounded-lg border border-festive-cream/12 bg-pine-900/90 p-1.5 text-festive-cream shadow-lg backdrop-blur-sm md:flex">
              {/* Size step controls */}
              <button
                type="button"
                title={`${t.decorate.scaleLabel} +`}
                aria-label={`${t.decorate.scaleLabel} +`}
                onClick={() =>
                  updateSticker(selectedSticker.id, {
                    scale: Math.min(2.2, Number((selectedSticker.scale + 0.15).toFixed(2))),
                  })
                }
                className="rounded p-1.5 transition hover:bg-white/10 hover:text-festive-gold"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-[10px] font-semibold text-festive-cream/85">
                {Math.round(selectedSticker.scale * 100)}%
              </span>
              <button
                type="button"
                title={`${t.decorate.scaleLabel} -`}
                aria-label={`${t.decorate.scaleLabel} -`}
                onClick={() =>
                  updateSticker(selectedSticker.id, {
                    scale: Math.max(0.4, Number((selectedSticker.scale - 0.15).toFixed(2))),
                  })
                }
                className="rounded p-1.5 transition hover:bg-white/10 hover:text-festive-gold"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>

              <div className="my-1 h-px w-6 bg-festive-cream/15" />

              {/* Rotation step controls */}
              <button
                type="button"
                title={`${t.decorate.rotateLabel} +15°`}
                aria-label={`${t.decorate.rotateLabel} +15°`}
                onClick={() =>
                  updateSticker(selectedSticker.id, {
                    rotation: ((selectedSticker.rotation + 15 + 180) % 360) - 180,
                  })
                }
                className="rounded p-1.5 transition hover:bg-white/10 hover:text-festive-gold"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-[10px] font-semibold text-festive-cream/85">
                {selectedSticker.rotation}°
              </span>
              <button
                type="button"
                title={`${t.decorate.rotateLabel} -15°`}
                aria-label={`${t.decorate.rotateLabel} -15°`}
                onClick={() =>
                  updateSticker(selectedSticker.id, {
                    rotation: ((selectedSticker.rotation - 15 + 540) % 360) - 180,
                  })
                }
                className="rounded p-1.5 transition hover:bg-white/10 hover:text-festive-gold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <div className="my-1 h-px w-6 bg-festive-cream/15" />

              {/* Delete selected sticker */}
              <button
                type="button"
                title={t.decorate.deleteSelected}
                aria-label={t.decorate.deleteSelected}
                onClick={() => removeSticker(selectedSticker.id)}
                className="rounded p-1.5 text-festive-cream/70 transition hover:bg-red-500/20 hover:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {/* Mobile circular floating Zoom controls (< md) */}
          <div className="absolute left-2.5 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-festive-cream/15 bg-pine-950/75 text-festive-cream shadow-md backdrop-blur-md active:scale-90"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-festive-cream/15 bg-pine-950/75 text-festive-cream shadow-md backdrop-blur-md active:scale-90"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label={t.decorate.zoomFit}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-festive-cream/15 bg-pine-950/75 text-festive-gold shadow-md backdrop-blur-md active:scale-90"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Desktop vertical Zoom & Fit Dock (>= md, untouched!) */}
          <div className="absolute left-3.5 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-1 rounded-lg border border-festive-cream/12 bg-pine-900/90 p-1.5 text-festive-cream shadow-lg backdrop-blur-sm md:flex">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in"
              title="Zoom +"
              className="rounded p-1.5 transition hover:bg-white/10 hover:text-festive-gold"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <span className="py-1 font-mono text-[11px] font-semibold text-festive-cream/85">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out"
              title="Zoom -"
              className="rounded p-1.5 transition hover:bg-white/10 hover:text-festive-gold"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <div className="my-1 h-px w-6 bg-festive-cream/15" />
            <button
              type="button"
              onClick={() => setZoom(1)}
              title={t.decorate.zoomFit}
              className="flex flex-col items-center gap-0.5 rounded px-1.5 py-1 text-[10px] font-medium text-festive-cream/80 transition hover:bg-white/10 hover:text-festive-gold"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>{t.decorate.zoomFit}</span>
            </button>
          </div>

          {/* Scrollable Strip Canvas Container (balanced left/right padding for both docks) */}
          <div className="flex h-full w-full overflow-auto px-12 py-4 sm:px-16 sm:py-5">
            <div
              className="relative m-auto shrink-0"
              style={{
                width: `${stripWidthPx}px`,
                height: `${stripHeightPx}px`,
              }}
            >
              <canvas
                ref={canvasRef}
                width={STRIP_WIDTH}
                height={STRIP_HEIGHT}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`h-full w-full touch-none rounded shadow-[0_24px_54px_rgba(0,0,0,0.62)] ring-1 ring-white/20 ${
                  tab === 'draw' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
                }`}
              />

              {/* Selection outline around active sticker */}
              {selectedSticker && tab !== 'draw' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded border border-dashed border-festive-gold bg-festive-gold/10"
                  style={{
                    left: `${selectedSticker.x * 100}%`,
                    top: `${selectedSticker.y * 100}%`,
                    width: `${24 * selectedSticker.scale}%`,
                    height: `${8 * selectedSticker.scale}%`,
                    transform: `translate(-50%, -50%) rotate(${selectedSticker.rotation}deg)`,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT STUDIO PANEL: Clean iOS grouped section on mobile, architectural surface on desktop */}
      <aside className="flex flex-col lg:col-span-5">
        <div className="flex flex-1 flex-col justify-between rounded-2xl bg-pine-900/55 p-4 sm:p-5 md:studio-surface">
          <div>
            {/* Editorial underline tabs */}
            <div className="grid grid-cols-3 border-b border-festive-cream/10">
              {[
                { id: 'draw' as const, icon: Paintbrush, label: t.decorate.tabs.draw },
                { id: 'stickers' as const, icon: StickerIcon, label: t.decorate.tabs.stickers },
                { id: 'cutouts' as const, icon: Crown, label: t.decorate.tabs.cutouts },
              ].map(({ id, icon: Icon, label }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`relative flex items-center justify-center gap-1.5 pb-3 pt-1 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'text-festive-gold'
                        : 'text-festive-cream/60 hover:text-festive-cream'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                    {active && (
                      <span className="absolute inset-x-3 bottom-0 h-[2px] bg-festive-gold" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* DRAW TAB */}
            {tab === 'draw' && (
              <div className="mt-4 flex flex-col justify-between space-y-4 lg:h-[388px]">
                {/* Compact studio history toolbar (no giant ghost boxes) */}
                <div className="flex items-center justify-between rounded-lg bg-pine-950/65 px-2.5 py-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={strokes.length === 0}
                      onClick={undoStroke}
                      className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-festive-cream/90 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      {t.decorate.undo}
                    </button>
                    <button
                      type="button"
                      disabled={redoStrokes.length === 0}
                      onClick={redoStroke}
                      className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-festive-cream/90 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
                    >
                      <Redo2 className="h-3.5 w-3.5" />
                      {t.decorate.redo}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={strokes.length === 0}
                    onClick={clearStrokes}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-festive-cream/60 transition hover:text-red-300 disabled:opacity-25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t.decorate.clearDrawing}
                  </button>
                </div>

                {/* 6 Brush Cards */}
                <div className="grid grid-cols-3 gap-2">
                  {BRUSH_LIST.map((b) => {
                    const selected = activeBrush === b;
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setActiveBrush(b)}
                        className={`flex flex-col items-center rounded-lg border p-2 transition ${
                          selected
                            ? 'border-festive-gold bg-pine-950/90'
                            : 'border-festive-cream/10 bg-pine-950/40 hover:border-festive-cream/25'
                        }`}
                      >
                        <BrushPreview brush={b} color={brushColor} />
                        <span
                          className={`mt-1 text-[11px] font-medium ${
                            selected ? 'text-festive-gold' : 'text-festive-cream/80'
                          }`}
                        >
                          {t.decorate.brushes[b]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Color Swatches */}
                <div>
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-festive-cream/70">
                    {t.decorate.color}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {COLOR_SWATCHES.map((hex) => {
                      const active = brushColor === hex;
                      return (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Color ${hex}`}
                          onClick={() => {
                            setBrushColor(hex);
                            if (activeBrush === 'eraser') setActiveBrush('glossy');
                          }}
                          style={{ backgroundColor: hex }}
                          className={`h-7 w-7 rounded-md border transition ${
                            active
                              ? 'scale-105 border-festive-gold ring-2 ring-festive-gold/50 ring-offset-2 ring-offset-pine-900'
                              : 'border-white/25 hover:scale-105'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Refined tactile Brush Size control with live dot preview & filled track */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-festive-cream/70">
                      {t.decorate.brushSize}
                    </span>
                    <div className="flex h-6 w-6 items-center justify-center">
                      <span
                        className="rounded-full border border-white/25 transition-all"
                        style={{
                          width: `${Math.max(6, Math.min(22, brushSize * 0.55))}px`,
                          height: `${Math.max(6, Math.min(22, brushSize * 0.55))}px`,
                          backgroundColor: activeBrush === 'eraser' ? '#f472b6' : brushColor,
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-festive-cream/45" />
                    <div className="relative flex w-full items-center">
                      {(() => {
                        const ratio = (brushSize - 6) / (42 - 6);
                        const trackPct = ratio * 100;
                        const displayPct = Math.round(10 + ratio * 90);
                        return (
                          <>
                            <div
                              aria-live="polite"
                              style={{ left: `calc(${trackPct}% + ${8 - ratio * 16}px)` }}
                              className={`pointer-events-none absolute -top-9 z-20 -translate-x-1/2 rounded-md border border-festive-gold/40 bg-pine-950 px-2 py-0.5 font-mono text-[11px] font-semibold text-festive-gold shadow-md transition-opacity duration-150 ${
                                showSizePopup ? 'opacity-100' : 'opacity-0'
                              }`}
                            >
                              {displayPct}%
                              <span
                                aria-hidden="true"
                                className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-b border-r border-festive-gold/40 bg-pine-950"
                              />
                            </div>
                            <input
                              type="range"
                              min={6}
                              max={42}
                              value={brushSize}
                              onPointerDown={() => setShowSizePopup(true)}
                              onPointerUp={triggerSizePopup}
                              onChange={(e) => {
                                setBrushSize(Number(e.target.value));
                                triggerSizePopup();
                              }}
                              style={{
                                background: `linear-gradient(to right, #ecc44d 0%, #ecc44d ${trackPct}%, rgba(247, 243, 227, 0.18) ${trackPct}%, rgba(247, 243, 227, 0.18) 100%)`,
                              }}
                              className="festive-slider w-full"
                            />
                          </>
                        );
                      })()}
                    </div>
                    <span className="h-3.5 w-3.5 shrink-0 rounded-full bg-festive-cream/45" />
                  </div>
                </div>
              </div>
            )}

            {/* STICKERS & CUT-OUTS TAB */}
            {tab !== 'draw' && (
              <div className="mt-4 flex flex-col gap-3 lg:h-[388px]">
                <p className="h-5 shrink-0 truncate text-xs text-festive-cream/70">
                  {tab === 'cutouts' ? t.decorate.cutoutHint : t.decorate.stickerHint}
                </p>

                <div className="grid grid-cols-4 gap-2">
                  {filteredAssets.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => addSticker(asset.id)}
                      className="flex flex-col items-center justify-center gap-1 rounded-lg border border-festive-cream/10 bg-pine-950/45 p-2 transition hover:border-festive-gold/55 hover:bg-pine-950/80"
                    >
                      <img
                        src={asset.svg}
                        alt={lang === 'es' ? asset.labelEs : asset.labelEn}
                        className="h-9 w-9 object-contain"
                      />
                      <span className="w-full truncate text-center text-[10px] font-medium text-festive-cream/85">
                        {lang === 'es' ? asset.labelEs : asset.labelEn}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* FOOTER CONTROLS: Caption + Frame Style + Clean Architectural Actions */}
          <div className="mt-6 space-y-4 border-t border-festive-cream/10 pt-4">
            <div>
              <label
                htmlFor="strip-caption-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-festive-cream/70"
              >
                {t.decorate.captionLabel}
              </label>
              <input
                id="strip-caption-input"
                type="text"
                maxLength={32}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={t.decorate.captionPlaceholder}
                className="w-full rounded-lg border border-festive-cream/12 bg-pine-950/65 px-3.5 py-2.5 font-festive text-base text-festive-cream placeholder:text-white/30 focus:border-festive-gold focus:outline-none"
              />
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-festive-cream/70">
                {t.decorate.frameStyle}
              </span>
              <div className="grid grid-cols-5 gap-2">
                {FRAME_STYLES.map((f) => {
                  const active = f.id === frameId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      title={lang === 'es' ? f.nameEs : f.nameEn}
                      onClick={() => setFrameId(f.id)}
                      className={`h-10 rounded-lg border transition ${f.previewClass} ${
                        active
                          ? 'ring-2 ring-festive-gold ring-offset-2 ring-offset-pine-900'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSavePng}
                className="flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-pine-700/85 px-3 py-3 text-sm font-semibold text-festive-cream transition hover:bg-pine-600/95 active:scale-[0.98] disabled:opacity-50 md:min-h-0 md:rounded-lg"
              >
                <Download className="h-4 w-4 shrink-0 text-festive-gold" />
                <span>{t.decorate.savePng}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveStep('snowglobe')}
                className="flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-festive-gold px-3 py-3 font-display text-[15px] font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 active:scale-[0.98] md:min-h-0 md:rounded-lg md:text-sm"
              >
                <span>{t.common.nextGlobe}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* In-App Browser (Instagram/TikTok) long-press + native share fallback modal for strip PNG */}
      {inAppStripPreview &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setInAppStripPreview(null);
            }}
            className="fixed inset-0 z-[60] flex items-end justify-center bg-pine-950/85 backdrop-blur-sm sm:items-center sm:p-4"
          >
            <div className="studio-surface flex max-h-[92dvh] w-full max-w-sm flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl">
              <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-festive-cream/25 sm:hidden" />
              <div className="flex items-center justify-between border-b border-festive-cream/10 px-5 py-3">
                <h3 className="font-festive text-xl text-festive-cream">
                  {lang === 'es' ? 'Guardar tu tira' : 'Save your photo strip'}
                </h3>
                <button
                  type="button"
                  onClick={() => setInAppStripPreview(null)}
                  aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
                  className="rounded-lg p-1.5 text-festive-cream/70 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex min-h-0 flex-1 items-center justify-center bg-pine-950/75 p-4">
                <img
                  src={inAppStripPreview}
                  alt={lang === 'es' ? 'Tira navideña lista para guardar' : 'Holiday photo strip'}
                  style={{ WebkitTouchCallout: 'default' }}
                  className="max-h-[54dvh] w-auto select-auto rounded-lg shadow-2xl ring-1 ring-white/15"
                />
              </div>

              <div className="space-y-3 border-t border-festive-cream/10 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3.5">
                <p className="text-center text-xs leading-relaxed text-festive-cream/85">
                  {lang === 'es'
                    ? 'Mantené presionada la imagen arriba y tocá "Guardar en Fotos", o usá el botón de compartir.'
                    : 'Long-press the image above and tap "Save to Photos", or use the Share button below.'}
                </p>
                <button
                  type="button"
                  onClick={handleShareStripInApp}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-festive-gold px-4 py-3 font-display text-[15px] font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 active:scale-[0.98]"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{lang === 'es' ? 'Guardar / Compartir' : 'Save / Share'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
