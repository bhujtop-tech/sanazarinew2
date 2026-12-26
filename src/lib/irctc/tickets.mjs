// IRCTC train ticket -> Sanzari customer matching.
// Shared by the website admin (App Tickets page) and scripts/tickets/ingest.mjs (the hourly Gmail job).
// Plain JS (no deps) so both Next.js and Node can import it.
//
// Rules from Sanzari:
// - The mobile number / email on an IRCTC ticket are the OFFICE ones, so a ticket is matched to a
//   customer only by passenger NAME + AGE against CRM tourBookings members (read only).
// - One ticket can carry passengers of several bookings (e.g. 2 couples = 4 pax): every passenger is
//   matched on their own, and each booking only sees its own passengers.
// - No guessing: a passenger that is not a clear match goes to the admin review list.
// - Never show the word "Jodhpur" anywhere (station names that contain it are shown by code only).

const MON = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };

/** "06-Dec-2026" -> "2026-12-06" */
export function isoDate(d) {
  const m = /(\d{1,2})-([A-Za-z]{3})-(\d{4})/.exec(d || '');
  if (!m) return '';
  return `${m[3]}-${MON[m[2].toUpperCase()] || '01'}-${m[1].padStart(2, '0')}`;
}

/** "BHAGAT KI KOTHI (BGKT)" -> { name: "Bhagat Ki Kothi", code: "BGKT" } */
export function station(s) {
  const raw = String(s || '').replace(/\s+/g, ' ').trim();
  const m = /^(.*?)\s*\(\s*([A-Z0-9]+)\s*\)\s*$/.exec(raw);
  let name = m ? m[1] : raw;
  const code = m ? m[2] : '';
  if (/jodhpur/i.test(name)) name = code; // user rule: never mention it
  name = name.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bJn\b/, 'Jn');
  return { name, code };
}

function cell(text, label) {
  // email tables look like: | *PNR No. :* | 5006863404 | *Train No. / Name : * | 14804 / JAT BGKT EXP |
  const re = new RegExp(label + '[^|]*\\|\\s*([^|]*?)\\s*\\|', 'i');
  const m = re.exec(text);
  return m ? m[1].replace(/\*/g, '').trim() : '';
}

function paxStatus(status, coach, seat) {
  const st = String(status || '').toUpperCase().trim();
  if (st.startsWith('CNF') && coach) return { status: 'CNF', coach, seat: String(seat || '') };
  return { status: st || 'WL', coach: coach || '', seat: String(seat || '') };
}

/** Parse the IRCTC "Booking Confirmation on IRCTC" email (plain text body). Returns null if it is not one. */
export function parseEmail(text) {
  const t = String(text || '');
  const pnr = (/PNR No\.?\s*:?\**\s*\|\s*(\d{10})/i.exec(t) || [])[1];
  if (!pnr) return null;
  const train = cell(t, 'Train No\\. / Name');
  const tm = /(\d{4,5})\s*\/\s*(.+)/.exec(train) || [];
  const from = station(cell(t, '\\*From'));
  const to = station(cell(t, '\\*To\\s*:'));
  const board = cell(t, 'Boarding At');
  const depRaw = cell(t, 'Scheduled Departure');
  const arrRaw = cell(t, 'Scheduled Arrival');
  const pax = [];
  const rowRe = /^\|\s*(\d{1,2})\s*\|\s*([^|]+?)\s*\|\s*(\d{1,3})\s*\|\s*(Male|Female|Transgender)\s*\|[^|]*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|/gim;
  let m;
  while ((m = rowRe.exec(t))) {
    pax.push({ n: Number(m[1]), name: m[2].trim(), age: Number(m[3]), gender: m[4][0].toUpperCase(), ...paxStatus(m[5], m[6].trim(), m[7].trim()) });
  }
  return finish({
    pnr,
    trainNo: tm[1] || '',
    trainName: (tm[2] || '').trim(),
    cls: cell(t, '\\*Class'),
    quota: cell(t, '\\*Quota'),
    from,
    to,
    boarding: board,
    journeyDate: isoDate(cell(t, 'Date of Journey')),
    dep: dateTime(depRaw),
    arr: dateTime(arrRaw),
    pax,
  });
}

/**
 * Parse text pulled out of the IRCTC e-ticket PDF (ERS). Works on `pdftotext -layout` output and on the
 * line-joined text the website builds with pdf.js (columns separated by 2+ spaces).
 */
