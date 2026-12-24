'use client';

import React from 'react';
import { GOOGLE_PLACE, GOOGLE_REVIEWS } from '@/lib/google-reviews';

/**
 * How the logo comes in:
 * - 'blur': whole logo goes from blurred to sharp
 * - 'sunrise': name slides up, gold arch rises like the sun
 * - 'zdrop': name fades in, tricolour Z drops in, arch sweeps like a rainbow
 * - 'letters': letters rise one by one, arch drops in last
 */
type LogoAnim = 'blur' | 'sunrise' | 'zdrop' | 'letters';
const LOGO_ANIM: LogoAnim = 'zdrop';

const LOGO = '/images/sanzari-logo.png';

// Letter edges in the logo image, in percent of its width (S A N Z A R I).
const LETTER_EDGES = [0, 17, 31.9, 46.8, 61.2, 75.5, 89.9, 100];

// A short five-star review with words, newest first. Same for every visitor so the server and browser match.
const REVIEW = GOOGLE_REVIEWS.find((r) => r.rating === 5 && r.text && r.text.length <= 140);

const CSS = `
@property --pl-a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes pl-out {
  0% { transform: translateY(0); border-radius: 0; pointer-events: auto; }
  99% { pointer-events: auto; }
  100% { transform: translateY(-105%); border-radius: 0 0 50% 50% / 0 0 90px 90px; pointer-events: none; visibility: hidden; }
}
.pl-root { animation: pl-out 0.55s cubic-bezier(0.76, 0, 0.24, 1) 1.3s both; }
.pl-logo { position: relative; width: 220px; aspect-ratio: 436 / 204; }
.pl-logo img, .pl-logo .pl-wrap { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.pl-arch { clip-path: inset(0 0 57% 0); }
.pl-text { clip-path: inset(43% 0 21% 0); }
.pl-tag { clip-path: inset(80% 0 0 0); }
.pl-noz { clip-path: polygon(0 43%, 46.8% 43%, 46.8% 79%, 61.2% 79%, 61.2% 43%, 100% 43%, 100% 79%, 0 79%); }
.pl-z { clip-path: inset(43% 38.8% 21% 46.8%); transform-origin: 54% 60%; }

.pl-shine { position: absolute; inset: 0; overflow: hidden;
  -webkit-mask: url(${LOGO}) center / 100% no-repeat; mask: url(${LOGO}) center / 100% no-repeat; }
.pl-shine::after { content: ''; position: absolute; top: -20%; bottom: -20%; width: 45%; left: -60%;
  background: linear-gradient(100deg, transparent, rgba(255, 240, 190, 0.95), transparent);
  animation: pl-shine 0.7s ease-in-out var(--pl-sd, 0.3s) both; }
@keyframes pl-shine { to { left: 120%; } }

.pl-bar i { display: block; height: 100%; transform-origin: left;
  background: linear-gradient(90deg, #EF7B10 0 33%, #e9e9e9 33% 66%, #0B7A3E 66%);
  animation: pl-bar 1.1s cubic-bezier(0.65, 0, 0.35, 1) 0.05s both; }
@keyframes pl-bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }

@keyframes pl-tag { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.pl-rev { animation: pl-rev 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.2s both; }
@keyframes pl-rev { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }

/* blur */
.pl-a-blur .pl-logo { animation: pl-blur 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
@keyframes pl-blur { 0% { opacity: 0; transform: scale(0.86); filter: blur(8px); } 100% { opacity: 1; transform: none; filter: none; } }

/* sunrise */
.pl-a-sunrise { --pl-sd: 0.95s; }
.pl-a-sunrise .pl-sun { animation: pl-sun 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.3s both; }
@keyframes pl-sun { 0% { clip-path: circle(0% at 50% 42%); transform: translateY(16%); } 100% { clip-path: circle(60% at 50% 42%); transform: none; } }
.pl-a-sunrise .pl-rise { animation: pl-rise 0.6s cubic-bezier(0.22, 1, 0.36, 1) both; }
@keyframes pl-rise { from { transform: translateY(36%); } to { transform: none; } }
.pl-a-sunrise .pl-tag { animation: pl-tag 0.5s ease-out 0.55s both; }

/* zdrop */
.pl-a-zdrop { --pl-sd: 1.05s; }
.pl-a-zdrop .pl-noz { animation: pl-fade 0.45s ease-out both; }
@keyframes pl-fade { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
.pl-a-zdrop .pl-z { animation: pl-zdrop 0.65s cubic-bezier(0.34, 1.7, 0.64, 1) 0.3s both; }
@keyframes pl-zdrop { 0% { opacity: 0; transform: translateY(-45%) rotate(-25deg) scale(1.6); } 60% { opacity: 1; } 100% { opacity: 1; transform: none; } }
.pl-a-zdrop .pl-sweep {
  -webkit-mask: conic-gradient(from -90deg at 50% 42%, #000 var(--pl-a), transparent var(--pl-a));
  mask: conic-gradient(from -90deg at 50% 42%, #000 var(--pl-a), transparent var(--pl-a));
  animation: pl-sweep 0.6s cubic-bezier(0.65, 0, 0.35, 1) 0.6s both; }
@keyframes pl-sweep { from { --pl-a: 0deg; } to { --pl-a: 181deg; } }
.pl-a-zdrop .pl-tag { animation: pl-tag 0.45s ease-out 0.85s both; }

/* letters */
.pl-a-letters { --pl-sd: 1.05s; }
.pl-a-letters .pl-ltr { animation: pl-ltr 0.45s cubic-bezier(0.34, 1.5, 0.64, 1) both; }
@keyframes pl-ltr { from { transform: translateY(38%); opacity: 0; } to { transform: none; opacity: 1; } }
.pl-a-letters .pl-arch { animation: pl-archdrop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) 0.65s both; }
@keyframes pl-archdrop { from { opacity: 0; transform: translateY(-22%) scale(0.7); } to { opacity: 1; transform: none; } }
.pl-a-letters .pl-tag { animation: pl-tag 0.45s ease-out 0.8s both; }

@media (prefers-reduced-motion: reduce) {
  .pl-root * { animation: none !important; }
  .pl-shine { display: none; }
}
`;

