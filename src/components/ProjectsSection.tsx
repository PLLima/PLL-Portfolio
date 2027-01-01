import { useMemo, useState } from 'react';
import { Github, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { AnimatedSection, MaskedReveal } from '@/components/AnimatedSection';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import type { LanguageCode, PublicSkill } from '@/types/database';
import { formatTextWithEmphasis } from '@/utils/formatText';
import { resolveContactLinks, buildExternalHref } from '@/utils/contact';
import { cn } from '@/lib/utils';
import {
  DURATION_FAST,
  DURATION_UI,
  EASE_REVEAL,
  EASE_UI,
  SPRING_INDICATOR,
  clampStagger,
} from '@/lib/motion';

function extractSkillId(ref: string | { $oid?: string }): string {
  return typeof ref === 'string' ? ref : ref?.$oid ?? '';
}

function handleSpotlightPointerMove(e: React.PointerEvent<HTMLElement>): void {
  if (e.pointerType !== 'mouse') {
    return;
  }
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
}

export function ProjectsSection() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language as LanguageCode;
  const { data: profile } = usePortfolioData();
  const prefersReducedMotion = useReducedMotion();
  const [activeSkillId, setActiveSkillId] = useState<string>('all');

  const projects = useMemo(() => {
    if (!profile) return [];
    return profile.projects
      .filter((p) => p.metadata.showOnWebsite)
      .sort((a, b) => b.metadata.priorityScore - a.metadata.priorityScore);
  }, [profile]);

  const skillById = useMemo(() => {
    const map = new Map<string, PublicSkill>();
    if (!profile) return map;
    for (const skill of profile.skills) {
      map.set(skill._id, skill);
    }
    return map;
  }, [profile]);

  const projectSkillsMap = useMemo(() => {
    const map = new Map<string, PublicSkill[]>();
    for (const project of projects) {
      const resolved: PublicSkill[] = [];
      for (const rawRef of project.techStackRefs ?? []) {
        const skill = skillById.get(extractSkillId(rawRef));
        if (skill) {
          resolved.push(skill);
        }
      }
      resolved.sort((a, b) => {
        if (a.category !== b.category) {
          return a.category === 'hard_skill' ? -1 : 1;
        }
        return a.name[currentLang].localeCompare(b.name[currentLang]);
      });
      map.set(project._id, resolved);
    }
    return map;
  }, [projects, skillById, currentLang]);

  // Derive top recurring hard_skill tags directly from visible projects (zero schema changes)
  const filterSkills = useMemo(() => {
    if (projects.length < 2) return [];
    const counts = new Map<string, { skill: PublicSkill; count: number }>();

    for (const project of projects) {
      const seen = new Set<string>();
      for (const skill of projectSkillsMap.get(project._id) ?? []) {
        if (skill.category !== 'hard_skill' || seen.has(skill._id)) continue;
        seen.add(skill._id);
        const existing = counts.get(skill._id);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(skill._id, { skill, count: 1 });
        }
      }
    }

    return Array.from(counts.values())
      .filter((entry) => entry.count < projects.length)
      .sort(
        (a, b) =>
          b.count - a.count || a.skill.name[currentLang].localeCompare(b.skill.name[currentLang])
      )
      .slice(0, 5)
      .map((entry) => entry.skill);
  }, [projects, projectSkillsMap, currentLang]);

  if (!profile) return null;

  const effectiveFilterId =
    activeSkillId !== 'all' && filterSkills.some((s) => s._id === activeSkillId)
      ? activeSkillId
      : 'all';

  const filteredProjects =
    effectiveFilterId === 'all'
      ? projects
      : projects.filter((project) =>
          (projectSkillsMap.get(project._id) ?? []).some((s) => s._id === effectiveFilterId)
        );

  const shouldSpanFeatured =
    effectiveFilterId === 'all' &&
    filteredProjects.length >= 5 &&
    filteredProjects.length % 3 === 2;

  const { githubHref } = resolveContactLinks(profile.contact);

  return (
    <section
      id="projects"
      className="py-20 lg:py-32 bg-secondary/30"
      aria-labelledby="projects-heading"
      tabIndex={-1}
    >
      <div className="section-container">
        <div className="text-center mb-12">
          <MaskedReveal>
            <h2 id="projects-heading" className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              {t('projects.title')} <span className="text-gradient">{t('projects.titleHighlight')}</span>
            </h2>
          </MaskedReveal>
          <AnimatedSection delay={0.08}>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('projects.subtitle')}
            </p>
          </AnimatedSection>
        </div>

        {/* Derived Tech-Stack Filter Bar (Active Theory / Unseen style) */}
        {filterSkills.length >= 2 && (
          <AnimatedSection
            delay={0.12}
            className="flex flex-wrap items-center justify-between gap-4 mb-10 pb-4 border-b border-border/80"
          >
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label={t('projects.filterLabel')}
            >
              {[
                { id: 'all', label: t('projects.filterAll') },
                ...filterSkills.map((skill) => ({ id: skill._id, label: skill.name[currentLang] })),
              ].map((option) => {
                const isSelected = effectiveFilterId === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setActiveSkillId(option.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      'relative px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors duration-200',
                      isSelected
                        ? 'text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground bg-card/80 border border-border'
                    )}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="projects-filter-pill"
                        transition={prefersReducedMotion ? { duration: 0 } : SPRING_INDICATOR}
                        className="absolute inset-0 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{option.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="font-mono text-xs text-muted-foreground tracking-wider" aria-live="polite">
              {t('projects.showingCount')
                .replace('{count}', String(filteredProjects.length).padStart(2, '0'))
                .replace('{total}', String(projects.length).padStart(2, '0'))}
            </span>
          </AnimatedSection>
        )}

        {/* Responsive Architectural Project Grid */}
        <motion.ul
          layout={!prefersReducedMotion}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          role="list"
          aria-label={t('accessibility.projectsSection')}
        >
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project, index) => {
              const skills = projectSkillsMap.get(project._id) ?? [];
              const projectHref = buildExternalHref(project.url);
              const isFeatured = effectiveFilterId === 'all' && index === 0;

              return (
                <motion.li
                  key={project._id}
                  layout={!prefersReducedMotion ? 'position' : false}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  transition={{
                    duration: DURATION_UI,
                    delay: prefersReducedMotion ? 0 : clampStagger(index, 0.05, 0.25),
                    ease: EASE_REVEAL,
                    layout: { duration: DURATION_FAST + 0.1, ease: EASE_UI },
                  }}
                  className={cn('w-full h-full', isFeatured && shouldSpanFeatured && 'lg:col-span-2')}
                >
                  <article
                    onPointerMove={prefersReducedMotion ? undefined : handleSpotlightPointerMove}
                    className={cn(
                      'group card-elevated card-hairline card-spotlight p-6 h-full flex flex-col',
                      isFeatured && 'border-primary/25'
                    )}
                  >
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="font-mono text-xs font-medium tracking-wider text-muted-foreground group-hover:text-primary-text transition-colors"
                          aria-hidden="true"
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        {isFeatured && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-accent text-accent-foreground">
                            {t('projects.featured')}
                          </span>
                        )}
                      </div>

                      {/* Dot-to-arrow external link cue (Lusion style) */}
                      {projectHref ? (
                        <span className="dot-arrow-cue" aria-hidden="true">
                          <span className="dot-arrow-cue-dot" />
                          <ArrowUpRight size={16} className="dot-arrow-cue-icon" />
                        </span>
                      ) : (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-border"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <h3 className="font-display text-xl font-semibold text-foreground mb-2.5 group-hover:text-primary-text transition-colors">
                      {projectHref ? (
                        <a
                          href={projectHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline decoration-primary/75 underline-offset-4 hover:underline"
                        >
                          {project.name[currentLang]}
                          <ArrowUpRight
                            size={14}
                            className="inline-block ml-1.5 align-middle shrink-0"
                            aria-hidden="true"
                          />
                          <span className="sr-only">({t('accessibility.externalLink')})</span>
                        </a>
                      ) : (
                        <span>{project.name[currentLang]}</span>
                      )}
                    </h3>

                    <div className="text-muted-foreground text-sm mb-5 leading-relaxed flex-grow whitespace-pre-line">
                      {formatTextWithEmphasis(project.briefDescription[currentLang])}
                    </div>

                    <ul className="flex flex-wrap gap-2" role="list" aria-label={t('accessibility.technologiesUsed')}>
                      {skills.map((skill) => (
                        <li
                          key={skill._id}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-200 ${
                            skill.category === 'hard_skill'
                              ? 'bg-muted text-muted-foreground group-hover:bg-primary/15 group-hover:text-primary-text'
                              : 'bg-muted/40 text-muted-foreground/70 group-hover:bg-muted group-hover:text-muted-foreground'
                          }`}
                        >
                          {skill.name[currentLang]}
                        </li>
                      ))}
                    </ul>
                  </article>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>

        {githubHref && (
          <AnimatedSection delay={0.2} className="text-center mt-12">
            <a
              href={githubHref}
              target="_blank"
              rel="noopener noreferrer"
              className="group btn-sweep inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-secondary text-secondary-foreground font-medium border border-border/80 hover:bg-primary hover:text-primary-foreground hover:border-primary"
              aria-label={`${t('projects.viewMore')} - ${t('accessibility.externalLink')}`}
            >
              <Github size={18} aria-hidden="true" />
              <span>{t('projects.viewMore')}</span>
              <ArrowUpRight size={16} className="leading-arrow-glide" aria-hidden="true" />
            </a>
          </AnimatedSection>
        )}
      </div>
    </section>
  );
}
