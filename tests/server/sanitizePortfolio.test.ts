// @vitest-environment node
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';
import type { PublicPortfolio } from '@/types/database';

const require = createRequire(import.meta.url);
const {
  SUPPORTED_PUBLIC_RESUME_LANGUAGES,
  PUBLIC_FIELD_ALLOWLIST,
  isValidHttpsUrl,
  sanitizePublicResumes,
  sanitizePublicPortfolio,
} = require('../../server/sanitizePortfolio.js');

// Compile-time guard: accessing any dropped field on PublicPortfolio must fail typechecking.
function _verifyDroppedFieldsAreTypeErrors(portfolio: PublicPortfolio) {
  // @ts-expect-error top-level _id is dropped from PublicPortfolio
  void portfolio._id;
  // @ts-expect-error top-level metadata is dropped from PublicPortfolio
  void portfolio.metadata;
  // @ts-expect-error interests is dropped from PublicPortfolio
  void portfolio.interests;
  // @ts-expect-error contact.phone is dropped from PublicPortfolio
  void portfolio.contact.phone;
  // @ts-expect-error contact.website is dropped from PublicPortfolio
  void portfolio.contact.website;
  // @ts-expect-error skills[].subCategory is dropped from PublicPortfolio
  void portfolio.skills[0]?.subCategory;
  // @ts-expect-error skills[].proficiencyLevel is dropped from PublicPortfolio
  void portfolio.skills[0]?.proficiencyLevel;
  // @ts-expect-error skills[].metadata is dropped from PublicPortfolio
  void portfolio.skills[0]?.metadata;
  // @ts-expect-error languages[].frameworkOrStandard is dropped from PublicPortfolio
  void portfolio.languages[0]?.frameworkOrStandard;
  // @ts-expect-error experiences[].briefDescription is dropped from PublicPortfolio
  void portfolio.experiences[0]?.briefDescription;
  // @ts-expect-error experiences[].techStackRefs is dropped from PublicPortfolio
  void portfolio.experiences[0]?.techStackRefs;
  // @ts-expect-error education[].highlights is dropped from PublicPortfolio
  void portfolio.education[0]?.highlights;
  // @ts-expect-error education[].detailedDescription is dropped from PublicPortfolio
  void portfolio.education[0]?.detailedDescription;
  // @ts-expect-error education[].resumeDescription is dropped from PublicPortfolio
  void portfolio.education[0]?.resumeDescription;
  // @ts-expect-error education[].metadata.type is dropped from PublicPortfolio
  void portfolio.education[0]?.metadata.type;
  // @ts-expect-error projects[].timeline is dropped from PublicPortfolio
  void portfolio.projects[0]?.timeline;
  // @ts-expect-error projects[].detailedDescription is dropped from PublicPortfolio
  void portfolio.projects[0]?.detailedDescription;
  // @ts-expect-error volunteering[].detailedDescription is dropped from PublicPortfolio
  void portfolio.volunteering?.[0]?.detailedDescription;
  // @ts-expect-error achievements[].event is dropped from PublicPortfolio
  void portfolio.achievements[0]?.event;
  // @ts-expect-error achievements[].awardOrRole is dropped from PublicPortfolio
  void portfolio.achievements[0]?.awardOrRole;
}
void _verifyDroppedFieldsAreTypeErrors;

describe('isValidHttpsUrl', () => {
  it('accepts valid HTTPS URLs (including Cloudinary /v<number>/ segments) and trims surrounding whitespace', () => {
    expect(isValidHttpsUrl('https://res.cloudinary.com/demo/raw/upload/cv.pdf')).toBe(true);
    expect(
      isValidHttpsUrl(
        'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427124/portfolio/resumes/en/generalist-online-resume_en_resume.pdf'
      )
    ).toBe(true);
    expect(isValidHttpsUrl('  https://pllima.com/cv.pdf  ')).toBe(true);
  });

  it('rejects non-HTTPS protocols, malformed URLs, and non-string values', () => {
    expect(isValidHttpsUrl('http://res.cloudinary.com/demo/cv.pdf')).toBe(false);
    expect(isValidHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isValidHttpsUrl('file:///etc/passwd')).toBe(false);
    expect(isValidHttpsUrl('https://')).toBe(false);
    expect(isValidHttpsUrl('not-a-url')).toBe(false);
    expect(isValidHttpsUrl('')).toBe(false);
    expect(isValidHttpsUrl(null)).toBe(false);
    expect(isValidHttpsUrl(undefined)).toBe(false);
    expect(isValidHttpsUrl(12345)).toBe(false);
  });
});

