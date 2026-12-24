import type { Metadata } from 'next';
import Link from 'next/link';
import { POSTS, readMinutes } from '@/lib/blog/posts';
import { BlogCta, BlogFooter, BlogHeader, formatDate } from '@/components/blog/blog-chrome';
import JsonLd from '@/components/seo/json-ld';
import { SITE_URL, breadcrumbLd } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Kashmir Travel Blog: Tips, Plans and Packing Lists',
  description:
    'Honest Kashmir travel guides from the Sanzari Tourism team in Bhuj: 9 day group tour plan and cost, Kashmir in winter, Gulmarg vs Sonamarg vs Pahalgam, packing list and first-trip tips.',
  alternates: { canonical: '/blog/' },
  openGraph: { url: '/blog/', type: 'website', title: 'Kashmir Travel Blog | Sanzari Tourism', images: ['/images/hero/sonamarg.jpg'] },
};

export default function BlogIndex() {
  const [first, ...rest] = POSTS;
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'Sanzari Tourism Travel Blog',
      url: `${SITE_URL}/blog/`,
      publisher: { '@id': `${SITE_URL}/#organization` },
      blogPost: POSTS.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE_URL}/blog/${p.slug}/`, datePublished: p.date })),
    },
    breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog/' }]),
  ];
  return (
    <div className="min-h-screen bg-white font-[Manrope,sans-serif] text-[#2b3a31]">
      <JsonLd data={ld} />
      <BlogHeader />
      <main className="mx-auto max-w-5xl px-4">
        <div className="pb-8 pt-10 md:pt-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#EF7B10]">Sanzari Tourism Blog</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#13241b] md:text-5xl">Kashmir travel, the honest way</h1>
          <p className="mt-3 max-w-2xl text-lg text-[#55635b]">Plans, costs, weather and packing tips from our team in Bhuj, written for families travelling from Kutch and Gujarat.</p>
        </div>

        <Link href={`/blog/${first.slug}/`} className="group grid overflow-hidden rounded-3xl border border-black/5 bg-[#f6f7f3] md:grid-cols-2">
          <img src={first.cover} alt={first.coverAlt} className="aspect-[16/10] h-full w-full object-cover" />
          <div className="flex flex-col justify-center p-6 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0B7A3E]">{first.tags[0]} · {readMinutes(first)} min read</p>
            <h2 className="mt-2 text-2xl font-bold leading-snug text-[#13241b] group-hover:underline md:text-3xl">{first.title}</h2>
            <p className="mt-3 text-[#55635b]">{first.description}</p>
            <p className="mt-4 text-sm text-[#7a867f]">{formatDate(first.date)}</p>
          </div>
        </Link>

        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {rest.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}/`} className="group overflow-hidden rounded-3xl border border-black/5 bg-white shadow-sm">
              <img src={p.cover} alt={p.coverAlt} loading="lazy" className="aspect-[16/9] w-full object-cover" />
              <div className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B7A3E]">{p.tags[1] || p.tags[0]} · {readMinutes(p)} min read</p>
                <h2 className="mt-2 text-xl font-bold leading-snug text-[#13241b] group-hover:underline">{p.title}</h2>
                <p className="mt-2 line-clamp-3 text-[15px] text-[#55635b]">{p.description}</p>
              </div>
            </Link>
          ))}
        </div>

        <BlogCta />
      </main>
      <BlogFooter />
    </div>
  );
}
