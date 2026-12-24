// Which My Trip notifications are due for one customer. A port of the Android app's Notifier.java, so iPhone
// customers get the same ones at the same times. Pure: no network, no clock of its own (tests pass `now`).
import { TIMELINE, parseIso, pretty, type Ticket, type TourUpdate, type Trip } from '../../components/my-trip/data';
import { translator, type Lang } from './texts';

export type Note = { key: string; title: string; body: string; url: string };

/** What is remembered per phone, so that nothing is sent twice. */
export type Memory = { tripKey: string; done: string[]; seats: Record<string, string>; since: number };

export type Input = {
  now: number;
  lang: Lang;
  trip: Trip;
  tickets: Ticket[] | null;
  updates: TourUpdate[];
  /** Office switches (Firestore appConfig/notify): a missing one is on, except pdfClean. */
  config: Record<string, unknown>;
  memory: Memory | null;
};

const HOME = '/MyTrip/';
const DAY = 86400000;

/** Clock parts in India, wherever the server runs. */
export function india(now: number) {
  const d = new Date(now + 5.5 * 3600000);
  return { iso: d.toISOString().slice(0, 10), hour: d.getUTCHours() };
}
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
const isoPlus = (iso: string, n: number) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);

const hash = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return (h >>> 0).toString(16);
};

const firstName = (n: string) => {
  const w = n.trim().split(/\s+/)[0] || '';
  return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : n;
};

