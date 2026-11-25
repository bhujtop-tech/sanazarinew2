'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

const TAGLINE = 'One team from Bhuj plans your trip, books every hotel and stays one phone call away until your family is home.';

// Large statement whose words light up one by one as it scrolls through the screen.
export default function TaglineReveal() {
  const ref = React.useRef<HTMLParagraphElement>(null);
  const words = React.useMemo(() => TAGLINE.split(' '), []);
  const [lit, setLit] = React.useState(0);

  React.useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLit(words.length);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Words start lighting when the block's top passes 85% of the screen, all lit by 35%.
      const start = window.innerHeight * 0.85;
      const end = window.innerHeight * 0.35;
      const progress = (start - rect.top) / (start - end + rect.height * 0.5);
      setLit(Math.round(Math.min(1, Math.max(0, progress)) * words.length));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [words.length]);

  return (
    <section className="px-4 py-20 md:px-8 md:py-24" aria-label="Why travel with Sanzari">
      <p ref={ref} className="mx-auto max-w-[680px] text-4xl font-semibold tracking-tight md:text-5xl">
        {words.map((word, i) => (
          <span
            key={i}
            className={cn(
              'transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
              i < lit ? 'opacity-100' : 'opacity-30'
            )}
          >
            {word}{' '}
          </span>
        ))}
      </p>
    </section>
  );
}
