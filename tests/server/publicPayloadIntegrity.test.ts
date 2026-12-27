// @vitest-environment node
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const {
  SUPPORTED_PUBLIC_RESUME_LANGUAGES,
  isValidHttpsUrl,
} = require('../../server/sanitizePortfolio.js');
const { MAX_WEBSITE_MAX_PROJECTS } = require('../../server/portfolioData.js');

const ROOT_DIR = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const EXPECTED_TOP_LEVEL_KEYS = new Set([
  'name',
  'contact',
  'location',
  'i18n_strings',
  'focusAreas',
  'skills',
  'languages',
  'experiences',
  'education',
  'projects',
  'volunteering',
  'achievements',
  'publicResumes',
]);

const EXPECTED_CONTACT_KEYS = new Set(['email', 'linkedin', 'github']);
const EXPECTED_I18N_KEYS = new Set(['tagline', 'about']);

const EXPECTED_SECTION_SHAPES: Record<
  string,
  { fields: Set<string>; nested: Record<string, Set<string>> }
> = {
  focusAreas: {
    fields: new Set(['_id', 'icon', 'title', 'description', 'metadata']),
    nested: { metadata: new Set(['displayOrder', 'isActive']) },
  },
  skills: {
    fields: new Set(['_id', 'name', 'category']),
    nested: {},
  },
  languages: {
    fields: new Set(['_id', 'language', 'level', 'metadata']),
    nested: { metadata: new Set(['displayOrder']) },
  },
  experiences: {
    fields: new Set([
      '_id',
      'title',
      'company',
      'companyUrl',
      'location',
      'timeline',
      'detailedDescription',
      'metadata',
    ]),
    nested: {
      timeline: new Set(['startDate', 'endDate']),
      metadata: new Set(['showOnWebsite']),
    },
  },
  education: {
    fields: new Set([
      '_id',
      'degree',
      'institution',
      'institutionUrl',
      'country',
      'timeline',
      'briefDescription',
      'metadata',
    ]),
    nested: {
      timeline: new Set(['startDate', 'endDate', 'courseworkEndDate']),
      metadata: new Set(['ongoing', 'showOnWebsite']),
    },
  },
  projects: {
    fields: new Set([
      '_id',
      'name',
      'url',
      'briefDescription',
      'techStackRefs',
      'metadata',
    ]),
    nested: {
      metadata: new Set(['priorityScore', 'showOnWebsite']),
    },
  },
  volunteering: {
    fields: new Set([
      '_id',
      'roleTitle',
      'organization',
      'organizationUrl',
      'location',
      'timeline',
      'briefDescription',
      'metadata',
    ]),
    nested: {
      timeline: new Set(['startDate', 'endDate']),
      metadata: new Set(['showOnWebsite']),
    },
  },
  achievements: {
    fields: new Set(['_id', 'link', 'dateIssued', 'metadata']),
    nested: {
      metadata: new Set(['displayTitle', 'linkText', 'showOnWebsite']),
    },
  },
};

function findUnexpectedPayloadFields(payload: Record<string, unknown>): string[] {
  const unexpected: string[] = [];

  for (const key of Object.keys(payload)) {
    if (!EXPECTED_TOP_LEVEL_KEYS.has(key)) {
      unexpected.push(key);
    }
  }

  if (payload.contact && typeof payload.contact === 'object' && !Array.isArray(payload.contact)) {
    for (const key of Object.keys(payload.contact as Record<string, unknown>)) {
      if (!EXPECTED_CONTACT_KEYS.has(key)) {
        unexpected.push(`contact.${key}`);
      }
    }
  }

  if (
    payload.i18n_strings &&
    typeof payload.i18n_strings === 'object' &&
    !Array.isArray(payload.i18n_strings)
  ) {
    for (const key of Object.keys(payload.i18n_strings as Record<string, unknown>)) {
      if (!EXPECTED_I18N_KEYS.has(key)) {
        unexpected.push(`i18n_strings.${key}`);
      }
    }
  }

  if (
    payload.publicResumes &&
    typeof payload.publicResumes === 'object' &&
    !Array.isArray(payload.publicResumes)
  ) {
    for (const key of Object.keys(payload.publicResumes as Record<string, unknown>)) {
      if (!SUPPORTED_PUBLIC_RESUME_LANGUAGES.includes(key)) {
        unexpected.push(`publicResumes.${key}`);
      }
    }
  }

  for (const [section, shape] of Object.entries(EXPECTED_SECTION_SHAPES)) {
    const entries = payload[section];
    if (!Array.isArray(entries)) {
      continue;
    }

    entries.forEach((entry, index) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return;
      }

      const record = entry as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        if (!shape.fields.has(key)) {
          unexpected.push(`${section}[${index}].${key}`);
          continue;
        }

        const nestedAllowed = shape.nested[key];
        const nestedValue = record[key];
        if (
          nestedAllowed &&
          nestedValue &&
          typeof nestedValue === 'object' &&
          !Array.isArray(nestedValue)
        ) {
          for (const nestedKey of Object.keys(nestedValue as Record<string, unknown>)) {
            if (!nestedAllowed.has(nestedKey)) {
              unexpected.push(`${section}[${index}].${key}.${nestedKey}`);
            }
          }
        }
      }
    });
  }

  return unexpected;
}

