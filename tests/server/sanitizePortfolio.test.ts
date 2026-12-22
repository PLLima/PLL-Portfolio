// @vitest-environment node
import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const {
  SUPPORTED_PUBLIC_RESUME_LANGUAGES,
  isValidHttpsUrl,
  sanitizePublicResumes,
  sanitizePublicPortfolio,
} = require('../../server/sanitizePortfolio.js');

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
  const buildFixture = () => ({
    _id: '6a997dee4142bcbd49a90bc4',
    name: 'Pedro Lubaszewski Lima',
    contact: {
      email: 'contact@pllima.com',
      phone: '+33 6 00 00 00 00',
      website: 'pllima.com',
      linkedin: 'linkedin.com/in/pedro-lubaszewski',
      github: 'github.com/PLLima',
    },
    focusAreas: [
      { _id: 'fa-1', metadata: { isActive: true } },
      { _id: 'fa-2', metadata: { isActive: false } },
      { _id: 'fa-3', metadata: {} },
    ],
    experiences: [
      { _id: 'exp-1', metadata: { showOnWebsite: true } },
      { _id: 'exp-2', metadata: { showOnWebsite: false } },
      { _id: 'exp-3', metadata: {} },
    ],
    education: [
      { _id: 'edu-1', metadata: { showOnWebsite: true } },
      { _id: 'edu-2', metadata: { showOnWebsite: false } },
    ],
    projects: [
      { _id: 'proj-1', metadata: { showOnWebsite: true, priorityScore: 9 } },
      { _id: 'proj-2', metadata: { showOnWebsite: false, priorityScore: 10 } },
    ],
    volunteering: [
      { _id: 'vol-1', metadata: { showOnWebsite: true } },
      { _id: 'vol-2', metadata: { showOnWebsite: false } },
    ],
    achievements: [
      { _id: 'ach-1', metadata: { showOnWebsite: true } },
      { _id: 'ach-2', metadata: { showOnWebsite: false } },
    ],
    interests: [
      { _id: 'int-1', metadata: { showOnWebsite: true } },
      { _id: 'int-2', metadata: { showOnWebsite: false } },
    ],
  });

  it('strips contact.phone and filters hidden or inactive records without mutating the source document', () => {
    const original = buildFixture();
    const snapshotBefore = JSON.stringify(original);

    const sanitized = sanitizePublicPortfolio(original, {
      en: 'https://cdn.example.com/en.pdf',
      fr: 'http://invalid.example.com/fr.pdf',
      'pt-br': 'https://cdn.example.com/pt.pdf',
      es: 'https://cdn.example.com/es.pdf',
    });

    expect(JSON.stringify(original)).toBe(snapshotBefore);
    expect(sanitized.contact).not.toHaveProperty('phone');
    expect(sanitized.contact.email).toBe('contact@pllima.com');

    expect(sanitized.focusAreas.map((item: { _id: string }) => item._id)).toEqual(['fa-1', 'fa-3']);
    expect(sanitized.experiences.map((item: { _id: string }) => item._id)).toEqual(['exp-1']);
    expect(sanitized.education.map((item: { _id: string }) => item._id)).toEqual(['edu-1']);
    expect(sanitized.projects.map((item: { _id: string }) => item._id)).toEqual(['proj-1']);
    expect(sanitized.volunteering.map((item: { _id: string }) => item._id)).toEqual(['vol-1']);
    expect(sanitized.achievements.map((item: { _id: string }) => item._id)).toEqual(['ach-1']);
    expect(sanitized.interests.map((item: { _id: string }) => item._id)).toEqual(['int-1']);

    expect(sanitized.publicResumes).toEqual({
      en: 'https://cdn.example.com/en.pdf',
      'pt-br': 'https://cdn.example.com/pt.pdf',
    });
  });

  it('sanitizes embedded publicResumes when no second argument is supplied', () => {
    const doc = {
      ...buildFixture(),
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
    const sanitized = sanitizePublicPortfolio(buildFixture());
    expect(sanitized).not.toHaveProperty('publicResumes');
  });

  it('returns nullish or primitive inputs unchanged', () => {
    expect(sanitizePublicPortfolio(null)).toBeNull();
    expect(sanitizePublicPortfolio(undefined)).toBeUndefined();
  });
});
