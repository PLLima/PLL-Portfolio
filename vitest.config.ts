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
        'src/hooks/useDocumentLang.ts',
        'src/hooks/useKeyboardNavigation.ts',
        'src/hooks/usePortfolioData.ts',
        'src/hooks/useTheme.ts',
        'src/lib/**/*.{ts,tsx}',
        'src/components/AboutSection.tsx',
        'src/components/AnimatedIcon.tsx',
        'src/components/AnimatedSection.tsx',
        'src/components/BackToTop.tsx',
        'src/components/ContactSection.tsx',
        'src/components/CountryFlag.tsx',
        'src/components/DynamicIcon.tsx',
        'src/components/EducationSection.tsx',
        'src/components/ExperienceSection.tsx',
        'src/components/ExternalTextLink.tsx',
        'src/components/Footer.tsx',
        'src/components/Header.tsx',
        'src/components/HeroSection.tsx',
        'src/components/KeyboardShortcutsHelp.tsx',
        'src/components/LanguageSelector.tsx',
        'src/components/PageLoader.tsx',
        'src/components/ProjectsSection.tsx',
        'src/components/ResumeDownloadAlert.tsx',
        'src/components/SkillsSection.tsx',
        'src/components/SkipToContent.tsx',
        'src/components/ThemeToggle.tsx',
        'src/components/TimelineItem.tsx',
        'src/components/VolunteeringBlock.tsx',
      ],
      thresholds: {
        statements: 95,
        branches: 95,
        functions: 95,
        lines: 95,
      },
    },
  },
});
