import { useCallback, useEffect, useState } from 'react';
import { loadLang, saveLang, t, type Lang, type MessageKey } from '../i18n';

/** Current UI language (remembered in the browser) and its translate function. */
export function useLang() {
  const [lang, setLang] = useState<Lang>(loadLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((current) => {
      const next: Lang = current === 'fr' ? 'en' : 'fr';
      saveLang(next);
      return next;
    });
  }, []);

  const tr = useCallback((key: MessageKey) => t(lang, key), [lang]);

  return { lang, tr, toggleLang };
}
