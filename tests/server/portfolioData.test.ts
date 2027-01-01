// @vitest-environment node
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const mongoose = require('../../server/node_modules/mongoose');
const portfolioDataModule = require('../../server/portfolioData.js');
const {
  DEFAULT_WEBSITE_MAX_PROJECTS,
  Professional,
  Resume,
  normalizeResumeLanguage,
  isGeneralistOnlineResume,
  buildProfessionalIdCandidates,
  extractPublicResumes,
  filterReachablePublicResumes,
  fetchPublicResumes,
  resolveWebsiteMaxProjects,
  resolveProfessionalId,
  fetchSanitizedPortfolio,
} = portfolioDataModule;
const { fetchAndSaveData } = require('../../server/fetch-db.js');

const INVENTED_PROFESSIONAL_ID = '112233445566778899aabbcc';

beforeEach(() => {
  vi.stubEnv('PROFESSIONAL_ID', INVENTED_PROFESSIONAL_ID);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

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
    const upperHex = INVENTED_PROFESSIONAL_ID.toUpperCase();
    const candidates = buildProfessionalIdCandidates(upperHex);

    expect(candidates).toContain(upperHex);
    expect(candidates).toContain(upperHex.toLowerCase());
    expect(candidates.some((value: unknown) => value instanceof mongoose.Types.ObjectId)).toBe(true);
  });

  it('returns string and ObjectId for an existing ObjectId instance', () => {
    const objectId = new mongoose.Types.ObjectId(INVENTED_PROFESSIONAL_ID);
    const candidates = buildProfessionalIdCandidates(objectId);

    expect(candidates).toEqual([INVENTED_PROFESSIONAL_ID, objectId]);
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

  it('handles Date objects, numeric timestamps, invalid dates, and string _id tie-breaking', () => {
    const docs = [
      {
        _id: 'id-a',
        metadata: {
          templateUsed: 'generalist_online_resume',
          targetLanguage: 'en',
          generatedAt: new Date('2025-03-01T00:00:00Z'),
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/en-date-a.pdf' },
      },
      {
        _id: 'id-b',
        metadata: {
          templateUsed: 'generalist_online_resume',
          targetLanguage: 'en',
          generatedAt: new Date('2025-03-01T00:00:00Z'),
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/en-date-b.pdf' },
      },
      {
        _id: 'id-c',
        metadata: {
          templateUsed: 'generalist_online_resume',
          targetLanguage: 'fr',
          generatedAt: Date.parse('2025-04-01T00:00:00Z'),
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/fr-num.pdf' },
      },
      {
        _id: 'id-d',
        metadata: {
          templateUsed: 'generalist_online_resume',
          targetLanguage: 'fr',
          generatedAt: new Date('invalid-date'),
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/fr-invalid-date.pdf' },
      },
      {
        _id: 'id-e',
        metadata: {
          templateUsed: 'generalist_online_resume',
          targetLanguage: 'pt-br',
          generatedAt: null,
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/pt-null-date.pdf' },
      },
      {
        _id: 'id-f',
        metadata: {
          templateUsed: 'generalist_online_resume',
          targetLanguage: 'de',
          generatedAt: '2025-05-01T00:00:00Z',
        },
        finalOutput: { pdfUrl: 'https://cdn.example.com/de-unsupported.pdf' },
      },
    ];

    expect(extractPublicResumes(docs)).toEqual({
      en: 'https://cdn.example.com/en-date-b.pdf',
      fr: 'https://cdn.example.com/fr-num.pdf',
      'pt-br': 'https://cdn.example.com/pt-null-date.pdf',
    });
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

describe('resolveProfessionalId', () => {
  it('accepts a valid 24-character hexadecimal ID, trims surrounding whitespace, and drops PROFESSIONAL_NAME', () => {
    expect(portfolioDataModule).not.toHaveProperty('PROFESSIONAL_NAME');
    expect(resolveProfessionalId(INVENTED_PROFESSIONAL_ID)).toBe(INVENTED_PROFESSIONAL_ID);
    expect(resolveProfessionalId(`  ${INVENTED_PROFESSIONAL_ID.toUpperCase()}  `)).toBe(
      INVENTED_PROFESSIONAL_ID.toUpperCase()
    );
    expect(resolveProfessionalId()).toBe(INVENTED_PROFESSIONAL_ID);
  });

  it.each([undefined, null, '', '   '])(
    'throws a clear MISSING_PROFESSIONAL_ID error when missing (%p)',
    (missingValue) => {
      vi.stubEnv('PROFESSIONAL_ID', '');
      try {
        resolveProfessionalId(missingValue as unknown as string);
        expect.unreachable('Expected resolveProfessionalId to throw');
      } catch (error) {
        const err = error as Error & { code?: string };
        expect(err.code).toBe('MISSING_PROFESSIONAL_ID');
        expect(err.message).toMatch(/PROFESSIONAL_ID is not set/i);
      }
    }
  );

  it.each([
    'short',
    '112233445566778899aabbccdd',
    'zzzzzzzzzzzzzzzzzzzzzzzz',
    'Pedro Lubaszewski Lima',
    123456,
  ])(
    'throws a clear INVALID_PROFESSIONAL_ID error when not 24 hex characters (%p)',
    (invalidValue) => {
      try {
        resolveProfessionalId(invalidValue as unknown as string);
        expect.unreachable('Expected resolveProfessionalId to throw');
      } catch (error) {
        const err = error as Error & { code?: string };
        expect(err.code).toBe('INVALID_PROFESSIONAL_ID');
        expect(err.message).toMatch(/24-character hexadecimal/i);
      }
    }
  );
});

describe('fetchPublicResumes & fetchSanitizedPortfolio', () => {
  it('throws MISSING_PROFESSIONAL_ID without querying MongoDB when PROFESSIONAL_ID is unset', async () => {
    vi.stubEnv('PROFESSIONAL_ID', '');
    const findOneSpy = vi.spyOn(Professional, 'findOne');

    await expect(fetchSanitizedPortfolio()).rejects.toMatchObject({
      code: 'MISSING_PROFESSIONAL_ID',
      message: expect.stringMatching(/PROFESSIONAL_ID is not set/i),
    });
    expect(findOneSpy).not.toHaveBeenCalled();
  });

  it('throws INVALID_PROFESSIONAL_ID without querying MongoDB when PROFESSIONAL_ID is not 24 hex chars', async () => {
    vi.stubEnv('PROFESSIONAL_ID', 'not-a-valid-object-id');
    const findOneSpy = vi.spyOn(Professional, 'findOne');

    await expect(fetchSanitizedPortfolio()).rejects.toMatchObject({
      code: 'INVALID_PROFESSIONAL_ID',
      message: expect.stringMatching(/24-character hexadecimal/i),
    });
    expect(findOneSpy).not.toHaveBeenCalled();
  });

  it('throws PROFILE_NOT_FOUND when no professional profile matches PROFESSIONAL_ID', async () => {
    const findOneSpy = vi.spyOn(Professional, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });

    await expect(fetchSanitizedPortfolio()).rejects.toMatchObject({
      code: 'PROFILE_NOT_FOUND',
      message: expect.stringContaining(INVENTED_PROFESSIONAL_ID),
    });
    expect(findOneSpy).toHaveBeenCalledWith({
      _id: new mongoose.Types.ObjectId(INVENTED_PROFESSIONAL_ID),
    });
  });

  it('looks up by _id, sanitizes profile, attaches verified publicResumes, and sorts projects by descending priorityScore', async () => {
    const profileId = new mongoose.Types.ObjectId(INVENTED_PROFESSIONAL_ID);

    const findOneSpy = vi.spyOn(Professional, 'findOne').mockReturnValue({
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

    expect(findOneSpy).toHaveBeenCalledWith({ _id: profileId });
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

describe('resolveWebsiteMaxProjects & project limit in fetchSanitizedPortfolio', () => {
  const buildProjects = (scores: number[]) =>
    scores.map((score, index) => ({
      _id: `proj-${index + 1}-score-${score}`,
      metadata: { showOnWebsite: true, priorityScore: score },
    }));

  const mockProfileAndEmptyResumes = (profile: Record<string, unknown>) => {
    vi.spyOn(Professional, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(profile),
    });
    vi.spyOn(Resume, 'find').mockReturnValue({
      lean: vi.fn().mockResolvedValue([]),
    });
  };

  it('accepts whole numbers from 1 to 50 and falls back to 6 when missing or invalid', () => {
    expect(DEFAULT_WEBSITE_MAX_PROJECTS).toBe(6);
    expect(resolveWebsiteMaxProjects(1)).toBe(1);
    expect(resolveWebsiteMaxProjects(6)).toBe(6);
    expect(resolveWebsiteMaxProjects(12)).toBe(12);
    expect(resolveWebsiteMaxProjects(50)).toBe(50);

    // Missing values
    expect(resolveWebsiteMaxProjects(undefined)).toBe(6);
    expect(resolveWebsiteMaxProjects(null)).toBe(6);

    // Invalid values: out of range, decimals, non-finite, text, booleans, objects
    expect(resolveWebsiteMaxProjects(0)).toBe(6);
    expect(resolveWebsiteMaxProjects(-3)).toBe(6);
    expect(resolveWebsiteMaxProjects(51)).toBe(6);
    expect(resolveWebsiteMaxProjects(2.5)).toBe(6);
    expect(resolveWebsiteMaxProjects(Number.NaN)).toBe(6);
    expect(resolveWebsiteMaxProjects(Number.POSITIVE_INFINITY)).toBe(6);
    expect(resolveWebsiteMaxProjects('6')).toBe(6);
    expect(resolveWebsiteMaxProjects('ten')).toBe(6);
    expect(resolveWebsiteMaxProjects('')).toBe(6);
    expect(resolveWebsiteMaxProjects(true)).toBe(6);
    expect(resolveWebsiteMaxProjects({})).toBe(6);
  });

  it('uses default limit of 6 when websiteMaxProjects is missing and keeps highest-scoring visible projects', async () => {
    const profileId = new mongoose.Types.ObjectId(INVENTED_PROFESSIONAL_ID);
    mockProfileAndEmptyResumes({
      _id: profileId,
      name: 'Pedro Lubaszewski Lima',
      metadata: { profilePicturePath: 'https://cdn.example.com/pic.jpg', defaultLanguage: 'en' },
      projects: [
        ...buildProjects([3, 10, 1, 8, 5, 9, 2, 7]),
        { _id: 'proj-hidden-999', metadata: { showOnWebsite: false, priorityScore: 999 } },
      ],
    });

    const result = await fetchSanitizedPortfolio();
    expect(result.projects).toHaveLength(6);
    expect(
      result.projects.map((p: { metadata: { priorityScore: number } }) => p.metadata.priorityScore)
    ).toEqual([10, 9, 8, 7, 5, 3]);
    expect(
      result.projects.some((p: { _id: string }) => p._id === 'proj-hidden-999')
    ).toBe(false);
  });

  it.each([0, 51, 2.5, '4', 'not-a-number'])(
    'falls back to 6 when websiteMaxProjects is invalid (%p)',
    async (invalidLimit) => {
      const profileId = new mongoose.Types.ObjectId(INVENTED_PROFESSIONAL_ID);
      mockProfileAndEmptyResumes({
        _id: profileId,
        name: 'Pedro Lubaszewski Lima',
        metadata: { websiteMaxProjects: invalidLimit },
        projects: buildProjects([2, 9, 4, 8, 1, 7, 6, 3]),
      });

      const result = await fetchSanitizedPortfolio();
      expect(result.projects).toHaveLength(6);
      expect(
        result.projects.map(
          (p: { metadata: { priorityScore: number } }) => p.metadata.priorityScore
        )
      ).toEqual([9, 8, 7, 6, 4, 3]);
    }
  );

  it('keeps all visible projects sorted descending when fewer projects exist than websiteMaxProjects', async () => {
    const profileId = new mongoose.Types.ObjectId(INVENTED_PROFESSIONAL_ID);
    mockProfileAndEmptyResumes({
      _id: profileId,
      name: 'Pedro Lubaszewski Lima',
      metadata: { websiteMaxProjects: 10 },
      projects: [
        ...buildProjects([4, 9, 7]),
        { _id: 'proj-hidden', metadata: { showOnWebsite: false, priorityScore: 50 } },
      ],
    });

    const result = await fetchSanitizedPortfolio();
    expect(result.projects).toHaveLength(3);
    expect(
      result.projects.map((p: { metadata: { priorityScore: number } }) => p.metadata.priorityScore)
    ).toEqual([9, 7, 4]);
  });

  it('caps projects to websiteMaxProjects when more exist, keeps highest scores, and leaves other sections unlimited', async () => {
    const profileId = new mongoose.Types.ObjectId(INVENTED_PROFESSIONAL_ID);
    const updateOneSpy = vi.spyOn(Professional, 'updateOne');
    const findOneAndUpdateSpy = vi.spyOn(Professional, 'findOneAndUpdate');

    const experiences = Array.from({ length: 8 }, (_, index) => ({
      _id: `exp-${index + 1}`,
      metadata: { showOnWebsite: true },
    }));
    const achievements = Array.from({ length: 7 }, (_, index) => ({
      _id: `ach-${index + 1}`,
      metadata: { showOnWebsite: true },
    }));

    mockProfileAndEmptyResumes({
      _id: profileId,
      name: 'Pedro Lubaszewski Lima',
      metadata: { websiteMaxProjects: 3 },
      experiences,
      achievements,
      projects: [
        ...buildProjects([4, 10, 1, 9, 6, 8, 2]),
        { _id: 'proj-hidden-100', metadata: { showOnWebsite: false, priorityScore: 100 } },
      ],
    });

    const result = await fetchSanitizedPortfolio();
    expect(result.projects).toHaveLength(3);
    expect(
      result.projects.map((p: { metadata: { priorityScore: number } }) => p.metadata.priorityScore)
    ).toEqual([10, 9, 8]);
    expect(result.experiences).toHaveLength(8);
    expect(result.achievements).toHaveLength(7);
    expect(updateOneSpy).not.toHaveBeenCalled();
    expect(findOneAndUpdateSpy).not.toHaveBeenCalled();
  });

  it('respects boundary values 1 and 50 for websiteMaxProjects', async () => {
    const profileId = new mongoose.Types.ObjectId(INVENTED_PROFESSIONAL_ID);

    mockProfileAndEmptyResumes({
      _id: profileId,
      name: 'Pedro Lubaszewski Lima',
      metadata: { websiteMaxProjects: 1 },
      projects: buildProjects([5, 12, 9]),
    });
    const singleResult = await fetchSanitizedPortfolio();
    expect(singleResult.projects).toHaveLength(1);
    expect(singleResult.projects[0].metadata.priorityScore).toBe(12);

    const fiftyFiveScores = Array.from({ length: 55 }, (_, i) => i + 1);
    mockProfileAndEmptyResumes({
      _id: profileId,
      name: 'Pedro Lubaszewski Lima',
      metadata: { websiteMaxProjects: 50 },
      projects: buildProjects(fiftyFiveScores),
    });
    const maxResult = await fetchSanitizedPortfolio();
    expect(maxResult.projects).toHaveLength(50);
    expect(maxResult.projects[0].metadata.priorityScore).toBe(55);
    expect(maxResult.projects[49].metadata.priorityScore).toBe(6);
  });

  it('writes generated portfolio.json respecting websiteMaxProjects via server/fetch-db.js', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const connectSpy = vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);
    const disconnectSpy = vi.spyOn(mongoose, 'disconnect').mockResolvedValue(undefined);
    const profileId = new mongoose.Types.ObjectId(INVENTED_PROFESSIONAL_ID);

    mockProfileAndEmptyResumes({
      _id: profileId,
      name: 'Pedro Lubaszewski Lima',
      contact: { email: 'contact@pllima.com', phone: '+33 6 00 00 00 00' },
      metadata: { websiteMaxProjects: 4 },
      projects: [
        ...buildProjects([2, 10, 5, 9, 8, 7, 3]),
        { _id: 'proj-hidden', metadata: { showOnWebsite: false, priorityScore: 99 } },
      ],
    });

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pll-portfolio-'));
    const outputPath = path.join(tmpDir, 'portfolio.json');

    try {
      await fetchAndSaveData({
        outputPath,
        mongoUri: 'mongodb://mock-readonly',
      });

      const written = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
      expect(written).not.toHaveProperty('_id');
      expect(written).not.toHaveProperty('metadata');
      expect(written.contact).not.toHaveProperty('phone');
      expect(written.projects).toHaveLength(4);
      expect(
        written.projects.map(
          (p: { metadata: { priorityScore: number } }) => p.metadata.priorityScore
        )
      ).toEqual([10, 9, 8, 7]);
      expect(connectSpy).toHaveBeenCalledTimes(1);
      expect(disconnectSpy).toHaveBeenCalledTimes(1);
      expect(logSpy).toHaveBeenCalled();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('rejects cleanly in server/fetch-db.js when PROFESSIONAL_ID is missing, invalid, or unmatched', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const connectSpy = vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);
    const disconnectSpy = vi.spyOn(mongoose, 'disconnect').mockResolvedValue(undefined);

    vi.stubEnv('PROFESSIONAL_ID', '');
    await expect(
      fetchAndSaveData({ mongoUri: 'mongodb://mock-readonly' })
    ).rejects.toMatchObject({ code: 'MISSING_PROFESSIONAL_ID' });
    expect(connectSpy).not.toHaveBeenCalled();

    vi.stubEnv('PROFESSIONAL_ID', 'invalid-id');
    await expect(
      fetchAndSaveData({ mongoUri: 'mongodb://mock-readonly' })
    ).rejects.toMatchObject({ code: 'INVALID_PROFESSIONAL_ID' });
    expect(connectSpy).not.toHaveBeenCalled();

    vi.stubEnv('PROFESSIONAL_ID', INVENTED_PROFESSIONAL_ID);
    vi.spyOn(Professional, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });
    await expect(
      fetchAndSaveData({ mongoUri: 'mongodb://mock-readonly' })
    ).rejects.toMatchObject({ code: 'PROFILE_NOT_FOUND' });
    expect(connectSpy).toHaveBeenCalledTimes(1);
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalled();
  });
});
