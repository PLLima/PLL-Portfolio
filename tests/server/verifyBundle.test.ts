// @vitest-environment node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  extractStaticChunkImports,
  findImportCycles,
  verifyDistBundle,
} from '../../scripts/verify-bundle.mjs';

describe('extractStaticChunkImports', () => {
  it('extracts minified static imports and re-exports while ignoring dynamic imports', () => {
    const code = [
      'import{g as ia}from"./vendor-i18n.js";',
      'import*as ns from"./vendor-ns.js";',
      'import def from"./vendor-def.js";',
      'import"./side-effect.js";',
      'const lazy=()=>import("./lazy-chunk.js");',
      'function run(){return lazy()}export{run}from"./reexport.js";',
    ].join('');

    expect(extractStaticChunkImports(code)).toEqual([
      'reexport.js',
      'side-effect.js',
      'vendor-def.js',
      'vendor-i18n.js',
      'vendor-ns.js',
    ]);
  });
});

describe('findImportCycles', () => {
  it('returns an empty list for acyclic chunk DAGs', () => {
    const graph = new Map([
      ['index.js', ['a.js', 'b.js']],
      ['a.js', ['c.js']],
      ['b.js', ['c.js']],
      ['c.js', []],
    ]);
    expect(findImportCycles(graph)).toEqual([]);
  });

  it('detects direct 2-chunk cycles, 3-chunk cycles, and self-imports', () => {
    const twoNode = new Map([
      ['vendor-react.js', ['vendor-i18n.js']],
      ['vendor-i18n.js', ['vendor-react.js']],
    ]);
    expect(findImportCycles(twoNode)).toEqual([
      ['vendor-i18n.js', 'vendor-react.js', 'vendor-i18n.js'],
    ]);

    const threeNode = new Map([
      ['a.js', ['b.js']],
      ['b.js', ['c.js']],
      ['c.js', ['a.js']],
    ]);
    expect(findImportCycles(threeNode)).toEqual([['a.js', 'b.js', 'c.js', 'a.js']]);

    const selfLoop = new Map([['self.js', ['self.js']]]);
    expect(findImportCycles(selfLoop)).toEqual([['self.js', 'self.js']]);
  });
});

describe('verifyDistBundle', () => {
  it('passes for a valid acyclic dist bundle and fails on circular or missing chunk imports', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pll-dist-'));
    try {
      const assetsDir = path.join(tempDir, 'assets');
      fs.mkdirSync(assetsDir, { recursive: true });
      fs.writeFileSync(
        path.join(tempDir, 'index.html'),
        '<!doctype html><script type="module" src="/assets/index.js"></script>'
      );
      fs.writeFileSync(path.join(assetsDir, 'index.js'), 'import{x}from"./shared.js";console.log(x);');
      fs.writeFileSync(path.join(assetsDir, 'shared.js'), 'export const x=1;');

      const valid = verifyDistBundle(tempDir);
      expect(valid.ok).toBe(true);
      expect(valid.cycles).toEqual([]);
      expect(valid.chunkCount).toBe(2);
      expect(valid.edgeCount).toBe(1);

      // Introduce the vendor-react <-> vendor-i18n cycle
      fs.writeFileSync(
        path.join(assetsDir, 'vendor-react.js'),
        'import{g}from"./vendor-i18n.js";export const r=g;'
      );
      fs.writeFileSync(
        path.join(assetsDir, 'vendor-i18n.js'),
        'import{r}from"./vendor-react.js";export const g=r;'
      );

      const cyclic = verifyDistBundle(tempDir);
      expect(cyclic.ok).toBe(false);
      expect(cyclic.cycles).toEqual([
        ['vendor-i18n.js', 'vendor-react.js', 'vendor-i18n.js'],
      ]);

      // Replace cycle with missing import
      fs.unlinkSync(path.join(assetsDir, 'vendor-i18n.js'));
      const missing = verifyDistBundle(tempDir);
      expect(missing.ok).toBe(false);
      expect(missing.errors.some((err: string) => err.includes('missing asset'))).toBe(true);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
