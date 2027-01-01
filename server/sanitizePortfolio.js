/**
 * Sanitizes a MongoDB `professionals` document before public serialization
 * (both SSG `public/data/portfolio.json` and Express `GET /api/portfolio`).
 *
 * Guarantees:
 * - Pure function: returns a deep-cloned JSON-safe object without mutating `doc`.
 * - Strict allowlist: publishes only the fields rendered by the website UI, dropping
 *   `_id`, `contact.phone`, `contact.website`, top-level `metadata`, `interests`,
 *   CV-only subfields, and any unknown or future fields at every level.
 * - Filters `experiences`, `education`, `projects`, `volunteering`, and `achievements`
 *   to retain only entries with `metadata.showOnWebsite === true`.
 * - Filters `focusAreas` to retain only entries with `metadata.isActive !== false`.
 * - Preserves `publicResumes` with only supported language keys (`en`, `fr`, `pt-br`)
 *   and valid `https://` URLs.
 */

const SUPPORTED_PUBLIC_RESUME_LANGUAGES = Object.freeze(['en', 'fr', 'pt-br']);

const PUBLIC_FIELD_ALLOWLIST = Object.freeze({
  topLevel: Object.freeze([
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
  ]),
  contact: Object.freeze(['email', 'linkedin', 'github']),
  i18n_strings: Object.freeze(['tagline', 'about']),
  sections: Object.freeze({
    focusAreas: Object.freeze({
      fields: Object.freeze(['_id', 'icon', 'title', 'description', 'metadata']),
      nested: Object.freeze({
        metadata: Object.freeze(['displayOrder', 'isActive']),
      }),
      filter: (item) => item?.metadata?.isActive !== false,
    }),
    skills: Object.freeze({
      fields: Object.freeze(['_id', 'name', 'category']),
      nested: Object.freeze({}),
    }),
    languages: Object.freeze({
      fields: Object.freeze(['_id', 'language', 'level', 'metadata']),
      nested: Object.freeze({
        metadata: Object.freeze(['displayOrder']),
      }),
    }),
    experiences: Object.freeze({
      fields: Object.freeze([
        '_id',
        'title',
        'company',
        'companyUrl',
        'location',
        'timeline',
        'detailedDescription',
        'metadata',
      ]),
      nested: Object.freeze({
        timeline: Object.freeze(['startDate', 'endDate']),
        metadata: Object.freeze(['showOnWebsite']),
      }),
      filter: (item) => item?.metadata?.showOnWebsite === true,
    }),
    education: Object.freeze({
      fields: Object.freeze([
        '_id',
        'degree',
        'institution',
        'institutionUrl',
        'country',
        'timeline',
        'briefDescription',
        'metadata',
      ]),
      nested: Object.freeze({
        timeline: Object.freeze(['startDate', 'endDate', 'courseworkEndDate']),
        metadata: Object.freeze(['ongoing', 'showOnWebsite']),
      }),
      filter: (item) => item?.metadata?.showOnWebsite === true,
    }),
    projects: Object.freeze({
      fields: Object.freeze([
        '_id',
        'name',
        'url',
        'briefDescription',
        'techStackRefs',
        'metadata',
      ]),
      nested: Object.freeze({
        metadata: Object.freeze(['priorityScore', 'showOnWebsite']),
      }),
      filter: (item) => item?.metadata?.showOnWebsite === true,
    }),
    volunteering: Object.freeze({
      fields: Object.freeze([
        '_id',
        'roleTitle',
        'organization',
        'organizationUrl',
        'location',
        'timeline',
        'briefDescription',
        'metadata',
      ]),
      nested: Object.freeze({
        timeline: Object.freeze(['startDate', 'endDate']),
        metadata: Object.freeze(['showOnWebsite']),
      }),
      filter: (item) => item?.metadata?.showOnWebsite === true,
    }),
    achievements: Object.freeze({
      fields: Object.freeze(['_id', 'link', 'dateIssued', 'metadata']),
      nested: Object.freeze({
        metadata: Object.freeze(['displayTitle', 'linkText', 'showOnWebsite']),
      }),
      filter: (item) => item?.metadata?.showOnWebsite === true,
    }),
  }),
});

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function normalizeOptionalNonEmptyString(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function sanitizeContact(contact) {
  const sanitized = {};

  for (const key of PUBLIC_FIELD_ALLOWLIST.contact) {
    if (!hasOwn(contact, key)) {
      continue;
    }

    const normalized = normalizeOptionalNonEmptyString(contact[key]);
    if (normalized !== null) {
      sanitized[key] = normalized;
    }
  }

  return sanitized;
}

function sanitizeTimeline(timeline, allowedKeys) {
  const sanitized = {};

  for (const key of allowedKeys) {
    if (key === 'endDate') {
      if (hasOwn(timeline, 'endDate')) {
        sanitized.endDate = normalizeOptionalNonEmptyString(timeline.endDate);
      }
      continue;
    }

    if (key === 'courseworkEndDate') {
      if (hasOwn(timeline, 'courseworkEndDate')) {
        const normalized = normalizeOptionalNonEmptyString(timeline.courseworkEndDate);
        if (normalized !== null) {
          sanitized.courseworkEndDate = normalized;
        }
      }
      continue;
    }

    if (!hasOwn(timeline, key) || timeline[key] === undefined) {
      continue;
    }

    sanitized[key] = timeline[key];
  }

  return sanitized;
}

function pickAllowedFields(source, allowedKeys, nestedAllowlist = {}) {
  const result = {};

  for (const key of allowedKeys) {
    if (!hasOwn(source, key) || source[key] === undefined) {
      continue;
    }

    const nestedKeys = nestedAllowlist[key];
    if (nestedKeys) {
      if (isPlainObject(source[key])) {
        result[key] =
          key === 'timeline'
            ? sanitizeTimeline(source[key], nestedKeys)
            : pickAllowedFields(source[key], nestedKeys);
      }
    } else {
      result[key] = source[key];
    }
  }

  return result;
}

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
  if (!isPlainObject(publicResumes)) {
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
  const cloned = JSON.parse(JSON.stringify(doc));
  const sanitized = {};

  if (hasOwn(cloned, 'name') && cloned.name !== undefined) {
    sanitized.name = cloned.name;
  }

  if (isPlainObject(cloned.contact)) {
    sanitized.contact = sanitizeContact(cloned.contact);
  }

  if (hasOwn(cloned, 'location') && cloned.location !== undefined) {
    sanitized.location = cloned.location;
  }

  if (isPlainObject(cloned.i18n_strings)) {
    sanitized.i18n_strings = pickAllowedFields(
      cloned.i18n_strings,
      PUBLIC_FIELD_ALLOWLIST.i18n_strings
    );
  }

  for (const [sectionName, spec] of Object.entries(PUBLIC_FIELD_ALLOWLIST.sections)) {
    if (!Array.isArray(cloned[sectionName])) {
      continue;
    }

    const filtered = spec.filter
      ? cloned[sectionName].filter(spec.filter)
      : cloned[sectionName];

    sanitized[sectionName] = filtered
      .filter(isPlainObject)
      .map((item) => pickAllowedFields(item, spec.fields, spec.nested));
  }

  const rawPublicResumes = publicResumes !== undefined ? publicResumes : cloned.publicResumes;
  if (rawPublicResumes !== undefined) {
    sanitized.publicResumes = sanitizePublicResumes(rawPublicResumes);
  }

  return sanitized;
}

module.exports = {
  SUPPORTED_PUBLIC_RESUME_LANGUAGES,
  PUBLIC_FIELD_ALLOWLIST,
  isValidHttpsUrl,
  sanitizeContact,
  sanitizeTimeline,
  sanitizePublicResumes,
  sanitizePublicPortfolio,
};
