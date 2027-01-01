// @vitest-environment node
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const SRC_DIR = path.resolve(__dirname, '../../src');
const css = fs.readFileSync(path.join(SRC_DIR, 'index.css'), 'utf8');

type Rgb = [number, number, number];

/** Converts HSL (H in degrees, S and L in 0–100) to RGB in 0–1. */
function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
  const l = lightness / 100;
  const a = (saturation / 100) * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)];
}

/** Reads an "H S% L%" token of the light (`:root`) or dark (`.dark`) theme as RGB from 0 to 1. */
function readColor(theme: ':root' | '.dark', token: string): Rgb {
  const block = css.slice(css.indexOf(`${theme} {`)).split('}')[0];
  const match = block.match(new RegExp(`--${token}:\\s*([\\d.]+) ([\\d.]+)% ([\\d.]+)%;`));
  expect(match, `--${token} in ${theme}`).not.toBeNull();

  const [hue, saturation, lightness] = match!.slice(1).map(Number);
  return hslToRgb(hue, saturation, lightness);
}

/** Reads `--spotlight-tint: hsl(H S% L% / alpha);` from `:root` or `.dark`. */
function readSpotlight(theme: ':root' | '.dark'): { color: Rgb; alpha: number } {
  const block = css.slice(css.indexOf(`${theme} {`)).split('}')[0];
  const match = block.match(/--spotlight-tint:\s*hsl\(([\d.]+) ([\d.]+)% ([\d.]+)% \/ ([\d.]+)\);/);
  expect(match, `--spotlight-tint in ${theme}`).not.toBeNull();
  const [hue, saturation, lightness, alpha] = match!.slice(1).map(Number);
  return { color: hslToRgb(hue, saturation, lightness), alpha };
}

const mix = (over: Rgb, under: Rgb, alpha: number) =>
  over.map((value, i) => value * alpha + under[i] * (1 - alpha)) as Rgb;

function luminance(color: Rgb): number {
  const [r, g, b] = color.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(first: Rgb, second: Rgb): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

describe('red text (text-primary-text)', () => {
  it.each([':root', '.dark'] as const)('reaches 4.5:1 wherever it is used in %s', (theme) => {
    const text = readColor(theme, 'primary-text');
    const card = readColor(theme, 'card');

    const surfaces: Record<string, Rgb> = {
      background: readColor(theme, 'background'),
      card,
      accent: readColor(theme, 'accent'),
      muted: readColor(theme, 'muted'),
      'tag of a project under the pointer': mix(readColor(theme, 'primary'), card, 0.15),
    };

    for (const [name, surface] of Object.entries(surfaces)) {
      expect(contrast(text, surface), `${theme} on ${name}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps the brand red in the light theme', () => {
    expect(readColor(':root', 'primary-text')).toEqual(readColor(':root', 'primary'));
  });

  it('leaves text-primary, which is too dark for text in the dark theme, to icons and decoration', () => {
    const files = ['components', 'pages'].flatMap((folder) =>
      fs
        .readdirSync(path.join(SRC_DIR, folder))
        .filter((name) => name.endsWith('.tsx'))
        .map((name) => path.join(SRC_DIR, folder, name))
    );
    const readAsText = files.flatMap((file) =>
      fs
        .readFileSync(file, 'utf8')
        .split('\n')
        .filter((line) => /\btext-primary(?![\w-])/.test(line))
        .filter((line) => /hover:text-primary(?![\w-])/.test(line) || !/aria-hidden|size=\{|PLL<span/.test(line))
        .map((line) => `${path.basename(file)}: ${line.trim()}`)
    );

    expect(readAsText).toEqual([]);
  });

  it('keeps card text and hovered project tags at or above 4.5:1 at the center of the pointer glow', () => {
    // Light theme keeps glow over text (z-index > 0); dark theme isolates the card and layers glow behind text (z-index: -1)
    expect(css).toMatch(/\.surface-card\s*\{[^}]*isolation:\s*isolate;/);
    expect(css).toMatch(/\.surface-card-glow\s*\{[^}]*z-index:\s*10;/);
    expect(css).toMatch(/\.dark\s+\.surface-card-glow\s*\{[^}]*z-index:\s*-1;/);

    // Light theme: glow painted over both text and background
    const lightGlow = readSpotlight(':root');
    const lightCard = readColor(':root', 'card');
    const lightMutedFg = readColor(':root', 'muted-foreground');
    const lightPrimary = readColor(':root', 'primary');
    const lightPrimaryText = readColor(':root', 'primary-text');
    const lightTagHoverBg = mix(lightPrimary, lightCard, 0.15);

    expect(
      contrast(
        mix(lightGlow.color, lightMutedFg, lightGlow.alpha),
        mix(lightGlow.color, lightCard, lightGlow.alpha)
      ),
      'light muted-foreground on card under glow'
    ).toBeGreaterThanOrEqual(4.5);

    expect(
      contrast(
        mix(lightGlow.color, lightPrimaryText, lightGlow.alpha),
        mix(lightGlow.color, lightTagHoverBg, lightGlow.alpha)
      ),
      'light primary-text on hovered project tag under glow'
    ).toBeGreaterThanOrEqual(4.5);

    // Dark theme: glow painted behind text (blends only with card surface)
    const darkGlow = readSpotlight('.dark');
    const darkCard = readColor('.dark', 'card');
    const darkMutedFg = readColor('.dark', 'muted-foreground');
    const darkPrimary = readColor('.dark', 'primary');
    const darkPrimaryText = readColor('.dark', 'primary-text');
    const darkCardWithGlow = mix(darkGlow.color, darkCard, darkGlow.alpha);
    const darkTagHoverBg = mix(darkPrimary, darkCardWithGlow, 0.15);

    expect(
      contrast(darkMutedFg, darkCardWithGlow),
      'dark muted-foreground on card over glow'
    ).toBeGreaterThanOrEqual(4.5);

    expect(
      contrast(darkPrimaryText, darkTagHoverBg),
      'dark primary-text on hovered project tag over glow'
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps resting project technology tags at or above 4.5:1 in both themes', () => {
    const projectsSource = fs.readFileSync(
      path.join(SRC_DIR, 'components', 'ProjectsSection.tsx'),
      'utf8'
    );
    expect(projectsSource).not.toContain('bg-muted text-muted-foreground');
    expect(projectsSource).not.toContain('text-muted-foreground/70');

    for (const theme of [':root', '.dark'] as const) {
      const muted = readColor(theme, 'muted');
      const card = readColor(theme, 'card');
      const secondaryFg = readColor(theme, 'secondary-foreground');
      const mutedFg = readColor(theme, 'muted-foreground');

      expect(contrast(secondaryFg, muted), `${theme} hard_skill resting tag`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(mutedFg, card), `${theme} soft_skill resting tag`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
