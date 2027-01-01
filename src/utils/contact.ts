import type { PublicContact } from '@/types/database';

/**
 * Normalizes an optional string field from MongoDB/legacy snapshots:
 * missing keys, `null`, `undefined`, non-strings, and whitespace-only strings
 * all resolve identically to `null`.
 */
export function normalizeOptionalString(value?: string | null): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Builds a safe external `https://` or `http://` URL from a raw profile handle/URL.
 * Rejects blank inputs and non-HTTP schemes (e.g., `javascript:`, `data:`) and never
 * emits empty/broken URLs like `"https://"`.
 */
export function buildExternalHref(raw?: string | null): string | null {
  const normalized = normalizeOptionalString(raw);
  if (!normalized) {
    return null;
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(normalized);
  const candidate = hasScheme ? normalized : `https://${normalized}`;

  try {
    const parsed = new URL(candidate);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !parsed.hostname) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export interface ResolvedContactLinks {
  email: string | null;
  linkedinHref: string | null;
  githubHref: string | null;
}

export function resolveContactLinks(contact?: PublicContact | null): ResolvedContactLinks {
  return {
    email: normalizeOptionalString(contact?.email),
    linkedinHref: buildExternalHref(contact?.linkedin),
    githubHref: buildExternalHref(contact?.github),
  };
}