describe('sanitizePublicResumes', () => {
  it('retains only supported languages with valid HTTPS URLs (preserving /v<number>/ version segments)', () => {
    const result = sanitizePublicResumes({
      en: '  https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427124/portfolio/resumes/en/generalist-online-resume_en_resume.pdf  ',
      fr: 'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427130/portfolio/resumes/fr/generalist-online-resume_fr_resume.pdf',
      'pt-br': 'http://insecure.example.com/pt.pdf',
      de: 'https://cdn.example.com/de.pdf',
      pt: 'https://cdn.example.com/legacy-pt.pdf',
    });

    expect(SUPPORTED_PUBLIC_RESUME_LANGUAGES).toEqual(['en', 'fr', 'pt-br']);
    expect(result).toEqual({
      en: 'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427124/portfolio/resumes/en/generalist-online-resume_en_resume.pdf',
      fr: 'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427130/portfolio/resumes/fr/generalist-online-resume_fr_resume.pdf',
    });
  });

  it('returns an empty object for null, array, or primitive inputs', () => {
    expect(sanitizePublicResumes(null)).toEqual({});
    expect(sanitizePublicResumes(undefined)).toEqual({});
    expect(sanitizePublicResumes(['https://cdn.example.com/en.pdf'])).toEqual({});
    expect(sanitizePublicResumes('https://cdn.example.com/en.pdf')).toEqual({});
  });
});

