import { describe, expect, it } from 'vitest';
import {
  formatAchievementYears,
  formatDateRange,
  formatEducationYear,
} from '@/utils/date';

describe('formatDateRange', () => {
  it('returns an empty string when startDate is empty', () => {
    expect(formatDateRange({ startDate: '', lang: 'en' })).toBe('');
  });

  it('returns a single formatted month-year when startDate equals endDate', () => {
    expect(
      formatDateRange({ startDate: '2024-10', endDate: '2024-10', lang: 'en' })
    ).toBe('Oct 2024');
  });

  it('formats ongoing and open-ended ranges with localized present labels', () => {
    expect(
      formatDateRange({ startDate: '2024-09', endDate: null, lang: 'en' })
    ).toBe('Sep 2024 – Present');

    expect(
      formatDateRange({ startDate: '2024-09', endDate: '2026-06', ongoing: true, lang: 'fr' })
    ).toMatch(/^.+ 2024 – Aujourd'hui$/);

    expect(
      formatDateRange({ startDate: '2024-09', ongoing: true, lang: 'pt-br' })
    ).toMatch(/^.+ 2024 – Atualmente$/);
  });

  it('formats completed ranges with both start and end dates and capitalizes the leading letter', () => {
    const formatted = formatDateRange({
      startDate: '2023-01',
      endDate: '2024-06',
      lang: 'en',
    });
    expect(formatted).toBe('Jan 2023 – Jun 2024');

    const fallback = formatDateRange({
      startDate: '2023-05',
      endDate: null,
      lang: 'de',
    });
    expect(fallback).toBe('May 2023 – Present');
  });
});

describe('formatAchievementYears', () => {
  it('handles empty, single, duplicate, two, and three-or-more year lists', () => {
    expect(formatAchievementYears([])).toBe('');
    expect(formatAchievementYears(['2024-05'])).toBe('2024');
    expect(formatAchievementYears(['2024-05', '2024-11'])).toBe('2024');
    expect(formatAchievementYears(['2024-05', '2022-09'])).toBe('2022 & 2024');
    expect(formatAchievementYears(['2025-01', '2021-03', '2023-06', '2023-12'])).toBe(
      '2021, 2023 & 2025'
    );
  });
});

describe('formatEducationYear', () => {
  const statusTexts = { completed: 'Completed:', expected: 'Expected:' };

  it('prefixes completed dates when ongoing is false', () => {
    expect(formatEducationYear('2024-06', false, 'en', statusTexts)).toBe(
      'Completed: Jun 2024'
    );
  });

  it('prefixes expected dates when ongoing is true or dateToDisplay is null', () => {
    expect(formatEducationYear('2027-07', true, 'en', statusTexts)).toBe(
      'Expected: Jul 2027'
    );
    expect(formatEducationYear(null, false, 'en', statusTexts)).toMatch(
      /^Expected: [A-Z][a-z]{2} \d{4}$/
    );
  });
});
