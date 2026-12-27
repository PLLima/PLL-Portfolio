import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExperienceSection } from '@/components/ExperienceSection';
import { VolunteeringBlock } from '@/components/VolunteeringBlock';
import i18n from '@/i18n';
import type { PublicVolunteering } from '@/types/database';
import { resolveLocalizedText } from '@/utils/localizedText';

const localized = (en: string, fr: string, pt: string) => ({ en, fr, pt, 'pt-br': pt });

const buildEntry = (overrides: Partial<PublicVolunteering> = {}): PublicVolunteering => ({
  _id: 'vol-1',
  roleTitle: localized('Workshop helper', 'Aide aux ateliers', 'Ajudante de oficinas'),
  organization: localized('Invented Café', 'Café inventé', 'Café Inventado'),
  organizationUrl: 'https://cafe.example.org',
  location: localized('Sampletown', 'Exempleville', 'Cidade Exemplo'),
  timeline: { startDate: '2025-03', endDate: '2025-06' },
  briefDescription: localized('Repaired *old lamps*.', 'Réparation de *lampes*.', 'Consertou *lâmpadas*.'),
  metadata: { showOnWebsite: true },
  ...overrides,
});

const titlesOf = () => screen.getAllByRole('heading', { level: 4 }).map((title) => title.textContent);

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

