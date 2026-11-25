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
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { logAnalyticsEvent } from '@/lib/analytics';
import { Reveal } from '@/components/home/reveal';
import JourneyMap from './journey-map';
import { Snowfall } from './snowfall';
import { LOGO_URL } from '@/components/home/home-hero';
import { DEPARTURES, ROUTE, PHONES, REEL_SRC, REEL_POSTER, ReelFullscreen } from '@/components/kashmir-winter-tour';

// Landing page for the Kashmir Winter Tour 2026 group departures from Bhuj.
// One offer, one action: book a seat on WhatsApp. Every string comes in English and simple Gujarati.

/* ---------- Language ---------- */

type Lang = 'en' | 'gu';
type L = { en: string; gu: string };

const LangContext = React.createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });

function useLang() {
  const { lang } = React.useContext(LangContext);
  const t = React.useCallback((l: L) => l[lang], [lang]);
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
  return today ? DEPARTURES.find((iso) => toDate(iso) >= today) : undefined;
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

// 1 minute horizontal hero video (Gujarati voice, made 26 Nov 2026).
const HERO_VIDEO = '/videos/kashmir-group-tour-hero.mp4';
const HERO_POSTER = '/videos/kashmir-group-tour-hero-poster.jpg';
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
      className={cn(card, 'tap group flex w-full items-center gap-4 p-2 pr-4 text-left')}
      aria-label={t({ en: 'Play the Kashmir tour reel with sound', gu: 'અવાજ સાથે કાશ્મીર ટૂરનો વિડિયો જુઓ' })}
    >
      <span className="relative block aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-2xl bg-black md:w-20">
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
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{t({ en: 'The whole trip in 2 minutes', gu: '2 મિનિટમાં આખી ટ્રીપ' })}</span>
        <span className="mt-1 flex items-center gap-1 text-sm text-black/50">
          <SpeakerSimpleSlash className="h-3.5 w-3.5 shrink-0" /> {t({ en: 'Tap to watch with sound', gu: 'અવાજ સાથે જોવા ટેપ કરો' })}
        </span>
      </span>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-300 group-hover:scale-105">
        <Play weight="fill" className="h-5 w-5" />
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
  const next = today ? DEPARTURES.find((iso) => toDate(iso) >= today) : undefined;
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
    <div className="kgt-rise rounded-3xl bg-black/25 p-4 ring-1 ring-white/15 backdrop-blur-xl md:p-6" style={delay(750)}>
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
          const isPast = today ? d < today : false;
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

function Hero({ onOpenReel }: { onOpenReel: () => void }) {
  const { t, lang } = useLang();
  const lines = lang === 'en' ? ['Kashmir in winter,', 'with a group from Bhuj'] : ['શિયાળામાં કાશ્મીર,', 'ભુજથી ગ્રુપ સાથે'];
  const parallaxRef = useParallax();
  // "watching" plays the 1 minute hero video with sound, full size inside the hero.
  const [watching, setWatching] = React.useState(false);
  const watchRef = React.useRef<HTMLVideoElement>(null);
  const startWatching = () => {
    setWatching(true);
    track('kashmir_tour_hero_video_play');
    requestAnimationFrame(() => {
      const v = watchRef.current;
      if (!v) return;
      v.currentTime = 0;
      v.muted = false;
      v.play().catch(() => {});
    });
  };

  return (
    <section id="top" className="relative px-2 pt-24 md:px-4 md:pt-28">
      <div id="top-sentinel" className="absolute inset-x-0 top-0 h-8" aria-hidden="true" />

      <div className="relative mx-auto flex min-h-[calc(100svh-104px)] max-w-[1400px] flex-col overflow-hidden rounded-3xl bg-[#0f2a20] md:min-h-[680px]">
        <div ref={parallaxRef} className={cn('absolute inset-0 will-change-transform transition-opacity duration-500', watching && 'opacity-0')}>
          {/* Phones: the vertical tour reel. Larger screens: the 1 minute horizontal hero video. Both muted. */}
          <video
            src={REEL_SRC}
            poster={REEL_POSTER}
            muted
            loop
            playsInline
            autoPlay
            preload="metadata"
            aria-hidden="true"
            className="absolute inset-0 h-[115%] w-full object-cover object-[50%_40%] md:hidden"
          />
          <video
            src={HERO_VIDEO}
            poster={HERO_POSTER}
            muted
            loop
            playsInline
            autoPlay
            preload="metadata"
            aria-hidden="true"
            className="absolute inset-0 hidden h-[115%] w-full scale-105 object-cover blur-[3px] md:block"
          />
        </div>
        <div className={cn('absolute inset-0 bg-black/50 transition-opacity duration-500', watching && 'opacity-0')} aria-hidden="true" />
        {!watching && <Snowfall density={1.4} />}

        {/* Watch with sound: the full video, letterboxed, with controls. */}
        {watching && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black duration-500 animate-in fade-in">
            <video
              ref={watchRef}
              src={HERO_VIDEO}
              poster={HERO_POSTER}
              playsInline
              controls
              onEnded={() => setWatching(false)}
              aria-label={t({ en: 'Kashmir group tour, 1 minute video', gu: 'કાશ્મીર ગ્રુપ ટૂર, 1 મિનિટનો વિડિયો' })}
              className="h-full w-full object-contain"
            />
            <button
              type="button"
              onClick={() => setWatching(false)}
              className="tap absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#0f2a20]"
              aria-label={t({ en: 'Close video', gu: 'વિડિયો બંધ કરો' })}
            >
              <X weight="bold" className="h-5 w-5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={startWatching}
          className={cn(
            'tap kgt-rise absolute right-3 top-3 z-10 inline-flex items-center gap-2 rounded-full bg-white/90 py-1.5 pl-1.5 pr-4 text-sm font-semibold text-[#0f2a20] backdrop-blur md:right-6 md:top-6',
            watching && 'hidden'
          )}
          style={delay(300)}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Play weight="fill" className="h-4 w-4" />
          </span>
          {t({ en: 'Watch 1 min video with sound', gu: '1 મિનિટનો વિડિયો અવાજ સાથે જુઓ' })}
        </button>

        <div
          className={cn(
            'relative mt-auto grid gap-6 p-4 pb-4 text-white transition-opacity duration-300 md:p-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-end lg:gap-12 lg:p-16',
            watching && 'pointer-events-none opacity-0'
          )}
        >
          <div>
          <p className="kgt-rise inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur-md" style={delay(100)}>
            <span className="h-2 w-2 rounded-full bg-[#25D366]" aria-hidden="true" />
            {t({ en: 'Group tour from Bhuj, since 1990', gu: 'ભુજથી ગ્રુપ ટૂર, 1990થી' })}
          </p>
          <h1 key={lang} className="mt-4 max-w-[680px] text-4xl font-bold tracking-tight md:mt-6 md:text-6xl">
            {lines.map((line, i) => (
              <span key={line} className="block overflow-hidden pb-1">
                <span className="kgt-line block" style={delay(200 + i * 120)}>
                  {line}
                </span>
              </span>
            ))}
          </h1>
          <p lang="gu" className="kgt-rise mt-3 text-lg font-medium text-white/85 md:text-2xl" style={delay(480)}>
            ભુજથી કાશ્મીર • 9 દિવસ • 15 જગ્યા
          </p>

          <div className="kgt-rise mt-6 flex flex-col gap-4 sm:flex-row sm:items-center md:mt-8" style={delay(600)}>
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
              <span className="text-2xl font-bold text-white">₹13,999</span> {t(PER_PERSON)}
              {lang === 'gu' && 'થી શરૂ'}
            </p>
          </div>
          </div>

          <HeroDates />
        </div>
      </div>

      {/* Proof and reel, right under the photo */}
      <div className="mx-auto mt-2 grid max-w-[1400px] gap-2 md:mt-4 md:grid-cols-[minmax(0,1fr)_400px] md:gap-4">
        <dl className={cn(card, 'grid grid-cols-3 gap-2 p-4 md:p-6')}>
          <div>
            <dt className="text-xs text-black/50">{t({ en: 'Trip', gu: 'ટ્રીપ' })}</dt>
            <dd className="mt-1 text-base font-semibold md:text-xl">{t({ en: '9 days', gu: '9 દિવસ' })}</dd>
          </div>
          <div>
            <dt className="text-xs text-black/50">{t({ en: 'Departures', gu: 'પ્રસ્થાન' })}</dt>
            <dd className="mt-1 text-base font-semibold md:text-xl">{t({ en: '7 groups', gu: '7 ગ્રુપ' })}</dd>
          </div>
          <div>
            <dt className="text-xs text-black/50">{t({ en: 'Trusted since', gu: 'વિશ્વાસ' })}</dt>
            <dd className="mt-1 text-base font-semibold md:text-xl">{t({ en: '1990', gu: '1990થી' })}</dd>
          </div>
        </dl>
        <ReelCard onOpen={onOpenReel} />
      </div>
    </section>
  );
}

/* ---------- Quick facts ---------- */

const FACTS: { icon: React.ElementType; value: L; label: L }[] = [
  { icon: CalendarBlank, value: { en: '9 days', gu: '9 દિવસ' }, label: { en: 'Bhuj to Bhuj', gu: 'ભુજથી ભુજ' } },
  { icon: Mountains, value: { en: '15 places', gu: '15 જગ્યા' }, label: { en: 'Srinagar to Pahalgam', gu: 'શ્રીનગરથી પહેલગામ' } },
  { icon: Moon, value: { en: '5 nights', gu: '5 રાત' }, label: { en: 'Hotels and houseboat', gu: 'હોટલ અને હાઉસબોટ' } },
  { icon: ForkKnife, value: { en: 'Breakfast + dinner', gu: 'નાસ્તો + જમવાનું' }, label: { en: 'Every day of the stay', gu: 'રોકાણ દરમિયાન રોજ' } },
];

function Facts() {
  const { t } = useLang();
  return (
    <section aria-label={t({ en: 'Tour at a glance', gu: 'ટૂર એક નજરે' })} className="px-4 md:px-8">
      <Reveal className="mx-auto max-w-6xl">
        <ul className={cn(card, 'grid grid-cols-2 md:grid-cols-4')}>
          {FACTS.map(({ icon: Icon, value, label }, i) => (
            <li
              key={value.en}
              className={cn(
                'flex flex-col gap-2 p-4 md:p-6',
                i % 2 === 1 && 'border-l border-black/[0.06]',
                i >= 2 && 'border-t border-black/[0.06] md:border-t-0',
                i === 2 && 'md:border-l'
              )}
            >
              <Icon className="h-6 w-6 text-primary" />
              <span className="text-lg font-bold md:text-xl">{t(value)}</span>
              <span className="text-sm text-black/50">{t(label)}</span>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

/* ---------- Section heading ---------- */

// In English mode a short Gujarati line sits under the title; in Gujarati mode the title already is Gujarati.
function Heading({ eyebrow, title, sub, gu, id }: { eyebrow: L; title: L; sub?: string; gu?: string; id?: string }) {
  const { t, lang } = useLang();
  return (
    <div className="max-w-[680px]">
      <p className="text-sm font-semibold text-primary">{t(eyebrow)}</p>
      <h2 id={id} className="mt-2 text-3xl font-bold tracking-tight md:text-5xl">
        {t(title)}
      </h2>
      {gu && lang === 'en' && (
        <p lang="gu" className="mt-2 text-lg text-black/70">
          {gu}
        </p>
      )}
      {sub && <p className="mt-4 text-base text-black/60 md:text-lg">{sub}</p>}
    </div>
  );
}

/* ---------- Departure dates ---------- */

function Dates() {
  const { t, locale } = useLang();
  const today = useToday();
  const next = useNextDeparture();
  const daysToNext = today && next ? Math.round((toDate(next).getTime() - today.getTime()) / 86400000) : null;

  const months = ['2026-10', '2026-11', '2026-12'];

  const sub =
    daysToNext === null
      ? t({
          en: 'Seven groups leave Bhuj between October and December 2026. Tap a date to ask for seats.',
          gu: 'ઓક્ટોબરથી ડિસેમ્બર 2026 વચ્ચે 7 ગ્રુપ ભુજથી નીકળશે. સીટ માટે તારીખ પર ટેપ કરો.',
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
    <section id="dates" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Heading
            eyebrow={{ en: 'Departure dates', gu: 'પ્રસ્થાન તારીખો' }}
            title={{ en: 'Pick your group', gu: 'તમારું ગ્રુપ પસંદ કરો' }}
            gu="તમારી તારીખ પસંદ કરો"
            sub={sub}
          />
        </Reveal>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {months.map((month, m) => {
            const dates = DEPARTURES.filter((d) => d.startsWith(month));
            const name = toDate(`${month}-01`).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
            return (
              <Reveal key={month} delay={m * 80} className={cn(card, 'p-4 md:p-6')}>
                <p className="text-sm font-semibold text-black/50">{name}</p>
                <ul className="mt-4 space-y-2">
                  {dates.map((iso) => {
                    const d = toDate(iso);
                    const isPast = today ? d < today : false;
                    const isNext = iso === next;
                    const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                    return (
                      <li key={iso}>
                        <a
                          href={isPast ? undefined : waLink(` Date: ${label}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-disabled={isPast}
                          onClick={() => track('kashmir_tour_whatsapp', { from: 'date', date: iso })}
                          className={cn(
                            'tap flex items-center justify-between rounded-2xl p-3 pl-4',
                            isNext ? 'bg-primary text-primary-foreground' : 'bg-black/[0.03] hover:bg-black/[0.06]',
                            isPast && 'pointer-events-none opacity-40'
                          )}
                        >
                          <span className="flex items-baseline gap-2">
                            <span className={cn('text-2xl font-bold', isPast && 'line-through')}>
                              {d.toLocaleDateString('en-IN', { day: '2-digit' })}
                            </span>
                            <span className={cn('text-sm', isNext ? 'text-primary-foreground/75' : 'text-black/50')}>
                              {d.toLocaleDateString(locale, { weekday: 'long' })}
                            </span>
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-3 py-1 text-xs font-semibold',
                              isNext ? 'bg-white text-primary' : isPast ? 'text-black/50' : 'bg-white text-black ring-1 ring-black/[0.06]'
                            )}
                          >
                            {isPast
                              ? t({ en: 'Left', gu: 'નીકળી ગયું' })
                              : isNext
                                ? t({ en: 'Next group', gu: 'આગળનું ગ્રુપ' })
                                : t({ en: 'Ask for seats', gu: 'સીટ પૂછો' })}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- Tagline reveal ---------- */

const TAGLINE: L = {
  en: 'Snow in Gulmarg, gardens in Srinagar and a quiet night on Dal Lake. You enjoy Kashmir, we look after the trains, rooms and meals.',
  gu: 'ગુલમર્ગમાં બરફ, શ્રીનગરના બગીચા અને દાલ લેક પર શાંત રાત. તમે કાશ્મીરની મજા માણો, ટ્રેન, રૂમ અને જમવાનું અમે સંભાળીશું.',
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
    <section className="px-4 py-16 md:px-8 md:py-24" aria-label={t({ en: 'Why this tour', gu: 'આ ટૂર કેમ' })}>
      <p ref={ref} className="mx-auto max-w-[680px] text-4xl font-semibold tracking-tight md:text-5xl">
        {words.map((word, i) => (
          <span key={`${text}-${i}`} className={cn('transition-opacity duration-500', ease, i < lit ? 'opacity-100' : 'opacity-30')}>
            {word}{' '}
          </span>
        ))}
      </p>
    </section>
  );
}

/* ---------- Stays ---------- */

const STAYS: { nights: L; place: L; note: L; image: string }[] = [
  { nights: NIGHTS['2 nights'], place: { en: 'Srinagar', gu: 'શ્રીનગર' }, note: { en: 'Hotel, deluxe 4 bed rooms', gu: 'હોટલ, ડીલક્સ 4 બેડ રૂમ' }, image: ROUTE[1].image },
  { nights: NIGHTS['1 night'], place: { en: 'Dal Lake houseboat', gu: 'દાલ લેક હાઉસબોટ' }, note: { en: 'Deluxe houseboat on the lake', gu: 'તળાવ પર ડીલક્સ હાઉસબોટ' }, image: ROUTE[3].image },
  { nights: NIGHTS['1 night'], place: { en: 'Pahalgam', gu: 'પહેલગામ' }, note: { en: 'Hotel in Pahalgam', gu: 'પહેલગામમાં હોટલ' }, image: ROUTE[7].image },
  { nights: NIGHTS['1 night'], place: { en: 'Jammu', gu: 'જમ્મુ' }, note: { en: 'Rest before the train home', gu: 'ઘરે જતી ટ્રેન પહેલાં આરામ' }, image: ROUTE[8].image },
];

function Stays() {
  const { t } = useLang();
  return (
    <section aria-labelledby="stays-title" className="px-4 py-16 md:px-8 md:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Heading
            id="stays-title"
            eyebrow={{ en: 'Where you stay', gu: 'ક્યાં રોકાશો' }}
            title={{ en: '5 nights, breakfast and dinner included', gu: '5 રાત, નાસ્તો અને જમવાનું સાથે' }}
            sub={t({
              en: '2 star hotels with deluxe 4 bed rooms. Couples can take a private room for ₹3,000 extra per couple.',
              gu: '2 સ્ટાર હોટલમાં ડીલક્સ 4 બેડ રૂમ. કપલ માટે પ્રાઈવેટ રૂમ, કપલ દીઠ ₹3,000 વધારે.',
            })}
          />
        </Reveal>
        <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {STAYS.map((s, i) => (
            <Reveal as="li" key={s.place.en} delay={i * 60}>
              <TiltCard className={cn(card, 'h-full overflow-hidden p-2')}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={big(s.image)} alt={t(s.place)} loading="lazy" className="aspect-[4/3] w-full rounded-2xl bg-black/[0.04] object-cover" />
              <div className="p-2 pt-4 md:p-4">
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
    <section id="packing" aria-labelledby="packing-title" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-24">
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
        <ul className="mt-10 grid grid-cols-3 gap-3 md:grid-cols-6 md:gap-4">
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
  'AC સ્લીપર બસ, પછી ટ્રેન',
  'સિટી ટૂર, શંકરાચાર્ય મંદિર, હઝરતબલ',
  'શાલીમાર ગાર્ડન, મુગલ ગાર્ડન, નિશાત બાગ',
  'ડીલક્સ હાઉસબોટમાં એક રાત',
  'ગાંદરબલ સિંધ નદી, સોનમર્ગ ગ્લેશિયર',
  'બરફમાં એક દિવસ',
  'કેસર વેલી, એપલ વેલી, બેટ ફેક્ટરી',
  'પહેલગામ, ઐશમુકામ',
  'જમ્મુમાં રાત, ટ્રેન અને બસથી ભુજ',
];

function Places() {
  const { t, lang } = useLang();
  return (
    <section id="route" className="scroll-mt-24 bg-white py-16 md:py-24">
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
      <ol className="no-scrollbar mt-10 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 md:mx-auto md:grid md:max-w-6xl md:grid-cols-3 md:overflow-visible md:px-8">
        {ROUTE.map((stop, i) => (
          <li key={stop.title} className="w-[78%] shrink-0 snap-start sm:w-[45%] md:w-auto">
            <Reveal delay={(i % 3) * 60} className="h-full">
              <TiltCard className="h-full overflow-hidden rounded-3xl bg-[hsl(var(--home-bg))] p-2">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={big(stop.image)} alt={stop.title} loading="lazy" className="aspect-[4/3] w-full rounded-2xl bg-black/[0.04] object-cover" />
                <span className="absolute left-2 top-2 flex h-8 min-w-8 items-center justify-center rounded-xl bg-white px-2 text-sm font-bold">
                  {i + 1}
                </span>
                {stop.stay && (
                  <span className="absolute right-2 top-2 rounded-xl bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
                    {NIGHTS[stop.stay] ? t(NIGHTS[stop.stay]) : stop.stay}
                  </span>
                )}
              </div>
              <div className="p-2 pt-4 md:p-4">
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
  { name: { en: 'Sleeper class', gu: 'સ્લીપર ક્લાસ' }, price: '₹13,999', train: { en: 'Sleeper class train, Bhuj to Jammu and back', gu: 'સ્લીપર ક્લાસ ટ્રેન, ભુજથી જમ્મુ અને પાછા' } },
  { name: { en: '3AC', gu: '3AC' }, price: '₹15,999', train: { en: '3AC train, Bhuj to Jammu and back', gu: '3AC ટ્રેન, ભુજથી જમ્મુ અને પાછા' } },
];

const INCLUDED: L[] = [
  { en: 'AC sleeper bus between Bhuj and the train', gu: 'ભુજથી ટ્રેન સુધી AC સ્લીપર બસ' },
  { en: '2 nights Srinagar, 1 night Dal Lake houseboat', gu: 'શ્રીનગર 2 રાત, દાલ લેક હાઉસબોટ 1 રાત' },
  { en: '1 night Pahalgam, 1 night Jammu', gu: 'પહેલગામ 1 રાત, જમ્મુ 1 રાત' },
  { en: 'Breakfast and dinner every day', gu: 'રોજ સવારનો નાસ્તો અને રાતનું જમવાનું' },
  { en: 'Tempo traveller for all sightseeing in Kashmir', gu: 'કાશ્મીરમાં ફરવા માટે ટેમ્પો ટ્રાવેલર' },
];

function Price() {
  const { t, lang } = useLang();
  return (
    <section id="price" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Heading
            eyebrow={{ en: 'Price', gu: 'ભાવ' }}
            title={{ en: 'One price, per person', gu: 'વ્યક્તિ દીઠ એક ભાવ' }}
            gu="વ્યક્તિ દીઠ ભાવ"
            sub={t({ en: 'Choose the train class. Everything else is the same in both.', gu: 'ટ્રેનનો ક્લાસ પસંદ કરો. બાકી બધું બંનેમાં સરખું છે.' })}
          />
        </Reveal>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {PLANS.map((p, i) => (
            <Reveal key={p.name.en} delay={i * 80} className={cn(card, 'flex flex-col p-6 md:p-8')}>
              <div className="flex items-center gap-2 text-sm font-semibold text-black/60">
                <Train className="h-5 w-5 text-primary" /> {t(p.name)}
              </div>
              <p className="mt-4">
                <span className="text-5xl font-bold tracking-tight">{p.price}</span>
                <span className="ml-2 text-sm text-black/50">{t(PER_PERSON)}</span>
              </p>
              <p className="mt-2 text-sm text-black/60">{t(p.train)}</p>
              <ul className="mt-6 space-y-3 border-t border-black/[0.06] pt-6 text-sm md:text-base">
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
                  'tap mt-8 flex items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold',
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
            <p className="mt-2 text-2xl font-bold">+₹3,000</p>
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
      en: 'From Bhuj. The group goes by AC sleeper bus to Rajasthan, then by train through Chandigarh to Jammu. Our office is at 210 Laxmi Chambers, New Station Road, Bhuj.',
      gu: 'ભુજથી. ગ્રુપ AC સ્લીપર બસમાં રાજસ્થાન જાય છે, પછી ટ્રેનમાં ચંડીગઢ થઈને જમ્મુ. અમારી ઓફિસ 210 લક્ષ્મી ચેમ્બર્સ, ન્યૂ સ્ટેશન રોડ, ભુજ પર છે.',
    },
  },
  {
    q: { en: 'What is the difference between ₹13,999 and ₹15,999?', gu: '₹13,999 અને ₹15,999 માં શું ફરક છે?' },
    a: {
      en: 'Only the train class. ₹13,999 is sleeper class and ₹15,999 is 3AC. Hotels, houseboat, meals and the tempo traveller in Kashmir are the same.',
      gu: 'ફક્ત ટ્રેનનો ક્લાસ. ₹13,999 માં સ્લીપર ક્લાસ અને ₹15,999 માં 3AC. હોટલ, હાઉસબોટ, જમવાનું અને કાશ્મીરમાં ટેમ્પો ટ્રાવેલર બંનેમાં સરખું છે.',
    },
  },
  {
    q: { en: 'Can couples get their own room?', gu: 'કપલને અલગ રૂમ મળશે?' },
    a: {
      en: 'Yes. A private couple room costs ₹3,000 extra per couple. Otherwise rooms are deluxe 4 bed rooms shared within the group.',
      gu: 'હા. પ્રાઈવેટ કપલ રૂમ માટે કપલ દીઠ ₹3,000 વધારે. નહીંતર ગ્રુપમાં ડીલક્સ 4 બેડ રૂમ શેર કરવાના હોય છે.',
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
      en: 'Srinagar, Shankaracharya Temple, Hazratbal, Shalimar, Nishat and Mughal gardens, Dal Lake, Sonamarg, Gulmarg, Kesar and Apple valleys, Pahalgam, Aishmuqam and Jammu.',
      gu: 'શ્રીનગર, શંકરાચાર્ય મંદિર, હઝરતબલ, શાલીમાર, નિશાત અને મુગલ ગાર્ડન, દાલ લેક, સોનમર્ગ, ગુલમર્ગ, કેસર અને એપલ વેલી, પહેલગામ, ઐશમુકામ અને જમ્મુ.',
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
    <section id="faq" className="scroll-mt-24 px-4 py-16 md:px-8 md:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1fr_1.5fr] md:gap-16">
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
    <section id="book" className="scroll-mt-24 px-4 pb-16 md:px-8 md:pb-24">
      <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#0f2a20] p-6 text-white md:p-16">
        <Snowfall density={0.8} />
        <div className="relative grid gap-10 md:grid-cols-[1.2fr_1fr] md:items-end">
          <div>
            <p className="text-sm font-semibold text-white/60">{t({ en: 'Kashmir Winter Tour 2026', gu: 'કાશ્મીર વિન્ટર ટૂર 2026' })}</p>
            <h2 className="mt-2 max-w-[680px] text-3xl font-bold tracking-tight md:text-5xl">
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
          <span className="text-lg font-bold">₹13,999</span>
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
          <Facts />
          <Dates />
          <Tagline />
          <JourneyMap lang={lang} />
          <Stays />
          <Places />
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
