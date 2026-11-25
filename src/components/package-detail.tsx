'use client';

import * as React from 'react';
import { X, MapPin, Clock, Users, Wallet, Check, Minus, Info, ArrowRight, WhatsappLogo } from '@phosphor-icons/react';
import { DialogContent, DialogTitle, DialogDescription, Dialog, DialogTrigger, DialogHeader, DialogClose } from '@/components/ui/dialog';
import PackageBookingForm from '@/components/package-booking-form';
import type { Package } from '@/lib/firebase/packages';
import { logAnalyticsEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

// Pexels serves 6000px+ originals by default; ask for a web-sized copy instead.
const sized = (url?: string, w = 1400) =>
  url && url.includes('images.pexels.com') && !url.includes('?') ? `${url}?auto=compress&cs=tinysrgb&w=${w}` : url || '';

const TABS = ['Details', 'Route', 'Includes'] as const;
type Tab = (typeof TABS)[number];

/* ---------- Map ---------- */

// Points for a winding route across a 360x300 map, one per itinerary day.
function routePoints(count: number) {
  const n = Math.max(2, count);
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const x = 40 + t * 280;
    const y = 240 - t * 170 + Math.sin(t * Math.PI * 2.4) * 46;
    return { x: Math.round(x), y: Math.round(y) };
  });
}

