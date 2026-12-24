'use client';

import * as React from 'react';
import { Bus, Car, Buildings as Hotel, MapPin, Phone, ForkKnife as Utensils, X, Play, Train, Moon, ArrowRight, Bed as BedDouble, House as Home, ArrowsOut as Maximize2, WhatsappLogo } from '@phosphor-icons/react';
import { logAnalyticsEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import { heroPhotos } from '@/components/hero-section';
import { SectionHeader } from '@/components/home/section-header';
import { useSiteImage, useSiteText } from '@/lib/site-content';

// Kashmir Winter Tour 2026 - group tour from Bhuj. Content mirrors the promo reel.
export const DEPARTURES = ['2026-11-26', '2026-12-05', '2026-12-15', '2026-12-26', '2027-01-06', '2027-01-17', '2027-01-28'];

const wiki = (path: string) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}`;

// The route, in travel order. Place photos are from Wikimedia Commons (500px thumbnails).
export const ROUTE: { title: string; gu: string; places: string; image: string; stay?: string; icon?: React.ElementType }[] = [
  { title: 'Bhuj to Jammu', gu: 'ભુજથી જમ્મુ', places: 'AC sleeper bus, then Sleeper or 3AC train', image: wiki('c/cc/Humsafar_Express_TPTY_JAMMU_TAWI_02102019.jpg/500px-Humsafar_Express_TPTY_JAMMU_TAWI_02102019.jpg'), icon: Train },
  { title: 'Srinagar', gu: 'શ્રીનગર', places: 'City tour, evening by Dal Lake', image: wiki('a/ad/Shankaracharya_Temple%2C_Srinagar_and_views_around_-_vrvvkbjk2k23iph_%2867%29.jpg/500px-Shankaracharya_Temple%2C_Srinagar_and_views_around_-_vrvvkbjk2k23iph_%2867%29.jpg'), stay: '3 nights' },
  { title: 'Dal Lake', gu: 'દાલ લેક', places: 'Evening walk along the lake', image: wiki('2/24/Dal_lake_by_Ahanger_HOBO.jpg/500px-Dal_lake_by_Ahanger_HOBO.jpg') },
  { title: 'Gulmarg', gu: 'ગુલમર્ગ', places: 'Snow hill station, Hazratbal in the evening', image: wiki('f/fe/Abandoned_Gulmarg_Hotel.jpg/500px-Abandoned_Gulmarg_Hotel.jpg') },
  { title: 'Sonamarg', gu: 'સોનમર્ગ', places: 'Ganderbal Sindh River, Sonamarg Glacier', image: wiki('8/8f/SonamargValley.jpg/500px-SonamargValley.jpg') },
  { title: 'Mughal gardens', gu: 'મુગલ ગાર્ડન', places: 'Shankaracharya Temple, Shalimar Garden, Nishat Bagh, Mughal Garden', image: wiki('1/1d/Shalimar_Bagh%2C_Srinagar.jpg/500px-Shalimar_Bagh%2C_Srinagar.jpg') },
  { title: 'Kesar & apple valleys', gu: 'કેસર વેલી', places: 'Kesar fields, Apple Valley, Bat Factory', image: wiki('a/ad/Saffron_From_Pampore.jpg/500px-Saffron_From_Pampore.jpg') },
  { title: 'Pahalgam', gu: 'પહેલગામ', places: 'Pahalgam, Aishmuqam', image: wiki('1/19/Betaab_Valley_Pahalgam.jpg/500px-Betaab_Valley_Pahalgam.jpg'), stay: '1 night' },
  { title: 'Jammu, then home', gu: 'જમ્મુ → ભુજ', places: 'Night in Jammu, sleeper train and bus to Bhuj', image: wiki('c/c2/Bahu_Fort%2C_Jammu.jpg/500px-Bahu_Fort%2C_Jammu.jpg'), stay: '1 night', icon: Home },
];

const FACTS = [
  { icon: Moon, label: '5 nights', sub: '2 star hotels' },
  { icon: Utensils, label: 'Breakfast + dinner', sub: 'Every day' },
  { icon: Car, label: 'Private car', sub: 'In Kashmir' },
  { icon: BedDouble, label: '4 bed room', sub: 'Deluxe' },
];

export const NOT_INCLUDED = ['Shikara', 'Gondola', 'Horse ride', 'Union cab', 'Garden entry', 'Shopping', 'Personal expenses'];

export const PHONES = [
  { label: 'Office', display: '63551 35992', tel: '+916355135992', wa: '916355135992' },
  { label: 'Rizwan', display: '78746 35992', tel: '+917874635992', wa: '917874635992' },
];

const WA_MESSAGE = 'Hi Sanzari Tourism, mane Kashmir Winter Tour 2026 (Bhuj thi) ni details joiye che.';
export const KASHMIR_WHATSAPP = `https://wa.me/${PHONES[0].wa}?text=${encodeURIComponent(WA_MESSAGE)}`;

