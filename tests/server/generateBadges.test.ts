// @vitest-environment node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildCoverageBadge,
  buildTestsBadge,
  generateBadges,
  getCoverageColor,
} from '../../scripts/generate-badges.mjs';

describe('generate-badges Shields.io payload builders', () => {
  it('maps coverage percentages to the expected Shields.io color thresholds', () => {
    expect(getCoverageColor(95.3)).toBe('brightgreen');
    expect(getCoverageColor(90)).toBe('brightgreen');
    expect(getCoverageColor(84.2)).toBe('green');
    expect(getCoverageColor(72.5)).toBe('yellowgreen');
    expect(getCoverageColor(65)).toBe('yellow');
    expect(getCoverageColor(59.9)).toBe('red');
  });

  it('builds passing and failing tests badge payloads and rejects empty reports', () => {
    expect(
      buildTestsBadge({ numTotalTests: 62, numPassedTests: 62, numFailedTests: 0 })
    ).toEqual({
      schemaVersion: 1,
      label: 'tests',
      message: '62 passed',
      color: 'brightgreen',
    });

    expect(
      buildTestsBadge({ numTotalTests: 62, numPassedTests: 60, numFailedTests: 2 })
    ).toEqual({
      schemaVersion: 1,
      label: 'tests',
      message: '60 passed, 2 failed',
      color: 'red',
    });

    expect(buildTestsBadge({ numTotalTests: 0, numPassedTests: 0, numFailedTests: 0 })).toBeNull();
    expect(buildTestsBadge(null)).toBeNull();
  });

  it('builds coverage badge payloads and handles missing coverage summaries', () => {
    expect(buildCoverageBadge({ total: { lines: { pct: 95.34 } } })).toEqual({
      schemaVersion: 1,
      label: 'coverage',
      message: '95.3%',
      color: 'brightgreen',
    });

    expect(buildCoverageBadge({ total: { lines: { pct: 75 } } })).toEqual({
      schemaVersion: 1,
      label: 'coverage',
      message: '75.0%',
      color: 'yellowgreen',
    });

    expect(buildCoverageBadge(null)).toBeNull();
    expect(buildCoverageBadge({})).toBeNull();
  });

  it('writes JSON endpoint files to disk when reports exist and skips cleanly when absent', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pll-badges-'));
    try {
      const vitestPath = path.join(tempDir, 'vitest.json');
      const coveragePath = path.join(tempDir, 'coverage.json');
      const outputDir = path.join(tempDir, 'out');

      const emptyResult = generateBadges({
        vitestReportPath: vitestPath,
        coverageSummaryPath: coveragePath,
        outputDir,
      });
      expect(emptyResult.writtenFiles).toEqual([]);
      expect(fs.existsSync(outputDir)).toBe(false);

      fs.writeFileSync(
        vitestPath,
        JSON.stringify({ numTotalTests: 66, numPassedTests: 66, numFailedTests: 0 })
      );
      fs.writeFileSync(
        coveragePath,
        JSON.stringify({ total: { lines: { pct: 95.32 } } })
      );

      const generated = generateBadges({
        vitestReportPath: vitestPath,
        coverageSummaryPath: coveragePath,
        outputDir,
      });

      expect(generated.writtenFiles).toHaveLength(2);
      expect(JSON.parse(fs.readFileSync(path.join(outputDir, 'tests.json'), 'utf8'))).toEqual({
        schemaVersion: 1,
        label: 'tests',
        message: '66 passed',
        color: 'brightgreen',
      });
      expect(JSON.parse(fs.readFileSync(path.join(outputDir, 'coverage.json'), 'utf8'))).toEqual({
        schemaVersion: 1,
        label: 'coverage',
        message: '95.3%',
        color: 'brightgreen',
      });
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
