import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const VITEST_REPORT_PATH = path.join(ROOT_DIR, 'test-results', 'vitest-report.json');
const COVERAGE_SUMMARY_PATH = path.join(ROOT_DIR, 'coverage', 'coverage-summary.json');

function formatOutcome(outcome) {
  switch (outcome) {
    case 'success':
      return 'Pass';
    case 'failure':
      return 'Fail';
    case 'cancelled':
      return 'Cancelled';
    case 'skipped':
      return 'Skipped';
    default:
      return outcome || 'N/A';
  }
}

function formatDurationMs(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '0 ms';
  if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
  return `${Math.round(ms)} ms`;
}

function formatPct(metric) {
  if (!metric || typeof metric.pct !== 'number') return 'N/A';
  return `${metric.pct.toFixed(2)}% (${metric.covered}/${metric.total})`;
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function buildSummaryMarkdown() {
  const lines = ['## CI Quality & Test Report', ''];

  const pipelineSteps = [
    ['ESLint', process.env.STEP_LINT],
    ['TypeScript Typecheck', process.env.STEP_TYPECHECK],
    ['Vitest & Coverage', process.env.STEP_TEST],
    ['Vite Production Build', process.env.STEP_BUILD],
  ];

  lines.push('### Pipeline Checks', '');
  lines.push('| Check | Outcome |');
  lines.push('| :--- | :--- |');
  for (const [label, outcome] of pipelineSteps) {
    lines.push(`| ${label} | **${formatOutcome(outcome)}** |`);
  }
  lines.push('');

  const report = readJsonIfExists(VITEST_REPORT_PATH);
  if (report) {
    const suiteResults = Array.isArray(report.testResults) ? report.testResults : [];
    const totalFiles = suiteResults.length;
    const passedFiles = suiteResults.filter((suite) => suite.status === 'passed').length;
    const failedFiles = totalFiles - passedFiles;
    const totalDuration = suiteResults.reduce(
      (sum, suite) => sum + Math.max(0, (suite.endTime || 0) - (suite.startTime || 0)),
      0
    );

    lines.push('### Test Suite Summary', '');
    lines.push(
      `- **Test Files:** ${passedFiles} passed / ${totalFiles} total (${failedFiles} failed)`
    );
    lines.push(
      `- **Tests:** ${report.numPassedTests ?? 0} passed / ${report.numTotalTests ?? 0} total (${report.numFailedTests ?? 0} failed, ${report.numPendingTests ?? 0} skipped)`
    );
    lines.push(`- **Execution Time:** ${formatDurationMs(totalDuration)}`);
    lines.push('');

    if (suiteResults.length > 0) {
      lines.push('| Suite | Status | Tests | Duration |');
      lines.push('| :--- | :--- | :---: | :---: |');
      for (const suite of suiteResults) {
        const relPath = path.relative(ROOT_DIR, suite.name || '').replace(/\\/g, '/');
        const assertions = Array.isArray(suite.assertionResults) ? suite.assertionResults : [];
        const passed = assertions.filter((a) => a.status === 'passed').length;
        const failed = assertions.filter((a) => a.status === 'failed').length;
        const status = suite.status === 'passed' ? 'Pass' : 'Fail';
        const duration = formatDurationMs((suite.endTime || 0) - (suite.startTime || 0));
        const countText = failed > 0 ? `${passed}/${assertions.length} (${failed} failed)` : `${passed}/${assertions.length}`;
        lines.push(`| \`${relPath}\` | ${status} | ${countText} | ${duration} |`);
      }
      lines.push('');

      const failedAssertions = suiteResults.flatMap((suite) =>
        (suite.assertionResults || [])
          .filter((a) => a.status === 'failed')
          .map((a) => ({
            file: path.relative(ROOT_DIR, suite.name || '').replace(/\\/g, '/'),
            title: a.fullName || a.title,
          }))
      );

      if (failedAssertions.length > 0) {
        lines.push('#### Failed Tests', '');
        for (const item of failedAssertions) {
          lines.push(`- \`${item.file}\`: ${item.title}`);
        }
        lines.push('');
      }
    }
  } else {
    lines.push('> Test report was not generated (an earlier step may have failed).', '');
  }

  const coverage = readJsonIfExists(COVERAGE_SUMMARY_PATH);
  if (coverage && coverage.total) {
    lines.push('### Coverage Summary (V8)', '');
    lines.push('| Metric | Coverage |');
    lines.push('| :--- | :--- |');
    lines.push(`| Statements | ${formatPct(coverage.total.statements)} |`);
    lines.push(`| Branches | ${formatPct(coverage.total.branches)} |`);
    lines.push(`| Functions | ${formatPct(coverage.total.functions)} |`);
    lines.push(`| Lines | ${formatPct(coverage.total.lines)} |`);
    lines.push('');

    const fileEntries = Object.entries(coverage)
      .filter(([key]) => key !== 'total')
      .sort(([a], [b]) => a.localeCompare(b));

    if (fileEntries.length > 0) {
      lines.push('<details>', '<summary>Per-file coverage breakdown</summary>', '');
      lines.push('| File | Stmts | Branch | Funcs | Lines |');
      lines.push('| :--- | :---: | :---: | :---: | :---: |');
      for (const [filePath, metrics] of fileEntries) {
        const relPath = path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');
        lines.push(
          `| \`${relPath}\` | ${metrics.statements.pct.toFixed(1)}% | ${metrics.branches.pct.toFixed(1)}% | ${metrics.functions.pct.toFixed(1)}% | ${metrics.lines.pct.toFixed(1)}% |`
        );
      }
      lines.push('', '</details>', '');
    }
  }

  return lines.join('\n');
}

const markdown = buildSummaryMarkdown();
const summaryFile = process.env.GITHUB_STEP_SUMMARY;

if (summaryFile) {
  fs.appendFileSync(summaryFile, `${markdown}\n`, 'utf8');
} else {
  process.stdout.write(`${markdown}\n`);
}
