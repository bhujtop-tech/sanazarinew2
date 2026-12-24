'use client';

import * as React from 'react';
import { CaretLeft, CaretRight, MapPin } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { logAnalyticsEvent } from '@/lib/analytics';
import { GOOGLE_PLACE, GOOGLE_REVIEWS, type GoogleReview } from '@/lib/google-reviews';

// Reviews copied word for word from the Sanzari Tourism - Bhuj listing on Google Maps,
// shown in cards that look like the Maps review list.

const font = { fontFamily: 'Roboto, "Google Sans", Arial, sans-serif' };

// Google's default letter avatars use a fixed palette picked by the name.
const AVATAR_COLOURS = ['#1a73e8', '#d93025', '#188038', '#e37400', '#9334e6', '#c5221f', '#007b83', '#5f6368', '#b31412', '#1967d2'];
function avatarColour(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLOURS[h % AVATAR_COLOURS.length];
}

// "a week ago", "3 months ago": the same wording Google Maps uses, worked out on the visitor's device.
function timeAgo(when: string, now: Date) {
  const posted = new Date(when.length === 10 ? when + 'T12:00:00+05:30' : when);
  const mins = Math.max(0, Math.floor((now.getTime() - posted.getTime()) / 60000));
  const unit = (n: number, one: string, many: string) => (n <= 1 ? `${one === 'hour' ? 'an' : 'a'} ${one} ago` : `${n} ${many} ago`);
  if (mins < 60) return unit(Math.max(1, mins), 'minute', 'minutes');
  if (mins < 60 * 24) return unit(Math.floor(mins / 60), 'hour', 'hours');
  const days = Math.max(1, Math.floor(mins / 1440));
  if (days < 7) return unit(days, 'day', 'days');
  if (days < 30) return unit(Math.floor(days / 7), 'week', 'weeks');
  if (days < 365) return unit(Math.floor(days / 30), 'month', 'months');
  return unit(Math.floor(days / 365), 'year', 'years');
}

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-[1px]" role="img" aria-label={`${value} stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i + 1));
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <defs>
              <linearGradient id={`g-star-${i}-${Math.round(fill * 100)}`}>
                <stop offset={`${fill * 100}%`} stopColor="#fbbc04" />
                <stop offset={`${fill * 100}%`} stopColor="#dadce0" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#g-star-${i}-${Math.round(fill * 100)})`}
              d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
            />
          </svg>
        );
      })}
    </span>
  );
}

function GoogleWordmark({ className }: { className?: string }) {
  const letters: [string, string][] = [
    ['G', '#4285f4'],
    ['o', '#ea4335'],
    ['o', '#fbbc05'],
    ['g', '#4285f4'],
    ['l', '#34a853'],
    ['e', '#ea4335'],
  ];
  return (
    <span className={cn('font-medium tracking-tight', className)} style={{ fontFamily: '"Product Sans", "Google Sans", Arial, sans-serif' }} aria-label="Google">
      {letters.map(([l, c], i) => (
        <span key={i} style={{ color: c }} aria-hidden="true">
          {l}
        </span>
      ))}
    </span>
  );
}

