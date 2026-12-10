import { describe, expect, it, vi } from 'vitest';
import {
  fetchResumePdfBlob,
  fetchResumePdfWithFallback,
  getFallbackResumeUrl,
  getResumeBaseFilename,
  normalizeResumeLanguage,
  resolveResumeUrl,
} from '@/config/assets';

function encodeBytes(text: string): ArrayBuffer {
  return new TextEncoder().encode(text).buffer;
}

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

describe('resolveResumeUrl & getResumeBaseFilename', () => {
  it('prefers valid HTTPS MongoDB publicResumes over fallback URLs', () => {
    const publicResumes = {
      en: '  https://res.cloudinary.com/demo/raw/upload/resume-en.pdf  ',
      fr: 'https://res.cloudinary.com/demo/raw/upload/resume-fr.pdf',
      'pt-br': 'https://res.cloudinary.com/demo/raw/upload/resume-pt.pdf',
    };

    expect(resolveResumeUrl('en', publicResumes)).toBe(
      'https://res.cloudinary.com/demo/raw/upload/resume-en.pdf'
    );
    expect(resolveResumeUrl('fr-FR', publicResumes)).toBe(
      'https://res.cloudinary.com/demo/raw/upload/resume-fr.pdf'
    );
    expect(resolveResumeUrl('pt', publicResumes)).toBe(
      'https://res.cloudinary.com/demo/raw/upload/resume-pt.pdf'
    );
  });

  it('supports pt-BR and pt aliases in publicResumes and falls back when URL is invalid', () => {
    expect(
      resolveResumeUrl('pt', { 'pt-BR': 'https://cdn.example.com/pt-upper.pdf' })
    ).toBe('https://cdn.example.com/pt-upper.pdf');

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

describe('fetchResumePdfBlob & fetchResumePdfWithFallback', () => {
  it('wraps valid PDF bytes in an explicit application/pdf Blob regardless of server Content-Type', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      arrayBuffer: async () => encodeBytes('%PDF-1.7\n1 0 obj\n<<>>\nendobj'),
    } as Response);

    const blob = await fetchResumePdfBlob('https://res.cloudinary.com/demo/raw/upload/cv.pdf');
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBeGreaterThan(0);
  });

  it('rejects HTTP errors and non-PDF payloads (e.g., HTML error pages)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 404,
      arrayBuffer: async () => encodeBytes('Not Found'),
    } as Response);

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

  it('retries the fallback URL when the primary MongoDB resume URL fails', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const primaryUrl = 'https://cdn.example.com/primary-broken.pdf';
    const fallbackUrl = getFallbackResumeUrl('en');

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 404,
        arrayBuffer: async () => encodeBytes('missing'),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => encodeBytes('%PDF-1.7\nvalid fallback'),
      } as Response);

    const result = await fetchResumePdfWithFallback('en', { en: primaryUrl });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy).toHaveBeenNthCalledWith(1, primaryUrl);
    expect(fetchSpy).toHaveBeenNthCalledWith(2, fallbackUrl);
    expect(result.url).toBe(fallbackUrl);
    expect(result.blob.type).toBe('application/pdf');
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('does not issue a duplicate fetch when primary and fallback URLs are identical', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
      arrayBuffer: async () => encodeBytes('error'),
    } as Response);

    await expect(fetchResumePdfWithFallback('en', undefined)).rejects.toThrow('HTTP 500');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
