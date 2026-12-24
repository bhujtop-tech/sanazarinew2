'use client';

import * as React from 'react';
import Image from 'next/image';
import { ArrowRight, Phone } from '@phosphor-icons/react';
import type { HomePageSettings } from '@/lib/firebase/settings';
import { heroPhotos } from '@/components/hero-section';
import { KASHMIR_WHATSAPP, useNextDepartureLabel } from '@/components/kashmir-winter-tour';
import { ThemeToggle } from '@/components/theme-toggle';
import { logAnalyticsEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { useSiteImage, useSiteText } from '@/lib/site-content';

export const LOGO_URL =
  '/images/sanzari-logo.png';

const HERO_IMAGE =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Sonmarg_rishav7336.jpg/1280px-Sonmarg_rishav7336.jpg';

const NAV = [
  { label: 'Kashmir 2026', href: '#kashmir-tour' },
  { label: 'Packages', href: '#packages' },
  { label: 'Group dates', href: '#upcoming-tours' },
  { label: 'Contact', href: '#contact' },
];

// Scroll position, read at most once per frame.
function useScrollY(max = 600) {
  const [y, setY] = React.useState(0);
  React.useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setY(Math.min(window.scrollY, max));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [max]);
  return y;
}

// Section currently under the nav, so the menu can mark where you are.
function useActiveSection(ids: string[]) {
  const [active, setActive] = React.useState('');
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);
  return active;
}

const NAV_IDS = ['kashmir-tour', 'packages', 'upcoming-tours', 'contact'];

