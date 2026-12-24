// Builds public/site-texts.json: every website text and photo the app's admin panel can change.
// Run after editing texts on the Kashmir page or the list below: node scripts/site-texts.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const heroPhotos = [...read('src/components/hero-section.tsx').matchAll(/imageUrl: '([^']+)'/g)].map((m) => m[1]);

const T = (k, label, en, extra = {}) => ({ k, label, en, ...extra });
const IMG = (k, label, en) => ({ k, label, en, type: 'image' });

const sections = [
  {
    id: 'prices',
    title: 'Prices (website par har jagah)',
    items: [
      T('price.sleeper', 'Kashmir tour price, sleeper train', '₹14,000'),
      T('price.3ac', 'Kashmir tour price, 3AC train', '₹16,000'),
    ],
  },
  {
    id: 'home-hero',
    title: 'Home page: sabse upar',
    items: [
      IMG('home.hero.image', 'Bada photo', 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Sonmarg_rishav7336.jpg/1280px-Sonmarg_rishav7336.jpg'),
      T('home.hero.greet', 'Upar chhoti line', 'કેમ છો! 👋'),
      T('home.hero.title', 'Bada title (khali chhodo to purana title rahega)', ''),
      T('home.hero.sub', 'Title ke niche line', 'Group and family tours from Bhuj, Kutch, run by our own team since 1990.', { long: true }),
      T('home.hero.cta', 'White button', 'See Kashmir 2026'),
      T('home.nav.whatsapp', 'Menu ka WhatsApp button (computer par)', 'WhatsApp us'),
    ],
  },
  {
    id: 'home-next',
    title: 'Home page: next group card',
    items: [
      IMG('home.next.image', 'Card ka photo', heroPhotos[1] || ''),
      T('home.next.title', 'Card title', 'Kashmir Winter Tour 2026'),
      T('home.next.gu', 'Gujarati line', 'ભુજથી કાશ્મીર • 9 દિવસ'),
      T('home.next.per', 'Price ke baad', 'per person'),
    ],
  },
  {
    id: 'home-kashmir',
    title: 'Home page: Kashmir tour section',
    items: [
      IMG('home.kw.image', 'Bada photo', '/images/kashmir-winter-postcard.jpg'),
      T('home.kw.kicker', 'Upar chhoti line', 'Group tour from Bhuj · 2026'),
      T('home.kw.title', 'Title', 'Kashmir Winter Tour'),
      T('home.kw.gu', 'Gujarati line', 'ભુજથી કાશ્મીર • 9 દિવસ • 15 જગ્યા'),
      T('home.kw.book', 'Book card title', 'Book your seat'),
      T('home.kw.bookSub', 'Book card line', 'We send the day by day plan on WhatsApp.'),
    ],
  },
  {
    id: 'home-tagline',
    title: 'Home page: bada tagline',
    items: [
      T('home.tagline', 'Scroll par chamakne wali line', 'One team from Bhuj plans your trip, books every hotel and stays one phone call away until your family is home.', { long: true }),
    ],
  },
  {
    id: 'home-packages',
    title: 'Home page: tour packages',
    items: [
      T('home.packages.title', 'Heading', 'Tour packages'),
      T('home.packages.sub', 'Heading ke niche', 'Tap a trip for the full plan, inclusions and price.'),
      T('home.packages.ask', 'Niche ka sawal', 'Want different dates or a private trip?'),
      T('home.packages.askLink', 'Niche ka link', 'Ask us for a custom plan'),
    ],
  },
  {
    id: 'home-groups',
    title: 'Home page: group dates',
    items: [
      T('home.groups.title', 'Heading', 'Join a group'),
      T('home.groups.sub', 'Heading ke niche', 'Seats fill up. Request to join and we will call you back.'),
    ],
  },
  {
    id: 'home-reels',
    title: 'Home page: Instagram reels',
    items: [
      T('home.reels.title', 'Heading', 'Our Kashmir reels'),
      T('home.reels.sub', 'Heading ke niche', 'Straight from our tours, on Instagram @sanzaritourism.'),
      T('home.reels.follow', 'Button', 'Follow on Instagram'),
    ],
  },
  {
    id: 'home-app',
    title: 'Home page: app ka link',
    items: [
      T('home.app.title', 'Heading', 'Get the Sanzari app'),
      T('home.app.sub', 'Heading ke niche', 'Your train tickets, day by day plan and tour updates on your phone.'),
      T('home.app.android', 'Android button', 'Android app'),
      T('home.app.iphone', 'iPhone button', 'iPhone: open My Trip'),
    ],
  },
  {
    id: 'home-about',
    title: 'Home page: about aur office',
    items: [
      T('home.about.title', 'Heading', 'Families from Kutch have travelled with us since 1990.', { long: true }),
      T('home.about.text', 'Paragraph', 'We plan the trip and book the hotels ourselves. When something changes on the road, you call us, not a call centre.', { long: true }),
      T('home.about.visit', 'Office card title', 'Visit our office in Bhuj'),
      T('site.address', 'Office address (website par har jagah)', 'Office 210, Laxmi Chambers, New Station Road, Bhuj, Kutch', { long: true }),
      ...heroPhotos.map((u, i) => IMG(`home.about.photo${i + 1}`, `Group photo ${i + 1}`, u)),
    ],
  },
  {
    id: 'home-footer',
    title: 'Home page: footer',
    items: [
      T('home.footer.title', 'Bada sawal', 'Where do you want to go next?'),
      T('home.footer.whatsapp', 'WhatsApp button', 'Plan a trip on WhatsApp'),
      T('home.footer.line', 'Sabse niche right side', 'Tours from Bhuj, Kutch, Gujarat'),
    ],
  },
];

// Kashmir page: every { en, gu } pair, grouped by the section comments in the file.
const landing = read('src/components/kashmir-group-tour/landing.tsx');
const slides = (landing.match(/const HERO_SLIDES = \[([^\]]+)\]/) || [, ''])[1].match(/'[^']+'/g) || [];
const kgt = [
  {
    id: 'kgt-photos',
    title: 'Kashmir page: upar ke photos aur line',
    items: [
      ...slides.map((s, i) => IMG(`kgt.slide${i + 1}`, `Slide photo ${i + 1}`, s.slice(1, -1))),
      T('kgt.hero.gu', 'Title ke niche Gujarati line', 'ભુજથી કાશ્મીર • 9 દિવસ • 15 જગ્યા'),
    ],
  },
];
const seen = new Set();
const un = (s) => s.replace(/\\'/g, "'").replace(/\\n/g, '\n');
let cur = null;
for (const line of landing.split('\n')) {
  const h = line.match(/^\/\* -+ (.+?) -+ \*\/$/);
  if (h) {
    cur = { id: 'kgt-' + h[1].toLowerCase().replace(/[^a-z]+/g, '-'), title: 'Kashmir page: ' + (h[1] === 'Shared helpers' ? 'buttons aur common texts' : h[1]), items: [], start: landing.indexOf(line) };
    kgt.push(cur);
  }
}
kgt.slice(1).forEach((sec, i, arr) => {
  const body = landing.slice(sec.start, arr[i + 1] ? arr[i + 1].start : undefined);
  const re = /\{\s*en:\s*'((?:[^'\\]|\\.)*)',\s*gu:\s*'((?:[^'\\]|\\.)*)'\s*\}/g;
  for (const m of body.matchAll(re)) {
    const en = un(m[1]);
    if (seen.has(en)) continue;
    seen.add(en);
    sec.items.push({ k: 'kgt:' + en, label: en.length > 48 ? en.slice(0, 45) + '…' : en, en, gu: un(m[2]), ...(en.length > 60 ? { long: true } : {}) });
  }
  delete sec.start;
});

const out = { version: 1, sections: [...sections, ...kgt.filter((s) => s.items.length)].map(({ start, ...s }) => s) };
fs.writeFileSync(path.join(root, 'public/site-texts.json'), JSON.stringify(out, null, 1) + '\n');
console.log(out.sections.map((s) => `${s.title}: ${s.items.length}`).join('\n'));
