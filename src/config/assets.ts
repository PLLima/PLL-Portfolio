import type { LanguageCode } from '@/types/database';

export type SupportedResumeLanguage = 'en' | 'fr' | 'pt-br';
export type PublicResumesMap = Partial<Record<LanguageCode, string>>;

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

function isValidHttpsUrl(url?: string): url is string {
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

/**
 * Resolves the active localized resume URL, preferring MongoDB-sourced `publicResumes`
 * and falling back to `.env` (`VITE_RESUME_*_URL`) values when absent.
 */
export function resolveResumeUrl(
  lang?: string,
  publicResumes?: PublicResumesMap
): string {
  const normalizedLang = normalizeResumeLanguage(lang);

  if (publicResumes) {
    const candidate =
      normalizedLang === 'pt-br'
        ? publicResumes['pt-br'] ?? publicResumes['pt-BR'] ?? publicResumes['pt']
        : publicResumes[normalizedLang];

    if (isValidHttpsUrl(candidate)) {
      return candidate.trim();
    }
  }

  return FALLBACK_RESUME_URLS[normalizedLang];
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

/**
 * Fetches the localized resume PDF as an `application/pdf` Blob, preferring the
 * MongoDB-sourced `publicResumes` URL and automatically retrying the `.env`
 * fallback URL if the primary URL fails (e.g., HTTP 404 or non-PDF payload).
 */
export async function fetchResumePdfWithFallback(
  lang?: string,
  publicResumes?: PublicResumesMap
): Promise<{ blob: Blob; url: string }> {
  const primaryUrl = resolveResumeUrl(lang, publicResumes);
  const fallbackUrl = getFallbackResumeUrl(lang);

  try {
    const blob = await fetchResumePdfBlob(primaryUrl);
    return { blob, url: primaryUrl };
  } catch (primaryError) {
    if (fallbackUrl && fallbackUrl !== primaryUrl) {
      console.warn(
        `Primary resume URL failed (${primaryUrl}); retrying fallback URL (${fallbackUrl}).`,
        primaryError
      );
      const blob = await fetchResumePdfBlob(fallbackUrl);
      return { blob, url: fallbackUrl };
    }
    throw primaryError;
  }
}
