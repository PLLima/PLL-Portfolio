import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CountryFlag, type FlagCode } from '@/components/CountryFlag';
import { AnimatedIcon } from '@/components/AnimatedIcon';
import { selectLanguage } from '@/i18n';
import { DURATION_FAST, EASE_UI } from '@/lib/motion';

const languages: { code: string; name: string; flag: FlagCode }[] = [
  { code: 'en', name: 'English', flag: 'us' },
  { code: 'pt', name: 'Português', flag: 'br' },
  { code: 'fr', name: 'Français', flag: 'fr' },
];

export function LanguageSelector() {
  const { i18n, t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const currentLang = languages.find((l) => i18n.language.startsWith(l.code)) || languages[0];

  const handleLanguageChange = (code: string) => {
    void selectLanguage(code);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="icon-button icon-scope"
        aria-label={`${t('accessibility.changeLanguage')} - ${t('accessibility.currentLanguage')}: ${currentLang.name}`}
      >
        <motion.div
          key={currentLang.code}
          initial={prefersReducedMotion ? false : { rotate: -90, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={{ duration: DURATION_FAST, ease: EASE_UI }}
          className="flex items-center justify-center"
        >
          <AnimatedIcon icon={Globe} size={18} />
        </motion.div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[140px]">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => handleLanguageChange(lang.code)}
            className={`btn-press flex items-center gap-2 cursor-pointer transition-colors duration-150 ${
              currentLang.code === lang.code ? 'bg-accent' : ''
            }`}
            aria-current={currentLang.code === lang.code ? 'true' : undefined}
          >
            <span aria-hidden="true" className="inline-flex items-center">
              <CountryFlag code={lang.flag} className="w-5 h-[15px]" />
            </span>
            <span>{lang.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
