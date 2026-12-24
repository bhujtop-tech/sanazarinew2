'use client';

// sanzaritourism.com/MyTrip: the Android app's My Trip for iPhone (and any browser) customers.
// Enter the booking mobile number -> boarding pass, hotels, day-by-day plan, tickets with PDF download, packing list.
import * as React from 'react';
import {
  BedDouble, Bus, Car, Check, Clock, CloudSnow, CreditCard, Hotel, Megaphone, Download, Loader2, MessageCircle, Moon, Phone, Search, ShieldCheck,
  Ticket as TicketIcon, TrainFront, Utensils, Briefcase, Plane,
} from 'lucide-react';
import { I18nProvider, LangToggle, useI18n } from './i18n';
import { HomeScreenGuide, TripNotifications } from './home-screen';
import {
  HOTELS, PACKING, PHONE_OFFICE, PHONE_RIZWAN, TIMELINE, WA_OFFICE, WA_RIZWAN,
  addDays, confirmed, directPdf, findTickets, findTrip, findUpdates, parseIso, paxMeta, phone10, pretty, seatSummary,
  seatText, titleCase, when, type Ticket, type TourUpdate, type Trip,
} from './data';

const GREEN = '#0B7A3E';
const GREEN_DARK = '#035E43';
const SAFFRON = '#EF7B10';
const INK = '#111827';
const MUTED = '#6B7280';
const BG = '#F4F5F0';

const LS_PHONE = 'mytrip_phone';
const LS_TRIP = 'mytrip_trip';
const LS_TICKETS = 'mytrip_tickets';

const wa = (num: string, text: string) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;

function readJson<T>(k: string): T | null {
  try { const s = localStorage.getItem(k); return s ? (JSON.parse(s) as T) : null; } catch { return null; }
}

