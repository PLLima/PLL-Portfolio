import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExperienceSection } from '@/components/ExperienceSection';
import i18n from '@/i18n';

const localized = (text: string) => ({ en: text, fr: text, pt: text, 'pt-br': text });

const buildExperience = (index: number) => ({
  _id: `exp-${index}`,
  title: localized(`Invented role ${index}`),
  company: localized('Invented Works'),
  companyUrl: '',
  location: localized('Sampletown'),
  timeline: { startDate: `202${index}-01`, endDate: `202${index}-06` },
  detailedDescription: { en: ['Built a thing'] },
  metadata: { showOnWebsite: true },
});

function renderTimeline(count: number) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  queryClient.setQueryData(['portfolioData'], {
    experiences: Array.from({ length: count }, (_, index) => buildExperience(index)),
  });

  const { container } = render(
    <QueryClientProvider client={queryClient}>
      <ExperienceSection />
    </QueryClientProvider>
  );
  return container.querySelector('#experience [role="list"]')!;
}

// jsdom has no IntersectionObserver, which the scroll reveals of Framer Motion need.
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(async () => {
  vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
  await i18n.changeLanguage('en');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ExperienceSection timeline', () => {
  it('puts the space between the cards on the children of the list, where only the last one has none', () => {
    const list = renderTimeline(3);
    const cards = Array.from(list.querySelectorAll('[role="listitem"]'));
    expect(cards).toHaveLength(3);

    for (const card of cards) {
      // `last:` looks at the siblings: on the card itself, which is an only child, it would always apply.
      expect(card.className).not.toMatch(/\bmb-|\blast:/);
      expect(card.parentElement!.parentElement).toBe(list);
      expect(card.parentElement).toHaveClass('mb-12', 'last:mb-0');
    }
    expect(list.lastElementChild).toBe(cards[2].parentElement);
  });

  it('keeps every card clear of the line, on whichever side it stands', () => {
    const [right, left] = Array.from(renderTimeline(2).querySelectorAll('[role="listitem"]'));
    const contentOf = (card: Element) => card.querySelector('.card-elevated')!.parentElement;

    expect(right).toHaveClass('md:flex-row-reverse');
    expect(contentOf(right)).toHaveClass('md:pl-12');
    expect(left).not.toHaveClass('md:flex-row-reverse');
    expect(contentOf(left)).toHaveClass('md:pr-12');
  });
});

describe('names for screen readers', () => {
  it.each([
    ['en', 'Work experience timeline'],
    ['fr', 'Parcours professionnel'],
    ['pt', 'Linha do tempo da experiência profissional'],
  ])('names the timeline in the language of the page (%s)', async (language, name) => {
    await i18n.changeLanguage(language);
    expect(renderTimeline(1)).toHaveAttribute('aria-label', name);
  });

  it('leaves no name fixed in English in a component, except the name of the owner', () => {
    const sources = import.meta.glob('../../src/components/*.tsx', { query: '?raw', import: 'default', eager: true });
    const fixed = Object.values(sources).flatMap((source) => String(source).match(/aria-label="[^"]+"/g) ?? []);
    expect(fixed).toEqual(['aria-label="Pedro Lubaszewski Lima - Home"']);
  });
});