export function parsePdfText(text) {
  const t = String(text || '');
  const pnrM = /^\s*(\d{10})\s+(\d{4,5})\s*\/\s*(.+?)\s{2,}(.+?)\s*$/m.exec(t);
  if (!pnrM) return null;
  const row = /Booked From.*\n\s*(.+?)\s{2,}(.+?)\s{2,}(.+?)\s*$/m.exec(t) || [];
  const dep = /Departure\*?\s*(\d\d:\d\d)\s+(\d\d-\w{3}-\d{4})/.exec(t);
  const arr = /Arrival\*?\s*(\d\d:\d\d)\s+(\d\d-\w{3}-\d{4})/.exec(t);
  const startM = /Start Date\s+(\d\d-\w{3}-\d{4})/.exec(t);
  const pax = [];
  const re = /^\s*(\d{1,2})\.\s+(.+?)\s{2,}(\d{1,3})\s+(MALE|FEMALE|TRANSGENDER)\s+(.+?)\s{2,}(.+?)\s*$/gim;
  let m;
  while ((m = re.exec(t))) {
    const cur = m[6].trim();
    const parts = cur.split('/').map((x) => x.trim());
    let p;
    if (/^CNF/i.test(cur) && parts.length >= 3) p = { status: 'CNF', coach: parts[1], seat: parts[2] };
    else p = { status: (/(RAC|RLWL|PQWL|GNWL|RSWL|WL)\s*\/?\s*(\d+)/i.exec(cur) || ['', cur])[0].replace(/\s*\/\s*/, ' ').trim() || 'WL', coach: '', seat: '' };
    pax.push({ n: Number(m[1]), name: m[2].trim(), age: Number(m[3]), gender: m[4][0].toUpperCase(), ...p });
  }
  const from = station(row[2] || '');
  const to = station(row[3] || '');
  return finish({
    pnr: pnrM[1],
    trainNo: pnrM[2],
    trainName: pnrM[3].trim(),
    cls: pnrM[4].replace(/\s*\(.*/, '').trim(),
    quota: '',
    from,
    to,
    boarding: '',
    // far-off journeys show "Departure* N.A" (timetable not out yet): fall back to the ERS "Start Date"
    journeyDate: dep ? isoDate(dep[2]) : (startM ? isoDate(startM[1]) : ''),
    dep: dep ? `${isoDate(dep[2])} ${dep[1]}` : '',
    arr: arr ? `${isoDate(arr[2])} ${arr[1]}` : '',
    pax,
  });
}

function dateTime(s) {
  const m = /(\d{1,2}-[A-Za-z]{3}-\d{4})\s+(\d\d:\d\d)/.exec(s || '');
  return m ? `${isoDate(m[1])} ${m[2]}` : '';
}

function finish(tk) {
  tk.cls = tk.cls.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\bAc\b/, 'AC');
  if (!tk.journeyDate && tk.dep) tk.journeyDate = tk.dep.slice(0, 10);
  return tk;
}

export function parseAny(text) {
  return parseEmail(text) || parsePdfText(text) || parseIndigo(text)[0] || null;
}

/** Every ticket in a mail/PDF text: IRCTC gives one, an IndiGo itinerary one per flight. */
export function parseAll(text) {
  const t = parseEmail(text) || parsePdfText(text);
  return t ? [t] : parseIndigo(text);
}

// ---------------- IndiGo flights ----------------

const AIRPORTS = {
  SRINAGAR: 'SXR', AHMEDABAD: 'AMD', JAMMU: 'IXJ', BHUJ: 'BHJ', KANDLA: 'IXY', DELHI: 'DEL', 'NEW DELHI': 'DEL', MUMBAI: 'BOM',
  AMRITSAR: 'ATQ', LEH: 'IXL', CHANDIGARH: 'IXC', JAIPUR: 'JAI', UDAIPUR: 'UDR', VADODARA: 'BDQ', RAJKOT: 'HSR', SURAT: 'STV',
  GOA: 'GOI', 'NORTH GOA': 'GOX', BENGALURU: 'BLR', BANGALORE: 'BLR', CHENNAI: 'MAA', KOLKATA: 'CCU', HYDERABAD: 'HYD', KOCHI: 'COK',
  PUNE: 'PNQ', LUCKNOW: 'LKO', VARANASI: 'VNS', DEHRADUN: 'DED', 'PORT BLAIR': 'IXZ', BAGDOGRA: 'IXB', GUWAHATI: 'GAU',
  INDORE: 'IDR', BHOPAL: 'BHO', PATNA: 'PAT', THIRUVANANTHAPURAM: 'TRV', JAMNAGAR: 'JGA', DUBAI: 'DXB', JODHPUR: 'JDH',
};

