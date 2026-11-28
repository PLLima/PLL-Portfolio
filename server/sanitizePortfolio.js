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
 */

const WEBSITE_FILTERED_ARRAYS = [
  'experiences',
  'education',
  'projects',
  'volunteering',
  'achievements',
  'interests',
];

function sanitizePublicPortfolio(doc) {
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

  return sanitized;
}

module.exports = {
  sanitizePublicPortfolio,
};
