import { lazy, Suspense, useEffect, useMemo, useRef } from 'react';
import { LucideProps, HelpCircle } from 'lucide-react';
import dynamicIconImports from 'lucide-react/dynamicIconImports';

interface IconProps extends Omit<LucideProps, 'ref'> {
  name: string;
  /** Enables universal stroke-length measurement for hover path-retrace animations. */
  animateStroke?: boolean;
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

/**
 * Prepares any stroke-based Lucide SVG for proportional `stroke-dashoffset` animations
 * by measuring each geometry child's exact path length once upon render.
 */
export function stampSvgStrokeLengths(container: HTMLElement): void {
  const shapes = container.querySelectorAll(
    'svg path, svg circle, svg rect, svg line, svg polyline, svg polygon, svg ellipse'
  );

  shapes.forEach((shape, index) => {
    const geom = shape as SVGGeometryElement;
    if (typeof geom.getTotalLength !== 'function') {
      return;
    }

    try {
      const length = geom.getTotalLength();
      if (Number.isFinite(length) && length > 0) {
        geom.style.setProperty('--path-len', `${Math.ceil(length)}`);
        geom.style.setProperty('--path-idx', `${index}`);
        geom.setAttribute('data-stroke-ready', 'true');
      }
    } catch {
      // Ignore detached or non-measurable SVG nodes
    }
  });
}

const DynamicIcon = ({ name, animateStroke = false, ...props }: IconProps) => {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const isValidIcon = name in dynamicIconImports;

  const LucideIcon = useMemo(() => {
    if (!isValidIcon) {
      return null;
    }
    return getLazyLucideIcon(name as keyof typeof dynamicIconImports);
  }, [isValidIcon, name]);

  useEffect(() => {
    if (!animateStroke || !wrapperRef.current) {
      return;
    }

    const node = wrapperRef.current;
    stampSvgStrokeLengths(node);

    if (typeof MutationObserver === 'undefined') {
      return;
    }

    const observer = new MutationObserver(() => {
      stampSvgStrokeLengths(node);
    });
    observer.observe(node, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [animateStroke, name]);

  if (!LucideIcon) {
    return (
      <span ref={wrapperRef} className="inline-flex items-center justify-center">
        <HelpCircle {...props} />
      </span>
    );
  }

  return (
    <span ref={wrapperRef} className="inline-flex items-center justify-center">
      <Suspense fallback={<HelpCircle {...props} className="opacity-0" />}>
        <LucideIcon {...props} />
      </Suspense>
    </span>
  );
};

export default DynamicIcon;
