import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Download, Share2, Video, RotateCcw } from 'lucide-react';
import type { Language } from '../../i18n/translations';
import {
  generateStoryCardPng,
  recordStoryVideo,
  shareOrDownloadFile,
  triggerBlobDownload,
  type RecordedVideoResult,
} from '../../utils/export3d';
import { isInAppBrowser } from '../../utils/inAppBrowser';

interface StoryPreviewModalProps {
  mode: 'photo' | 'video';
  lang: Language;
  caption: string;
  getWebglCanvas: () => HTMLCanvasElement | null;
  onSnapToFront: () => void;
  onStartVideoSpin: (spinSpeed: number) => void;
  onTriggerShake: () => void;
  onClose: () => void;
}

export function StoryPreviewModal({
  mode,
  lang,
  caption,
  getWebglCanvas,
  onSnapToFront,
  onStartVideoSpin,
  onTriggerShake,
  onClose,
}: StoryPreviewModalProps) {
  const [showTitle, setShowTitle] = useState(true);
  const [showSubtitle, setShowSubtitle] = useState(true);
  const [showBorder, setShowBorder] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);

  const [isVisible, setIsVisible] = useState(false);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [videoResult, setVideoResult] = useState<RecordedVideoResult | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAnimatedClose = () => {
    if (isRecording) return;
    setIsVisible(false);
    window.setTimeout(onClose, 230);
  };

  // Trigger smooth enter transition on next paint frame so heavy canvas snapshot never swallows the animation
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setIsVisible(true));
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Lock background page scroll while modal/sheet is open + close with ESC
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRecording) {
        setIsVisible(false);
        window.setTimeout(onClose, 230);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isRecording, onClose]);

  // Always snap globe dead-center front before capturing the live 9:16 preview (deferred 1 frame for silky animation)
  useEffect(() => {
    if (isRecording) return;
    const rafId = requestAnimationFrame(() => {
      onSnapToFront();
      const glCanvas = getWebglCanvas();
      if (!glCanvas) return;
      const url = generateStoryCardPng(glCanvas, {
        caption,
        lang,
        showTitle,
        showSubtitle,
        showBorder,
        showWatermark,
      });
      setPhotoPreviewUrl(url);
    });
    return () => cancelAnimationFrame(rafId);
  }, [
    isRecording,
    onSnapToFront,
    getWebglCanvas,
    caption,
    lang,
    showTitle,
    showSubtitle,
    showBorder,
    showWatermark,
  ]);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [videoPreviewUrl]);

  const invalidateRecordedVideo = () => {
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
      setVideoPreviewUrl(null);
      setVideoResult(null);
    }
  };

  const handleRecordVideo = async () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas || isRecording) return;

    setErrorMsg(null);
    invalidateRecordedVideo();
    onSnapToFront();

    const durationSec = 10;
    setIsRecording(true);
    setSecondsLeft(durationSec);
    onStartVideoSpin((Math.PI * 2) / durationSec);
    onTriggerShake();

    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(1, s - 1));
    }, 1000);

    try {
      const result = await recordStoryVideo(glCanvas, {
        caption,
        lang,
        showTitle,
        showSubtitle,
        showBorder,
        showWatermark,
        durationMs: durationSec * 1000,
      });
      setVideoResult(result);
      setVideoPreviewUrl(URL.createObjectURL(result.blob));
    } catch {
      setErrorMsg(
        lang === 'es'
          ? 'Tu navegador no soporta grabación directa. Puedes guardar la foto o usar Vista limpia.'
          : 'Your browser does not support video recording. You can save the photo or use Clean view.',
      );
    } finally {
      window.clearInterval(timer);
      onStartVideoSpin(0);
      setIsRecording(false);
    }
  };

  const inApp = isInAppBrowser();

  const handleDownload = async () => {
    if (mode === 'video' && videoResult) {
      const filename = `merry-globe-story-${Date.now()}.${videoResult.extension}`;
      if (inApp) {
        await shareOrDownloadFile(
          videoResult.blob,
          filename,
          'Merry Globe 3D',
          caption || 'Happy Holidays 2026',
        );
        return;
      }
      triggerBlobDownload(videoResult.blob, filename);
      return;
    }
    if (photoPreviewUrl) {
      const res = await fetch(photoPreviewUrl);
      const blob = await res.blob();
      const filename = `merry-globe-story-${Date.now()}.png`;
      if (inApp) {
        await shareOrDownloadFile(
          blob,
          filename,
          'Merry Globe 3D',
          caption || 'Happy Holidays 2026',
        );
        return;
      }
      triggerBlobDownload(blob, filename);
    }
  };

  const handleShare = async () => {
    if (mode === 'video' && videoResult) {
      await shareOrDownloadFile(
        videoResult.blob,
        `merry-globe-story-${Date.now()}.${videoResult.extension}`,
        'Merry Globe 3D',
        caption || 'Happy Holidays 2026',
      );
      return;
    }
    if (photoPreviewUrl) {
      const res = await fetch(photoPreviewUrl);
      const blob = await res.blob();
      await shareOrDownloadFile(
        blob,
        `merry-globe-story-${Date.now()}.png`,
        'Merry Globe 3D',
        caption || 'Happy Holidays 2026',
      );
    }
  };

  const isEs = lang === 'es';

  const toggles = [
    {
      label: isEs ? 'Título "Merry Globe"' : '"Merry Globe" title',
      checked: showTitle,
      toggle: () => {
        setShowTitle((v) => !v);
        invalidateRecordedVideo();
      },
    },
    {
      label: isEs ? 'Subtítulo navideño' : 'Holiday subtitle',
      checked: showSubtitle,
      toggle: () => {
        setShowSubtitle((v) => !v);
        invalidateRecordedVideo();
      },
    },
    {
      label: isEs ? 'Marco dorado' : 'Gold border frame',
      checked: showBorder,
      toggle: () => {
        setShowBorder((v) => !v);
        invalidateRecordedVideo();
      },
    },
    {
      label: isEs ? 'Firma inferior' : 'Bottom badge',
      checked: showWatermark,
      toggle: () => {
        setShowWatermark((v) => !v);
        invalidateRecordedVideo();
      },
    },
  ];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleAnimatedClose();
      }}
      className={`fixed inset-0 z-[60] flex items-end justify-center bg-pine-950/85 backdrop-blur-sm transition-opacity duration-300 ease-out md:items-center md:p-4 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        className={`studio-surface relative flex h-[96dvh] w-full flex-col overflow-hidden rounded-t-3xl transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] md:grid md:h-auto md:max-h-[92vh] md:max-w-4xl md:grid-cols-12 md:rounded-2xl ${
          isVisible
            ? 'translate-y-0 opacity-100 md:scale-100'
            : 'translate-y-full opacity-0 md:translate-y-4 md:scale-95'
        }`}
      >
        {/* Native iOS bottom-sheet drag handle (mobile only) */}
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-festive-cream/25 md:hidden"
        />

        {/* Mobile Native Top Sheet Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-festive-cream/10 px-5 pb-3 pt-2 md:hidden">
          <h3 className="font-festive text-xl text-festive-cream">
            {mode === 'video'
              ? isEs
                ? 'Vista previa del video'
                : 'Video preview'
              : isEs
                ? 'Vista previa de la foto'
                : 'Photo preview'}
          </h3>
          <button
            type="button"
            disabled={isRecording}
            onClick={handleAnimatedClose}
            aria-label={isEs ? 'Cerrar' : 'Close'}
            className="rounded-lg p-1.5 text-festive-cream/75 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Desktop Close Button */}
        <button
          type="button"
          disabled={isRecording}
          onClick={handleAnimatedClose}
          aria-label={isEs ? 'Cerrar' : 'Close'}
          className="absolute right-4 top-4 z-10 hidden rounded-lg p-1.5 text-festive-cream/65 transition hover:bg-white/10 hover:text-white disabled:opacity-30 md:block"
        >
          <X className="h-5 w-5" />
        </button>

        {/* LEFT / TOP: Large 9:16 Front-Facing Preview Frame */}
        <div className="flex min-h-0 flex-1 items-center justify-center bg-pine-950/75 p-4 md:col-span-7 md:p-8">
          <div className="relative aspect-[9/16] h-full max-h-[52dvh] w-auto overflow-hidden rounded-xl border border-festive-cream/15 bg-pine-950 shadow-2xl md:h-auto md:max-h-[76vh] md:w-full md:max-w-[350px]">
            {mode === 'video' && videoPreviewUrl ? (
              <video
                src={videoPreviewUrl}
                autoPlay
                loop
                muted
                playsInline
                controls
                className="h-full w-full object-cover"
              />
            ) : photoPreviewUrl ? (
              <img
                src={photoPreviewUrl}
                alt="Story preview"
                style={{ WebkitTouchCallout: 'default' }}
                className="h-full w-full select-auto object-cover"
              />
            ) : null}

            {isRecording && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-pine-950/75 p-4 text-center backdrop-blur-[2px]">
                <span className="h-3 w-3 animate-ping rounded-full bg-red-500" />
                <p className="font-display text-sm font-bold text-festive-cream">
                  {isEs ? `Grabando 360°... (${secondsLeft}s)` : `Recording 360°... (${secondsLeft}s)`}
                </p>
                <div className="h-1.5 w-36 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-festive-gold transition-all duration-1000"
                    style={{ width: `${((10 - secondsLeft) / 10) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT / BOTTOM: 4 Individual Switches + Export Actions (always visible above home indicator!) */}
        <div className="flex shrink-0 flex-col justify-between border-t border-festive-cream/10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 md:col-span-5 md:border-l md:border-t-0 md:p-7">
          <div>
            <div className="hidden md:block">
              <h3 className="font-festive text-2xl text-festive-cream">
                {mode === 'video'
                  ? isEs
                    ? 'Vista previa del video'
                    : 'Video preview'
                  : isEs
                    ? 'Vista previa de la foto'
                    : 'Photo preview'}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-festive-cream/65">
                {isEs
                  ? 'Activa o desactiva cada elemento libremente antes de descargar o subir a tu Historia.'
                  : 'Toggle each element individually before downloading or sharing to your Story.'}
              </p>
            </div>

            {/* 4 Individual Switches (compact 2x2 on mobile, vertical list on desktop) */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 md:mt-5 md:grid-cols-1 md:space-y-3.5 md:gap-0 md:border-y md:border-festive-cream/10 md:py-4">
              {toggles.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="switch"
                  disabled={isRecording}
                  aria-checked={item.checked}
                  onClick={item.toggle}
                  className="flex w-full items-center justify-between gap-2 text-left text-[11px] font-medium text-festive-cream/90 focus:outline-none disabled:opacity-50 md:text-xs"
                >
                  <span className="truncate">{item.label}</span>
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      item.checked ? 'bg-festive-gold' : 'bg-pine-950 ring-1 ring-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                        item.checked
                          ? 'translate-x-4 bg-pine-950'
                          : 'translate-x-1 bg-festive-cream/65'
                      }`}
                    />
                  </span>
                </button>
              ))}
            </div>

            {errorMsg && <p className="mt-2.5 text-xs text-amber-200">{errorMsg}</p>}

            {inApp && (
              <p className="mt-2.5 rounded-lg border border-festive-gold/25 bg-pine-950/70 px-2.5 py-2 text-[11px] leading-snug text-festive-cream/85">
                {mode === 'video'
                  ? isEs
                    ? 'Tip: si Instagram bloquea la descarga, tocá Compartir o abrí la app en Safari/Chrome.'
                    : 'Tip: if Instagram blocks downloads, tap Share or open the app in Safari/Chrome.'
                  : isEs
                    ? '¿No se descarga en Instagram? Mantené presionada la imagen arriba → Guardar en Fotos.'
                    : 'Download blocked in Instagram? Long-press the image above → Save to Photos.'}
              </p>
            )}
          </div>

          <div className="mt-4 space-y-2 md:mt-6 md:space-y-2.5">
            {mode === 'video' && !videoResult ? (
              <button
                type="button"
                disabled={isRecording}
                onClick={handleRecordVideo}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-festive-gold px-4 py-3 font-display text-[15px] font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 active:scale-[0.98] disabled:opacity-55 md:min-h-0 md:rounded-lg md:text-sm"
              >
                <Video className="h-4 w-4" />
                <span>
                  {isRecording
                    ? isEs
                      ? `Grabando (${secondsLeft}s)`
                      : `Recording (${secondsLeft}s)`
                    : isEs
                      ? 'Grabar video 360° (10s)'
                      : 'Record 360° video (10s)'}
                </span>
              </button>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-festive-gold px-4 py-3 font-display text-[15px] font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 active:scale-[0.98] md:min-h-0 md:rounded-lg md:text-sm"
                  >
                    <Download className="h-4 w-4" />
                    <span>{isEs ? 'Descargar' : 'Download'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-pine-700/85 px-4 py-3 text-[15px] font-semibold text-festive-cream transition hover:bg-pine-600/95 active:scale-[0.98] md:min-h-0 md:rounded-lg md:text-sm"
                  >
                    <Share2 className="h-4 w-4 text-festive-gold" />
                    <span>{isEs ? 'Compartir' : 'Share'}</span>
                  </button>
                </div>

                {mode === 'video' && (
                  <button
                    type="button"
                    onClick={handleRecordVideo}
                    className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-medium text-festive-cream/70 transition hover:text-festive-gold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isEs ? 'Volver a grabar' : 'Record again'}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
