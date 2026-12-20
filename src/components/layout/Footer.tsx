import { useTranslation } from '../../i18n/useTranslation';

export function Footer() {
  const { lang } = useTranslation();

  return (
    <footer className="relative z-10 mt-auto hidden w-full border-t border-festive-cream/10 md:block">
      <div className="mx-auto flex w-full max-w-[1380px] items-center justify-between px-4 py-3 text-[11px] text-festive-cream/45 sm:px-6 lg:px-8">
        <span>Merry Globe · v1.0</span>
        <span>
          {lang === 'es' ? 'Desarrollada por ' : 'Developed by '}
          <a
            href="https://waveframe.com.ar/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-festive-cream/75 underline decoration-festive-cream/25 underline-offset-4 transition hover:text-festive-gold hover:decoration-festive-gold/60"
          >
            WaveFrame Studio
          </a>
        </span>
      </div>
    </footer>
  );
}
