import { useEffect, useState } from 'react';
import { X, Download, Share2, Video, RotateCcw } from 'lucide-react';
import type { Language } from '../../i18n/translations';
import {
  generateStoryCardPng,
  recordStoryVideo,
  shareOrDownloadFile,
  triggerBlobDownload,
  type RecordedVideoResult,
} from '../../utils/export3d';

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

  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [videoResult, setVideoResult] = useState<RecordedVideoResult | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRecording) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRecording, onClose]);

  // Always snap globe dead-center front before capturing the live 9:16 preview!
  useEffect(() => {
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
  }, [onSnapToFront, getWebglCanvas, caption, lang, showTitle, showSubtitle, showBorder, showWatermark]);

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

  const handleDownload = async () => {
    if (mode === 'video' && videoResult) {
      triggerBlobDownload(
        videoResult.blob,
        `merry-globe-story-${Date.now()}.${videoResult.extension}`,
      );
      return;
    }
    if (photoPreviewUrl) {
      const res = await fetch(photoPreviewUrl);
      const blob = await res.blob();
      triggerBlobDownload(blob, `merry-globe-story-${Date.now()}.png`);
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-pine-950/80 p-0 backdrop-blur-sm md:items-center md:p-4"
    >
      <div className="animate-modal-enter studio-surface relative grid max-h-[92svh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-t-3xl pb-[env(safe-area-inset-bottom)] md:max-h-[92vh] md:grid-cols-12 md:overflow-hidden md:rounded-2xl md:pb-0">
        {/* Native iOS bottom-sheet drag handle (mobile only) */}
        <div
          aria-hidden="true"
          className="mx-auto mb-1 mt-2.5 h-1 w-10 rounded-full bg-festive-cream/25 md:hidden"
        />

        <button
          type="button"
          disabled={isRecording}
          onClick={onClose}
          aria-label={isEs ? 'Cerrar' : 'Close'}
          className="absolute right-3.5 top-3.5 z-10 rounded-lg p-1.5 text-festive-cream/65 transition hover:bg-white/10 hover:text-white disabled:opacity-30 sm:right-4 sm:top-4"
        >
          <X className="h-5 w-5" />
        </button>

        {/* LEFT: Generous Live 9:16 Front-Facing Preview Frame (fits mobile & desktop cleanly) */}
        <div className="flex items-center justify-center bg-pine-950/70 p-4 sm:p-6 md:col-span-7 md:p-8">
          <div className="relative aspect-[9/16] max-h-[46vh] w-full max-w-[230px] overflow-hidden rounded-xl border border-festive-cream/15 bg-pine-950 shadow-2xl sm:max-h-[54vh] sm:max-w-[280px] md:max-h-[76vh] md:max-w-[350px]">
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
                className="h-full w-full object-cover"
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

        {/* RIGHT: 4 Individual Switches + Export Actions */}
        <div className="flex flex-col justify-between p-5 sm:p-7 md:col-span-5">
          <div>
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

            {/* 4 Individual Switches */}
            <div className="mt-5 space-y-3.5 border-y border-festive-cream/10 py-4">
              {toggles.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="switch"
                  disabled={isRecording}
                  aria-checked={item.checked}
                  onClick={item.toggle}
                  className="flex w-full items-center justify-between text-xs font-medium text-festive-cream/90 focus:outline-none disabled:opacity-50"
                >
                  <span>{item.label}</span>
                  <span
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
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

            {errorMsg && <p className="mt-3 text-xs text-amber-200">{errorMsg}</p>}
          </div>

          <div className="mt-6 space-y-2.5">
            {mode === 'video' && !videoResult ? (
              <button
                type="button"
                disabled={isRecording}
                onClick={handleRecordVideo}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-festive-gold px-4 py-3 font-display text-sm font-bold text-pine-950 shadow-glow transition hover:bg-amber-300 disabled:opacity-55"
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
                    className="flex items-center justify-center gap-2 rounded-lg bg-festive-gold px-4 py-3 font-display text-sm font-bold text-pine-950 shadow-glow transition hover:bg-amber-300"
                  >
                    <Download className="h-4 w-4" />
                    <span>{isEs ? 'Descargar' : 'Download'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="flex items-center justify-center gap-2 rounded-lg bg-pine-700/85 px-4 py-3 text-sm font-semibold text-festive-cream transition hover:bg-pine-600/95"
                  >
                    <Share2 className="h-4 w-4 text-festive-gold" />
                    <span>{isEs ? 'Compartir' : 'Share'}</span>
                  </button>
                </div>

                {mode === 'video' && (
                  <button
                    type="button"
                    onClick={handleRecordVideo}
                    className="flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-festive-cream/70 transition hover:text-festive-gold"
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
    </div>
  );
}