describe('sanitizePublicPortfolio', () => {
  const buildRichFixture = () => ({
    _id: '112233445566778899aabbcc',
    __v: 0,
    unknownTopLevel: 'must-be-dropped',
    name: 'Pedro Lubaszewski Lima',
    contact: {
      email: 'contact@pllima.com',
      phone: '+33 6 00 00 00 00',
      website: 'pllima.com',
      linkedin: 'linkedin.com/in/pedro-lubaszewski',
      github: 'github.com/PLLima',
      unknownContactField: 'private-address',
    },
    location: { en: 'Paris Area, France', fr: 'Région parisienne, France', 'pt-br': 'Região de Paris, França' },
    metadata: {
      profilePicturePath: 'https://cdn.example.com/photo.jpg',
      defaultLanguage: 'en',
      resumeMaxPages: 1,
      websiteMaxProjects: 6,
      unknownTopMetadata: true,
    },
    i18n_strings: {
      tagline: { en: 'Tagline', fr: 'Slogan', 'pt-br': 'Slogan' },
      about: { en: 'About', fr: 'À propos', 'pt-br': 'Sobre' },
      unknownI18nField: { en: 'secret' },
    },
    focusAreas: [
      {
        _id: 'fa-1',
        icon: 'brain',
        title: { en: 'ML' },
        description: { en: 'AI systems' },
        metadata: { displayOrder: 1, isActive: true, unknownMeta: 'secret' },
        unknownEntryField: 'secret',
      },
      {
        _id: 'fa-2',
        icon: 'code',
        title: { en: 'Inactive' },
        description: { en: 'Hidden' },
        metadata: { displayOrder: 2, isActive: false },
      },
      {
        _id: 'fa-3',
        icon: 'cpu',
        title: { en: 'Default active' },
        description: { en: 'Still active' },
        metadata: { displayOrder: 3 },
      },
    ],
    skills: [
      {
        _id: 'skill-1',
        name: { en: 'Python' },
        category: 'hard_skill',
        subCategory: 'Languages',
        proficiencyLevel: 5,
        metadata: { displayOrder: 1, unknownMeta: 'secret' },
        unknownEntryField: 'secret',
      },
    ],
    languages: [
      {
        _id: 'lang-1',
        language: { en: 'English' },
        level: { en: 'Fluent' },
        frameworkOrStandard: 'CEFR',
        metadata: { displayOrder: 1, unknownMeta: 'secret' },
        unknownEntryField: 'secret',
      },
    ],
    experiences: [
      {
        _id: 'exp-1',
        title: { en: 'Engineer' },
        company: { en: 'Acme' },
        companyUrl: 'https://acme.example.com',
        location: { en: 'Paris' },
        timeline: { startDate: '2025-01', endDate: null, unknownTimeline: 'secret' },
        briefDescription: { en: 'CV summary' },
        detailedDescription: { en: ['Built systems'] },
        techStackRefs: ['skill-1'],
        metadata: { showOnWebsite: true, unknownMeta: 'secret' },
        unknownEntryField: 'secret',
      },
      {
        _id: 'exp-2',
        title: { en: 'Hidden role' },
        metadata: { showOnWebsite: false },
      },
      {
        _id: 'exp-3',
        title: { en: 'Unflagged role' },
        metadata: {},
      },
    ],
    education: [
      {
        _id: 'edu-1',
        degree: { en: 'M.Eng.' },
        institution: { en: 'CentraleSupélec' },
        institutionUrl: 'https://www.centralesupelec.fr/',
        country: { en: 'France' },
        timeline: {
          startDate: '2024-09',
          endDate: '2026-09',
          courseworkEndDate: '2026-03',
          unknownTimeline: 'secret',
        },
        briefDescription: { en: 'Engineering curriculum' },
        highlights: { en: ['Dean list'] },
        detailedDescription: { en: ['Detailed coursework'] },
        resumeDescription: { en: 'Resume summary' },
        metadata: {
          ongoing: true,
          showOnWebsite: true,
          type: 'degree',
          unknownMeta: 'secret',
        },
        unknownEntryField: 'secret',
      },
      {
        _id: 'edu-2',
        degree: { en: 'Hidden school' },
        metadata: { ongoing: false, showOnWebsite: false },
      },
    ],
    projects: [
      {
        _id: 'proj-1',
        name: { en: 'Portfolio' },
        url: 'https://github.com/PLLima/PLL-Portfolio',
        timeline: { startDate: '2025-01', endDate: '2025-06' },
        briefDescription: { en: 'Personal site' },
        detailedDescription: { en: ['Detailed bullet'] },
        techStackRefs: ['skill-1'],
        metadata: { priorityScore: 9, showOnWebsite: true, unknownMeta: 'secret' },
        unknownEntryField: 'secret',
      },
      {
        _id: 'proj-2',
        name: { en: 'Hidden project' },
        metadata: { priorityScore: 10, showOnWebsite: false },
      },
    ],
    volunteering: [
      {
        _id: 'vol-1',
        roleTitle: { en: 'Workshop helper' },
        organization: { en: 'Invented Repair Café' },
        organizationUrl: 'https://repair.example.org',
        location: { en: 'Sampletown' },
        timeline: { startDate: '2024-02', endDate: '2024-06', unknownTimeline: 'secret' },
        briefDescription: { en: 'Repaired lamps' },
        detailedDescription: { en: ['CV bullet'] },
        metadata: { showOnWebsite: true, unknownMeta: 'secret' },
        unknownEntryField: 'secret',
      },
      {
        _id: 'vol-2',
        roleTitle: { en: 'Hidden helper' },
        metadata: { showOnWebsite: false },
      },
      {
        _id: 'vol-3',
        roleTitle: { en: 'Unflagged helper' },
        metadata: {},
      },
      {
        _id: 'vol-4',
        roleTitle: { en: 'Helper flagged with a text' },
        metadata: { showOnWebsite: 'true' },
      },
      {
        _id: 'vol-5',
        roleTitle: { en: 'Kitchen helper' },
        organization: { en: 'Invented Soup Kitchen' },
        organizationUrl: '',
        location: { en: 'Sampletown' },
        timeline: { startDate: '2026-01', endDate: null },
        briefDescription: { en: '' },
        metadata: { showOnWebsite: true },
      },
    ],
    achievements: [
      {
        _id: 'ach-1',
        link: 'https://example.com/award',
        dateIssued: ['2024-05'],
        event: { en: 'Hackathon' },
        eventType: { en: 'Competition' },
        awardOrRole: { en: '1st Place' },
        issuer: { en: 'Org' },
        metadata: {
          displayTitle: { en: '1st Place at Hackathon' },
          linkText: { en: 'Hackathon' },
          showOnWebsite: true,
          outcome: 'result',
          unknownMeta: 'secret',
        },
        unknownEntryField: 'secret',
      },
      {
        _id: 'ach-2',
        link: 'https://example.com/hidden',
        dateIssued: ['2023-01'],
        metadata: { showOnWebsite: false },
      },
    ],
    interests: [
      { _id: 'int-1', metadata: { showOnWebsite: true } },
    ],
  });

  it('publishes strictly allowlisted fields, enforces visibility filters, and does not mutate the input document', () => {
    const original = buildRichFixture();
    const snapshotBefore = JSON.stringify(original);

    const sanitized = sanitizePublicPortfolio(original, {
      en: 'https://cdn.example.com/en.pdf',
      fr: 'http://invalid.example.com/fr.pdf',
      'pt-br': 'https://cdn.example.com/pt.pdf',
      es: 'https://cdn.example.com/es.pdf',
    });

    expect(JSON.stringify(original)).toBe(snapshotBefore);

    // Top-level exact keys
    expect(Object.keys(sanitized).sort()).toEqual([...PUBLIC_FIELD_ALLOWLIST.topLevel].sort());
    expect(sanitized).not.toHaveProperty('_id');
    expect(sanitized).not.toHaveProperty('__v');
    expect(sanitized).not.toHaveProperty('unknownTopLevel');
    expect(sanitized).not.toHaveProperty('metadata');
    expect(sanitized).not.toHaveProperty('interests');

    // Contact & i18n_strings exact keys
    expect(sanitized.contact).toEqual({
      email: 'contact@pllima.com',
      linkedin: 'linkedin.com/in/pedro-lubaszewski',
      github: 'github.com/PLLima',
    });
    expect(sanitized.i18n_strings).toEqual({
      tagline: { en: 'Tagline', fr: 'Slogan', 'pt-br': 'Slogan' },
      about: { en: 'About', fr: 'À propos', 'pt-br': 'Sobre' },
    });

    // Focus areas (isActive !== false + allowlist)
    expect(sanitized.focusAreas).toEqual([
      {
        _id: 'fa-1',
        icon: 'brain',
        title: { en: 'ML' },
        description: { en: 'AI systems' },
        metadata: { displayOrder: 1, isActive: true },
      },
      {
        _id: 'fa-3',
        icon: 'cpu',
        title: { en: 'Default active' },
        description: { en: 'Still active' },
        metadata: { displayOrder: 3 },
      },
    ]);

    // Skills (drops subCategory, proficiencyLevel, metadata, unknown fields)
    expect(sanitized.skills).toEqual([
      {
        _id: 'skill-1',
        name: { en: 'Python' },
        category: 'hard_skill',
      },
    ]);

    // Languages (drops frameworkOrStandard and unknown fields)
    expect(sanitized.languages).toEqual([
      {
        _id: 'lang-1',
        language: { en: 'English' },
        level: { en: 'Fluent' },
        metadata: { displayOrder: 1 },
      },
    ]);

    // Experiences (showOnWebsite === true; drops briefDescription, techStackRefs, unknown fields)
    expect(sanitized.experiences).toEqual([
      {
        _id: 'exp-1',
        title: { en: 'Engineer' },
        company: { en: 'Acme' },
        companyUrl: 'https://acme.example.com',
        location: { en: 'Paris' },
        timeline: { startDate: '2025-01', endDate: null },
        detailedDescription: { en: ['Built systems'] },
        metadata: { showOnWebsite: true },
      },
    ]);

    // Education (showOnWebsite === true; drops highlights, detailedDescription, resumeDescription, metadata.type, unknown fields)
    expect(sanitized.education).toEqual([
      {
        _id: 'edu-1',
        degree: { en: 'M.Eng.' },
        institution: { en: 'CentraleSupélec' },
        institutionUrl: 'https://www.centralesupelec.fr/',
        country: { en: 'France' },
        timeline: {
          startDate: '2024-09',
          endDate: '2026-09',
          courseworkEndDate: '2026-03',
        },
        briefDescription: { en: 'Engineering curriculum' },
        metadata: { ongoing: true, showOnWebsite: true },
      },
    ]);

    // Projects (showOnWebsite === true; drops timeline, detailedDescription, unknown fields)
    expect(sanitized.projects).toEqual([
      {
        _id: 'proj-1',
        name: { en: 'Portfolio' },
        url: 'https://github.com/PLLima/PLL-Portfolio',
        briefDescription: { en: 'Personal site' },
        techStackRefs: ['skill-1'],
        metadata: { priorityScore: 9, showOnWebsite: true },
      },
    ]);

    // Volunteering (showOnWebsite === true, in the stored order; drops detailedDescription, unknown fields)
    expect(sanitized.volunteering).toEqual([
      {
        _id: 'vol-1',
        roleTitle: { en: 'Workshop helper' },
        organization: { en: 'Invented Repair Café' },
        organizationUrl: 'https://repair.example.org',
        location: { en: 'Sampletown' },
        timeline: { startDate: '2024-02', endDate: '2024-06' },
        briefDescription: { en: 'Repaired lamps' },
        metadata: { showOnWebsite: true },
      },
      {
        _id: 'vol-5',
        roleTitle: { en: 'Kitchen helper' },
        organization: { en: 'Invented Soup Kitchen' },
        organizationUrl: '',
        location: { en: 'Sampletown' },
        timeline: { startDate: '2026-01', endDate: null },
        briefDescription: { en: '' },
        metadata: { showOnWebsite: true },
      },
    ]);

    // Achievements (showOnWebsite === true; drops event, eventType, awardOrRole, issuer, metadata.outcome, unknown fields)
    expect(sanitized.achievements).toEqual([
      {
        _id: 'ach-1',
        link: 'https://example.com/award',
        dateIssued: ['2024-05'],
        metadata: {
          displayTitle: { en: '1st Place at Hackathon' },
          linkText: { en: 'Hackathon' },
          showOnWebsite: true,
        },
      },
    ]);

    // Public resumes
    expect(sanitized.publicResumes).toEqual({
      en: 'https://cdn.example.com/en.pdf',
      'pt-br': 'https://cdn.example.com/pt.pdf',
    });
  });

  it('drops arbitrary unknown fields at top level, inside every section entry, and inside contact, metadata, and timeline', () => {
    const sanitized = sanitizePublicPortfolio(buildRichFixture(), {});
    const serialized = JSON.stringify(sanitized);

    expect(serialized).not.toContain('unknownTopLevel');
    expect(serialized).not.toContain('unknownContactField');
    expect(serialized).not.toContain('unknownTopMetadata');
    expect(serialized).not.toContain('unknownI18nField');
    expect(serialized).not.toContain('unknownEntryField');
    expect(serialized).not.toContain('unknownMeta');
    expect(serialized).not.toContain('unknownTimeline');
    expect(serialized).not.toContain('must-be-dropped');
    expect(serialized).not.toContain('private-address');
  });

  it('publishes an empty volunteering list when no entry is switched on, and none when the profile has no list', () => {
    const hidden = { _id: 'vol-1', roleTitle: { en: 'Hidden' }, metadata: { showOnWebsite: false } };

    expect(sanitizePublicPortfolio({ name: 'Test', volunteering: [hidden] })).toEqual({
      name: 'Test',
      volunteering: [],
    });
    expect(sanitizePublicPortfolio({ name: 'Test' })).not.toHaveProperty('volunteering');
    expect(sanitizePublicPortfolio({ name: 'Test', volunteering: 'invalid' })).not.toHaveProperty(
      'volunteering'
    );
  });

  it('sanitizes embedded publicResumes when no second argument is supplied', () => {
    const doc = {
      ...buildRichFixture(),
      publicResumes: {
        en: 'https://cdn.example.com/embedded-en.pdf',
        fr: 'not-https',
      },
    };

    const sanitized = sanitizePublicPortfolio(doc);
    expect(sanitized.publicResumes).toEqual({
      en: 'https://cdn.example.com/embedded-en.pdf',
    });
  });

  it('omits publicResumes when absent from both doc and override argument', () => {
    const sanitized = sanitizePublicPortfolio(buildRichFixture());
    expect(sanitized).not.toHaveProperty('publicResumes');
  });

  it('handles non-object nested fields gracefully and returns nullish inputs unchanged', () => {
    expect(sanitizePublicPortfolio(null)).toBeNull();
    expect(sanitizePublicPortfolio(undefined)).toBeUndefined();

    const malformed = sanitizePublicPortfolio({
      name: 'Test',
      contact: 'not-an-object',
      skills: [{ _id: 's1', name: { en: 'Go' }, category: 'hard_skill' }, null],
      experiences: [
        { _id: 'e1', timeline: 'invalid', metadata: { showOnWebsite: true } },
      ],
    });
    expect(malformed).toEqual({
      name: 'Test',
      skills: [{ _id: 's1', name: { en: 'Go' }, category: 'hard_skill' }],
      experiences: [{ _id: 'e1', metadata: { showOnWebsite: true } }],
    });
  });

  it('supports minimal email-only contact documents and omits legacy blank or null optional contact keys', () => {
    const minimal = sanitizePublicPortfolio({
      name: 'Minimal Profile',
      contact: {
        email: '  minimal@example.com  ',
      },
    });
    expect(minimal.contact).toEqual({ email: 'minimal@example.com' });
    expect(minimal.contact).not.toHaveProperty('linkedin');
    expect(minimal.contact).not.toHaveProperty('github');
    expect(minimal.contact).not.toHaveProperty('website');
    expect(minimal.contact).not.toHaveProperty('phone');

    const legacyBlank = sanitizePublicPortfolio({
      name: 'Legacy Profile',
      contact: {
        email: 'legacy@example.com',
        phone: '',
        website: '',
        linkedin: '   ',
        github: null,
      },
    });
    expect(legacyBlank.contact).toEqual({ email: 'legacy@example.com' });
    expect(legacyBlank.contact).not.toHaveProperty('linkedin');
    expect(legacyBlank.contact).not.toHaveProperty('github');
  });

  it('normalizes timeline.endDate to YearMonth | null and omits unset, null, or blank education courseworkEndDate', () => {
    const sanitized = sanitizePublicPortfolio({
      name: 'Timeline Profile',
      experiences: [
        {
          _id: 'exp-ongoing-null',
          timeline: { startDate: '2025-01', endDate: null },
          metadata: { showOnWebsite: true },
        },
        {
          _id: 'exp-ongoing-blank',
          timeline: { startDate: '2025-02', endDate: '   ' },
          metadata: { showOnWebsite: true },
        },
      ],
      education: [
        {
          _id: 'edu-omitted-coursework',
          timeline: { startDate: '2024-09', endDate: null },
          metadata: { ongoing: true, showOnWebsite: true },
        },
        {
          _id: 'edu-null-coursework',
          timeline: { startDate: '2023-09', endDate: '2026-06', courseworkEndDate: null },
          metadata: { ongoing: true, showOnWebsite: true },
        },
        {
          _id: 'edu-blank-coursework',
          timeline: { startDate: '2022-09', endDate: '2025-06', courseworkEndDate: '  ' },
          metadata: { ongoing: false, showOnWebsite: true },
        },
      ],
      volunteering: [
        {
          _id: 'vol-ongoing',
          timeline: { startDate: '2026-01', endDate: null },
          metadata: { showOnWebsite: true },
        },
      ],
    });

    expect(sanitized.experiences).toEqual([
      {
        _id: 'exp-ongoing-null',
        timeline: { startDate: '2025-01', endDate: null },
        metadata: { showOnWebsite: true },
      },
      {
        _id: 'exp-ongoing-blank',
        timeline: { startDate: '2025-02', endDate: null },
        metadata: { showOnWebsite: true },
      },
    ]);

    expect(sanitized.education).toEqual([
      {
        _id: 'edu-omitted-coursework',
        timeline: { startDate: '2024-09', endDate: null },
        metadata: { ongoing: true, showOnWebsite: true },
      },
      {
        _id: 'edu-null-coursework',
        timeline: { startDate: '2023-09', endDate: '2026-06' },
        metadata: { ongoing: true, showOnWebsite: true },
      },
      {
        _id: 'edu-blank-coursework',
        timeline: { startDate: '2022-09', endDate: '2025-06' },
        metadata: { ongoing: false, showOnWebsite: true },
      },
    ]);
    expect(sanitized.education[0].timeline).not.toHaveProperty('courseworkEndDate');
    expect(sanitized.education[1].timeline).not.toHaveProperty('courseworkEndDate');
    expect(sanitized.education[2].timeline).not.toHaveProperty('courseworkEndDate');

    expect(sanitized.volunteering).toEqual([
      {
        _id: 'vol-ongoing',
        timeline: { startDate: '2026-01', endDate: null },
        metadata: { showOnWebsite: true },
      },
    ]);
  });
});
