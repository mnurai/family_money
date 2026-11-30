import { LANGS, useI18n } from '../i18n';

/** Interface language picker: Kazakh, Russian, English (NFR-16). */
export function LangSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={t('lang.label')}>
      {LANGS.map((l) => (
        <button key={l.code} type="button" className={l.code === lang ? 'active' : ''} aria-pressed={l.code === lang} title={l.name} lang={l.code} onClick={() => setLang(l.code)}>
          {l.short}
        </button>
      ))}
    </div>
  );
}
