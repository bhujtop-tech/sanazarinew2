// My Trip (website) data and Firestore lookups. Mirrors the Android app (android-app/bundle Data.java + Fire.java),
// so iPhone customers see the same trip as the app. Everything here is READ ONLY: never write to the CRM.

const WIKI = (p: string) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${p}`;
const TRAIN_PHOTO = WIKI('c/cc/Humsafar_Express_TPTY_JAMMU_TAWI_02102019.jpg/500px-Humsafar_Express_TPTY_JAMMU_TAWI_02102019.jpg');
const JAMMU_PHOTO = WIKI('c/c2/Bahu_Fort%2C_Jammu.jpg/500px-Bahu_Fort%2C_Jammu.jpg');

export type Mode = 'bus' | 'train' | 'car';

/** One row per day from the departure date (same as the app's Data.TIMELINE). */
export const TIMELINE: { title: string; places: string[]; mode: Mode; night: string; meals: boolean; photo: string }[] = [
  { title: 'Leave Bhuj', places: ['AC sleeper bus', 'Group departure'], mode: 'bus', night: 'Bus', meals: false, photo: '' },
  { title: 'On the train', places: ['Sleeper / 3AC train', 'Rajasthan', 'Punjab'], mode: 'train', night: 'Train', meals: false, photo: TRAIN_PHOTO },
  { title: 'Jammu → Srinagar', places: ['Private car', 'Dal Lake walk', 'Srinagar city'], mode: 'car', night: 'Srinagar', meals: true, photo: '/images/kashmir-winter-postcard.jpg' },
  { title: 'Sonamarg', places: ['Sindh river', 'Glacier'], mode: 'car', night: 'Srinagar', meals: true, photo: '/images/hero/sonamarg.jpg' },
  { title: 'Gulmarg', places: ['Snow fields', 'Hazratbal'], mode: 'car', night: 'Srinagar', meals: true, photo: '/images/hero/kashmir-winter.jpg' },
  { title: 'Srinagar → Pahalgam', places: ['Shankaracharya', 'Mughal gardens', 'Kesar fields', 'Apple valley'], mode: 'car', night: 'Pahalgam', meals: true, photo: '/images/hero/pahalgam.jpg' },
  { title: 'Pahalgam → Jammu', places: ['Pahalgam valley', 'Aishmuqam'], mode: 'car', night: 'Jammu', meals: true, photo: JAMMU_PHOTO },
  { title: 'Back from Jammu', places: ['Sleeper train'], mode: 'train', night: 'Train', meals: false, photo: TRAIN_PHOTO },
  { title: 'Home, Bhuj', places: ['Sleeper bus', 'Welcome home'], mode: 'bus', night: 'Home', meals: false, photo: '' },
];

/** Hotels: city, nights, check-in day (0 = departure day), photo. */
export const HOTELS: { city: string; nights: number; inDay: number; photo: string }[] = [
  { city: 'Srinagar', nights: 3, inDay: 2, photo: '/images/kashmir-winter-postcard.jpg' },
  { city: 'Pahalgam', nights: 1, inDay: 5, photo: '/images/hero/pahalgam.jpg' },
  { city: 'Jammu', nights: 1, inDay: 6, photo: JAMMU_PHOTO },
];

export const PACKING: [string, string][] = [
  ['thermal', 'Thermals'], ['jacket-shawl', 'Jacket and shawl'], ['gloves-cap-muffler', 'Gloves, cap, muffler'],
  ['woolen-socks', 'Woollen socks'], ['grip-shoes', 'Shoes with grip'], ['sunglasses', 'Sunglasses'],
  ['cold-cream-lip-balm', 'Cold cream, lip balm'], ['id-card-sim', 'ID card, postpaid SIM'],
  ['medicines', 'Your medicines'], ['trolley-bag', 'Trolley bag'], ['blankets', 'Light blanket for the train'],
  ['kids-winter-clothes', 'Warm clothes for kids'],
];

export const PHONE_OFFICE = '+916355135992';
export const PHONE_RIZWAN = '+917874635992';
export const WA_OFFICE = '916355135992';
export const WA_RIZWAN = '917874635992';

export const SITE_DB = 'https://firestore.googleapis.com/v1/projects/studio-8549149181-bd755/databases/(default)/documents';
export const SITE_KEY = 'AIzaSyAMRtmmNzSGLN3Hf7qFef4L1P8iDFOJEbo';
// The office CRM is a separate Firebase project: tour bookings, read only.
const CRM_QUERY = 'https://firestore.googleapis.com/v1/projects/gen-lang-client-0782309990/databases/(default)/documents:runQuery?key=AIzaSyBFBpg8UBk3Tfzj0cvEIjn34nP6Fn9StPc';

export type Trip = {
  phone: string; name: string; group: string; tourDate: string; plan: string; people: string;
  members?: string; seat?: string; crmBooking?: string; source?: string;
};

export type Pax = { name: string; age: string; gender: string; status: string; coach: string; seat: string };
export type Ticket = {
  type: 'train' | 'flight'; title: string; date: string; url: string; auto: boolean;
  pdfFile: string; pdfParts: number; pnr: string; trainNo: string; trainName: string; cls: string;
  fromName: string; fromCode: string; toName: string; toCode: string; dep: string; arr: string; pax: Pax[];
  /** Set by the PNR check (scripts/tickets/pnr.mjs). */
  statusUpdatedAt: string; chartPrepared: boolean;
};

export const phone10 = (s: string) => {
  const p = (s || '').replace(/[^0-9]/g, '');
  return p.length > 10 ? p.slice(-10) : p;
};

/** Firestore typed values -> plain JSON. */
function value(v: any): any {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) return plain(v.mapValue.fields);
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(value);
  return null;
}
function plain(fields: any): Record<string, any> {
  const out: Record<string, any> = {};
  for (const k of Object.keys(fields || {})) out[k] = value(fields[k]);
  return out;
}

const eq = (collection: string, field: string, v: string) => ({
  structuredQuery: {
    from: [{ collectionId: collection }],
    where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: v } } },
  },
});

export async function runQuery(url: string, body: object): Promise<Record<string, any>[]> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const res = await r.json();
  return (res || []).filter((x: any) => x.document).map((x: any) => plain(x.document.fields));
}

export async function getDoc(path: string): Promise<Record<string, any> | null> {
  const r = await fetch(`${SITE_DB}/${path}?key=${SITE_KEY}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return plain((await r.json()).fields);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The customer's CRM booking: the next upcoming one, else the latest. */
