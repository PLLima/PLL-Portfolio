import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { formatTextWithEmphasis, parseTextToTokens } from '@/utils/formatText';

describe('parseTextToTokens', () => {
  it('returns an empty list for empty input', () => {
    expect(parseTextToTokens('')).toEqual([]);
  });

  it('parses *word* as bold and **word** as italic without leaking asterisks', () => {
    const tokens = parseTextToTokens(
      'Built *scalable APIs* and **low-latency** systems.'
    );

    expect(tokens).toEqual([
      { text: 'Built ', type: 'normal' },
      { text: 'scalable APIs', type: 'bold' },
      { text: ' and ', type: 'normal' },
      { text: 'low-latency', type: 'italic' },
      { text: ' systems.', type: 'normal' },
    ]);
  });
});

describe('formatTextWithEmphasis', () => {
  it('returns an empty array for empty text', () => {
    expect(formatTextWithEmphasis('')).toEqual([]);
  });

  it('renders <strong> for *bold* and <em> for **italic** with zero raw asterisks', () => {
    const { container } = render(
      <p>{formatTextWithEmphasis('Expert in *Machine Learning* and **C++**.')}</p>
    );

    const strong = container.querySelector('strong');
    const em = container.querySelector('em');

    expect(strong?.textContent).toBe('Machine Learning');
    expect(em?.textContent).toBe('C++');
    expect(container.textContent).toBe('Expert in Machine Learning and C++.');
    expect(container.textContent).not.toContain('*');
  });
});
