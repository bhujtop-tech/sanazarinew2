'use client';

import React, { useState } from 'react';
import { Play, MousePointer2, ChevronDown, Sparkles } from 'lucide-react';

const Hero = () => {
  const videoId = "3fguQ-8wzkU";
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <section className="relative min-h-screen pt-32 pb-20 flex flex-col items-center justify-center overflow-hidden bg-[#1A1A2E]">
      {/* Background Micro-detailing */}
      <div className="absolute inset-0 z-0 opacity-20">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,#2A2A4E_0%,#1A1A2E_100%)]" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30" />
      </div>

      <div className="container mx-auto px-6 relative z-10 flex flex-col items-center">
        {/* Top Badge */}
        <div className="inline-flex items-center space-x-3 bg-white/[0.03] backdrop-blur-2xl border border-white/10 px-6 py-2.5 rounded-full mb-12 animate-in fade-in zoom-in duration-1000">
          <Sparkles className="w-4 h-4 text-[#F0C060] animate-pulse" />
          <span className="text-white/80 text-[10px] font-black tracking-[0.3em] uppercase">
            Experience the Unseen Kashmir
          </span>
        </div>

        {/* Cinematic Heading */}
        <div className="text-center mb-16">
          <p className="text-5xl md:text-8xl font-serif font-black text-white leading-[0.9] tracking-tighter mb-8">
            <span className="block animate-in slide-in-from-bottom-20 duration-1000 fill-mode-both">BEYOND THE</span>
            <span className="block italic text-transparent bg-clip-text bg-gradient-to-r from-[#F0C060] via-white to-[#D4860A] animate-text-gradient bg-[length:200%_auto] animate-in slide-in-from-bottom-20 duration-1000 delay-200 fill-mode-both">HORIZON</span>
          </p>
          <h1 className="text-white/50 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed animate-in fade-in duration-1000 delay-500 fill-mode-both">
            Kashmir private package from Bhuj: a 6-day private journey through the soul of the Himalayas.
          </h1>
        </div>

        {/* The Featured Video Container - Micro-detailed Frame */}
        <div className="relative w-full max-w-5xl group animate-in fade-in slide-in-from-bottom-20 duration-1000 delay-700 fill-mode-both">
          {/* External Frame/Glow */}
          <div className="absolute -inset-1 bg-gradient-to-r from-[#D4860A] via-[#F0C060] to-[#D4860A] rounded-[40px] blur opacity-20 group-hover:opacity-40 transition duration-1000" />
          
          <div className="relative aspect-video bg-[#0F0F1E] rounded-[36px] overflow-hidden border border-white/10 shadow-2xl shadow-black/60">
            {!isPlaying ? (
              <div 
                className="absolute inset-0 z-20 cursor-pointer group/play"
                onClick={() => setIsPlaying(true)}
              >
                {/* Video Placeholder Image */}
                <img 
                  src={`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`} 
                  alt="Kashmir Video" 
                  className="w-full h-full object-cover opacity-60 transition-transform duration-[2s] group-hover/play:scale-110"
                />
                
                {/* Centered Play Button */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl transition-all group-hover/play:scale-110 group-hover/play:bg-[#F0C060]">
                    <Play className="w-10 h-10 text-[#1A1A2E] fill-current ml-1" />
                  </div>
                </div>

                {/* Video Duration Badge */}
                <div className="absolute bottom-8 right-8 bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl text-white text-xs font-bold border border-white/10">
                   Watch the Journey · 3:45
                </div>
              </div>
            ) : (
              <iframe
                className="w-full h-full"
                src={`https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&rel=0`}
                title="Kashmir Journey"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>

          {/* Micro-detail: Floating pricing next to video */}
          <div className="absolute -bottom-10 -right-4 md:-right-10 bg-white p-6 md:p-8 rounded-[30px] shadow-2xl z-30 hidden md:block animate-bounce-slow">
             <span className="text-gray-400 text-[10px] font-black uppercase tracking-widest block mb-2">Package Starts At</span>
             <div className="flex items-baseline space-x-2">
                <span className="text-4xl font-black text-[#1A1A2E]">₹13,499</span>
                <span className="text-gray-400 text-xs font-bold">/pp</span>
             </div>
          </div>
        </div>

        {/* Bottom CTA Row */}
        <div className="mt-20 flex flex-col md:flex-row items-center gap-8 animate-in fade-in duration-1000 delay-1000 fill-mode-both">
           <a 
            href="https://wa.me/919999999999"
            className="group flex items-center space-x-4 bg-[#25D366] text-white px-10 py-5 rounded-2xl font-black text-xl transition-all hover:scale-105 active:scale-95 shadow-xl shadow-green-900/20"
          >
            <span>Start My Inquiry</span>
            <MousePointer2 className="w-6 h-6 animate-bounce-horizontal" />
          </a>
          
          <div className="flex items-center space-x-4 text-white/40">
             <div className="w-10 h-[1px] bg-white/10" />
             <span className="text-[10px] font-black uppercase tracking-widest">No Advance Payment Needed</span>
             <div className="w-10 h-[1px] bg-white/10" />
          </div>
        </div>
      </div>

      {/* Hero Section Rounded Bottom Micro-detail */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-[#FAFAF8] rounded-t-[100px] z-20" />

      <style jsx>{`
        .animate-text-gradient {
          background-size: 200% auto;
          animation: textGradient 6s linear infinite;
        }
        @keyframes textGradient {
          0% { background-position: 0% center; }
          100% { background-position: 200% center; }
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 3s infinite ease-in-out;
        }
        @keyframes bounce-horizontal {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(5px); }
        }
        .animate-bounce-horizontal {
          animation: bounce-horizontal 1s infinite;
        }
      `}</style>
    </section>
  );
};

export default Hero;
