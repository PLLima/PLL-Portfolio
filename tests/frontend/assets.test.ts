import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PROFILE_PHOTO_WIDTHS,
  buildCloudinaryImageSrcSet,
  buildCloudinaryImageUrl,
  clearResumeError,
  fetchResumePdfBlob,
  fetchResumePdfWithFallback,
  getFallbackResumeUrl,
  getResumeBaseFilename,
  getResumeErrorSnapshot,
  isValidHttpsUrl,
  loadResumePdf,
  normalizeResumeLanguage,
  resolveResumeUrl,
  showResumeError,
} from '@/config/assets';

function encodeBytes(text: string): ArrayBuffer {
  return new TextEncoder().encode(text).buffer;
}

function pdfResponse(content = '%PDF-1.7\n1 0 obj\n<<>>\nendobj'): Response {
  return {
    ok: true,
    status: 200,
    arrayBuffer: async () => encodeBytes(content),
  } as Response;
}

function errorResponse(status = 404, body = 'Not Found'): Response {
  return {
    ok: false,
    status,
    arrayBuffer: async () => encodeBytes(body),
  } as Response;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

afterEach(() => {
  clearResumeError();
  vi.useRealTimers();
});

describe('normalizeResumeLanguage (frontend)', () => {
  it('maps supported language variants and defaults unknown values to en', () => {
    expect(normalizeResumeLanguage(undefined)).toBe('en');
    expect(normalizeResumeLanguage('')).toBe('en');
    expect(normalizeResumeLanguage('en-US')).toBe('en');
    expect(normalizeResumeLanguage('fr')).toBe('fr');
    expect(normalizeResumeLanguage('fr-CA')).toBe('fr');
    expect(normalizeResumeLanguage('pt')).toBe('pt-br');
    expect(normalizeResumeLanguage('pt-BR')).toBe('pt-br');
    expect(normalizeResumeLanguage('pt_BR')).toBe('pt-br');
    expect(normalizeResumeLanguage('de-DE')).toBe('en');
  });
});

describe('isValidHttpsUrl, resolveResumeUrl & getResumeBaseFilename', () => {
  it('accepts HTTPS URLs including Cloudinary /v<number>/ version segments and rejects invalid ones', () => {
    expect(
      isValidHttpsUrl(
        'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427124/portfolio/resumes/en/generalist-online-resume_en_resume.pdf'
      )
    ).toBe(true);
    expect(
      isValidHttpsUrl(
        '  https://res.cloudinary.com/xyq78jfk/raw/upload/portfolio/resumes/fr/generalist-online-resume_fr_resume.pdf  '
      )
    ).toBe(true);

    expect(
      isValidHttpsUrl(
        'http://res.cloudinary.com/xyq78jfk/raw/upload/v1766427124/portfolio/resumes/en/generalist-online-resume_en_resume.pdf'
      )
    ).toBe(false);
    expect(isValidHttpsUrl('https://')).toBe(false);
    expect(isValidHttpsUrl('not-a-url')).toBe(false);
    expect(isValidHttpsUrl('')).toBe(false);
    expect(isValidHttpsUrl(undefined)).toBe(false);
  });

  it('prefers valid HTTPS MongoDB publicResumes (including /v<number>/ segments) over fallback URLs', () => {
    const publicResumes = {
      en: '  https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427124/portfolio/resumes/en/generalist-online-resume_en_resume.pdf  ',
      fr: 'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427130/portfolio/resumes/fr/generalist-online-resume_fr_resume.pdf',
      'pt-br':
        'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427139/portfolio/resumes/pt-br/generalist-online-resume_pt-br_resume.pdf',
    };

    expect(resolveResumeUrl('en', publicResumes)).toBe(
      'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427124/portfolio/resumes/en/generalist-online-resume_en_resume.pdf'
    );
    expect(resolveResumeUrl('fr-FR', publicResumes)).toBe(
      'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427130/portfolio/resumes/fr/generalist-online-resume_fr_resume.pdf'
    );
    expect(resolveResumeUrl('pt', publicResumes)).toBe(
      'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427139/portfolio/resumes/pt-br/generalist-online-resume_pt-br_resume.pdf'
    );
  });

  it('supports pt-BR and pt aliases in publicResumes and falls back when URL is invalid', () => {
    expect(
      resolveResumeUrl('pt', {
        'pt-BR':
          'https://res.cloudinary.com/demo/raw/upload/v42/portfolio/resumes/pt-br/generalist-online-resume_pt-br_resume.pdf',
      })
    ).toBe(
      'https://res.cloudinary.com/demo/raw/upload/v42/portfolio/resumes/pt-br/generalist-online-resume_pt-br_resume.pdf'
    );

    expect(
      resolveResumeUrl('pt-br', { pt: 'https://cdn.example.com/pt-short.pdf' })
    ).toBe('https://cdn.example.com/pt-short.pdf');

    expect(
      resolveResumeUrl('en', { en: 'http://insecure.example.com/en.pdf' })
    ).toBe(getFallbackResumeUrl('en'));

    expect(resolveResumeUrl('fr', {})).toBe(getFallbackResumeUrl('fr'));
  });

  it('returns localized base filenames', () => {
    expect(getResumeBaseFilename('en')).toBe('Resume_EN');
    expect(getResumeBaseFilename('fr-FR')).toBe('CV_FR');
    expect(getResumeBaseFilename('pt')).toBe('Curriculo_PT-BR');
  });
});

describe('fetchResumePdfBlob, fetchResumePdfWithFallback & loadResumePdf', () => {
  it('wraps valid PDF bytes in an explicit application/pdf Blob regardless of server Content-Type', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(pdfResponse());

    const blob = await fetchResumePdfBlob('https://res.cloudinary.com/demo/raw/upload/cv.pdf');
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBeGreaterThan(0);
  });

  it('rejects HTTP errors and non-PDF payloads (e.g., HTML error pages)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(errorResponse(404));

    await expect(
      fetchResumePdfBlob('https://cdn.example.com/missing.pdf')
    ).rejects.toThrow('HTTP 404');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      arrayBuffer: async () => encodeBytes('<!doctype html><html><body>Error</body></html>'),
    } as Response);

    await expect(
      fetchResumePdfBlob('https://cdn.example.com/not-a-pdf.pdf')
    ).rejects.toThrow('not a valid PDF');
  });

  it('succeeds immediately when the first link works without refreshing portfolio.json or trying fallback', async () => {
    const primaryUrl =
      'https://res.cloudinary.com/xyq78jfk/raw/upload/v1766427124/portfolio/resumes/en/generalist-online-resume_en_resume.pdf';
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(pdfResponse());

    const result = await fetchResumePdfWithFallback('en', { en: primaryUrl });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(primaryUrl);
    expect(result.url).toBe(primaryUrl);
    expect(result.blob.type).toBe('application/pdf');
  });

  it('refetches /data/portfolio.json with cache: no-store and retries its link when the first link fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const staleUrl =
      'https://res.cloudinary.com/xyq78jfk/raw/upload/v1000/portfolio/resumes/en/old.pdf';
    const freshUrl =
      'https://res.cloudinary.com/xyq78jfk/raw/upload/v2000/portfolio/resumes/en/generalist-online-resume_en_resume.pdf';

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(errorResponse(404))
      .mockResolvedValueOnce(jsonResponse({ publicResumes: { en: freshUrl } }))
      .mockResolvedValueOnce(pdfResponse('%PDF-1.7\nfresh pdf'));

    const result = await fetchResumePdfWithFallback('en', { en: staleUrl });

    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(fetchSpy).toHaveBeenNthCalledWith(1, staleUrl);
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/data/portfolio.json', {
      cache: 'no-store',
    });
    expect(fetchSpy).toHaveBeenNthCalledWith(3, freshUrl);
    expect(result.url).toBe(freshUrl);
    expect(result.blob.type).toBe('application/pdf');
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back to the .env URL when fresh portfolio.json has the same stale link or fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const staleUrl = 'https://cdn.example.com/primary-broken.pdf';
    const fallbackUrl = getFallbackResumeUrl('en');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(errorResponse(404))
      .mockResolvedValueOnce(jsonResponse({ publicResumes: { en: staleUrl } }))
      .mockResolvedValueOnce(pdfResponse('%PDF-1.7\nvalid fallback'));

    const result = await fetchResumePdfWithFallback('en', { en: staleUrl });

    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(fetchSpy).toHaveBeenNthCalledWith(1, staleUrl);
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/data/portfolio.json', {
      cache: 'no-store',
    });
    expect(fetchSpy).toHaveBeenNthCalledWith(3, fallbackUrl);
    expect(result.url).toBe(fallbackUrl);
    expect(result.blob.type).toBe('application/pdf');
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back to the .env URL when both primary and refreshed portfolio.json links fail', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const staleUrl = 'https://cdn.example.com/stale.pdf';
    const brokenFreshUrl = 'https://cdn.example.com/v2/still-broken.pdf';
    const fallbackUrl = getFallbackResumeUrl('fr');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(errorResponse(404))
      .mockResolvedValueOnce(jsonResponse({ publicResumes: { fr: brokenFreshUrl } }))
      .mockResolvedValueOnce(errorResponse(404))
      .mockResolvedValueOnce(pdfResponse('%PDF-1.7\nfallback fr'));

    const result = await fetchResumePdfWithFallback('fr', { fr: staleUrl });

    expect(fetchSpy).toHaveBeenCalledTimes(4);
    expect(fetchSpy).toHaveBeenNthCalledWith(1, staleUrl);
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/data/portfolio.json', {
      cache: 'no-store',
    });
    expect(fetchSpy).toHaveBeenNthCalledWith(3, brokenFreshUrl);
    expect(fetchSpy).toHaveBeenNthCalledWith(4, fallbackUrl);
    expect(result.url).toBe(fallbackUrl);
    expect(warnSpy).toHaveBeenCalledTimes(2);
  });

  it('does not duplicate-fetch the fallback URL when primary and fallback are identical and refresh fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fallbackUrl = getFallbackResumeUrl('en');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(errorResponse(500))
      .mockRejectedValueOnce(new Error('offline'));

    await expect(fetchResumePdfWithFallback('en', undefined)).rejects.toThrow('HTTP 500');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy).toHaveBeenNthCalledWith(1, fallbackUrl);
    expect(fetchSpy).toHaveBeenNthCalledWith(2, '/data/portfolio.json', {
      cache: 'no-store',
    });
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('loadResumePdf publishes an accessible error without opening any tab when everything fails, and clears on retry success', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(errorResponse(404))
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(errorResponse(404));

    const failed = await loadResumePdf(
      'en',
      { en: 'https://cdn.example.com/broken.pdf' },
      'The resume could not be downloaded. Please try again later.'
    );

    expect(failed).toBeNull();
    expect(openSpy).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(getResumeErrorSnapshot()).toBe(
      'The resume could not be downloaded. Please try again later.'
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(pdfResponse());
    const succeeded = await loadResumePdf('en', {
      en: 'https://cdn.example.com/working.pdf',
    });
    expect(succeeded).not.toBeNull();
    expect(getResumeErrorSnapshot()).toBeNull();
  });

  it('auto-dismisses resume error alerts after the timeout', () => {
    vi.useFakeTimers();

    showResumeError('Temporary error');
    expect(getResumeErrorSnapshot()).toBe('Temporary error');

    vi.advanceTimersByTime(8000);
    expect(getResumeErrorSnapshot()).toBeNull();
  });
});

