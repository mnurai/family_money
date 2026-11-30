// Interface language (NFR-16): English (Must), Russian and Kazakh (Could).
// Dictionaries live in ./locales/<namespace>.ts. Each namespace exports one object per language;
// `defineMessages` makes TypeScript fail when ru or kk misses a key that en has.

export type Lang = 'en' | 'ru' | 'kk';
export const LANGS: { code: Lang; short: string; name: string }[] = [
  { code: 'kk', short: 'ҚАЗ', name: 'Қазақша' },
  { code: 'ru', short: 'РУС', name: 'Русский' },
  { code: 'en', short: 'ENG', name: 'English' },
];

/** A plain string, or plural forms chosen by Intl.PluralRules for `{count}`. */
export type Message = string | { one?: string; few?: string; many?: string; other: string };
export type Messages = Record<string, Message>;
export type Params = Record<string, string | number>;

export function defineMessages<const E extends Messages>(m: { en: E; ru: Record<keyof E, Message>; kk: Record<keyof E, Message> }) {
  return m;
}

const STORAGE_KEY = 'fbt.lang';

function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'ru' || saved === 'kk') return saved;
  } catch {
    /* storage blocked */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : 'en';
  if (nav.startsWith('kk')) return 'kk';
  if (nav.startsWith('ru')) return 'ru';
  return 'en';
}

let current: Lang = detect();
let dictionaries: Record<Lang, Messages> = { en: {}, ru: {}, kk: {} };
const listeners = new Set<() => void>();

export function registerMessages(...namespaces: { en: Messages; ru: Messages; kk: Messages }[]) {
  for (const ns of namespaces) {
    dictionaries = {
      en: { ...dictionaries.en, ...ns.en },
      ru: { ...dictionaries.ru, ...ns.ru },
      kk: { ...dictionaries.kk, ...ns.kk },
    };
  }
}

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang) {
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* storage blocked */
  }
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

const pluralRules: Partial<Record<Lang, Intl.PluralRules>> = {};

function pick(msg: Message, lang: Lang, params?: Params): string {
  if (typeof msg === 'string') return msg;
  const count = Number(params?.count ?? 0);
  const rules = (pluralRules[lang] ??= new Intl.PluralRules(lang));
  const form = rules.select(count) as keyof typeof msg;
  return msg[form] ?? msg.other;
}

/** Translate a key. Missing keys fall back to English, then to the key itself. `{name}` is replaced from params. */
export function t(key: string, params?: Params): string {
  const msg = dictionaries[current][key] ?? dictionaries.en[key];
  if (msg === undefined) return key;
  const text = pick(msg, dictionaries[current][key] !== undefined ? current : 'en', params);
  return params ? text.replace(/\{(\w+)\}/g, (m, p: string) => (p in params ? String(params[p]) : m)) : text;
}

/** True when the key exists (used for optional translations such as system category names). */
export function has(key: string): boolean {
  return key in dictionaries.en;
}
