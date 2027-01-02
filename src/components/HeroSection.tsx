import { MapPin, Linkedin, Github, Mail, Download, ArrowRight, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, useScroll, useTransform, useReducedMotion, useInView } from 'framer-motion';
import { useRef } from 'react';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { LanguageCode, PublicPortfolio } from '@/types/database';
import { CountryBridge } from '@/components/CountryBridge';
import { AnimatedIcon } from '@/components/AnimatedIcon';
import { MaskedReveal, HairlineRule } from '@/components/AnimatedSection';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { formatTextWithEmphasis } from '@/utils/formatText';
import { resolveContactLinks } from '@/utils/contact';
import { scrollToSection } from '@/utils/scroll';
import { DURATION_DRAW, DURATION_REVEAL, DURATION_UI, EASE_REVEAL, EASE_UI } from '@/lib/motion';
import {
  PROFILE_PHOTO_WIDTHS,
  assets,
  buildCloudinaryImageSrcSet,
  buildCloudinaryImageUrl,
  getResumeBaseFilename,
  loadResumePdf,
  resolveResumeUrl,
} from '@/config/assets';

export function HeroSection() {
  const { data: profile } = usePortfolioData();
  if (!profile) return null;
  return <HeroSectionContent profile={profile} />;
}

function HeroSectionContent({ profile }: { profile: PublicPortfolio }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language as LanguageCode;
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const isHeroInView = useInView(sectionRef, { amount: 0.1 });
  const currentResumeUrl = resolveResumeUrl(currentLang, profile.publicResumes);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  // Inner masked parallax on the portrait image only (zero blur-filter recompositing)
  const imageParallaxY = useTransform(scrollYProgress, [0, 1], ['-3%', '6%']);

  const { email, linkedinHref, githubHref } = resolveContactLinks(profile.contact);
  const hasSocialLinks = Boolean(linkedinHref || githubHref || email);
  const nameParts = profile.name.trim().split(/\s+/);
  const firstName = nameParts[0] ?? '';
  const restName = nameParts.slice(1).join(' ');

  const handleDownload = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const result = await loadResumePdf(
      currentLang,
      profile?.publicResumes,
      t('resume.downloadError')
    );
    if (!result) {
      return;
    }

    const url = window.URL.createObjectURL(result.blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `${getResumeBaseFilename(currentLang)}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  };

  return (
    <section
      ref={sectionRef}
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
      aria-labelledby="hero-heading"
    >
      {/* Static lightweight radial atmosphere (replaces GPU-heavy blur-3xl scroll blobs) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'var(--gradient-hero-glow)' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{ background: 'var(--gradient-hero)' }}
        aria-hidden="true"
      />

      {/* Architectural hairline under the header */}
      <div
        className="pointer-events-none hidden lg:block absolute inset-x-8 top-24 bottom-12 max-w-6xl mx-auto"
        aria-hidden="true"
      >
        <HairlineRule immediate delay={0.15} className="opacity-45" />
      </div>

      <div className="section-container relative z-10 pt-24 pb-16">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Text Content */}
          <div className="order-2 lg:order-1 text-center lg:text-left">
            <div className="mb-6">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION_UI + 0.1, ease: EASE_REVEAL }}
                className="icon-scope inline-flex items-center gap-2 badge-primary hover:bg-primary hover:text-primary-foreground"
              >
                <AnimatedIcon icon={MapPin} size={14} staggerIndex={0} />
                <span>{profile.location[currentLang]}</span>
              </motion.div>
            </div>

            <motion.div
              whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
              transition={{ duration: DURATION_UI, ease: EASE_UI }}
              className="w-fit mx-auto lg:mx-0 origin-center lg:origin-left mb-4"
            >
              <MaskedReveal immediate delay={0.08}>
                <h1
                  id="hero-heading"
                  className="font-display text-4xl sm:text-5xl xl:text-6xl font-bold text-foreground tracking-tight leading-[1.08]"
                >
                  {firstName}
                  {restName ? (
                    <>
                      {' '}
                      <span className="text-gradient block w-fit whitespace-nowrap mx-auto lg:mx-0">
                        {restName}
                      </span>
                    </>
                  ) : null}
                </h1>
              </MaskedReveal>
            </motion.div>

            <MaskedReveal immediate delay={0.18} className="mb-4">
              <p
                className="font-display text-xl sm:text-2xl text-foreground/90 font-medium"
                role="doc-subtitle"
              >
                {t('hero.title')}
              </p>
            </MaskedReveal>

            <MaskedReveal immediate delay={0.28} className="mb-8">
              <p className="text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 leading-relaxed">
                {formatTextWithEmphasis(profile.i18n_strings.tagline[currentLang])}
              </p>
            </MaskedReveal>

            {/* CTA Buttons */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION_REVEAL, delay: 0.36, ease: EASE_REVEAL }}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mb-8"
            >
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('contact');
                }}
                className="group icon-scope btn-sweep inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-primary text-primary-foreground font-medium"
                style={{ boxShadow: 'var(--shadow-glow)' }}
              >
                <AnimatedIcon icon={Mail} size={18} staggerIndex={1} />
                <span>{t('hero.getInTouch')}</span>
                <AnimatedIcon
                  icon={ArrowRight}
                  size={16}
                  staggerIndex={2}
                  wrapperClassName="leading-arrow-glide"
                />
              </a>
              <a
                href={currentResumeUrl}
                target="_blank"
                rel="nofollow noopener noreferrer"
                onClick={handleDownload}
                className="group icon-scope btn-sweep inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-secondary text-secondary-foreground font-medium border border-border/80 hover:border-primary/30"
                aria-label={t('accessibility.downloadResume')}
              >
                <AnimatedIcon
                  icon={Download}
                  size={18}
                  staggerIndex={3}
                  wrapperClassName="transition-transform duration-200 group-hover:translate-y-0.5"
                />
                <span>{t('hero.downloadCV')}</span>
              </a>
            </motion.div>

            {/* Social Links — only rendered for populated contact fields */}
            {hasSocialLinks && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: DURATION_REVEAL, delay: 0.44, ease: EASE_REVEAL }}
                className="flex items-center justify-center lg:justify-start gap-3"
                role="group"
                aria-label={t('accessibility.socialLinks')}
              >
                <TooltipProvider delayDuration={300}>
                  {linkedinHref && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <a
                          href={linkedinHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="icon-button icon-scope"
                          aria-label={`LinkedIn - ${t('accessibility.externalLink')}`}
                        >
                          <AnimatedIcon icon={Linkedin} size={18} staggerIndex={4} />
                        </a>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>LinkedIn</p>
                      </TooltipContent>
                    </Tooltip>
                  )}

                  {githubHref && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <a
                          href={githubHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="icon-button icon-scope"
                          aria-label={`GitHub - ${t('accessibility.externalLink')}`}
                        >
                          <AnimatedIcon icon={Github} size={18} staggerIndex={5} />
                        </a>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>GitHub</p>
                      </TooltipContent>
                    </Tooltip>
                  )}

                  {email && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <a
                          href={`mailto:${email}`}
                          className="icon-button icon-scope"
                          aria-label={t('contact.email')}
                        >
                          <AnimatedIcon icon={Mail} size={18} staggerIndex={6} />
                        </a>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Email</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </TooltipProvider>
              </motion.div>
            )}
          </div>

          {/* Profile Image */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: DURATION_REVEAL + 0.1, delay: 0.16, ease: EASE_REVEAL }}
            className="order-1 lg:order-2 flex justify-center lg:justify-end"
          >
            <div className="relative group transition-transform duration-500 hover:-translate-y-1.5">
              {/* SVG-drawn concentric ring around portrait */}
              <svg
                className="pointer-events-none absolute -inset-6 w-[calc(100%+3rem)] h-[calc(100%+3rem)] -rotate-90"
                viewBox="0 0 220 220"
                aria-hidden="true"
              >
                <circle
                  cx="110"
                  cy="110"
                  r="106"
                  fill="none"
                  stroke="hsl(var(--primary) / 0.12)"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
                <motion.circle
                  cx="110"
                  cy="110"
                  r="98"
                  fill="none"
                  stroke="hsl(var(--primary) / 0.3)"
                  strokeWidth="1.5"
                  initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: DURATION_DRAW + 0.2, delay: 0.2, ease: EASE_REVEAL }}
                />
              </svg>

              <div className="relative w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 rounded-full overflow-hidden border-4 border-background shadow-2xl transition-shadow duration-500 group-hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.3)]">
                <motion.div
                  style={prefersReducedMotion ? undefined : { y: imageParallaxY }}
                  className="w-full h-[112%] -mt-[6%]"
                >
                  <img
                    src={buildCloudinaryImageUrl(assets.images.profilePhoto, 864)}
                    srcSet={buildCloudinaryImageSrcSet(assets.images.profilePhoto, PROFILE_PHOTO_WIDTHS)}
                    sizes="(min-width: 1024px) 432px, (min-width: 640px) 360px, 288px"
                    alt={`Portrait of ${profile.name}, a computer engineer wearing a professional suit`}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </motion.div>
              </div>

              {/* International badge centered via plain flex wrapper so Framer transforms do not shift it */}
              <div className="pointer-events-none absolute -bottom-2 inset-x-0 flex justify-center">
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: DURATION_UI + 0.15, delay: 0.5, ease: EASE_REVEAL }}
                  className="pointer-events-auto icon-scope flex items-center px-4 py-2 rounded-full bg-card border border-border shadow-lg"
                  role="img"
                  aria-label={profile.location[currentLang]}
                >
                  <CountryBridge initialDelayMs={550} />
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Hairline scroll cue paused while offscreen */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.65, ease: EASE_REVEAL }}
          className="hidden lg:flex justify-center absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('about');
            }}
            className="group flex flex-col items-center gap-2.5 text-muted-foreground hover:text-foreground transition-colors rounded-md"
          >
            <span className="text-xs font-medium tracking-wide">{t('hero.scrollToExplore')}</span>
            <span className="flex flex-col items-center" aria-hidden="true">
              <span className="relative w-px h-8 bg-border overflow-hidden">
                <motion.span
                  className="absolute top-0 left-0 w-full h-3.5 bg-primary"
                  animate={
                    prefersReducedMotion || !isHeroInView
                      ? { y: 8 }
                      : { y: [-14, 32] }
                  }
                  transition={
                    prefersReducedMotion || !isHeroInView
                      ? { duration: 0 }
                      : { repeat: Infinity, duration: 1.6, ease: EASE_REVEAL, repeatDelay: 0.25 }
                  }
                />
              </span>
              <motion.span
                className="-mt-[7px] relative inline-flex"
                animate={
                  prefersReducedMotion || !isHeroInView
                    ? { y: 0 }
                    : { y: [0, 0, 2, 0, 0] }
                }
                transition={
                  prefersReducedMotion || !isHeroInView
                    ? { duration: 0 }
                    : {
                        repeat: Infinity,
                        duration: 1.6,
                        repeatDelay: 0.25,
                        times: [0, 0.24, 0.44, 0.78, 1],
                        ease: EASE_UI,
                      }
                }
              >
                <ChevronDown size={12} strokeWidth={2} className="text-border" aria-hidden="true" />
                <motion.span
                  className="absolute inset-0 inline-flex"
                  animate={
                    prefersReducedMotion || !isHeroInView
                      ? { opacity: 0 }
                      : { opacity: [0, 0, 1, 0, 0] }
                  }
                  transition={
                    prefersReducedMotion || !isHeroInView
                      ? { duration: 0 }
                      : {
                          repeat: Infinity,
                          duration: 1.6,
                          repeatDelay: 0.25,
                          times: [0, 0.22, 0.38, 0.75, 1],
                          ease: EASE_UI,
                        }
                  }
                >
                  <ChevronDown size={12} strokeWidth={2} className="text-primary" aria-hidden="true" />
                </motion.span>
              </motion.span>
            </span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
