import { describe, expect, it } from 'vitest';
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
