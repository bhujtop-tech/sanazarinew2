import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { POSTS, getPost, readMinutes, wordCount } from '@/lib/blog/posts';
import Markdown, { headings } from '@/components/blog/markdown';
import { BlogCta, BlogFooter, BlogHeader, formatDate } from '@/components/blog/blog-chrome';
import JsonLd from '@/components/seo/json-ld';
import { LOGO, SITE_NAME, SITE_URL, breadcrumbLd } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = getPost(slug);
  if (!p) return {};
  const url = `/blog/${p.slug}/`;
  return {
    title: { absolute: `${p.title} | ${SITE_NAME}` },
    description: p.description,
    keywords: p.tags,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title: p.title,
      description: p.description,
      publishedTime: p.date,
      modifiedTime: p.updated || p.date,
      authors: [`${SITE_NAME} team`],
      images: [{ url: p.cover, alt: p.coverAlt }],
    },
    twitter: { card: 'summary_large_image', title: p.title, description: p.description, images: [p.cover] },
  };
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params;
  const p = getPost(slug);
  if (!p) notFound();
  const toc = headings(p.body);
  const others = POSTS.filter((x) => x.slug !== p.slug).slice(0, 3);
  const url = `${SITE_URL}/blog/${p.slug}/`;

  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      mainEntityOfPage: url,
      headline: p.title,
      description: p.description,
      image: [`${SITE_URL}${p.cover}`],
      datePublished: p.date,
      dateModified: p.updated || p.date,
      wordCount: wordCount(p),
      inLanguage: 'en-IN',
      keywords: p.tags.join(', '),
      author: { '@type': 'Organization', name: `${SITE_NAME} team`, url: SITE_URL },
      publisher: { '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: SITE_NAME, logo: { '@type': 'ImageObject', url: LOGO } },
    },
    breadcrumbLd([
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog/' },
      { name: p.title, path: `/blog/${p.slug}/` },
    ]),
  ];

  return (
    <div className="min-h-screen bg-white font-[Manrope,sans-serif] text-[#2b3a31]">
      <JsonLd data={ld} />
      <BlogHeader />
      <main>
        <article className="mx-auto max-w-3xl px-4 pt-8 md:pt-12">
          <nav aria-label="Breadcrumb" className="text-sm text-[#7a867f]">
            <Link href="/" className="hover:underline">Home</Link> <span aria-hidden>/</span>{' '}
            <Link href="/blog/" className="hover:underline">Blog</Link>
          </nav>
          <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-[#13241b] md:text-[44px] md:leading-[1.15]">{p.title}</h1>
          <p className="mt-4 text-lg text-[#55635b]">{p.description}</p>
          <p className="mt-4 text-sm text-[#7a867f]">
            By the Sanzari Tourism team, Bhuj · {formatDate(p.updated || p.date)} · {readMinutes(p)} min read
          </p>
        </article>

        <div className="mx-auto mt-8 max-w-4xl px-4">
          <img src={p.cover} alt={p.coverAlt} className="aspect-[16/9] w-full rounded-3xl object-cover" />
        </div>

        <div className="mx-auto max-w-3xl px-4">
          {toc.length > 3 && (
            <nav aria-label="In this post" className="mt-8 rounded-2xl bg-[#f6f7f3] p-5">
              <p className="text-sm font-bold text-[#13241b]">In this post</p>
              <ol className="mt-2 grid gap-1.5 text-[15px] sm:grid-cols-2">
                {toc.map((h) => (
                  <li key={h.id}><a href={`#${h.id}`} className="text-[#0B7A3E] hover:underline">{h.text}</a></li>
                ))}
              </ol>
            </nav>
          )}

          <div className="text-[17px] leading-[1.8] md:text-lg">
            <Markdown body={p.body} />
          </div>

          <BlogCta />

          <section className="mt-14">
            <h2 className="text-xl font-bold text-[#13241b]">More from the blog</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {others.map((o) => (
                <Link key={o.slug} href={`/blog/${o.slug}/`} className="group overflow-hidden rounded-2xl border border-black/5">
                  <img src={o.cover} alt={o.coverAlt} loading="lazy" className="aspect-[16/10] w-full object-cover" />
                  <p className="p-3 text-[15px] font-semibold leading-snug text-[#13241b] group-hover:underline">{o.title}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
      <BlogFooter />
    </div>
  );
}
