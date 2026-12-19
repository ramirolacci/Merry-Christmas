import { useBoothStore } from '../store/useBoothStore';
import { translations } from './translations';

export function useTranslation() {
  const language = useBoothStore((s) => s.language);
  const setLanguage = useBoothStore((s) => s.setLanguage);
  return {
    lang: language,
    setLanguage,
    t: translations[language],
  };
}
