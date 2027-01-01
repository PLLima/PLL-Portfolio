import type { LanguageCode } from '@/types/database';

export type SupportedResumeLanguage = 'en' | 'fr' | 'pt-br';
export type PublicResumesMap = Partial<Record<LanguageCode, string>>;

export const PROFILE_PHOTO_WIDTHS = [480, 864, 1296] as const;

const CLOUDINARY_IMAGE_UPLOAD_SEGMENT = '/image/upload/';

/**
 * Inserts Cloudinary responsive sizing parameters (`c_limit,w_<width>,q_auto,f_auto`)
 * after `/image/upload/` on Cloudinary image URLs, returning non-Cloudinary URLs unchanged.
 */
export function buildCloudinaryImageUrl(url: string, width: number): string {
  if (
    typeof url !== 'string' ||
    !Number.isInteger(width) ||
    width <= 0 ||
    !url.includes(CLOUDINARY_IMAGE_UPLOAD_SEGMENT)
  ) {
    return url;
  }

  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'res.cloudinary.com') {
      return url;
    }
  } catch {
    return url;
  }

  const markerIndex = url.indexOf(CLOUDINARY_IMAGE_UPLOAD_SEGMENT);
  const insertAt = markerIndex + CLOUDINARY_IMAGE_UPLOAD_SEGMENT.length;
  return `${url.slice(0, insertAt)}c_limit,w_${width},q_auto,f_auto/${url.slice(insertAt)}`;
}

/**
 * Builds a responsive `srcSet` string for Cloudinary image URLs; returns `undefined`
 * for non-Cloudinary URLs so callers fall back cleanly to `src`.
 */
export function buildCloudinaryImageSrcSet(
  url: string,
  widths: readonly number[] = PROFILE_PHOTO_WIDTHS
): string | undefined {
  const entries = widths
    .filter((w) => Number.isInteger(w) && w > 0)
    .map((w) => {
      const sized = buildCloudinaryImageUrl(url, w);
      return sized !== url ? `${sized} ${w}w` : null;
    })
    .filter((entry): entry is string => entry !== null);

  return entries.length > 0 ? entries.join(', ') : undefined;
}

export const assets = {
  images: {
    profilePhoto: import.meta.env.VITE_PROFILE_PHOTO_URL || '/images/profile-photo.jpg',
    ogImage: import.meta.env.VITE_OG_IMAGE_URL || '/og-image.jpg',
  },
  resumes: {
    en: import.meta.env.VITE_RESUME_EN_URL || '/Resume_EN.pdf',
    pt: import.meta.env.VITE_RESUME_PT_BR_URL || '/Curriculo_PT-BR.pdf',
    fr: import.meta.env.VITE_RESUME_FR_URL || '/CV_FR.pdf',
  },
};

const FALLBACK_RESUME_URLS: Record<SupportedResumeLanguage, string> = {
  en: assets.resumes.en,
  fr: assets.resumes.fr,
  'pt-br': assets.resumes.pt,
};

const RESUME_BASE_FILENAMES: Record<SupportedResumeLanguage, string> = {
  en: 'Resume_EN',
  fr: 'CV_FR',
  'pt-br': 'Curriculo_PT-BR',
};

const PDF_MAGIC_PREFIX = '%PDF-';
const PORTFOLIO_DATA_URL = '/data/portfolio.json';
const RESUME_ERROR_AUTO_DISMISS_MS = 8000;
const DEFAULT_RESUME_ERROR_MESSAGE =
  'The resume could not be downloaded. Please try again later.';

type ResumeErrorListener = () => void;

const resumeErrorListeners = new Set<ResumeErrorListener>();
let currentResumeError: string | null = null;
let resumeErrorDismissTimer: ReturnType<typeof setTimeout> | null = null;

function emitResumeErrorChange(): void {
  resumeErrorListeners.forEach((listener) => listener());
}

export function clearResumeError(): void {
  if (resumeErrorDismissTimer !== null) {
    clearTimeout(resumeErrorDismissTimer);
    resumeErrorDismissTimer = null;
  }

  if (currentResumeError !== null) {
    currentResumeError = null;
    emitResumeErrorChange();
  }
}

export function showResumeError(message: string): void {
  if (resumeErrorDismissTimer !== null) {
    clearTimeout(resumeErrorDismissTimer);
    resumeErrorDismissTimer = null;
  }

  currentResumeError = message;
  emitResumeErrorChange();

  if (typeof window !== 'undefined') {
    resumeErrorDismissTimer = setTimeout(() => {
      resumeErrorDismissTimer = null;
      if (currentResumeError !== null) {
        currentResumeError = null;
        emitResumeErrorChange();
      }
    }, RESUME_ERROR_AUTO_DISMISS_MS);
  }
}

export function subscribeResumeError(listener: ResumeErrorListener): () => void {
  resumeErrorListeners.add(listener);
  return () => {
    resumeErrorListeners.delete(listener);
  };
}

export function getResumeErrorSnapshot(): string | null {
  return currentResumeError;
}

export function normalizeResumeLanguage(lang?: string): SupportedResumeLanguage {
  if (!lang) {
    return 'en';
  }

  const normalized = lang.trim().toLowerCase().replace(/_/g, '-');
  if (normalized === 'fr' || normalized.startsWith('fr-')) {
    return 'fr';
  }
  if (normalized === 'pt' || normalized === 'pt-br' || normalized.startsWith('pt-')) {
    return 'pt-br';
  }
  return 'en';
}

