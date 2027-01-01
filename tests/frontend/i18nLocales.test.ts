import { afterEach, describe, expect, it, vi } from 'vitest';
import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import i18n, {
  I18N_DETECTION_OPTIONS,
  LANGUAGE_STORAGE_KEY,
  createI18nConfig,
  normalizeLanguage,
  selectLanguage,
} from '@/i18n';
import en from '@/i18n/locales/en';
import fr from '@/i18n/locales/fr';
import pt from '@/i18n/locales/pt';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flattenKeys(value as Record<string, unknown>, fullKey));
    } else {
      result[fullKey] = String(value);
    }
  }
  return result;
}

function extractPlaceholders(value: string): string[] {
  return Array.from(value.matchAll(/\{[a-zA-Z0-9_]+\}/g), (match) => match[0]).sort();
}

describe('i18n locale parity & localization integrity', () => {
  const enFlat = flattenKeys(en);
  const frFlat = flattenKeys(fr);
  const ptFlat = flattenKeys(pt);

  it('maintains identical key hierarchies across EN, FR, and PT-BR locales', () => {
    const enKeys = Object.keys(enFlat).sort();
    expect(Object.keys(frFlat).sort()).toEqual(enKeys);
    expect(Object.keys(ptFlat).sort()).toEqual(enKeys);
  });

  it('contains no empty translation values and preserves interpolation placeholders', () => {
    for (const [key, enValue] of Object.entries(enFlat)) {
      expect(enValue.trim().length, `EN key "${key}" must be non-empty`).toBeGreaterThan(0);
      expect(frFlat[key].trim().length, `FR key "${key}" must be non-empty`).toBeGreaterThan(0);
      expect(ptFlat[key].trim().length, `PT key "${key}" must be non-empty`).toBeGreaterThan(0);

      const expectedPlaceholders = extractPlaceholders(enValue);
      expect(extractPlaceholders(frFlat[key]), `FR placeholders for "${key}"`).toEqual(
        expectedPlaceholders
      );
      expect(extractPlaceholders(ptFlat[key]), `PT placeholders for "${key}"`).toEqual(
        expectedPlaceholders
      );
    }
  });

  it('enforces French non-breaking space typography before colons', () => {
    for (const [key, frValue] of Object.entries(frFlat)) {
      if (frValue.includes(':')) {
        expect(
          frValue,
          `FR key "${key}" must use a non-breaking space (\\u00A0) before ":"`
        ).toContain('\u00A0:');
      }
    }
  });
});

describe('i18n language detection and manual persistence', () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    await i18n.changeLanguage('en');
  });

  it('detects ?lang= first, then localStorage, then navigator without auto-caching', async () => {
    expect(I18N_DETECTION_OPTIONS.order.slice(0, 3)).toEqual([
      'querystring',
      'localStorage',
      'navigator',
    ]);
    expect(I18N_DETECTION_OPTIONS.lookupQuerystring).toBe('lang');
    expect(I18N_DETECTION_OPTIONS.caches).toEqual([]);

    // 1. First-time visitor follows navigator and leaves localStorage untouched
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-BR']);
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('pt-BR');
    const firstVisit = i18next.createInstance();
    await firstVisit.use(LanguageDetector).init(createI18nConfig());
    expect(firstVisit.language).toBe('pt');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();

    // 2. Stored manual preference wins over navigator
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr');
    const returningVisit = i18next.createInstance();
    await returningVisit.use(LanguageDetector).init(createI18nConfig());
    expect(returningVisit.language).toBe('fr');

    // 3. Explicit ?lang= wins over both localStorage and navigator without overwriting localStorage
    window.history.replaceState(null, '', '/?lang=en');
    const queryVisit = i18next.createInstance();
    await queryVisit.use(LanguageDetector).init(createI18nConfig());
    expect(queryVisit.language).toBe('en');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('fr');
  });

  it('persists manual selections via selectLanguage, strips ?lang=, and normalizes hyphenated codes', async () => {
    window.history.replaceState(null, '', '/?lang=fr&ref=nav#projects');
    await selectLanguage('pt-BR');
    expect(i18n.language).toBe('pt');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('pt');
    expect(window.location.search).toBe('?ref=nav');
    expect(window.location.hash).toBe('#projects');

    // Unsupported codes fall back to English
    await selectLanguage('de');
    expect(i18n.language).toBe('en');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');

    // Hyphenated codes passed to normalizeLanguage map to supported 2-letter codes
    normalizeLanguage('fr-FR');
    expect(i18n.language).toBe('fr');
    normalizeLanguage('de-DE');
    expect(i18n.language).toBe('fr');

    // Handles storage and History API failures gracefully
    window.history.replaceState(null, '', '/?lang=en');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {
      throw new Error('history blocked');
    });
    await selectLanguage('pt');
    expect(i18n.language).toBe('pt');
  });
});
