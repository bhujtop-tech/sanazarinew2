'use client';

import * as React from 'react';
import { ArrowUpRight, Clock, Users } from '@phosphor-icons/react';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { PackagePopup } from '@/components/tour-packages';
import type { Package } from '@/lib/firebase/packages';
import { logAnalyticsEvent } from '@/lib/analytics';
import { SectionHeader } from './section-header';
import { useSiteText } from '@/lib/site-content';

// Pexels serves 6000px+ originals by default; ask for a web-sized copy instead.
const sized = (url?: string) =>
  url && url.includes('images.pexels.com') && !url.includes('?') ? `${url}?auto=compress&cs=tinysrgb&w=900` : url || '';

function PackageCard({ pkg, className = '' }: { pkg: Package; className?: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          onClick={() => logAnalyticsEvent('view_package_details', { package_name: pkg.name, from: 'home' })}
          className={`tap relative block shrink-0 overflow-hidden rounded-3xl bg-muted text-left ${className}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sized(pkg.image)} alt={pkg.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover md:object-[50%_22%]" />
          <div className="absolute inset-0 bg-black/10" />
          <span className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-md">
            <ArrowUpRight className="h-5 w-5" />
          </span>
          <div className="absolute inset-x-2 bottom-2 rounded-2xl bg-black/40 p-4 text-white md:p-3.5 backdrop-blur-md">
            <p className="text-sm text-white/75">{pkg.subtitle}</p>
            <h3 className="mt-0.5 text-xl font-semibold md:text-lg">{pkg.name}</h3>
            <div className="mt-3 flex items-center justify-between md:mt-1 gap-3 text-sm">
              <span className="flex items-center gap-3 text-white/80">
                <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{pkg.duration}</span>
                {pkg.groupSize && <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{pkg.groupSize}</span>}
              </span>
              <span className="text-lg font-bold">{pkg.price}</span>
            </div>
          </div>
        </button>
      </DialogTrigger>
      <PackagePopup pkg={pkg} />
    </Dialog>
  );
}

export default function PackagesShowcase({ packages }: { packages: Package[] }) {
  const st = useSiteText();
  if (packages.length === 0) return null;

  return (
    <section id="packages" className="scroll-mt-6 py-10 md:scroll-mt-24 md:py-10">
      <div className="md:mx-auto md:max-w-6xl md:px-8">
        <SectionHeader title={st('home.packages.title')} sub={st('home.packages.sub')} />
        <div className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 md:mt-6 md:grid md:grid-cols-6 md:gap-4 md:overflow-visible md:px-0">
          {packages.map((pkg, i) => (
            // Three in a row on PC; a last row of two stretches so no empty gap is left.
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              className={`aspect-[4/5] w-[78%] snap-start md:aspect-auto md:h-[290px] md:w-auto ${packages.length % 3 === 2 && i >= packages.length - 2 ? 'md:col-span-3' : 'md:col-span-2'}`}
            />
          ))}
        </div>
        <p className="mt-4 px-4 text-sm text-muted-foreground md:px-0">
          {st('home.packages.ask')}{' '}
          <a
            href="https://wa.me/916355135992?text=Hi%20Sanzari%20Tourism%2C%20mane%20custom%20tour%20plan%20joiye%20che."
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline-offset-4 hover:underline dark:text-emerald-300"
          >
            {st('home.packages.askLink')}
          </a>
        </p>
      </div>
    </section>
  );
}
