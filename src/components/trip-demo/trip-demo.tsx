'use client';

import * as React from 'react';
import {
  Bus,
  Train,
  Van,
  House,
  Bed,
  ForkKnife,
  Camera,
  Snowflake,
  Boat,
  Flag,
  MapPin,
  Moon,
  Phone,
  WhatsappLogo,
  Ticket as TicketIcon,
  UsersThree,
  CalendarBlank,
  Copy,
  Check,
  CheckCircle,
  Lifebuoy,
  ShareNetwork,
  Wallet,
  ListChecks,
  Clock,
  CaretRight,
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { LOGO_URL } from '@/components/home/home-hero';
import { BOOKING, DAYS, STAYS, TICKETS, TRAVELLERS, type Kind, type Step, type Ticket } from './data';

/* ---------- helpers ---------- */

const at = (date: string, time = '00:00') => new Date(`${date}T${time}:00`);
const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  at(iso).toLocaleDateString('en-IN', opts);
const fmtTime = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
};
const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');
const mapUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function until(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d} day${d > 1 ? 's' : ''}${h ? ` ${h} h` : ''}`;
  if (h > 0) return `${h} h ${m} min`;
  return `${m} min`;
}

const KIND: Record<Kind, { icon: React.ElementType; tint: string }> = {
  report: { icon: Flag, tint: 'bg-amber-100 text-amber-700' },
  bus: { icon: Bus, tint: 'bg-sky-100 text-sky-700' },
  train: { icon: Train, tint: 'bg-indigo-100 text-indigo-700' },
  van: { icon: Van, tint: 'bg-sky-100 text-sky-700' },
  hotel: { icon: Bed, tint: 'bg-violet-100 text-violet-700' },
  food: { icon: ForkKnife, tint: 'bg-orange-100 text-orange-700' },
  sight: { icon: Camera, tint: 'bg-emerald-100 text-emerald-700' },
  snow: { icon: Snowflake, tint: 'bg-cyan-100 text-cyan-700' },
  boat: { icon: Boat, tint: 'bg-teal-100 text-teal-700' },
  home: { icon: House, tint: 'bg-emerald-100 text-emerald-700' },
};

type FlatStep = Step & { day: number; date: string; at: Date };
const ALL_STEPS: FlatStep[] = DAYS.flatMap((d) => d.steps.map((s) => ({ ...s, day: d.n, date: d.date, at: at(d.date, s.time) })));

// The demo can show the page as it looks before the trip, or as it looks on day 5 at 2:30 PM.
type Mode = 'before' | 'during';
const DEMO_DURING = at('2026-12-19', '14:30');

function useNow(mode: Mode) {
  const [real, setReal] = React.useState<Date | null>(null);
  React.useEffect(() => {
    setReal(new Date());
    const id = setInterval(() => setReal(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  if (mode === 'during') return DEMO_DURING;
  return real;
}

/* ---------- page ---------- */

export default function TripDemo() {
  const [mode, setMode] = React.useState<Mode>('before');
  const now = useNow(mode);

  const next = now ? ALL_STEPS.find((s) => s.at > now) : undefined;
  const todayIso = now ? isoOf(now) : '';
  const today = DAYS.find((d) => d.date === todayIso);
  const tripStart = at(BOOKING.start);
  const tripOver = now ? now > at(BOOKING.end, '23:59') : false;

  // Open on the day that is happening now when the demo switches to "during".
  React.useEffect(() => {
    if (mode === 'during') document.getElementById('day-5')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [mode]);

  return (
    <div className="min-h-screen bg-[#f4f2ec] pb-28 font-manrope text-[#14211c]">
      <DemoBar mode={mode} setMode={setMode} />
      <Header />

      <main className="mx-auto max-w-md px-4">
        <Hero />
        <StatusCard now={now} next={next} today={today} tripStart={tripStart} tripOver={tripOver} />
        <Plan now={now} next={next} todayIso={todayIso} />
        <Tickets />
        <Travellers />
        <Stays />
        <Payment />
        <Help />
        <p className="mt-10 text-center text-xs text-black/40">Sanzari Tourism · Bhuj · since 1990</p>
      </main>

      <BottomNav />
    </div>
  );
}

/* ---------- top ---------- */

function DemoBar({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  return (
    <div className="bg-amber-300 px-4 py-2 text-[13px] text-amber-950">
      <div className="mx-auto flex max-w-md items-center justify-between gap-3">
        <span className="font-semibold">DEMO · sample data</span>
        <div className="flex rounded-full bg-amber-950/10 p-0.5 text-xs font-semibold">
          {(
            [
              ['before', 'Before trip'],
              ['during', 'On day 5'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn('rounded-full px-3 py-1 transition', mode === m ? 'bg-white text-amber-950 shadow-sm' : 'text-amber-950/70')}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Header() {
  const share = async () => {
    const data = { title: 'My Kashmir trip', text: 'Our Sanzari trip plan', url: typeof window !== 'undefined' ? window.location.href : '' };
    try {
      if (navigator.share) await navigator.share(data);
      else await navigator.clipboard.writeText(data.url);
    } catch {
      /* user closed the share sheet */
    }
  };
  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO_URL} alt="Sanzari Tourism" className="h-9 w-12 object-contain" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[15px] font-bold">My Trip</p>
          <p className="truncate text-xs text-black/50">Booking {BOOKING.id}</p>
        </div>
        <button onClick={share} aria-label="Share trip" className="grid h-9 w-9 place-items-center rounded-full bg-black/5">
          <ShareNetwork className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative mt-4 overflow-hidden rounded-3xl bg-[#035E43] text-white shadow-lg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={BOOKING.hero} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#02382a] via-[#035E43]/70 to-transparent" />
      <div className="relative p-5 pt-16">
        <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-[#035E43]">
          <CheckCircle weight="fill" className="h-4 w-4" /> Booking confirmed
        </span>
        <h1 className="mt-3 text-[28px] font-extrabold leading-tight">{BOOKING.tour}</h1>
        <p className="text-sm text-white/80">{BOOKING.sub}</p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            [fmtDate(BOOKING.start, { day: 'numeric', month: 'short' }), 'Start'],
            ['9 days', '8 nights'],
            [fmtDate(BOOKING.end, { day: 'numeric', month: 'short' }), 'Back home'],
          ].map(([a, b]) => (
            <div key={b} className="rounded-2xl bg-white/10 px-2 py-2 backdrop-blur-sm">
              <p className="text-base font-bold">{a}</p>
              <p className="text-[11px] text-white/70">{b}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/10 p-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-white text-sm font-bold text-[#035E43]">
            {BOOKING.lead.split(' ').map((w) => w[0]).join('')}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="font-semibold">{BOOKING.lead}</p>
            <p className="text-xs text-white/75">
              {TRAVELLERS.length} travellers · {BOOKING.plan} · {BOOKING.phone}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatusCard({
  now,
  next,
  today,
  tripStart,
  tripOver,
}: {
  now: Date | null;
  next?: FlatStep;
  today?: (typeof DAYS)[number];
  tripStart: Date;
  tripOver: boolean;
}) {
  if (!now) return <div className="mt-4 h-36 animate-pulse rounded-3xl bg-white" />;

  let heading: React.ReactNode;
  if (tripOver) heading = <>Trip complete. Thank you for travelling with us!</>;
  else if (today) heading = <>Day {today.n} of 9 · {today.title}</>;
  else if (now < tripStart) {
    const days = Math.ceil((tripStart.getTime() - now.getTime()) / 86400000);
    heading = (
      <>
        <span className="text-4xl font-extrabold text-[#035E43]">{days}</span> {days === 1 ? 'day' : 'days'} to go
      </>
    );
  } else heading = <>On the way</>;

  const Icon = next ? KIND[next.kind].icon : CheckCircle;

  return (
    <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm">
      <p className="text-lg font-bold leading-snug">{heading}</p>
      {next && !tripOver && (
        <a href={`#step-${next.day}-${next.time}`} className="mt-3 flex items-center gap-3 rounded-2xl bg-[#035E43]/[0.06] p-3">
          <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', KIND[next.kind].tint)}>
            <Icon className="h-6 w-6" weight="duotone" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-[11px] font-bold uppercase tracking-wide text-[#035E43]">Next · in {until(next.at.getTime() - now.getTime())}</span>
            <span className="mt-0.5 block font-semibold">{next.title}</span>
            <span className="block text-xs text-black/55">
              {fmtDate(next.date)} · {fmtTime(next.time)}
            </span>
          </span>
          <CaretRight className="h-5 w-5 text-black/30" />
        </a>
      )}
      {next?.where && !tripOver && (
        <a
          href={mapUrl(next.where)}
          target="_blank"
          rel="noreferrer"
          className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-black/10 py-2.5 text-sm font-semibold"
        >
          <MapPin className="h-4 w-4" /> Open in Google Maps
        </a>
      )}
    </section>
  );
}

