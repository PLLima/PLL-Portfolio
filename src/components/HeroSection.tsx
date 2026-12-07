import { ArrowDown, MapPin, Linkedin, Github, Mail, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { LanguageCode } from '@/types/database';

import { Typewriter } from '@/components/Typewriter';
import { CountryFlag } from '@/components/CountryFlag';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { assets } from '@/config/assets';

const resumeUrls: Record<string, string> = {
  en: assets.resumes.en,
  pt: assets.resumes.pt,
  fr: assets.resumes.fr,
};

export function HeroSection() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language as LanguageCode;
  const currentResumeUrl = resumeUrls[currentLang] || resumeUrls.en;
  const sectionRef = useRef<HTMLElement>(null);
  const { data: profile } = usePortfolioData();
  
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"]
  });
  
  const backgroundY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const decorativeY1 = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const decorativeY2 = useTransform(scrollYProgress, [0, 1], ["0%", "40%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  if (!profile) return null;

  const handleDownload = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    try {
      const response = await fetch(currentResumeUrl);
      if (!response.ok) throw new Error('Network response was not ok');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = currentLang === 'en' ? 'Resume_EN.pdf' : currentLang === 'pt' ? 'Curriculo_PT-BR.pdf' : 'CV_FR.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed, opening in new tab instead', error);
      window.open(currentResumeUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <section 
      ref={sectionRef}
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
      aria-labelledby="hero-heading"
    >
      {/* Background gradient - decorative with parallax */}
      <motion.div 
        className="absolute inset-0 opacity-30"
        style={{ background: 'var(--gradient-hero)', y: backgroundY }}
        aria-hidden="true"
      />
      
      {/* Decorative elements with parallax - hidden from screen readers */}
      <motion.div 
        className="absolute top-20 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl" 
        style={{ y: decorativeY1 }}
        aria-hidden="true" 
      />
      <motion.div 
        className="absolute bottom-20 right-10 w-96 h-96 bg-primary/10 rounded-full blur-3xl" 
        style={{ y: decorativeY2 }}
        aria-hidden="true" 
      />

      <div className="section-container relative z-10 pt-24 pb-16">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Text Content */}
          <div className="order-2 lg:order-1 text-center lg:text-left">
            <div className="mb-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 badge-primary hover:bg-primary hover:text-primary-foreground transition-colors cursor-default"
              >
                <MapPin size={14} aria-hidden="true" />
                <span>{profile.location[currentLang]}</span>
              </motion.div>
            </div>

            <motion.h1
              id="hero-heading"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ scale: 1.08 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-4 cursor-default inline-block origin-center lg:origin-left"
            >
              {profile.name.split(' ')[0]}{' '}
              <span className="text-gradient">{profile.name.split(' ').slice(1).join(' ')}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="font-display text-xl sm:text-2xl text-foreground/90 font-medium mb-4"
              role="doc-subtitle"
            >
              {t('hero.title')}
            </motion.p>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.3 }}
              className="text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 mb-8 min-h-[1.75rem]"
            >
              <Typewriter text={profile.i18n_strings.tagline[currentLang]} delay={0.8} speed={35} />
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mb-8"
            >
              <a
                href="#contact"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-primary-foreground font-medium hover:opacity-90 transition-all duration-300"
                style={{ boxShadow: 'var(--shadow-glow)' }}
              >
                <Mail size={18} aria-hidden="true" />
                {t('hero.getInTouch')}
              </a>
              <a
                href={currentResumeUrl}
                target="_blank"
                rel="nofollow noopener noreferrer"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-secondary text-secondary-foreground font-medium hover:bg-muted transition-colors"
                aria-label={t('accessibility.downloadResume')}
              >
                <Download size={18} aria-hidden="true" />
                {t('hero.downloadCV')}
              </a>
            </motion.div>

            {/* Social Links */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="flex items-center justify-center lg:justify-start gap-3"
              role="group"
              aria-label={t('accessibility.socialLinks')}
            >
              <TooltipProvider delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <a
                      href={`https://${profile.contact.linkedin}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="icon-button"
                      aria-label={`LinkedIn - ${t('accessibility.externalLink')}`}
                    >
                      <Linkedin size={18} aria-hidden="true" />
                    </a>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>LinkedIn</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <a
                      href={`https://${profile.contact.github}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="icon-button"
                      aria-label={`GitHub - ${t('accessibility.externalLink')}`}
                    >
                      <Github size={18} aria-hidden="true" />
                    </a>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>GitHub</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <a
                      href={`mailto:${profile.contact.email || 'contact@pllima.com'}`}
                      className="icon-button"
                      aria-label="Email"
                    >
                      <Mail size={18} aria-hidden="true" />
                    </a>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Email</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </motion.div>
          </div>

          {/* Profile Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="order-1 lg:order-2 flex justify-center lg:justify-end"
          >
            <div className="relative group transition-transform duration-500 hover:-translate-y-2">
              {/* Decorative ring - hidden from screen readers */}
              <div className="absolute -inset-4 rounded-full border-2 border-primary/20 animate-pulse" aria-hidden="true" />
              <div className="absolute -inset-8 rounded-full border border-primary/10" aria-hidden="true" />
              
              <div 
                className="relative w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 rounded-full overflow-hidden border-4 border-background shadow-2xl transition-shadow duration-500 group-hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.3)]"
              >
                <img
                  src={assets.images.profilePhoto}
                  alt={`Portrait of ${profile.name}, a computer engineer wearing a professional suit`}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
              </div>

              {/* International badge - decorative but with accessible text */}
              <div 
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border shadow-lg"
                role="img"
                aria-label={profile.location[currentLang]}
              >
                <CountryFlag code="br" className="w-5 h-[15px]" />
                <span className="text-sm font-medium text-muted-foreground" aria-hidden="true">→</span>
                <CountryFlag code="fr" className="w-5 h-[15px]" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator - hidden on mobile/tablet */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 1 }}
          className="hidden lg:block absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce"
        >
          <a
            href="#about"
            className="flex flex-col items-center gap-2 text-muted-foreground hover:text-foreground transition-colors rounded-md"
          >
            <span className="text-xs font-medium">{t('hero.scrollToExplore')}</span>
            <ArrowDown size={20} aria-hidden="true" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