// Floating pill navigation for desktop; turns solid once you scroll past the hero top.
export function HomeNav() {
  const st = useSiteText();
  const y = useScrollY(100);
  const solid = y > 40;
  const active = useActiveSection(NAV_IDS);
  return (
    <header className="fixed inset-x-0 top-4 z-50 hidden justify-center px-6 md:flex">
      <nav
        className={cn(
          'flex items-center gap-6 rounded-full py-2 pl-2 pr-2 transition-colors duration-300',
          solid ? 'bg-background/85 shadow-lg shadow-black/5 ring-1 ring-black/5 backdrop-blur-xl dark:ring-white/10' : 'bg-white/15 backdrop-blur-md'
        )}
        aria-label="Main"
      >
        <a href="#top" className="flex h-10 items-center overflow-hidden rounded-full bg-white px-4">
          <Image src={LOGO_URL} alt="Sanzari Tourism" width={86} height={40} className="h-8 w-auto" />
        </a>
        <ul className="flex items-center gap-1">
          {NAV.map((item) => {
            const isActive = active === item.href.slice(1);
            return (
            <li key={item.href}>
              <a
                href={item.href}
                aria-current={isActive ? 'location' : undefined}
                className={cn(
                  'rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-300',
                  solid ? 'text-foreground/75 hover:bg-muted' : 'text-white/90 hover:bg-white/15',
                  isActive && (solid ? 'bg-muted text-foreground' : 'bg-white/20 text-white')
                )}
              >
                {item.label}
              </a>
            </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-2">
          <span className={cn('rounded-full', !solid && '[&_button]:text-white [&_button:hover]:bg-white/15')}>
            <ThemeToggle />
          </span>
          <a
            href={KASHMIR_WHATSAPP}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => logAnalyticsEvent('kashmir_tour_whatsapp', { from: 'nav' })}
            className="rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white"
          >
            {st('home.nav.whatsapp')}
          </a>
        </div>
      </nav>
    </header>
  );
}

function NextGroupCard({ className }: { className?: string }) {
  const next = useNextDepartureLabel();
  const st = useSiteText();
  const photo = useSiteImage('home.next.image');
  return (
    <a
      href="#kashmir-tour"
      onClick={() => logAnalyticsEvent('hero_cta_click', { target: 'next_group_card' })}
      className={cn('tap flex items-center gap-4 rounded-3xl bg-[#0f2a20] p-3 pr-3 text-white', className)}
    >
      <span className="relative h-[88px] w-[76px] shrink-0 overflow-hidden rounded-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo || heroPhotos[1].imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-[#9be7b8]">{next ? `Next group · ${next}` : 'Group tour'}</span>
        <span className="mt-0.5 block font-semibold">{st('home.next.title')}</span>
        <span lang="gu" className="block text-sm text-white/60">{st('home.next.gu')}</span>
        <span className="mt-0.5 block text-sm">
          <span className="font-semibold">{st('price.sleeper')}</span> <span className="text-white/55">{st('home.next.per')}</span>
        </span>
      </span>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0f2a20]">
        <ArrowRight className="h-5 w-5" />
      </span>
    </a>
  );
}

export default function HomeHero({ settings }: { settings?: HomePageSettings['hero'] }) {
  const y = useScrollY();
  const st = useSiteText();
  const heroImage = useSiteImage('home.hero.image');
  const title = st('home.hero.title') || (settings?.title ? `${settings.title} ${settings.titleGradient || ''}`.trim() : 'Discover Incredible India');
  const words = title.split(/s+/);
  const [line1, line2] = words.length > 2 ? [words.slice(0, -2).join(' '), words.slice(-2).join(' ')] : [title, ''];

  return (
    <section className="md:px-4 md:pt-4">
      <div className="relative overflow-hidden rounded-b-3xl bg-[#0f2a20] text-white md:rounded-3xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroImage || HERO_IMAGE}
          alt="Sonamarg valley, Kashmir"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover will-change-transform"
          style={{ transform: `translateY(${y * 0.3}px) scale(${1.04 + y / 5000})` }}
        />
        <div className="absolute inset-0 bg-black/40" />

        <div className="relative flex min-h-[600px] flex-col px-4 pb-24 pt-[calc(env(safe-area-inset-top,0px)+1rem)] md:min-h-[clamp(460px,66svh,620px)] md:px-10 md:pb-9 md:pt-24 lg:px-12">
          {/* Phone top bar */}
          <div className="flex items-center justify-between md:hidden">
            <span className="flex h-11 items-center overflow-hidden rounded-full bg-white px-4">
              <Image src={LOGO_URL} alt="Sanzari Tourism" width={86} height={40} className="h-8 w-auto" priority />
            </span>
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 backdrop-blur-md [&_button]:text-white [&_button:hover]:bg-transparent">
                <ThemeToggle />
              </span>
              <a href="tel:+916355135992" className="tap flex h-10 w-10 items-center justify-center rounded-full bg-white/20 backdrop-blur-md" aria-label="Call Sanzari Tourism">
                <Phone className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-[680px]">
              <p lang="gu" className="text-lg text-white/85">{st('home.hero.greet')}</p>
              <h1 className="mt-1 max-w-[680px] bg-gradient-to-r from-white to-[#9B9B9B] bg-clip-text pb-1 text-4xl font-semibold tracking-tight text-transparent sm:text-5xl md:text-5xl lg:text-6xl">
                {line1}
                {line2 && <br />}
                {line2}
              </h1>
              <p className="mt-4 max-w-[680px] text-base text-white/80 md:mt-2">
                {st('home.hero.sub')}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#kashmir-tour"
                  onClick={() => logAnalyticsEvent('hero_cta_click', { target: 'kashmir_tour' })}
                  className="tap cta-shine inline-flex items-center gap-3 rounded-full bg-white py-2 pl-6 pr-2 font-semibold text-[#0f2a20]"
                >
                  {st('home.hero.cta')}
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <ArrowRight className="h-5 w-5" />
                  </span>
                </a>

              </div>
            </div>
            <NextGroupCard className="hidden w-[380px] shrink-0 bg-black/35 ring-1 ring-white/15 backdrop-blur-xl md:flex" />
          </div>
        </div>
      </div>

      {/* Phone: card that overlaps the photo, like an app sheet */}
      <div className="relative -mt-16 px-4 md:hidden">
        <NextGroupCard className="shadow-xl shadow-black/15" />
      </div>
    </section>
  );
}