function Img({ className, style }: { className?: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={LOGO} alt="" className={className} style={style} draggable={false} />;
}

function Logo() {
  let parts: React.ReactNode;
  if (LOGO_ANIM === 'sunrise') {
    parts = (
      <>
        <div className="pl-wrap pl-arch"><Img className="pl-sun" /></div>
        <div className="pl-wrap pl-text"><Img className="pl-rise pl-text" /></div>
        <Img className="pl-tag" />
      </>
    );
  } else if (LOGO_ANIM === 'zdrop') {
    parts = (
      <>
        <div className="pl-wrap pl-sweep"><Img className="pl-arch" /></div>
        <Img className="pl-noz" />
        <Img className="pl-z" />
        <Img className="pl-tag" />
      </>
    );
  } else if (LOGO_ANIM === 'letters') {
    parts = (
      <>
        <Img className="pl-arch" />
        {LETTER_EDGES.slice(0, -1).map((left, i) => (
          <div key={left} className="pl-wrap" style={{ clipPath: `inset(43% ${100 - LETTER_EDGES[i + 1]}% 21% ${left}%)` }}>
            <Img className="pl-ltr pl-text" style={{ animationDelay: `${i * 0.07}s` }} />
          </div>
        ))}
        <Img className="pl-tag" />
      </>
    );
  } else {
    parts = <Img />;
  }
  return (
    <div className="pl-logo" role="img" aria-label="Sanzari Tourism">
      {parts}
      <div className="pl-shine" />
    </div>
  );
}

function Stars({ size }: { size: number }) {
  return (
    <span className="tracking-[1px] text-[#f5b301]" style={{ fontSize: size }} aria-hidden="true">
      ★★★★★
    </span>
  );
}

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function Preloader() {
  return (
    <div
      className={`pl-root pl-a-${LOGO_ANIM} fixed inset-0 z-[100] flex select-none flex-col items-center justify-center overflow-hidden bg-white`}
      role="status"
      aria-label="Loading Sanzari Tourism"
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <Logo />
      <div className="pl-bar mt-[26px] h-1 w-[150px] overflow-hidden rounded bg-[#eef0ec]" aria-hidden="true">
        <i />
      </div>

      <div className="pl-rev absolute inset-x-[18px] bottom-[34px] mx-auto max-w-md">
        <div className="mb-2.5 flex items-center justify-center gap-1.5 text-[13px] font-bold text-[#1f2a24]">
          <GoogleG />
          {GOOGLE_PLACE.rating}
          <Stars size={13} />
          <span className="font-medium text-[#6b756f]">· {GOOGLE_PLACE.total} Google reviews</span>
        </div>
        {REVIEW && (
          <div className="flex items-start gap-3 rounded-[18px] border border-[#eceee9] bg-[#f7f8f5] px-3.5 py-3 text-left">
            {REVIEW.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={REVIEW.photo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B7A3E] text-sm font-bold text-white">
                {REVIEW.name.charAt(0)}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#1f2a24]">
                {REVIEW.name}
                <Stars size={11} />
              </div>
              <p className="mt-0.5 line-clamp-3 text-[12.5px] leading-[1.45] text-[#3b4540]">{REVIEW.text}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
