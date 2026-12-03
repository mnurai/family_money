import { useSyncExternalStore } from 'react';
import { getLang, registerMessages, setLang, subscribe, t, type Lang } from './core';
import admin from './locales/admin';
import api from './locales/api';
import auth from './locales/auth';
import common from './locales/common';
import planning from './locales/planning';
import reports from './locales/reports';
import together from './locales/together';
import telegram from './locales/telegram';
import tx from './locales/tx';

registerMessages(common, api, admin, auth, tx, planning, reports, together, telegram);

if (typeof document !== 'undefined') document.documentElement.lang = getLang();

export { LANGS, getLang, setLang, t, type Lang } from './core';
export { translateApiMessage, categoryLabel } from './apiMessages';

/** Re-renders the component when the language changes. */
export function useI18n(): { lang: Lang; setLang: (l: Lang) => void; t: typeof t } {
  const lang = useSyncExternalStore(subscribe, getLang, getLang);
  return { lang, setLang, t };
}
