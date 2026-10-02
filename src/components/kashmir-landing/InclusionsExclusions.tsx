'use client';

import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

const InclusionsExclusions = () => {
  const inclusions = [
    "Pickup & drop (airport/station)",
    "Private cab — Sedan or SUV",
    "5 nights hotel stay (2★ Deluxe)",
    "Breakfast + Dinner daily",
    "Full sightseeing as per itinerary",
    "Professional driver throughout",
  ];

  const exclusions = [
    "Flight / train tickets",
    "Gondola, Shikara, Horse ride",
    "Entry / monument tickets",
    "Personal expenses & shopping",
    "Adventure activities",
    "Lunch",
  ];

  return (
    <section className="py-40 bg-[#FAFAF8] relative overflow-hidden">
      {/* Background patterns */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[30vw] font-black text-black/[0.01] pointer-events-none select-none">
        DETAILS
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-24">
          <span className="text-[#D4860A] font-black tracking-[0.4em] text-[10px] uppercase mb-6 block">
            THE FINE PRINT
          </span>
          <h2 className="text-4xl md:text-7xl font-serif font-black text-[#1A1A2E] leading-tight">
            What's <span className="italic text-gray-400">inside?</span>
          </h2>
        </div>

        <div className="grid lg:grid-cols-2 gap-10 max-w-6xl mx-auto">
          {/* Inclusions */}
          <div className="bg-white rounded-[50px] p-12 md:p-16 shadow-[0_40px_80px_rgba(0,0,0,0.03)] border border-gray-100 flex flex-col">
            <div className="flex items-center space-x-4 mb-12">
               <div className="w-14 h-14 rounded-2xl bg-[#F0F7EE] flex items-center justify-center text-[#2D5016]">
                  <CheckCircle2 className="w-7 h-7" />
               </div>
               <h3 className="text-3xl font-black text-[#1A1A2E]">The Inclusions</h3>
            </div>
            
            <ul className="space-y-6">
              {inclusions.map((item, index) => (
                <li key={index} className="flex items-center space-x-4 group">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#2D5016] group-hover:scale-150 transition-transform" />
                  <span className="text-gray-600 font-medium text-lg">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Exclusions */}
          <div className="bg-white rounded-[50px] p-12 md:p-16 shadow-[0_40px_80px_rgba(0,0,0,0.03)] border border-gray-100 flex flex-col opacity-80 hover:opacity-100 transition-opacity">
            <div className="flex items-center space-x-4 mb-12">
               <div className="w-14 h-14 rounded-2xl bg-[#FFF1F1] flex items-center justify-center text-[#991B1B]">
                  <XCircle className="w-7 h-7" />
               </div>
               <h3 className="text-3xl font-black text-[#1A1A2E]">The Exclusions</h3>
            </div>
            
            <ul className="space-y-6">
              {exclusions.map((item, index) => (
                <li key={index} className="flex items-center space-x-4 group">
                  <div className="w-1.5 h-1.5 rounded-full bg-gray-200 group-hover:bg-[#991B1B] transition-colors" />
                  <span className="text-gray-400 font-medium text-lg group-hover:text-gray-600 transition-colors">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

export default InclusionsExclusions;
