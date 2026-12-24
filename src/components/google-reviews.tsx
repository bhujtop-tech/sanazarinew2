'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ArrowUpRight, CaretLeft, CaretRight, PencilSimpleLine, X } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { logAnalyticsEvent } from '@/lib/analytics';
import { GOOGLE_PLACE, GOOGLE_REVIEWS, type GoogleReview } from '@/lib/google-reviews';

// Real reviews from the Sanzari Tourism - Bhuj listing on Google Maps, in the site's own card style.

const ease = 'ease-[cubic-bezier(0.22,1,0.36,1)]';
const card = 'rounded-3xl bg-white ring-1 ring-black/[0.06]';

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

const STAR = 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z';

function Stars({ value, size = 16, className }: { value: number; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i + 1));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }} aria-hidden="true">
            <svg width={size} height={size} viewBox="0 0 24 24" className="absolute inset-0">
              <path d={STAR} fill="#e4e4e0" />
            </svg>
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <svg width={size} height={size} viewBox="0 0 24 24">
                <path d={STAR} fill="#fbbc04" />
              </svg>
            </span>
          </span>
        );
      })}
    </span>
  );
}

// The four-colour Google "G".
function GoogleG({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function Avatar({ review }: { review: GoogleReview }) {
  return (
    <span className="relative shrink-0">
      {review.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={review.photo} alt="" width={44} height={44} loading="lazy" className="h-11 w-11 rounded-full object-cover ring-2 ring-white" />
      ) : (
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-base font-semibold text-white" aria-hidden="true">
          {review.name.trim().charAt(0).toUpperCase()}
        </span>
      )}
      <span className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/[0.06]">
        <GoogleG className="h-3 w-3" />
      </span>
    </span>
  );
}

const photoSrc = (name: string, small = false) => `/images/reviews/photos/${name}${small ? '-s' : ''}.webp`;
const THUMBS = 4;

/** The guest's own pictures under the review; tap one to see it full screen. */
function ReviewPhotos({ review }: { review: GoogleReview }) {
  const images = review.images || [];
  const [at, setAt] = React.useState<number | null>(null);
  const touchX = React.useRef<number | null>(null);
  if (!images.length) return null;
  const step = (d: number) => setAt((i) => (i === null ? i : (i + d + images.length) % images.length));
  const round = 'tap absolute flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-black';

  return (
    <>
      <div className="mt-4 grid grid-cols-4 gap-1.5">
        {images.slice(0, THUMBS).map((name, i) => {
          const more = i === THUMBS - 1 ? images.length - THUMBS : 0;
          return (
            <button
              key={name}
              type="button"
              onClick={() => {
                setAt(i);
                logAnalyticsEvent('google_review_photo_open', { review: review.id });
              }}
              aria-label={`Photo ${i + 1} of ${images.length} from ${review.name}`}
              className={cn('tap relative aspect-square overflow-hidden rounded-xl bg-black/[0.04]', images.length === 1 && 'col-span-2')}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoSrc(name, true)} alt="" loading="lazy" className="h-full w-full object-cover" />
              {more > 0 && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">+{more}</span>
              )}
            </button>
          );
        })}
      </div>

      <DialogPrimitive.Root open={at !== null} onOpenChange={(o) => !o && setAt(null)}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[90] bg-black/90" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-0 z-[91] flex items-center justify-center outline-none"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') step(1);
              if (e.key === 'ArrowLeft') step(-1);
            }}
            onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (images.length > 1 && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
            }}
            onClick={(e) => e.target === e.currentTarget && setAt(null)}
          >
            <DialogPrimitive.Title className="sr-only">Photos from {review.name}</DialogPrimitive.Title>
            {at !== null && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoSrc(images[at])} alt={`Photo from ${review.name}'s Google review`} className="max-h-[82vh] max-w-[94vw] rounded-2xl object-contain" />
            )}
            <DialogPrimitive.Close className={cn(round, 'right-4 top-4')} aria-label="Close">
              <X weight="bold" className="h-5 w-5" />
            </DialogPrimitive.Close>
            {images.length > 1 && at !== null && (
              <>
                <button type="button" onClick={() => step(-1)} className={cn(round, 'bottom-5 left-[calc(50%-92px)]')} aria-label="Previous photo">
                  <CaretLeft weight="bold" className="h-5 w-5" />
                </button>
                <span className="absolute bottom-[31px] left-1/2 -translate-x-1/2 text-sm font-semibold text-white">{at + 1} / {images.length}</span>
                <button type="button" onClick={() => step(1)} className={cn(round, 'bottom-5 right-[calc(50%-92px)]')} aria-label="Next photo">
                  <CaretRight weight="bold" className="h-5 w-5" />
                </button>
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}

function ReviewCard({ review, now }: { review: GoogleReview; now: Date | null }) {
  const [open, setOpen] = React.useState(false);
  const [clipped, setClipped] = React.useState(false);
  const textRef = React.useRef<HTMLParagraphElement>(null);

  React.useEffect(() => {
    const el = textRef.current;
    if (el) setClipped(el.scrollHeight > el.clientHeight + 2);
  }, []);

  return (
    <article
      className={cn(
        card,
        'group flex h-full flex-col p-6 md:p-5 transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.25)]',
        ease
      )}
    >
      <div className="flex items-center justify-between">
        <Stars value={review.rating} size={17} />
        <span className="text-xs text-black/40" suppressHydrationWarning>
          {now ? timeAgo(review.date, now) : ''}
        </span>
      </div>

      <div className="mt-4 flex-1">
        <p
          ref={textRef}
          className={cn('whitespace-pre-line text-[15px] leading-relaxed text-black/75', !open && (review.images?.length ? 'line-clamp-4' : 'line-clamp-6'))}
        >
          {review.text}
        </p>
        {clipped && !open && (
          <button type="button" onClick={() => setOpen(true)} className="tap mt-2 text-sm font-semibold text-primary">
            Read more
          </button>
        )}
        <ReviewPhotos review={review} />
      </div>

      <footer className="mt-6 flex items-center gap-3 border-t border-black/[0.06] pt-5 md:mt-4 md:pt-4">
        <Avatar review={review} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-black">{review.name}</p>
          <p className="truncate text-xs text-black/45">{review.meta || 'Google review'}</p>
        </div>
      </footer>
    </article>
  );
}

export function GoogleReviews({ page }: { page: string }) {
  const [now, setNow] = React.useState<Date | null>(null);
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);
  // Only reviews with written words, the ones with photos first, then newest first.
  const reviews = React.useMemo(
    () => GOOGLE_REVIEWS.filter((r) => r.text).sort((a, b) => Number(!!b.images?.length) - Number(!!a.images?.length) || b.date.localeCompare(a.date)),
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

  const track = (action: string) => logAnalyticsEvent('google_reviews_click', { page, action });
  const arrow = 'tap flex h-11 w-11 items-center justify-center rounded-full bg-white ring-1 ring-black/[0.08] transition-opacity duration-300 disabled:opacity-30';

  return (
    <div role="region" aria-labelledby="google-reviews-title">
      <div className="mx-auto max-w-6xl px-4 md:px-8">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div className="max-w-[680px]">
            <p className="flex items-center gap-2 text-sm font-semibold text-primary">
              <GoogleG className="h-4 w-4" /> Google reviews
            </p>
            <h2 id="google-reviews-title" className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              Loved by our travellers
            </h2>
            <p lang="gu" className="mt-2 text-lg text-black/70 md:mt-1 md:text-base">
              ગૂગલ પર અમારા મહેમાનોના રિવ્યુ
            </p>
          </div>

          {/* Rating summary, like the top of the Maps panel. */}
          <div className={cn(card, 'flex items-center gap-4 p-5 md:gap-5 md:p-5')}>
            <div className="text-center">
              <p className="text-4xl font-bold leading-none tracking-tight md:text-4xl">{GOOGLE_PLACE.rating.toFixed(1)}</p>
              <Stars value={GOOGLE_PLACE.rating} size={15} className="mt-2" />
            </div>
            <div className="min-w-0 border-l border-black/[0.08] pl-4 md:pl-5">
              <p className="text-sm font-semibold">{GOOGLE_PLACE.name}</p>
              <p className="mt-0.5 text-xs text-black/50">{GOOGLE_PLACE.total} reviews on Google Maps</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={GOOGLE_PLACE.writeReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track('write_review')}
                  className="tap inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground md:px-3.5"
                >
                  <PencilSimpleLine weight="bold" className="h-3.5 w-3.5" /> Write a review
                </a>
                <a
                  href={GOOGLE_PLACE.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track('see_all')}
                  className="tap inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-black md:px-3.5 ring-1 ring-black/[0.1]"
                >
                  See all <ArrowUpRight weight="bold" className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ul
        ref={listRef}
        className="no-scrollbar mx-auto mt-10 flex md:mt-6 max-w-6xl snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 pt-1 md:scroll-px-8 md:px-8"
        aria-label="Google reviews"
      >
        {reviews.map((r) => (
          <li key={r.id} className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)]">
            <ReviewCard review={r} now={now} />
          </li>
        ))}
      </ul>

      <div className="mx-auto mt-4 flex max-w-6xl items-center justify-center gap-4 px-4 md:px-8">
        <button type="button" className={arrow} onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous review">
          <CaretLeft weight="bold" className="h-5 w-5" />
        </button>
        <div className="flex gap-1.5" aria-hidden="true">
          {reviews.map((r, i) => (
            <span key={r.id} className={cn('block h-1.5 rounded-full transition-all duration-300', ease, active === i ? 'w-5 bg-black' : 'w-1.5 bg-black/20')} />
          ))}
        </div>
        <button type="button" className={arrow} onClick={() => go(active + 1)} disabled={active >= reviews.length - 1} aria-label="Next review">
          <CaretRight weight="bold" className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