export default function MyTrip() {
  const [ready, setReady] = React.useState(false);
  const [trip, setTrip] = React.useState<Trip | null>(null);
  const [tickets, setTickets] = React.useState<Ticket[]>([]);

  // returning visitor: show the saved trip at once, then refresh it from the office in the background
  React.useEffect(() => {
    const qp = new URLSearchParams(window.location.search).get('phone');
    const saved = readJson<Trip>(LS_TRIP);
    if (saved && (!qp || phone10(qp) === saved.phone)) {
      setTrip(saved);
      setTickets(readJson<Ticket[]>(LS_TICKETS) || []);
      refresh(saved.phone);
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadTickets = React.useCallback(async (phone: string) => {
    try {
      const t = await findTickets(phone);
      setTickets(t);
      localStorage.setItem(LS_TICKETS, JSON.stringify(t));
    } catch { /* keep cached */ }
  }, []);

  async function refresh(phone: string) {
    try {
      const t = await findTrip(phone);
      if (t && /^\d{4}-\d{2}-\d{2}/.test(t.tourDate || '')) { setTrip(t); localStorage.setItem(LS_TRIP, JSON.stringify(t)); }
    } catch { /* offline: keep cached */ }
    loadTickets(phone);
  }

  function opened(t: Trip) {
    localStorage.setItem(LS_TRIP, JSON.stringify(t));
    localStorage.setItem(LS_PHONE, t.phone);
    localStorage.removeItem(LS_TICKETS);
    setTickets([]);
    setTrip(t);
    loadTickets(t.phone);
    window.scrollTo(0, 0);
  }

  function signOut() {
    [LS_TRIP, LS_TICKETS].forEach(k => localStorage.removeItem(k));
    setTrip(null);
    setTickets([]);
    window.scrollTo(0, 0);
  }

  return (
    <I18nProvider>
    <div style={{ background: BG, color: INK, fontFamily: 'Manrope, "Hind Vadodara", system-ui, sans-serif' }} className="min-h-screen">
      <div className="mx-auto max-w-[480px] min-h-screen pb-10" style={{ background: BG }}>
        {!ready ? null : trip ? (
          <Dashboard trip={trip} tickets={tickets} onSignOut={signOut} />
        ) : (
          <Setup onFound={opened} />
        )}
      </div>
    </div>
    </I18nProvider>
  );
}

// ---------------- top bar ----------------

function TopBar({ dark }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-2 px-4 pt-4">
      <a href="/" className="rounded-xl bg-white px-2.5 py-1.5 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/sanzari-logo.png" alt="Sanzari Tourism" className="h-6 w-auto" />
      </a>
      <div className="flex-1" />
      <LangToggle />
      <a href={`tel:${PHONE_OFFICE}`} aria-label="Call office"
        className="ml-1.5 grid h-9 w-9 place-items-center rounded-full shadow-sm"
        style={{ background: dark ? '#fff' : GREEN, color: dark ? GREEN : '#fff' }}>
        <Phone size={17} />
      </a>
    </div>
  );
}

// ---------------- find by mobile number ----------------

function Setup({ onFound }: { onFound: (t: Trip) => void }) {
  const { t, f, lang } = useI18n();
  const tr = t;
  const [phone, setPhone] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState('');

  React.useEffect(() => {
    const qp = new URLSearchParams(window.location.search).get('phone');
    const last = qp || localStorage.getItem(LS_PHONE) || '';
    if (last) setPhone(phone10(last));
  }, []);

  async function find(e: React.FormEvent) {
    e.preventDefault();
    const p = phone10(phone);
    if (p.length !== 10) { setMsg(t('10 digit ka number daalo')); return; }
    (document.activeElement as HTMLElement | null)?.blur();
    setBusy(true); setMsg('');
    try {
      const found = await findTrip(p);
      if (found && /^\d{4}-\d{2}-\d{2}/.test(found.tourDate || '')) {
        onFound({ ...found, tourDate: found.tourDate.slice(0, 10), name: (found.name || '').trim() || 'Guest', phone: p });
      } else setMsg(t('Ye number list me nahi mila. Booking wala number daalo ya WhatsApp karo.'));
    } catch {
      setMsg(t('Internet check karke dobara try karo.'));
    }
    setBusy(false);
  }

  return (
    <div>
      <div className="relative h-[230px] overflow-hidden" style={{ background: GREEN }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero/kashmir-winter.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.05), rgba(6,70,43,.75))' }} />
        <div className="relative"><TopBar /></div>
        <div className="absolute bottom-[70px] left-5 right-5 text-white">
          <div className="text-[11px] font-bold tracking-[.14em]" style={{ color: '#FFC98F' }}>{t('KASHMIR GROUP TOUR')}</div>
          <h1 className="mt-1 text-[28px] font-bold leading-tight">{t('My Trip')}</h1>
        </div>
      </div>

      <form onSubmit={find} className="relative mx-4 -mt-14 rounded-3xl p-5 text-white shadow-xl"
        style={{ background: `linear-gradient(135deg, ${GREEN}, ${GREEN_DARK})` }}>
        <div className="text-lg font-bold">{t('Mobile number se trip dhoondo')}</div>
        <p className="mt-1 text-[13px] opacity-85">{t('Booking wala number daalo. Aapka group, date aur ticket apne aap aa jayenge.')}</p>
        <input
          value={phone} onChange={e => setPhone(e.target.value)} inputMode="numeric" autoComplete="tel"
          placeholder={t('Mobile number')} aria-label={t('Mobile number')}
          className="mt-4 w-full rounded-2xl bg-white px-4 py-3.5 text-[17px] font-semibold tracking-wide outline-none placeholder:font-normal placeholder:text-gray-400"
          style={{ color: INK }}
        />
        <button type="submit" disabled={busy}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-bold text-white shadow-md active:scale-[.99] disabled:opacity-80"
          style={{ background: SAFFRON }}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
          {busy ? t('Dhoondh rahe hain…') : t('Trip dhoondo')}
        </button>
        {msg && <p className="mt-3 text-[13px] font-medium" style={{ color: '#FFD9A8' }}>{msg}</p>}
      </form>

      <div className="mx-4 mt-4 grid grid-cols-3 gap-2 text-center">
        {[[<TicketIcon key="a" size={18} />, 'Train ticket PDF'], [<BedDouble key="b" size={18} />, 'Hotels'], [<Briefcase key="c" size={18} />, 'Packing list']].map(([ic, lbl], i) => (
          <div key={i} className="rounded-2xl bg-white px-2 py-3 text-[12px] font-semibold" style={{ color: INK }}>
            <div className="mx-auto mb-1.5 grid h-8 w-8 place-items-center rounded-lg" style={{ background: i === 1 ? '#FFF4E8' : '#E8F3EC', color: i === 1 ? SAFFRON : GREEN }}>{ic}</div>
            {t(lbl as string)}
          </div>
        ))}
      </div>

      <HomeScreenGuide />

      <div className="mx-4 mt-4 rounded-3xl p-5" style={{ background: '#E7F4EC' }}>
        <div className="text-[15px] font-bold" style={{ color: GREEN }}>{t('Booking abhi nahi ki?')}</div>
        <p className="mt-1 text-[14px]" style={{ color: '#374151' }}>{t('WhatsApp pe date aur kitne log hain bata do, hum seat confirm karenge.')}</p>
        <a href={wa(WA_OFFICE, 'Hi Sanzari Tourism, mane Kashmir Group Tour ma seat book karvi che.')} target="_blank" rel="noopener"
          className="mt-3 flex items-center justify-center gap-2 rounded-2xl py-3 text-[15px] font-bold text-white" style={{ background: '#25D366' }}>
          <MessageCircle size={18} /> {t('WhatsApp pe book karo')}
        </a>
      </div>
      <p className="mt-6 text-center text-[12px]" style={{ color: MUTED }}>
        <a href="/app/#get-app" className="underline underline-offset-2">{t('Android pe ye sab Sanzari Tourism app me bhi milta hai.')}</a>
      </p>
    </div>
  );
}

// ---------------- dashboard ----------------

function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-[10px] font-bold tracking-[.12em]" style={{ color: MUTED }}>{children}</div>;
}

function Dashed({ color = '#F2C49A', className = '' }: { color?: string; className?: string }) {
  return <div className={className} style={{ borderTop: `2px dashed ${color}` }} />;
}

function Barcode({ seed }: { seed: string }) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const rnd = () => { h = (h * 1103515245 + 12345) | 0; return ((h >>> 16) & 0x7fff) / 0x7fff; };
  const bars: [number, number][] = [];
  let x = 0;
  while (x < 84) { const w = 1 + Math.floor(rnd() * 3); bars.push([x, w]); x += w + 1 + Math.floor(rnd() * 2); }
  return (
    <svg width="84" height="40" viewBox="0 0 84 40" aria-hidden>
      {bars.map(([bx, w], i) => <rect key={i} x={bx} y={0} width={Math.min(w, 84 - bx)} height={40} fill={INK} />)}
    </svg>
  );
}

