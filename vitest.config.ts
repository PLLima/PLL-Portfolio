import path from 'path';
import react from '@vitejs/plugin-react-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: './coverage',
      include: [
        'server/sanitizePortfolio.js',
        'server/portfolioData.js',
        'src/config/assets.ts',
        'src/utils/**/*.{ts,tsx}',
        'src/hooks/useColumns.ts',
        'src/hooks/useDocumentLang.ts',
        'src/hooks/useKeyboardNavigation.ts',
        'src/hooks/usePortfolioData.ts',
        'src/hooks/useTheme.ts',
        'src/components/CountryFlag.tsx',
        'src/components/ResumeDownloadAlert.tsx',
        'src/components/VolunteeringBlock.tsx',
        'src/lib/utils.ts',
      ],
      thresholds: {
        statements: 80,
        branches: 75,
        functions: 80,
        lines: 80,
      },
    },
  },
});
