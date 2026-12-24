'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  Check,
  Phone,
  Play,
  Train,
  X,
  MapPin,
  Moon,
  Mountains,
  ForkKnife,
  CalendarBlank,
  WhatsappLogo,
  SpeakerSimpleSlash,
  CaretLeft,
  CaretRight,
  Pause,
  Quotes,
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { logAnalyticsEvent } from '@/lib/analytics';
import { Reveal } from '@/components/home/reveal';
import JourneyMap from './journey-map';
import { GoogleReviews } from '@/components/google-reviews';
import { Snowfall } from './snowfall';
import { LOGO_URL } from '@/components/home/home-hero';
import { useImageSrc, useSiteL, useSiteText } from '@/lib/site-content';
import { DEPARTURES, ROUTE, PHONES, REEL_SRC, REEL_POSTER, ReelFullscreen } from '@/components/kashmir-winter-tour';

// Landing page for the Kashmir Winter Tour 2026 group departures from Bhuj.
// One offer, one action: book a seat on WhatsApp. Every string comes in English and simple Gujarati.

/* ---------- Language ---------- */

type Lang = 'en' | 'gu';
type L = { en: string; gu: string };

const LangContext = React.createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });

function useLang() {
  const { lang } = React.useContext(LangContext);
  const ov = useSiteL();
  const t = React.useCallback((l: L) => ov(l, lang), [lang, ov]);
  return { lang, t, locale: lang === 'gu' ? 'gu-IN' : 'en-IN' };
}

const LANG_KEY = 'kgt-lang';

function LanguageToggle() {
  const { lang, setLang } = React.useContext(LangContext);
  const options: { id: Lang; label: string; name: string }[] = [
    { id: 'en', label: 'EN', name: 'English' },
    { id: 'gu', label: 'ગુજ', name: 'ગુજરાતી' },
  ];
  return (
    <div role="radiogroup" aria-label="Language / ભાષા" className="relative flex rounded-full bg-black/[0.05] p-1">
      <span
        aria-hidden="true"
        className={cn(
          'absolute bottom-1 left-1 top-1 w-12 rounded-full bg-white shadow-sm transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          lang === 'gu' && 'translate-x-full'
        )}
      />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={lang === o.id}
          aria-label={o.name}
          lang={o.id}
          onClick={() => {
            setLang(o.id);
            logAnalyticsEvent('kashmir_tour_language', { page: 'kashmirgrouptour', lang: o.id });
          }}
          className={cn(
            'relative z-10 w-12 rounded-full py-1 text-sm font-semibold transition-colors duration-300',
            lang === o.id ? 'text-black' : 'text-black/50'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Shared helpers ---------- */

const WA_BASE = `https://wa.me/${PHONES[0].wa}?text=`;
const waLink = (extra = '') =>
  WA_BASE + encodeURIComponent(`Hi Sanzari Tourism, mane Kashmir Group Tour 2026 (Bhuj thi) ma seat book karvi che.${extra}`);

const toDate = (iso: string) => new Date(`${iso}T00:00:00`);

// Wikimedia thumbnails in ROUTE are 330px; ask for a larger standard size (Wikimedia only serves fixed steps).
const big = (src: string) => src.replace('/330px-', '/500px-');

const ease = 'ease-[cubic-bezier(0.22,1,0.36,1)]';
const card = 'rounded-3xl bg-white ring-1 ring-black/[0.06]';

function useToday() {
  const [today, setToday] = React.useState<Date | null>(null);
  React.useEffect(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    setToday(d);
  }, []);
  return today;
}

function useNextDeparture() {
  const today = useToday();
  return today ? DEPARTURES.find((iso) => toDate(iso) > today) : undefined;
}

function track(name: string, params: Record<string, string> = {}) {
  logAnalyticsEvent(name, { page: 'kashmirgrouptour', ...params });
}

const PER_PERSON: L = { en: 'per person', gu: 'વ્યક્તિ દીઠ' };
const BOOK_SEAT: L = { en: 'Book a seat', gu: 'સીટ બુક કરો' };
const ADDRESS: L = {
  en: 'Office 210, Laxmi Chambers, New Station Road, Bhuj, Kutch',
  gu: 'ઓફિસ 210, લક્ષ્મી ચેમ્બર્સ, ન્યૂ સ્ટેશન રોડ, ભુજ, કચ્છ',
};
const NOT_INCLUDED: L[] = [
  { en: 'Shikara', gu: 'શિકારા' },
  { en: 'Gondola', gu: 'ગોંડોલા' },
  { en: 'Horse ride', gu: 'ઘોડેસવારી' },
  { en: 'Union cab', gu: 'યુનિયન કેબ' },
  { en: 'Garden entry', gu: 'ગાર્ડન એન્ટ્રી' },
  { en: 'Shopping', gu: 'શોપિંગ' },
  { en: 'Personal expenses', gu: 'અંગત ખર્ચ' },
];
const NIGHTS: Record<string, L> = {
  '3 nights': { en: '3 nights', gu: '3 રાત' },
  '2 nights': { en: '2 nights', gu: '2 રાત' },
  '1 night': { en: '1 night', gu: '1 રાત' },
};


// Hero photo drifts slower than the page for a little depth.
function useParallax() {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = Math.min(window.scrollY, window.innerHeight);
      el.style.transform = `translate3d(0, ${(y * -0.12).toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
  return ref;
}

// Card that leans toward a mouse pointer. Touch screens get no tilt.
function TiltCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(800px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-4px)`;
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = '';
  };
  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn('transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transform-none', className)}
    >
      {children}
    </div>
  );
}

/* ---------- Nav ---------- */

const NAV: { label: L; href: string }[] = [
  { label: { en: 'Dates', gu: 'તારીખ' }, href: '#dates' },
  { label: { en: 'Journey', gu: 'સફર' }, href: '#journey' },
  { label: { en: 'Day by day', gu: 'કાર્યક્રમ' }, href: '#days' },
  { label: { en: 'Price', gu: 'ભાવ' }, href: '#price' },
  { label: { en: 'FAQ', gu: 'પ્રશ્નો' }, href: '#faq' },
];

function Nav() {
  const { t } = useLang();
  const [solid, setSolid] = React.useState(false);
  React.useEffect(() => {
    const sentinel = document.getElementById('top-sentinel');
    if (!sentinel) return;
    const observer = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting));
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <header className="fixed inset-x-0 top-4 z-50 flex justify-center px-4 md:top-6">
      <nav
        aria-label="Kashmir tour"
        className={cn(
          'flex w-full max-w-4xl items-center justify-between gap-2 rounded-full p-2 backdrop-blur-xl transition-colors duration-300 md:gap-4',
          solid ? 'bg-white/85 shadow-lg shadow-black/5 ring-1 ring-black/[0.06]' : 'bg-white/60'
        )}
      >
        <a href="/" className="tap flex h-10 shrink-0 items-center overflow-hidden rounded-full bg-white px-3 md:px-4" aria-label="Sanzari Tourism home">
          <Image src={LOGO_URL} alt="Sanzari Tourism" width={86} height={40} className="h-7 w-auto" />
        </a>
        <ul className="hidden items-center gap-6 text-sm font-medium lg:flex">
          {NAV.map((n) => (
            <li key={n.href}>
              <a href={n.href} className="text-black/60 transition-colors duration-300 hover:text-black">
                {t(n.label)}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <a href="#book" className="tap hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground sm:block">
            {t(BOOK_SEAT)}
          </a>
          <a
            href={`tel:${PHONES[0].tel}`}
            onClick={() => track('kashmir_tour_call', { from: 'nav' })}
            className="tap flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground sm:hidden"
            aria-label={`Call ${PHONES[0].display}`}
          >
            <Phone className="h-5 w-5" />
          </a>
        </div>
      </nav>
    </header>
  );
}

/* ---------- Hero ---------- */

// Kashmir photos for the hero slideshow (Wikimedia Commons, saved locally).
const HERO_SLIDES = ['/images/hero/kashmir-winter.jpg', '/images/hero/sonamarg.jpg', '/images/hero/pahalgam.jpg', '/images/hero/dal-lake.jpg'];

// Index of the current slide, moving on every few seconds (stays put for reduced motion).
function useSlideshow(count: number, ms = 5000) {
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % count), ms);
    return () => window.clearInterval(id);
  }, [count, ms]);
  return i;
}
const delay = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;

