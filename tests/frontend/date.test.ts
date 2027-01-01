import { describe, expect, it } from 'vitest';
import {
  compareNewestFirst,
  formatAchievementYears,
  formatDateRange,
  formatEducationYear,
  resolveEducationDisplayDate,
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

describe('compareNewestFirst', () => {
  it('puts ongoing timelines first, then the latest end, then the latest start', () => {
    const ended = { startDate: '2022-01', endDate: '2022-12' };
    const endedSameMonth = { startDate: '2022-06', endDate: '2022-12' };
    const endedLater = { startDate: '2021-01', endDate: '2023-02' };
    const ongoing = { startDate: '2020-03', endDate: null };
    const ongoingEmptyEnd = { startDate: '2024-05', endDate: '' };

    expect(
      [ended, ongoing, endedLater, endedSameMonth, ongoingEmptyEnd].sort(compareNewestFirst)
    ).toEqual([ongoingEmptyEnd, ongoing, endedLater, endedSameMonth, ended]);
  });

  it('keeps the given order of equal timelines and accepts missing ones', () => {
    const timeline = { startDate: '2024-01', endDate: '2024-02' };
    expect(compareNewestFirst(timeline, { ...timeline })).toBe(0);
    expect(compareNewestFirst(undefined, undefined)).toBe(0);
    expect(compareNewestFirst(timeline, {})).toBeGreaterThan(0);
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

describe('resolveEducationDisplayDate', () => {
  const now = new Date('2026-01-15T00:00:00Z').getTime();

  it('returns trimmed endDate or null for completed entries', () => {
    expect(resolveEducationDisplayDate({ startDate: '2020-09', endDate: '2024-06' }, false, now)).toBe('2024-06');
    expect(resolveEducationDisplayDate({ startDate: '2020-09', endDate: null }, false, now)).toBeNull();
    expect(resolveEducationDisplayDate({ startDate: '2020-09', endDate: '   ' }, false, now)).toBeNull();
    expect(resolveEducationDisplayDate(undefined, false, now)).toBeNull();
  });

  it('handles omitted, null, and blank courseworkEndDate and null endDate for ongoing entries', () => {
    expect(resolveEducationDisplayDate({ startDate: '2024-09', endDate: null }, true, now)).toBeNull();
    expect(
      resolveEducationDisplayDate({ startDate: '2024-09', courseworkEndDate: null, endDate: null }, true, now)
    ).toBeNull();
    expect(
      resolveEducationDisplayDate({ startDate: '2024-09', courseworkEndDate: '  ', endDate: '2027-07' }, true, now)
    ).toBe('2027-07');
  });

  it('selects the nearest approaching milestone or latest past milestone for ongoing entries', () => {
    expect(
      resolveEducationDisplayDate(
        { startDate: '2024-09', courseworkEndDate: '2026-03', endDate: '2027-09' },
        true,
        now
      )
    ).toBe('2026-03');

    expect(
      resolveEducationDisplayDate(
        { startDate: '2023-09', courseworkEndDate: '2025-06', endDate: '2026-09' },
        true,
        now
      )
    ).toBe('2026-09');

    expect(
      resolveEducationDisplayDate(
        { startDate: '2022-09', courseworkEndDate: '2025-03', endDate: '2025-11' },
        true,
        now
      )
    ).toBe('2025-11');
  });
});
