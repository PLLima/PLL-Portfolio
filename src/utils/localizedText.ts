import type { LocalizedString } from '@/types/database';

/** Data keys and their HTML `lang` values, in the order they stand in for a missing translation. */
const FALLBACK_LANGUAGES: [key: string, htmlLang: string][] = [
  ['en', 'en'],
  ['fr', 'fr'],
  ['pt', 'pt-BR'],
];

export interface LocalizedText {
  text: string;
  /** Set only when the text is not in the current language, so that it is pronounced correctly. */
  lang?: string;
}

/**
 * Returns a text in the current language or, when it was never translated, in another one
 * together with its `lang`. Returns null when it has no text at all.
 */
export function resolveLocalizedText(
  value: Partial<LocalizedString> | undefined,
  currentLang: string
): LocalizedText | null {
  const translated = value?.[currentLang]?.trim();
  if (translated) return { text: translated };

  for (const [key, htmlLang] of FALLBACK_LANGUAGES) {
    const text = value?.[key]?.trim();
    if (text) return { text, lang: htmlLang };
  }

  return null;
}
