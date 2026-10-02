'use client';

import React from 'react';
import Image from 'next/image';

export default function Preloader() {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-white select-none overflow-hidden"
      style={{ animation: 'preloader-fade-out 0.5s ease-out 2.4s forwards' }}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes preloader-fade-out {
          0% { opacity: 1; pointer-events: auto; }
          99% { opacity: 0; pointer-events: auto; }
          100% { opacity: 0; pointer-events: none; }
        }
        @keyframes logo-entrance {
          0% { opacity: 0; transform: scale(0.92); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes logo-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.85; transform: scale(0.97); }
        }
        .animate-logo {
          animation: logo-entrance 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards,
                     logo-pulse 2s ease-in-out infinite 0.8s;
        }
      `}} />

      {/* Center Showcase - Premium Centered Logo */}
      <div className="flex flex-col items-center justify-center p-4">
        <img
          src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgDC1nNIzU_aozAf6mY3wTyUHYyMKIgty65qsr4ctQjOdtHjbNmqp9UejazDqgChsD9_tYEybLuVx14pSjh7X-DCThfmXYolDFcdNnp4Thbf2-3l0svUkvN0IQjKWUSRYjqv5FCQzzhwi_g1pft-XYwL3-w_l7p7CQMJ5kj-Aq9BK1Xj9pemt-l_Vt1vNc/s565/1000294289.png"
          alt="Sanzari Tourism Logo"
          className="w-36 md:w-44 h-auto object-contain animate-logo select-none pointer-events-none"
        />
      </div>
    </div>
  );
}
