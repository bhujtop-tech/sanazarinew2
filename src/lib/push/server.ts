// Server side of the iPhone My Trip notifications (used by /api/push and /api/push-run).
// Phones that turned notifications on are in the site Firestore, pushSubs/<hash of the push address>.
// The secret key (VAPID_PRIVATE_KEY) is only in the Vercel project settings, never in this public repository.
import { createHash } from 'node:crypto';
import { sendNotification } from 'web-push';
import {
  SITE_DB, SITE_KEY, findTickets, findTrip, findUpdates, getDoc, phone10, runQuery, type TourUpdate, type Trip,
} from '../../components/my-trip/data';
import { india, plan, type Memory, type Note } from './plan';
import type { Lang } from './texts';

type Sub = {
  id: string; endpoint: string; p256dh: string; auth: string; phone: string; lang: Lang; active: boolean;
  trip: Trip | null; tripAt: number; memory: Memory | null;
};

export const publicKey = () => (process.env.VAPID_PRIVATE_KEY && process.env.VAPID_PUBLIC_KEY) || '';

/** Real browser push services only: the address comes from outside and we send requests to it. */
const HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;
function goodEndpoint(s: unknown): s is string {
  if (typeof s !== 'string' || s.length > 1000) return false;
  try { const u = new URL(s); return u.protocol === 'https:' && !u.port && HOSTS.test(u.hostname); } catch { return false; }
}
const idOf = (endpoint: string) => createHash('sha256').update(endpoint).digest('hex').slice(0, 40);

// ---------- Firestore (add and update only, nothing is ever deleted) ----------