/** "Mr.KausharGajiya" -> { name: "KAUSHAR GAJIYA", gender: "M" } */
function indigoName(raw) {
  const m = /^(Mr|Mrs|Ms|Miss|Mstr|Master|Dr)\.?\s*(.*)$/i.exec(raw.trim()) || [null, '', raw.trim()];
  const title = m[1].toLowerCase();
  const name = m[2].replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s+/g, ' ').trim().toUpperCase();
  const gender = /^(mrs|ms|miss)$/.test(title) ? 'F' : title ? 'M' : '';
  return { name, gender };
}

/** Parse an IndiGo "Your IndiGo Itinerary - XXXXXX" mail (plain text). One ticket per flight segment. */
export function parseIndigo(text) {
  const t = String(text || '');
  const pnr = (/PNR\/Booking Ref\.?:\s*([A-Z0-9]{5,8})/i.exec(t) || [])[1];
  if (!pnr || !/IndiGo/i.test(t)) return [];
  const phone = ((/Home Phone\s*:\s*(\d+)/i.exec(t) || [])[1] || '').slice(-10);
  const codes = [];
  const cm = /Travel and Baggage Information[\s\S]*?\n\s*([A-Z]{3})\s+([A-Z]{3})\s/g;
  let c;
  while ((c = cm.exec(t))) codes.push([c[1], c[2]]);
  // each passenger block: "IndiGo Passenger - i/ n" ... name ... segment rows
  const blocks = t.split(/IndiGo Passenger\s*-\s*\d+\s*\/\s*\d+/i).slice(1);
  const segs = new Map();
  // tabs or spaces (a copied mail can lose its tabs)
  const segRe = /(\d{2}) (\w{3}) (\d{2})[ \t]+([^\n]+?)[ \t]+(\d{2}:\d{2})[ \t]+(6E[ \t]*\d+)[ \t]*\n?[ \t]*\(\s*([^)]*?)\s*\)[ \t]+(\d{2}:\d{2})[ \t]+([^\n]+?)[ \t]+(\d{2}:\d{2})/g;
  for (const b of blocks) {
    const nm = /\n\s*((?:Mr|Mrs|Ms|Miss|Mstr|Master|Dr)\.[^\t\n]+?)[ \t]*(?:\n|$)/i.exec(b);
    if (!nm) continue;
    const who = indigoName(nm[1]);
    let s;
    segRe.lastIndex = 0;
    while ((s = segRe.exec(b))) {
      const date = `20${s[3]}-${MON[s[2].toUpperCase()] || '01'}-${s[1]}`;
      const flight = s[6].replace(/\s+/g, ' ');
      const key = `${date} ${flight}`;
      if (!segs.has(key)) {
        const cityOf = (x) => x.replace(/\s*\(.*\)\s*/, '').trim();
        const fromName = cityOf(s[4]);
        const toName = cityOf(s[9]);
        const i = segs.size;
        const code = (n, k) => (codes[i] && codes[i][k]) || AIRPORTS[n.toUpperCase()] || n.slice(0, 3).toUpperCase();
        let arrDate = date;
        if (s[10] < s[5]) arrDate = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10);
        segs.set(key, {
          kind: 'flight', pnr, phone, trainNo: flight, trainName: 'IndiGo', cls: 'Economy',
          from: { code: code(fromName, 0), name: station(fromName).name || code(fromName, 0) }, to: { code: code(toName, 1), name: station(toName).name || code(toName, 1) },
          journeyDate: date, dep: `${date} ${s[5]}`, arr: `${arrDate} ${s[10]}`, pax: [],
        });
      }
      const seg = segs.get(key);
      if (!seg.pax.some((p) => p.name === who.name)) {
        seg.pax.push({ n: seg.pax.length + 1, name: who.name, age: 0, gender: who.gender, status: 'Web check-in', coach: '', seat: '' });
      }
    }
  }
  const out = [...segs.values()];
  // more than one flight on one PNR: keep each card apart
  if (out.length > 1) out.forEach((x, i) => { x.docKey = `${pnr}-${i + 1}`; });
  return out;
}

