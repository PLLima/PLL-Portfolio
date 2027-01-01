import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildExternalHref,
  normalizeOptionalString,
  resolveContactLinks,
} from '@/utils/contact';
import { syncPersonJsonLd } from '@/utils/jsonLd';

describe('contact URL helpers', () => {
  it('normalizes missing, null, non-string, and whitespace-only values to null', () => {
    expect(normalizeOptionalString(undefined)).toBeNull();
    expect(normalizeOptionalString(null)).toBeNull();
    expect(normalizeOptionalString('')).toBeNull();
    expect(normalizeOptionalString('   \t\n  ')).toBeNull();
    expect(normalizeOptionalString(123 as unknown as string)).toBeNull();
    expect(normalizeOptionalString('  contact@pllima.com  ')).toBe('contact@pllima.com');
  });

  it('builds valid external HTTP(S) URLs and rejects empty or dangerous schemes', () => {
    expect(buildExternalHref(undefined)).toBeNull();
    expect(buildExternalHref(null)).toBeNull();
    expect(buildExternalHref('')).toBeNull();
    expect(buildExternalHref('   ')).toBeNull();
    expect(buildExternalHref('linkedin.com/in/pedro-lubaszewski')).toBe(
      'https://linkedin.com/in/pedro-lubaszewski'
    );
    expect(buildExternalHref('https://github.com/PLLima')).toBe('https://github.com/PLLima');
    expect(buildExternalHref('http://example.com/path')).toBe('http://example.com/path');
    expect(buildExternalHref('javascript:alert(1)')).toBeNull();
    expect(buildExternalHref('data:text/html,hi')).toBeNull();
    expect(buildExternalHref('https://')).toBeNull();
    expect(buildExternalHref('not a valid host/path')).toBeNull();
  });

  it('resolves minimal email-only and full contact maps safely', () => {
    expect(resolveContactLinks(undefined)).toEqual({
      email: null,
      linkedinHref: null,
      githubHref: null,
    });

    expect(
      resolveContactLinks({
        email: 'contact@pllima.com',
      })
    ).toEqual({
      email: 'contact@pllima.com',
      linkedinHref: null,
      githubHref: null,
    });

    expect(
      resolveContactLinks({
        email: '  contact@pllima.com ',
        linkedin: 'linkedin.com/in/pedro-lubaszewski',
        github: 'https://github.com/PLLima',
      })
    ).toEqual({
      email: 'contact@pllima.com',
      linkedinHref: 'https://linkedin.com/in/pedro-lubaszewski',
      githubHref: 'https://github.com/PLLima',
    });
  });
});

describe('syncPersonJsonLd', () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "Person",
          "name": "Initial Name",
          "email": "mailto:initial@example.com",
          "sameAs": ["https://linkedin.com/in/old", "https://github.com/old"]
        }
      </script>
    `;
  });

  it('updates name, email, and sameAs when social links are present', () => {
    syncPersonJsonLd({
      name: '  Pedro Lubaszewski Lima  ',
      contact: {
        email: 'contact@pllima.com',
        linkedin: 'linkedin.com/in/pedro-lubaszewski',
        github: 'github.com/PLLima',
      },
    });

    const parsed = JSON.parse(
      document.querySelector('script[type="application/ld+json"]')!.textContent!
    );
    expect(parsed.name).toBe('Pedro Lubaszewski Lima');
    expect(parsed.email).toBe('mailto:contact@pllima.com');
    expect(parsed.sameAs).toEqual([
      'https://linkedin.com/in/pedro-lubaszewski',
      'https://github.com/PLLima',
    ]);
  });

  it('deletes sameAs and email cleanly when omitted or blank', () => {
    syncPersonJsonLd({
      name: 'Minimal Person',
      contact: {
        email: '   ',
        linkedin: null,
        github: '',
      },
    });

    const parsed = JSON.parse(
      document.querySelector('script[type="application/ld+json"]')!.textContent!
    );
    expect(parsed.name).toBe('Minimal Person');
    expect(parsed).not.toHaveProperty('email');
    expect(parsed).not.toHaveProperty('sameAs');
  });

  it('safely no-ops when profile, script tag, or JSON payload is missing or invalid', () => {
    syncPersonJsonLd(null);

    document.head.innerHTML = '<script type="application/ld+json">{broken json</script>';
    expect(() =>
      syncPersonJsonLd({ name: 'Test', contact: { email: 'a@b.com' } })
    ).not.toThrow();

    document.head.innerHTML = '<script type="application/ld+json">["not-an-object"]</script>';
    expect(() =>
      syncPersonJsonLd({ name: 'Test', contact: { email: 'a@b.com' } })
    ).not.toThrow();

    document.head.innerHTML = '';
    expect(() =>
      syncPersonJsonLd({ name: 'Test', contact: { email: 'a@b.com' } })
    ).not.toThrow();
  });
});
