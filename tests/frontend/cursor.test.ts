import { describe, expect, it } from 'vitest';

const sources = import.meta.glob('../../src/components/*.tsx', { query: '?raw', import: 'default', eager: true });

describe('cursor', () => {
  it('is left to the browser, which shows the text cursor over text, except in the language menu', () => {
    const chosen = Object.keys(sources).filter((path) => /\bcursor-/.test(String(sources[path])));
    expect(chosen).toEqual(['../../src/components/LanguageSelector.tsx']);
  });
});