export function plan(input: Input): { notes: Note[]; memory: Memory } {
  const { now, trip, tickets, updates, config } = input;
  const { t, f } = translator(input.lang);
  const start = trip.tourDate.slice(0, 10);
  const tripKey = `${trip.phone}|${start}`;
  const first = !input.memory || input.memory.tripKey !== tripKey;
  const old: Memory = first ? { tripKey, done: [], seats: {}, since: now } : input.memory!;
  const done = new Set(old.done);
  const seats = { ...old.seats };
  const notes: Note[] = [];

  const on = (k: string) => (typeof config[k] === 'boolean' ? (config[k] as boolean) : k !== 'pdfClean');
  /** Mark as handled, and send it unless it is old news on a phone that has just joined. */
  const add = (key: string, title: string, body: string, send = true, url = HOME) => {
    done.add(key);
    if (send) notes.push({ key, title, body, url });
  };

  const { iso: today, hour } = india(now);
  const quiet = hour < 8 || hour >= 22;
  const left = daysBetween(today, start);
  const name = firstName(trip.name);
  const startText = pretty(parseIso(start));

  if (on('saved') && !done.has('saved')) {
    add('saved', f('%s, your Kashmir trip on %s is saved', name, startText), t('All tour updates and tickets will come here.'));
  }

  if (on('countdown')) {
    if (!quiet && !done.has(`d${left}`)) {
      if (left === 15) add('d15', f('Kashmir in 15 days, %s!', name), t('Start your packing checklist in My Trip.'), !first);
      if (left === 7) add('d7', f('1 week to go, %s!', name), t('Warm clothes, ID card and medicines ready?'), !first);
      if (left === 3) add('d3', t('Kashmir is cold right now'), t('Pack thermals, gloves, cap and grip shoes.'), !first);
      if (left === 2) add('d2', f('Your tour starts in 2 days, %s!', name), f('Kashmir Group Tour · %s', startText), !first);
      if (left === 1 && hour >= 16) add('d1', f('Tomorrow is the day, %s!', name), t('Download your tickets so they open without internet.'), !first);
    }
    if (left === 0 && hour >= 6 && !done.has('d0')) {
      add('d0', t('Your Kashmir tour starts today'), t('Trip Helpline: Rizwan. Have a great trip!'));
    }
  }

  const day = -left;
  if (!quiet && on('dayplan') && day >= 1 && day <= TIMELINE.length - 2 && !done.has(`day${day}`)) {
    const row = TIMELINE[day];
    add(`day${day}`, f('Day %d: %s today', day + 1, t(row.title)), row.places.map(t).join(', '));
  }

  if (!quiet && on('review') && day === TIMELINE.length - 1 && hour >= 11 && !done.has('home')) {
    const url = String(config.reviewUrl || '');
    add('home', f('Welcome home, %s!', name), t('How was your trip? Tap to give us a Google review.'), true, /^https:\/\//.test(url) ? url : HOME);
  }

  for (const k of tickets || []) {
    const id = k.pnr || k.title + k.date;
    const back = isReturn(k);
    if (on('seatStatus') && k.pax.length) {
      const sig = seatSig(k);
      const was = seats[id];
      seats[id] = sig;
      if (was && was !== sig) {
        const lines = seatChange(was, sig);
        const key = `st-${id}-${hash(sig)}`;
        if (lines.length && !done.has(key)) {
          const sure = k.pax.every((p) => p.status.toUpperCase().startsWith('CNF') && p.coach);
          const route = routeText(k, f);
          add(key, t(sure ? 'Seat confirmed!' : 'Seat status changed'), lines.join('\n') + (route ? `\n${t('Train')} ${route}` : ''));
        }
      }
    }
    if (quiet) continue;
    if (on('tickets') && !done.has(`tk-${id}`)) {
      const title = k.type === 'flight' ? t('Your flight ticket is ready')
        : back ? t('Your return train ticket is ready')
        : f('Your train ticket %s is ready', routeText(k, f)).replace(/ {2}| \(\)/g, ' ').trim();
      add(`tk-${id}`, title, `${ticketLine(k, t, f)} · ${t('Tap to download.')}`, !first);
    }
    if (on('returnTrain') && k.type === 'train' && back && k.date.startsWith(isoPlus(today, 1)) && hour >= 10 && !done.has(`rt-${id}`)) {
      add(`rt-${id}`, t('Your return train is tomorrow'), ticketLine(k, t, f));
    }
    if (on('pdfClean') && k.pdfParts > 0 && /^\d{4}-\d{2}-\d{2}/.test(k.date) && isoPlus(k.date.slice(0, 10), 83) === today && !done.has(`cl-${id}`)) {
      add(`cl-${id}`, t('Your ticket PDF will be removed in 7 days'), t('Download it now if you want to keep it.'));
    }
  }

  for (const u of [...updates].sort((a, b) => a.time - b.time)) {
    const key = `up-${u.id}`;
    if (done.has(key)) continue;
    const recent = now - u.time < DAY;
    const title = u.newTime ? `${u.title} · ${u.newTime}` : u.title;
    const change = u.newTime && u.oldTime ? `${u.oldTime} → ${u.newTime}${u.place ? ` · ${u.place}` : ''}\n` : '';
    add(key, title, change + u.body, u.push && (!first || recent));
  }

  return { notes, memory: { tripKey, done: [...done], seats, since: old.since } };
}

// ---------- ticket words ----------

type F = (s: string, ...a: (string | number)[]) => string;

const isReturn = (k: Ticket) =>
  /JAT|JAMMU/i.test(`${k.fromCode} ${k.fromName}`) || /GIMB|GANDHIDHAM|BHUJ/i.test(`${k.toCode} ${k.toName}`);

/** Station names people know (never the Rajasthan station's own name). */
function nice(s: string) {
  const x = s.trim().toLowerCase();
  if (x.includes('jammu')) return 'Jammu';
  if (x.includes('bhagat ki kothi')) return 'Rajasthan';
  if (x.includes('gandhidham')) return 'Gandhidham';
  if (x.includes('bhuj')) return 'Bhuj';
  return x.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
}

function routeText(k: Ticket, f: F) {
  if (/JAMMU/i.test(`${k.fromCode} ${k.fromName}`) || /^JAT/i.test(k.fromCode)) return f('from %s', 'Jammu');
  return k.toName ? f('to %s', nice(k.toName)) : '';
}

function ticketLine(k: Ticket, t: (s: string) => string, f: F) {
  const coach = k.pax.find((p) => p.coach)?.coach || '';
  const seat = k.pax.map((p) => p.seat).filter(Boolean).join(', ');
  const s = [routeText(k, f), coach && `${t('Coach')} ${coach}`, seat && `${t('Seat')} ${seat}`].filter(Boolean).join(' · ');
  if (s) return s[0].toUpperCase() + s.slice(1);
  return k.title || (k.date.length >= 10 ? pretty(parseIso(k.date)) : '');
}

const seatSig = (k: Ticket) => k.pax.map((p) => [p.name, p.status, p.coach, p.seat].join('|')).join(';');

const seatOf = (status: string, coach: string, seat: string) =>
  status.toUpperCase().startsWith('CNF') && coach ? coach + (seat ? ` · ${seat}` : '') : status || '-';

function seatChange(was: string, now: string): string[] {
  const before = new Map(was.split(';').map((r) => [r.slice(0, r.indexOf('|')), r]));
  const out: string[] = [];
  for (const row of now.split(';')) {
    const [name, st, coach, seat] = row.split('|');
    const b = before.get(name);
    if (!b || b === row) continue;
    const [, bs, bc, bseat] = b.split('|');
    out.push(`${firstName(name)}: ${seatOf(bs, bc, bseat)} → ${seatOf(st, coach, seat)}`);
  }
  return out;
}