function typed(x: unknown): object {
  if (typeof x === 'boolean') return { booleanValue: x };
  if (typeof x === 'number') return { integerValue: String(Math.round(x)) };
  return { stringValue: String(x ?? '') };
}
async function patch(path: string, o: Record<string, unknown>, precondition = '') {
  const mask = Object.keys(o).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
  const r = await fetch(`${SITE_DB}/${path}?key=${SITE_KEY}&${mask}${precondition}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typed(v)])) }),
  });
  return r.ok;
}

const json = <T>(s: unknown): T | null => { try { return s ? (JSON.parse(String(s)) as T) : null; } catch { return null; } };
const toSub = (id: string, d: Record<string, any>): Sub => ({
  id, endpoint: String(d.endpoint || ''), p256dh: String(d.p256dh || ''), auth: String(d.auth || ''), phone: phone10(String(d.phone || '')),
  lang: d.lang === 'gu' || d.lang === 'hi' ? d.lang : 'en', active: d.active === true,
  trip: json<Trip>(d.trip), tripAt: Number(d.tripAt || 0), memory: json<Memory>(d.memory),
});

// ---------- turning it on and off ----------

export async function subscribe(body: any, now = Date.now()) {
  const { endpoint, keys } = body?.subscription || {};
  const phone = phone10(String(body?.phone || ''));
  if (!goodEndpoint(endpoint) || phone.length !== 10 || !/^[\w-]{60,120}=*$/.test(keys?.p256dh || '') || !/^[\w-]{16,40}=*$/.test(keys?.auth || '')) return 400;
  const trip = await findTrip(phone);
  if (!trip || !/^\d{4}-\d{2}-\d{2}/.test(trip.tourDate || '')) return 404;
  const id = idOf(endpoint);
  const before = await getDoc(`pushSubs/${id}`);
  const sub: Sub = {
    ...toSub(id, before || {}), endpoint, p256dh: keys.p256dh, auth: keys.auth, phone,
    lang: body.lang === 'gu' || body.lang === 'hi' ? body.lang : 'en', active: true, trip, tripAt: now,
  };
  const ok = await patch(`pushSubs/${id}`, {
    endpoint, p256dh: sub.p256dh, auth: sub.auth, phone, lang: sub.lang, active: true,
    trip: JSON.stringify(trip), tripAt: now, lastSeen: new Date(now).toISOString(), ...(before ? {} : { createdAt: new Date(now).toISOString() }),
  });
  if (!ok) return 502;
  await runOne(sub, await config(), new Map(), now);
  return 200;
}

export async function unsubscribe(body: any) {
  if (!goodEndpoint(body?.endpoint)) return 400;
  const path = `pushSubs/${idOf(body.endpoint)}`;
  if (await getDoc(path)) await patch(path, { active: false });
  return 200;
}

// ---------- sending ----------

const config = async () => (await getDoc('appConfig/notify').catch(() => null)) || {};

async function send(sub: Sub, note: Note): Promise<'ok' | 'gone' | 'retry'> {
  try {
    await sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify({ title: note.title, body: note.body, tag: note.key, url: note.url }),
      {
        TTL: 12 * 3600, urgency: 'high', timeout: 10000,
        vapidDetails: { subject: 'https://www.sanzaritourism.com', publicKey: publicKey(), privateKey: process.env.VAPID_PRIVATE_KEY || '' },
      },
    );
    return 'ok';
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    return code === 404 || code === 410 ? 'gone' : 'retry';
  }
}

async function runOne(sub: Sub, cfg: Record<string, any>, groups: Map<string, Promise<TourUpdate[]>>, now: number): Promise<number> {
  let trip = sub.trip;
  const save: Record<string, unknown> = {};
  if (!trip || now - sub.tripAt > 6 * 3600000) {
    trip = (await findTrip(sub.phone).catch(() => null)) || trip;
    if (trip) { save.trip = JSON.stringify(trip); save.tripAt = now; }
  }
  if (!trip || !/^\d{4}-\d{2}-\d{2}/.test(trip.tourDate || '')) return 0;
  const start = trip.tourDate.slice(0, 10);
  const tickets = await findTickets(sub.phone).catch(() => null);
  if (!groups.has(start)) groups.set(start, findUpdates(start).catch(() => []));
  const { notes, memory } = plan({ now, lang: sub.lang, trip, tickets, updates: await groups.get(start)!, config: cfg, memory: sub.memory });

  // remember first, then send: a crash in between loses one message instead of repeating it every hour
  if (JSON.stringify(memory) !== JSON.stringify(sub.memory)) save.memory = JSON.stringify(memory);
  if (Object.keys(save).length && !(await patch(`pushSubs/${sub.id}`, save))) return 0;
  let sent = 0;
  const again: string[] = [];
  for (const n of notes) {
    const r = await send(sub, n);
    if (r === 'ok') sent++;
    if (r === 'gone') { await patch(`pushSubs/${sub.id}`, { active: false }); return sent; }
    if (r === 'retry') again.push(n.key);
  }
  if (again.length) await patch(`pushSubs/${sub.id}`, { memory: JSON.stringify({ ...memory, done: memory.done.filter((k) => !again.includes(k)) }) });
  return sent;
}

/** One round over all phones. Safe to call from anywhere: it runs at most once in 10 minutes and sends only what is due. */
export async function runAll(now = Date.now()) {
  const lock = await fetch(`${SITE_DB}/pushState/run?key=${SITE_KEY}`);
  let guard = '&currentDocument.exists=false';
  if (lock.ok) {
    const d = await lock.json();
    if (now - Number(d.fields?.at?.integerValue || 0) < 10 * 60000) return { skipped: true };
    guard = `&currentDocument.updateTime=${encodeURIComponent(d.updateTime)}`;
  } else if (lock.status !== 404) throw new Error(`state: HTTP ${lock.status}`);
  if (!(await patch('pushState/run', { at: now }, guard))) return { skipped: true };

  const cfg = await config();
  const keepDays = cfg.pdfClean === true ? 95 : 15;
  const today = Date.parse(india(now).iso);
  const rows = await runQuery(`${SITE_DB}:runQuery?key=${SITE_KEY}`, {
    structuredQuery: { from: [{ collectionId: 'pushSubs' }], where: { fieldFilter: { field: { fieldPath: 'active' }, op: 'EQUAL', value: { booleanValue: true } } }, limit: 1000 },
  });
  const subs = rows.filter((r) => goodEndpoint(r.endpoint)).map((r) => toSub(idOf(r.endpoint), r))
    .filter((s) => !s.trip || today - Date.parse(s.trip.tourDate.slice(0, 10)) < keepDays * 86400000);
  const groups = new Map<string, Promise<TourUpdate[]>>();
  let sent = 0, failed = 0;
  for (let i = 0; i < subs.length; i += 10) {
    for (const r of await Promise.allSettled(subs.slice(i, i + 10).map((s) => runOne(s, cfg, groups, now)))) {
      if (r.status === 'fulfilled') sent += r.value; else failed++;
    }
  }
  return { phones: subs.length, sent, failed };
}
