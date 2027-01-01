import { useEffect, useState } from 'react';
import { Mail, MapPin, Linkedin, Github, ArrowUpRight, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedSection, AnimatedItem, MaskedReveal, HairlineRule } from '@/components/AnimatedSection';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { LanguageCode } from '@/types/database';
import { resolveContactLinks } from '@/utils/contact';
import { cn } from '@/lib/utils';

const LOCALE_BY_LANG: Record<string, string> = {
  en: 'en-GB',
  fr: 'fr-FR',
  pt: 'pt-BR',
  'pt-br': 'pt-BR',
};

export function formatParisTime(lang: string, now: Date = new Date()): string {
  const locale = LOCALE_BY_LANG[lang.toLowerCase()] || 'en-GB';
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone: 'Europe/Paris',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(now);
  } catch {
    return '';
  }
}

export function ContactSection() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language as LanguageCode;
  const { data: profile } = usePortfolioData();
  const [localTime, setLocalTime] = useState(() => formatParisTime(i18n.language));

  useEffect(() => {
    setLocalTime(formatParisTime(i18n.language));
    const timer = window.setInterval(() => {
      setLocalTime(formatParisTime(i18n.language));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [i18n.language]);

  if (!profile) return null;

  const { email, linkedinHref, githubHref } = resolveContactLinks(profile.contact);
  const socialProfiles = [
    linkedinHref ? { id: 'linkedin', label: 'LinkedIn', href: linkedinHref, icon: Linkedin } : null,
    githubHref ? { id: 'github', label: 'GitHub', href: githubHref, icon: Github } : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <section
      id="contact"
      className="section-padding relative overflow-hidden"
      aria-labelledby="contact-heading"
      tabIndex={-1}
    >
      {/* Static lightweight radial glow (replaces blur-3xl layer) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'var(--gradient-contact-glow)' }}
        aria-hidden="true"
      />

      <div className="section-container relative z-10">
        <div className="text-center mb-12">
          <MaskedReveal>
            <h2 id="contact-heading" className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              {t('contact.title')} <span className="text-gradient">{t('contact.titleHighlight')}</span>
            </h2>
          </MaskedReveal>
          <AnimatedSection delay={0.08}>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('contact.subtitle')}
            </p>
          </AnimatedSection>
        </div>

        <AnimatedSection delay={0.12} className="max-w-2xl mx-auto">
          <div className="group/card card-elevated card-hairline p-8 sm:p-12 flex flex-col items-center text-center">
            {/* Architectural corner marks (Lusion / Dropbox Brand) */}
            <span
              className="pointer-events-none absolute top-3 left-3.5 font-mono text-[11px] text-muted-foreground/45 select-none"
              aria-hidden="true"
            >
              +
            </span>
            <span
              className="pointer-events-none absolute top-3 right-3.5 font-mono text-[11px] text-muted-foreground/45 select-none"
              aria-hidden="true"
            >
              +
            </span>

            {/* Primary CTA */}
            {email && (
              <AnimatedItem delay={0.16} className="w-full max-w-md mx-auto">
                <a
                  href={`mailto:${email}`}
                  className="group btn-sweep inline-flex items-center justify-center gap-3 w-full px-8 py-5 rounded-full bg-primary text-primary-foreground font-semibold text-lg"
                  style={{ boxShadow: 'var(--shadow-glow)' }}
                >
                  <Mail size={22} className="flex-shrink-0" aria-hidden="true" />
                  <span>{t('contact.sendEmail')}</span>
                  <ArrowRight size={18} className="leading-arrow-glide" aria-hidden="true" />
                </a>
              </AnimatedItem>
            )}

            {/* Social Links — hidden cleanly with divider when neither LinkedIn nor GitHub is configured */}
            {socialProfiles.length > 0 && (
              <>
                {email && (
                  <div className="w-full max-w-lg mx-auto my-10">
                    <HairlineRule origin="center" delay={0.2} />
                  </div>
                )}

                <div className="w-full max-w-lg mx-auto">
                  <p className="text-sm text-muted-foreground mb-6 font-medium">
                    {t('contact.findOnline')}
                  </p>

                  <div
                    className={cn(
                      'grid gap-4',
                      socialProfiles.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1 max-w-xs mx-auto'
                    )}
                  >
                    {socialProfiles.map((item, index) => {
                      const IconComponent = item.icon;
                      return (
                        <AnimatedItem key={item.id} delay={0.22 + index * 0.08}>
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group btn-sweep flex items-center justify-center gap-3 p-4 rounded-xl bg-secondary border border-border/60 hover:bg-primary hover:border-primary shadow-sm"
                            aria-label={`${item.label} - ${t('accessibility.externalLink')}`}
                          >
                            <IconComponent
                              size={20}
                              className="text-secondary-foreground group-hover:text-primary-foreground transition-colors"
                              aria-hidden="true"
                            />
                            <span className="font-medium text-secondary-foreground group-hover:text-primary-foreground transition-colors">
                              {item.label}
                            </span>
                            <ArrowUpRight
                              size={15}
                              className="leading-arrow-glide ml-1 text-muted-foreground group-hover:text-primary-foreground/85"
                              aria-hidden="true"
                            />
                          </a>
                        </AnimatedItem>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Location & Live Local Time Metadata (BDSN / Uncommon touch, zero external API calls) */}
            <AnimatedItem delay={0.3} className="mt-10">
              <div className="group/location inline-flex flex-wrap items-center justify-center gap-2.5 px-5 py-2.5 rounded-full bg-primary/5 border border-primary/20 text-foreground font-medium text-sm transition-colors duration-200 hover:bg-primary hover:text-primary-foreground hover:border-primary shadow-sm">
                <MapPin size={16} className="text-primary group-hover/location:text-primary-foreground transition-colors" aria-hidden="true" />
                <span>{profile.location[currentLang]}</span>
                {localTime && (
                  <>
                    <span
                      className="hidden sm:inline text-muted-foreground/60 group-hover/location:text-primary-foreground/60"
                      aria-hidden="true"
                    >
                      ·
                    </span>
                    <span
                      className="font-mono text-xs text-muted-foreground group-hover/location:text-primary-foreground/90 transition-colors"
                      aria-label={t('contact.localTime')}
                    >
                      {localTime}
                    </span>
                  </>
                )}
              </div>
            </AnimatedItem>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}
