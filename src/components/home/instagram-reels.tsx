'use client';

import * as React from 'react';
import { InstagramLogo, Play } from '@phosphor-icons/react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { logAnalyticsEvent } from '@/lib/analytics';
import { useSiteText } from '@/lib/site-content';
import { INSTAGRAM_URL } from '@/lib/seo';
import { SectionHeader } from './section-header';

// Reels from instagram.com/sanzaritourism. To add one: put the code from its link here and
// its cover photo in public/images/reels/<code>.webp (540x960).
const REELS = [
  { code: 'DewrmAbCB9j', title: 'Kutch to Kashmir, winter 2026' },
  { code: 'DhDStbMxR-f', title: 'Travel Kashmir the right way' },
  { code: 'Dg7gN-YyIyx', title: 'Before you book the Gulmarg gondola' },
  { code: 'DfHlHPvsPDw', title: 'Snowball fun in Kashmir' },
  { code: 'DfFRXz7sMIX', title: 'First snowfall in Kashmir' },
  { code: 'DfKYcCkMes8', title: 'Snow in slow motion' },
];

// Only cover photos load with the page; Instagram's player loads when a reel is opened.
export default function InstagramReels() {
  const st = useSiteText();
  const [open, setOpen] = React.useState<(typeof REELS)[number] | null>(null);

  return (
    <section id="reels" className="scroll-mt-6 py-10 md:scroll-mt-24 md:py-10">
      <div className="md:mx-auto md:max-w-6xl md:px-8">
        <SectionHeader
          title={st('home.reels.title')}
          sub={st('home.reels.sub')}
          action={
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => logAnalyticsEvent('social_instagram_reels')}
              className="tap hidden h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold ring-1 ring-black/[0.08] dark:ring-white/15 md:inline-flex"
            >
              <InstagramLogo className="h-5 w-5" /> {st('home.reels.follow')}
            </a>
          }
        />
        <ul className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 md:mt-6 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
          {REELS.map((reel) => (
            <li key={reel.code} className="w-[42%] shrink-0 snap-start md:w-auto">
              <button
                type="button"
                onClick={() => {
                  setOpen(reel);
                  logAnalyticsEvent('instagram_reel_open', { reel: reel.code });
                }}
                className="tap group relative block aspect-[9/16] w-full overflow-hidden rounded-2xl bg-muted text-left text-white"
                aria-label={`Play reel: ${reel.title}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/reels/${reel.code}.webp`} alt="" width={540} height={960} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-lg shadow-black/30 transition-transform duration-300 group-hover:scale-105">
                  <Play weight="fill" className="h-5 w-5 translate-x-0.5" />
                </span>
                <span className="absolute inset-x-3 bottom-3 text-sm font-semibold leading-snug">{reel.title}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 px-4 md:hidden">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => logAnalyticsEvent('social_instagram_reels')}
            className="tap flex h-12 items-center justify-center gap-2 rounded-full bg-card text-sm font-semibold ring-1 ring-black/[0.08] dark:ring-white/15"
          >
            <InstagramLogo className="h-5 w-5" /> {st('home.reels.follow')}
          </a>
        </div>
      </div>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="w-[92%] max-w-[400px] gap-0 overflow-hidden rounded-2xl p-0 pt-12">
          <DialogTitle className="absolute left-4 right-12 top-3.5 truncate text-base">{open?.title}</DialogTitle>
          <DialogDescription className="sr-only">Instagram reel by Sanzari Tourism</DialogDescription>
          {open && (
            <iframe
              src={`https://www.instagram.com/reel/${open.code}/embed/`}
              title={open.title}
              allow="autoplay; encrypted-media; picture-in-picture; web-share"
              allowFullScreen
              className="h-[min(690px,calc(100dvh-8rem))] w-full border-0 bg-white"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