describe('Committed public static payload & SEO privacy invariants', () => {
  it('enforces the strict field allowlist, visibility filters, and sorting guarantees on public/data/portfolio.json', () => {
    const portfolioPath = path.join(PUBLIC_DIR, 'data', 'portfolio.json');
    expect(fs.existsSync(portfolioPath)).toBe(true);

    const payload = JSON.parse(fs.readFileSync(portfolioPath, 'utf8'));

    expect(findUnexpectedPayloadFields(payload)).toEqual([]);

    expect(payload).not.toHaveProperty('_id');
    expect(payload).not.toHaveProperty('metadata');
    expect(payload).not.toHaveProperty('interests');
    expect(payload.contact).toBeDefined();
    expect(payload.contact).not.toHaveProperty('phone');
    expect(payload.contact).not.toHaveProperty('website');

    const websiteFilteredSections = [
      'experiences',
      'education',
      'projects',
      'volunteering',
      'achievements',
    ] as const;

    for (const section of websiteFilteredSections) {
      if (Array.isArray(payload[section])) {
        for (const item of payload[section]) {
          expect(item?.metadata?.showOnWebsite).toBe(true);
        }
      }
    }

    if (Array.isArray(payload.focusAreas)) {
      for (const area of payload.focusAreas) {
        expect(area?.metadata?.isActive).not.toBe(false);
      }
    }

    if (Array.isArray(payload.projects)) {
      expect(payload.projects.length).toBeLessThanOrEqual(MAX_WEBSITE_MAX_PROJECTS);

      for (let i = 1; i < payload.projects.length; i++) {
        const previousScore = payload.projects[i - 1]?.metadata?.priorityScore ?? 0;
        const currentScore = payload.projects[i]?.metadata?.priorityScore ?? 0;
        expect(previousScore).toBeGreaterThanOrEqual(currentScore);
      }
    }

    if (payload.publicResumes) {
      for (const [lang, url] of Object.entries(payload.publicResumes)) {
        expect(SUPPORTED_PUBLIC_RESUME_LANGUAGES).toContain(lang);
        expect(isValidHttpsUrl(url)).toBe(true);
      }
    }
  });

  it('detects any field outside the strict allowlist across top level, contact, metadata, timeline, and sections', () => {
    const badPayload = {
      _id: 'should-fail',
      name: 'Pedro',
      contact: { email: 'a@b.com', phone: '+33', extraContact: true },
      i18n_strings: { tagline: { en: 't' }, about: { en: 'a' }, secretBio: { en: 's' } },
      interests: [],
      skills: [{ _id: '1', name: { en: 'C++' }, category: 'hard_skill', proficiencyLevel: 5 }],
      experiences: [
        {
          _id: '1',
          timeline: { startDate: '2025-01', endDate: null, leakedDate: '2025-02' },
          metadata: { showOnWebsite: true, internalFlag: true },
        },
      ],
      volunteering: [
        {
          _id: '1',
          detailedDescription: { en: ['CV bullet'] },
          timeline: { startDate: '2025-01', endDate: null, leakedDate: '2025-02' },
          metadata: { showOnWebsite: true, internalFlag: true },
        },
      ],
      publicResumes: { de: 'https://example.com/de.pdf' },
    };

    expect(findUnexpectedPayloadFields(badPayload)).toEqual([
      '_id',
      'interests',
      'contact.phone',
      'contact.extraContact',
      'i18n_strings.secretBio',
      'publicResumes.de',
      'skills[0].proficiencyLevel',
      'experiences[0].timeline.leakedDate',
      'experiences[0].metadata.internalFlag',
      'volunteering[0].detailedDescription',
      'volunteering[0].timeline.leakedDate',
      'volunteering[0].metadata.internalFlag',
    ]);
  });

  it('keeps robots.txt PDF disallow rule and canonical sitemap intact', () => {
    const robots = fs.readFileSync(path.join(PUBLIC_DIR, 'robots.txt'), 'utf8');
    expect(robots).toContain('Disallow: /*.pdf$');
    expect(robots).toContain('Sitemap: https://pllima.com/sitemap.xml');
  });

  it('keeps JSON-LD Person schema valid and free of phone numbers in index.html', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    const jsonLdMatch = html.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/
    );
    expect(jsonLdMatch).not.toBeNull();

    const jsonLd = JSON.parse(jsonLdMatch![1]);
    expect(jsonLd['@type']).toBe('Person');
    expect(jsonLd.email).toBe('mailto:contact@pllima.com');
    expect(jsonLd).not.toHaveProperty('telephone');
  });

  it('references existing icon assets in public/site.webmanifest', () => {
    const manifestPath = path.join(PUBLIC_DIR, 'site.webmanifest');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThan(0);

    for (const icon of manifest.icons) {
      const relativeSrc = String(icon.src).replace(/^\//, '');
      expect(fs.existsSync(path.join(PUBLIC_DIR, relativeSrc))).toBe(true);
    }
  });
});
