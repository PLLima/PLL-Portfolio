import { Wrench, Users, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { AnimatedSection, AnimatedItem, MaskedReveal, HairlineRule } from '@/components/AnimatedSection';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { LanguageCode } from '@/types/database';
import { formatAchievementYears } from '@/utils/date';
import { DURATION_FAST, EASE_REVEAL, VIEWPORT_ONCE, clampStagger } from '@/lib/motion';

export function SkillsSection() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language as LanguageCode;
  const { data: profile } = usePortfolioData();
  const prefersReducedMotion = useReducedMotion();

  if (!profile) return null;

  const hardSkills = profile.skills
    .filter((skill) => skill.category === 'hard_skill')
    .sort((a, b) => a.name[currentLang].localeCompare(b.name[currentLang]));

  const softSkills = profile.skills
    .filter((skill) => skill.category === 'soft_skill')
    .sort((a, b) => a.name[currentLang].localeCompare(b.name[currentLang]));

  const getLatestDate = (dates: string[]) =>
    dates.reduce((latest, current) => (current > latest ? current : latest), '');

  const achievements = profile.achievements
    .filter((ach) => ach.metadata.showOnWebsite)
    .sort((a, b) => getLatestDate(b.dateIssued).localeCompare(getLatestDate(a.dateIssued)));

  return (
    <section
      id="skills"
      className="section-padding bg-card"
      aria-labelledby="skills-heading"
      tabIndex={-1}
    >
      <div className="section-container">
        <div className="text-center mb-12">
          <MaskedReveal>
            <h2 id="skills-heading" className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              {t('skills.title')} <span className="text-gradient">{t('skills.titleHighlight')}</span>
            </h2>
          </MaskedReveal>
          <AnimatedSection delay={0.08}>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('skills.subtitle')}
            </p>
          </AnimatedSection>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Hard Skills */}
          <AnimatedItem delay={0.08}>
            <article className="group h-full card-elevated card-hairline p-6 sm:p-8 border-t-4 border-t-primary flex flex-col">
              <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                  <div
                    className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors duration-200"
                    aria-hidden="true"
                  >
                    <Wrench size={20} className="text-primary group-hover:text-primary-foreground transition-colors" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-foreground group-hover:text-primary-text transition-colors">
                    {t('skills.technical')}
                  </h3>
                </div>
                <span className="font-mono text-xs text-muted-foreground/75" aria-hidden="true">
                  {String(hardSkills.length).padStart(2, '0')}
                </span>
              </div>
              <ul className="flex flex-wrap gap-2" role="list">
                {hardSkills.map((skill, index) => (
                  <motion.li
                    key={skill._id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      duration: DURATION_FAST + 0.08,
                      delay: prefersReducedMotion ? 0 : clampStagger(index, 0.015, 0.3),
                      ease: EASE_REVEAL,
                    }}
                    className="px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors duration-200"
                  >
                    {skill.name[currentLang]}
                  </motion.li>
                ))}
              </ul>
            </article>
          </AnimatedItem>

          {/* Soft Skills */}
          <AnimatedItem delay={0.16}>
            <article className="group h-full card-elevated card-hairline p-6 sm:p-8 flex flex-col">
              <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                  <div
                    className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors duration-200"
                    aria-hidden="true"
                  >
                    <Users size={20} className="text-primary group-hover:text-primary-foreground transition-colors" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-foreground group-hover:text-primary-text transition-colors">
                    {t('skills.soft')}
                  </h3>
                </div>
                <span className="font-mono text-xs text-muted-foreground/75" aria-hidden="true">
                  {String(softSkills.length).padStart(2, '0')}
                </span>
              </div>
              <ul className="flex flex-wrap gap-2" role="list">
                {softSkills.map((skill, index) => (
                  <motion.li
                    key={skill._id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      duration: DURATION_FAST + 0.08,
                      delay: prefersReducedMotion ? 0 : clampStagger(index, 0.025, 0.25),
                      ease: EASE_REVEAL,
                    }}
                    className="px-4 py-2 rounded-full bg-accent text-accent-foreground text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors duration-200"
                  >
                    {skill.name[currentLang]}
                  </motion.li>
                ))}
              </ul>
            </article>
          </AnimatedItem>
        </div>

        {/* Achievements Editorial Ledger (Uncommon hairlines + Unseen gliding arrow) */}
        <AnimatedSection delay={0.2} className="mt-12 max-w-4xl mx-auto">
          <article className="group/card card-elevated card-hairline p-6 sm:p-8 border-l-4 border-l-primary">
            <h3 className="font-display text-xl font-semibold text-foreground mb-5 group-hover/card:text-primary-text transition-colors">
              {t('skills.achievements')}
            </h3>
            <ul className="flex flex-col" role="list">
              {achievements.map((achievement, index) => {
                const title = achievement.metadata.displayTitle[currentLang];
                const linkText = achievement.metadata.linkText[currentLang];
                const parts = title.split(linkText);
                const dates = formatAchievementYears(achievement.dateIssued);

                return (
                  <li key={achievement._id} className="group">
                    {index > 0 && <HairlineRule delay={clampStagger(index, 0.05, 0.25)} />}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3.5 px-2 -mx-2 rounded-lg hover:bg-secondary/50 transition-colors duration-200">
                      <span className="text-muted-foreground leading-relaxed">
                        {parts.length > 1 ? (
                          <>
                            {parts[0]}
                            <a
                              href={achievement.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-underline text-primary-text font-medium inline-flex items-center gap-1"
                            >
                              <span>{linkText}</span>
                              <ArrowUpRight
                                size={13}
                                className="leading-arrow-glide inline shrink-0"
                                aria-hidden="true"
                              />
                              <span className="sr-only">({t('accessibility.externalLink')})</span>
                            </a>
                            {parts[1]}
                          </>
                        ) : (
                          <>
                            {title} (
                            <a
                              href={achievement.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-underline text-primary-text font-medium inline-flex items-center gap-1"
                            >
                              <span>{linkText}</span>
                              <ArrowUpRight
                                size={13}
                                className="leading-arrow-glide inline shrink-0"
                                aria-hidden="true"
                              />
                              <span className="sr-only">({t('accessibility.externalLink')})</span>
                            </a>
                            )
                          </>
                        )}
                      </span>
                      {dates && (
                        <span className="font-mono text-xs font-medium text-muted-foreground bg-secondary px-2.5 py-1 rounded-md self-start sm:self-center shrink-0">
                          {dates}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </article>
        </AnimatedSection>
      </div>
    </section>
  );
}
