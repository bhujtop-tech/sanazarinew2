// One place for the facts Google reads about Sanzari Tourism.
export const SITE_URL = 'https://www.sanzaritourism.com';
export const SITE_NAME = 'Sanzari Tourism';
export const PHONE = '+91-63551-35992';
export const PHONE_2 = '+91-78746-35992';
export const INSTAGRAM_URL = 'https://www.instagram.com/sanzaritourism/';
// The verified Google Business Profile ("Sanzari Tourism - Bhuj"). The cid never changes.
export const GOOGLE_BUSINESS_URL = 'https://www.google.com/maps?cid=5718917710454080771';
// Swap for the Play Store link once the app is public there.
export const APP_ANDROID_URL = '/downloads/sanzari-tourism.apk';
/** "Get the app" options on the /app page. */
export const APP_PAGE_URL = '/app/#get-app';
// Play Store testing: join the group, become a tester, then the store page opens.
export const APP_TESTER_GROUP_URL = 'https://groups.google.com/g/sanzari-app-testers';
export const APP_TESTER_JOIN_URL = 'https://play.google.com/apps/testing/com.sanzaritourism.app';
export const APP_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.sanzaritourism.app';
export const LOGO = `${SITE_URL}/images/sanzari-logo.png`;
export const DEFAULT_OG = `${SITE_URL}/images/hero/kashmir-winter.jpg`;

export const ADDRESS = {
  '@type': 'PostalAddress',
  streetAddress: 'Office 210, Laxmi Chambers, New Station Road',
  addressLocality: 'Bhuj',
  addressRegion: 'Gujarat',
  postalCode: '370001',
  addressCountry: 'IN',
};

export const organizationLd = {
  '@context': 'https://schema.org',
  '@type': 'TravelAgency',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  alternateName: ['Sanzari Tours', 'Sanjari Tourism', 'Sanzari Tourism Bhuj'],
  url: SITE_URL,
  logo: LOGO,
  image: DEFAULT_OG,
  description:
    'Family run tour operator from Bhuj, Kutch, running group and family tours since 1990. Kashmir group tour from Bhuj, private Kashmir packages, Ladakh and more.',
  foundingDate: '1990',
  telephone: PHONE,
  email: 'info@sanzaritourism.com',
  address: ADDRESS,
  areaServed: ['Kutch', 'Gujarat', 'India'],
  priceRange: '₹₹',
  hasMap: GOOGLE_BUSINESS_URL,
  sameAs: [GOOGLE_BUSINESS_URL, INSTAGRAM_URL, 'https://www.youtube.com/@RizwanKhalifavlog'],
  contactPoint: [
    { '@type': 'ContactPoint', telephone: PHONE, contactType: 'customer service', areaServed: 'IN', availableLanguage: ['Gujarati', 'Hindi', 'English'] },
    { '@type': 'ContactPoint', telephone: PHONE_2, contactType: 'reservations', areaServed: 'IN', availableLanguage: ['Gujarati', 'Hindi', 'English'] },
  ],
};

export const websiteLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  alternateName: 'Sanzari',
  url: `${SITE_URL}/`,
  publisher: { '@id': `${SITE_URL}/#organization` },
  inLanguage: 'en-IN',
};

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`,
    })),
  };
}
