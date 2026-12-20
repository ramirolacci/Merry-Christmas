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
  onStartVideoSpin: (spinSpeed: number) => void;
  onTriggerShake: () => void;
  onClose: () => void;
}

export function StoryPreviewModal({
  mode,
  lang,
  caption,
  getWebglCanvas,
  onStartVideoSpin,
  onTriggerShake,
  onClose,
}: StoryPreviewModalProps) {
  const [showHeader, setShowHeader] = useState(true);
  const [showFooter, setShowFooter] = useState(true);

  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [videoResult, setVideoResult] = useState<RecordedVideoResult | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Close with ESC (when not actively recording)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isRecording) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRecording, onClose]);

  // Regenerate live 9:16 preview immediately whenever text toggles change
  useEffect(() => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas) return;
    const url = generateStoryCardPng(glCanvas, {
      caption,
      lang,
      showHeader,
      showFooter,
      showWatermark: showFooter,
    });
    setPhotoPreviewUrl(url);
  }, [getWebglCanvas, caption, lang, showHeader, showFooter]);

  // Clean up object URL on unmount or re-record
  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [videoPreviewUrl]);

  const handleRecordVideo = async () => {
    const glCanvas = getWebglCanvas();
    if (!glCanvas || isRecording) return;

    setErrorMsg(null);
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
      setVideoPreviewUrl(null);
      setVideoResult(null);
    }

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
        showHeader,
        showFooter,
        showWatermark: showFooter,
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-pine-950/80 p-4 backdrop-blur-sm"
    >
      <div className="studio-surface relative grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-2xl md:grid-cols-12">
        {/* Close button */}
        <button
          type="button"
          disabled={isRecording}
          onClick={onClose}
          aria-label={isEs ? 'Cerrar' : 'Close'}
          className="absolute right-3.5 top-3.5 z-10 rounded-lg p-1.5 text-festive-cream/65 transition hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <X className="h-5 w-5" />
        </button>

        {/* LEFT: Live 9:16 Story Preview Frame */}
        <div className="flex items-center justify-center bg-pine-950/70 p-6 md:col-span-6">
          <div className="relative aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-xl border border-festive-cream/15 bg-pine-950 shadow-2xl">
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

        {/* RIGHT: Optional Text Toggles + Export Actions */}
        <div className="flex flex-col justify-between p-6 md:col-span-6">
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
                ? 'Elige si quieres incluir los textos decorativos o dejar la esfera limpia para personalizar tu Historia en Instagram.'
                : 'Choose whether to include festive titles or keep the globe clean to style your own Instagram Story.'}
            </p>

            {/* Optional Text Switches */}
            <div className="mt-6 space-y-4 border-y border-festive-cream/10 py-4">
              <button
                type="button"
                role="switch"
                disabled={isRecording}
                aria-checked={showHeader}
                onClick={() => {
                  setShowHeader((v) => !v);
                  if (videoPreviewUrl) {
                    URL.revokeObjectURL(videoPreviewUrl);
                    setVideoPreviewUrl(null);
                    setVideoResult(null);
                  }
                }}
                className="flex w-full items-center justify-between text-xs font-medium text-festive-cream/90 focus:outline-none disabled:opacity-50"
              >
                <span>{isEs ? 'Mostrar título y marco dorado' : 'Show title & gold frame'}</span>
                <span
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    showHeader ? 'bg-festive-gold' : 'bg-pine-950 ring-1 ring-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                      showHeader
                        ? 'translate-x-4 bg-pine-950'
                        : 'translate-x-1 bg-festive-cream/65'
                    }`}
                  />
                </span>
              </button>

              <button
                type="button"
                role="switch"
                disabled={isRecording}
                aria-checked={showFooter}
                onClick={() => {
                  setShowFooter((v) => !v);
                  if (videoPreviewUrl) {
                    URL.revokeObjectURL(videoPreviewUrl);
                    setVideoPreviewUrl(null);
                    setVideoResult(null);
                  }
                }}
                className="flex w-full items-center justify-between text-xs font-medium text-festive-cream/90 focus:outline-none disabled:opacity-50"
              >
                <span>{isEs ? 'Mostrar dedicatoria inferior' : 'Show bottom caption'}</span>
                <span
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    showFooter ? 'bg-festive-gold' : 'bg-pine-950 ring-1 ring-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
                      showFooter
                        ? 'translate-x-4 bg-pine-950'
                        : 'translate-x-1 bg-festive-cream/65'
                    }`}
                  />
                </span>
              </button>
            </div>

            {errorMsg && <p className="mt-3 text-xs text-amber-200">{errorMsg}</p>}
          </div>

          {/* Action Buttons */}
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
