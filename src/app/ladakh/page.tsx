'use client';

import React, { useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';

export default function LadakhLandingPage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.playbackRate = 0.45; // Premium cinematic slow motion
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#07090e] text-[#f8fafc] font-sans overflow-hidden select-none md:max-w-md md:mx-auto md:shadow-[0_0_80px_rgba(0,0,0,0.9)] md:border-x md:border-white/5 relative flex flex-col justify-between">
      
      {/* Premium Cinematic Styling and Animations */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes slow-pan {
          0% { transform: scale(1.06) translateY(-1%); }
          100% { transform: scale(1) translateY(0); }
        }
        @keyframes premium-reveal {
          0% { opacity: 0; transform: translateY(15px); filter: blur(8px); }
          100% { opacity: 1; transform: translateY(0); filter: blur(0); }
        }
        .animate-pan {
          animation: slow-pan 3.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-reveal {
          animation: premium-reveal 1.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .glass-premium {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.06);
        }
      `}} />

      {/* Cinematic Background Layer */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {/* Widescreen Movie Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090e] via-[#07090e]/15 to-[#07090e]/85 z-10 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#07090e]/40 via-transparent to-[#07090e]/40 z-10 pointer-events-none" />
        
        <video
          ref={videoRef}
          src="/IMG_3389.MOV.mp4"
          playsInline
          muted
          autoPlay
          loop
          preload="auto"
          className="w-full h-full object-cover animate-pan"
        />

        {/* Ambient Warm Sunset Backlight */}
        <div className="absolute bottom-[-10%] right-[-10%] w-[350px] h-[350px] bg-amber-500/[0.04] rounded-full blur-[120px] pointer-events-none z-10" />
      </div>

      {/* Refined, Highly Elegant Minimalist Top Header */}
      <header className="relative z-20 w-full pt-10 px-6 text-center select-none animate-reveal">
        <span className="text-[9px] font-medium uppercase tracking-[0.45em] text-white/40 block">
          SANZARI LUXURY EXPEDITIONS
        </span>
        <div className="w-6 h-[1px] bg-amber-500/30 mx-auto mt-2.5 rounded-full" />
      </header>

      {/* 
        Sleek, bottom-aligned interface. 
        Highly professional cinematic framing keeps the center completely unobstructed for the video subject.
      */}
      <main className="relative z-20 flex-1 flex flex-col justify-end px-6 pb-16 select-none animate-reveal">
        <div className="space-y-6">
          
          {/* Minimalist Micro-Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-premium text-amber-400 text-[8px] font-extrabold uppercase tracking-[0.25em] shadow-2xl">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-amber-500/20" />
            <span>Trans-Himalayan Private Expedition</span>
          </div>
          
          {/* Premium High-Contrast Typography */}
          <div className="space-y-2">
            <span className="text-[9px] font-bold text-white/40 uppercase tracking-[0.45em] block pl-1">
              EPISODE I • LEH-LADAKH
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-[0.95] uppercase text-white select-text">
              KUTCH TO <br/>
              <span className="font-light tracking-wide text-amber-400">LADAKH</span>
            </h1>
          </div>

          {/* Description - Elite Copy, highly polished spacing */}
          <p className="text-[#94a3b8] text-xs md:text-sm font-light leading-relaxed max-w-xs pl-0.5 select-text">
            Traverse ancient salt flats, conquer high-altitude passes, and experience pure Himalayan tranquility on a custom, fully curated luxury expedition.
          </p>

        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-20 py-4 px-6 text-center select-none bg-gradient-to-t from-[#07090e] to-transparent">
        <span className="text-white/20 text-[7px] uppercase tracking-[0.25em] leading-none block">
          © 2026 Sanzari Tourism • Privé Services
        </span>
      </footer>
    </div>
  );
}
