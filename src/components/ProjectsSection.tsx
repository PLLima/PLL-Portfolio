import { Github, Folder, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedSection, AnimatedItem } from '@/components/AnimatedSection';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { LanguageCode } from '@/types/database';
import { formatTextWithEmphasis } from '@/utils/formatText';
import { useColumns } from '@/hooks/useColumns';

export function ProjectsSection() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language as LanguageCode;
  const { data: profile } = usePortfolioData();
  const cols = useColumns();

  if (!profile) return null;

  const projects = profile.projects
    .filter(p => p.metadata.showOnWebsite)
    .sort((a, b) => b.metadata.priorityScore - a.metadata.priorityScore);

  const columns = Array.from({ length: cols }, () => [] as typeof projects);
  projects.forEach((project, index) => {
    columns[index % cols].push(project);
  });

  return (
    <section 
      id="projects" 
      className="py-20 lg:py-32 bg-secondary/30"
      aria-labelledby="projects-heading"
      tabIndex={-1}
    >
      <div className="section-container">
        <AnimatedSection className="text-center mb-16">
          <h2 id="projects-heading" className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
            {t('projects.title')} <span className="text-gradient">{t('projects.titleHighlight')}</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            {t('projects.subtitle')}
          </p>
        </AnimatedSection>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" role="presentation">
          {columns.map((col, colIndex) => (
            <ul key={colIndex} className="flex flex-col gap-6 min-w-0" role="list">
              {col.map((project, index) => {
                const originalIndex = index * cols + colIndex;
                return (
                  <li key={project._id} className="w-full">
                    <AnimatedItem delay={0.1 + originalIndex * 0.1}>
                      <article className="group card-elevated p-6 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:border-primary/20 flex flex-col">
                        <div className="flex items-start justify-between mb-4">
                          <div className="p-3 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors" aria-hidden="true">
                            <Folder size={24} />
                          </div>
                        </div>

                        <h3 className="font-display text-xl font-semibold text-foreground mb-2 group-hover:text-primary-text transition-colors">
                          {project.url ? (
                            <a
                              href={project.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline"
                            >
                              {project.name[currentLang]}
                              <ExternalLink size={14} className="inline-block ml-1.5 align-middle shrink-0" aria-hidden="true" />
                              <span className="sr-only">({t('accessibility.externalLink')})</span>
                            </a>
                          ) : (
                            <span>
                              {project.name[currentLang]}
                            </span>
                          )}
                        </h3>

                        <div className="text-muted-foreground text-sm mb-4 leading-relaxed flex-grow whitespace-pre-line">
                          {formatTextWithEmphasis(project.briefDescription[currentLang])}
                        </div>

                        <ul className="flex flex-wrap gap-2" role="list" aria-label={t('accessibility.technologiesUsed')}>
                          {project.techStackRefs
                            ?.reduce((acc, skillId) => {
                              const skill = profile.skills.find(s => s._id === skillId || s._id === (skillId as { $oid?: string }).$oid);
                              if (skill) acc.push(skill);
                              return acc;
                            }, [] as typeof profile.skills)
                            .sort((a, b) => {
                              if (a.category !== b.category) {
                                return a.category === 'hard_skill' ? -1 : 1;
                              }
                              return a.name[currentLang].localeCompare(b.name[currentLang]);
                            })
                            .map((skill) => (
                              <li
                                key={skill._id}
                                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors duration-300 ${
                                  skill.category === 'hard_skill'
                                    ? 'bg-muted text-muted-foreground group-hover:bg-primary/15 group-hover:text-primary-text'
                                    : 'bg-muted/40 text-muted-foreground/60 group-hover:bg-muted group-hover:text-muted-foreground'
                                }`}
                              >
                                {skill.name[currentLang]}
                              </li>
                            ))}
                        </ul>
                      </article>
                    </AnimatedItem>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>

        <AnimatedSection delay={0.4} className="text-center mt-12">
          <a
            href={`https://${profile.contact.github}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-secondary text-secondary-foreground font-medium hover:bg-primary hover:text-primary-foreground transition-colors"
            aria-label={`${t('projects.viewMore')} - ${t('accessibility.externalLink')}`}
          >
            <Github size={18} aria-hidden="true" />
            {t('projects.viewMore')}
          </a>
        </AnimatedSection>
      </div>
    </section>
  );
}
