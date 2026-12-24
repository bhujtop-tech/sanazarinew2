import type { Metadata, Viewport } from 'next';
import './globals.css';
import ClientShell from '@/components/client-shell';
import JsonLd from '@/components/seo/json-ld';
import { DEFAULT_OG, SITE_NAME, SITE_URL, organizationLd, websiteLd } from '@/lib/seo';

const DESCRIPTION =
  'Sanzari Tourism, Bhuj (Kutch): group and family tours since 1990. Kashmir group tour from Bhuj, 9 days from ₹14,000 with hotels, breakfast, dinner and private car. Private Kashmir packages and Ladakh too.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Sanzari Tourism Bhuj | Kashmir Group Tour & Family Tour Packages',
    template: '%s | Sanzari Tourism',
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'Sanzari Tourism', 'Sanjari Tourism', 'Sanzari tour Bhuj', 'Kashmir group tour from Bhuj',
    'Kashmir tour package from Gujarat', 'Kutch tour operator', 'Bhuj travel agency', 'Kashmir winter tour 2026',
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_IN',
    url: '/',
    title: 'Sanzari Tourism Bhuj | Kashmir Group Tour & Family Tours',
    description: 'Group and family tours from Bhuj, Kutch since 1990. Kashmir group tour, 9 days from ₹14,000.',
    images: [{ url: DEFAULT_OG, width: 1280, height: 853, alt: 'Kashmir in winter with Sanzari Tourism' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sanzari Tourism Bhuj | Kashmir Group Tour & Family Tours',
    description: 'Group and family tours from Bhuj, Kutch since 1990. Kashmir group tour, 9 days from ₹14,000.',
    images: [DEFAULT_OG],
  },
  verification: { google: 'NV6wZ06zmIGSgTCBfDgLBlV4coN1B44VlQ5P512CDo4' },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  manifest: '/manifest.json',
  formatDetection: { telephone: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#035E43',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Hind+Vadodara:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <JsonLd data={[organizationLd, websiteLd]} />
      </head>
      <body>
        <ClientShell>{children}</ClientShell>
      </body>
    </html>
  );
}
