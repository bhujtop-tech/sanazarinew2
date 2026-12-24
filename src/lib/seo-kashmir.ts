// Google data for the Kashmir group tour page. Facts match the page and public/app-content.json.
import content from '../../public/app-content.json';
import { SITE_URL, breadcrumbLd } from './seo';

const PAGE = `${SITE_URL}/kashmirgrouptour/`;
const toNumber = (s: string) => Number(String(s).replace(/[^0-9]/g, ''));

export const KASHMIR_FAQ: { q: string; a: string }[] = [
  { q: 'Where does the Kashmir group tour start?', a: 'From Bhuj. The group goes by AC sleeper bus, then by Sleeper or 3AC train through Rajasthan and Punjab to Jammu. Our office is at 210 Laxmi Chambers, New Station Road, Bhuj.' },
  { q: 'What is the difference between ₹14,000 and ₹16,000?', a: 'Only the train class. ₹14,000 is sleeper class and ₹16,000 is 3AC. Hotels, meals and the private car in Kashmir are the same.' },
  { q: 'Can couples get their own room?', a: 'Yes. A private couple room costs ₹4,000 extra per couple. Otherwise rooms are deluxe 4 bed rooms shared within the group.' },
  { q: 'What do children pay?', a: 'Children up to 4 years travel free. From 5 to 11 years the ticket is 82% of the price, and from 12 years it is the full price.' },
  { q: 'Which meals are included?', a: 'Breakfast and dinner every day during the stay in Kashmir and Jammu. Lunch and snacks on the way are not included.' },
  { q: 'What costs extra once we are in Kashmir?', a: 'Shikara, gondola, horse ride, union cab, garden entry, shopping and personal expenses. These are paid on the spot, so you only pay for what you choose to do.' },
  { q: 'Which places do we see?', a: 'Srinagar city, Dal Lake, Shankaracharya Temple, Shalimar Garden, Mughal Garden, Nishat Bagh, Hazratbal, the Sindh river at Ganderbal, Sonamarg Glacier, Gulmarg, Apple Valley, Kesar Valley, the bat factory, Pahalgam and Aishmuqam.' },
  { q: 'How do I book a seat?', a: 'Message us on WhatsApp at 63551 35992 or call 78746 35992 with your date and number of people. We confirm seats on WhatsApp.' },
];

export function kashmirTourLd(now = new Date()) {
  const upcoming = (content.departures as string[]).filter((d) => new Date(d + 'T00:00:00+05:30') > now);
  const validThrough = upcoming.length ? upcoming[upcoming.length - 1] : undefined;
  const offers = (content.plans as { name: string; price: string; note: string }[]).map((p) => ({
    '@type': 'Offer',
    name: `Kashmir Group Tour, ${p.name}`,
    description: p.note,
    price: toNumber(p.price),
    priceCurrency: 'INR',
    availability: upcoming.length ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
    url: PAGE,
    ...(validThrough ? { validThrough } : {}),
    seller: { '@id': `${SITE_URL}/#organization` },
  }));

  const trip = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    '@id': `${PAGE}#trip`,
    name: 'Kashmir Group Tour from Bhuj (9 days)',
    description:
      '9 day Kashmir group tour from Bhuj, Kutch: AC sleeper bus and train to Jammu, 3 nights Srinagar, 1 night Pahalgam, 1 night Jammu, 2 star hotels, breakfast and dinner every day, private car for 6 days and 15 places including Gulmarg, Sonamarg and Pahalgam.',
    url: PAGE,
    image: [`${SITE_URL}/images/hero/kashmir-winter.jpg`, `${SITE_URL}/images/hero/dal-lake.jpg`, `${SITE_URL}/images/hero/sonamarg.jpg`, `${SITE_URL}/images/hero/pahalgam.jpg`],
    touristType: ['Families', 'Groups', 'Couples'],
    provider: { '@id': `${SITE_URL}/#organization` },
    offers,
    itinerary: {
      '@type': 'ItemList',
      numberOfItems: content.days.length,
      itemListElement: (content.days as { place: string; desc: string }[]).map((d, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: `Day ${i + 1}: ${d.place}`,
      })),
    },
    ...(upcoming.length
      ? { subjectOf: { '@type': 'ItemList', name: 'Upcoming departures', itemListElement: upcoming.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: d })) } }
      : {}),
  };

  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: KASHMIR_FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  const crumbs = breadcrumbLd([
    { name: 'Home', path: '/' },
    { name: 'Kashmir Group Tour', path: '/kashmirgrouptour/' },
  ]);

  return [trip, faq, crumbs];
}
