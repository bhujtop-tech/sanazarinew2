// Sample booking used by the /trip-demo page. Every name, PNR, seat and time here is made up
// to show what a customer would see after booking. Real bookings would come from the admin panel.

import { ROUTE, PHONES } from '@/components/kashmir-winter-tour';

export type Kind = 'report' | 'bus' | 'train' | 'van' | 'hotel' | 'food' | 'sight' | 'snow' | 'boat' | 'home';

export type Step = {
  time: string; // 24h "HH:MM"
  title: string;
  detail?: string;
  kind: Kind;
  where?: string; // used for a Google Maps link
  ticket?: string; // id of a ticket below
};

export type Day = {
  n: number;
  date: string; // ISO
  title: string;
  stay: string;
  image: string;
  steps: Step[];
};

export type Traveller = { name: string; age: number; gender: 'M' | 'F'; seatOut: string; seatBack: string; busSeat: string };

export type Ticket = {
  id: string;
  mode: 'bus' | 'train';
  label: string;
  number: string;
  name: string;
  pnr?: string;
  cls: string;
  from: { code: string; name: string; date: string; time: string };
  to: { code: string; name: string; date: string; time: string };
  coach?: string;
  seats: 'seatOut' | 'seatBack' | 'busSeat';
  note: string;
};

export const BOOKING = {
  id: 'SZ-KGT-1215-0418',
  tour: 'Kashmir Group Tour',
  sub: 'Winter 2026, from Bhuj',
  start: '2026-12-15',
  end: '2026-12-23',
  plan: '3AC train',
  lead: 'Rameshbhai Patel',
  phone: '+91 98250 •••21',
  city: 'Bhuj, Kutch',
  bookedOn: '2026-11-18',
  total: 63996,
  paid: 40000,
  dueBy: '2026-12-10',
  manager: { name: 'Rizwan', role: 'Your trip leader', phone: PHONES[1] },
  office: PHONES[0],
  hero: '/images/hero/dal-lake.jpg',
};

export const TRAVELLERS: Traveller[] = [
  { name: 'Rameshbhai Patel', age: 52, gender: 'M', seatOut: 'B2 · 33 Lower', seatBack: 'B4 · 17 Lower', busSeat: 'L5' },
  { name: 'Hetalben Patel', age: 48, gender: 'F', seatOut: 'B2 · 36 Lower', seatBack: 'B4 · 20 Lower', busSeat: 'L6' },
  { name: 'Kunal Patel', age: 24, gender: 'M', seatOut: 'B2 · 35 Upper', seatBack: 'B4 · 19 Upper', busSeat: 'U5' },
  { name: 'Riya Patel', age: 21, gender: 'F', seatOut: 'B2 · 34 Middle', seatBack: 'B4 · 18 Middle', busSeat: 'U6' },
];

export const TICKETS: Ticket[] = [
  {
    id: 'bus-out',
    mode: 'bus',
    label: 'Bus · Going',
    number: 'GJ 12 BX 4521',
    name: 'Sanzari AC Sleeper',
    cls: 'AC Sleeper',
    from: { code: 'BHUJ', name: 'Sanzari office, Bhuj', date: '2026-12-15', time: '18:00' },
    to: { code: 'ABR', name: 'Abu Road station', date: '2026-12-16', time: '05:30' },
    seats: 'busSeat',
    note: 'Report 30 min early at 210 Laxmi Chambers, New Station Road.',
  },
  {
    id: 'train-out',
    mode: 'train',
    label: 'Train · Going',
    number: '19223',
    name: 'Jammu Tawi Express',
    pnr: '8423519067',
    cls: '3A · Third AC',
    from: { code: 'ABR', name: 'Abu Road', date: '2026-12-16', time: '07:45' },
    to: { code: 'JAT', name: 'Jammu Tawi', date: '2026-12-17', time: '09:15' },
    coach: 'B2',
    seats: 'seatOut',
    note: 'All 4 seats confirmed. Keep one photo ID per person ready for the TTE.',
  },
  {
    id: 'train-back',
    mode: 'train',
    label: 'Train · Return',
    number: '19224',
    name: 'Sabarmati Express',
    pnr: '2451687390',
    cls: '3A · Third AC',
    from: { code: 'JAT', name: 'Jammu Tawi', date: '2026-12-22', time: '08:40' },
    to: { code: 'ABR', name: 'Abu Road', date: '2026-12-23', time: '10:20' },
    coach: 'B4',
    seats: 'seatBack',
    note: 'Our team drops you at the station by 7:30 AM.',
  },
  {
    id: 'bus-back',
    mode: 'bus',
    label: 'Bus · Return',
    number: 'GJ 12 BX 4521',
    name: 'Sanzari AC Sleeper',
    cls: 'AC Sleeper',
    from: { code: 'ABR', name: 'Abu Road station', date: '2026-12-23', time: '11:30' },
    to: { code: 'BHUJ', name: 'Sanzari office, Bhuj', date: '2026-12-23', time: '21:30' },
    seats: 'busSeat',
    note: 'Same bus and seats as the way out.',
  },
];