function ReviewCard({ review, now }: { review: GoogleReview; now: Date | null }) {
  const [open, setOpen] = React.useState(false);
  const textRef = React.useRef<HTMLParagraphElement>(null);
  const [clipped, setClipped] = React.useState(false);

  React.useEffect(() => {
    const el = textRef.current;
    if (el) setClipped(el.scrollHeight > el.clientHeight + 2);
  }, []);

  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(60,64,67,0.3),0_1px_3px_1px_rgba(60,64,67,0.15)]" style={font}>
      <header className="flex items-center gap-3">
        {review.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={review.photo} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
        ) : (
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-medium text-white"
            style={{ background: avatarColour(review.name) }}
            aria-hidden="true"
          >
            {review.name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[15px] font-medium text-[#202124]">{review.name}</p>
          {review.meta && <p className="truncate text-xs text-[#70757a]">{review.meta}</p>}
        </div>
      </header>

      <div className="mt-3 flex items-center gap-2">
        <Stars value={review.rating} />
        <span className="text-xs text-[#70757a]" suppressHydrationWarning>
          {now ? timeAgo(review.date, now) : ''}
        </span>
      </div>

      {review.text ? (
        <div className="mt-2 flex-1">
          {review.translated && <p className="mb-1 text-xs text-[#70757a]">(Translated by Google)</p>}
          <p ref={textRef} className={cn('whitespace-pre-line text-sm leading-[1.45rem] text-[#3c4043]', !open && 'line-clamp-5')}>
            {review.text}
          </p>
          {clipped && !open && (
            <button type="button" onClick={() => setOpen(true)} className="tap mt-1 text-sm font-medium text-[#1a73e8]">
              More
            </button>
          )}
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {review.reply && (
        <div className="mt-3 rounded-lg bg-[#f1f3f4] p-3">
          <p className="text-xs font-medium text-[#202124]">Response from the owner</p>
          <p className="mt-1 line-clamp-4 whitespace-pre-line text-[13px] leading-5 text-[#3c4043]">{review.reply}</p>
        </div>
      )}
    </article>
  );
}

export function GoogleReviews({ page }: { page: string }) {
  const [now, setNow] = React.useState<Date | null>(null);
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);
  // Cards with words first, then star-only ratings, newest first inside each group (Maps "Newest" order).
  const reviews = React.useMemo(
    () => [...GOOGLE_REVIEWS].sort((a, b) => Number(!!b.text) - Number(!!a.text) || b.date.localeCompare(a.date)),
    []
  );

  React.useEffect(() => setNow(new Date()), []);

  React.useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const items = Array.from(list.children) as HTMLElement[];
      if (!items.length) return;
      const left = list.scrollLeft;
      let best = 0;
      items.forEach((el, i) => {
        if (Math.abs(el.offsetLeft - list.offsetLeft - left) < Math.abs(items[best].offsetLeft - list.offsetLeft - left)) best = i;
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    list.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      list.removeEventListener('scroll', onScroll);
    };
  }, []);

  const go = (i: number) => {
    const list = listRef.current;
    const el = list?.children[Math.max(0, Math.min(reviews.length - 1, i))] as HTMLElement | undefined;
    if (!list || !el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ left: el.offsetLeft - list.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
  };

  if (!reviews.length) return null;

  const arrow =
    'tap flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#3c4043] shadow-[0_1px_2px_rgba(60,64,67,0.3),0_1px_3px_1px_rgba(60,64,67,0.15)] transition-opacity duration-300 disabled:opacity-30';
  const track = (action: string) => logAnalyticsEvent('google_reviews_click', { page, action });

  return (
    <div className="mx-auto max-w-6xl" aria-labelledby="google-reviews-title" role="region">
      {/* Place header, laid out like the top of the Maps panel. */}
      <div className="mx-4 flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(60,64,67,0.3),0_2px_6px_2px_rgba(60,64,67,0.15)] md:mx-8 md:flex-row md:items-center md:justify-between md:p-6" style={font}>
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ea4335] text-white shadow-md">
            <MapPin weight="fill" className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm text-[#70757a]">
              <GoogleWordmark className="text-base" /> <span>reviews</span>
            </p>
            <h3 id="google-reviews-title" className="text-lg font-medium leading-tight text-[#202124] md:text-xl">
              {GOOGLE_PLACE.name}
            </h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-[#70757a]">
              <span className="font-medium text-[#202124]">{GOOGLE_PLACE.rating.toFixed(1)}</span>
              <Stars value={GOOGLE_PLACE.rating} size={15} />
              <span>({GOOGLE_PLACE.total})</span>
              <span aria-hidden="true">·</span>
              <span>{GOOGLE_PLACE.category}</span>
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <a
            href={GOOGLE_PLACE.writeReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('write_review')}
            className="tap flex-1 rounded-full bg-[#1a73e8] px-4 py-2.5 text-center text-sm font-medium text-white md:flex-none"
          >
            Write a review
          </a>
          <a
            href={GOOGLE_PLACE.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('see_all')}
            className="tap flex-1 rounded-full px-4 py-2.5 text-center text-sm font-medium text-[#1a73e8] ring-1 ring-[#dadce0] md:flex-none"
          >
            See all on Maps
          </a>
        </div>
      </div>

      <div className="relative mt-4">
        <ul
          ref={listRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 py-2 md:scroll-px-8 md:px-8"
          aria-label="Google reviews"
        >
          {reviews.map((r) => (
            <li key={r.id} className="w-[82%] shrink-0 snap-start sm:w-[calc(50%-6px)] lg:w-[calc(33.333%-8px)]">
              <ReviewCard review={r} now={now} />
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-center gap-3 px-4">
          <button type="button" className={arrow} onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous review">
            <CaretLeft weight="bold" className="h-4 w-4" />
          </button>
          <span className="min-w-[3.5rem] text-center text-xs text-[#70757a]" style={font}>
            {active + 1} / {reviews.length}
          </span>
          <button type="button" className={arrow} onClick={() => go(active + 1)} disabled={active >= reviews.length - 1} aria-label="Next review">
            <CaretRight weight="bold" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
