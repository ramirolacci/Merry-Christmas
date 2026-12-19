import { useTranslation } from '../../i18n/useTranslation';

export function Footer() {
  const { lang } = useTranslation();

  return (
    <footer className="relative z-10 mt-auto w-full border-t border-festive-cream/10">
      <div className="mx-auto flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-[11px] text-festive-cream/45 sm:px-6 lg:px-8">
        <span>Merry Globe · v1.0</span>
        <span>
          {lang === 'es'
            ? 'Procesamiento 100% privado en tu navegador'
            : '100% private in-browser processing'}
        </span>
      </div>
    </footer>
  );
}
