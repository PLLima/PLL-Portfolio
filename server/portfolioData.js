const mongoose = require('mongoose');
const {
  SUPPORTED_PUBLIC_RESUME_LANGUAGES,
  isValidHttpsUrl,
  sanitizePublicPortfolio,
} = require('./sanitizePortfolio');

const DB_NAME = 'portfolio';
const PUBLIC_RESUME_TEMPLATE = 'generalist_online_resume';
const LEGACY_PUBLIC_RESUME_ROLE = 'Generalist Online Resume';
const OBJECT_ID_HEX_REGEX = /^[a-fA-F0-9]{24}$/;
const DEFAULT_WEBSITE_MAX_PROJECTS = 6;
const MIN_WEBSITE_MAX_PROJECTS = 1;
const MAX_WEBSITE_MAX_PROJECTS = 50;

// Mongoose schemas with strict: false allow dynamic localized fields without rigid definitions.
const professionalSchema = new mongoose.Schema(
  { name: { type: String, required: true } },
  { strict: false, collection: 'professionals' }
);

const resumeSchema = new mongoose.Schema(
  {},
  { strict: false, collection: 'resumes' }
);

const Professional =
  mongoose.models.Professional || mongoose.model('Professional', professionalSchema);

const Resume =
  mongoose.models.Resume || mongoose.model('Resume', resumeSchema);

function normalizeResumeLanguage(language) {
  if (typeof language !== 'string') {
    return null;
  }

  const normalized = language.trim().toLowerCase().replace(/_/g, '-');
  if (normalized === 'en' || normalized.startsWith('en-')) {
    return 'en';
  }
  if (normalized === 'fr' || normalized.startsWith('fr-')) {
    return 'fr';
  }
  if (normalized === 'pt' || normalized === 'pt-br' || normalized.startsWith('pt-')) {
    return 'pt-br';
  }

  return null;
}

function isGeneralistOnlineResume(doc) {
  const metadata = doc?.metadata;
  if (!metadata || typeof metadata !== 'object') {
    return false;
  }

  return (
    metadata.templateUsed === PUBLIC_RESUME_TEMPLATE ||
    metadata.targetRole === LEGACY_PUBLIC_RESUME_ROLE
  );
}

function parseTimestamp(value) {
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isNaN(ms) ? -Infinity : ms;
  }

  if (typeof value === 'string' || typeof value === 'number') {
    const ms = new Date(value).getTime();
    return Number.isNaN(ms) ? -Infinity : ms;
  }

  return -Infinity;
}

function getDocumentOrderKey(doc) {
  const generatedAtMs = parseTimestamp(doc?.metadata?.generatedAt);
  let idMs = -Infinity;

  if (doc?._id && typeof doc._id.getTimestamp === 'function') {
    idMs = doc._id.getTimestamp().getTime();
  }

  const idStr = doc?._id ? String(doc._id) : '';
  return { generatedAtMs, idMs, idStr };
}

function isNewerDocument(candidate, currentBest) {
  if (!currentBest) {
    return true;
  }

  if (candidate.generatedAtMs !== currentBest.generatedAtMs) {
    return candidate.generatedAtMs > currentBest.generatedAtMs;
  }

  if (candidate.idMs !== currentBest.idMs) {
    return candidate.idMs > currentBest.idMs;
  }

  return candidate.idStr > currentBest.idStr;
}

function buildProfessionalIdCandidates(professionalId) {
  if (professionalId === null || professionalId === undefined) {
    return [];
  }

  const candidates = [];
  const asString = String(professionalId).trim();

  if (asString) {
    candidates.push(asString);
  }

  if (professionalId instanceof mongoose.Types.ObjectId) {
    candidates.push(professionalId);
  } else if (OBJECT_ID_HEX_REGEX.test(asString)) {
    const objectId = new mongoose.Types.ObjectId(asString);
    candidates.push(objectId);
    const normalizedHex = objectId.toString();
    if (normalizedHex !== asString) {
      candidates.push(normalizedHex);
    }
  }

  return candidates;
}

/**
 * Selects the newest valid HTTPS `generalist_online_resume` PDF URL per supported language.
 */
function extractPublicResumes(resumeDocs) {
  if (!Array.isArray(resumeDocs)) {
    return {};
  }

  const newestByLang = new Map();

  for (const doc of resumeDocs) {
    if (!isGeneralistOnlineResume(doc)) {
      continue;
    }

    const lang = normalizeResumeLanguage(doc?.metadata?.targetLanguage);
    if (!lang) {
      continue;
    }

    const pdfUrl = doc?.finalOutput?.pdfUrl;
    if (!isValidHttpsUrl(pdfUrl)) {
      continue;
    }

    const candidate = {
      ...getDocumentOrderKey(doc),
      pdfUrl: pdfUrl.trim(),
    };

    const currentBest = newestByLang.get(lang);
    if (isNewerDocument(candidate, currentBest)) {
      newestByLang.set(lang, candidate);
    }
  }

  const publicResumes = {};
  for (const lang of SUPPORTED_PUBLIC_RESUME_LANGUAGES) {
    const entry = newestByLang.get(lang);
    if (entry) {
      publicResumes[lang] = entry.pdfUrl;
    }
  }

  return publicResumes;
}

async function fetchPublicResumes(professionalId) {
  const candidates = buildProfessionalIdCandidates(professionalId);
  if (candidates.length === 0) {
    return {};
  }

  const resumeDocs = await Resume.find(
    {
      professionalId: { $in: candidates },
      $or: [
        { 'metadata.templateUsed': PUBLIC_RESUME_TEMPLATE },
        { 'metadata.targetRole': LEGACY_PUBLIC_RESUME_ROLE },
      ],
    },
    {
      _id: 1,
      'metadata.targetLanguage': 1,
      'metadata.generatedAt': 1,
      'metadata.templateUsed': 1,
      'metadata.targetRole': 1,
      'finalOutput.pdfUrl': 1,
    }
  ).lean();

  return extractPublicResumes(resumeDocs);
}