// Compact reel card: a muted preview that plays while on screen, tap for full screen with sound.
function ReelCard({ onOpen }: { onOpen: () => void }) {
  const { t } = useLang();
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.pause();
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? video.play().catch(() => {}) : video.pause()),
      { threshold: 0.3 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        card,
        // Phones: one tall 9:16 card, video fills it, title and play button over the bottom.
        'tap group relative block aspect-[9/16] w-full overflow-hidden bg-black text-left',
        // Larger screens: a compact row with a small preview.
        'md:flex md:aspect-auto md:items-center md:gap-4 md:bg-white md:p-2 md:pr-4'
      )}
      aria-label={t({ en: 'Play the Kashmir tour reel with sound', gu: 'અવાજ સાથે કાશ્મીર ટૂરનો વિડિયો જુઓ' })}
    >
      <span className="absolute inset-0 block overflow-hidden bg-black md:relative md:inset-auto md:aspect-[9/16] md:w-20 md:shrink-0 md:rounded-2xl">
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          src={REEL_SRC}
          poster={REEL_POSTER}
          muted
          loop
          playsInline
          autoPlay
          preload="metadata"
          aria-hidden="true"
        />
      </span>
      {/* phones: dark fade so the text reads on top of the video */}
      <span className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/80 to-transparent md:hidden" aria-hidden="true" />
      <span className="absolute inset-x-0 bottom-0 flex items-center gap-4 p-5 md:static md:flex md:min-w-0 md:flex-1 md:p-0">
        <span className="min-w-0 flex-1">
          <span className="block text-xl font-bold text-white md:text-base md:font-semibold md:text-black">
            {t({ en: 'The whole trip in 2 minutes', gu: '2 મિનિટમાં આખી ટ્રીપ' })}
          </span>
          <span className="mt-1 flex items-center gap-1 text-sm text-white/75 md:text-black/50">
            <SpeakerSimpleSlash className="h-3.5 w-3.5 shrink-0" /> {t({ en: 'Tap to watch with sound', gu: 'અવાજ સાથે જોવા ટેપ કરો' })}
          </span>
        </span>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-black/30 transition-transform duration-300 group-hover:scale-105 md:h-12 md:w-12 md:shadow-none">
          <Play weight="fill" className="h-6 w-6 md:h-5 md:w-5" />
        </span>
      </span>
    </button>
  );
}