function useNow(ms = 1000) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

function Dashboard({ trip, tickets, onSignOut }: { trip: Trip; tickets: Ticket[]; onSignOut: () => void }) {
  const { t, f, lang } = useI18n();
  const tr = t;
  const now = useNow();
  const start = parseIso(trip.tourDate);
  const days = TIMELINE.length;
  const end = addDays(start, days - 1);
  const endMs = end.getTime() + 86400000;
  const onTrip = start.getTime() <= now && now < endMs;
  const done = now >= endMs;
  const today = onTrip ? Math.floor((now - start.getTime()) / 86400000) : -1;
  const pl = (trip.plan || '').toLowerCase();
  const cls = pl.includes('3a') ? '3AC' : pl.includes('sleep') ? t('Sleeper') : '—';
  const seat = seatSummary(tickets) || trip.seat || t('Coming soon');
  const booking = trip.crmBooking || '';
  const ticketsRef = React.useRef<HTMLDivElement>(null);
  const packRef = React.useRef<HTMLDivElement>(null);

  const left = Math.max(0, start.getTime() - now);
  const s = Math.floor(left / 1000);
  const cd = [String(Math.floor(s / 86400)), String(Math.floor((s % 86400) / 3600)).padStart(2, '0'),
    String(Math.floor((s % 3600) / 60)).padStart(2, '0'), String(s % 60).padStart(2, '0')];

  const cells: [string, string][] = [
    ['PAX', trip.people ? f('%s people', trip.people) : '—'], ['DURATION', f('%d days', days)], ['RETURN', pretty(end)],
    ['CLASS', cls], ['COACH · SEAT', seat], ['BOOKING', booking || '—'],
  ];

  return (
    <div>
      {/* photo header */}
      <div className="relative h-[170px] overflow-hidden" style={{ background: GREEN }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero/kashmir-winter.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.05), rgba(6,70,43,.55))' }} />
        <div className="relative"><TopBar dark /></div>
      </div>

      {/* boarding pass */}
      <div className="relative mx-3.5 -mt-[92px] overflow-hidden rounded-[22px] bg-white shadow-[0_10px_30px_rgba(0,0,0,.14)]">
        <div className="flex items-center px-4 py-2.5" style={{ background: GREEN }}>
          <span className="flex-1 text-[10.5px] font-bold tracking-[.14em] text-white">{t('BOARDING PASS')}</span>
          <span className="text-[10.5px] font-bold tracking-[.1em]" style={{ color: '#FFC98F' }}>{t('KASHMIR GROUP TOUR')} {start.getFullYear()}</span>
        </div>
        <div className="px-4 pb-2.5 pt-3.5">
          <Label>{t('PASSENGER')}</Label>
          <div className="line-clamp-2 text-[26px] font-extrabold uppercase leading-tight" style={{ color: INK }}>{trip.name}</div>
          <div className="mt-2.5 flex items-center">
            <div>
              <div className="font-mono text-[30px] font-bold leading-none" style={{ color: GREEN }}>BHJ</div>
              <div className="mt-1 text-[11px] font-medium" style={{ color: MUTED }}>{t('Bhuj')} · {pretty(start)}</div>
            </div>
            <div className="mx-2.5 flex flex-1 items-center">
              <Dashed className="flex-1" />
              <TrainFront size={18} className="mx-1.5" color={SAFFRON} />
              <Dashed className="flex-1" />
            </div>
            <div className="text-right">
              <div className="font-mono text-[30px] font-bold leading-none" style={{ color: GREEN }}>SXR</div>
              <div className="mt-1 text-[11px] font-medium" style={{ color: MUTED }}>{t('Srinagar')} · {t('Kashmir')}</div>
            </div>
          </div>
          <div className="mt-1 grid grid-cols-3 gap-x-1.5">
            {cells.map(([k, v]) => (
              <div key={k} className="mt-2.5 min-w-0">
                <Label>{t(k)}</Label>
                <div className={`mt-0.5 whitespace-pre-line font-bold leading-tight ${k === 'COACH · SEAT' && v.length > 12 ? 'text-[12px]' : 'text-[14px] truncate'}`} style={{ color: INK }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
        {/* tear line */}
        <div className="relative flex h-[18px] items-center">
          <span className="absolute -left-[9px] h-[18px] w-[18px] rounded-full" style={{ background: BG }} />
          <Dashed className="mx-4 flex-1" />
          <span className="absolute -right-[9px] h-[18px] w-[18px] rounded-full" style={{ background: BG }} />
        </div>
        <div className="flex items-center px-4 pb-3.5 pt-1">
          <div className="min-w-0 flex-1">
            {!onTrip && !done ? (
              <>
                <Label>{t('DEPARTS IN')}</Label>
                <div className="mt-1.5 flex gap-1.5">
                  {cd.map((v, i) => (
                    <div key={i} className="w-[46px] rounded-[10px] py-1 text-center" style={{ background: '#FFF4E8' }}>
                      <div className="font-mono text-[17px] font-bold" style={{ color: '#B85A06' }}>{v}</div>
                      <div className="text-[9.5px] font-bold" style={{ color: '#9A4A04' }}>{t(['days', 'hrs', 'min', 'sec'][i])}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <Label>{t(done ? 'TRIP COMPLETE' : 'ON TRIP')}</Label>
                <div className="my-1 text-[18px] font-bold" style={{ color: SAFFRON }}>{done ? t('Welcome home') : f('Day %d of %d', today + 1, days)}</div>
                <div className="flex w-[200px] gap-[3px]">
                  {Array.from({ length: days }, (_, i) => (
                    <span key={i} className="h-1.5 flex-1 rounded" style={{ background: done || i < today ? GREEN : i === today ? SAFFRON : '#E5E7EB' }} />
                  ))}
                </div>
              </>
            )}
          </div>
          <Barcode seed={booking || trip.name} />
        </div>
      </div>

      {/* quick actions */}
      <div className="mx-3.5 mt-3 grid grid-cols-3 gap-1.5">
        {([
          ['Ticket', <TicketIcon key="t" size={15} />, () => ticketsRef.current?.scrollIntoView({ behavior: 'smooth' }), false],
          ['Packing', <Briefcase key="p" size={15} />, () => packRef.current?.scrollIntoView({ behavior: 'smooth' }), true],
          ['Rizwan', <Phone key="r" size={15} />, () => { window.location.href = `tel:${PHONE_RIZWAN}`; }, false],
        ] as [string, React.ReactNode, () => void, boolean][]).map(([lbl, ic, fn, orange]) => (
          <button key={lbl} onClick={fn} className="flex items-center gap-2 rounded-[14px] bg-white px-2 py-2.5 text-[12.5px] font-bold active:bg-gray-50" style={{ color: INK }}>
            <span className="grid h-[26px] w-[26px] place-items-center rounded-lg" style={{ background: orange ? '#FFF4E8' : '#E8F3EC', color: orange ? SAFFRON : GREEN }}>{ic}</span>
            {tr(lbl)}
          </button>
        ))}
      </div>

      <HomeScreenGuide />
      <TripNotifications phone={trip.phone} />

      {/* office updates for this group */}
      <TourUpdates groupDate={trip.tourDate} />

      {/* hotels */}
      <MiniHead title={t('Your hotels')} right={t('5 nights · 2 star')} />
      <div className="mx-3.5 rounded-2xl bg-white px-2.5 pt-1">
        {HOTELS.map(h => {
          const hin = addDays(start, h.inDay), hout = addDays(start, h.inDay + h.nights);
          const range = hin.getMonth() === hout.getMonth()
            ? `${hin.getDate()}–${pretty(hout)}` : `${pretty(hin)}–${pretty(hout)}`;
          return (
            <div key={h.city} className="flex items-center border-b py-[7px]" style={{ borderColor: '#F0F1EC' }}>
              <Photo src={h.photo} className="h-9 w-9 rounded-[10px]" icon={<BedDouble size={16} />} />
              <div className="min-w-0 flex-1 pl-2.5">
                <div className="text-[13.5px] font-bold">{t(h.city)}</div>
                <div className="text-[10.5px] font-medium" style={{ color: MUTED }}><span style={{ color: SAFFRON }}>★★ </span>{t('Hotel · Deluxe 4-bed')}</div>
              </div>
              <div className="min-w-[78px] text-right">
                <span className="rounded-md px-[7px] py-[2px] text-[10.5px] font-bold text-white" style={{ background: GREEN }}>{h.nights}N</span>
                <div className="mt-1 text-[10px] font-medium" style={{ color: MUTED }}>{range}</div>
              </div>
            </div>
          );
        })}
        <div className="flex items-center gap-1 py-2.5 text-[10.5px] font-bold" style={{ color: '#075A2D' }}>
          <Utensils size={12} color={GREEN} /> <span className="flex-1">{t('Breakfast + dinner daily')}</span>
          <Car size={12} color={GREEN} /> <span>{t('Private car · 6 days')}</span>
        </div>
      </div>

      {/* day by day */}
      <MiniHead title={t('Day by day')} right={f('%d days · 15 places', days)} />
      <div className="relative px-3.5">
        <div className="absolute bottom-[30px] left-[27px] top-[14px] w-[2px]" style={{ background: '#E2E4DE' }} />
        {TIMELINE.map((d, i) => {
          const isToday = i === today;
          const first = today < 0 && !done && i === 0;
          const past = done || (today >= 0 && i < today);
          const date = addDays(start, i);
          const tag = t(isToday ? 'TODAY' : first ? 'DAY 1 · START' : today >= 0 && i === today + 1 ? 'TOMORROW' : '');
          const ModeIcon = d.mode === 'car' ? Car : d.mode === 'bus' ? Bus : TrainFront;
          return (
            <div key={i} className="relative flex pb-2">
              <div className="z-[1] mr-2.5 mt-2.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] font-bold"
                style={isToday || first ? { background: SAFFRON, color: '#fff', border: '2px solid #fff', boxShadow: `0 0 0 2px ${SAFFRON}` }
                  : past ? { background: GREEN, color: '#fff' } : { background: '#fff', color: MUTED, border: '2px solid #DADDD5' }}>
                {past ? <Check size={14} /> : i + 1}
              </div>
              <div className="min-w-0 flex-1 rounded-2xl bg-white p-2" style={{ opacity: past ? 0.6 : 1, border: isToday || first ? `2px solid ${SAFFRON}` : '2px solid transparent' }}>
                <div className="flex">
                  <Photo src={d.photo} className="h-[52px] w-[52px] shrink-0 rounded-xl" icon={<ModeIcon size={22} />} />
                  <div className="min-w-0 flex-1 pl-2.5">
                    <div className="flex items-center gap-1.5 text-[10.5px]">
                      {tag ? <span className="rounded-md px-1.5 py-[1px] font-bold tracking-wide" style={{ background: '#FDEBD8', color: '#9A4A04', fontSize: 9.5 }}>{tag}</span>
                        : <span className="font-bold" style={{ color: INK }}>{f('Day %d', i + 1)}</span>}
                      <span className="font-medium" style={{ color: MUTED }}>{date.toLocaleDateString(lang === 1 ? 'gu-IN' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}</span>
                    </div>
                    <div className="mt-[1px] text-[14.5px] font-bold">{t(d.title)}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {d.places.map(p => <span key={p} className="rounded-md px-1.5 py-[2px] text-[10.5px] font-medium" style={{ background: '#F3F4F1', color: '#374151' }}>{t(p)}</span>)}
                    </div>
                  </div>
                </div>
                <Dashed className="mt-[7px] opacity-50" />
                <div className="flex items-center gap-1 pt-1.5 text-[10.5px] font-bold" style={{ color: MUTED }}>
                  <ModeIcon size={12} /> <span className="mr-2.5">{t(d.mode === 'car' ? 'Private car' : d.mode === 'bus' ? 'Bus' : 'Train')}</span>
                  <Moon size={12} /> <span className="mr-2.5">{t(d.night === 'Home' ? 'Home (night)' : d.night)}</span>
                  {d.meals && <><Utensils size={12} /> <span>{t('B + D')}</span></>}
                </div>
                {first && (
                  <div className="mt-[7px] rounded-[10px] px-2 py-1.5 text-[11px] font-medium" style={{ background: '#FFF4E8', color: '#7A3C03' }}>
                    {t('Office will send the reporting time on WhatsApp. Train ticket appears here')}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mx-3.5 mt-1.5 rounded-2xl bg-white px-3 py-2.5 text-[12px] font-medium" style={{ color: '#4B5563' }}>
        {t('Not included:')} {t('Shikara, gondola, horse ride, union cab')}
      </div>

      {/* tickets */}
      <div ref={ticketsRef} className="scroll-mt-4">
        <Section title={t('Tickets')} sub={t('Ticket aate hi yahan PDF milegi, download kar lo')} />
        {tickets.length ? tickets.map((t, i) => t.auto ? <TicketCard key={i} t={t} /> : <TicketRow key={i} t={t} />) : (
          <div className="mx-4 flex items-center rounded-[18px] border bg-white px-3.5 py-3" style={{ borderColor: '#E5E7EB' }}>
            <p className="flex-1 text-[13px]" style={{ color: MUTED }}>{t('Ticket abhi upload nahi hui. Ticket bante hi yahan aa jayegi.')}</p>
            <a className="px-3 py-1.5 text-[13.5px] font-bold" style={{ color: GREEN }} target="_blank" rel="noopener"
              href={wa(WA_OFFICE, `Hi Sanzari Tourism, hu ${trip.name}. Mari Kashmir trip (${pretty(start)}) ni ticket moklo.`)}>{t('Maango')}</a>
          </div>
        )}
      </div>

      <div ref={packRef} className="scroll-mt-4"><Packing /></div>
      <HelpCard />

      <button onClick={onSignOut} className="mx-auto mt-6 block py-2 text-[14px] font-medium" style={{ color: MUTED }}>
        {t('Doosra number daalo')}
      </button>
    </div>
  );
}

/** A photo, or the icon on a soft green tile when there is no photo or it fails to load. */
function Photo({ src, className, icon }: { src: string; className: string; icon: React.ReactNode }) {
  const [bad, setBad] = React.useState(!src);
  if (bad) return <div className={`grid place-items-center ${className}`} style={{ background: '#E8F3EC', color: GREEN }}>{icon}</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" onError={() => setBad(true)} className={`object-cover ${className}`} style={{ background: '#E8F3EC' }} />;
}

const UPDATE_LABEL: Record<string, string> = {
  time: 'Time change', transport: 'Bus / Train', hotel: 'Hotel', weather: 'Weather', payment: 'Payment', general: 'Update',
};

function updateIcon(type: string, size = 18) {
  if (type === 'time') return <Clock size={size} />;
  if (type === 'transport') return <Bus size={size} />;
  if (type === 'hotel') return <Hotel size={size} />;
  if (type === 'weather') return <CloudSnow size={size} />;
  if (type === 'payment') return <CreditCard size={size} />;
  return <Megaphone size={size} />;
}

function agoText(ms: number, f: (k: string, ...a: any[]) => string) {
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 3600) return f('%d min ago', Math.max(1, Math.floor(s / 60)));
  if (s < 86400) return f('%d hours ago', Math.floor(s / 3600));
  return f('%d days ago', Math.floor(s / 86400));
}

/** Tour updates: the office's group messages (same as the app). Pinned one on top in orange. */
function TourUpdates({ groupDate }: { groupDate: string }) {
  const { t, f } = useI18n();
  const [list, setList] = React.useState<TourUpdate[] | null>(null);
  const [all, setAll] = React.useState(false);
  React.useEffect(() => {
    let live = true;
    const load = () => findUpdates((groupDate || '').slice(0, 10)).then(l => { if (live) setList(l); }).catch(() => { if (live) setList(l => l || []); });
    load();
    const id = setInterval(load, 5 * 60 * 1000);
    return () => { live = false; clearInterval(id); };
  }, [groupDate]);
  if (!list || list.length === 0) return null;
  const pin = list.find(u => u.pin);
  const top = pin || list[0];
  const rest = list.filter(u => u !== top);
  const short = (old: string, nw: string) => {
    const o = old.trim(), n = nw.trim().toUpperCase();
    for (const ap of [' AM', ' PM']) if (o.toUpperCase().endsWith(ap) && n.endsWith(ap)) return o.slice(0, -3);
    return o;
  };
  const change = (u: TourUpdate, withPlace: boolean) => (
    <>
      {u.oldTime && <><span className="line-through" style={{ color: '#9CA3AF' }}>{withPlace ? u.oldTime : short(u.oldTime, u.newTime)}</span> → </>}
      <span className="font-bold" style={{ color: GREEN }}>{u.newTime}</span>
      {withPlace && u.place ? ' · ' + u.place : ''}
    </>
  );
  const row = (u: TourUpdate, i: number) => (
    <div key={u.id} className={`flex gap-3 px-3.5 py-3 ${i ? 'border-t' : ''}`} style={{ borderColor: '#F0EFEA', background: u === pin ? '#FFF6EC' : undefined }}>
      <div className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-xl" style={u === pin ? { background: SAFFRON, color: '#fff' } : { background: '#FFF4E8', color: SAFFRON }}>{updateIcon(u.type)}</div>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-bold">{u.title}</div>
        {u.newTime && <p className="mt-0.5 text-[13.5px]" style={{ color: '#4B5563' }}>{change(u, true)}</p>}
        {u.body && <p className="mt-0.5 whitespace-pre-line text-[13.5px]" style={{ color: '#4B5563' }}>{u.body}</p>}
        <div className="mt-1 text-[11.5px] font-medium" style={{ color: '#9CA3AF' }}>{u === pin ? '📌 ' : ''}{t('Office')} · {agoText(u.time, f)}</div>
      </div>
    </div>
  );
  return (
    <div className="mx-3.5 mt-3">
      <button onClick={() => setAll(!all)} className="flex w-full items-center gap-3 rounded-2xl border-[1.5px] px-3 py-2.5 text-left" style={{ background: '#FFF6EC', borderColor: '#F6C08A' }}>
        <div className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[11px]" style={{ background: '#FFF4E8', color: SAFFRON }}>{updateIcon(top.type)}</div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14.5px] font-bold">{top.newTime ? <>{t(UPDATE_LABEL[top.type] || 'Update')}: {change(top, false)}</> : top.title}</div>
          <div className="truncate text-[12.5px]" style={{ color: '#6B7280' }}>{[t('Office'), top.place || top.body.replace(/\n/g, ' '), agoText(top.time, f)].filter(Boolean).join(' · ')}</div>
        </div>
        {rest.length > 0 && <span className="rounded-full px-2.5 py-0.5 text-[12px] font-bold text-white" style={{ background: SAFFRON }}>+{Math.min(rest.length, 9)}</span>}
        <span className="text-[22px] font-bold leading-none" style={{ color: GREEN, transform: all ? 'rotate(90deg)' : undefined }}>›</span>
      </button>
      {all && <div className="mt-2 overflow-hidden rounded-[18px] bg-white">{list.map(row)}</div>}
    </div>
  );
}

function MiniHead({ title, right }: { title: string; right: string }) {
  return (
    <div className="flex items-end px-4 pb-2 pt-5">
      <div className="flex-1 text-[17px] font-bold">{title}</div>
      <div className="text-[11.5px] font-medium" style={{ color: MUTED }}>{right}</div>
    </div>
  );
}

function Section({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="px-4 pb-1 pt-6">
      <div className="text-[19px] font-bold">{title}</div>
      <div className="text-[13px]" style={{ color: MUTED }}>{sub}</div>
    </div>
  );
}

// ---------------- tickets ----------------

async function saveBlob(blob: Blob, name: string) {
  // opened from the iPhone Home Screen there is no download manager: use the share sheet (Save to Files, WhatsApp, Print)
  if ((navigator as { standalone?: boolean }).standalone) {
    const file = new File([blob], name, { type: 'application/pdf' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function TicketCard({ t }: { t: Ticket }) {
  const { t: tr } = useI18n();
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const fl = t.type === 'flight';
  const waiting = !fl && t.pax.some(p => !confirmed(p));
  const upd = t.statusUpdatedAt && !isNaN(Date.parse(t.statusUpdatedAt))
    ? new Date(t.statusUpdatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })
    : '';

  async function download() {
    setBusy(true); setErr('');
    const name = `Sanzari-Ticket-${t.fromCode}-${t.toCode}-${t.pnr}`.replace(/[^A-Za-z0-9-]+/g, '-') + '.pdf';
    try {
      let blob: Blob | null = null;
      if (t.pdfFile && t.pdfParts > 0) {
        try { blob = await (await import('./data')).ticketPdf(t); } catch { blob = null; }
      }
      if (!blob) blob = await (await import('./ticket-pdf')).drawTicket(t);
      await saveBlob(blob, name);
    } catch {
      setErr(tr('PDF nahi ban payi. Office se ticket maango.'));
    }
    setBusy(false);
  }

  const Icon = fl ? Plane : TrainFront;
  return (
    <div className="mx-4 mt-2.5 overflow-hidden rounded-[20px] bg-white shadow-sm">
      <div className="flex items-center px-3.5 py-2.5 text-white" style={{ background: GREEN }}>
        <Icon size={18} />
        <div className="min-w-0 flex-1 truncate px-2 text-[14px] font-bold">{t.trainNo}  {fl ? t.trainName : titleCase(t.trainName)}</div>
        <span className="rounded-[10px] bg-white px-2 py-[3px] text-[11px] font-bold" style={{ color: GREEN }}>{t.cls}</span>
      </div>
      <div className="flex items-center px-4 pb-1.5 pt-3.5">
        <Station code={t.fromCode} name={t.fromName} time={when(t.dep)} />
        <div className="flex flex-col items-center px-1">
          <Icon size={20} color={SAFFRON} />
          <Dashed color={SAFFRON} className="mt-1 w-16" />
        </div>
        <Station code={t.toCode} name={t.toName} time={when(t.arr)} right />
      </div>
      <Dashed color="#E5E7EB" className="mx-3.5 mb-1 mt-2" />
      {t.pax.map((p, i) => {
        const ok = fl || confirmed(p);
        return (
          <div key={i} className="flex items-center px-4 py-[7px]">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-bold">{titleCase(p.name)}</div>
              <div className="text-[12.5px]" style={{ color: MUTED }}>{paxMeta(p)}</div>
            </div>
            <div className="rounded-xl px-3 py-[5px] text-center" style={{ background: ok ? '#FFF1E4' : '#F3F4F6' }}>
              <div className="text-[9.5px] font-medium" style={{ color: ok ? '#9A4A06' : MUTED }}>{tr(fl ? 'Seat' : ok ? 'Coach · Seat' : 'Status')}</div>
              <div className="font-bold" style={{ color: ok ? SAFFRON : MUTED, fontSize: fl && !p.seat ? 14 : 17 }}>{fl ? p.seat || tr('Web check-in') : seatText(p)}</div>
            </div>
          </div>
        );
      })}
      {(fl || waiting) && (
        <p className="px-4 pb-1 pt-0.5 text-[12.5px]" style={{ color: MUTED }}>
          {tr(fl ? 'Seat web check-in pe milegi. Flight se 2 ghante pehle airport pahunchein.' : 'Status roz apne aap check hota hai. Seat chart banne ke baad final hogi.')}
        </p>
      )}
      {!fl && (upd || (t.chartPrepared && !waiting)) && (
        <p className="mx-4 mb-1 mt-0.5 inline-block rounded-[10px] px-2.5 py-1 text-[12.5px] font-bold" style={{ background: '#E7F4EC', color: GREEN }}>
          {t.chartPrepared && !waiting ? tr('Chart ban gaya, seat final hai') + (upd ? ` · ${upd}` : '') : `● ${tr('Status update hua')} · ${upd}`}
        </p>
      )}
      <div className="mt-2 flex items-center px-4 py-2.5" style={{ background: '#E7F4EC' }}>
        <div className="flex-1">
          <div className="text-[10px] font-medium" style={{ color: MUTED }}>PNR</div>
          <div className="text-[15px] font-bold">{t.pnr}</div>
        </div>
        {waiting && (
          <a href={`https://www.confirmtkt.com/pnr-status/${t.pnr}`} target="_blank" rel="noopener noreferrer"
            onClick={() => { navigator.clipboard?.writeText(t.pnr).catch(() => {}); }}
            className="mr-2 flex items-center rounded-2xl border-[1.5px] bg-white px-3 py-[7px] text-[13px] font-bold active:opacity-90"
            style={{ borderColor: SAFFRON, color: SAFFRON }}>
            {tr('Check PNR')}
          </a>
        )}
        <button onClick={download} disabled={busy}
          className="flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-[13px] font-bold text-white active:opacity-90 disabled:opacity-80" style={{ background: GREEN }}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          {busy ? tr('Ban rahi hai…') : tr(waiting ? 'Download PDF' : 'Download ticket (PDF)')}
        </button>
      </div>
      {err && <p className="px-4 py-2 text-[12.5px] font-medium text-red-600">{err}</p>}
    </div>
  );
}

function Station({ code, name, time, right }: { code: string; name: string; time: string; right?: boolean }) {
  return (
    <div className={`min-w-0 flex-1 ${right ? 'text-right' : ''}`}>
      <div className="truncate text-[26px] font-bold leading-tight">{code}</div>
      <div className="truncate text-[12.5px]" style={{ color: MUTED }}>{name}</div>
      <div className="truncate text-[12.5px] font-bold" style={{ color: GREEN }}>{time}</div>
    </div>
  );
}

function TicketRow({ t }: { t: Ticket }) {
  const { t: tr } = useI18n();
  const fl = t.type === 'flight';
  return (
    <a href={directPdf(t.url)} target="_blank" rel="noopener" className="mx-4 mt-2.5 flex items-center rounded-[18px] bg-white p-3 shadow-sm">
      <span className="grid h-[46px] w-10 place-items-center rounded-[10px] text-[11px] font-bold text-white" style={{ background: '#DC2626' }}>PDF</span>
      <div className="min-w-0 flex-1 px-3">
        <div className="line-clamp-2 text-[15px] font-bold">{t.title || tr(fl ? 'Flight ticket' : 'Train ticket')}</div>
        <div className="text-[12.5px]" style={{ color: MUTED }}>{fl ? '✈ ' : '🚆 '}{t.date ? pretty(parseIso(t.date)) : ''}</div>
      </div>
      <span className="rounded-2xl px-3 py-2 text-[13px] font-bold" style={{ background: '#E7F4EC', color: GREEN }}>{tr('Download')}</span>
    </a>
  );
}

// ---------------- packing ----------------

function Packing() {
  const { t, f, lang } = useI18n();
  const tr = t;
  const [on, setOn] = React.useState<Record<string, boolean>>({});
  React.useEffect(() => { setOn(readJson<Record<string, boolean>>('mytrip_packing') || {}); }, []);
  const count = PACKING.filter(([k]) => on[k]).length;
  function toggle(k: string) {
    const next = { ...on, [k]: !on[k] };
    setOn(next);
    localStorage.setItem('mytrip_packing', JSON.stringify(next));
  }
  return (
    <>
      <Section title={t('Packing checklist')} sub={t('Tick karte jao, yaad rahega')} />
      <div className="mx-4 mt-2 rounded-[20px] bg-white p-2 shadow-sm">
        <div className="px-2 pb-1 pt-2 text-[13px] font-bold" style={{ color: GREEN }}>
          {count === PACKING.length ? t('Sab pack ho gaya ✓') : f('%d / %d pack ho gaya', count, PACKING.length)}
        </div>
        <div className="mx-2 mb-2 h-1.5 overflow-hidden rounded" style={{ background: '#E7F4EC' }}>
          <div className="h-full rounded transition-all" style={{ width: `${(count / PACKING.length) * 100}%`, background: GREEN }} />
        </div>
        <div className="grid grid-cols-2">
          {PACKING.map(([k, label]) => (
            <button key={k} onClick={() => toggle(k)} className="m-1 rounded-2xl p-2 pb-2.5 text-center transition-colors"
              style={{ background: on[k] ? '#F0F8F3' : '#fff', border: on[k] ? `2px solid ${GREEN}` : '1px solid #E7E9E4' }}>
              <div className="relative h-24 rounded-xl bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/packing/${k}.png`} alt="" loading="lazy" className="absolute inset-x-2.5 inset-y-2 h-[calc(100%-16px)] w-[calc(100%-20px)] object-contain" />
                <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full text-white"
                  style={on[k] ? { background: GREEN } : { background: '#fff', border: '2px solid #C9CDC6' }}>{on[k] && <Check size={14} />}</span>
              </div>
              <div className="mt-2 text-[13px] font-medium leading-tight" style={{ color: INK }}>{t(label)}</div>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

// ---------------- helpline ----------------

function HelpCard() {
  const { t, f, lang } = useI18n();
  const tr = t;
  const tiles: [string, string, string, string, string, string][] = [
    ['Rizwan', 'Tour manager', '78746 35992', PHONE_RIZWAN, WA_RIZWAN, SAFFRON],
    ['Sanzari office', 'Bhuj · since 1990', '63551 35992', PHONE_OFFICE, WA_OFFICE, GREEN],
  ];
  return (
    <div className="mx-4 mt-7 rounded-3xl p-4 pt-[18px] text-white shadow-md" style={{ background: 'linear-gradient(135deg, #0B7A3E, #024A35)' }}>
      <div className="flex items-center">
        <div className="flex-1">
          <div className="text-[11px] font-bold" style={{ color: '#FFC98F' }}>{t('TRIP HELPLINE')}</div>
          <div className="mt-1 text-[18px] font-bold">{t('Koi bhi sawal? Hum saath hain')}</div>
          <div className="mt-[3px] text-[12.5px] opacity-85">{t('Call ya WhatsApp karo, turant jawab milega')}</div>
        </div>
        <span className="grid h-12 w-12 place-items-center rounded-full" style={{ background: 'rgba(255,255,255,.15)' }}><ShieldCheck size={24} /></span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {tiles.map(([n, role, disp, tel, w, accent]) => (
          <div key={n} className="rounded-[18px] bg-white p-3" style={{ color: INK }}>
            <span className="grid h-10 w-10 place-items-center rounded-full text-[17px] font-bold text-white" style={{ background: accent }}>{n[0]}</span>
            <div className="mt-2.5 truncate text-[14.5px] font-bold">{t(n)}</div>
            <div className="text-[11.5px]" style={{ color: MUTED }}>{t(role)}</div>
            <div className="mt-1.5 text-[12.5px] font-bold" style={{ color: accent }}>{disp}</div>
            <div className="mt-2.5 flex gap-1.5">
              <a href={`tel:${tel}`} className="flex h-9 flex-1 items-center justify-center gap-1 rounded-full text-[12.5px] font-bold" style={{ background: '#E7F4EC', color: GREEN }}><Phone size={13} />{t('Call')}</a>
              <a href={wa(w, 'Hi Sanzari Tourism, ')} target="_blank" rel="noopener" className="flex h-9 flex-1 items-center justify-center gap-1 rounded-full text-[12.5px] font-bold text-white" style={{ background: '#25D366' }}><MessageCircle size={13} />{t('Chat')}</a>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-xl px-2.5 py-2 text-center text-[11.5px] font-medium" style={{ background: 'rgba(255,255,255,.12)' }}>
        {t('Trip ke dauran emergency me pehle Rizwan ko call karo')}
      </div>
    </div>
  );
}

