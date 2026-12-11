import { useLang } from '../LangContext';

export function AppHeader() {
  const { lang, tr, toggleLang } = useLang();
  return (
    <header className="app-header">
      <div>
        <h1>EquipIT</h1>
        <p className="subtitle">{tr('app.subtitle')}</p>
      </div>
      <button type="button" className="secondary" onClick={toggleLang} lang={lang === 'fr' ? 'en' : 'fr'}>
        {tr('app.switchLanguage')}
      </button>
    </header>
  );
}
