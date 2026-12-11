import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadLang, saveLang, t, type Lang, type MessageKey } from './i18n';

interface LangContextValue {
  lang: Lang;
  tr: (key: MessageKey) => string;
  toggleLang: () => void;
}

const LangContext = createContext<LangContextValue | null>(null);

/** Holds the current UI language (remembered in the browser) and exposes it with its translate function. */
export function LangProvider({ children }: { children: ReactNode }) {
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

  const value = useMemo(() => ({ lang, tr, toggleLang }), [lang, tr, toggleLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const context = useContext(LangContext);
  if (!context) throw new Error('useLang must be used inside <LangProvider>');
  return context;
}
