import Link from 'next/link';

const WA = 'https://wa.me/916355135992?text=' + encodeURIComponent('Hi Sanzari Tourism, mane tour vishe mahiti joiye che.');

export function BlogHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="Sanzari Tourism home" className="flex items-center">
          <img src="/images/sanzari-logo.png" alt="Sanzari Tourism" width={86} height={40} className="h-9 w-auto" />
        </Link>
        <nav className="flex items-center gap-1 text-sm font-semibold text-[#2b3a31]">
          <Link href="/kashmirgrouptour/" className="hidden rounded-full px-3 py-2 hover:bg-black/5 sm:inline">Kashmir Group Tour</Link>
          <Link href="/blog/" className="rounded-full px-3 py-2 hover:bg-black/5">Blog</Link>
          <a href={WA} target="_blank" rel="noopener" className="rounded-full bg-[#0B7A3E] px-4 py-2 text-white hover:bg-[#096a35]">WhatsApp</a>
        </nav>
      </div>
    </header>
  );
}

export function BlogCta() {
  return (
    <section className="mt-14 overflow-hidden rounded-3xl bg-[#0f2a20] p-6 text-white md:p-8">
      <p className="text-sm font-semibold uppercase tracking-wider text-[#EF7B10]">Kashmir Group Tour from Bhuj</p>
      <h2 className="mt-2 text-2xl font-bold md:text-3xl">9 days, 15 places, from ₹14,000</h2>
      <p className="mt-2 max-w-xl text-white/75">Hotels, breakfast and dinner, and a private car in Kashmir. Send your date and number of people on WhatsApp and we confirm your seat.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/kashmirgrouptour/" className="rounded-full bg-white px-5 py-3 text-sm font-bold text-[#0f2a20] hover:bg-white/90">See dates and plan</Link>
        <a href={WA} target="_blank" rel="noopener" className="rounded-full bg-[#EF7B10] px-5 py-3 text-sm font-bold text-white hover:bg-[#d96d0c]">WhatsApp 63551 35992</a>
      </div>
    </section>
  );
}

export function BlogFooter() {
  return (
    <footer className="mt-16 border-t border-black/5 bg-[#f6f7f3]">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 text-sm text-[#44524a] md:grid-cols-3">
        <div>
          <img src="/images/sanzari-logo.png" alt="Sanzari Tourism" width={86} height={40} className="h-9 w-auto" />
          <p className="mt-3">Group and family tours from Bhuj, Kutch since 1990.</p>
        </div>
        <div>
          <p className="font-semibold text-[#13241b]">Tours</p>
          <ul className="mt-2 space-y-1.5">
            <li><Link href="/kashmirgrouptour/" className="hover:underline">Kashmir Group Tour from Bhuj</Link></li>
            <li><Link href="/kashmir-private-package/" className="hover:underline">Kashmir Private Package</Link></li>
            <li><Link href="/ladakh/" className="hover:underline">Ladakh</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-[#13241b]">Contact</p>
          <ul className="mt-2 space-y-1.5">
            <li><a href="tel:+916355135992" className="hover:underline">+91 63551 35992</a></li>
            <li><a href="tel:+917874635992" className="hover:underline">+91 78746 35992</a></li>
            <li>Office 210, Laxmi Chambers, New Station Road, Bhuj, Kutch</li>
          </ul>
        </div>
      </div>
      <p className="pb-8 text-center text-xs text-[#7a867f]">© {new Date().getFullYear()} Sanzari Tourism, Bhuj</p>
    </footer>
  );
}

export const formatDate = (iso: string) =>
  new Date(iso + 'T00:00:00+05:30').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