export const STAYS = [
  { place: 'Srinagar', name: 'Hotel Snow Valley (sample)', nights: '17 and 18 Dec', room: '1 deluxe 4 bed room', image: ROUTE[1].image },
  { place: 'Dal Lake', name: 'Deluxe houseboat (sample)', nights: '19 Dec', room: '2 rooms on the boat', image: '/images/hero/dal-lake.jpg' },
  { place: 'Pahalgam', name: 'Hotel Pine View (sample)', nights: '20 Dec', room: '1 deluxe 4 bed room', image: '/images/hero/pahalgam.jpg' },
  { place: 'Jammu', name: 'Hotel City Inn (sample)', nights: '21 Dec', room: '1 deluxe 4 bed room', image: ROUTE[8].image },
];

export const DAYS: Day[] = [
  {
    n: 1,
    date: '2026-12-15',
    title: 'Bhuj to Abu Road',
    stay: 'Night in AC sleeper bus',
    image: ROUTE[0].image,
    steps: [
      { time: '17:30', kind: 'report', title: 'Report at Sanzari office', detail: 'Name call, bags loaded, group photo.', where: 'Laxmi Chambers, New Station Road, Bhuj' },
      { time: '18:00', kind: 'bus', title: 'Bus leaves Bhuj', detail: 'AC sleeper bus. Seats L5, L6, U5, U6.', ticket: 'bus-out' },
      { time: '21:00', kind: 'food', title: 'Dinner stop on the highway', detail: 'Pay at the hotel. About 40 minutes.' },
    ],
  },
  {
    n: 2,
    date: '2026-12-16',
    title: 'On the train to Jammu',
    stay: 'Night on the train (3AC)',
    image: ROUTE[0].image,
    steps: [
      { time: '05:30', kind: 'report', title: 'Reach Abu Road station', detail: 'Fresh up and tea. Our team stays with you.', where: 'Abu Road railway station' },
      { time: '07:45', kind: 'train', title: 'Train 19223 leaves', detail: 'Coach B2. Platform shown on the board 30 min before.', ticket: 'train-out' },
      { time: '13:00', kind: 'food', title: 'Lunch on the train', detail: 'Home food or pantry car.' },
    ],
  },
  {
    n: 3,
    date: '2026-12-17',
    title: 'Jammu to Srinagar',
    stay: 'Hotel in Srinagar',
    image: ROUTE[1].image,
    steps: [
      { time: '09:15', kind: 'train', title: 'Reach Jammu Tawi', detail: 'Meet the driver outside gate 1.', where: 'Jammu Tawi railway station' },
      { time: '10:00', kind: 'van', title: 'Tempo traveller to Srinagar', detail: 'About 8 hours through Banihal tunnel.' },
      { time: '13:30', kind: 'food', title: 'Lunch stop at Ramban', detail: 'Pay at the dhaba.' },
      { time: '19:00', kind: 'hotel', title: 'Hotel check-in, Srinagar', where: 'Srinagar' },
      { time: '21:00', kind: 'food', title: 'Dinner at the hotel', detail: 'Included.' },
    ],
  },
  {
    n: 4,
    date: '2026-12-18',
    title: 'Gulmarg snow day',
    stay: 'Hotel in Srinagar',
    image: '/images/hero/kashmir-winter.jpg',
    steps: [
      { time: '07:30', kind: 'food', title: 'Breakfast at the hotel', detail: 'Included.' },
      { time: '08:30', kind: 'van', title: 'Drive to Gulmarg', detail: 'About 2 hours. Wear your warm jacket and shoes.' },
      { time: '11:00', kind: 'snow', title: 'Snow time in Gulmarg', detail: 'Gondola and sledge on your own cost.', where: 'Gulmarg' },
      { time: '17:30', kind: 'hotel', title: 'Back to the hotel' },
      { time: '20:30', kind: 'food', title: 'Dinner at the hotel', detail: 'Included.' },
    ],
  },
  {
    n: 5,
    date: '2026-12-19',
    title: 'Sonamarg and Dal Lake',
    stay: 'Deluxe houseboat, Dal Lake',
    image: '/images/hero/sonamarg.jpg',
    steps: [
      { time: '07:30', kind: 'food', title: 'Breakfast and check-out', detail: 'Included.' },
      { time: '08:30', kind: 'van', title: 'Drive to Sonamarg', detail: 'Stop at Ganderbal by the Sindh river.' },
      { time: '10:30', kind: 'snow', title: 'Sonamarg glacier', where: 'Sonamarg' },
      { time: '16:00', kind: 'sight', title: 'Shalimar and Nishat gardens', where: 'Nishat Bagh Srinagar' },
      { time: '18:00', kind: 'boat', title: 'Houseboat check-in', detail: 'Shikara ride to the boat.', where: 'Dal Lake Srinagar' },
      { time: '20:30', kind: 'food', title: 'Dinner on the houseboat', detail: 'Included.' },
    ],
  },
  {
    n: 6,
    date: '2026-12-20',
    title: 'Saffron fields to Pahalgam',
    stay: 'Hotel in Pahalgam',
    image: ROUTE[6].image,
    steps: [
      { time: '07:30', kind: 'food', title: 'Breakfast on the houseboat', detail: 'Included.' },
      { time: '09:00', kind: 'sight', title: 'Shankaracharya Temple, Hazratbal', where: 'Shankaracharya Temple Srinagar' },
      { time: '13:00', kind: 'sight', title: 'Kesar valley, apple valley, bat factory', where: 'Pampore' },
      { time: '17:30', kind: 'hotel', title: 'Hotel check-in, Pahalgam', where: 'Pahalgam' },
      { time: '20:30', kind: 'food', title: 'Dinner at the hotel', detail: 'Included.' },
    ],
  },
  {
    n: 7,
    date: '2026-12-21',
    title: 'Pahalgam to Jammu',
    stay: 'Hotel in Jammu',
    image: '/images/hero/pahalgam.jpg',
    steps: [
      { time: '07:30', kind: 'food', title: 'Breakfast at the hotel', detail: 'Included.' },
      { time: '08:30', kind: 'sight', title: 'Betaab valley and Aishmuqam', where: 'Betaab Valley' },
      { time: '12:00', kind: 'van', title: 'Drive to Jammu', detail: 'About 8 hours.' },
      { time: '20:30', kind: 'hotel', title: 'Hotel check-in, Jammu', detail: 'Dinner included.', where: 'Jammu' },
    ],
  },
  {
    n: 8,
    date: '2026-12-22',
    title: 'Train home',
    stay: 'Night on the train (3AC)',
    image: ROUTE[8].image,
    steps: [
      { time: '06:45', kind: 'food', title: 'Early breakfast and check-out', detail: 'Included.' },
      { time: '07:30', kind: 'report', title: 'Reach Jammu Tawi station', where: 'Jammu Tawi railway station' },
      { time: '08:40', kind: 'train', title: 'Train 19224 leaves', detail: 'Coach B4.', ticket: 'train-back' },
    ],
  },
  {
    n: 9,
    date: '2026-12-23',
    title: 'Back to Bhuj',
    stay: 'Home',
    image: ROUTE[0].image,
    steps: [
      { time: '10:20', kind: 'train', title: 'Reach Abu Road', detail: 'Bus waits outside the station.', where: 'Abu Road railway station' },
      { time: '11:30', kind: 'bus', title: 'Bus leaves for Bhuj', ticket: 'bus-back' },
      { time: '21:30', kind: 'home', title: 'Reach Bhuj', detail: 'Drop at Sanzari office. Welcome home!', where: 'Laxmi Chambers, New Station Road, Bhuj' },
    ],
  },
];