// Smooth curve through the points (Catmull-Rom converted to cubic Béziers).
function smoothPath(pts: { x: number; y: number }[]) {
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

// Stylised terrain: soft contour lines like a hiking map.
const CONTOURS = Array.from({ length: 9 }, (_, i) => {
  const cy = 40 + i * 30;
  const a = 10 + (i % 3) * 8;
  return `M -10 ${cy} C 60 ${cy - a}, 120 ${cy + a}, 190 ${cy - a / 2} S 320 ${cy + a}, 380 ${cy - a}`;
});

function RouteMap({ days, active, onSelect }: { days: Package['itinerary']; active: number; onSelect: (i: number) => void }) {
  const pts = React.useMemo(() => routePoints(days.length), [days.length]);
  const d = React.useMemo(() => smoothPath(pts), [pts]);
  const pathRef = React.useRef<SVGPathElement>(null);
  const [length, setLength] = React.useState(0);
  const [drawn, setDrawn] = React.useState(false);

  React.useEffect(() => {
    if (pathRef.current) setLength(pathRef.current.getTotalLength());
    const t = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(t);
  }, [d]);

  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0f2a20]">
      <svg viewBox="0 0 360 300" className="block h-auto w-full" role="img" aria-label={`Route map with ${days.length} days`}>
        <rect width="360" height="300" fill="#0f2a20" />
        {CONTOURS.map((c, i) => (
          <path key={i} d={c} fill="none" stroke="#ffffff" strokeOpacity={0.06 + (i % 3) * 0.02} strokeWidth="1" />
        ))}
        {/* faint river */}
        <path d="M 360 40 C 280 80, 300 160, 220 200 S 120 290, 60 300" fill="none" stroke="#7cc4e8" strokeOpacity="0.25" strokeWidth="6" strokeLinecap="round" />

        {/* route: grey base, then a dotted line that draws itself */}
        <path d={d} fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="6" strokeLinecap="round" />
        <path
          ref={pathRef}
          d={d}
          fill="none"
          stroke="#c8f169"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={length ? `${length}` : undefined}
          strokeDashoffset={length ? (drawn ? 0 : length) : undefined}
          style={{ transition: 'stroke-dashoffset 2.2s cubic-bezier(0.22, 1, 0.36, 1)' }}
          className="route-draw"
        />
        <path d={d} fill="none" stroke="#0f2a20" strokeWidth="1.5" strokeDasharray="2 7" strokeLinecap="round" />

        {/* a traveller moving along the route */}
        <circle r="5" fill="#ffffff" className="route-traveller">
          <animateMotion dur="7s" repeatCount="indefinite" path={d} rotate="auto" />
        </circle>

        {pts.map((p, i) => {
          const isActive = i === active;
          return (
            <g
              key={i}
              transform={`translate(${p.x} ${p.y})`}
              onClick={() => onSelect(i)}
              className="cursor-pointer"
              style={{ opacity: drawn ? 1 : 0, transition: `opacity 400ms ${300 + i * 180}ms` }}
            >
              {isActive && <circle r="16" fill="#c8f169" fillOpacity="0.25" className="route-pulse" />}
              <circle r={isActive ? 11 : 9} fill={isActive ? '#c8f169' : '#ffffff'} />
              <text textAnchor="middle" dy="3.5" fontSize="9" fontWeight="700" fill="#0f2a20">
                {i + 1}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="absolute left-3 top-3 rounded-full bg-black/35 px-3 py-1 text-xs font-medium text-white backdrop-blur">
        {days.length} days · tap a stop
      </div>
      {days[active] && (
        <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-black/40 px-4 py-3 text-white backdrop-blur-md">
          <p className="text-xs text-[#c8f169]">Day {days[active].day || active + 1}</p>
          <p className="truncate text-sm font-semibold">{days[active].title}</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Detail ---------- */

export default function PackageDetail({ pkg }: { pkg: Package }) {
  const [tab, setTab] = React.useState<Tab>('Details');
  const [activeDay, setActiveDay] = React.useState(0);
  const days = pkg.itinerary || [];
  const gallery = pkg.gallery || [];

  const waLink = `https://wa.me/916355135992?text=${encodeURIComponent(`Hi Sanzari Tourism, mane "${pkg.name}" package ni details joiye che.`)}`;

  const stats = [
    { icon: Clock, value: pkg.duration, label: 'Duration' },
    { icon: Users, value: pkg.groupSize, label: 'Group' },
    { icon: Wallet, value: pkg.price, label: 'Per person' },
  ].filter((s) => s.value);

  return (
    <DialogContent
      className={cn(
        'home-ui flex max-w-none flex-col gap-0 overflow-hidden border-0 bg-[hsl(var(--home-bg))] p-0 font-manrope [&>button:last-child]:hidden',
        'left-0 top-0 h-[100dvh] w-full translate-x-0 translate-y-0 rounded-none',
        'md:left-1/2 md:top-1/2 md:h-[88vh] md:max-w-5xl md:-translate-x-1/2 md:-translate-y-1/2 md:flex-row md:rounded-3xl'
      )}
    >
      <DialogTitle className="sr-only">{pkg.name}</DialogTitle>
      <DialogDescription className="sr-only">Details, route and inclusions for the {pkg.name} tour package.</DialogDescription>

      {/* Photo */}
      <div className="relative h-[42vh] shrink-0 md:h-full md:w-[44%]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={sized(pkg.image)} alt={pkg.name} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/10" />
        <DialogClose className="tap absolute left-4 top-[calc(env(safe-area-inset-top,0px)+1rem)] flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-md">
          <X className="h-5 w-5" />
          <span className="sr-only">Close</span>
        </DialogClose>
        {pkg.offer && (
          <span className="absolute bottom-10 left-4 max-w-[85%] rounded-full bg-white/90 px-3 py-2 text-xs font-semibold text-[#0f2a20] backdrop-blur md:bottom-6">
            {pkg.offer}
          </span>
        )}
      </div>

      {/* Sheet */}
      <div className="relative -mt-8 flex min-h-0 flex-1 flex-col rounded-t-3xl bg-[hsl(var(--home-bg))] md:mt-0 md:rounded-none">
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-foreground/15 md:hidden" aria-hidden="true" />

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-4 md:px-8 md:pt-8">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{pkg.name}</h2>
          {pkg.subtitle && (
            <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" /> {pkg.subtitle}
            </p>
          )}

          {stats.length > 0 && (
            <div className="mt-4 grid grid-cols-3 divide-x divide-border/70 rounded-3xl bg-card py-3 ring-1 ring-black/[0.05] dark:ring-white/10">
              {stats.map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex flex-col items-center px-2 text-center">
                  <Icon className="h-4 w-4 text-primary dark:text-emerald-300" />
                  <span className="mt-2 text-sm font-bold">{value}</span>
                  <span className="text-xs text-muted-foreground">{label}</span>
                </div>
              ))}
            </div>
          )}

          {/* Segmented tabs */}
          <div className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-black/[0.05] p-1 dark:bg-white/10" role="tablist">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  'tap rounded-full py-2 text-sm font-semibold transition-colors',
                  tab === t ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="mt-6">
            {tab === 'Details' && (
              <div className="space-y-6">
                {pkg.about && <p className="whitespace-pre-line text-sm text-foreground/80">{pkg.about}</p>}
                {gallery.length > 0 && (
                  <div>
                    <h3 className="font-semibold">Photos</h3>
                    <div className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 md:mx-0 md:grid md:grid-cols-3 md:px-0">
                      {gallery.map((src, i) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={i}
                          src={sized(src, 600)}
                          alt={`${pkg.name} photo ${i + 1}`}
                          loading="lazy"
                          className="aspect-[4/5] w-[42%] shrink-0 snap-start rounded-2xl bg-muted object-cover md:w-full"
                        />
                      ))}
                    </div>
                  </div>
                )}
                {days.length > 0 && (
                  <button type="button" onClick={() => setTab('Route')} className="tap flex w-full items-center justify-between rounded-3xl bg-[#0f2a20] px-4 py-4 text-left text-white">
                    <span>
                      <span className="block font-semibold">See the route on a map</span>
                      <span className="block text-sm text-white/60">{days.length} days, day by day</span>
                    </span>
                    <ArrowRight className="h-5 w-5" />
                  </button>
                )}
              </div>
            )}

            {tab === 'Route' && (
              <div className="space-y-4">
                {days.length > 0 ? (
                  <>
                    <RouteMap days={days} active={activeDay} onSelect={setActiveDay} />
                    <ol className="space-y-2">
                      {days.map((item, i) => (
                        <li key={i}>
                          <button
                            type="button"
                            onClick={() => setActiveDay(i)}
                            className={cn(
                              'tap flex w-full gap-3 rounded-2xl p-3 text-left transition-colors',
                              i === activeDay ? 'bg-card ring-1 ring-black/[0.06] dark:ring-white/10' : 'hover:bg-card/60'
                            )}
                          >
                            <span
                              className={cn(
                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                                i === activeDay ? 'bg-primary text-primary-foreground' : 'bg-black/[0.06] text-muted-foreground dark:bg-white/10'
                              )}
                            >
                              {item.day || i + 1}
                            </span>
                            <span className="min-w-0">
                              <span className="block font-semibold">{item.title}</span>
                              {item.details && (
                                <span className={cn('mt-1 block whitespace-pre-line text-sm text-muted-foreground', i !== activeDay && 'line-clamp-1')}>
                                  {item.details}
                                </span>
                              )}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Ask us on WhatsApp for the day by day plan.</p>
                )}
              </div>
            )}

            {tab === 'Includes' && (
              <div className="space-y-6">
                {pkg.inclusions?.length > 0 && (
                  <div>
                    <h3 className="font-semibold">Included</h3>
                    <ul className="mt-3 space-y-3">
                      {pkg.inclusions.map((item, i) => (
                        <li key={i} className="flex gap-3 text-sm">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                            <Check className="h-3 w-3" />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {pkg.exclusions?.length > 0 && (
                  <div>
                    <h3 className="font-semibold">Not included</h3>
                    <ul className="mt-3 space-y-3">
                      {pkg.exclusions.map((item, i) => (
                        <li key={i} className="flex gap-3 text-sm text-muted-foreground">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black/[0.07] dark:bg-white/10">
                            <Minus className="h-3 w-3" />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="flex gap-3 rounded-2xl bg-card p-4 text-sm text-muted-foreground ring-1 ring-black/[0.05] dark:ring-white/10">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  {pkg.specialNote || 'Customisation available. Rates may vary as per season and availability.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Book bar */}
        <div className="flex shrink-0 items-center gap-3 border-t border-border/60 bg-[hsl(var(--home-bg))]/95 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.9rem)] pt-3 backdrop-blur md:px-8 md:pb-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Price</p>
            <p className="text-xl font-bold">
              {pkg.price} <span className="text-xs font-normal text-muted-foreground">/ person</span>
            </p>
          </div>
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => logAnalyticsEvent('package_whatsapp', { package_name: pkg.name })}
            className="tap flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white"
            aria-label="Ask on WhatsApp"
          >
            <WhatsappLogo weight="fill" className="h-5 w-5" aria-hidden="true" />
          </a>
          <Dialog>
            <DialogTrigger asChild>
              <button
                type="button"
                onClick={() => logAnalyticsEvent('book_package_whatsapp', { package_name: pkg.name })}
                className="tap flex h-12 items-center gap-2 rounded-full bg-primary pl-6 pr-2 font-semibold text-primary-foreground"
              >
                Book now
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] w-[92%] max-w-md overflow-y-auto rounded-3xl p-0">
              <div className="p-6">
                <DialogHeader>
                  <DialogTitle>Book &quot;{pkg.name}&quot;</DialogTitle>
                  <DialogDescription>Fill in your details and we will confirm your booking on WhatsApp.</DialogDescription>
                </DialogHeader>
                <PackageBookingForm tourName={pkg.name} />
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </DialogContent>
  );
}