const UNREACHABLE_HTTP_STATUSES = new Set([401, 403, 404, 410]);
const RESUME_HEAD_TIMEOUT_MS = 5000;

/**
 * Verifies resolved `publicResumes` URLs with an HTTP HEAD request so dead or
 * access-restricted CDN URLs (e.g., 401/403/404/410) are omitted at build time,
 * allowing the frontend to fall back safely to `.env` URLs instead of shipping
 * broken links to production. Fails open on transient network/5xx errors.
 */
async function filterReachablePublicResumes(publicResumes, fetchImpl = globalThis.fetch) {
  if (!publicResumes || typeof publicResumes !== 'object' || typeof fetchImpl !== 'function') {
    return publicResumes || {};
  }

  const entries = Object.entries(publicResumes);
  if (entries.length === 0) {
    return {};
  }

  const checked = await Promise.all(
    entries.map(async ([lang, url]) => {
      try {
        const response = await fetchImpl(url, {
          method: 'HEAD',
          redirect: 'follow',
          signal: AbortSignal.timeout(RESUME_HEAD_TIMEOUT_MS),
        });

        if (UNREACHABLE_HTTP_STATUSES.has(response.status)) {
          console.warn(
            `WARNING: Skipping unreachable publicResume for "${lang}" (HTTP ${response.status}): ${url}`
          );
          return null;
        }

        return [lang, url];
      } catch (error) {
        console.warn(
          `WARNING: Could not verify publicResume for "${lang}" (${error?.message || error}); keeping URL: ${url}`
        );
        return [lang, url];
      }
    })
  );

  const reachable = {};
  for (const entry of checked) {
    if (entry) {
      reachable[entry[0]] = entry[1];
    }
  }

  return reachable;
}

/**
 * Resolves `professionals.metadata.websiteMaxProjects`.
 * Accepts only integers in [1, 50]; falls back to 6 when missing or invalid.
 */
function resolveWebsiteMaxProjects(value) {
  if (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_WEBSITE_MAX_PROJECTS &&
    value <= MAX_WEBSITE_MAX_PROJECTS
  ) {
    return value;
  }

  return DEFAULT_WEBSITE_MAX_PROJECTS;
}

/**
 * Validates and normalizes `PROFESSIONAL_ID` (24-character hexadecimal MongoDB ObjectId).
 * Throws a descriptive error if missing or malformed so both SSG builds and Express dev
 * fail fast without falling back to a hardcoded name.
 */
function resolveProfessionalId(rawId = process.env.PROFESSIONAL_ID) {
  if (rawId === undefined || rawId === null || (typeof rawId === 'string' && rawId.trim() === '')) {
    const error = new Error(
      'PROFESSIONAL_ID is not set. Provide a 24-character hexadecimal MongoDB ObjectId in .env or .env.local.'
    );
    error.code = 'MISSING_PROFESSIONAL_ID';
    throw error;
  }

  const normalized = typeof rawId === 'string' ? rawId.trim() : '';
  if (!OBJECT_ID_HEX_REGEX.test(normalized)) {
    const error = new Error(
      `PROFESSIONAL_ID must be a 24-character hexadecimal string (received "${String(rawId)}").`
    );
    error.code = 'INVALID_PROFESSIONAL_ID';
    throw error;
  }

  return normalized;
}

async function fetchSanitizedPortfolio(options = {}) {
  const { verifyResumeUrls = false, professionalId = process.env.PROFESSIONAL_ID } = options;

  const normalizedId = resolveProfessionalId(professionalId);
  const profile = await Professional.findOne({
    _id: new mongoose.Types.ObjectId(normalizedId),
  }).lean();

  if (!profile) {
    const error = new Error(
      `No professional profile found for PROFESSIONAL_ID "${normalizedId}".`
    );
    error.code = 'PROFILE_NOT_FOUND';
    throw error;
  }

  let publicResumes = await fetchPublicResumes(profile._id);
  if (verifyResumeUrls) {
    publicResumes = await filterReachablePublicResumes(publicResumes);
  }

  const sanitizedProfile = sanitizePublicPortfolio(profile, publicResumes);

  if (Array.isArray(sanitizedProfile.projects)) {
    const maxProjects = resolveWebsiteMaxProjects(profile.metadata?.websiteMaxProjects);
    sanitizedProfile.projects = sanitizedProfile.projects
      .sort(
        (a, b) => (b?.metadata?.priorityScore ?? 0) - (a?.metadata?.priorityScore ?? 0)
      )
      .slice(0, maxProjects);
  }

  return sanitizedProfile;
}

module.exports = {
  DB_NAME,
  PUBLIC_RESUME_TEMPLATE,
  LEGACY_PUBLIC_RESUME_ROLE,
  DEFAULT_WEBSITE_MAX_PROJECTS,
  MIN_WEBSITE_MAX_PROJECTS,
  MAX_WEBSITE_MAX_PROJECTS,
  Professional,
  Resume,
  normalizeResumeLanguage,
  isGeneralistOnlineResume,
  buildProfessionalIdCandidates,
  extractPublicResumes,
  filterReachablePublicResumes,
  fetchPublicResumes,
  resolveWebsiteMaxProjects,
  resolveProfessionalId,
  fetchSanitizedPortfolio,
};