/* ---------- day by day plan ---------- */

function SectionTitle({ id, icon: Icon, title, sub }: { id: string; icon: React.ElementType; title: string; sub?: string }) {
  return (
    <div id={id} className="scroll-mt-20 pt-9">
      <h2 className="flex items-center gap-2 text-xl font-extrabold">
        <Icon className="h-6 w-6 text-[#035E43]" weight="duotone" /> {title}
      </h2>
      {sub && <p className="mt-0.5 text-sm text-black/55">{sub}</p>}
    </div>
  );
}

function Plan({ now, next, todayIso }: { now: Date | null; next?: FlatStep; todayIso: string }) {
  return (
    <section>
      <SectionTitle id="plan" icon={CalendarBlank} title="Day by day plan" sub="Every time, place and stay. Tap a day to jump." />

      <div className="sticky top-[57px] z-20 -mx-4 mt-3 bg-[#f4f2ec]/95 px-4 py-2 backdrop-blur">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {DAYS.map((d) => {
            const isToday = d.date === todayIso;
            const past = now ? at(d.date, '23:59') < now : false;
            return (
              <a
                key={d.n}
                href={`#day-${d.n}`}
                className={cn(
                  'shrink-0 rounded-2xl border px-3 py-1.5 text-center leading-tight',
                  isToday ? 'border-[#035E43] bg-[#035E43] text-white' : 'border-black/10 bg-white',
                  past && !isToday && 'opacity-50',
                )}
              >
                <span className="block text-[11px] font-semibold opacity-70">Day {d.n}</span>
                <span className="block text-sm font-bold">{fmtDate(d.date, { day: 'numeric', month: 'short' })}</span>
              </a>
            );
          })}
        </div>
      </div>

      <div className="mt-2 space-y-4">
        {DAYS.map((d) => {
          const isToday = d.date === todayIso;
          return (
            <article
              key={d.n}
              id={`day-${d.n}`}
              className={cn('scroll-mt-32 overflow-hidden rounded-3xl bg-white shadow-sm', isToday && 'ring-2 ring-[#035E43]')}
            >
              <div className="flex items-center gap-3 p-4 pb-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.image} alt="" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} className="h-14 w-14 shrink-0 rounded-2xl bg-[#035E43]/10 object-cover" loading="lazy" />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#035E43]">
                    Day {d.n} · {fmtDate(d.date)}
                    {isToday && <span className="ml-1.5 rounded-full bg-[#035E43] px-1.5 py-0.5 text-[10px] text-white">TODAY</span>}
                  </p>
                  <h3 className="mt-0.5 text-lg font-extrabold">{d.title}</h3>
                </div>
              </div>

              <ol className="px-4">
                {d.steps.map((s, i) => {
                  const when = at(d.date, s.time);
                  const done = now ? when <= now : false;
                  const isNext = next && next.day === d.n && next.time === s.time;
                  const Icon = KIND[s.kind].icon;
                  const last = i === d.steps.length - 1;
                  return (
                    <li key={s.time + s.title} id={`step-${d.n}-${s.time}`} className="relative flex scroll-mt-36 gap-3 pb-4">
                      <div className="w-[58px] shrink-0 pt-2 text-right text-[13px] font-bold tabular-nums leading-tight">
                        {fmtTime(s.time).replace(' ', ' ')}
                      </div>
                      <div className="relative flex flex-col items-center">
                        <span
                          className={cn(
                            'z-10 grid h-9 w-9 place-items-center rounded-full',
                            done ? 'bg-black/5 text-black/35' : KIND[s.kind].tint,
                            isNext && 'ring-4 ring-[#035E43]/25',
                          )}
                        >
                          {done ? <Check className="h-4 w-4" weight="bold" /> : <Icon className="h-5 w-5" weight="duotone" />}
                        </span>
                        {!last && <span className="absolute top-9 bottom-[-16px] w-0.5 bg-black/10" />}
                      </div>
                      <div className={cn('min-w-0 flex-1 rounded-2xl pt-1.5', isNext && '-mr-1 bg-[#035E43]/[0.06] p-2.5 pt-2', done && 'opacity-55')}>
                        {isNext && <p className="text-[10px] font-bold uppercase tracking-wide text-[#035E43]">Up next</p>}
                        <p className="font-semibold leading-snug">{s.title}</p>
                        {s.detail && <p className="mt-0.5 text-[13px] leading-snug text-black/60">{s.detail}</p>}
                        {(s.where || s.ticket) && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {s.where && (
                              <a
                                href={mapUrl(s.where)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-full border border-black/10 px-2.5 py-1 text-xs font-semibold"
                              >
                                <MapPin className="h-3.5 w-3.5" /> Map
                              </a>
                            )}
                            {s.ticket && (
                              <a
                                href={`#ticket-${s.ticket}`}
                                className="inline-flex items-center gap-1 rounded-full bg-[#035E43] px-2.5 py-1 text-xs font-semibold text-white"
                              >
                                <TicketIcon className="h-3.5 w-3.5" /> View ticket
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="flex items-center gap-2 border-t border-black/5 bg-[#faf9f5] px-4 py-2.5 text-sm">
                <Moon className="h-4 w-4 text-violet-600" weight="fill" />
                <span className="text-black/60">Tonight:</span>
                <span className="font-semibold">{d.stay}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- tickets ---------- */

function CopyButton({ text }: { text: string }) {
  const [ok, setOk] = React.useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        });
      }}
      className="inline-flex items-center gap-1 rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-semibold"
    >
      {ok ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {ok ? 'Copied' : 'Copy'}
    </button>
  );
}

function TicketCard({ t }: { t: Ticket }) {
  const Icon = t.mode === 'train' ? Train : Bus;
  return (
    <article id={`ticket-${t.id}`} className="scroll-mt-24 overflow-hidden rounded-3xl bg-white shadow-sm">
      <div className={cn('flex items-center justify-between px-4 py-2.5 text-white', t.mode === 'train' ? 'bg-[#1e3a8a]' : 'bg-[#035E43]')}>
        <span className="flex items-center gap-2 text-sm font-bold">
          <Icon className="h-5 w-5" weight="fill" /> {t.label}
        </span>
        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">CONFIRMED</span>
      </div>

      <div className="p-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-3xl font-extrabold tracking-tight">{t.from.code}</p>
            <p className="text-xs text-black/55">{t.from.name}</p>
          </div>
          <div className="mb-3 flex flex-1 items-center gap-1 px-1 text-black/25">
            <span className="h-px flex-1 border-t-2 border-dashed border-black/15" />
            <Icon className="h-5 w-5 text-black/40" />
            <span className="h-px flex-1 border-t-2 border-dashed border-black/15" />
          </div>
          <div className="text-right">
            <p className="text-3xl font-extrabold tracking-tight">{t.to.code}</p>
            <p className="text-xs text-black/55">{t.to.name}</p>
          </div>
        </div>

        <div className="mt-3 flex justify-between text-sm">
          <div>
            <p className="font-bold">{fmtTime(t.from.time)}</p>
            <p className="text-xs text-black/55">{fmtDate(t.from.date)}</p>
          </div>
          <div className="text-right">
            <p className="font-bold">{fmtTime(t.to.time)}</p>
            <p className="text-xs text-black/55">{fmtDate(t.to.date)}</p>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-2xl bg-[#f4f2ec] p-3 text-sm">
          <div>
            <dt className="text-[11px] text-black/50">{t.mode === 'train' ? 'Train' : 'Bus'}</dt>
            <dd className="font-semibold leading-tight">
              {t.number}
              <span className="block text-xs font-normal text-black/60">{t.name}</span>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-black/50">Class{t.coach ? ' · Coach' : ''}</dt>
            <dd className="font-semibold">
              {t.cls.split(' · ')[0]}
              {t.coach && <> · {t.coach}</>}
              <span className="block text-xs font-normal text-black/60">{t.cls.split(' · ')[1]}</span>
            </dd>
          </div>
          {t.pnr && (
            <div className="col-span-2 flex items-center justify-between">
              <div>
                <dt className="text-[11px] text-black/50">PNR</dt>
                <dd className="text-lg font-extrabold tracking-wider tabular-nums">{t.pnr}</dd>
              </div>
              <CopyButton text={t.pnr} />
            </div>
          )}
        </dl>
      </div>

      {/* tear line */}
      <div className="relative h-4">
        <span className="absolute -left-2 top-0 h-4 w-4 rounded-full bg-[#f4f2ec]" />
        <span className="absolute -right-2 top-0 h-4 w-4 rounded-full bg-[#f4f2ec]" />
        <span className="absolute left-4 right-4 top-2 border-t-2 border-dashed border-black/10" />
      </div>

      <div className="p-4 pt-2">
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-black/45">Passengers and seats</p>
        <ul className="divide-y divide-black/5">
          {TRAVELLERS.map((p) => (
            <li key={p.name} className="flex items-center justify-between py-2 text-sm">
              <span className="min-w-0 truncate">
                <span className="font-semibold">{p.name}</span>
                <span className="text-black/45">
                  {' '}
                  · {p.gender}/{p.age}
                </span>
              </span>
              <span className="shrink-0 rounded-lg bg-[#035E43]/10 px-2 py-0.5 text-xs font-bold text-[#035E43]">{p[t.seats]}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 rounded-xl bg-amber-50 p-2.5 text-[13px] leading-snug text-amber-900">{t.note}</p>
        {t.pnr && (
          <a
            href="https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html"
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-black/10 py-2.5 text-sm font-semibold"
          >
            <Clock className="h-4 w-4" /> Check live PNR status
          </a>
        )}
      </div>
    </article>
  );
}

function Tickets() {
  return (
    <section>
      <SectionTitle id="tickets" icon={TicketIcon} title="Your tickets" sub="Show this screen to the TTE along with a photo ID." />
      <div className="mt-3 space-y-4">
        {TICKETS.map((t) => (
          <TicketCard key={t.id} t={t} />
        ))}
      </div>
    </section>
  );
}

/* ---------- travellers, stays, payment, help ---------- */

function Travellers() {
  return (
    <section>
      <SectionTitle id="group" icon={UsersThree} title="Travellers" sub={`${TRAVELLERS.length} people on this booking`} />
      <ul className="mt-3 divide-y divide-black/5 rounded-3xl bg-white px-4 shadow-sm">
        {TRAVELLERS.map((p, i) => (
          <li key={p.name} className="flex items-center gap-3 py-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#035E43]/10 text-sm font-bold text-[#035E43]">
              {p.name.split(' ').map((w) => w[0]).join('')}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="font-semibold">
                {p.name} {i === 0 && <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">LEAD</span>}
              </p>
              <p className="text-xs text-black/55">
                {p.gender === 'M' ? 'Male' : 'Female'}, {p.age} yrs · Bus seat {p.busSeat}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Stays() {
  return (
    <section>
      <SectionTitle id="stays" icon={Bed} title="Where you stay" />
      <div className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
        {STAYS.map((s) => (
          <div key={s.place} className="w-[230px] shrink-0 snap-start overflow-hidden rounded-3xl bg-white shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt="" className="h-28 w-full object-cover" loading="lazy" />
            <div className="p-3 leading-tight">
              <p className="text-xs font-bold uppercase tracking-wide text-[#035E43]">{s.place}</p>
              <p className="mt-0.5 font-semibold">{s.name}</p>
              <p className="mt-1 text-xs text-black/55">Night of {s.nights}</p>
              <p className="text-xs text-black/55">{s.room}</p>
              <a href={mapUrl(s.place)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#035E43]">
                <MapPin className="h-3.5 w-3.5" /> Map
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Payment() {
  const due = BOOKING.total - BOOKING.paid;
  const pct = Math.round((BOOKING.paid / BOOKING.total) * 100);
  const wa = `https://wa.me/${BOOKING.office.wa}?text=${encodeURIComponent(`Hi Sanzari, booking ${BOOKING.id} nu baaki payment ${rupees(due)} karvu che.`)}`;
  return (
    <section>
      <SectionTitle id="payment" icon={Wallet} title="Payment" />
      <div className="mt-3 rounded-3xl bg-white p-4 shadow-sm">
        <div className="flex justify-between text-sm">
          <span className="text-black/55">
            Total ({TRAVELLERS.length} × {rupees(BOOKING.total / TRAVELLERS.length)})
          </span>
          <span className="font-bold">{rupees(BOOKING.total)}</span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/5">
          <div className="h-full rounded-full bg-[#035E43]" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span>
            Paid <b className="text-[#035E43]">{rupees(BOOKING.paid)}</b>
          </span>
          <span>
            Balance <b className="text-rose-600">{rupees(due)}</b>
          </span>
        </div>
        <p className="mt-2 text-xs text-black/55">Please pay the balance by {fmtDate(BOOKING.dueBy, { day: 'numeric', month: 'long' })}.</p>
        <a href={wa} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-[#035E43] py-3 text-sm font-bold text-white">
          <WhatsappLogo className="h-5 w-5" weight="fill" /> Pay balance on WhatsApp
        </a>
      </div>
    </section>
  );
}

function Help() {
  const m = BOOKING.manager;
  return (
    <section>
      <SectionTitle id="help" icon={Lifebuoy} title="Need help?" sub="We pick up 24×7 during the trip." />
      <div className="mt-3 space-y-3">
        <div className="flex items-center gap-3 rounded-3xl bg-white p-4 shadow-sm">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[#035E43] text-lg font-bold text-white">{m.name[0]}</span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="font-bold">{m.name}</p>
            <p className="text-xs text-black/55">
              {m.role} · {m.phone.display}
            </p>
          </div>
          <a href={`tel:${m.phone.tel}`} aria-label={`Call ${m.name}`} className="grid h-11 w-11 place-items-center rounded-full bg-[#035E43]/10 text-[#035E43]">
            <Phone className="h-5 w-5" weight="fill" />
          </a>
          <a
            href={`https://wa.me/${m.phone.wa}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`WhatsApp ${m.name}`}
            className="grid h-11 w-11 place-items-center rounded-full bg-[#25D366] text-white"
          >
            <WhatsappLogo className="h-6 w-6" weight="fill" />
          </a>
        </div>
        <a href={`tel:${BOOKING.office.tel}`} className="flex items-center gap-3 rounded-3xl bg-white p-4 shadow-sm">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-black/5">
            <Phone className="h-5 w-5" />
          </span>
          <span className="flex-1 leading-tight">
            <span className="block font-bold">Sanzari office, Bhuj</span>
            <span className="text-xs text-black/55">{BOOKING.office.display} · 10 AM to 8 PM</span>
          </span>
          <CaretRight className="h-5 w-5 text-black/30" />
        </a>
        <a href="/kashmirgrouptour#packing" className="flex items-center gap-3 rounded-3xl bg-white p-4 shadow-sm">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-black/5">
            <ListChecks className="h-5 w-5" />
          </span>
          <span className="flex-1 leading-tight">
            <span className="block font-bold">What to pack</span>
            <span className="text-xs text-black/55">Warm clothes, ID, medicines and more</span>
          </span>
          <CaretRight className="h-5 w-5 text-black/30" />
        </a>
      </div>
    </section>
  );
}

function BottomNav() {
  const items = [
    { href: '#plan', icon: CalendarBlank, label: 'Plan' },
    { href: '#tickets', icon: TicketIcon, label: 'Tickets' },
    { href: '#group', icon: UsersThree, label: 'Group' },
    { href: '#payment', icon: Wallet, label: 'Payment' },
    { href: '#help', icon: Lifebuoy, label: 'Help' },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto grid max-w-md grid-cols-5">
        {items.map(({ href, icon: Icon, label }) => (
          <a key={href} href={href} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-black/60 active:text-[#035E43]">
            <Icon className="h-6 w-6" weight="duotone" />
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}