describe('buildCloudinaryImageUrl & buildCloudinaryImageSrcSet', () => {
  const cloudinaryUrl =
    'https://res.cloudinary.com/xyq78jfk/image/upload/profile-photo-default.jpg';

  it('inserts responsive sizing transformations after /image/upload/ on Cloudinary URLs', () => {
    expect(buildCloudinaryImageUrl(cloudinaryUrl, 864)).toBe(
      'https://res.cloudinary.com/xyq78jfk/image/upload/c_limit,w_864,q_auto,f_auto/profile-photo-default.jpg'
    );
    expect(buildCloudinaryImageSrcSet(cloudinaryUrl, PROFILE_PHOTO_WIDTHS)).toBe(
      [
        'https://res.cloudinary.com/xyq78jfk/image/upload/c_limit,w_480,q_auto,f_auto/profile-photo-default.jpg 480w',
        'https://res.cloudinary.com/xyq78jfk/image/upload/c_limit,w_864,q_auto,f_auto/profile-photo-default.jpg 864w',
        'https://res.cloudinary.com/xyq78jfk/image/upload/c_limit,w_1296,q_auto,f_auto/profile-photo-default.jpg 1296w',
      ].join(', ')
    );
  });

  it('leaves non-Cloudinary URLs, malformed URLs, and invalid widths unchanged', () => {
    expect(buildCloudinaryImageUrl('/images/profile-photo.jpg', 864)).toBe(
      '/images/profile-photo.jpg'
    );
    expect(buildCloudinaryImageUrl('https://example.com/image/upload/pic.jpg', 864)).toBe(
      'https://example.com/image/upload/pic.jpg'
    );
    expect(buildCloudinaryImageUrl('not a url /image/upload/pic.jpg', 864)).toBe(
      'not a url /image/upload/pic.jpg'
    );
    expect(buildCloudinaryImageUrl(cloudinaryUrl, 0)).toBe(cloudinaryUrl);
    expect(buildCloudinaryImageUrl(cloudinaryUrl, -100)).toBe(cloudinaryUrl);
    expect(buildCloudinaryImageSrcSet('/images/profile-photo.jpg')).toBeUndefined();
  });
});
