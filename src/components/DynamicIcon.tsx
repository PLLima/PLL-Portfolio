import { lazy, Suspense, useMemo, useRef } from 'react';
import { LucideProps, HelpCircle } from 'lucide-react';
import dynamicIconImports from 'lucide-react/dynamicIconImports';
import { stampSvgStrokeLengths, useIconStrokeDraw } from '@/components/AnimatedIcon';

export { stampSvgStrokeLengths };

interface IconProps extends Omit<LucideProps, 'ref'> {
  name: string;
  /** Enables universal stroke-length measurement for hover/touch path-retrace animations. */
  animateStroke?: boolean;
  /** Optional index for touch scroll-in stagger. */
  staggerIndex?: number;
}

const iconComponentCache = new Map<
  keyof typeof dynamicIconImports,
  React.LazyExoticComponent<React.ComponentType<LucideProps>>
>();

function getLazyLucideIcon(name: keyof typeof dynamicIconImports) {
  let cached = iconComponentCache.get(name);
  if (!cached) {
    cached = lazy(dynamicIconImports[name]);
    iconComponentCache.set(name, cached);
  }
  return cached;
}

const DynamicIcon = ({ name, animateStroke = false, staggerIndex = 0, ...props }: IconProps) => {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const isValidIcon = name in dynamicIconImports;

  const LucideIcon = useMemo(() => {
    if (!isValidIcon) {
      return null;
    }
    return getLazyLucideIcon(name as keyof typeof dynamicIconImports);
  }, [isValidIcon, name]);

  useIconStrokeDraw(wrapperRef, {
    staggerIndex,
    observeMutations: animateStroke,
    depKey: animateStroke ? name : undefined,
  });

  const wrapperClass = animateStroke
    ? 'animated-icon inline-flex items-center justify-center'
    : 'inline-flex items-center justify-center';

  if (!LucideIcon) {
    return (
      <span ref={wrapperRef} className={wrapperClass}>
        <HelpCircle {...props} />
      </span>
    );
  }

  return (
    <span ref={wrapperRef} className={wrapperClass}>
      <Suspense fallback={<HelpCircle {...props} className="opacity-0" />}>
        <LucideIcon {...props} />
      </Suspense>
    </span>
  );
};

export default DynamicIcon;
