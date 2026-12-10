import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT_DIR = process.cwd();
const DEFAULT_VITEST_REPORT_PATH = path.join(ROOT_DIR, 'test-results', 'vitest-report.json');
const DEFAULT_COVERAGE_SUMMARY_PATH = path.join(ROOT_DIR, 'coverage', 'coverage-summary.json');
const DEFAULT_OUTPUT_DIR = path.join(ROOT_DIR, 'test-results', 'badges');

export function getCoverageColor(pct) {
  if (pct >= 90) return 'brightgreen';
  if (pct >= 80) return 'green';
  if (pct >= 70) return 'yellowgreen';
  if (pct >= 60) return 'yellow';
  return 'red';
}

export function buildTestsBadge(report) {
  if (!report || typeof report !== 'object') {
    return null;
  }

  const passed = Number(report.numPassedTests ?? 0);
  const failed = Number(report.numFailedTests ?? 0);
  const total = Number(report.numTotalTests ?? passed + failed);

  if (!Number.isFinite(total) || total <= 0) {
    return null;
  }

  if (failed > 0) {
    return {
      schemaVersion: 1,
      label: 'tests',
      message: `${passed} passed, ${failed} failed`,
      color: 'red',
    };
  }

  return {
    schemaVersion: 1,
    label: 'tests',
    message: `${passed} passed`,
    color: 'brightgreen',
  };
}

export function buildCoverageBadge(coverage) {
  const pct = coverage?.total?.lines?.pct;
  if (typeof pct !== 'number' || !Number.isFinite(pct)) {
    return null;
  }

  const rounded = Number(pct.toFixed(1));
  return {
    schemaVersion: 1,
    label: 'coverage',
    message: `${rounded.toFixed(1)}%`,
    color: getCoverageColor(rounded),
  };
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export function generateBadges({
  vitestReportPath = DEFAULT_VITEST_REPORT_PATH,
  coverageSummaryPath = DEFAULT_COVERAGE_SUMMARY_PATH,
  outputDir = DEFAULT_OUTPUT_DIR,
} = {}) {
  const testsBadge = buildTestsBadge(readJsonIfExists(vitestReportPath));
  const coverageBadge = buildCoverageBadge(readJsonIfExists(coverageSummaryPath));
  const writtenFiles = [];

  if (testsBadge || coverageBadge) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  if (testsBadge) {
    const target = path.join(outputDir, 'tests.json');
    fs.writeFileSync(target, `${JSON.stringify(testsBadge, null, 2)}\n`, 'utf8');
    writtenFiles.push(target);
  }

  if (coverageBadge) {
    const target = path.join(outputDir, 'coverage.json');
    fs.writeFileSync(target, `${JSON.stringify(coverageBadge, null, 2)}\n`, 'utf8');
    writtenFiles.push(target);
  }

  return { testsBadge, coverageBadge, writtenFiles };
}

function main() {
  const { testsBadge, coverageBadge, writtenFiles } = generateBadges();
  const hasBadges = writtenFiles.length > 0;

  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `has_badges=${hasBadges}\n`, 'utf8');
  }

  if (hasBadges) {
    console.log('Generated Shields.io badge payloads:', {
      tests: testsBadge?.message ?? 'skipped',
      coverage: coverageBadge?.message ?? 'skipped',
    });
  } else {
    console.log('No Vitest or coverage reports found; skipping badge generation.');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