export const REEL_SRC = '/videos/kashmir-winter-2026.mp4';
export const REEL_POSTER = '/videos/kashmir-winter-2026-poster.jpg';

const toDate = (iso: string) => new Date(`${iso}T00:00:00`);

export function useToday() {
  // Computed after mount so the static HTML and the browser agree.
  const [today, setToday] = React.useState<Date | null>(null);
  React.useEffect(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    setToday(d);
  }, []);
  return today;
}

// Label for the next group still to leave, e.g. "5 Nov". Empty until mounted.
export function useNextDepartureLabel() {
  const today = useToday();
  const next = today ? DEPARTURES.find((iso) => toDate(iso) >= today) : undefined;
  return next ? toDate(next).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
}

const surface = 'rounded-3xl bg-card ring-1 ring-black/[0.05] dark:ring-white/10';

/* ---------- Reel ---------- */

// Muted preview that plays while on screen; tap opens it full screen with sound.
function ReelPreview({ onOpen, className }: { onOpen: () => void; className?: string }) {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? video.play().catch(() => {}) : video.pause()),
      { threshold: 0.5 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn('tap group relative block aspect-[9/16] overflow-hidden rounded-xl bg-black text-left', className)}
      aria-label="Play the Kashmir tour reel with sound"
    >
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        src={REEL_SRC}
        poster={REEL_POSTER}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
      />
      <span className="absolute inset-x-0 bottom-0 h-48 bg-black/45 md:hidden" aria-hidden="true" />
      <span className="absolute bottom-3 left-3 hidden items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-bold text-black md:flex">
        <Play weight="fill" className="h-3.5 w-3.5" /> Play with sound
      </span>
      <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur">
        <Maximize2 className="h-4 w-4" />
      </span>
    </button>
  );
}

export function ReelFullscreen({ onClose }: { onClose: () => void }) {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    videoRef.current?.play().catch(() => {});
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    logAnalyticsEvent('kashmir_reel_open', {});
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95" role="dialog" aria-modal="true" aria-label="Kashmir tour reel">
      <video
        ref={videoRef}
        className="h-full max-h-[100dvh] w-full max-w-[calc(100dvh*9/16)] object-contain"
        src={REEL_SRC}
        poster={REEL_POSTER}
        controls
        playsInline
        autoPlay
      />
      <button
        type="button"
        onClick={onClose}
        className="tap absolute right-4 top-[calc(env(safe-area-inset-top,0px)+1rem)] flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur"
        aria-label="Close video"
      >
        <X className="h-5 w-5" />
      </button>
      <a
        href={KASHMIR_WHATSAPP}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => logAnalyticsEvent('kashmir_tour_whatsapp', { from: 'reel' })}
        className="tap absolute bottom-[calc(env(safe-area-inset-bottom,0px)+5rem)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#25D366] px-6 py-3 text-sm font-bold text-white shadow-lg md:bottom-8"
      >
        Book on WhatsApp
      </a>
    </div>
  );
}

/* ---------- Pieces ---------- */

