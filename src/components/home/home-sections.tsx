'use client';

import * as React from 'react';
import Image from 'next/image';
import { AndroidLogo, AppleLogo, House as Home, Mountains as Mountain, Package as PackageIcon, Phone, MapPin, Envelope as Mail, InstagramLogo as Instagram, YoutubeLogo as Youtube, ArrowUpRight, WhatsappLogo } from '@phosphor-icons/react';
import UpcomingTourCard from '@/components/upcoming-tour-card';
import InstallButton from '@/components/install-button';
import type { Trip } from '@/lib/firebase/trips';
import type { HomePageSettings } from '@/lib/firebase/settings';
import { heroPhotos } from '@/components/hero-section';
import { logAnalyticsEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { DEPARTURES, KASHMIR_WHATSAPP, useToday } from '@/components/kashmir-winter-tour';
import { parseTourDate } from '@/lib/tour-dates';
import { APP_PAGE_URL, INSTAGRAM_URL } from '@/lib/seo';
import { SectionHeader } from './section-header';
import { LOGO_URL } from './home-hero';
import { useSiteImage, useSiteText } from '@/lib/site-content';

const WHATSAPP = 'https://wa.me/916355135992?text=' + encodeURIComponent('Hi Sanzari Tourism, mane tour vishe mahiti joiye che.');
const ADDRESS = 'Office 210, Laxmi Chambers, New Station Road, Bhuj, Kutch';
const MAPS = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Laxmi Chambers, New Station Road, Bhuj');

const GROUP_PHOTOS = ['/images/hero/kashmir-winter.jpg', '/images/hero/dal-lake.jpg', '/images/hero/sonamarg.jpg', '/images/hero/pahalgam.jpg'];

// One Kashmir departure, in the same card style as the tours added from the admin panel.
function KashmirGroupCard({ iso, today, photo }: { iso: string; today: Date | null; photo: string }) {
  const st = useSiteText();
  const date = parseTourDate(iso)!;
  const label = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const days = today ? Math.round((date.getTime() - today.getTime()) / 86400000) : null;
  return (
    <div className="flex h-full flex-col gap-4 rounded-2xl border bg-card p-4 shadow-lg">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
        <div className="min-w-0">
          <h3 className="text-base font-bold">{st('home.kw.title')}</h3>
          <p className="mt-1 text-xs text-muted-foreground">From Bhuj, 9 days</p>
        </div>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-lg font-bold">{label}</p>
          <p className="text-sm text-muted-foreground">
            {days === null ? date.toLocaleDateString('en-IN', { weekday: 'long' }) : days === 1 ? 'Leaves tomorrow' : `Leaves in ${days} days`}
          </p>
        </div>
        <p className="text-right">
          <span className="block text-xs text-muted-foreground">from</span>
          <span className="font-bold">{st('price.sleeper')}</span>
        </p>
      </div>
      <a
        href={`${KASHMIR_WHATSAPP}${encodeURIComponent(` Date: ${label}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => logAnalyticsEvent('kashmir_tour_whatsapp', { from: 'home_groups', date: iso })}
        aria-label={`Ask for seats on ${label} on WhatsApp`}
        className="tap mt-auto flex h-10 items-center justify-center gap-2 rounded-md bg-primary text-sm font-medium text-primary-foreground"
      >
        <WhatsappLogo weight="fill" className="h-4 w-4" /> Ask for seats
      </a>
    </div>
  );
}

// Tours added in the admin panel plus the Kashmir departures. Both drop off by themselves once they leave.
export function UpcomingTours({ tours }: { tours: Trip[] }) {
  const st = useSiteText();
  const today = useToday();
  const taken = new Set(tours.map((t) => parseTourDate(t.startDate)?.getTime()));
  const items = [
    ...tours.map((tour) => ({ key: tour.id, time: parseTourDate(tour.startDate)?.getTime() ?? Infinity, node: <UpcomingTourCard tour={tour} /> })),
    ...DEPARTURES.map((iso, i) => ({ iso, i, time: parseTourDate(iso)!.getTime() }))
      .filter(({ time }) => !taken.has(time) && (!today || time > today.getTime()))
      .map(({ iso, i, time }) => ({
        key: iso,
        time,
        node: <KashmirGroupCard iso={iso} today={today} photo={GROUP_PHOTOS[i % GROUP_PHOTOS.length]} />,
      })),
  ].sort((a, b) => (a.time === b.time ? 0 : a.time - b.time));
  if (items.length === 0) return null;
  return (
    <section id="upcoming-tours" className="scroll-mt-6 py-10 md:scroll-mt-24 md:py-10">
      <div className="md:mx-auto md:max-w-6xl md:px-8">
        <SectionHeader title={st('home.groups.title')} sub={st('home.groups.sub')} />
        <div className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 md:mt-6 md:grid md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] md:gap-4 md:overflow-visible md:px-0">
          {items.map((item) => (
            <div key={item.key} className="w-[75%] shrink-0 snap-start md:w-auto md:max-w-[360px]">
              {item.node}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Who we are, told with our own trip photos instead of big numbers.
function AboutPhoto({ index, fallback, alt, className }: { index: number; fallback: string; alt: string; className?: string }) {
  const src = useSiteImage(`home.about.photo${index + 1}`) || fallback;
  return (
    <div className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
    </div>
  );
}

export function AboutSection() {
  const st = useSiteText();
  return (
    <section className="py-10 md:pb-16 md:pt-10">
      <div className="md:mx-auto md:max-w-6xl md:px-8">
        <div className="grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-center md:gap-12">
          <div className="px-4 md:px-0">
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
              {st('home.about.title')}
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground md:text-base">
              {st('home.about.text')}
            </p>
            <a
              href={MAPS}
              target="_blank"
              rel="noopener noreferrer"
              className="tap mt-6 flex items-start gap-3 rounded-3xl bg-card p-4 ring-1 ring-black/[0.05] dark:ring-white/10 md:max-w-md"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <MapPin className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{st('home.about.visit')}</span>
                <span className="block text-sm text-muted-foreground">{st('site.address') || ADDRESS}</span>
              </span>
              <ArrowUpRight className="h-5 w-5 shrink-0 text-muted-foreground" />
            </a>
          </div>

          {/* Real group photos */}
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
            {heroPhotos.map((photo, i) => (
              <AboutPhoto
                key={photo.id}
                index={i}
                fallback={photo.imageUrl}
                alt={photo.altText}
                className={cn(
                  'relative aspect-[3/4] w-[40%] shrink-0 snap-start overflow-hidden rounded-3xl bg-muted md:w-auto',
                  i % 3 === 1 && 'md:translate-y-8'
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// The customer app: APK for Android; iPhones use the My Trip page.
export function AppSection() {
  const st = useSiteText();
  const button = 'tap inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold';
  return (
    <section id="app" aria-labelledby="app-title" className="scroll-mt-24 px-4 py-6 md:px-0">
      <div className="md:mx-auto md:max-w-6xl md:px-8">
        <div className="flex flex-col gap-5 rounded-3xl bg-card p-5 ring-1 ring-black/[0.05] dark:ring-white/10 md:flex-row md:items-center md:justify-between md:p-6">
          <div className="flex items-center gap-4">
            <span className="flex h-16 shrink-0 items-center rounded-2xl bg-white px-2.5 ring-1 ring-black/[0.06] md:h-20 md:px-3.5">
              <Image src="/images/sanzari-logo.png" alt="Sanzari Tourism" width={111} height={52} className="h-10 w-auto md:h-[52px]" />
            </span>
            <div className="min-w-0">
              <h2 id="app-title" className="text-xl font-bold tracking-tight">{st('home.app.title')}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{st('home.app.sub')}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <a href={APP_PAGE_URL} onClick={() => logAnalyticsEvent('app_download_click', { from: 'home' })} className={cn(button, 'bg-primary text-primary-foreground')}>
              <AndroidLogo weight="fill" className="h-5 w-5" /> {st('home.app.android')}
            </a>
            <a href="/MyTrip/" onClick={() => logAnalyticsEvent('app_iphone_click', { from: 'home' })} className={cn(button, 'bg-muted text-foreground')}>
              <AppleLogo weight="fill" className="h-5 w-5" /> {st('home.app.iphone')}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeFooter({ settings }: { settings?: HomePageSettings['footer'] | null }) {
  const st = useSiteText();
  const email = settings?.email || 'info@sanzaritourism.com';
  const links = [
    { label: 'Kashmir Winter Tour 2026', href: '#kashmir-tour' },
    { label: 'Tour packages', href: '#packages' },
    { label: 'Group departures', href: '#upcoming-tours' },
    { label: 'Kashmir Group Tour from Bhuj', href: '/kashmirgrouptour/' },
    { label: 'Kashmir Private Package', href: '/kashmir-private-package/' },
    { label: 'Kashmir travel blog', href: '/blog/' },
    { label: 'Sanzari Android app', href: APP_PAGE_URL },
  ];

  return (
    <footer id="contact" className="scroll-mt-6 px-3 pb-3 md:px-4 md:pb-4">
      <div className="rounded-3xl bg-[#0f2a20] px-4 pb-6 pt-8 text-white md:rounded-3xl md:px-10 md:pb-6 md:pt-10">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-10 md:grid-cols-[1.3fr_1fr_1fr]">
            <div>
              <span className="inline-flex h-11 items-center overflow-hidden rounded-full bg-white px-4">
                <Image src={LOGO_URL} alt="Sanzari Tourism" width={86} height={40} className="h-8 w-auto" />
              </span>
              <p className="mt-4 max-w-sm text-2xl">{st('home.footer.title')}</p>
              <a
                href={WHATSAPP}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => logAnalyticsEvent('footer_whatsapp')}
                className="tap mt-4 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-semibold text-white"
              >
                {st('home.footer.whatsapp')}
              </a>
            </div>

            <div>
              <p className="text-sm font-medium text-white/50">Contact</p>
              <ul className="mt-3 space-y-3 text-sm">
                <li>
                  <a href="tel:+916355135992" className="flex items-center gap-3 hover:underline">
                    <Phone className="h-4 w-4 text-white/50" /> 63551 35992 <span className="text-white/45">Office</span>
                  </a>
                </li>
                <li>
                  <a href="tel:+917874635992" className="flex items-center gap-3 hover:underline">
                    <Phone className="h-4 w-4 text-white/50" /> 78746 35992 <span className="text-white/45">Rizwan</span>
                  </a>
                </li>
                <li>
                  <a href={`mailto:${email}`} onClick={() => logAnalyticsEvent('contact_email_footer')} className="flex items-center gap-3 break-all hover:underline">
                    <Mail className="h-4 w-4 shrink-0 text-white/50" /> {email}
                  </a>
                </li>
                <li className="flex items-start gap-3 text-white/75">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/50" /> {st('site.address') || ADDRESS}
                </li>
              </ul>
            </div>

            <div>
              <p className="text-sm font-medium text-white/50">Explore</p>
              <ul className="mt-3 space-y-3 text-sm">
                {links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="hover:underline">{l.label}</a>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-center gap-2">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => logAnalyticsEvent('social_instagram_footer')}
                  className="tap flex h-11 w-11 items-center justify-center rounded-full bg-white/10"
                  aria-label="Instagram"
                >
                  <Instagram className="h-5 w-5" />
                </a>
                <a
                  href="https://www.youtube.com/@RizwanKhalifavlog"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => logAnalyticsEvent('social_youtube_footer')}
                  className="tap flex h-11 w-11 items-center justify-center rounded-full bg-white/10"
                  aria-label="YouTube"
                >
                  <Youtube className="h-5 w-5" />
                </a>
                <span className="[&_a]:h-11 [&_a]:rounded-full [&_a]:border-white/20 [&_a]:bg-white/10 [&_a]:text-white">
                  <InstallButton variant="outline" />
                </span>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-4 text-xs text-white/45 md:flex-row md:justify-between">
            <p>{settings?.copyright || '© Sanzari Tourism, Bhuj. Since 1990.'}</p>
            <p>{st('home.footer.line')}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

// App-style floating tab bar for phones.
export function MobileTabBar() {
  const [active, setActive] = React.useState('top');
  // Step aside while the full screen journey map is pinned, so it does not cover the stop card.
  const [hidden, setHidden] = React.useState(false);

  React.useEffect(() => {
    const ids = ['kashmir-tour', 'packages', 'contact'];
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = 'top';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) current = id;
      }
      setActive(current);
      const journey = document.getElementById('journey');
      if (journey) {
        const r = journey.getBoundingClientRect();
        setHidden(r.top <= 0 && r.bottom >= window.innerHeight);
      }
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
  }, []);

  const tabs = [
    { id: 'top', label: 'Home', href: '#top', icon: Home },
    { id: 'kashmir-tour', label: 'Kashmir', href: '#kashmir-tour', icon: Mountain },
    { id: 'book', label: 'Book', href: WHATSAPP, icon: null },
    { id: 'packages', label: 'Trips', href: '#packages', icon: PackageIcon },
    { id: 'contact', label: 'Contact', href: '#contact', icon: Phone },
  ];
  const activeIndex = Math.max(0, tabs.findIndex((t) => t.id === active));

  return (
    <nav
      className={cn(
        'liquid-glass fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-50 rounded-full p-2 transition-transform duration-500 md:hidden',
        hidden && 'translate-y-[150%]'
      )}
      aria-hidden={hidden || undefined}
      aria-label="Main"
    >
      {/* sliding selection pill */}
      <span
        aria-hidden="true"
        className="absolute bottom-2 left-2 top-2 rounded-full bg-white/80 shadow-[0_1px_2px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-500 dark:bg-white/15 dark:shadow-none"
        style={{ width: 'calc((100% - 16px) / 5)', transform: `translateX(${activeIndex * 100}%)` }}
      />
      <ul className="relative grid grid-cols-5 items-center">
        {tabs.map((tab) => {
          if (tab.id === 'book') {
            return (
              <li key={tab.id} className="flex justify-center">
                <a
                  href={tab.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => logAnalyticsEvent('kashmir_tour_whatsapp', { from: 'tab_bar' })}
                  className="tap flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-[#25D366]/40 ring-2 ring-white/70"
                  aria-label="Book on WhatsApp"
                >
                  <WhatsappLogo weight="fill" className="h-6 w-6" aria-hidden="true" />
                </a>
              </li>
            );
          }
          const Icon = tab.icon!;
          const isActive = active === tab.id;
          return (
            <li key={tab.id}>
              <a
                href={tab.href}
                className={cn(
                  'tap flex h-12 flex-col items-center justify-center gap-0.5 rounded-full text-xs transition-colors duration-300',
                  isActive ? 'font-semibold text-[#0f2a20] dark:text-white' : 'font-medium text-foreground/55'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon weight={isActive ? 'fill' : 'regular'} className="h-5 w-5" />
                {tab.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
