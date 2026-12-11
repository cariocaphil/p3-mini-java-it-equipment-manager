import type { Lang, MessageKey } from '../i18n';

interface Props {
  lang: Lang;
  tr: (key: MessageKey) => string;
  onToggleLang: () => void;
}

export function AppHeader({ lang, tr, onToggleLang }: Props) {
  return (
    <header className="app-header">
      <div>
        <h1>EquipIT</h1>
        <p className="subtitle">{tr('app.subtitle')}</p>
      </div>
      <button type="button" className="secondary" onClick={onToggleLang} lang={lang === 'fr' ? 'en' : 'fr'}>
        {tr('app.switchLanguage')}
      </button>
    </header>
  );
}
