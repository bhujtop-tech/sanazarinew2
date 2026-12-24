import type { Metadata } from 'next';
import JsonLd from '@/components/seo/json-ld';
import { breadcrumbLd } from '@/lib/seo';
import { faqData } from '@/lib/faq';

export const metadata: Metadata = {
  title: 'Questions about our tours',
  description: 'Answers about Sanzari Tourism tours from Bhuj: booking, payment, children fare, food, hotels and what is extra in Kashmir.',
  alternates: { canonical: '/app/faq/' },
};

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqData.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
};
const crumbs = breadcrumbLd([
  { name: 'Home', path: '/' },
  { name: 'Questions', path: '/app/faq/' },
]);

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={[faqLd, crumbs]} />
      {children}
    </>
  );
}