async function crmTrip(p: string): Promise<Trip | null> {
  const list = await runQuery(CRM_QUERY, eq('tourBookings', 'customerPhone', p));
  const today = isoOf(new Date());
  let best: Record<string, any> | null = null;
  for (const b of list) {
    if (String(b.bookingStatus || '').toLowerCase() === 'cancelled') continue;
    const d = String(b.tourDate || '');
    if (!/^\d{4}-\d{2}-\d{2}/.test(d)) continue;
    if (!best) { best = b; continue; }
    const bd = String(best.tourDate);
    const up = d >= today, bestUp = bd >= today;
    if (up && (!bestUp || d < bd)) best = b;
    else if (!up && !bestUp && d > bd) best = b;
  }
  if (!best) return null;
  const d = String(best.tourDate).slice(0, 10);
  const m = Number(d.slice(5, 7)), day = Number(d.slice(8, 10));
  const members = (best.members || []).map((x: any) => String(x?.name || '').trim()).filter(Boolean).join(', ');
  return {
    phone: p,
    name: String(best.customerName || '').trim(),
    group: `Kashmir ${day} ${MONTHS[m - 1]} Group`,
    tourDate: d,
    plan: String(best.travelClass || '').toLowerCase().includes('sleeper') ? 'Sleeper' : '3AC',
    people: String(Number(best.membersCount) > 0 ? best.membersCount : 1),
    members,
    source: 'crm',
    crmBooking: String(best.bookingNumber || ''),
  };
}

/** Same rule as the app: a record the office typed by hand (appTrips) wins, else the live CRM booking. */
export async function findTrip(phone: string): Promise<Trip | null> {
  const p = phone10(phone);
  if (p.length !== 10) return null;
  let app: Record<string, any> | null = null;
  let fail: unknown = null;
  try { app = await getDoc(`appTrips/${p}`); } catch (e) { fail = e; }
  if (app && app.source !== 'crm') return { ...(app as Trip), phone: p };
  let crm: Trip | null = null;
  try { crm = await crmTrip(p); } catch (e) { if (!fail) fail = e; }
  if (crm) {
    if (app?.seat) crm.seat = app.seat;
    return crm;
  }
  if (app) return { ...(app as Trip), phone: p };
  if (fail) throw fail;
  return null;
}

export async function findTickets(phone: string): Promise<Ticket[]> {
  const docs = await runQuery(`${SITE_DB}:runQuery?key=${SITE_KEY}`, eq('appTickets', 'phone', phone10(phone)));
  const out: Ticket[] = [];
  for (const f of docs) {
    if (f.status === 'review') continue;
    const auto = !!f.auto;
    const t: Ticket = {
      type: f.type === 'flight' ? 'flight' : 'train', title: f.title || '', date: f.travelDate || '', url: f.url || '', auto,
      pdfFile: auto ? f.pdfFile || '' : '', pdfParts: auto ? Number(f.pdfParts || 0) : 0,
      pnr: f.pnr || '', trainNo: f.trainNo || '', trainName: f.trainName || '', cls: f.cls || '',
      fromName: f.fromName || '', fromCode: f.fromCode || '', toName: f.toName || '', toCode: f.toCode || '',
      dep: f.dep || '', arr: f.arr || '',
      statusUpdatedAt: String(f.statusUpdatedAt || ''), chartPrepared: !!f.chartPrepared,
      pax: auto ? (f.passengers || []).map((p: any) => ({
        name: String(p?.name ?? ''), age: String(p?.age ?? ''), gender: String(p?.gender ?? ''),
        status: String(p?.status ?? ''), coach: String(p?.coach ?? ''), seat: String(p?.seat ?? ''),
      })) : [],
    };
    if (t.url || (t.auto && t.pax.length)) out.push(t);
  }
  return byTime(out);
}