// ---------------- name matching ----------------

const SUFFIX = /(BHAI|BHAAI|BEN|BAHEN|BAI|JI|KUMAR)$/;
const DROP = new Set(['MR', 'MRS', 'MS', 'MISS', 'SHRI', 'SMT', 'MD', 'MOHD', 'BHAI', 'BEN', 'BAI', 'KUMAR', 'KUMARI', 'BHAIYA']);

/** Spelling-tolerant form of one name part (Indian names are spelled many ways). */
function sound(w) {
  let s = w.toUpperCase().replace(/[^A-Z]/g, '');
  if (s.length > 5) s = s.replace(SUFFIX, '');
  s = s
    .replace(/PH/g, 'F')
    .replace(/([BCDGJKPST])H/g, '$1')
    .replace(/W/g, 'V')
    .replace(/Z/g, 'J')
    .replace(/Q/g, 'K')
    .replace(/CK/g, 'K')
    .replace(/EE|IE|EI|Y(?=[^AEIOU]|$)/g, 'I')
    .replace(/OO|OU/g, 'U')
    .replace(/(.)\1+/g, '$1');
  return s;
}

export function nameParts(name) {
  return String(name || '')
    .toUpperCase()
    .replace(/[^A-Z ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !DROP.has(w))
    .map(sound)
    .filter(Boolean);
}

function jaroWinkler(a, b) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const md = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const am = new Array(a.length).fill(false);
  const bm = new Array(b.length).fill(false);
  let m = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - md); j < Math.min(b.length, i + md + 1); j++) {
      if (!bm[j] && a[i] === b[j]) { am[i] = bm[j] = true; m++; break; }
    }
  }
  if (!m) return 0;
  let k = 0, tr = 0;
  for (let i = 0; i < a.length; i++) {
    if (!am[i]) continue;
    while (!bm[k]) k++;
    if (a[i] !== b[k]) tr++;
    k++;
  }
  const j = (m / a.length + m / b.length + (m - tr / 2) / m) / 3;
  let p = 0;
  while (p < 4 && a[p] === b[p]) p++;
  return j + p * 0.1 * (1 - j);
}

/**
 * How alike two names are, 0..1. Word order does not matter ("KUMBHAR JUNED" = "Juned Kumbhar"),
 * an IRCTC name may hold fewer words than the CRM one (and the other way), spellings may differ.
 */
export function nameScore(ticketName, crmName) {
  const a = nameParts(ticketName);
  const b = nameParts(crmName);
  if (!a.length || !b.length) return 0;
  const best = (x, ys) => Math.max(...ys.map((y) => (x === y ? 1 : x.length >= 3 && y.length >= 3 && (x.startsWith(y) || y.startsWith(x)) ? 0.93 : jaroWinkler(x, y))));
  const short = a.length <= b.length ? a : b;
  const long = short === a ? b : a;
  // every word of the shorter name must be found in the longer one
  const scores = short.map((x) => best(x, long));
  // the weakest word decides: "Shaikh Salim" is not "Shaikh Sajid"
  let s = Math.min(scores.reduce((p, c) => p + c, 0) / scores.length, Math.min(...scores));
  // one word matching just one part of a longer name is never enough for an automatic match
  if (short.length === 1 && long.length >= 2) s = Math.min(s, 0.85);
  return Math.max(0, Math.min(1, s));
}

const DAY = 86400000;
const days = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / DAY);

/** True for a train that goes TO Jammu / Katra / Udhampur (the first leg of a Kashmir tour). */
export function onwardLeg(ticket) {
  if (ticket.kind === 'flight') return false;
  const to = ticket.to || {};
  return /^(JAT|SVDK|UHP)$/i.test(to.code || '') || /jammu|katra|udhampur/i.test(to.name || '');
}