describe('VolunteeringBlock', () => {
  it('renders nothing when the list is absent, empty, or has no entry switched on', () => {
    const switchedOff = buildEntry({ metadata: { showOnWebsite: false } });

    for (const entries of [undefined, [], [switchedOff]]) {
      const { container, unmount } = render(<VolunteeringBlock entries={entries} />);
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
  });

  it('shows every published field of an entry in a list named by its heading', () => {
    render(<VolunteeringBlock entries={[buildEntry()]} />);

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Volunteering');
    const entry = within(screen.getByRole('list', { name: 'Volunteering' })).getByRole('listitem');

    expect(within(entry).getByRole('heading', { level: 4 })).toHaveTextContent('Workshop helper');
    expect(entry).toHaveTextContent('Mar 2025 – Jun 2025');
    expect(entry).toHaveTextContent('Sampletown');
    expect(entry).toHaveTextContent('Repaired old lamps.');
    expect(within(entry).getByText('old lamps').tagName).toBe('STRONG');
  });

  it('opens the organization in a new tab without handing over the page, and says so', () => {
    render(<VolunteeringBlock entries={[buildEntry()]} />);

    const link = screen.getByRole('link', { name: 'Invented Café (Opens in a new tab)' });
    expect(link).toHaveAttribute('href', 'https://cafe.example.org');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows an organization without a link as text, and leaves out empty optional texts', () => {
    const empty = localized('', '', '');
    render(
      <VolunteeringBlock
        entries={[buildEntry({ organizationUrl: '', location: empty, briefDescription: empty })]}
      />
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText('Invented Café')).toBeInTheDocument();
    expect(document.querySelectorAll('article svg')).toHaveLength(1);
  });

  it('sorts the latest first, ongoing entries before ended ones, without changing the list it gets', () => {
    const entries = [
      buildEntry({ _id: 'old', roleTitle: localized('Old', 'Ancien', 'Antigo'), timeline: { startDate: '2019-01', endDate: '2019-12' } }),
      buildEntry({ _id: 'ongoing', roleTitle: localized('Ongoing', 'En cours', 'Em curso'), timeline: { startDate: '2024-01', endDate: null } }),
      buildEntry({ _id: 'hidden', roleTitle: localized('Hidden', 'Caché', 'Oculto'), metadata: { showOnWebsite: false } }),
      buildEntry({ _id: 'recent', roleTitle: localized('Recent', 'Récent', 'Recente'), timeline: { startDate: '2026-01', endDate: '2026-02' } }),
    ];
    const before = JSON.stringify(entries);

    render(<VolunteeringBlock entries={entries} />);

    expect(titlesOf()).toEqual(['Ongoing', 'Recent', 'Old']);
    expect(screen.getByText('Jan 2024 – Present')).toBeInTheDocument();
    expect(JSON.stringify(entries)).toBe(before);
  });

  it('survives an entry without dates', () => {
    render(<VolunteeringBlock entries={[buildEntry({ timeline: undefined }), buildEntry({ _id: 'vol-2' })]} />);
    expect(titlesOf()).toHaveLength(2);
  });

  it.each([
    ['en', 'Volunteering', 'Workshop helper'],
    ['fr', 'Bénévolat', 'Aide aux ateliers'],
    ['pt', 'Voluntariado', 'Ajudante de oficinas'],
  ])('is translated (%s)', async (language, title, role) => {
    await i18n.changeLanguage(language);
    render(<VolunteeringBlock entries={[buildEntry()]} />);

    expect(screen.getByRole('list', { name: title })).toBeInTheDocument();
    expect(titlesOf()).toEqual([role]);
  });

  it('marks the language of a text that was never translated', async () => {
    await i18n.changeLanguage('fr');
    render(<VolunteeringBlock entries={[buildEntry({ roleTitle: localized('Workshop helper', '', '') })]} />);

    expect(screen.getByRole('heading', { level: 4 })).toHaveAttribute('lang', 'en');
    expect(screen.getByText('Café inventé')).not.toHaveAttribute('lang');
  });
});

describe('ExperienceSection', () => {
  const renderSection = (volunteering?: PublicVolunteering[]) => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    queryClient.setQueryData(['portfolioData'], {
      experiences: [
        {
          _id: 'exp-1',
          title: localized('Sample engineer', 'Ingénieur', 'Engenheiro'),
          company: localized('Invented Works', 'Ateliers inventés', 'Oficinas Inventadas'),
          companyUrl: '',
          location: localized('Sampletown', 'Exempleville', 'Cidade Exemplo'),
          timeline: { startDate: '2025-01', endDate: null },
          detailedDescription: { en: ['Built a thing'] },
          metadata: { showOnWebsite: true },
        },
      ],
      volunteering,
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <ExperienceSection />
      </QueryClientProvider>
    );
  };

  it('ends with the volunteering block and keeps the heading levels in order', () => {
    renderSection([buildEntry()]);

    const headings = screen.getAllByRole('heading');
    expect(headings.map((heading) => [heading.tagName, heading.textContent])).toEqual([
      ['H2', 'Professional Experience'],
      ['H3', 'Sample engineer'],
      ['H3', 'Volunteering'],
      ['H4', 'Workshop helper'],
    ]);
  });

  it('goes on with the timeline: the same line, and cards that keep changing sides', () => {
    const { container } = renderSection([buildEntry(), buildEntry({ _id: 'vol-2' })]);

    const line = container.querySelector('.w-px')!;
    expect(line.parentElement).toContainElement(screen.getByRole('list', { name: 'Volunteering' }));
    const onTheRight = Array.from(container.querySelectorAll('article')).map((card) =>
      card.classList.contains('md:flex-row-reverse')
    );
    expect(onTheRight).toEqual([true, false, true]);
  });

  it('stays as it was with published data that has no volunteering yet', () => {
    renderSection(undefined);

    expect(screen.getByText('Sample engineer')).toBeInTheDocument();
    expect(screen.queryByText('Volunteering')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 4 })).not.toBeInTheDocument();
  });
});

describe('resolveLocalizedText', () => {
  it('prefers the current language, then English, French, and Portuguese', () => {
    expect(resolveLocalizedText({ en: 'Text', fr: ' Texte ' }, 'fr')).toEqual({ text: 'Texte' });
    expect(resolveLocalizedText({ en: 'Text', fr: ' ' }, 'fr')).toEqual({ text: 'Text', lang: 'en' });
    expect(resolveLocalizedText({ fr: 'Texte', pt: 'Texto' }, 'en')).toEqual({ text: 'Texte', lang: 'fr' });
    expect(resolveLocalizedText({ pt: 'Texto' }, 'en')).toEqual({ text: 'Texto', lang: 'pt-BR' });
    expect(resolveLocalizedText({ en: '', fr: ' ' }, 'en')).toBeNull();
    expect(resolveLocalizedText(undefined, 'en')).toBeNull();
  });
});
