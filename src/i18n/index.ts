import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en';
import pt from './locales/pt';
import fr from './locales/fr';

export const LANGUAGE_STORAGE_KEY = 'i18nextLng';
export const SUPPORTED_LANGUAGES = ['en', 'pt', 'fr'] as const;

export const I18N_DETECTION_OPTIONS = {
  order: ['querystring', 'localStorage', 'navigator', 'htmlTag', 'path', 'subdomain'],
  lookupQuerystring: 'lang',
  lookupLocalStorage: LANGUAGE_STORAGE_KEY,
  convertDetectedLanguage: (lng: string) => lng.split('-')[0].toLowerCase(),
  // Leave caches empty so browser-detected or ?lang= visits never overwrite a visitor's preference
  caches: [] as string[],
};

export function createI18nConfig() {
  return {
    resources: {
      en: { translation: en },
      pt: { translation: pt },
      fr: { translation: fr },
    },
    fallbackLng: 'en',
    supportedLngs: [...SUPPORTED_LANGUAGES],
    load: 'languageOnly' as const,
    detection: I18N_DETECTION_OPTIONS,
    interpolation: {
      escapeValue: false,
    },
  };
}

// Enforce 2-letter language codes globally to match MongoDB keys
export function normalizeLanguage(lng: string | undefined): void {
  if (lng && lng.includes('-')) {
    const baseLng = lng.split('-')[0];
    if ((SUPPORTED_LANGUAGES as readonly string[]).includes(baseLng)) {
      void i18n.changeLanguage(baseLng);
    }
  }
}

/**
 * Persists an explicit user language selection in localStorage, strips any stale
 * `?lang=` parameter from the address bar, and activates the normalized language.
 */
export function selectLanguage(code: string): Promise<unknown> {
  const baseLng = code.split('-')[0].toLowerCase();
  const normalized = (SUPPORTED_LANGUAGES as readonly string[]).includes(baseLng) ? baseLng : 'en';

  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }

  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang');
      window.history.replaceState(
        window.history.state,
        '',
        `${url.pathname}${url.search}${url.hash}`
      );
    }
  } catch {
    // Ignore History API errors
  }

  return i18n.changeLanguage(normalized);
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init(createI18nConfig());

// Run on init to catch legacy region-qualified localStorage values (e.g. pt-BR)
normalizeLanguage(i18n.language);

// Run on any future language changes
i18n.on('languageChanged', normalizeLanguage);

export default i18n;