export function isValidHttpsUrl(url?: string): url is string {
  if (typeof url !== 'string') {
    return false;
  }

  const trimmed = url.trim();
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

function resolvePublicResumeUrl(
  lang?: string,
  publicResumes?: PublicResumesMap
): string | undefined {
  if (!publicResumes) {
    return undefined;
  }

  const normalizedLang = normalizeResumeLanguage(lang);
  const candidate =
    normalizedLang === 'pt-br'
      ? publicResumes['pt-br'] ?? publicResumes['pt-BR'] ?? publicResumes['pt']
      : publicResumes[normalizedLang];

  return isValidHttpsUrl(candidate) ? candidate.trim() : undefined;
}

/**
 * Resolves the active localized resume URL, preferring MongoDB-sourced `publicResumes`
 * (including versioned Cloudinary `/v<number>/` paths) and falling back to `.env`
 * (`VITE_RESUME_*_URL`) values when absent.
 */
export function resolveResumeUrl(
  lang?: string,
  publicResumes?: PublicResumesMap
): string {
  return (
    resolvePublicResumeUrl(lang, publicResumes) ??
    FALLBACK_RESUME_URLS[normalizeResumeLanguage(lang)]
  );
}

export function getFallbackResumeUrl(lang?: string): string {
  return FALLBACK_RESUME_URLS[normalizeResumeLanguage(lang)];
}

export function getResumeBaseFilename(lang?: string): string {
  return RESUME_BASE_FILENAMES[normalizeResumeLanguage(lang)];
}

function hasPdfSignature(buffer: ArrayBuffer): boolean {
  const headerBytes = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 1024));
  let header = '';
  for (let i = 0; i < headerBytes.length; i++) {
    header += String.fromCharCode(headerBytes[i]);
  }
  return header.includes(PDF_MAGIC_PREFIX);
}

/**
 * Fetches a resume PDF as a Blob with an explicit `application/pdf` MIME type.
 * Normalizing the MIME type ensures Cloudinary `resource_type="raw"` URLs
 * (`/raw/upload/...pdf`), which may be served as `application/octet-stream`,
 * render cleanly inside an iframe for `Ctrl+P` printing and download reliably.
 */
export async function fetchResumePdfBlob(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch resume PDF (HTTP ${response.status})`);
  }

  const buffer = await response.arrayBuffer();
  if (!hasPdfSignature(buffer)) {
    throw new Error('Fetched resume resource is not a valid PDF document');
  }

  return new Blob([buffer], { type: 'application/pdf' });
}

async function fetchFreshPublicResumes(): Promise<PublicResumesMap | undefined> {
  try {
    const response = await fetch(PORTFOLIO_DATA_URL, { cache: 'no-store' });
    if (!response.ok) {
      return undefined;
    }

    const payload = (await response.json()) as { publicResumes?: unknown };
    if (
      payload &&
      typeof payload === 'object' &&
      payload.publicResumes &&
      typeof payload.publicResumes === 'object' &&
      !Array.isArray(payload.publicResumes)
    ) {
      return payload.publicResumes as PublicResumesMap;
    }
  } catch (error) {
    console.warn('Failed to refresh portfolio resume links:', error);
  }

  return undefined;
}

/**
 * Fetches the localized resume PDF as an `application/pdf` Blob:
 * 1. Tries the currently resolved URL (`publicResumes` or `.env` fallback).
 * 2. On failure, re-fetches `/data/portfolio.json` with `cache: 'no-store'` and
 *    retries its `publicResumes` URL if it differs from URLs already attempted.
 * 3. Falls back to the fixed `.env` URL if it has not yet been attempted.
 */
export async function fetchResumePdfWithFallback(
  lang?: string,
  publicResumes?: PublicResumesMap
): Promise<{ blob: Blob; url: string }> {
  const primaryUrl = resolveResumeUrl(lang, publicResumes);
  const triedUrls = new Set<string>([primaryUrl]);
  let lastError: unknown;

  try {
    const blob = await fetchResumePdfBlob(primaryUrl);
    return { blob, url: primaryUrl };
  } catch (primaryError) {
    lastError = primaryError;
  }

  const freshPublicResumes = await fetchFreshPublicResumes();
  const freshUrl = resolvePublicResumeUrl(lang, freshPublicResumes);

  if (freshUrl && !triedUrls.has(freshUrl)) {
    triedUrls.add(freshUrl);
    console.warn(
      `Primary resume URL failed (${primaryUrl}); retrying refreshed URL (${freshUrl}).`,
      lastError
    );
    try {
      const blob = await fetchResumePdfBlob(freshUrl);
      return { blob, url: freshUrl };
    } catch (freshError) {
      lastError = freshError;
    }
  }

  const fallbackUrl = getFallbackResumeUrl(lang);
  if (fallbackUrl && !triedUrls.has(fallbackUrl)) {
    triedUrls.add(fallbackUrl);
    console.warn(
      `Resume URL failed; retrying fallback URL (${fallbackUrl}).`,
      lastError
    );
    const blob = await fetchResumePdfBlob(fallbackUrl);
    return { blob, url: fallbackUrl };
  }

  throw lastError;
}

/**
 * Shared resume download loader used by both the Hero download button and Ctrl+P printing.
 * Runs the full retry sequence (primary -> fresh `/data/portfolio.json` -> `.env` fallback)
 * and displays an accessible `role="alert"` error message without opening any failed link.
 */
export async function loadResumePdf(
  lang?: string,
  publicResumes?: PublicResumesMap,
  errorMessage: string = DEFAULT_RESUME_ERROR_MESSAGE
): Promise<{ blob: Blob; url: string } | null> {
  clearResumeError();

  try {
    return await fetchResumePdfWithFallback(lang, publicResumes);
  } catch (error) {
    console.error('Failed to download resume PDF:', error);
    showResumeError(errorMessage);
    return null;
  }
}