/** Bookings whose tour can include a train on this date (onward or return leg). */
export function candidateBookings(ticket, bookings) {
  return bookings.filter((b) => {
    if (!b || !Array.isArray(b.members)) return false;
    if (/cancel/i.test(String(b.bookingStatus || ''))) return false;
    if (!b.tourDate || !ticket.journeyDate) return false;
    const d = days(ticket.journeyDate, b.tourDate);
    // the onward train to Jammu leaves around the tour start; only return legs come a week later
    if (onwardLeg(ticket)) return d >= -2 && d <= 3;
    return d >= -2 && d <= 12;
  });
}

const AUTO_NAME = 0.88; // name score needed for an automatic match
const AUTO_AGE = 1; // years apart allowed for an automatic match

/** Key for "this exact person": same spelling-tolerant name and same ticket age. */
export const paxKey = (name, age) => `${nameParts(name).sort().join(' ')}|${Number(age) || 0}`;

/** True when two names share a real word (surname / given name), e.g. "CHAKI MAHEK" and "CHAKI MOHSIN". */
function shareWord(a, b) {
  const x = nameParts(a).filter((w) => w.length >= 3);
  const y = nameParts(b).filter((w) => w.length >= 3);
  return x.some((w) => y.some((v) => w === v || jaroWinkler(w, v) >= 0.93));
}

const LEAD_NAME = 0.9; // pax name vs booking's own customer name ("Mundra Mohsin Chaki")

/**
 * Match every passenger of a ticket to a CRM booking. One ticket can hold several bookings
 * (2 couples = 4 pax) and one booking can be split over several tickets.
 *
 * CRM member rows are often placeholders (wrong ages, "cha", "sama"), so it works in steps, each
 * one only when the answer is unique:
 *  0. known:     same name + age already sits on a booking in another ticket (or the office confirmed it),
 *  1. member:    member name >= 0.88 and age within 1 year,
 *  2. lead:      full ticket name (2+ words) found in the booking's own customer name; age ignored,
 *  3. family:    an unmatched pax shares a surname/name word with a pax already placed in one
 *                booking on this ticket that still has a free seat,
 *  4. last seat: exactly one booking on this ticket still has free seats, the left-over pax fit in
 *                them, and no left-over pax looks like any other booking.
 * Anything else goes to the office ("Check karo").
 * `known` is a Map paxKey -> bookingId.
 * Returns { matched: [{ booking, pax: [ { ...pax, member, score, how } ] }], review: [ { ...pax, suggestions } ] }.
 */
