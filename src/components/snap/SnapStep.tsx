import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Upload,
  Sparkles,
  FlipHorizontal2,
  Wand2,
  Trash2,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Images,
} from 'lucide-react';
import type { ImageSegmenter } from '@mediapipe/tasks-vision';
import { BACKDROPS, getBackdropById } from '../../data/backdrops';
import { useBoothStore } from '../../store/useBoothStore';
import { useTranslation } from '../../i18n/useTranslation';
import {
  compositeSegmentedPerson,
  getSelfieSegmenter,
  type SegmenterStatus,
} from '../../utils/segmentation';
import { generateDemoPhotos } from '../../utils/demoPhotos';

const CAM_W = 640;
const CAM_H = 480;

// Decorative fairy lights positioned around the red photobooth frame
const FAIRY_LIGHTS = Array.from({ length: 24 }, (_, i) => i);

export function SnapStep() {
  const { lang, t } = useTranslation();

  const photos = useBoothStore((s) => s.photos);
  const backdrops = useBoothStore((s) => s.backdrops);
  const selectedSlot = useBoothStore((s) => s.selectedSlot);
  const aiSegmentationEnabled = useBoothStore((s) => s.aiSegmentationEnabled);
  const mirrorCamera = useBoothStore((s) => s.mirrorCamera);

  const setSelectedSlot = useBoothStore((s) => s.setSelectedSlot);
  const setPhoto = useBoothStore((s) => s.setPhoto);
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

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [segStatus, setSegStatus] = useState<SegmenterStatus>('idle');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturingSequence, setIsCapturingSequence] = useState(false);
  const [flashActive, setFlashActive] = useState(false);
  const [uploadTargetSlot, setUploadTargetSlot] = useState<number | null>(null);

  const currentBackdropId = backdrops[selectedSlot] ?? 'winter-village';
  const filledCount = photos.filter(Boolean).length;

  // Initialize offscreen helper canvases once
  useEffect(() => {
    personCanvasRef.current = document.createElement('canvas');
    maskCanvasRef.current = document.createElement('canvas');
  }, []);

  // Load MediaPipe segmenter lazily when camera turns on and AI backdrop is enabled
  useEffect(() => {
    if (!cameraActive || !aiSegmentationEnabled || currentBackdropId === 'none') return;
    if (segmenterRef.current || segStatus === 'loading' || segStatus === 'error') return;

    let cancelled = false;
    setSegStatus('loading');
    getSelfieSegmenter()
      .then((seg) => {
        if (!cancelled) {
          segmenterRef.current = seg;
          setSegStatus('ready');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSegStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cameraActive, aiSegmentationEnabled, currentBackdropId, segStatus]);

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

  // Clean up camera stream on unmount
  useEffect(() => stopCamera, [stopCamera]);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(t.snap.cameraError);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 960 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError(t.snap.cameraError);
    }
  }, [t.snap.cameraError]);

  // Live render loop: draws selected backdrop + segmented (or raw) camera frame at 30-60fps
  useEffect(() => {
    let animId = 0;
    let lastVideoTime = -1;

    const renderFrame = (nowMs: number) => {
      const canvas = previewCanvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const timeSec = nowMs / 1000;
        const backdrop = getBackdropById(currentBackdropId);

        // Draw Christmas backdrop first
        backdrop.draw(ctx, CAM_W, CAM_H, timeSec);

        const video = videoRef.current;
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
                    mirrorCamera,
                  );
                }
                result.close();
              } else if (personCanvasRef.current) {
                ctx.drawImage(personCanvasRef.current, 0, 0, CAM_W, CAM_H);
              }
            } catch {
              // Graceful fallback to raw camera if a segmentation frame throws
              drawRawVideo(ctx, video, mirrorCamera);
            }
          } else {
            drawRawVideo(ctx, video, mirrorCamera);
          }
        }
      }
      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [cameraActive, currentBackdropId, aiSegmentationEnabled, mirrorCamera]);

  const snapCurrentCanvas = useCallback(
    (slotIndex: number) => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      setPhoto(slotIndex, dataUrl);
      setFlashActive(true);
      setTimeout(() => setFlashActive(false), 180);
    },
    [setPhoto],
  );

  const runCountdownAndSnap = useCallback(
    async (slotsToCapture: number[]) => {
      if (isCapturingSequence) return;
      if (!cameraActive) {
        await startCamera();
        // Wait briefly for camera video feed to start
        await new Promise((r) => setTimeout(r, 450));
      }

      setIsCapturingSequence(true);
      for (const slot of slotsToCapture) {
        setSelectedSlot(slot);
        for (let count = 3; count >= 1; count--) {
          setCountdown(count);
          await new Promise((r) => setTimeout(r, 800));
        }
        setCountdown(null);
        snapCurrentCanvas(slot);
        await new Promise((r) => setTimeout(r, 450));
      }
      setIsCapturingSequence(false);
    },
    [cameraActive, isCapturingSequence, setSelectedSlot, snapCurrentCanvas, startCamera],
  );

  const readFileAsCroppedDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = CAM_W;
          canvas.height = CAM_H;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(reader.result as string);

          const imgRatio = img.width / img.height;
          const boxRatio = CAM_W / CAM_H;
          let sx = 0;
          let sy = 0;
          let sw = img.width;
          let sh = img.height;
          if (imgRatio > boxRatio) {
            sw = img.height * boxRatio;
            sx = (img.width - sw) * 0.5;
          } else {
            sh = img.width / boxRatio;
            sy = (img.height - sh) * 0.5;
          }
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, CAM_W, CAM_H);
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

    const next = [...photos];
    let slotIdx = selectedSlot;
    for (const file of files) {
      const url = await readFileAsCroppedDataUrl(file);
      next[slotIdx] = url;
      slotIdx = (slotIdx + 1) % 4;
    }
    setAllPhotos(next);
    setSelectedSlot(slotIdx);
    e.target.value = '';
  };

  const handleSingleSlotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadTargetSlot === null) return;
    const url = await readFileAsCroppedDataUrl(file);
    setPhoto(uploadTargetSlot, url);
    setUploadTargetSlot(null);
    e.target.value = '';
  };

  const handleLoadDemo = () => {
    const demo = generateDemoPhotos(backdrops);
    setAllPhotos(demo);
  };

  return (
    <section className="grid flex-1 grid-cols-1 items-stretch gap-5 lg:h-[calc(100vh-96px)] lg:min-h-[600px] lg:max-h-[840px] lg:grid-cols-12">
      {/* Hidden video element for WebRTC capture */}
      <video ref={videoRef} playsInline muted className="hidden" />

      {/* Hidden file inputs */}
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

      {/* LEFT COLUMN: Iconic Red Festive Photobooth Cabinet */}
      <div className="flex flex-col lg:col-span-8 lg:h-full lg:min-h-0">
        <div className="relative flex flex-1 flex-col overflow-hidden rounded-[2rem] bg-gradient-to-b from-festive-red via-festive-redDark to-[#8b1212] p-4 shadow-festive ring-2 ring-festive-gold/40 sm:p-5 lg:min-h-0">
          {/* Decorative Twinkling Fairy Lights along top & bottom */}
          <div
            aria-hidden="true"
            className="pointer-events-none mb-3 flex items-center justify-between px-2"
          >
            {FAIRY_LIGHTS.slice(0, 14).map((i) => (
              <span
                key={i}
                style={{ animationDelay: `${(i % 5) * 0.35}s` }}
                className={`h-2.5 w-2.5 animate-twinkle rounded-full shadow-md ${
                  i % 3 === 0
                    ? 'bg-amber-200 shadow-amber-200/80'
                    : i % 3 === 1
                      ? 'bg-yellow-300 shadow-yellow-300/80'
                      : 'bg-white shadow-white/80'
                }`}
              />
            ))}
          </div>

          {/* Camera Viewport */}
          <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-2xl bg-pine-950 shadow-inner ring-4 ring-festive-gold/70 lg:aspect-auto lg:min-h-0 lg:flex-1">
            <canvas
              ref={previewCanvasRef}
              width={CAM_W}
              height={CAM_H}
              className="h-full w-full object-cover"
            />

            {/* White camera shutter flash */}
            {flashActive && (
              <div className="pointer-events-none absolute inset-0 bg-white/90 transition-opacity" />
            )}

            {/* Big Countdown Overlay */}
            {countdown !== null && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
                <span className="animate-bounce font-display text-8xl font-bold text-white drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)] sm:text-9xl">
                  {countdown}
                </span>
              </div>
            )}

            {/* Camera Off Overlay Prompt */}
            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-pine-950/55 p-6 text-center backdrop-blur-[2px]">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-festive-gold/20 text-festive-gold ring-1 ring-festive-gold/50">
                  <Camera className="h-7 w-7" />
                </div>
                <p className="max-w-md font-display text-base font-medium text-festive-cream sm:text-lg">
                  {cameraError ?? t.snap.cameraOffPrompt}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={startCamera}
                    className="inline-flex items-center gap-2 rounded-full bg-festive-gold px-5 py-2.5 font-display text-sm font-bold text-pine-950 shadow-glow transition hover:scale-105 hover:bg-yellow-300"
                  >
                    <Camera className="h-4 w-4" />
                    {t.snap.turnOnCamera}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2.5 font-display text-sm font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/25"
                  >
                    <Upload className="h-4 w-4" />
                    {t.snap.uploadPhotos}
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadDemo}
                    className="inline-flex items-center gap-2 rounded-full bg-pine-800/90 px-4 py-2.5 font-display text-sm font-semibold text-festive-gold ring-1 ring-festive-gold/40 transition hover:bg-pine-700"
                  >
                    <Sparkles className="h-4 w-4" />
                    {t.snap.loadDemo}
                  </button>
                </div>
              </div>
            )}

            {/* Top Status Badges when camera is live */}
            {cameraActive && (
              <div className="absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  {t.snap.photoSlot} {selectedSlot + 1} / 4
                </span>
                {aiSegmentationEnabled && currentBackdropId !== 'none' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-festive-gold backdrop-blur-sm">
                    <Wand2 className="h-3.5 w-3.5" />
                    {segStatus === 'loading'
                      ? t.snap.aiLoading
                      : segStatus === 'ready'
                        ? t.snap.aiReady
                        : t.snap.aiFallback}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Primary Camera Controls Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={cameraActive ? stopCamera : startCamera}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/95 px-3.5 py-2 font-display text-xs font-bold text-pine-950 shadow transition hover:bg-amber-300 sm:text-sm"
              >
                {cameraActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
                {cameraActive ? t.snap.turnOffCamera : t.snap.turnOnCamera}
              </button>

              <button
                type="button"
                disabled={isCapturingSequence}
                onClick={() => runCountdownAndSnap([0, 1, 2, 3])}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 font-display text-xs font-bold text-festive-redDark shadow transition hover:scale-[1.02] hover:bg-festive-cream disabled:opacity-60 sm:text-sm"
              >
                <Sparkles className="h-4 w-4" />
                {isCapturingSequence ? t.snap.takingPhotos : t.snap.take4Photos}
              </button>

              {cameraActive && (
                <button
                  type="button"
                  disabled={isCapturingSequence}
                  onClick={() => runCountdownAndSnap([selectedSlot])}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-pine-950/45 px-3.5 py-2 font-display text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-pine-950/65 disabled:opacity-50 sm:text-sm"
                >
                  {t.snap.takeSinglePhoto} ({selectedSlot + 1})
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-black/25 px-3.5 py-2 font-display text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-black/35 sm:text-sm"
              >
                <Upload className="h-4 w-4" />
                {t.snap.uploadPhotos}
              </button>
            </div>

            {/* Camera utility toggles */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAiSegmentationEnabled(!aiSegmentationEnabled)}
                aria-pressed={aiSegmentationEnabled}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  aiSegmentationEnabled
                    ? 'bg-emerald-500/30 text-emerald-100 ring-1 ring-emerald-300/60'
                    : 'bg-black/25 text-white/75 ring-1 ring-white/15'
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" />
                {t.snap.aiBgToggle}
              </button>

              <button
                type="button"
                onClick={() => setMirrorCamera(!mirrorCamera)}
                aria-pressed={mirrorCamera}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  mirrorCamera
                    ? 'bg-white/20 text-white ring-1 ring-white/40'
                    : 'bg-black/25 text-white/70 ring-1 ring-white/15'
                }`}
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
                {t.snap.mirrorToggle}
              </button>
            </div>
          </div>

          {/* Backdrop Selector Row */}
          <div className="mt-4 rounded-2xl bg-black/20 p-3.5 ring-1 ring-white/15">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold text-festive-cream">
                {t.snap.backdropFor} {selectedSlot + 1}
              </span>
              <button
                type="button"
                onClick={() => setAllBackdrops(currentBackdropId)}
                className="rounded-full bg-white/15 px-3 py-1 font-display text-xs font-semibold text-festive-gold ring-1 ring-festive-gold/40 transition hover:bg-white/25"
              >
                {t.snap.useForAll}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {BACKDROPS.map((bd) => {
                const active = bd.id === currentBackdropId;
                return (
                  <button
                    key={bd.id}
                    type="button"
                    onClick={() => setSlotBackdrop(selectedSlot, bd.id)}
                    className={`group flex flex-col items-center gap-1 rounded-xl p-1.5 transition ${
                      active
                        ? 'bg-white/20 ring-2 ring-festive-gold'
                        : 'bg-black/15 hover:bg-white/10'
                    }`}
                  >
                    <div
                      className="h-10 w-full rounded-lg shadow-inner ring-1 ring-black/20"
                      style={{ background: bd.previewGradient }}
                    />
                    <span className="w-full truncate text-center text-[11px] font-medium text-festive-cream">
                      {lang === 'es' ? bd.nameEs : bd.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Your 4-Photo Strip Sidebar */}
      <aside className="flex flex-col lg:col-span-4 lg:h-full lg:min-h-0">
        <div className="glass-panel flex flex-1 flex-col rounded-3xl p-4 shadow-festive sm:p-5 lg:min-h-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-festive text-2xl text-festive-cream">{t.snap.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-festive-cream/75">
                {t.snap.subtitle}
              </p>
            </div>
            {filledCount === 0 && (
              <button
                type="button"
                onClick={handleLoadDemo}
                className="shrink-0 rounded-full bg-festive-gold/15 px-3 py-1.5 font-display text-xs font-semibold text-festive-gold ring-1 ring-festive-gold/40 transition hover:bg-festive-gold/25"
              >
                <Images className="mr-1 inline h-3.5 w-3.5" />
                Demo
              </button>
            )}
          </div>

          {/* 4 Vertical Strip Slots */}
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:min-h-0 lg:flex-1 lg:grid-cols-1 lg:grid-rows-4">
            {[0, 1, 2, 3].map((idx) => {
              const photo = photos[idx];
              const isSelected = selectedSlot === idx;
              return (
                <div
                  key={idx}
                  onClick={() => setSelectedSlot(idx)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedSlot(idx);
                  }}
                  className={`group relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-2xl border-2 transition-all lg:aspect-auto lg:h-full ${
                    isSelected
                      ? 'border-festive-gold shadow-glow'
                      : 'border-white/15 hover:border-white/40'
                  } ${photo ? 'bg-pine-950' : 'bg-pine-800/70'}`}
                >
                  {photo ? (
                    <>
                      <img
                        src={photo}
                        alt={`${t.snap.photoSlot} ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2.5 pb-2 pt-5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                        <span className="font-display text-xs font-bold text-white">
                          #{idx + 1}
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
                              className="rounded-lg bg-white/20 p-1.5 text-white backdrop-blur-sm hover:bg-festive-gold hover:text-pine-950"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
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
                            className="rounded-lg bg-white/20 p-1.5 text-white backdrop-blur-sm hover:bg-white hover:text-pine-950"
                          >
                            <Upload className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPhoto(idx, null);
                            }}
                            className="rounded-lg bg-red-500/70 p-1.5 text-white backdrop-blur-sm hover:bg-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-festive-cream/70">
                      <span className="font-display text-sm font-semibold">
                        {t.snap.photoSlot} {idx + 1}
                      </span>
                      <span className="text-[11px] text-festive-gold/80">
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

          {/* Ready Banner & Next Step CTA */}
          <div className="mt-5 space-y-2.5">
            {filledCount === 4 ? (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-100 ring-1 ring-emerald-400/40">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                <span>{t.snap.readyBanner}</span>
              </div>
            ) : (
              <p className="text-center text-xs text-festive-cream/65">{t.snap.skipHint}</p>
            )}

            <button
              type="button"
              disabled={filledCount === 0}
              onClick={() => setActiveStep('decorate')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-festive-gold px-5 py-3.5 font-display text-base font-bold text-pine-950 shadow-glow transition hover:scale-[1.01] hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100"
            >
              <span>{t.common.nextDecorate}</span>
              <ArrowRight className="h-5 w-5" />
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
