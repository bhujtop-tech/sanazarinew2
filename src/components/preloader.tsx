'use client';

import React from 'react';

// Route the little bus follows from Bhuj up to the mountains.
const ROUTE = 'M 20 92 C 70 92, 90 60, 140 62 S 220 30, 280 34';

export default function Preloader() {
  return (
    <div
      className="fixed inset-0 z-[100] flex select-none items-center justify-center overflow-hidden bg-[#f5f6f2]"
      style={{ animation: 'preloader-fade-out 0.5s cubic-bezier(0.22, 1, 0.36, 1) 2.4s forwards' }}
      role="status"
      aria-label="Loading Sanzari Tourism"
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes preloader-fade-out {
          0% { opacity: 1; pointer-events: auto; }
          99% { opacity: 0; pointer-events: auto; }
          100% { opacity: 0; pointer-events: none; }
        }
        @keyframes preloader-logo {
          0% { opacity: 0; transform: translateY(12px) scale(0.96); }
          100% { opacity: 1; transform: none; }
        }
        @keyframes preloader-draw {
          to { stroke-dashoffset: 0; }
        }
        @keyframes preloader-fade {
          to { opacity: 1; }
        }
        @keyframes preloader-snow {
          0% { transform: translateY(-10px); opacity: 0; }
          20% { opacity: 1; }
          100% { transform: translateY(70px); opacity: 0; }
        }
        .preloader-logo { animation: preloader-logo 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .preloader-route { stroke-dasharray: 320; stroke-dashoffset: 320; animation: preloader-draw 2s cubic-bezier(0.22, 1, 0.36, 1) 0.2s forwards; }
        .preloader-late { opacity: 0; animation: preloader-fade 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .preloader-flake { animation: preloader-snow 2.2s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .preloader-logo, .preloader-late { animation: none; opacity: 1; }
          .preloader-route { animation: none; stroke-dashoffset: 0; }
          .preloader-flake, .preloader-bus { display: none; }
        }
      `,
        }}
      />

      <div className="flex flex-col items-center px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/sanzari-logo.png"
          alt="Sanzari Tourism"
          className="preloader-logo pointer-events-none h-auto w-44 select-none md:w-52"
        />

        <svg viewBox="0 0 300 110" className="mt-6 h-auto w-64 md:w-80" aria-hidden="true">
          {/* mountains at the Kashmir end */}
          <g className="preloader-late" style={{ animationDelay: '0.3s' }}>
            <path d="M 210 50 L 238 14 L 258 38 L 270 24 L 300 50 Z" fill="#0f2a20" fillOpacity="0.12" />
            <path d="M 238 14 L 230 24 L 238 22 L 245 27 Z" fill="#ffffff" />
            <path d="M 270 24 L 265 31 L 271 30 L 276 33 Z" fill="#ffffff" />
          </g>

          {/* falling snow over the mountains */}
          {[226, 248, 262, 284, 240].map((x, i) => (
            <circle
              key={x}
              cx={x}
              cy={0}
              r="1.6"
              fill="#0f2a20"
              fillOpacity="0.35"
              className="preloader-flake"
              style={{ animationDelay: `${i * 0.4}s` }}
            />
          ))}

          {/* route */}
          <path d={ROUTE} fill="none" stroke="#0f2a20" strokeOpacity="0.12" strokeWidth="6" strokeLinecap="round" />
          <path d={ROUTE} fill="none" stroke="hsl(162 94% 19%)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 7" className="preloader-route" />

          {/* start and end pins */}
          <circle cx="20" cy="92" r="5" fill="hsl(162 94% 19%)" />
          <text x="20" y="108" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f2a20">Bhuj</text>
          <g className="preloader-late" style={{ animationDelay: '1.6s' }}>
            <circle cx="280" cy="34" r="5" fill="#25D366" stroke="#fff" strokeWidth="2" />
            <text x="280" y="62" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f2a20">Kashmir</text>
          </g>

          {/* the bus */}
          <g className="preloader-bus">
            <animateMotion dur="2.2s" begin="0.2s" fill="freeze" rotate="auto" keySplines="0.22 1 0.36 1" keyTimes="0;1" calcMode="spline" path={ROUTE} />
            <g transform="translate(-11 -12)">
              <rect x="0" y="0" width="22" height="13" rx="3.5" fill="hsl(162 94% 19%)" />
              <rect x="3" y="2.5" width="5" height="4" rx="1" fill="#ffffff" fillOpacity="0.9" />
              <rect x="9.5" y="2.5" width="5" height="4" rx="1" fill="#ffffff" fillOpacity="0.9" />
              <rect x="16" y="2.5" width="3.5" height="4" rx="1" fill="#ffffff" fillOpacity="0.9" />
              <circle cx="5.5" cy="13" r="2.4" fill="#0f2a20" />
              <circle cx="16.5" cy="13" r="2.4" fill="#0f2a20" />
            </g>
          </g>
        </svg>

        <p className="preloader-late mt-3 text-sm font-medium text-[#0f2a20]/60" style={{ animationDelay: '0.5s' }}>
          Planning your trip…
        </p>
      </div>
    </div>
  );
}
