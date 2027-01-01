import type { PublicPortfolio } from '@/types/database';
import { resolveContactLinks } from '@/utils/contact';

/**
 * Synchronizes the inline JSON-LD `Person` script in `document.head` with the
 * active portfolio payload so omitted optional contact fields (`linkedin`, `github`)
 * never leave broken or phantom `sameAs` links in structured data.
 */
export function syncPersonJsonLd(profile?: Pick<PublicPortfolio, 'name' | 'contact'> | null): void {
  if (typeof document === 'undefined' || !profile) {
    return;
  }

  const script = document.querySelector('script[type="application/ld+json"]');
  if (!script?.textContent) {
    return;
  }

  let parsed: Record<string, unknown>;
  try {
    const raw = JSON.parse(script.textContent);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return;
    }
    parsed = raw as Record<string, unknown>;
  } catch {
    return;
  }

  const { email, linkedinHref, githubHref } = resolveContactLinks(profile.contact);

  if (profile.name?.trim()) {
    parsed.name = profile.name.trim();
  }

  if (email) {
    parsed.email = `mailto:${email}`;
  } else {
    delete parsed.email;
  }

  const sameAs = [linkedinHref, githubHref].filter((href): href is string => href !== null);
  if (sameAs.length > 0) {
    parsed.sameAs = sameAs;
  } else {
    delete parsed.sameAs;
  }

  script.textContent = JSON.stringify(parsed, null, 2);
}