function DateChips() {
  const today = useToday();
  const next = today ? DEPARTURES.find((iso) => toDate(iso) >= today) : undefined;
  const daysToNext = today && next ? Math.round((toDate(next).getTime() - today.getTime()) / 86400000) : null;

  return (
    <div>
      <SectionHeader
        title="Departure dates"
        sub={daysToNext === null ? 'Tap a date to ask on WhatsApp' : daysToNext === 0 ? 'Next group leaves today' : `Next group leaves in ${daysToNext} days`}
        className="[&_h2]:text-lg md:[&_h2]:text-2xl"
      />
      <div className="no-scrollbar mt-4 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 md:flex-wrap md:px-0">
        {DEPARTURES.map((iso) => {
          const d = toDate(iso);
          const isPast = today ? d < today : false;
          const isNext = iso === next;
          const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
          return (
            <a
              key={iso}
              href={isPast ? undefined : `${KASHMIR_WHATSAPP}${encodeURIComponent(` Date: ${label}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={isPast}
              aria-label={isPast ? `${label}, already left` : `Ask about ${label}`}
              className={cn(
                'tap flex h-[76px] w-[62px] shrink-0 snap-start flex-col items-center justify-center rounded-2xl text-center',
                isNext ? 'bg-primary text-primary-foreground' : 'bg-card ring-1 ring-black/[0.05] dark:ring-white/10',
                isPast && 'pointer-events-none opacity-40'
              )}
            >
              <span className={cn('text-xs', isNext ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
                {d.toLocaleDateString('en-IN', { month: 'short' })}
              </span>
              <span className={cn('text-xl font-bold', isPast && 'line-through')}>
                {d.toLocaleDateString('en-IN', { day: '2-digit' })}
              </span>
              <span className={cn('text-xs', isNext ? 'text-primary-foreground/75' : 'text-muted-foreground')}>
                {isPast ? 'Left' : d.toLocaleDateString('en-IN', { weekday: 'short' })}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function Prices() {
  const st = useSiteText();
  const rows = [
    { label: 'With sleeper train', price: st('price.sleeper') },
    { label: 'With 3AC train', price: st('price.3ac') },
  ];
  return (
    <div className="px-4 md:px-0">
      <div className={cn(surface, 'divide-y divide-border/70 px-4 md:grid md:grid-cols-2 md:gap-x-10 md:divide-y-0 md:px-6')}>
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between py-4">
            <span className="flex items-center gap-3 text-sm">
              <Train className="h-4 w-4 text-muted-foreground" />
              {r.label}
            </span>
            <span className="text-right">
              <span className="text-lg font-bold">{r.price}</span>
              <span className="block text-xs text-muted-foreground">per person</span>
            </span>
          </div>
        ))}
        <p className="py-3 text-sm text-muted-foreground md:col-span-2 md:border-t md:border-border/70">
          Private couple room: <span className="font-semibold text-foreground">+₹4,000</span> per couple
        </p>
      </div>
    </div>
  );
}

function RouteTimeline() {
  // The line fills as the middle of the screen moves down the list.
  const listRef = React.useRef<HTMLOListElement>(null);
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = listRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const anchor = window.innerHeight * 0.55;
      setProgress(Math.min(1, Math.max(0, (anchor - rect.top) / rect.height)));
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
  }, []);

  const steps = ROUTE.length;
  // How far along the route we are, in stops (e.g. 3.4 = between stop 3 and 4).
  const position = progress * steps;

  return (
    <div>
      <SectionHeader title="Your route" sub="15 places, from Bhuj and back" className="[&_h2]:text-lg md:[&_h2]:text-2xl" />
      {/* Two columns on PC: read down the first, then the second. */}
      <ol ref={listRef} className="mt-4 px-4 md:grid md:grid-flow-col md:grid-cols-2 md:grid-rows-5 md:gap-x-6 md:px-0">
        {ROUTE.map((stop, i) => {
          const reached = position > i + 0.15;
          const fill = Math.min(1, Math.max(0, position - i - 0.15));
          const isLast = i === steps - 1;
          const Icon = stop.icon;
          return (
            <li key={stop.title} className="relative flex gap-4 pb-3 md:gap-3">
              {/* connector to the next stop: grey track with a green fill */}
              {!isLast && (
                <span className={cn('absolute left-[17px] top-[54px] h-[calc(100%-36px)] w-[2px] overflow-hidden rounded-full bg-border', i === 4 && 'md:hidden')} aria-hidden="true">
                  <span className="block h-full w-full origin-top bg-primary" style={{ transform: `scaleY(${fill})` }} />
                </span>
              )}
              <span
                className={cn(
                  'relative z-10 mt-[18px] flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors duration-300',
                  reached ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground ring-1 ring-black/[0.08] dark:ring-white/15'
                )}
              >
                {Icon ? <Icon className="h-4 w-4" /> : i}
              </span>
              <div className={cn(surface, 'flex min-w-0 flex-1 items-center gap-3 p-2 pr-4')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={stop.image} alt={stop.title} loading="lazy" className="h-[72px] w-[72px] shrink-0 rounded-2xl bg-muted object-cover" />
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold">
                    <span className="truncate">{stop.title}</span>
                    {stop.stay && (
                      <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-primary dark:text-emerald-300">
                        <Hotel className="h-3 w-3" />
                        {stop.stay}
                      </span>
                    )}
                  </p>
                  <p lang="gu" className="text-sm text-muted-foreground">{stop.gu}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{stop.places}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-1 px-4 text-xs text-muted-foreground md:px-0">Place photos from Wikimedia Commons.</p>
    </div>
  );
}

function NotIncluded() {
  return (
    <div className="px-4 md:px-0">
      <details className={cn(surface, 'group px-4 py-4')}>
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium">
          Not included in the price
          <span className="text-lg text-muted-foreground transition-transform group-open:rotate-45">+</span>
        </summary>
        <p className="mt-2 text-sm text-muted-foreground">{NOT_INCLUDED.join(', ')}.</p>
      </details>
    </div>
  );
}

function BookCard() {
  const next = useNextDepartureLabel();
  const st = useSiteText();
  const photo = useSiteImage('home.kw.image');
  return (
    <div id="book-kashmir" className="scroll-mt-6 px-4 md:px-0">
      <div className="relative overflow-hidden rounded-3xl bg-[#0f2a20] text-white">
        {/* photo strip */}
        <div className="relative h-32 md:h-28">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[#0f2a20]/40" />
          {next && (
            <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#0f2a20] backdrop-blur md:left-6 md:top-6">
              <span className="h-2 w-2 rounded-full bg-[#25D366]" /> Next group leaves {next}
            </span>
          )}
        </div>

        <div className="p-4 md:p-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-2xl font-bold">{st('home.kw.book')}</p>
              <p className="mt-1 text-sm text-white/65">{st('home.kw.bookSub')}</p>
            </div>
            <p className="shrink-0 text-right">
              <span className="block text-xs text-white/55">from</span>
              <span className="text-2xl font-bold">{st('price.sleeper')}</span>
            </p>
          </div>

          <a
            href={KASHMIR_WHATSAPP}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => logAnalyticsEvent('kashmir_tour_whatsapp', { from: 'section' })}
            className="tap cta-shine mt-6 flex items-center gap-4 rounded-full bg-[#25D366] py-2 pl-2 pr-6 text-white shadow-lg shadow-[#25D366]/30"
          >
            <span className="cta-ring relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#25D366]">
              <WhatsappLogo weight="fill" className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-bold">Chat on WhatsApp</span>
              <span className="block text-xs text-white/85">{PHONES[0].display}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0" />
          </a>

          <div className="mt-3 grid grid-cols-2 gap-3">
            {PHONES.map((ph) => (
              <a
                key={ph.tel}
                href={`tel:${ph.tel}`}
                onClick={() => logAnalyticsEvent('kashmir_tour_call', { from: 'section', who: ph.label })}
                className="tap flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/10"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <Phone weight="fill" className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs text-white/60">Call {ph.label}</span>
                  <span className="block text-sm font-semibold">{ph.display}</span>
                </span>
              </a>
            ))}
          </div>

          <p className="mt-4 flex items-start gap-2 text-xs text-white/55">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Office 210, Laxmi Chambers, New Station Road, Bhuj, Kutch
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Section ---------- */

export default function KashmirWinterTour() {
  const [reelOpen, setReelOpen] = React.useState(false);
  const closeReel = React.useCallback(() => setReelOpen(false), []);
  const st = useSiteText();
  const photo = useSiteImage('home.kw.image');

  return (
    <section id="kashmir-tour" className="scroll-mt-6 pb-4 pt-10 md:scroll-mt-24 md:pb-6 md:pt-12">
      <div className="md:mx-auto md:max-w-6xl md:px-8">
        {/* Cover */}
        <div className="px-4 md:px-0">
          <div className="relative overflow-hidden rounded-3xl bg-primary text-white md:rounded-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="Snow covered meadow and frozen pond in Kashmir at sunset" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-black/30" />
            <span className="absolute right-4 top-4 rounded-full bg-black/30 px-2 py-0.5 text-xs text-white/70 backdrop-blur">Photo: Rajarshi Mitra, CC BY 2.0</span>
            <div className="relative flex min-h-[430px] flex-col justify-end p-4 md:min-h-[400px] md:flex-row md:items-end md:justify-between md:gap-8 md:p-8">
              <div>
                <p className="text-sm text-white/80">{st('home.kw.kicker')}</p>
                <h2 className="mt-2 text-4xl font-semibold md:text-5xl">{st('home.kw.title')}</h2>
                <p lang="gu" className="mt-2 text-lg text-white/85 md:text-xl">{st('home.kw.gu')}</p>
              </div>
              <div className="mt-6 flex items-center justify-between gap-3 rounded-full bg-white/15 p-2 pl-4 backdrop-blur-xl md:mt-0 md:shrink-0">
                <p className="whitespace-nowrap">
                  <span className="text-xl font-bold">{st('price.sleeper')}</span>
                  <span className="text-xs text-white/70"> / person</span>
                </p>
                <a href="#book-kashmir" className="tap rounded-full bg-white px-4 py-3 text-sm font-bold text-[#0f2a20]">
                  Book now
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* What's included, one strip */}
        <div className="mt-3 px-4 md:mt-4 md:px-0">
          <ul className={cn(surface, 'grid grid-cols-2 md:grid-cols-4')}>
            {FACTS.map(({ icon: Icon, label, sub }, i) => (
              <li
                key={label}
                className={cn(
                  'flex items-center gap-3 px-4 py-4 md:px-6',
                  i % 2 === 1 && 'border-l border-border/70',
                  i >= 2 && 'border-t border-border/70 md:border-t-0',
                  i === 2 && 'md:border-l'
                )}
              >
                <Icon className="h-5 w-5 shrink-0 text-primary dark:text-emerald-300" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="block text-xs text-muted-foreground">{sub}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 md:mt-8 md:grid-cols-[280px_minmax(0,1fr)] md:gap-10 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Reel: a compact card on phones, sticky beside the route on desktop */}
          <aside className="px-4 md:sticky md:top-24 md:self-start md:px-0">
            <div className="relative md:rounded-3xl md:bg-card md:p-3 md:ring-1 md:ring-black/[0.05] md:dark:ring-white/10">
              <ReelPreview onOpen={() => setReelOpen(true)} className="w-full rounded-3xl md:rounded-xl" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 text-white md:pointer-events-auto md:static md:px-2 md:pb-2 md:pt-4 md:text-foreground">
                <p className="font-semibold md:text-lg">The whole trip in 2 minutes</p>
                <p className="mt-1 text-sm text-white/80 md:text-muted-foreground">Dates, hotels, places and price in one short reel.</p>
                <button
                  type="button"
                  onClick={() => setReelOpen(true)}
                  className="tap pointer-events-auto mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0f2a20] md:bg-primary md:text-primary-foreground"
                >
                  <Play weight="fill" className="h-3.5 w-3.5" /> Watch reel
                </button>
                <div className="pointer-events-none mt-4 hidden space-y-2 border-t border-border/70 pt-4 text-sm text-muted-foreground md:block">
                  <p className="flex items-center gap-2"><Bus className="h-4 w-4" /> Bhuj to Jammu by AC sleeper bus + train</p>
                  <p className="flex items-center gap-2"><Car className="h-4 w-4" /> Private car inside Kashmir</p>
                </div>
              </div>
            </div>
          </aside>

          <div className="min-w-0 space-y-10 md:space-y-8">
            <DateChips />
            <Prices />
            <RouteTimeline />
            <NotIncluded />
            <BookCard />
          </div>
        </div>
      </div>

      {reelOpen && <ReelFullscreen onClose={closeReel} />}
    </section>
  );
}