// Ticks every second once mounted; null on the server so markup matches.
function useNow() {
  const [now, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

// Glass panel on the hero photo: countdown to the next group and every departure date.
function HeroDates() {
  const { t, lang, locale } = useLang();
  const now = useNow();
  const today = now === null ? null : new Date(new Date(now).setHours(0, 0, 0, 0));
  // The next group is the first date still ahead of us; a group leaving today counts as gone.
  const next = now !== null ? DEPARTURES.find((iso) => toDate(iso).getTime() > now) : undefined;
  const ms = now !== null && next ? Math.max(0, toDate(next).getTime() - now) : null;
  const parts =
    ms === null
      ? null
      : [
          { value: Math.floor(ms / 86400000), label: { en: 'Days', gu: 'દિવસ' } },
          { value: Math.floor(ms / 3600000) % 24, label: { en: 'Hours', gu: 'કલાક' } },
          { value: Math.floor(ms / 60000) % 60, label: { en: 'Min', gu: 'મિનિટ' } },
          { value: Math.floor(ms / 1000) % 60, label: { en: 'Sec', gu: 'સેકન્ડ' } },
        ];

  return (
    <div className="kgt-rise rounded-3xl bg-black/25 p-4 ring-1 ring-white/15 backdrop-blur-xl md:p-5" style={delay(750)}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-white/80">{t({ en: 'Next group leaves in', gu: 'આગળનું ગ્રુપ નીકળશે' })}</p>
        {next && <p className="text-sm text-white/60">{toDate(next).toLocaleDateString(locale, { day: 'numeric', month: 'long' })}</p>}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2" aria-live="off">
        {(parts ?? [0, 0, 0, 0].map((_, i) => ({ value: null as number | null, label: [{ en: 'Days', gu: 'દિવસ' }, { en: 'Hours', gu: 'કલાક' }, { en: 'Min', gu: 'મિનિટ' }, { en: 'Sec', gu: 'સેકન્ડ' }][i] }))).map((part) => (
          <div key={part.label.en} className="rounded-2xl bg-white/10 py-2 text-center">
            <span className="block h-8 overflow-hidden text-2xl font-bold tabular-nums md:h-10 md:text-3xl">
              <span key={String(part.value)} className="block duration-300 animate-in fade-in slide-in-from-bottom-2">
                {part.value === null ? '--' : String(part.value).padStart(2, '0')}
              </span>
            </span>
            <span className="text-xs text-white/60">{t(part.label)}</span>
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs font-semibold text-white/60">{t({ en: 'All group dates 2026', gu: '2026ની બધી ગ્રુપ તારીખો' })}</p>
      <ul className="mt-2 grid grid-cols-4 gap-2">
        {DEPARTURES.map((iso) => {
          const d = toDate(iso);
          const isPast = today ? d <= today : false;
          const isNext = iso === next;
          const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
          return (
            <li key={iso}>
              <a
                href={isPast ? undefined : waLink(` Date: ${label}`)}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={isPast}
                aria-label={isPast ? `${label}, ${t({ en: 'already left', gu: 'નીકળી ગયું' })}` : label}
                onClick={() => track('kashmir_tour_whatsapp', { from: 'hero_date', date: iso })}
                className={cn(
                  'tap flex flex-col items-center rounded-xl py-2 text-center transition-colors duration-300',
                  isNext ? 'bg-white text-[#0f2a20]' : 'bg-white/10 hover:bg-white/20',
                  isPast && 'pointer-events-none opacity-50'
                )}
              >
                <span className={cn('text-base font-bold leading-tight', isPast && 'line-through decoration-2')}>{d.getDate()}</span>
                <span className={cn('text-xs', isNext ? 'text-[#0f2a20]/70' : 'text-white/60')}>
                  {isPast ? t({ en: 'Left', gu: 'ગયું' }) : d.toLocaleDateString(locale, { month: 'short' })}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const HERO_LINES: L[] = [
  { en: 'Kashmir in winter,', gu: 'શિયાળામાં કાશ્મીર,' },
  { en: 'with a group from Bhuj', gu: 'ભુજથી ગ્રુપ સાથે' },
];

// One hero slide; the owner can swap each photo from the app (kgt.slide1..4).
function HeroSlide({ index, active }: { index: number; active: boolean }) {
  const st = useSiteText();
  const src = useImageSrc(st(`kgt.slide${index + 1}`)) || HERO_SLIDES[index];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading={index === 0 ? 'eager' : 'lazy'}
      fetchPriority={index === 0 ? 'high' : 'auto'}
      className={cn(
        'kgt-slide absolute inset-0 h-[115%] w-full object-cover transition-opacity duration-[1600ms] ease-out',
        active ? 'opacity-100' : 'opacity-0'
      )}
      data-active={active}
    />
  );
}

function Hero({ onOpenReel }: { onOpenReel: () => void }) {
  const { t, lang } = useLang();
  const st = useSiteText();
  const lines = HERO_LINES.map(t);
  const parallaxRef = useParallax();
  const slide = useSlideshow(HERO_SLIDES.length);

  return (
    <section id="top" className="relative px-2 pt-24 md:px-4 md:pt-24">
      <div id="top-sentinel" className="absolute inset-x-0 top-0 h-8" aria-hidden="true" />

      <div className="relative mx-auto flex min-h-[calc(100svh-104px)] max-w-[1400px] flex-col overflow-hidden rounded-3xl bg-[#0f2a20] md:min-h-[clamp(460px,64svh,620px)]">
        <div ref={parallaxRef} className="absolute inset-0 will-change-transform">
          {/* Kashmir photos that slowly change, each with a gentle zoom. The tour reel stays in its card below. */}
          <div className="absolute inset-0" aria-hidden="true">
            {HERO_SLIDES.map((src, i) => (
              <HeroSlide key={src} index={i} active={i === slide} />
            ))}
          </div>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/20" aria-hidden="true" />
        <Snowfall density={1.4} />

        <div className="relative mt-auto grid gap-6 p-4 pb-4 text-white md:p-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end lg:gap-10 lg:p-10">
          <div>
          <p className="kgt-rise inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur-md" style={delay(100)}>
            <span className="h-2 w-2 rounded-full bg-[#25D366]" aria-hidden="true" />
            {t({ en: 'Group tour from Bhuj, since 1990', gu: 'ભુજથી ગ્રુપ ટૂર, 1990થી' })}
          </p>
          <h1 key={lang} className="mt-4 max-w-[680px] text-4xl font-bold tracking-tight md:text-5xl">
            {lines.map((line, i) => (
              <span key={line} className="block overflow-hidden pb-1">
                <span className="kgt-line block" style={delay(200 + i * 120)}>
                  {line}
                </span>
              </span>
            ))}
          </h1>
          <p lang="gu" className="kgt-rise mt-3 text-lg font-medium text-white/85 md:mt-2 md:text-xl" style={delay(480)}>
            {st('kgt.hero.gu')}
          </p>

          <div className="kgt-rise mt-6 flex flex-col gap-4 sm:flex-row sm:items-center md:mt-6" style={delay(600)}>
            <a
              href={waLink()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('kashmir_tour_whatsapp', { from: 'hero' })}
              className="tap inline-flex items-center justify-between gap-4 rounded-full bg-white py-2 pl-6 pr-2 text-base font-semibold text-[#0f2a20]"
            >
              {t({ en: 'Book a seat on WhatsApp', gu: 'WhatsApp પર સીટ બુક કરો' })}
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white">
                <WhatsappLogo weight="fill" className="h-5 w-5" />
              </span>
            </a>
            <p className="text-sm text-white/75">
              {lang === 'en' && 'From '}
              <span className="text-2xl font-bold text-white">{st('price.sleeper')}</span> {t(PER_PERSON)}
              {lang === 'gu' && 'થી શરૂ'}
            </p>
            <a
              href="/downloads/kashmir-itinerary-2026.pdf"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('kashmir_tour_itinerary_pdf', { from: 'hero' })}
              className="tap inline-flex items-center gap-2 self-start rounded-full border border-white/40 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur sm:self-auto"
            >
              <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold">PDF</span>
              {t({ en: 'Itinerary PDF', gu: 'પ્રવાસ યોજના PDF' })}
            </a>
          </div>
          </div>

          <HeroDates />
        </div>
      </div>

      {/* Tour at a glance and the reel, right under the photo */}
      <div className="mx-auto mt-2 grid max-w-[1400px] gap-2 md:mt-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-4">
        <Facts />
        <ReelCard onOpen={onOpenReel} />
      </div>
    </section>
  );
}

/* ---------- Quick facts ---------- */

const FACTS: { icon: React.ElementType; value: L; label: L; tint: string }[] = [
  { icon: CalendarBlank, value: { en: '9 days', gu: '9 દિવસ' }, label: { en: 'Bhuj to Bhuj', gu: 'ભુજથી ભુજ' }, tint: 'bg-emerald-100 text-emerald-700' },
  { icon: Mountains, value: { en: '15 places', gu: '15 જગ્યા' }, label: { en: 'Srinagar to Pahalgam', gu: 'શ્રીનગરથી પહેલગામ' }, tint: 'bg-sky-100 text-sky-700' },
  { icon: Moon, value: { en: '5 nights', gu: '5 રાત' }, label: { en: '2 star hotels', gu: '2 સ્ટાર હોટલ' }, tint: 'bg-indigo-100 text-indigo-700' },
  { icon: ForkKnife, value: { en: '2 meals a day', gu: 'રોજ 2 ટાઈમ જમવાનું' }, label: { en: 'Breakfast and dinner', gu: 'નાસ્તો અને રાતનું જમવાનું' }, tint: 'bg-amber-100 text-amber-700' },
];

// Tour at a glance: four tinted tiles, 2 x 2 on phones and in a row on larger screens.
function Facts() {
  const { t } = useLang();
  return (
    <ul aria-label={t({ en: 'Tour at a glance', gu: 'ટૂર એક નજરે' })} className={cn(card, 'grid grid-cols-2 gap-2 p-2 md:grid-cols-4')}>
      {FACTS.map(({ icon: Icon, value, label, tint }, i) => (
        <Reveal as="li" key={value.en} delay={i * 60} className="flex items-center gap-3 rounded-2xl bg-black/[0.025] p-3 md:flex-col md:items-start md:gap-3 md:p-4">
          <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl md:h-10 md:w-10', tint)}>
            <Icon weight="duotone" className="h-6 w-6" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-bold leading-tight md:text-lg">{t(value)}</span>
            <span className="mt-1 block text-xs text-black/50 md:text-sm">{t(label)}</span>
          </span>
        </Reveal>
      ))}
    </ul>
  );
}

/* ---------- Section heading ---------- */

// In English mode a short Gujarati line sits under the title; in Gujarati mode the title already is Gujarati.
function Heading({ eyebrow, title, sub, gu, id }: { eyebrow: L; title: L; sub?: string; gu?: string; id?: string }) {
  const { t, lang } = useLang();
  return (
    <div className="max-w-[680px]">
      <p className="text-sm font-semibold text-primary">{t(eyebrow)}</p>
      <h2 id={id} className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
        {t(title)}
      </h2>
      {gu && lang === 'en' && (
        <p lang="gu" className="mt-2 text-lg text-black/70 md:mt-1 md:text-base">
          {gu}
        </p>
      )}
      {sub && <p className="mt-4 text-base text-black/60 md:mt-2">{sub}</p>}
    </div>
  );
}

/* ---------- Departure dates ---------- */

function Dates() {
  const { t, locale } = useLang();
  const today = useToday();
  const next = useNextDeparture();
  const daysToNext = today && next ? Math.round((toDate(next).getTime() - today.getTime()) / 86400000) : null;

  const upcoming = today ? DEPARTURES.filter((iso) => toDate(iso) > today) : DEPARTURES;
  const gone = today ? DEPARTURES.filter((iso) => toDate(iso) <= today) : [];

  const sub =
    daysToNext === null
      ? t({
          en: 'Seven groups leave Bhuj between November 2026 and January 2027. Tap a date to ask for seats.',
          gu: 'નવેમ્બર 2026થી જાન્યુઆરી 2027 વચ્ચે 7 ગ્રુપ ભુજથી નીકળશે. સીટ માટે તારીખ પર ટેપ કરો.',
        })
      : daysToNext === 0
        ? t({
            en: 'The next group leaves Bhuj today. Tap a later date to ask for seats.',
            gu: 'આજે ગ્રુપ ભુજથી નીકળે છે. સીટ માટે આગળની તારીખ પર ટેપ કરો.',
          })
        : t({
            en: `The next group leaves Bhuj in ${daysToNext} days. Tap a date to ask for seats.`,
            gu: `આગળનું ગ્રુપ ${daysToNext} દિવસમાં ભુજથી નીકળશે. સીટ માટે તારીખ પર ટેપ કરો.`,
          });

  return (
    <section id="dates" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-12">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Heading
            eyebrow={{ en: 'Departure dates', gu: 'પ્રસ્થાન તારીખો' }}
            title={{ en: 'Pick your group', gu: 'તમારું ગ્રુપ પસંદ કરો' }}
            gu="તમારી તારીખ પસંદ કરો"
            sub={sub}
          />
        </Reveal>

        {/* Upcoming groups as big tickets; groups that already left sit in one quiet line. */}
        <ul className={cn('mt-10 grid gap-3 md:mt-6 md:gap-4', upcoming.length % 3 === 1 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3')}>
          {upcoming.map((iso, i) => {
            const d = toDate(iso);
            const isNext = iso === next;
            const days = today ? Math.round((d.getTime() - today.getTime()) / 86400000) : null;
            const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
            return (
              <Reveal as="li" key={iso} delay={i * 80}>
                <a
                  href={waLink(` Date: ${label}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track('kashmir_tour_whatsapp', { from: 'date', date: iso })}
                  className={cn(
                    'tap group flex h-full items-stretch overflow-hidden rounded-3xl ring-1 transition-shadow duration-300 hover:shadow-lg hover:shadow-black/10',
                    isNext ? 'bg-primary text-primary-foreground ring-primary' : 'bg-white ring-black/[0.06]'
                  )}
                >
                  <span className={cn('flex w-24 shrink-0 flex-col items-center justify-center py-5 md:w-20 md:py-4', isNext ? 'bg-black/15' : 'bg-primary/[0.06] text-primary')}>
                    <span className="text-4xl font-bold leading-none md:text-3xl">{d.getDate()}</span>
                    <span className="mt-1 text-sm font-semibold uppercase tracking-wide">{d.toLocaleDateString(locale, { month: 'short' })}</span>
                  </span>
                  <span className={cn('flex min-w-0 flex-1 flex-col justify-center gap-1 border-l border-dashed p-4', isNext ? 'border-white/30' : 'border-black/10')}>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className={cn('text-base font-bold')}>{d.toLocaleDateString(locale, { weekday: 'long' })}</span>
                      {isNext && (
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-primary">{t({ en: 'Next group', gu: 'આગળનું ગ્રુપ' })}</span>
                      )}
                    </span>
                    {days !== null && (
                      <span className={cn('text-sm', isNext ? 'text-primary-foreground/75' : 'text-black/50')}>
                        {t({ en: `Leaves Bhuj in ${days} days`, gu: `${days} દિવસમાં ભુજથી નીકળશે` })}
                      </span>
                    )}
                    <span className={cn('mt-2 inline-flex items-center gap-1.5 text-sm font-semibold', isNext ? 'text-white' : 'text-primary')}>
                      <WhatsappLogo weight="fill" className="h-4 w-4" />
                      {t({ en: 'Ask for seats', gu: 'સીટ પૂછો' })}
                      <ArrowRight weight="bold" className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </a>
              </Reveal>
            );
          })}
        </ul>

        {gone.length > 0 && (
          <Reveal className="mt-4 flex flex-wrap items-center gap-2 text-sm text-black/50">
            <span className="font-semibold">{t({ en: 'Already left:', gu: 'નીકળી ગયેલા ગ્રુપ:' })}</span>
            {gone.map((iso) => (
              <span key={iso} className="rounded-full bg-black/[0.04] px-3 py-1 line-through decoration-black/30">
                {toDate(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}
              </span>
            ))}
          </Reveal>
        )}
      </div>
    </section>
  );
}

/* ---------- Tagline reveal ---------- */

const TAGLINE: L = {
  en: 'Snow in Gulmarg, gardens in Srinagar and a quiet evening by Dal Lake. You enjoy Kashmir, we look after the trains, rooms and meals.',
  gu: 'ગુલમર્ગમાં બરફ, શ્રીનગરના બગીચા અને દાલ લેક કિનારે શાંત સાંજ. તમે કાશ્મીરની મજા માણો, ટ્રેન, રૂમ અને જમવાનું અમે સંભાળીશું.',
};

function Tagline() {
  const { t } = useLang();
  const ref = React.useRef<HTMLParagraphElement>(null);
  const text = t(TAGLINE);
  const words = React.useMemo(() => text.split(' '), [text]);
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
    <section className="px-4 py-16 md:px-8 md:py-12" aria-label={t({ en: 'Why this tour', gu: 'આ ટૂર કેમ' })}>
      <p ref={ref} className="mx-auto max-w-[680px] text-4xl font-semibold tracking-tight md:text-3xl">
        {words.map((word, i) => (
          <span key={`${text}-${i}`} className={cn('transition-opacity duration-500', ease, i < lit ? 'opacity-100' : 'opacity-30')}>
            {word}{' '}
          </span>
        ))}
      </p>
    </section>
  );
}

/* ---------- Day by day ---------- */

// Day by day plan. Every group follows the same 9 days, counted from its start date.
const DAYS: { title: L; text: L; night: L }[] = [
  {
    title: { en: 'Leave Bhuj', gu: 'ભુજથી પ્રસ્થાન' },
    text: { en: 'The group leaves Bhuj by AC sleeper bus.', gu: 'ગ્રુપ ભુજથી AC સ્લીપર બસમાં નીકળે છે.' },
    night: { en: 'Bus', gu: 'બસ' },
  },
  {
    title: { en: 'On the train', gu: 'ટ્રેન મુસાફરી' },
    text: { en: 'Sleeper or 3AC train through Rajasthan and Punjab towards Jammu.', gu: 'સ્લીપર / 3AC ટ્રેન, રાજસ્થાન અને પંજાબ થઈને જમ્મુ તરફ.' },
    night: { en: 'Train', gu: 'ટ્રેન' },
  },
  {
    title: { en: 'Jammu to Srinagar', gu: 'જમ્મુ → શ્રીનગર' },
    text: { en: 'Reach Jammu and drive to Srinagar by private car. Evening walk by Dal Lake and Srinagar city.', gu: 'જમ્મુ પહોંચી પ્રાઈવેટ કારમાં શ્રીનગર. સાંજે દાલ લેક કિનારે ફરવાનું અને શ્રીનગર સિટી.' },
    night: { en: 'Srinagar', gu: 'શ્રીનગર' },
  },
  {
    title: { en: 'Sonamarg', gu: 'સોનમર્ગ' },
    text: { en: 'Along the Sindh river at Ganderbal to Sonamarg and the glacier.', gu: 'ગંદરબલની સિંધ નદી કિનારે થઈને સોનમર્ગ અને ગ્લેશિયર.' },
    night: { en: 'Srinagar', gu: 'શ્રીનગર' },
  },
  {
    title: { en: 'Gulmarg', gu: 'ગુલમર્ગ' },
    text: { en: 'Gulmarg hill station, snow fields and mountains. Hazratbal in the evening.', gu: 'ગુલમર્ગ હિલ સ્ટેશન, બરફથી ઢંકાયેલા મેદાન અને પહાડો. સાંજે હઝરતબલ.' },
    night: { en: 'Srinagar', gu: 'શ્રીનગર' },
  },
  {
    title: { en: 'Srinagar to Pahalgam', gu: 'શ્રીનગર → પહેલગામ' },
    text: { en: 'Shankaracharya Temple, Shalimar Garden, Nishat Bagh and Mughal Garden. Then Kesar fields, Apple Valley and the bat factory on the way to Pahalgam.', gu: 'શંકરાચાર્ય મંદિર, શાલીમાર ગાર્ડન, નિશાત બાગ, મુગલ ગાર્ડન. પછી કેસરના ખેતર, એપલ વેલી અને બેટ ફેક્ટરી થઈને પહેલગામ.' },
    night: { en: 'Pahalgam', gu: 'પહેલગામ' },
  },
  {
    title: { en: 'Pahalgam to Jammu', gu: 'પહેલગામ → જમ્મુ' },
    text: { en: 'The Pahalgam valley and Aishmuqam, then by private car to Jammu.', gu: 'પહેલગામની સુંદર ખીણ અને એશમુકામ દર્શન, પછી પ્રાઈવેટ કારમાં જમ્મુ.' },
    night: { en: 'Jammu', gu: 'જમ્મુ' },
  },
  {
    title: { en: 'Back from Jammu', gu: 'જમ્મુથી પરત' },
    text: { en: 'Sleeper train from Jammu, on the way home.', gu: 'જમ્મુથી સ્લીપર ટ્રેનમાં ઘર તરફ પરત.' },
    night: { en: 'Train', gu: 'ટ્રેન' },
  },
  {
    title: { en: 'Home in Bhuj', gu: 'ભુજ આગમન' },
    text: { en: 'Sleeper bus into Bhuj. The end of a Kashmir trip to remember.', gu: 'સ્લીપર બસમાં ભુજ આગમન. યાદગાર કાશ્મીર સફરનો અંત.' },
    night: { en: 'Home', gu: 'ઘર' },
  },
];

function DayByDay() {
  const { t } = useLang();
  return (
    <section id="days" aria-labelledby="days-title" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-12">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Heading
            id="days-title"
            eyebrow={{ en: 'Day by day', gu: 'દિવસ પ્રમાણે કાર્યક્રમ' }}
            title={{ en: '9 days, Bhuj to Bhuj', gu: '9 દિવસ, ભુજથી ભુજ' }}
            sub={t({
              en: 'The order can change with the weather and the roads.',
              gu: 'કાર્યક્રમનો ક્રમ હવામાન અને રસ્તાની સ્થિતિ મુજબ બદલાઈ શકે છે.',
            })}
          />
        </Reveal>
        <ol className="mt-10 md:mt-6 grid gap-3 md:grid-cols-3 md:gap-4">
          {DAYS.map((d, i) => (
            <Reveal as="li" key={d.title.en} delay={(i % 3) * 60} className={cn(card, 'flex gap-4 p-4 md:p-5')}>
              <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <span className="text-[10px] font-semibold uppercase leading-none">{t({ en: 'Day', gu: 'દિવસ' })}</span>
                <span className="text-lg font-bold leading-none">{i + 1}</span>
              </span>
              <span className="min-w-0">
                <span className="block text-base font-bold leading-snug md:text-lg">{t(d.title)}</span>
                <span className="mt-1 block text-sm text-black/60">{t(d.text)}</span>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-black/[0.04] px-2.5 py-1 text-xs font-semibold text-black/60">
                  <Moon weight="fill" className="h-3 w-3" /> {t(d.night)}
                </span>
              </span>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Stays ---------- */

const STAYS: { nights: L; place: L; note: L; image: string }[] = [
  { nights: NIGHTS['3 nights'], place: { en: 'Srinagar', gu: 'શ્રીનગર' }, note: { en: 'Hotel, deluxe 4 bed rooms', gu: 'હોટલ, ડીલક્સ 4 બેડ રૂમ' }, image: ROUTE[1].image },
  { nights: NIGHTS['1 night'], place: { en: 'Pahalgam', gu: 'પહેલગામ' }, note: { en: 'Hotel in Pahalgam', gu: 'પહેલગામમાં હોટલ' }, image: ROUTE[7].image },
  { nights: NIGHTS['1 night'], place: { en: 'Jammu', gu: 'જમ્મુ' }, note: { en: 'Rest before the train home', gu: 'ઘરે જતી ટ્રેન પહેલાં આરામ' }, image: ROUTE[8].image },
];

function Stays() {
  const { t } = useLang();
  return (
    <section aria-labelledby="stays-title" className="px-4 py-16 md:px-8 md:py-12">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Heading
            id="stays-title"
            eyebrow={{ en: 'Where you stay', gu: 'ક્યાં રોકાશો' }}
            title={{ en: '5 nights, breakfast and dinner included', gu: '5 રાત, નાસ્તો અને જમવાનું સાથે' }}
            sub={t({
              en: '2 star hotels with deluxe 4 bed rooms. Couples can take a private room for ₹4,000 extra per couple.',
              gu: '2 સ્ટાર હોટલમાં ડીલક્સ 4 બેડ રૂમ. કપલ માટે પ્રાઈવેટ રૂમ, કપલ દીઠ ₹4,000 વધારે.',
            })}
          />
        </Reveal>
        <ul className="mt-10 md:mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
          {STAYS.map((s, i) => (
            <Reveal as="li" key={s.place.en} delay={i * 60}>
              <TiltCard className={cn(card, 'h-full overflow-hidden p-2')}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={big(s.image)} alt={t(s.place)} loading="lazy" className="aspect-[4/3] w-full rounded-2xl md:aspect-[16/9] bg-black/[0.04] object-cover" />
              <div className="p-2 pt-4 md:p-3">
                <p className="text-xs font-semibold text-primary">{t(s.nights)}</p>
                <p className="mt-1 text-base font-bold md:text-lg">{t(s.place)}</p>
                <p className="mt-2 text-xs text-black/50 md:text-sm">{t(s.note)}</p>
              </div>
              </TiltCard>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- What to pack ---------- */

const PACKING: { img: string; name: L }[] = [
  { img: 'thermal', name: { en: 'Thermals', gu: 'થર્મલ' } },
  { img: 'jacket-shawl', name: { en: 'Jacket and shawl', gu: 'જેકેટ અને શાલ' } },
  { img: 'gloves-cap-muffler', name: { en: 'Gloves, cap, muffler', gu: 'હાથમોજાં, ટોપી, મફલર' } },
  { img: 'woolen-socks', name: { en: 'Woollen socks', gu: 'ઊનનાં મોજાં' } },
  { img: 'grip-shoes', name: { en: 'Shoes with grip', gu: 'ગ્રિપવાળા બૂટ' } },
  { img: 'sunglasses', name: { en: 'Sunglasses', gu: 'સનગ્લાસ' } },
  { img: 'cold-cream-lip-balm', name: { en: 'Cold cream, lip balm', gu: 'કોલ્ડ ક્રીમ, લિપ બામ' } },
  { img: 'id-card-sim', name: { en: 'ID card, postpaid SIM', gu: 'ID કાર્ડ, પોસ્ટપેઇડ સિમ' } },
  { img: 'medicines', name: { en: 'Your medicines', gu: 'તમારી દવાઓ' } },
  { img: 'trolley-bag', name: { en: 'Trolley bag', gu: 'ટ્રોલી બેગ' } },
  { img: 'blankets', name: { en: 'Light blanket for the train', gu: 'ટ્રેન માટે હળવો ધાબળો' } },
  { img: 'kids-winter-clothes', name: { en: 'Warm clothes for kids', gu: 'બાળકો માટે ગરમ કપડાં' } },
];

function Packing() {
  const { t } = useLang();
  return (
    <section id="packing" aria-labelledby="packing-title" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-12">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Heading
            id="packing-title"
            eyebrow={{ en: 'What to pack', gu: 'શું સાથે લાવવું' }}
            title={{ en: 'Pack for the snow', gu: 'બરફ માટે તૈયારી' }}
            sub={t({
              en: 'Kashmir in winter goes below zero. Bring these and you will be warm all trip.',
              gu: 'શિયાળામાં કાશ્મીરમાં ઠંડી શૂન્યથી નીચે જાય છે. આ વસ્તુઓ સાથે લાવો તો આખી ટૂરમાં ગરમ રહેશો.',
            })}
          />
        </Reveal>
        <ul className="mt-10 md:mt-6 grid grid-cols-3 gap-3 md:grid-cols-6 md:gap-4">
          {PACKING.map((p, i) => (
            <Reveal as="li" key={p.img} delay={(i % 6) * 50}>
              <div className={cn(card, 'flex h-full flex-col items-center p-3 text-center md:p-4')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/packing/${p.img}.png`} alt="" loading="lazy" className="aspect-square w-full object-contain" />
                <p className="mt-2 text-xs font-semibold leading-snug md:text-sm">{t(p.name)}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Places ---------- */

// Gujarati versions of the place lists in ROUTE, same order.
const ROUTE_PLACES_GU = [
  'AC સ્લીપર બસ, પછી સ્લીપર / 3AC ટ્રેન',
  'સિટી ટૂર, દાલ લેક કિનારે સાંજ',
  'સાંજે તળાવ કિનારે ફરવાનું',
  'બરફવાળું હિલ સ્ટેશન, સાંજે હઝરતબલ',
  'ગંદરબલ સિંધ નદી, સોનમર્ગ ગ્લેશિયર',
  'શંકરાચાર્ય મંદિર, શાલીમાર ગાર્ડન, નિશાત બાગ, મુગલ ગાર્ડન',
  'કેસરના ખેતર, એપલ વેલી, બેટ ફેક્ટરી',
  'પહેલગામ, એશમુકામ',
  'જમ્મુમાં રાત, સ્લીપર ટ્રેન અને બસથી ભુજ',
];

function Places() {
  const { t, lang } = useLang();
  return (
    <section id="route" className="scroll-mt-24 bg-white py-16 md:py-12">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <Reveal>
          <Heading
            eyebrow={{ en: 'The places', gu: 'જગ્યાઓ' }}
            title={{ en: '15 places in 9 days', gu: '9 દિવસમાં 15 જગ્યા' }}
            gu="ભુજથી કાશ્મીર અને પાછા"
            sub={t({
              en: 'In travel order, from the first bus out of Bhuj to the train back home.',
              gu: 'મુસાફરીના ક્રમમાં, ભુજથી નીકળવાથી લઈને ઘરે પાછા આવવા સુધી.',
            })}
          />
        </Reveal>
      </div>
      <ol className="no-scrollbar mt-10 md:mt-6 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 md:mx-auto md:grid md:max-w-6xl md:grid-cols-3 md:overflow-visible md:px-8">
        {ROUTE.map((stop, i) => (
          <li key={stop.title} className="w-[72%] shrink-0 snap-start sm:w-[45%] md:w-auto">
            <Reveal delay={(i % 3) * 60} className="h-full">
              <TiltCard className="h-full overflow-hidden rounded-3xl bg-[hsl(var(--home-bg))] p-2">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={big(stop.image)} alt={stop.title} loading="lazy" className="aspect-[4/3] w-full rounded-2xl md:aspect-[16/9] bg-black/[0.04] object-cover" />
                <span className="absolute left-2 top-2 flex h-8 min-w-8 items-center justify-center rounded-xl bg-white px-2 text-sm font-bold">
                  {i + 1}
                </span>
                {stop.stay && (
                  <span className="absolute right-2 top-2 rounded-xl bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
                    {NIGHTS[stop.stay] ? t(NIGHTS[stop.stay]) : stop.stay}
                  </span>
                )}
              </div>
              <div className="p-2 pt-4 md:p-3">
                <p className="text-lg font-bold">{lang === 'gu' ? stop.gu : stop.title}</p>
                {lang === 'en' && (
                  <p lang="gu" className="text-sm text-black/60">
                    {stop.gu}
                  </p>
                )}
                <p className="mt-2 text-sm text-black/60">{lang === 'gu' ? ROUTE_PLACES_GU[i] : stop.places}</p>
              </div>
              </TiltCard>
            </Reveal>
          </li>
        ))}
      </ol>
      <p className="mx-auto mt-4 max-w-6xl px-4 text-xs text-black/40 md:px-8">
        {t({ en: 'Some place photos from Wikimedia Commons.', gu: 'કેટલાક ફોટા Wikimedia Commons પરથી.' })}
      </p>
    </section>
  );
}

/* ---------- Price ---------- */

const PLANS: { name: L; price: string; train: L }[] = [
  { name: { en: 'Sleeper class', gu: 'સ્લીપર ક્લાસ' }, price: '₹14,000', train: { en: 'Sleeper class train, Bhuj to Jammu and back', gu: 'સ્લીપર ક્લાસ ટ્રેન, ભુજથી જમ્મુ અને પાછા' } },
  { name: { en: '3AC', gu: '3AC' }, price: '₹16,000', train: { en: '3AC train, Bhuj to Jammu and back', gu: '3AC ટ્રેન, ભુજથી જમ્મુ અને પાછા' } },
];

const INCLUDED: L[] = [
  { en: 'AC sleeper bus between Bhuj and the train', gu: 'ભુજથી ટ્રેન સુધી AC સ્લીપર બસ' },
  { en: '3 nights Srinagar, 1 night Pahalgam, 1 night Jammu', gu: 'શ્રીનગર 3 રાત, પહેલગામ 1 રાત, જમ્મુ 1 રાત' },
  { en: '2 star hotels, deluxe 4 bed rooms', gu: '2 સ્ટાર હોટલ, ડીલક્સ 4 બેડ રૂમ' },
  { en: 'Breakfast and dinner every day', gu: 'રોજ સવારનો નાસ્તો અને રાતનું જમવાનું' },
  { en: 'Private car for 6 days in Kashmir', gu: 'કાશ્મીરમાં 6 દિવસ પ્રાઈવેટ કાર' },
  { en: 'Sightseeing of all 15 places', gu: '15 જગ્યાની સાઈટસીઈંગ' },
];

/* ---------- Guest feedback ---------- */

// Four short clips cut from the guest feedback video filmed on a Kashmir group tour.
const FEEDBACK: { id: string; length: string; title: L; summary: L }[] = [
  {
    id: 'feedback-1',
    length: '0:40',
    title: { en: 'It felt like home', gu: 'ઘર જેવું લાગ્યું' },
    summary: {
      en: 'The tour was great fun and breakfast and dinner tasted like home. Her family will choose Sanzari again for the next trip.',
      gu: 'ટૂરમાં ખૂબ મજા આવી અને નાસ્તો-જમવાનું ઘર જેવું લાગ્યું. આગળની ટ્રીપ પણ તેમનો પરિવાર સાંઝરી સાથે જ કરશે.',
    },
  },
  {
    id: 'feedback-2',
    length: '0:16',
    title: { en: 'Safe for the whole family', gu: 'આખા પરિવાર માટે સલામત' },
    summary: {
      en: 'He felt safe and looked after the whole way, and asks other families to come along with Rizwan bhai.',
      gu: 'આખી ટ્રીપમાં સલામત અને નિશ્ચિંત લાગ્યું. બીજા પરિવારોને પણ રિઝવાન ભાઈ સાથે આવવાનું કહે છે.',
    },
  },
  {
    id: 'feedback-3',
    length: '1:16',
    title: { en: 'Far less extra spending than we feared', gu: 'ધાર્યા કરતાં ઘણો ઓછો વધારાનો ખર્ચ' },
    summary: {
      en: 'Friends warned that Kashmir costs a lot on top of the package. Thanks to Rizwan bhai’s contacts at every stop, his family of four stayed well within budget.',
      gu: 'મિત્રોએ કહ્યું હતું કે પેકેજ ઉપરાંત કાશ્મીરમાં ઘણો ખર્ચ થાય. દરેક જગ્યાએ રિઝવાન ભાઈના સંપર્કને લીધે ચાર જણના પરિવારનું બજેટ સચવાઈ ગયું.',
    },
  },
  {
    id: 'feedback-4',
    length: '0:37',
    title: { en: 'Go at least once', gu: 'એક વાર જરૂર જાઓ' },
    summary: {
      en: 'A great experience, from the places to the hotels and the food. He says everyone should do this trip with Rizwan bhai at least once.',
      gu: 'જગ્યાઓથી લઈને હોટલ અને જમવાનું, બધું બહુ સરસ અનુભવ. તે કહે છે કે દરેકે રિઝવાન ભાઈ સાથે આ ટ્રીપ એક વાર જરૂર કરવી.',
    },
  },
];

function FeedbackCard({
  item,
  playing,
  onPlay,
  onStop,
}: {
  item: (typeof FEEDBACK)[number];
  playing: boolean;
  onPlay: () => void;
  onStop: () => void;
}) {
  const { t } = useLang();
  const videoRef = React.useRef<HTMLVideoElement>(null);

  // Only one clip plays at a time; the parent decides which.
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (playing) {
      video.muted = false;
      video.play().catch(() => onStop());
    } else {
      video.pause();
    }
  }, [playing, onStop]);

  // Stop when the card scrolls out of view.
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video || !playing) return;
    const observer = new IntersectionObserver(([entry]) => !entry.isIntersecting && onStop(), { threshold: 0.2 });
    observer.observe(video);
    return () => observer.disconnect();
  }, [playing, onStop]);

  return (
    <article className={cn(card, 'flex h-full flex-col overflow-hidden p-2')}>
      <div className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-black lg:aspect-[3/4]">
        <video
          ref={videoRef}
          className={cn('h-full w-full object-cover', playing && 'lg:object-contain')}
          src={`/videos/feedback/${item.id}.mp4`}
          poster={`/videos/feedback/${item.id}-poster.jpg`}
          playsInline
          preload="none"
          controls={playing}
          onEnded={onStop}
          onPause={() => playing && onStop()}
        />
        {!playing && (
          <button
            type="button"
            onClick={onPlay}
            className="tap group absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-transparent to-transparent p-4 text-left"
            aria-label={`${t({ en: 'Play with sound', gu: 'અવાજ સાથે જુઓ' })}: ${t(item.title)}`}
          >
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-lg shadow-black/30 transition-transform duration-300 group-hover:scale-105">
              <Play weight="fill" className="h-7 w-7 translate-x-0.5" />
            </span>
            <span className="rounded-full bg-black/40 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md self-start">{item.length}</span>
          </button>
        )}
        {playing && (
          <button
            type="button"
            onClick={onStop}
            className="tap absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md"
            aria-label={t({ en: 'Pause', gu: 'રોકો' })}
          >
            <Pause weight="fill" className="h-5 w-5" />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col p-2 pt-4 md:p-3 md:pt-4">
        <Quotes weight="fill" className="h-5 w-5 text-primary" aria-hidden="true" />
        <h3 className="mt-2 text-lg font-bold leading-snug">{t(item.title)}</h3>
        <p className="mt-2 text-sm leading-relaxed text-black/60">{t(item.summary)}</p>
      </div>
    </article>
  );
}

// Also shown on the homepage; `page` tags the analytics event with where it was played.
export function Feedback({ page = 'kashmirgrouptour' }: { page?: string } = {}) {
  const { t } = useLang();
  const [playing, setPlaying] = React.useState<string | null>(null);
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);
  const stop = React.useCallback(() => setPlaying(null), []);

  // Track which card sits at the left edge, for the dots and arrows.
  React.useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const items = Array.from(list.children) as HTMLElement[];
      const left = list.scrollLeft;
      let best = 0;
      items.forEach((el, i) => {
        if (Math.abs(el.offsetLeft - list.offsetLeft - left) < Math.abs(items[best].offsetLeft - list.offsetLeft - left)) best = i;
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    list.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      list.removeEventListener('scroll', onScroll);
    };
  }, []);

  const go = (i: number) => {
    const list = listRef.current;
    const el = list?.children[Math.max(0, Math.min(FEEDBACK.length - 1, i))] as HTMLElement | undefined;
    if (!list || !el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ left: el.offsetLeft - list.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  };

  const arrow = 'tap flex h-11 w-11 items-center justify-center rounded-full bg-white ring-1 ring-black/[0.08] transition-opacity duration-300 disabled:opacity-30';

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24 py-16 md:py-12">
      {/* Real Google Maps reviews sit above the video clips. */}
      <Reveal>
        <GoogleReviews page={page} />
      </Reveal>
      <div className="mx-auto mt-14 max-w-6xl px-4 md:mt-12 md:px-8">
        <Reveal className="flex items-end justify-between gap-6">
          <Heading
            id="reviews-title"
            eyebrow={{ en: 'Guest feedback', gu: 'મહેમાનોના અનુભવ' }}
            title={{ en: 'Hear it from our guests', gu: 'અમારા મહેમાનો શું કહે છે' }}
            gu="અમારા મહેમાનો શું કહે છે"
            sub={t({
              en: 'Real guests from a Sanzari Kashmir group, filmed on the trip. Tap a video to watch with sound.',
              gu: 'સાંઝરીના કાશ્મીર ગ્રુપના સાચા મહેમાનો, ટ્રીપ દરમિયાન રેકોર્ડ કરેલું. અવાજ સાથે જોવા વિડિયો પર ટેપ કરો.',
            })}
          />
          <div className="hidden shrink-0 gap-2 sm:flex lg:hidden">
            <button type="button" className={arrow} onClick={() => go(active - 1)} disabled={active === 0} aria-label={t({ en: 'Previous', gu: 'પાછળ' })}>
              <CaretLeft weight="bold" className="h-5 w-5" />
            </button>
            <button type="button" className={arrow} onClick={() => go(active + 1)} disabled={active >= FEEDBACK.length - 1} aria-label={t({ en: 'Next', gu: 'આગળ' })}>
              <CaretRight weight="bold" className="h-5 w-5" />
            </button>
          </div>
        </Reveal>
      </div>

      <ul
        ref={listRef}
        className="no-scrollbar mx-auto mt-10 md:mt-6 flex max-w-6xl snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 md:scroll-px-8 md:px-8"
        aria-label={t({ en: 'Guest feedback videos', gu: 'મહેમાનોના વિડિયો' })}
      >
        {FEEDBACK.map((item, i) => (
          <Reveal as="li" key={item.id} delay={i * 60} className="w-[72%] shrink-0 snap-start sm:w-[calc(50%-8px)] lg:w-[calc(25%-12px)]">
            <FeedbackCard
              item={item}
              playing={playing === item.id}
              onStop={stop}
              onPlay={() => {
                setPlaying(item.id);
                go(i);
                logAnalyticsEvent('kashmir_tour_feedback_play', { page, clip: item.id });
              }}
            />
          </Reveal>
        ))}
      </ul>

      {/* Dots for phones and tablets; on wide screens all four cards fit. */}
      <div className="mt-6 flex justify-center gap-2 lg:hidden">
        {FEEDBACK.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => go(i)}
            aria-label={`${i + 1} / ${FEEDBACK.length}`}
            aria-current={active === i}
            className="tap flex h-6 items-center px-1"
          >
            <span className={cn('block h-2 rounded-full transition-all duration-300', ease, active === i ? 'w-6 bg-black' : 'w-2 bg-black/20')} />
          </button>
        ))}
      </div>
    </section>
  );
}

function Price() {
  const { t, lang } = useLang();
  const st = useSiteText();
  const plans = PLANS.map((p, i) => ({ ...p, price: st(i === 0 ? 'price.sleeper' : 'price.3ac') }));
  return (
    <section id="price" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-12">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Heading
            eyebrow={{ en: 'Price', gu: 'ભાવ' }}
            title={{ en: 'One price, per person', gu: 'વ્યક્તિ દીઠ એક ભાવ' }}
            gu="વ્યક્તિ દીઠ ભાવ"
            sub={t({ en: 'Choose the train class. Everything else is the same in both.', gu: 'ટ્રેનનો ક્લાસ પસંદ કરો. બાકી બધું બંનેમાં સરખું છે.' })}
          />
        </Reveal>

        <div className="mt-10 md:mt-6 grid gap-4 md:grid-cols-2">
          {plans.map((p, i) => (
            <Reveal key={p.name.en} delay={i * 80} className={cn(card, 'flex flex-col p-6')}>
              <div className="flex items-center gap-2 text-sm font-semibold text-black/60">
                <Train className="h-5 w-5 text-primary" /> {t(p.name)}
              </div>
              <p className="mt-4">
                <span className="text-5xl font-bold tracking-tight md:text-4xl">{p.price}</span>
                <span className="ml-2 text-sm text-black/50">{t(PER_PERSON)}</span>
              </p>
              <p className="mt-2 text-sm text-black/60">{t(p.train)}</p>
              <ul className="mt-6 space-y-3 border-t border-black/[0.06] pt-6 text-sm md:mt-4 md:space-y-2 md:pt-4">
                {INCLUDED.map((item) => (
                  <li key={item.en} className="flex items-start gap-3">
                    <Check weight="bold" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {t(item)}
                  </li>
                ))}
              </ul>
              <a
                href={waLink(` Plan: ${p.name.en} (${p.price})`)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track('kashmir_tour_whatsapp', { from: 'price', plan: p.name.en })}
                className={cn(
                  'tap mt-8 flex items-center justify-center gap-2 rounded-full px-6 py-3 md:mt-5 text-base font-semibold',
                  i === 0 ? 'bg-primary text-primary-foreground' : 'bg-black/[0.05] text-black hover:bg-black/[0.08]'
                )}
              >
                {lang === 'en' ? `Book ${p.name.en} at ${p.price}` : `${p.name.gu} ${p.price}માં બુક કરો`}
              </a>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-4 grid gap-4 md:grid-cols-[1fr_2fr]">
          <div className={cn(card, 'p-6')}>
            <p className="text-sm font-semibold text-black/60">{t({ en: 'Private couple room', gu: 'પ્રાઈવેટ કપલ રૂમ' })}</p>
            <p className="mt-2 text-2xl font-bold">+₹4,000</p>
            <p className="text-sm text-black/50">{t({ en: 'per couple, on top of the per person price', gu: 'કપલ દીઠ, વ્યક્તિ દીઠ ભાવ ઉપરાંત' })}</p>
          </div>
          <div className={cn(card, 'p-6')}>
            <p className="text-sm font-semibold text-black/60">{t({ en: 'Not included in the price', gu: 'ભાવમાં શામેલ નથી' })}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {NOT_INCLUDED.map((item) => (
                <li key={item.en} className="flex items-center gap-1 rounded-full bg-black/[0.04] px-3 py-1 text-sm text-black/70">
                  <X className="h-3.5 w-3.5 text-black/40" /> {t(item)}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */

const FAQS: { q: L; a: L }[] = [
  {
    q: { en: 'Where does the tour start?', gu: 'ટૂર ક્યાંથી શરૂ થાય છે?' },
    a: {
      en: 'From Bhuj. The group goes by AC sleeper bus, then by Sleeper or 3AC train through Rajasthan and Punjab to Jammu. Our office is at 210 Laxmi Chambers, New Station Road, Bhuj.',
      gu: 'ભુજથી. ગ્રુપ AC સ્લીપર બસમાં નીકળે છે, પછી સ્લીપર કે 3AC ટ્રેનમાં રાજસ્થાન અને પંજાબ થઈને જમ્મુ. અમારી ઓફિસ 210 લક્ષ્મી ચેમ્બર્સ, ન્યૂ સ્ટેશન રોડ, ભુજ પર છે.',
    },
  },
  {
    q: { en: 'What is the difference between ₹14,000 and ₹16,000?', gu: '₹14,000 અને ₹16,000 માં શું ફરક છે?' },
    a: {
      en: 'Only the train class. ₹14,000 is sleeper class and ₹16,000 is 3AC. Hotels, meals and the private car in Kashmir are the same.',
      gu: 'ફક્ત ટ્રેનનો ક્લાસ. ₹14,000 માં સ્લીપર ક્લાસ અને ₹16,000 માં 3AC. હોટલ, જમવાનું અને કાશ્મીરમાં પ્રાઈવેટ કાર બંનેમાં સરખું છે.',
    },
  },
  {
    q: { en: 'Can couples get their own room?', gu: 'કપલને અલગ રૂમ મળશે?' },
    a: {
      en: 'Yes. A private couple room costs ₹4,000 extra per couple. Otherwise rooms are deluxe 4 bed rooms shared within the group.',
      gu: 'હા. પ્રાઈવેટ કપલ રૂમ માટે કપલ દીઠ ₹4,000 વધારે. નહીંતર ગ્રુપમાં ડીલક્સ 4 બેડ રૂમ શેર કરવાના હોય છે.',
    },
  },
  {
    q: { en: 'What do children pay?', gu: 'બાળકોનું ભાડું કેટલું?' },
    a: {
      en: 'Children up to 4 years travel free. From 5 to 11 years the ticket is 82% of the price, and from 12 years it is the full price.',
      gu: '0 થી 4 વર્ષના બાળકો ફ્રી. 5 થી 11 વર્ષ માટે 82% ટિકિટ અને 12 વર્ષથી ઉપર ફુલ ટિકિટ.',
    },
  },
  {
    q: { en: 'Which meals are included?', gu: 'કયું જમવાનું સામેલ છે?' },
    a: {
      en: 'Breakfast and dinner every day during the stay in Kashmir and Jammu. Lunch and snacks on the way are not included.',
      gu: 'કાશ્મીર અને જમ્મુમાં રોકાણ દરમિયાન રોજ સવારનો નાસ્તો અને રાતનું જમવાનું. બપોરનું જમવાનું અને રસ્તાનો નાસ્તો સામેલ નથી.',
    },
  },
  {
    q: { en: 'What costs extra once we are in Kashmir?', gu: 'કાશ્મીરમાં શું અલગથી આપવું પડે?' },
    a: {
      en: `${NOT_INCLUDED.map((x) => x.en).join(', ')}. These are paid on the spot, so you only pay for what you choose to do.`,
      gu: `${NOT_INCLUDED.map((x) => x.gu).join(', ')}. આ ત્યાં જ ચૂકવવાનું હોય છે, એટલે તમે જે કરો તેટલું જ ચૂકવો.`,
    },
  },
  {
    q: { en: 'Which places do we see?', gu: 'કઈ કઈ જગ્યા જોવા મળશે?' },
    a: {
      en: 'Srinagar city, Dal Lake, Shankaracharya Temple, Shalimar Garden, Mughal Garden, Nishat Bagh, Hazratbal, the Sindh river at Ganderbal, Sonamarg Glacier, Gulmarg, Apple Valley, Kesar Valley, the bat factory, Pahalgam and Aishmuqam.',
      gu: 'શ્રીનગર સિટી, દાલ લેક, શંકરાચાર્ય મંદિર, શાલીમાર ગાર્ડન, મુગલ ગાર્ડન, નિશાત બાગ, હઝરતબલ, ગંદરબલ સિંધ નદી, સોનમર્ગ ગ્લેશિયર, ગુલમર્ગ, એપલ વેલી, કેસર વેલી, બેટ ફેક્ટરી, પહેલગામ અને એશમુકામ.',
    },
  },
  {
    q: { en: 'How do I book a seat?', gu: 'સીટ કેવી રીતે બુક કરવી?' },
    a: {
      en: `Message us on WhatsApp at ${PHONES[0].display} or call ${PHONES[1].display} with your date and number of people. We confirm seats on WhatsApp.`,
      gu: `તમારી તારીખ અને કેટલા લોકો છો તે ${PHONES[0].display} પર WhatsApp કરો અથવા ${PHONES[1].display} પર કૉલ કરો. અમે WhatsApp પર સીટ કન્ફર્મ કરીએ છીએ.`,
    },
  },
  {
    q: { en: 'Can I visit the office?', gu: 'શું હું ઓફિસ આવી શકું?' },
    a: {
      en: 'Yes. Sanzari Tourism has run tours from Bhuj since 1990. Visit us at 210 Laxmi Chambers, New Station Road, Bhuj.',
      gu: 'હા. સંઝરી ટુરિઝમ 1990થી ભુજથી ટૂર કરાવે છે. 210 લક્ષ્મી ચેમ્બર્સ, ન્યૂ સ્ટેશન રોડ, ભુજ પર આવો.',
    },
  },
];

function Faq() {
  const { t } = useLang();
  return (
    <section id="faq" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-12">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1fr_1.5fr] md:gap-12">
        <Reveal>
          <Heading
            eyebrow={{ en: 'Questions', gu: 'પ્રશ્નો' }}
            title={{ en: 'Before you book', gu: 'બુક કરતા પહેલાં' }}
            gu="વારંવાર પૂછાતા પ્રશ્નો"
            sub={t({ en: 'Anything else, just ask on WhatsApp.', gu: 'બીજું કંઈ પૂછવું હોય તો WhatsApp કરો.' })}
          />
        </Reveal>
        <Reveal className={cn(card, 'divide-y divide-black/[0.06] px-6')}>
          {FAQS.map((f) => (
            <details key={f.q.en} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg text-base font-semibold">
                {t(f.q)}
                <span
                  aria-hidden="true"
                  className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/[0.04] text-lg text-black/50 transition-transform duration-300 group-open:rotate-45', ease)}
                >
                  +
                </span>
              </summary>
              <p className="mt-2 pr-12 text-sm text-black/60 md:text-base">{t(f.a)}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- Final CTA ---------- */

function Book() {
  const { t, lang } = useLang();
  return (
    <section id="book" className="scroll-mt-24 px-4 pb-16 md:px-8 md:pb-12">
      <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#0f2a20] p-6 text-white md:p-10">
        <Snowfall density={0.8} />
        <div className="relative grid gap-10 md:grid-cols-[1.2fr_1fr] md:items-end">
          <div>
            <p className="text-sm font-semibold text-white/60">{t({ en: 'Kashmir Winter Tour 2026', gu: 'કાશ્મીર વિન્ટર ટૂર 2026' })}</p>
            <h2 className="mt-2 max-w-[680px] text-3xl font-bold tracking-tight md:text-4xl">
              {lang === 'en' ? (
                <>
                  Book your seat
                  <br />
                  before the group fills
                </>
              ) : (
                <>
                  ગ્રુપ ભરાય તે પહેલાં
                  <br />
                  સીટ બુક કરો
                </>
              )}
            </h2>
            {lang === 'en' && (
              <p lang="gu" className="mt-4 text-lg text-white/75">
                સીટ બુકિંગ માટે આજે જ સંપર્ક કરો
              </p>
            )}
            <p className="mt-4 max-w-md text-base text-white/60">
              {t({
                en: 'Send your date and number of people on WhatsApp. We reply with seat availability and payment details.',
                gu: 'WhatsApp પર તારીખ અને કેટલા લોકો છો તે મોકલો. અમે સીટ અને પેમેન્ટની વિગત મોકલીશું.',
              })}
            </p>
          </div>

          <div className="space-y-3">
            <a
              href={waLink()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('kashmir_tour_whatsapp', { from: 'final' })}
              className="tap flex items-center justify-between rounded-full bg-[#25D366] py-2 pl-6 pr-2 text-base font-semibold text-white"
            >
              <span className="flex items-center gap-2">
                <WhatsappLogo weight="fill" className="h-5 w-5" /> WhatsApp {PHONES[0].display}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                <ArrowRight className="h-5 w-5" />
              </span>
            </a>
            <div className="grid grid-cols-2 gap-3">
              {PHONES.map((p) => (
                <a
                  key={p.tel}
                  href={`tel:${p.tel}`}
                  onClick={() => track('kashmir_tour_call', { from: 'final', who: p.label })}
                  className="tap rounded-2xl bg-white/10 px-4 py-3 transition-colors duration-300 hover:bg-white/15"
                >
                  <span className="flex items-center gap-2 text-xs text-white/60">
                    <Phone className="h-3.5 w-3.5" /> {t({ en: 'Call', gu: 'કૉલ કરો' })}
                  </span>
                  <span className="mt-1 block font-semibold">{p.display}</span>
                </a>
              ))}
            </div>
            <p className="flex items-start gap-2 pt-2 text-sm text-white/60">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              {t(ADDRESS)}
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  const { t } = useLang();
  return (
    <footer className="px-4 pb-32 md:px-8 md:pb-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 border-t border-black/[0.08] pt-6 text-sm text-black/50 md:flex-row md:items-center md:justify-between">
        <p>{t({ en: '© 2026 Sanzari Tourism, Bhuj. Group tours since 1990.', gu: '© 2026 સંઝરી ટુરિઝમ, ભુજ. 1990થી ગ્રુપ ટૂર.' })}</p>
        <a href="/" className="font-medium text-black/70 hover:text-black">
          {t({ en: 'See all tours on sanzaritourism.com', gu: 'sanzaritourism.com પર બધી ટૂર જુઓ' })}
        </a>
      </div>
    </footer>
  );
}

/* ---------- Mobile booking bar ---------- */

function MobileBar() {
  const { t } = useLang();
  const st = useSiteText();
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    // Hidden over the hero and booking card (they have their own buttons) and over the journey map.
    const ids = ['top', 'journey', 'book'];
    const visible = new Set<string>(['top']);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
      setShow(visible.size === 0);
    });
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={cn(
        'fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-50 transition-[transform,opacity] duration-500 md:hidden',
        ease,
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-8 opacity-0'
      )}
    >
      <div className="flex items-center justify-between gap-3 rounded-full bg-[#0f2a20]/95 p-2 pl-6 text-white shadow-2xl shadow-black/30 backdrop-blur-xl">
        <p className="leading-tight">
          <span className="block text-xs text-white/60">{t({ en: 'From', gu: 'થી શરૂ' })}</span>
          <span className="text-lg font-bold">{st('price.sleeper')}</span>
        </p>
        <a
          href={waLink()}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('kashmir_tour_whatsapp', { from: 'mobile_bar' })}
          className="tap flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-base font-semibold"
        >
          <WhatsappLogo weight="fill" className="h-5 w-5" /> {t(BOOK_SEAT)}
        </a>
      </div>
    </div>
  );
}

/* ---------- Page ---------- */

export default function KashmirGroupTourLanding() {
  const [lang, setLangState] = React.useState<Lang>('en');
  const [reelOpen, setReelOpen] = React.useState(false);
  const closeReel = React.useCallback(() => setReelOpen(false), []);

  // Remember the visitor's language on this device.
  React.useEffect(() => {
    try {
      if (window.localStorage.getItem(LANG_KEY) === 'gu') setLangState('gu');
    } catch {}
  }, []);
  const setLang = React.useCallback((l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem(LANG_KEY, l);
    } catch {}
  }, []);
  const value = React.useMemo(() => ({ lang, setLang }), [lang, setLang]);

  return (
    <LangContext.Provider value={value}>
      <div lang={lang} className="home-ui min-h-screen bg-[hsl(var(--home-bg))] font-manrope text-black">
        <a href="#main" className="skip-link rounded-full bg-black px-4 py-2 text-sm font-semibold text-white">
          {lang === 'en' ? 'Skip to content' : 'મુખ્ય ભાગ પર જાઓ'}
        </a>
        <Nav />
        <main id="main">
          <Hero onOpenReel={() => setReelOpen(true)} />
          <Dates />
          <Tagline />
          <JourneyMap lang={lang} />
          <DayByDay />
          <Stays />
          <Places />
          <Feedback />
          <Price />
          <Packing />
          <Faq />
          <Book />
        </main>
        <Footer />
        <MobileBar />
        {reelOpen && <ReelFullscreen onClose={closeReel} />}
      </div>
    </LangContext.Provider>
  );
}
