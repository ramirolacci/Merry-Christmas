import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Upload,
  Sparkles,
  Trash2,
  RefreshCw,
  ArrowRight,
  Check,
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

const FAIRY_LIGHTS = Array.from({ length: 14 }, (_, i) => i);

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

  useEffect(() => {
    personCanvasRef.current = document.createElement('canvas');
    maskCanvasRef.current = document.createElement('canvas');
  }, []);

  // Load MediaPipe segmenter lazily with 10s safety timeout so UI never hangs on "loading"
  useEffect(() => {
    if (!cameraActive || !aiSegmentationEnabled || currentBackdropId === 'none') return;
    if (segmenterRef.current || segStatus === 'loading' || segStatus === 'error') return;

    let cancelled = false;
    setSegStatus('loading');

    const timeoutId = window.setTimeout(() => {
      if (!cancelled && !segmenterRef.current) {
        setSegStatus('error');
      }
    }, 10000);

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
    <section className="grid flex-1 grid-cols-1 items-start gap-7 lg:grid-cols-12">
      <video ref={videoRef} playsInline muted className="hidden" />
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

      {/* LEFT COLUMN: Velvet Burgundy Photobooth Cabinet (30% secondary, 60% pine bg, 10% gold CTA) */}
      <div className="lg:col-span-9">
        <div className="overflow-hidden rounded-2xl border border-festive-gold/25 bg-gradient-to-b from-festive-red via-festive-redDark to-[#510d11] p-4 shadow-festive sm:p-5">
          {/* Warm architectural fairy lights along the booth header */}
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

            {/* Clean quiet camera-off overlay (single primary CTA + subtle links, zero duplicate pill clutter) */}
            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-pine-950/60 p-6 text-center backdrop-blur-[3px]">
                <Camera className="mb-3 h-9 w-9 text-festive-gold/90" strokeWidth={1.6} />
                <p className="max-w-md text-sm leading-relaxed text-festive-cream/95 sm:text-base">
                  {cameraError ?? t.snap.cameraOffPrompt}
                </p>

                <button
                  type="button"
                  onClick={startCamera}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-festive-gold px-6 py-3 font-display text-sm font-bold text-pine-950 shadow-glow transition hover:bg-amber-300"
                >
                  <Camera className="h-4 w-4" />
                  {t.snap.turnOnCamera}
                </button>

                <div className="mt-4 flex items-center gap-4 text-xs text-festive-cream/75">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="underline decoration-festive-cream/35 underline-offset-4 transition hover:text-festive-cream"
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

            {/* Minimal top HUD when camera is active */}
            {cameraActive && (
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/55 to-transparent px-4 py-3 text-xs text-festive-cream">
                <span className="flex items-center gap-2 font-medium">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {t.snap.photoSlot} {selectedSlot + 1} / 4
                </span>
                {aiSegmentationEnabled && currentBackdropId !== 'none' && (
                  <span className="text-festive-cream/85">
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

          {/* Architectural Camera Controls Bar (clean rectangular buttons + real toggle switches) */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {cameraActive && (
                <>
                  <button
                    type="button"
                    disabled={isCapturingSequence}
                    onClick={() => runCountdownAndSnap([0, 1, 2, 3])}
                    className="inline-flex items-center gap-2 rounded-lg bg-festive-gold px-4 py-2.5 font-display text-sm font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 disabled:opacity-55"
                  >
                    <Sparkles className="h-4 w-4" />
                    {isCapturingSequence ? t.snap.takingPhotos : t.snap.take4Photos}
                  </button>

                  <button
                    type="button"
                    disabled={isCapturingSequence}
                    onClick={() => runCountdownAndSnap([selectedSlot])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-festive-cream/25 bg-black/20 px-3.5 py-2.5 text-xs font-semibold text-festive-cream transition hover:bg-black/35 disabled:opacity-50 sm:text-sm"
                  >
                    {t.snap.takeSinglePhoto} ({selectedSlot + 1})
                  </button>

                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-festive-cream/75 transition hover:text-white"
                  >
                    <CameraOff className="h-3.5 w-3.5" />
                    {t.snap.turnOffCamera}
                  </button>
                </>
              )}

              {!cameraActive && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-festive-cream/25 bg-black/20 px-4 py-2 text-xs font-semibold text-festive-cream transition hover:bg-black/35 sm:text-sm"
                >
                  <Upload className="h-4 w-4" />
                  {t.snap.uploadPhotos}
                </button>
              )}
            </div>

            {/* Real tactile switches instead of capsule chips */}
            <div className="flex items-center gap-5 text-xs font-medium text-festive-cream/90">
              <label className="flex cursor-pointer items-center gap-2">
                <span>{t.snap.aiBgToggle}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={aiSegmentationEnabled}
                  onClick={() => setAiSegmentationEnabled(!aiSegmentationEnabled)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    aiSegmentationEnabled ? 'bg-festive-gold' : 'bg-black/40'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-pine-950 transition-transform ${
                      aiSegmentationEnabled ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>
              </label>

              <label className="flex cursor-pointer items-center gap-2">
                <span>{t.snap.mirrorToggle}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mirrorCamera}
                  onClick={() => setMirrorCamera(!mirrorCamera)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    mirrorCamera ? 'bg-festive-gold' : 'bg-black/40'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-pine-950 transition-transform ${
                      mirrorCamera ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </button>
              </label>
            </div>
          </div>

          {/* Backdrop Selector Row (clean gallery strip) */}
          <div className="mt-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-festive-cream/80">
                {t.snap.backdropFor} {selectedSlot + 1}
              </span>
              <button
                type="button"
                onClick={() => setAllBackdrops(currentBackdropId)}
                className="text-xs font-medium text-festive-gold underline decoration-festive-gold/40 underline-offset-4 transition hover:text-amber-200"
              >
                {t.snap.useForAll}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {BACKDROPS.map((bd) => {
                const active = bd.id === currentBackdropId;
                return (
                  <button
                    key={bd.id}
                    type="button"
                    onClick={() => setSlotBackdrop(selectedSlot, bd.id)}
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

      {/* RIGHT COLUMN: Proportional Vertical Photo Strip (keeps exact 4:3 aspect without stretching!) */}
      <aside className="lg:col-span-3">
        <div className="studio-surface mx-auto max-w-[300px] rounded-2xl p-4 lg:max-w-none">
          <div className="border-b border-festive-cream/10 pb-3">
            <h2 className="font-festive text-2xl text-festive-cream">{t.snap.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-festive-cream/65">
              {t.snap.subtitle}
            </p>
          </div>

          {/* 4 Photo Slots preserving true 4:3 portrait proportion */}
          <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-1">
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
                  className={`group relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-lg border transition-all ${
                    isSelected
                      ? 'border-festive-gold ring-1 ring-festive-gold/50'
                      : 'border-festive-cream/15 hover:border-festive-cream/35'
                  } ${photo ? 'bg-pine-950' : 'bg-pine-950/55'}`}
                >
                  {photo ? (
                    <>
                      <img
                        src={photo}
                        alt={`${t.snap.photoSlot} ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2 pb-1.5 pt-5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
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
                              className="rounded bg-black/50 p-1 text-white hover:bg-festive-gold hover:text-pine-950"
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
                            className="rounded bg-black/50 p-1 text-white hover:bg-white hover:text-pine-950"
                          >
                            <Upload className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPhoto(idx, null);
                            }}
                            className="rounded bg-black/50 p-1 text-white hover:bg-red-600"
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

          {/* Clean status & primary CTA (no generic alert boxes) */}
          <div className="mt-4 space-y-2.5 border-t border-festive-cream/10 pt-3.5">
            <p className="flex items-center justify-between text-xs text-festive-cream/65">
              <span>
                {filledCount === 4 ? (
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                    {t.snap.readyBanner}
                  </span>
                ) : (
                  `${filledCount} / 4`
                )}
              </span>
              {filledCount === 0 && (
                <button
                  type="button"
                  onClick={handleLoadDemo}
                  className="text-festive-gold underline decoration-festive-gold/40 underline-offset-4 hover:text-amber-200"
                >
                  {t.snap.loadDemo}
                </button>
              )}
            </p>

            <button
              type="button"
              disabled={filledCount === 0}
              onClick={() => setActiveStep('decorate')}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-festive-gold px-4 py-3 font-display text-sm font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-35"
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