export function matchTicket(ticket, bookings, known = new Map()) {
  const cands = candidateBookings(ticket, bookings);
  const byId = new Map(cands.map((b) => [b.id, b]));
  const per = ticket.pax.map((p) => {
    const options = [];
    for (const b of cands) {
      const bs = nameScore(p.name, b.customerName);
      // CRM fills unknown ages with 30 (male) / 28 (female): then the age tells us nothing
      const ageUnknown = ticket.kind === 'flight' || b.members.every((m) => [28, 30].includes(Number(m.age)));
      b.members.forEach((mem, idx) => {
        const ns = nameScore(p.name, mem.name);
        const age = Number(mem.age);
        const ageDiff = Number.isFinite(age) && age > 0 ? Math.abs(age - p.age) : 99;
        // the booking's own name helps a weak member name ("karu Raja" booking for "RAJA KARU")
        const score = Math.max(ns, bs * 0.9) - (ageDiff <= AUTO_AGE ? 0 : ageDiff <= 3 ? 0.08 : 0.2);
        options.push({ bookingId: b.id, booking: b, memberIndex: idx, member: mem, nameScore: ns, leadScore: bs, ageDiff, ageUnknown, score });
      });
    }
    options.sort((x, y) => y.score - x.score);
    return { p, options };
  });

  const usedMember = new Set(); // bookingId#memberIndex
  const placed = new Map(); // pax index -> { bookingId, member, score, how }
  const seats = (id) => (byId.get(id)?.members.length || 0) - [...placed.values()].filter((v) => v.bookingId === id).length;
  const freeMember = (id, gender, name) => {
    const b = byId.get(id);
    const free = b.members.map((m, i) => ({ m, i })).filter(({ i }) => !usedMember.has(id + '#' + i));
    const same = free.filter(({ m }) => gender && String(m.gender || '')[0]?.toUpperCase() === gender[0]?.toUpperCase());
    const pool = same.length ? same : free;
    // take the free member whose name is closest, so a guessed pax never takes the row of someone named on this ticket
    if (name) pool.sort((x, y) => nameScore(name, y.m.name) - nameScore(name, x.m.name));
    return pool[0];
  };
  const place = (i, id, how, score, memberIndex) => {
    let mi = memberIndex;
    if (mi === undefined || usedMember.has(id + '#' + mi)) mi = freeMember(id, per[i].p.gender, per[i].p.name)?.i;
    if (mi !== undefined) usedMember.add(id + '#' + mi);
    const mem = mi !== undefined ? byId.get(id).members[mi] : {};
    placed.set(i, { bookingId: id, member: mem, score, how });
  };
  const open = () => per.map((_, i) => i).filter((i) => !placed.has(i));

  // 0. known from another ticket / office confirmation
  for (const i of open()) {
    const id = known.get(paxKey(per[i].p.name, per[i].p.age));
    if (id && byId.has(id) && seats(id) > 0) place(i, id, 'known', 1);
  }

  // 0b. flights carry the customer's own phone (trains carry the office's): that booking takes them
  if (ticket.kind === 'flight' && ticket.phone) {
    const hit = cands.filter((b) => phone10(b.customerPhone) === ticket.phone);
    if (hit.length === 1) for (const i of open()) if (seats(hit[0].id) > 0) place(i, hit[0].id, 'phone', 1);
  }

  // 1. member name + age
  for (const i of open()) {
    const { options } = per[i];
    const sure = options.filter((o) => o.nameScore >= AUTO_NAME && o.ageDiff <= AUTO_AGE && !usedMember.has(o.bookingId + '#' + o.memberIndex));
    if (!sure.length) continue;
    const top = sure[0];
    const rival = sure.find((o) => (o.bookingId !== top.bookingId || o.memberIndex !== top.memberIndex) && o.nameScore >= top.nameScore - 0.03);
    if (rival || seats(top.bookingId) <= 0) continue;
    place(i, top.bookingId, 'member', top.nameScore, top.memberIndex);
  }

  // 1b. part of the member name (IRCTC "KADAR" = CRM "Mandhara Kadar") with the same age (or a booking with only placeholder ages)
  for (const i of open()) {
    const ok = per[i].options.filter((o) => o.nameScore >= 0.85 && (o.ageDiff <= AUTO_AGE || o.ageUnknown) && !usedMember.has(o.bookingId + '#' + o.memberIndex));
    if (ok.length !== 1 || seats(ok[0].bookingId) <= 0) continue;
    place(i, ok[0].bookingId, 'member', ok[0].nameScore, ok[0].memberIndex);
  }

  // 2. full name inside the booking's customer name
  for (const i of open()) {
    const { p } = per[i];
    if (nameParts(p.name).length < 2) continue;
    const scored = cands.map((b) => ({ b, s: nameScore(p.name, b.customerName) })).sort((x, y) => y.s - x.s);
    const top = scored[0];
    if (!top || top.s < LEAD_NAME) continue;
    if (scored.some((x) => x !== top && x.s >= top.s - 0.05)) continue;
    if (seats(top.b.id) <= 0) continue;
    const best = per[i].options.filter((o) => o.bookingId === top.b.id).sort((x, y) => y.nameScore - x.nameScore)[0];
    place(i, top.b.id, 'lead', top.s, best && best.nameScore >= 0.8 ? best.memberIndex : undefined);
  }

  // 3 + 4 repeat until nothing changes
  for (let changed = true; changed; ) {
    changed = false;
    const onTicket = [...new Set([...placed.values()].map((v) => v.bookingId))].filter((id) => seats(id) > 0);
    // 3. family word with a pax already placed in a booking on this ticket
    for (const i of open()) {
      const hits = onTicket.filter((id) =>
        [...placed.entries()].some(([j, v]) => v.bookingId === id && shareWord(per[i].p.name, per[j].p.name)) ||
        shareWord(per[i].p.name, byId.get(id).customerName));
      if (hits.length === 1 && seats(hits[0]) > 0) { place(i, hits[0], 'family', 0.9); changed = true; }
    }
    // 3b. a free member of a booking on this ticket with a shared name word and about the same age
    for (const i of open()) {
      const { p } = per[i];
      const hits = per[i].options.filter((o) => onTicket.includes(o.bookingId) && seats(o.bookingId) > 0 &&
        !usedMember.has(o.bookingId + '#' + o.memberIndex) && o.ageDiff <= 2 && shareWord(p.name, o.member.name));
      if (hits.length === 1) { place(i, hits[0].bookingId, 'family', 0.85, hits[0].memberIndex); changed = true; }
    }
    // 4. the only booking with free seats on this ticket takes the rest
    const left = open();
    const withSeats = [...new Set([...placed.values()].map((v) => v.bookingId))].filter((id) => seats(id) > 0);
    if (left.length && withSeats.length === 1 && left.length <= seats(withSeats[0])) {
      const id = withSeats[0];
      // nobody left over may look like a different booking (that booking just has no anchor here)
      const elsewhere = left.some((i) => per[i].options.some((o) => o.bookingId !== id && ((o.nameScore >= 0.85 && (o.ageDiff <= 3 || o.ageUnknown)) || o.leadScore >= 0.88)));
      if (!elsewhere) { for (const i of left) place(i, id, 'last seat', 0.8); changed = true; }
    }
  }

  const groups = new Map();
  const review = [];
  per.forEach(({ p, options }, i) => {
    const o = placed.get(i);
    if (o) {
      if (!groups.has(o.bookingId)) groups.set(o.bookingId, { booking: byId.get(o.bookingId), pax: [] });
      groups.get(o.bookingId).pax.push({ ...p, member: o.member?.name || '', memberAge: o.member?.age ?? '', score: Number(Number(o.score).toFixed(2)), how: o.how });
    } else {
      const seen = new Set();
      const suggestions = [];
      for (const s of options) {
        if (seen.has(s.bookingId) || s.score < 0.55) continue;
        seen.add(s.bookingId);
        suggestions.push({
          bookingId: s.bookingId,
          bookingNumber: s.booking.bookingNumber || '',
          customerName: s.booking.customerName || '',
          tourDate: s.booking.tourDate || '',
          member: s.member.name || '',
          memberAge: String(s.member.age ?? ''),
          score: Number(s.score.toFixed(2)),
        });
        if (suggestions.length >= 3) break;
      }
      review.push({ ...p, suggestions });
    }
  });
  return { matched: [...groups.values()], review };
}

