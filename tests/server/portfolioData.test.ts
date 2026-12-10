// @vitest-environment node
import { createRequire } from 'module';
import { describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const mongoose = require('../../server/node_modules/mongoose');
const {
  Professional,
  Resume,
  normalizeResumeLanguage,
  isGeneralistOnlineResume,
  buildProfessionalIdCandidates,
  extractPublicResumes,
  filterReachablePublicResumes,
  fetchPublicResumes,
  fetchSanitizedPortfolio,
} = require('../../server/portfolioData.js');

describe('normalizeResumeLanguage (server)', () => {
  it('normalizes supported regional and case variants', () => {
    expect(normalizeResumeLanguage('en')).toBe('en');
    expect(normalizeResumeLanguage('EN-US')).toBe('en');
    expect(normalizeResumeLanguage('fr')).toBe('fr');
    expect(normalizeResumeLanguage('fr_FR')).toBe('fr');
    expect(normalizeResumeLanguage('pt')).toBe('pt-br');
    expect(normalizeResumeLanguage('pt-BR')).toBe('pt-br');
    expect(normalizeResumeLanguage('pt_pt')).toBe('pt-br');
  });

  it('returns null for unsupported languages or non-string values', () => {
    expect(normalizeResumeLanguage('de')).toBeNull();
    expect(normalizeResumeLanguage('es-ES')).toBeNull();
    expect(normalizeResumeLanguage('')).toBeNull();
    expect(normalizeResumeLanguage(null)).toBeNull();
    expect(normalizeResumeLanguage(42)).toBeNull();
  });
});

describe('isGeneralistOnlineResume', () => {
  it('matches current templateUsed and legacy targetRole identifiers', () => {
    expect(
      isGeneralistOnlineResume({ metadata: { templateUsed: 'generalist_online_resume' } })
    ).toBe(true);
    expect(
      isGeneralistOnlineResume({ metadata: { targetRole: 'Generalist Online Resume' } })
    ).toBe(true);
  });

  it('rejects non-generalist resume tiers and malformed documents', () => {
    expect(isGeneralistOnlineResume({ metadata: { templateUsed: 'master_cv' } })).toBe(false);
    expect(isGeneralistOnlineResume({ metadata: { templateUsed: 'targeted_resume' } })).toBe(false);
    expect(isGeneralistOnlineResume({ metadata: { targetRole: 'ML Engineer' } })).toBe(false);
    expect(isGeneralistOnlineResume({})).toBe(false);
    expect(isGeneralistOnlineResume(null)).toBe(false);
  });
});

describe('buildProfessionalIdCandidates', () => {
  it('returns string and ObjectId variants for valid 24-hex strings', () => {
    const upperHex = '6A997DEE4142BCBD49A90BC4';
    const candidates = buildProfessionalIdCandidates(upperHex);

    expect(candidates).toContain(upperHex);
    expect(candidates).toContain(upperHex.toLowerCase());
    expect(candidates.some((value: unknown) => value instanceof mongoose.Types.ObjectId)).toBe(true);
  });

  it('returns string and ObjectId for an existing ObjectId instance', () => {
    const objectId = new mongoose.Types.ObjectId('6a997dee4142bcbd49a90bc4');
    const candidates = buildProfessionalIdCandidates(objectId);

    expect(candidates).toEqual(['6a997dee4142bcbd49a90bc4', objectId]);
  });

  it('handles non-ObjectId strings and nullish inputs safely', () => {
    expect(buildProfessionalIdCandidates('custom-id')).toEqual(['custom-id']);
    expect(buildProfessionalIdCandidates(null)).toEqual([]);
    expect(buildProfessionalIdCandidates(undefined)).toEqual([]);
  });
});

describe('extractPublicResumes', () => {
  it('selects the newest valid HTTPS generalist resume per language and ignores invalid entries', () => {
    const olderId = new mongoose.Types.ObjectId('650000000000000000000001');
    const newerId = new mongoose.Types.ObjectId('660000000000000000000002');

    const docs = [
      {
        _id: olderId,
        metadata: {
          templateUsed: 'generalist_online_resume',
          targetLanguage: 'en',
          generatedAt: '2025-01-01T10:00:00Z',
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/en-old.pdf' },
      },
      {
        _id: newerId,
        metadata: {
          templateUsed: 'generalist_online_resume',
          targetLanguage: 'en-US',
          generatedAt: '2025-06-01T10:00:00Z',
        },
        finalOutput: { pdfUrl: '  https://cdn.example.com/en-new.pdf  ' },
      },
      {
        _id: olderId,
        metadata: {
          targetRole: 'Generalist Online Resume',
          targetLanguage: 'pt',
          generatedAt: '2025-05-01T10:00:00Z',
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/pt-older.pdf' },
      },
      {
        _id: newerId,
        metadata: {
          targetRole: 'Generalist Online Resume',
          targetLanguage: 'pt-BR',
          generatedAt: '2025-05-01T10:00:00Z',
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/pt-tiebreak.pdf' },
      },
      {
        _id: newerId,
        metadata: {
          templateUsed: 'generalist_online_resume',
          targetLanguage: 'fr',
          generatedAt: '2025-07-01T10:00:00Z',
        },
        finalOutput: { pdfUrl: 'http://insecure.example.com/fr.pdf' },
      },
      {
        _id: newerId,
        metadata: {
          templateUsed: 'targeted_resume',
          targetLanguage: 'fr',
          generatedAt: '2025-08-01T10:00:00Z',
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/fr-targeted.pdf' },
      },
    ];

    expect(extractPublicResumes(docs)).toEqual({
      en: 'https://cdn.example.com/en-new.pdf',
      'pt-br': 'https://cdn.example.com/pt-tiebreak.pdf',
    });
  });

  it('returns an empty object for non-array input', () => {
    expect(extractPublicResumes(null)).toEqual({});
    expect(extractPublicResumes({})).toEqual({});
  });
});

describe('filterReachablePublicResumes', () => {
  it('omits 401/403/404/410 URLs while retaining 200/302 and failing open on 5xx or network errors', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes('ok')) return { status: 200 };
      if (url.includes('gone')) return { status: 404 };
      if (url.includes('server-error')) return { status: 503 };
      throw new Error('ETIMEDOUT');
    });

    const result = await filterReachablePublicResumes(
      {
        en: 'https://cdn.example.com/ok-en.pdf',
        fr: 'https://cdn.example.com/gone-fr.pdf',
        'pt-br': 'https://cdn.example.com/server-error-pt.pdf',
      },
      fetchMock
    );

    expect(result).toEqual({
      en: 'https://cdn.example.com/ok-en.pdf',
      'pt-br': 'https://cdn.example.com/server-error-pt.pdf',
    });
    expect(warnSpy).toHaveBeenCalledTimes(1);

    const networkFailOpen = await filterReachablePublicResumes(
      { en: 'https://cdn.example.com/timeout-en.pdf' },
      fetchMock
    );
    expect(networkFailOpen).toEqual({ en: 'https://cdn.example.com/timeout-en.pdf' });
  });

  it('returns an empty object when input is empty or invalid', async () => {
    expect(await filterReachablePublicResumes({})).toEqual({});
    expect(await filterReachablePublicResumes(null)).toEqual({});
  });
});

describe('fetchPublicResumes & fetchSanitizedPortfolio', () => {
  it('returns null when no professional profile exists', async () => {
    vi.spyOn(Professional, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });

    expect(await fetchSanitizedPortfolio()).toBeNull();
  });

  it('sanitizes profile, attaches verified publicResumes, and sorts projects by descending priorityScore', async () => {
    const profileId = new mongoose.Types.ObjectId('6a997dee4142bcbd49a90bc4');

    vi.spyOn(Professional, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: profileId,
        name: 'Pedro Lubaszewski Lima',
        contact: {
          email: 'contact@pllima.com',
          phone: '+33 6 99 99 99 99',
        },
        focusAreas: [
          { _id: 'fa-active', metadata: { isActive: true } },
          { _id: 'fa-inactive', metadata: { isActive: false } },
        ],
        projects: [
          { _id: 'proj-low', metadata: { showOnWebsite: true, priorityScore: 2 } },
          { _id: 'proj-hidden', metadata: { showOnWebsite: false, priorityScore: 100 } },
          { _id: 'proj-high', metadata: { showOnWebsite: true, priorityScore: 9 } },
          { _id: 'proj-mid', metadata: { showOnWebsite: true, priorityScore: 5 } },
        ],
      }),
    });

    vi.spyOn(Resume, 'find').mockReturnValue({
      lean: vi.fn().mockResolvedValue([
        {
          _id: new mongoose.Types.ObjectId('660000000000000000000001'),
          metadata: {
            templateUsed: 'generalist_online_resume',
            targetLanguage: 'en',
            generatedAt: '2026-01-10T00:00:00Z',
          },
          finalOutput: { pdfUrl: 'https://cdn.example.com/en.pdf' },
        },
        {
          _id: new mongoose.Types.ObjectId('660000000000000000000002'),
          metadata: {
            templateUsed: 'generalist_online_resume',
            targetLanguage: 'fr',
            generatedAt: '2026-01-10T00:00:00Z',
          },
          finalOutput: { pdfUrl: 'https://cdn.example.com/fr-dead.pdf' },
        },
      ]),
    });

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const target = String(url);
      return { status: target.includes('dead') ? 404 : 200 } as Response;
    });

    const result = await fetchSanitizedPortfolio({ verifyResumeUrls: true });

    expect(result).not.toBeNull();
    expect(result.contact).not.toHaveProperty('phone');
    expect(result.focusAreas.map((area: { _id: string }) => area._id)).toEqual(['fa-active']);
    expect(result.projects.map((project: { _id: string }) => project._id)).toEqual([
      'proj-high',
      'proj-mid',
      'proj-low',
    ]);
    expect(result.publicResumes).toEqual({
      en: 'https://cdn.example.com/en.pdf',
    });
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('returns an empty map from fetchPublicResumes when professionalId is missing', async () => {
    expect(await fetchPublicResumes(null)).toEqual({});
  });
});
