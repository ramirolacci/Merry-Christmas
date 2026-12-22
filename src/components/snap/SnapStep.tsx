import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  SwitchCamera,
  Upload,
  Aperture,
  Trash2,
  RefreshCw,
  ArrowRight,
  Check,
  Move,
  Minus,
  Plus,
} from 'lucide-react';
import type { ImageSegmenter } from '@mediapipe/tasks-vision';
import { BACKDROPS, getBackdropById } from '../../data/backdrops';
import { DEFAULT_CROP, useBoothStore, type PhotoCrop } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';
import {
  compositeSegmentedPerson,
  getSelfieSegmenter,
  renderFramedPhoto,
  type SegmenterStatus,
} from '../../utils/segmentation';
import { generateDemoPhotos } from '../../utils/demoPhotos';

const CAM_W = 640;
const CAM_H = 480;
const FAIRY_LIGHTS = Array.from({ length: 14 }, (_, i) => i);

export function SnapStep() {
  const { lang, t } = useTranslation();

  const photos = useBoothStore((s) => s.photos);
  const rawPhotos = useBoothStore((s) => s.rawPhotos);
  const photoCrops = useBoothStore((s) => s.photoCrops);
  const backdrops = useBoothStore((s) => s.backdrops);
  const selectedSlot = useBoothStore((s) => s.selectedSlot);
  const aiSegmentationEnabled = useBoothStore((s) => s.aiSegmentationEnabled);
  const mirrorCamera = useBoothStore((s) => s.mirrorCamera);

  const setSelectedSlot = useBoothStore((s) => s.setSelectedSlot);
  const setPhoto = useBoothStore((s) => s.setPhoto);
  const setRawPhoto = useBoothStore((s) => s.setRawPhoto);
  const setPhotoCrop = useBoothStore((s) => s.setPhotoCrop);
  const setAllPhotos = useBoothStore((s) => s.setAllPhotos);
  const setSlotBackdrop = useBoothStore((s) => s.setSlotBackdrop);
  const setAllBackdrops = useBoothStore((s) => s.setAllBackdrops);
  const setAiSegmentationEnabled = useBoothStore((s) => s.setAiSegmentationEnabled);
  const setMirrorCamera = useBoothStore((s) => s.setMirrorCamera);
  const setActiveStep = useBoothStore((s) => s.setActiveStep);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const personCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const slotFileInputRef = useRef<HTMLInputElement | null>(null);
  const segmenterRef = useRef<ImageSegmenter | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isMountedRef = useRef(true);

  const dragRef = useRef<{
    slot: number;
    startX: number;
    startY: number;
    origCrop: PhotoCrop;
    moved: boolean;
  } | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [segStatus, setSegStatus] = useState<SegmenterStatus>('idle');
  const [processingSlots, setProcessingSlots] = useState<Record<number, boolean>>({});
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturingSequence, setIsCapturingSequence] = useState(false);
  const [flashActive, setFlashActive] = useState(false);
  const [uploadTargetSlot, setUploadTargetSlot] = useState<number | null>(null);

  const currentBackdropId = backdrops[selectedSlot] ?? 'winter-village';
  const filledCount = photos.filter(Boolean).length;

  useEffect(() => {
    personCanvasRef.current = document.createElement('canvas');
    maskCanvasRef.current = document.createElement('canvas');
  }, []);

  // Load MediaPipe VIDEO segmenter lazily when camera is ON and AI backdrop is enabled
  useEffect(() => {
    if (!cameraActive || !aiSegmentationEnabled || currentBackdropId === 'none') return;
    if (segmenterRef.current || segStatus === 'loading' || segStatus === 'error') return;

    let cancelled = false;
    setSegStatus('loading');

    const timeoutId = window.setTimeout(() => {
      if (!cancelled && !segmenterRef.current) {
        setSegStatus('error');
      }
    }, 12000);

    getSelfieSegmenter()
      .then((seg) => {
        window.clearTimeout(timeoutId);
        if (!cancelled) {
          segmenterRef.current = seg;
          setSegStatus('ready');
        }
      })
      .catch(() => {
        window.clearTimeout(timeoutId);
        if (!cancelled) {
          setSegStatus('error');
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [cameraActive, aiSegmentationEnabled, currentBackdropId, segStatus]);

  // Re-bake a slot's final 4:3 image from its raw original + crop + backdrop + AI toggle
  const bakeSlot = useCallback(
    async (
      slotIdx: number,
      override?: {
        raw?: string | null;
        crop?: PhotoCrop;
        backdropId?: string;
        aiEnabled?: boolean;
      },
    ) => {
      const state = useBoothStore.getState();
      const raw = override?.raw !== undefined ? override.raw : state.rawPhotos[slotIdx];
      if (!raw) return;

      const crop = override?.crop ?? state.photoCrops[slotIdx] ?? DEFAULT_CROP;
      const backdropId = override?.backdropId ?? state.backdrops[slotIdx] ?? 'winter-village';
      const aiEnabled =
        override?.aiEnabled !== undefined ? override.aiEnabled : state.aiSegmentationEnabled;

      setProcessingSlots((prev) => ({ ...prev, [slotIdx]: true }));
      try {
        const framed = await renderFramedPhoto(raw, crop, backdropId, aiEnabled);
        setPhoto(slotIdx, framed);
      } finally {
        setProcessingSlots((prev) => ({ ...prev, [slotIdx]: false }));
      }
    },
    [setPhoto],
  );

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = useCallback(
    async (overrideMode?: 'user' | 'environment'): Promise<boolean> => {
      const targetMode = overrideMode ?? facingMode;
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(t.snap.cameraError);
        return false;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 960 },
            height: { ideal: 720 },
            facingMode: { ideal: targetMode },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
        return true;
      } catch {
        setCameraError(t.snap.cameraError);
        return false;
      }
    },
    [facingMode, t.snap.cameraError],
  );

  const handleSwitchCamera = async () => {
    if (isCapturingSequence) return;
    const nextMode: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    if (cameraActive) {
      await startCamera(nextMode);
    }
  };

  // Live camera + AI backdrop render loop
  useEffect(() => {
    let animId = 0;
    let lastVideoTime = -1;

    const renderFrame = (nowMs: number) => {
      const canvas = previewCanvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const timeSec = nowMs / 1000;
        const backdrop = getBackdropById(currentBackdropId);
        backdrop.draw(ctx, CAM_W, CAM_H, timeSec);

        const video = videoRef.current;
        const shouldMirror = facingMode === 'user' && mirrorCamera;
        if (cameraActive && video && video.readyState >= 2) {
          const useAi =
            aiSegmentationEnabled &&
            currentBackdropId !== 'none' &&
            segmenterRef.current !== null &&
            personCanvasRef.current !== null &&
            maskCanvasRef.current !== null;

          if (useAi && segmenterRef.current) {
            try {
              if (video.currentTime !== lastVideoTime) {
                lastVideoTime = video.currentTime;
                const result = segmenterRef.current.segmentForVideo(video, nowMs);
                const mask = result.confidenceMasks?.[0];
                if (mask) {
                  const data = mask.getAsFloat32Array();
                  compositeSegmentedPerson(
                    ctx,
                    video,
                    personCanvasRef.current!,
                    maskCanvasRef.current!,
                    data,
                    mask.width,
                    mask.height,
                    shouldMirror,
                  );
                }
                result.close();
              } else if (personCanvasRef.current) {
                ctx.drawImage(personCanvasRef.current, 0, 0, CAM_W, CAM_H);
              }
            } catch {
              drawRawVideo(ctx, video, shouldMirror);
            }
          } else {
            drawRawVideo(ctx, video, shouldMirror);
          }
        }
      }
      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [cameraActive, currentBackdropId, aiSegmentationEnabled, mirrorCamera, facingMode]);

  const snapCurrentCanvas = useCallback(
    (slotIndex: number) => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      setRawPhoto(slotIndex, dataUrl);
      setPhoto(slotIndex, dataUrl);
      setFlashActive(true);
      setTimeout(() => setFlashActive(false), 180);
    },
    [setPhoto, setRawPhoto],
  );

  const runCountdownAndSnap = useCallback(
    async (slotsToCapture: number[]) => {
      if (isCapturingSequence) return;
      if (!cameraActive) {
        const ok = await startCamera();
        if (!ok) return;
        await new Promise((r) => setTimeout(r, 450));
      }

      setIsCapturingSequence(true);
      for (const slot of slotsToCapture) {
        if (!isMountedRef.current) break;
        setSelectedSlot(slot);
        for (let count = 3; count >= 1; count--) {
          if (!isMountedRef.current) break;
          setCountdown(count);
          await new Promise((r) => setTimeout(r, 800));
        }
        if (!isMountedRef.current) break;
        setCountdown(null);
        snapCurrentCanvas(slot);
        await new Promise((r) => setTimeout(r, 450));
      }
      if (isMountedRef.current) {
        setCountdown(null);
        setIsCapturingSequence(false);
      }
    },
    [cameraActive, isCapturingSequence, setSelectedSlot, snapCurrentCanvas, startCamera],
  );

  /**
   * Preserves the full uncropped aspect ratio of an uploaded photo (downscaled to max 1400px)
   * so users can drag & zoom freely like Instagram Layout without losing heads or edges!
   */
  const readFileAsFullDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 1400;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(reader.result as string);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.92));
        };
        img.onerror = reject;
        img.src = reader.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4);
    if (files.length === 0) return;

    try {
      let slotIdx = selectedSlot;
      for (const file of files) {
        try {
          const rawUrl = await readFileAsFullDataUrl(file);
          const target = slotIdx;
          setRawPhoto(target, rawUrl);
          await bakeSlot(target, { raw: rawUrl, crop: { ...DEFAULT_CROP } });
          slotIdx = (slotIdx + 1) % 4;
        } catch {
          // Skip unreadable or unsupported image files without breaking remaining uploads
        }
      }
      setSelectedSlot(slotIdx);
    } finally {
      e.target.value = '';
    }
  };

  const handleSingleSlotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadTargetSlot === null) return;
    const target = uploadTargetSlot;
    try {
      const rawUrl = await readFileAsFullDataUrl(file);
      setRawPhoto(target, rawUrl);
      await bakeSlot(target, { raw: rawUrl, crop: { ...DEFAULT_CROP } });
    } catch {
      // Ignore unreadable image files safely
    } finally {
      setUploadTargetSlot(null);
      e.target.value = '';
    }
  };

  // Selecting a backdrop automatically enables/disables AI backdrop and applies it to the active slot's photo!
  const handleSelectBackdrop = async (backdropId: string) => {
    setSlotBackdrop(selectedSlot, backdropId);
    const shouldEnableAi = backdropId !== 'none';
    setAiSegmentationEnabled(shouldEnableAi);
    if (rawPhotos[selectedSlot]) {
      await bakeSlot(selectedSlot, { backdropId, aiEnabled: shouldEnableAi });
    }
  };

  const handleUseBackdropForAll = async () => {
    setAllBackdrops(currentBackdropId);
    const shouldEnableAi = currentBackdropId !== 'none';
    setAiSegmentationEnabled(shouldEnableAi);
    const slotsWithPhotos = [0, 1, 2, 3].filter((i) => Boolean(rawPhotos[i]));
    await Promise.all(
      slotsWithPhotos.map((i) =>
        bakeSlot(i, { backdropId: currentBackdropId, aiEnabled: shouldEnableAi }),
      ),
    );
  };

  const handleToggleAi = async () => {
    const nextEnabled = !aiSegmentationEnabled;
    setAiSegmentationEnabled(nextEnabled);
    // If user turned AI ON while on 'none', switch to winter-village so they see it work immediately
    const targetBackdrop =
      nextEnabled && currentBackdropId === 'none' ? 'winter-village' : currentBackdropId;
    if (targetBackdrop !== currentBackdropId) {
      setSlotBackdrop(selectedSlot, targetBackdrop);
    }
    if (rawPhotos[selectedSlot]) {
      await bakeSlot(selectedSlot, { backdropId: targetBackdrop, aiEnabled: nextEnabled });
    }
  };

  const handleLoadDemo = () => {
    const demo = generateDemoPhotos(backdrops);
    setAllPhotos(demo);
  };

  // Instagram Layout-style drag-to-reposition inside each photo slot
  const handleSlotPointerDown = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
    setSelectedSlot(idx);
    if (!rawPhotos[idx]) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      slot: idx,
      startX: e.clientX,
      startY: e.clientY,
      origCrop: photoCrops[idx] ?? DEFAULT_CROP,
      moved: false,
    };
  };

  const handleSlotPointerMove = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.slot !== idx) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;

    const rect = e.currentTarget.getBoundingClientRect();
    const sensitivity = 1.15 / Math.max(1, drag.origCrop.zoom * 0.7);
    const nextX = drag.origCrop.x - (dx / (rect.width || 1)) * sensitivity;
    const nextY = drag.origCrop.y - (dy / (rect.height || 1)) * sensitivity;

    setPhotoCrop(idx, { x: nextX, y: nextY });
  };

  const handleSlotPointerUp = async (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.slot !== idx) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    if (drag.moved) {
      await bakeSlot(idx);
    }
  };

  const handleStepZoom = async (idx: number, delta: number) => {
    const cur = photoCrops[idx] ?? DEFAULT_CROP;
    const nextZoom = Number(Math.max(1, Math.min(2.4, cur.zoom + delta)).toFixed(2));
    setPhotoCrop(idx, { zoom: nextZoom });
    await bakeSlot(idx, { crop: { ...cur, zoom: nextZoom } });
  };

  const selectedHasRaw = Boolean(rawPhotos[selectedSlot]);

  return (
    <section className="grid flex-1 grid-cols-1 items-start gap-7 lg:grid-cols-12">
      {/* Keep video rendered at 1x1 opacity-0 (never display:none) so iOS Safari decodes camera frames reliably */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="pointer-events-none absolute h-px w-px opacity-0"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleMultiUpload}
        className="hidden"
      />
      <input
        ref={slotFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleSingleSlotUpload}
        className="hidden"
      />

      {/* LEFT COLUMN: Velvet Burgundy Photobooth Cabinet */}
      <div className="lg:col-span-9">
        <div className="overflow-hidden rounded-2xl border border-festive-gold/20 bg-gradient-to-b from-festive-red via-festive-redDark to-[#510d11] p-3.5 sm:p-5 md:border-festive-gold/25 md:shadow-festive">
          {/* Warm architectural fairy lights */}
          <div
            aria-hidden="true"
            className="pointer-events-none mb-3.5 flex items-center justify-between px-3"
          >
            {FAIRY_LIGHTS.map((i) => (
              <span
                key={i}
                style={{ animationDelay: `${(i % 5) * 0.4}s` }}
                className={`h-2 w-2 animate-twinkle rounded-full ${
                  i % 2 === 0
                    ? 'bg-amber-200 shadow-[0_0_8px_rgba(253,230,138,0.85)]'
                    : 'bg-festive-cream/90 shadow-[0_0_6px_rgba(255,255,255,0.75)]'
                }`}
              />
            ))}
          </div>

          {/* Camera Stage */}
          <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-xl bg-pine-950 ring-1 ring-festive-gold/45">
            <canvas
              ref={previewCanvasRef}
              width={CAM_W}
              height={CAM_H}
              className="h-full w-full object-cover"
            />

            {flashActive && (
              <div className="pointer-events-none absolute inset-0 bg-white/90 transition-opacity" />
            )}

            {countdown !== null && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
                <span className="font-display text-8xl font-bold text-white drop-shadow-[0_6px_20px_rgba(0,0,0,0.7)] sm:text-9xl">
                  {countdown}
                </span>
              </div>
            )}

            {/* Clean camera-off overlay (ZERO duplicate buttons below!) */}
            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-pine-950/60 p-6 text-center backdrop-blur-[3px]">
                <Camera className="mb-3 h-9 w-9 text-festive-gold/90" strokeWidth={1.6} />
                <p className="max-w-md text-sm leading-relaxed text-festive-cream/95 sm:text-base">
                  {cameraError ?? t.snap.cameraOffPrompt}
                </p>

                <button
                  type="button"
                  onClick={() => startCamera()}
                  className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-festive-gold px-6 py-3 font-display text-[15px] font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 active:scale-[0.98] md:min-h-0 md:rounded-lg md:text-sm"
                >
                  <Camera className="h-4 w-4" />
                  {t.snap.turnOnCamera}
                </button>

                <div className="mt-4 flex items-center gap-4 text-xs text-festive-cream/80">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="underline decoration-festive-cream/40 underline-offset-4 transition hover:text-festive-cream"
                  >
                    {t.snap.uploadPhotos}
                  </button>
                  <span className="text-festive-cream/25">·</span>
                  <button
                    type="button"
                    onClick={handleLoadDemo}
                    className="underline decoration-festive-gold/45 underline-offset-4 transition hover:text-festive-gold"
                  >
                    {t.snap.loadDemo}
                  </button>
                </div>
              </div>
            )}

            {/* Minimal top HUD + Mobile front/rear camera switch when camera is active */}
            {cameraActive && (
              <>
                <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent px-4 py-3 text-xs text-festive-cream">
                  <span className="flex items-center gap-2 font-medium">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    {t.snap.photoSlot} {selectedSlot + 1} / 4
                  </span>
                  {aiSegmentationEnabled && currentBackdropId !== 'none' && (
                    <span className="text-festive-cream/90">
                      {segStatus === 'loading'
                        ? t.snap.aiLoading
                        : segStatus === 'ready'
                          ? t.snap.aiReady
                          : t.snap.aiFallback}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={isCapturingSequence}
                  onClick={handleSwitchCamera}
                  aria-label={lang === 'es' ? 'Cambiar cámara' : 'Switch camera'}
                  title={lang === 'es' ? 'Cambiar cámara' : 'Switch camera'}
                  className="absolute bottom-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-festive-cream/25 bg-pine-950/75 text-festive-cream shadow-md backdrop-blur-md transition active:scale-90 disabled:opacity-45 md:hidden"
                >
                  <SwitchCamera className="h-4 w-4 text-festive-gold" />
                </button>
              </>
            )}
          </div>

          {/* Camera Controls & Contextual Switches (only shows relevant controls — zero clutter!) */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {cameraActive ? (
                <>
                  {/* Authentic camera shutter segmented control (48px native touch height on mobile) */}
                  <div className="inline-flex w-full overflow-hidden rounded-xl border border-festive-gold/40 bg-black/25 sm:w-auto md:rounded-lg">
                    <button
                      type="button"
                      disabled={isCapturingSequence}
                      onClick={() => runCountdownAndSnap([0, 1, 2, 3])}
                      className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 bg-festive-gold px-4 py-2.5 text-sm font-bold tracking-wide text-pine-950 transition hover:bg-amber-300 active:scale-[0.98] disabled:opacity-55 sm:flex-none md:min-h-0 md:py-2"
                    >
                      <Aperture className="h-4 w-4" strokeWidth={2.2} />
                      {isCapturingSequence
                        ? t.snap.takingPhotos
                        : lang === 'es'
                          ? 'Disparar 4 fotos'
                          : 'Shoot 4 photos'}
                    </button>
                    <button
                      type="button"
                      disabled={isCapturingSequence}
                      onClick={() => runCountdownAndSnap([selectedSlot])}
                      className="inline-flex min-h-[48px] items-center justify-center gap-1.5 border-l border-pine-950/20 px-4 py-2.5 text-xs font-semibold text-festive-cream transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-50 md:min-h-0 md:px-3.5 md:py-2 md:text-sm"
                    >
                      {lang === 'es' ? `Solo foto ${selectedSlot + 1}` : `Photo ${selectedSlot + 1} only`}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-festive-cream/80 transition hover:text-white"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {t.snap.uploadPhotos}
                  </button>

                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-festive-cream/65 transition hover:text-white"
                  >
                    <CameraOff className="h-3.5 w-3.5" />
                    {t.snap.turnOffCamera}
                  </button>
                </>
              ) : (
                <span className="text-xs font-medium text-festive-cream/75">
                  {t.snap.backdropFor} {selectedSlot + 1}
                </span>
              )}
            </div>

            {/* Clean single-button switches (Espejo only appears when camera is ON!) */}
            <div className="flex items-center gap-5 text-xs font-medium text-festive-cream/90">
              <button
                type="button"
                role="switch"
                aria-checked={aiSegmentationEnabled}
                onClick={handleToggleAi}
                className="flex items-center gap-2.5 focus:outline-none"
              >
                <span>{t.snap.aiBgToggle}</span>
                <span
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    aiSegmentationEnabled ? 'bg-festive-gold' : 'bg-black/45 ring-1 ring-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                      aiSegmentationEnabled
                        ? 'translate-x-4 bg-pine-950'
                        : 'translate-x-1 bg-festive-cream/70'
                    }`}
                  />
                </span>
              </button>

              {cameraActive && facingMode === 'user' && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={mirrorCamera}
                  onClick={() => setMirrorCamera(!mirrorCamera)}
                  className="flex items-center gap-2.5 focus:outline-none"
                >
                  <span>{t.snap.mirrorToggle}</span>
                  <span
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      mirrorCamera ? 'bg-festive-gold' : 'bg-black/45 ring-1 ring-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                        mirrorCamera
                          ? 'translate-x-4 bg-pine-950'
                          : 'translate-x-1 bg-festive-cream/70'
                      }`}
                    />
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Backdrop Selector Row */}
          <div className="mt-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-festive-cream/80">
                {cameraActive ? `${t.snap.backdropFor} ${selectedSlot + 1}` : ''}
              </span>
              <button
                type="button"
                onClick={handleUseBackdropForAll}
                className="text-xs font-medium text-festive-gold underline decoration-festive-gold/40 underline-offset-4 transition hover:text-amber-200"
              >
                {t.snap.useForAll}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 p-0.5 sm:grid-cols-6">
              {BACKDROPS.map((bd) => {
                const active = bd.id === currentBackdropId;
                return (
                  <button
                    key={bd.id}
                    type="button"
                    onClick={() => handleSelectBackdrop(bd.id)}
                    className="group flex flex-col items-start gap-1.5 text-left focus:outline-none"
                  >
                    <div
                      className={`h-11 w-full rounded-lg transition-all ${
                        active
                          ? 'ring-2 ring-festive-gold ring-offset-2 ring-offset-festive-redDark'
                          : 'opacity-80 ring-1 ring-white/15 group-hover:opacity-100'
                      }`}
                      style={{ background: bd.previewGradient }}
                    />
                    <span
                      className={`w-full truncate text-[11px] font-medium ${
                        active ? 'text-festive-gold' : 'text-festive-cream/75'
                      }`}
                    >
                      {lang === 'es' ? bd.nameEs : bd.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Proportional Vertical Photo Strip (clean iOS grouped section on mobile) */}
      <aside className="lg:col-span-3">
        <div className="mx-auto w-full rounded-2xl bg-pine-900/55 p-4 sm:max-w-[540px] md:studio-surface lg:max-w-none">
          <div className="border-b border-festive-cream/10 pb-3">
            <h2 className="font-festive text-2xl text-festive-cream">{t.snap.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-festive-cream/65">
              {selectedHasRaw ? t.snap.dragToFrame : t.snap.subtitle}
            </p>
          </div>

          {/* 4 Photo Slots always stacked vertically like a true 4-photo strip on both Mobile & Desktop */}
          <div className="mx-auto mt-3.5 grid max-w-[235px] grid-cols-1 gap-2.5 rounded-xl border border-festive-cream/10 bg-pine-950/35 p-2.5 lg:max-w-none lg:border-0 lg:bg-transparent lg:p-0">
            {[0, 1, 2, 3].map((idx) => {
              const photo = photos[idx];
              const raw = rawPhotos[idx];
              const crop = photoCrops[idx] ?? DEFAULT_CROP;
              const isSelected = selectedSlot === idx;
              const isBusy = Boolean(processingSlots[idx]);

              // While dragging a raw photo without AI overlay, preview raw directly for buttery 60fps panning!
              const useLiveRawPreview =
                Boolean(raw) && (!aiSegmentationEnabled || backdrops[idx] === 'none');

              return (
                <div
                  key={idx}
                  onPointerDown={(e) => handleSlotPointerDown(idx, e)}
                  onPointerMove={(e) => handleSlotPointerMove(idx, e)}
                  onPointerUp={(e) => handleSlotPointerUp(idx, e)}
                  onPointerCancel={(e) => handleSlotPointerUp(idx, e)}
                  className={`group relative aspect-[4/3] w-full select-none overflow-hidden rounded-lg border transition-all ${
                    raw ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-pointer'
                  } ${
                    isSelected
                      ? 'border-festive-gold ring-1 ring-festive-gold/50'
                      : 'border-festive-cream/15 hover:border-festive-cream/35'
                  } ${photo ? 'bg-pine-950' : 'bg-pine-950/55'}`}
                >
                  {photo ? (
                    <>
                      {useLiveRawPreview && raw ? (
                        <img
                          src={raw}
                          alt={`${t.snap.photoSlot} ${idx + 1}`}
                          draggable={false}
                          className="h-full w-full object-cover"
                          style={{
                            objectPosition: `${crop.x * 100}% ${crop.y * 100}%`,
                            transform: `scale(${crop.zoom})`,
                            transformOrigin: `${crop.x * 100}% ${crop.y * 100}%`,
                          }}
                        />
                      ) : (
                        <img
                          src={photo}
                          alt={`${t.snap.photoSlot} ${idx + 1}`}
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                      )}

                      {isBusy && (
                        <div className="absolute inset-0 flex items-center justify-center bg-pine-950/65 text-[11px] font-medium text-festive-gold backdrop-blur-[1px]">
                          {t.snap.aiApplyingPhoto}
                        </div>
                      )}

                      {/* In-photo Zoom controls (− 1.0x +) & drag indicator */}
                      {!isBusy && raw && (
                        <div
                          onPointerDown={(e) => e.stopPropagation()}
                          className="absolute left-1.5 top-1.5 flex items-center gap-0.5 rounded bg-black/60 px-1 py-0.5 text-[10px] font-mono text-white backdrop-blur-sm opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          <button
                            type="button"
                            disabled={crop.zoom <= 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStepZoom(idx, -0.2);
                            }}
                            aria-label="Zoom out photo"
                            className="rounded p-1 hover:bg-white/20 disabled:opacity-35 sm:p-0.5"
                          >
                            <Minus className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
                          </button>
                          <span className="min-w-[2.1rem] text-center">
                            {crop.zoom.toFixed(1)}x
                          </span>
                          <button
                            type="button"
                            disabled={crop.zoom >= 2.4}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStepZoom(idx, 0.2);
                            }}
                            aria-label="Zoom in photo"
                            className="rounded p-1 hover:bg-white/20 disabled:opacity-35 sm:p-0.5"
                          >
                            <Plus className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
                          </button>
                        </div>
                      )}

                      {!isBusy && (
                        <div className="pointer-events-none absolute right-1.5 top-1.5 rounded bg-black/50 p-1 text-white/85 opacity-0 transition group-hover:opacity-100">
                          <Move className="h-3 w-3" />
                        </div>
                      )}

                      <div
                        onPointerDown={(e) => e.stopPropagation()}
                        className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2 pb-1.5 pt-5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <span className="font-mono text-[11px] font-semibold text-white">
                          0{idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          {cameraActive && (
                            <button
                              type="button"
                              title={t.snap.retake}
                              onClick={(e) => {
                                e.stopPropagation();
                                runCountdownAndSnap([idx]);
                              }}
                              className="rounded bg-black/55 p-1 text-white hover:bg-festive-gold hover:text-pine-950"
                            >
                              <RefreshCw className="h-3 w-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            title={t.snap.replace}
                            onClick={(e) => {
                              e.stopPropagation();
                              setUploadTargetSlot(idx);
                              slotFileInputRef.current?.click();
                            }}
                            className="rounded bg-black/55 p-1 text-white hover:bg-white hover:text-pine-950"
                          >
                            <Upload className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRawPhoto(idx, null);
                              setPhoto(idx, null);
                            }}
                            className="rounded bg-black/55 p-1 text-white hover:bg-red-600"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-festive-cream/65">
                      <span className="font-mono text-[11px] text-festive-gold/70">
                        0{idx + 1}
                      </span>
                      <span className="text-xs font-medium text-festive-cream/85">
                        {lang === 'es'
                          ? getBackdropById(backdrops[idx]).nameEs
                          : getBackdropById(backdrops[idx]).nameEn}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Clean status & primary CTA (no duplicate demo button or bottom zoom block) */}
          <div className="mt-4 space-y-2.5 border-t border-festive-cream/10 pt-3.5">
            <p className="text-xs text-festive-cream/65">
              {filledCount === 4 ? (
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <Check className="h-3.5 w-3.5" />
                  {t.snap.readyBanner}
                </span>
              ) : (
                `${filledCount} / 4`
              )}
            </p>

            <button
              type="button"
              disabled={filledCount === 0}
              onClick={() => setActiveStep('decorate')}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-festive-gold px-4 py-3 font-display text-[15px] font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35 md:min-h-0 md:rounded-lg md:text-sm"
            >
              <span>{t.common.nextDecorate}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </section>
  );
}

function drawRawVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  mirror: boolean,
) {
  const vw = video.videoWidth || CAM_W;
  const vh = video.videoHeight || CAM_H;
  const vRatio = vw / vh;
  const cRatio = CAM_W / CAM_H;
  let sx = 0;
  let sy = 0;
  let sw = vw;
  let sh = vh;
  if (vRatio > cRatio) {
    sw = vh * cRatio;
    sx = (vw - sw) * 0.5;
  } else {
    sh = vw / cRatio;
    sy = (vh - sh) * 0.5;
  }

  ctx.save();
  if (mirror) {
    ctx.translate(CAM_W, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, CAM_W, CAM_H);
  ctx.restore();
}