function phone10(p) { return String(p || '').replace(/[^0-9]/g, '').slice(-10); }

/** Common ticket fields stored on every appTickets doc made from one IRCTC ticket. */
export function ticketFields(ticket, source) {
  return {
    type: ticket.kind === 'flight' ? 'flight' : 'train',
    auto: true,
    source,
    pnr: ticket.pnr,
    trainNo: ticket.trainNo,
    trainName: ticket.trainName,
    cls: ticket.cls,
    fromName: ticket.from.name,
    fromCode: ticket.from.code,
    toName: ticket.to.name,
    toCode: ticket.to.code,
    dep: ticket.dep,
    arr: ticket.arr,
    travelDate: ticket.journeyDate,
    title: `${ticket.from.code || ticket.from.name} → ${ticket.to.code || ticket.to.name} · ${ticket.trainNo}`,
    url: '',
  };
}

const cleanPax = (p) => ({ name: titleCase(p.name), age: p.age, gender: p.gender, status: p.status, coach: p.coach, seat: p.seat });

export function titleCase(s) {
  return String(s || '').toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

/** Firestore docs (id -> plain fields) for one ticket. Review doc has no phone, so customers never see it. */
export function ticketDocs(ticket, result, source) {
  const base = ticketFields(ticket, source);
  const docs = {};
  for (const g of result.matched) {
    const b = g.booking;
    docs[`${ticket.kind === 'flight' ? 'flight' : 'irctc'}-${ticket.docKey || ticket.pnr}-${b.id}`] = {
      ...base,
      status: 'ok',
      phone: phone10(b.customerPhone),
      name: b.customerName || '',
      bookingId: b.id,
      bookingNumber: b.bookingNumber || '',
      tourDate: b.tourDate || '',
      passengers: g.pax.map((p) => ({ ...cleanPax(p), member: p.member })),
    };
  }
  if (result.review.length) {
    docs[`${ticket.kind === 'flight' ? 'flight' : 'irctc'}-${ticket.docKey || ticket.pnr}-review`] = {
      ...base,
      status: 'review',
      phone: '',
      name: '',
      passengers: result.review.map((p) => ({ ...cleanPax(p), suggestions: p.suggestions })),
    };
  }
  return docs;
}
