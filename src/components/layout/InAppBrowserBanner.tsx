import { useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import {
  getAndroidExternalBrowserUrl,
  getInAppBrowserName,
  isAndroidDevice,
} from '../../utils/inAppBrowser';

/**
 * Discreet top bar shown ONLY inside restricted in-app browsers (Instagram, TikTok, Facebook).
 * Never rendered on Safari, Chrome, Edge, or Desktop browsers.
 */
export function InAppBrowserBanner() {
  const { lang } = useTranslation();
  const [dismissed, setDismissed] = useState(false);

  const appName = getInAppBrowserName();
  if (!appName || dismissed) return null;

  const isEs = lang === 'es';
  const androidIntentUrl = isAndroidDevice() ? getAndroidExternalBrowserUrl() : null;

  return (
    <div
      role="status"
      className="relative z-50 border-b border-festive-gold/25 bg-pine-950/95 px-3 py-2 text-xs text-festive-cream/90 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-festive-gold" />
          <p className="leading-snug">
            {isEs ? (
              <>
                Estás en el visor de <strong className="text-festive-gold">{appName}</strong>. Para
                descargar sin límites, tocá <strong className="text-white">⋯</strong> arriba →{' '}
                <strong className="text-white">Abrir en navegador</strong>.
              </>
            ) : (
              <>
                Opened inside <strong className="text-festive-gold">{appName}</strong>. For smooth
                downloads, tap <strong className="text-white">⋯</strong> above →{' '}
                <strong className="text-white">Open in browser</strong>.
              </>
            )}
          </p>
          {androidIntentUrl && (
            <a
              href={androidIntentUrl}
              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-festive-gold px-2.5 py-1 text-[11px] font-bold text-pine-950 transition hover:bg-amber-300"
            >
              <ExternalLink className="h-3 w-3" />
              {isEs ? 'Abrir en Chrome' : 'Open in Chrome'}
            </a>
          )}
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={isEs ? 'Cerrar aviso' : 'Dismiss notice'}
          className="shrink-0 rounded-md p-1 text-festive-cream/60 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
