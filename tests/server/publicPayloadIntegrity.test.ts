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
const { resolveWebsiteMaxProjects } = require('../../server/portfolioData.js');

const ROOT_DIR = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

describe('Committed public static payload & SEO privacy invariants', () => {
  it('enforces privacy and sorting guarantees on public/data/portfolio.json', () => {
    const portfolioPath = path.join(PUBLIC_DIR, 'data', 'portfolio.json');
    expect(fs.existsSync(portfolioPath)).toBe(true);

    const payload = JSON.parse(fs.readFileSync(portfolioPath, 'utf8'));

    expect(payload.contact).toBeDefined();
    expect(payload.contact).not.toHaveProperty('phone');

    const websiteFilteredSections = [
      'experiences',
      'education',
      'projects',
      'volunteering',
      'achievements',
      'interests',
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
      const maxProjects = resolveWebsiteMaxProjects(payload.metadata?.websiteMaxProjects);
      expect(payload.projects.length).toBeLessThanOrEqual(maxProjects);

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