export type TourUpdate = {
  id: string; type: string; title: string; body: string; oldTime: string; newTime: string; place: string; pin: boolean; time: number;
  /** The office wants a phone notification for it. */
  push: boolean;
};

/** The office's group updates for one departure date (Firestore tourUpdates, written from the app admin), newest first. */
export async function findUpdates(groupDate: string): Promise<TourUpdate[]> {
  const body = eq('tourUpdates', 'groupDate', groupDate);
  const r = await fetch(`${SITE_DB}:runQuery?key=${SITE_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const res = await r.json();
  const out: TourUpdate[] = [];
  for (const x of res || []) {
    if (!x.document) continue;
    const f = plain(x.document.fields);
    if (f.hidden) continue;
    const name = String(x.document.name || '');
    out.push({
      id: name.slice(name.lastIndexOf('/') + 1), type: f.type || 'general', title: f.title || '', body: f.body || '',
      oldTime: f.oldTime || '', newTime: f.newTime || '', place: f.place || '', pin: f.pin !== false, push: f.push !== false,
      time: Date.parse(f.createdAt || x.document.createTime || '') || 0,
    });
  }
  return out.sort((a, b) => b.time - a.time);
}

/** The branded PDF (cover + original ticket) kept as base64 parts in appTicketFiles/<pdfFile>-<i>. */
export async function ticketPdf(t: Ticket): Promise<Blob> {
  const parts: Uint8Array[] = [];
  for (let i = 0; i < t.pdfParts; i++) {
    const d = await getDoc(`appTicketFiles/${t.pdfFile}-${i}`);
    if (!d) throw new Error(`missing part ${i}`);
    const bin = atob(String(d.data || '').replace(/\s/g, ''));
    const u = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
    parts.push(u);
  }
  return new Blob(parts, { type: 'application/pdf' });
}

// ---------- helpers ----------

export const isoOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const parseIso = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

export const pretty = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;

/** "2026-12-06 07:00" -> "6 Dec · 07:00" */
export const when = (s: string) => (!s || s.length < 10 ? '' : pretty(parseIso(s)) + (s.length >= 16 ? ` · ${s.slice(11, 16)}` : ''));

const sortKey = (t: Ticket, arrival: boolean) => (arrival && t.arr ? t.arr : t.dep) || `${t.date} 00:00`;

export const byTime = (all: Ticket[]) => [...all].sort((a, b) => sortKey(a, false).localeCompare(sortKey(b, false)));

export const confirmed = (p: Pax) => p.status === 'CNF' && !!p.coach;

export const seatText = (p: Pax) => {
  if (p.status === 'CNF' && p.coach) return `${p.coach} · ${p.seat}`;
  if (p.status.startsWith('RAC')) return p.status;
  return p.status || 'WL';
};

export const paxMeta = (p: Pax) => {
  const g = p.gender === 'M' ? 'Male' : p.gender === 'F' ? 'Female' : '';
  const age = p.age && p.age !== '0';
  return `${age ? `${p.age} yrs` : ''}${age && g ? ' · ' : ''}${g}`;
};

export const titleCase = (s: string) =>
  s.toLowerCase().split(' ').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

/** "S1 · 58, 61" for the next train (not yet arrived), else the last one, for the boarding pass. */
export function seatSummary(all: Ticket[]): string {
  const now = (() => { const d = new Date(); return `${isoOf(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; })();
  let pick: Ticket | null = null, last: Ticket | null = null;
  for (const t of byTime(all)) {
    if (!t.auto || !t.pax.length) continue;
    last = t;
    if (!pick && sortKey(t, true) > now) pick = t;
  }
  pick = pick || last;
  if (!pick) return '';
  if (pick.type === 'flight') return `✈ ${pick.trainNo}`;
  const by = new Map<string, string[]>();
  let waiting = 0;
  for (const p of pick.pax) {
    if (!confirmed(p)) { waiting++; continue; }
    by.set(p.coach, [...(by.get(p.coach) || []), p.seat]);
  }
  let out = [...by.entries()].map(([c, s]) => `${c} · ${s.join(', ')}`).join('\n');
  if (waiting) out = out ? `${out} +${waiting} WL` : pick.pax[0].status;
  return out;
}

/** Google Drive share links become direct downloads; other links are used as they are. */
export function directPdf(url: string) {
  const m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?id=)([a-zA-Z0-9_-]+)/);
  if (m) return `https://drive.google.com/uc?export=download&id=${m[1]}`;
  return url;
}
