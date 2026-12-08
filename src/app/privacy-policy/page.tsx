const UPDATED = '8 December 2026';

const sections: { h: string; p: string[] }[] = [
  {
    h: 'Who we are',
    p: [
      'Sanzari Tourism is a tour and travel company in Bhuj, Kutch, Gujarat, India. This policy covers our website sanzaritourism.com and our Android app "Sanzari Tourism" (package com.sanzaritourism.app).',
    ],
  },
  {
    h: 'What we collect',
    p: [
      'Details you type in: your name, mobile number, city, travel dates, number of travellers and messages, when you send an enquiry, book a tour, cab, bus, hotel or train ticket, or open My Trip.',
      'My Trip: we look up your booking with your mobile number so we can show your tour plan, hotels and tickets.',
      'Location: only if you allow it, in the one way cab feature, to show your pickup point to the driver, and for drivers to share their live location with booked passengers while a trip is running. Location is not collected in the background.',
      'Cab drivers who register: name, mobile number, city, vehicle details, a profile photo and the documents they upload for verification.',
      'Photos you choose to upload (for example driver documents). The app does not read your gallery or camera on its own.',
      'We do not collect contacts, SMS, call logs or advertising IDs, and there are no ads in the app.',
    ],
  },
  {
    h: 'How we use it',
    p: [
      'To answer your enquiry, confirm and manage your booking, send your tickets and trip details, connect cab passengers with drivers, and contact you on call or WhatsApp about your trip.',
      'We do not sell your data and we do not use it for advertising.',
    ],
  },
  {
    h: 'Where it is stored and who sees it',
    p: [
      'Data is stored in Google Firebase (Cloud Firestore), sent over an encrypted connection (HTTPS).',
      'Only the Sanzari Tourism team sees your booking details. For a cab booking, your name, seats and pickup point are shared with that driver, and the driver\'s name, vehicle and live location are shared with you.',
      'When you choose WhatsApp or a phone call, that app handles the message under its own privacy policy.',
    ],
  },
  {
    h: 'How long we keep it',
    p: [
      'Booking and enquiry records are kept as long as needed for the trip and for our accounts. Ticket PDF files are deleted about 3 months after the trip ends.',
    ],
  },
  {
    h: 'Your choices and deleting your data',
    p: [
      'You can ask us to see, correct or delete your data, including a cab driver account, at any time. See sanzaritourism.com/delete-account, or message us on WhatsApp at +91 63551 35992. We reply within 7 working days.',
      'You can turn off location permission at any time in your phone settings.',
    ],
  },
  {
    h: 'Children',
    p: ['The app is meant for adults planning travel. We do not knowingly collect data from children under 13; children travel on a booking made by an adult.'],
  },
  {
    h: 'Contact',
    p: ['Sanzari Tourism, Bhuj, Kutch, Gujarat, India. Phone / WhatsApp: +91 63551 35992.'],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-white text-[#1d2420]">
      <div className="mx-auto max-w-2xl px-5 py-12">
        <p className="text-sm font-semibold text-[#0B7A3E]">Sanzari Tourism</p>
        <h1 className="mt-1 text-3xl font-bold">Privacy Policy</h1>
        <p className="mt-2 text-sm text-gray-500">Last updated: {UPDATED}</p>
        {sections.map((s) => (
          <section key={s.h} className="mt-8">
            <h2 className="text-lg font-semibold">{s.h}</h2>
            {s.p.map((t) => (
              <p key={t} className="mt-2 leading-relaxed text-gray-700">{t}</p>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
