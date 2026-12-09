/**
 * Sanitizes a MongoDB `professionals` document before public serialization
 * (both SSG `public/data/portfolio.json` and Express `GET /api/portfolio`).
 *
 * Guarantees:
 * - Pure function: returns a deep-cloned JSON-safe object without mutating `doc`.
 * - Removes `contact.phone` so no phone number is ever shipped publicly.
 * - Filters website-scoped arrays to retain only entries with `metadata.showOnWebsite === true`.
 * - Filters `focusAreas` to retain only entries with `metadata.isActive !== false`.
 * - Eliminates hidden entries completely so none of their `_id` values or fields leak.
 * - Preserves `publicResumes` with only supported language keys (`en`, `fr`, `pt-br`)
 *   and valid `https://` URLs.
 */

const WEBSITE_FILTERED_ARRAYS = [
  'experiences',
  'education',
  'projects',
  'volunteering',
  'achievements',
  'interests',
];

const SUPPORTED_PUBLIC_RESUME_LANGUAGES = ['en', 'fr', 'pt-br'];

function isValidHttpsUrl(value) {
  if (typeof value !== 'string') {
    return false;
  }

  const trimmed = value.trim();
  if (!trimmed.startsWith('https://')) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function sanitizePublicResumes(publicResumes) {
  if (!publicResumes || typeof publicResumes !== 'object' || Array.isArray(publicResumes)) {
    return {};
  }

  const sanitized = {};
  for (const lang of SUPPORTED_PUBLIC_RESUME_LANGUAGES) {
    const candidate = publicResumes[lang];
    if (isValidHttpsUrl(candidate)) {
      sanitized[lang] = candidate.trim();
    }
  }

  return sanitized;
}

function sanitizePublicPortfolio(doc, publicResumes) {
  if (!doc || typeof doc !== 'object') {
    return doc;
  }

  // Deep-clone via JSON round-trip to avoid mutating the input document
  // and to normalize BSON types (e.g., ObjectId, Date) identically to wire output.
  const sanitized = JSON.parse(JSON.stringify(doc));

  if (sanitized.contact && typeof sanitized.contact === 'object') {
    delete sanitized.contact.phone;
  }

  for (const field of WEBSITE_FILTERED_ARRAYS) {
    if (Array.isArray(sanitized[field])) {
      sanitized[field] = sanitized[field].filter(
        (item) => item?.metadata?.showOnWebsite === true
      );
    }
  }

  if (Array.isArray(sanitized.focusAreas)) {
    sanitized.focusAreas = sanitized.focusAreas.filter(
      (item) => item?.metadata?.isActive !== false
    );
  }

  const rawPublicResumes = publicResumes !== undefined ? publicResumes : sanitized.publicResumes;
  if (rawPublicResumes !== undefined) {
    sanitized.publicResumes = sanitizePublicResumes(rawPublicResumes);
  }

  return sanitized;
}

module.exports = {
  SUPPORTED_PUBLIC_RESUME_LANGUAGES,
  isValidHttpsUrl,
  sanitizePublicResumes,
  sanitizePublicPortfolio,
};
