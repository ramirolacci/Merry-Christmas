import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Undo2,
  Redo2,
  Trash2,
  Download,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ArrowRight,
  Paintbrush,
  Sticker as StickerIcon,
  Crown,
  Sparkles,
  RotateCw,
  Scaling,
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
import { BrushPreview } from './BrushPreview';

const BRUSH_LIST: BrushType[] = ['glossy', 'candy', 'polka', 'glitter', 'lights', 'eraser'];

const COLOR_SWATCHES = [
  '#ef4444', // festive red
  '#ffffff', // snow white
  '#facc15', // gold
  '#22c55e', // pine green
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
  const clearStickers = useBoothStore((s) => s.clearStickers);
  const setSelectedStickerId = useBoothStore((s) => s.setSelectedStickerId);
  const setActiveStep = useBoothStore((s) => s.setActiveStep);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<DrawStroke | null>(null);
  const draggingStickerRef = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const [tab, setTab] = useState<StudioTab>('draw');
  const [zoom, setZoom] = useState<number>(1);
  const [isSaving, setIsSaving] = useState(false);
  const [liveTick, setLiveTick] = useState(0);

  const hasAnyPhoto = photos.some(Boolean);
  const selectedSticker = stickers.find((s) => s.id === selectedStickerId) ?? null;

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
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))));
      } else if (e.key === '-') {
        setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))));
      } else if (e.key === '0') {
        setZoom(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undoStroke, redoStroke, removeSticker, selectedStickerId]);

  // Render composite strip canvas whenever state or active live stroke changes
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
        // Ignore transient image decode cancellations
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
      // Search top-most sticker first
      for (let i = stickers.length - 1; i >= 0; i--) {
        const s = stickers[i];
        const hitW = (0.14 * s.scale);
        const hitH = (0.048 * s.scale);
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

    // Start new brush stroke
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
      triggerDownload(dataUrl, `merry-globe-strip-${Date.now()}.png`);
    } finally {
      setIsSaving(false);
    }
  };

  const filteredAssets = STICKER_ASSETS.filter((a) =>
    tab === 'cutouts' ? a.category === 'cutout' : a.category === 'sticker',
  );

  return (
    <section className="grid flex-1 grid-cols-1 items-stretch gap-5 lg:h-[calc(100vh-96px)] lg:min-h-[600px] lg:max-h-[840px] lg:grid-cols-12">
      {/* LEFT WORKSPACE: Interactive Photo Strip Canvas */}
      <div className="flex flex-col items-center lg:col-span-6 lg:h-full lg:min-h-0 xl:col-span-7">
        {!hasAnyPhoto && (
          <div className="mb-4 flex w-full max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-400/15 px-4 py-3 text-xs text-festive-cream ring-1 ring-festive-gold/40">
            <div>
              <p className="font-display text-sm font-bold text-festive-gold">
                {t.decorate.emptyStripTitle}
              </p>
              <p className="text-festive-cream/80">{t.decorate.emptyStripDesc}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAllPhotos(generateDemoPhotos(backdrops))}
                className="inline-flex items-center gap-1 rounded-full bg-festive-gold px-3 py-1.5 font-display text-xs font-bold text-pine-950 hover:bg-yellow-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t.snap.loadDemo}
              </button>
              <button
                type="button"
                onClick={() => setActiveStep('snap')}
                className="rounded-full bg-white/15 px-3 py-1.5 font-display text-xs font-semibold text-white hover:bg-white/25"
              >
                {t.steps.snap}
              </button>
            </div>
          </div>
        )}

        <div className="relative flex w-full flex-1 flex-col items-center justify-between rounded-3xl bg-pine-950/55 p-4 shadow-festive ring-1 ring-white/10 sm:p-5 lg:min-h-0">
          {/* Interactive Canvas Container */}
          <div className="flex max-h-[68vh] w-full flex-1 items-center justify-center overflow-auto py-1 lg:max-h-none lg:min-h-0">
            <div
              className="relative shrink-0 transition-transform duration-150"
              style={{
                width: `${Math.round(215 * zoom)}px`,
                aspectRatio: '1 / 3',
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
                className={`h-full w-full touch-none rounded-lg shadow-[0_20px_50px_rgba(0,0,0,0.55)] ring-1 ring-white/20 ${
                  tab === 'draw' ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
                }`}
              />

              {/* Visual selection halo around active sticker */}
              {selectedSticker && tab !== 'draw' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-dashed border-festive-gold bg-festive-gold/10 shadow-glow"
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

          {/* Zoom Toolbar + Desktop Shortcuts Hint */}
          <div className="mt-3 flex flex-col items-center gap-1.5">
            <div className="inline-flex items-center gap-1 rounded-full bg-pine-900/90 px-2.5 py-1.5 text-xs font-semibold text-festive-cream ring-1 ring-white/15">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
                aria-label="Zoom out"
                className="rounded-full p-1.5 hover:bg-white/10"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[3.2rem] text-center font-display">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                aria-label="Zoom in"
                className="rounded-full p-1.5 hover:bg-white/10"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <div className="mx-1 h-4 w-px bg-white/15" />
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-white/10"
              >
                <Maximize2 className="h-3 w-3" />
                {t.decorate.zoomFit}
              </button>
            </div>
            <p className="hidden text-[11px] text-festive-cream/55 lg:block">
              {t.decorate.shortcutsHint}
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT STUDIO PANEL: Brushes, Stickers, Cut-outs, Caption & Frame */}
      <aside className="flex flex-col lg:col-span-6 lg:h-full lg:min-h-0 xl:col-span-5">
        <div className="glass-panel flex-1 overflow-y-auto rounded-3xl p-4 shadow-festive sm:p-5">
          {/* Sub-tabs: Draw / Stickers / Cut-out */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-pine-950/60 p-1.5 ring-1 ring-white/10">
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
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'bg-festive-gold text-pine-950 shadow'
                      : 'text-festive-cream/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* DRAW TAB CONTENT */}
          {tab === 'draw' && (
            <div className="mt-4 space-y-4">
              {/* Undo / Redo */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={strokes.length === 0}
                  onClick={undoStroke}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-pine-950/55 py-2 font-display text-xs font-semibold text-festive-cream ring-1 ring-white/15 transition hover:bg-white/10 disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  {t.decorate.undo}
                </button>
                <button
                  type="button"
                  disabled={redoStrokes.length === 0}
                  onClick={redoStroke}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-pine-950/55 py-2 font-display text-xs font-semibold text-festive-cream ring-1 ring-white/15 transition hover:bg-white/10 disabled:opacity-40"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                  {t.decorate.redo}
                </button>
              </div>

              {/* 6 Brush Cards Grid */}
              <div className="grid grid-cols-3 gap-2">
                {BRUSH_LIST.map((b) => {
                  const selected = activeBrush === b;
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setActiveBrush(b)}
                      className={`flex flex-col items-center rounded-2xl p-2 transition ${
                        selected
                          ? 'bg-pine-950/90 ring-2 ring-festive-gold shadow-glow'
                          : 'bg-pine-950/45 ring-1 ring-white/10 hover:bg-pine-950/70'
                      }`}
                    >
                      <BrushPreview brush={b} color={brushColor} />
                      <span className="mt-1 font-display text-[11px] font-semibold text-festive-cream">
                        {t.decorate.brushes[b]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Color Swatches */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-festive-cream/85">
                  <span>{t.decorate.color}</span>
                </div>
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
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          active
                            ? 'scale-110 border-festive-gold ring-2 ring-festive-gold/50'
                            : 'border-white/40 hover:scale-105'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Brush Size Slider */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-festive-cream/85">
                  <span>{t.decorate.brushSize}</span>
                  <span className="rounded-md bg-pine-950/60 px-2 py-0.5 font-display text-festive-gold">
                    {brushSize}px
                  </span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={42}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="festive-slider w-full"
                />
              </div>
            </div>
          )}

          {/* STICKERS & CUT-OUTS TAB CONTENT */}
          {tab !== 'draw' && (
            <div className="mt-4 space-y-4">
              <p className="text-xs leading-relaxed text-festive-cream/80">
                {tab === 'cutouts' ? t.decorate.cutoutHint : t.decorate.stickerHint}
              </p>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {filteredAssets.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => addSticker(asset.id)}
                    className="group flex flex-col items-center justify-center gap-1 rounded-2xl bg-pine-950/50 p-2.5 ring-1 ring-white/10 transition hover:scale-105 hover:bg-pine-950/80 hover:ring-festive-gold/60"
                  >
                    <img
                      src={asset.svg}
                      alt={lang === 'es' ? asset.labelEs : asset.labelEn}
                      className="h-11 w-11 object-contain drop-shadow"
                    />
                    <span className="w-full truncate text-center text-[10px] font-medium text-festive-cream/90">
                      {lang === 'es' ? asset.labelEs : asset.labelEn}
                    </span>
                  </button>
                ))}
              </div>

              {/* Active Sticker Transform Controls */}
              {selectedSticker && (
                <div className="space-y-2.5 rounded-2xl bg-pine-950/65 p-3 ring-1 ring-festive-gold/40">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold text-festive-gold">
                      {t.decorate.scaleLabel} & {t.decorate.rotateLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSticker(selectedSticker.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-500/25 px-2 py-1 text-[11px] font-semibold text-red-200 hover:bg-red-500/45"
                    >
                      <Trash2 className="h-3 w-3" />
                      {t.decorate.deleteSelected}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 flex items-center gap-1 text-[11px] text-festive-cream/80">
                        <Scaling className="h-3 w-3 text-festive-gold" />
                        {t.decorate.scaleLabel} ({Math.round(selectedSticker.scale * 100)}%)
                      </label>
                      <input
                        type="range"
                        min={0.4}
                        max={2.2}
                        step={0.05}
                        value={selectedSticker.scale}
                        onChange={(e) =>
                          updateSticker(selectedSticker.id, { scale: Number(e.target.value) })
                        }
                        className="festive-slider w-full"
                      />
                    </div>
                    <div>
                      <label className="mb-1 flex items-center gap-1 text-[11px] text-festive-cream/80">
                        <RotateCw className="h-3 w-3 text-festive-gold" />
                        {t.decorate.rotateLabel} ({selectedSticker.rotation}°)
                      </label>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={5}
                        value={selectedSticker.rotation}
                        onChange={(e) =>
                          updateSticker(selectedSticker.id, { rotation: Number(e.target.value) })
                        }
                        className="festive-slider w-full"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SHARED FOOTER CONTROLS: Caption + Frame Style + Actions */}
          <div className="mt-5 space-y-4 border-t border-white/10 pt-4">
            {/* Caption */}
            <div>
              <label
                htmlFor="strip-caption-input"
                className="mb-1.5 block text-xs font-semibold text-festive-cream/85"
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
                className="w-full rounded-xl bg-pine-950/70 px-3.5 py-2.5 font-festive text-base text-festive-cream placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-festive-gold"
              />
            </div>

            {/* Frame Border Selector */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-festive-cream/85">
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
                      className={`h-10 rounded-xl border-2 transition ${f.previewClass} ${
                        active ? 'scale-105 ring-2 ring-festive-gold ring-offset-2 ring-offset-pine-900' : 'opacity-85 hover:opacity-100'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Secondary Actions Row */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={tab === 'draw' ? clearStrokes : clearStickers}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-pine-950/60 px-3 py-2.5 font-display text-xs font-semibold text-festive-cream/90 ring-1 ring-white/15 transition hover:bg-red-500/25 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {tab === 'draw' ? t.decorate.clearDrawing : t.decorate.clearStickers}
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={handleSavePng}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-festive-gold/20 px-3 py-2.5 font-display text-xs font-bold text-festive-gold ring-1 ring-festive-gold/50 transition hover:bg-festive-gold/30 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                {t.decorate.savePng}
              </button>
            </div>

            {/* Primary CTA to Snow Globe 3D */}
            <button
              type="button"
              onClick={() => setActiveStep('snowglobe')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-festive-gold px-5 py-3.5 font-display text-base font-bold text-pine-950 shadow-glow transition hover:scale-[1.01] hover:bg-yellow-300"
            >
              <span>{t.common.nextGlobe}</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>
    </section>
  );
}
