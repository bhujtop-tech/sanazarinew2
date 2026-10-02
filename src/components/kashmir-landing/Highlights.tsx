'use client';

import React from 'react';
import { Moon, Car, Utensils, Mountain, IndianRupee, Users, ShieldCheck } from 'lucide-react';

const Highlights = () => {
  const highlights = [
    { icon: <Moon />, value: "5 Nights", label: "Heritage Boutique Stays", info: "A-Class Hotels" },
    { icon: <Car />, value: "Private Cab", label: "Etios / Innova Crysta", info: "Personal Driver" },
    { icon: <Utensils />, value: "Half Board", label: "Breakfast & Dinner", info: "Traditional Wazwan" },
    { icon: <Mountain />, value: "4 Destinations", label: "Srinagar, Sonmarg, Gulmarg", info: "Hidden Valleys" },
    { icon: <IndianRupee />, value: "₹13,499", label: "Premium Value", info: "All Taxes Incl." },
    { icon: <Users />, value: "4+ Group", label: "Family & Private", info: "Customized Pace" },
  ];

  return (
    <section id="highlights" className="py-32 bg-[#FAFAF8] relative overflow-hidden">
      {/* Micro-detail: Background Grid Pattern */}
      <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(#1A1A2E 1px, transparent 0)', backgroundSize: '40px 40px' }} />

      <div className="container mx-auto px-6 relative z-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-24 gap-12">
          <div className="max-w-3xl">
            <div className="flex items-center space-x-3 mb-6">
              <ShieldCheck className="w-5 h-5 text-[#2D5016]" />
              <span className="text-[#2D5016] font-black tracking-[0.4em] text-[10px] uppercase">
                100% SECURE & VERIFIED
              </span>
            </div>
            <h2 className="text-4xl md:text-8xl font-serif font-black text-[#1A1A2E] leading-[0.95] tracking-tighter">
              Everything you need <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1A1A2E] via-gray-400 to-[#1A1A2E]">for the soul.</span>
            </h2>
          </div>
          <div className="lg:max-w-xs">
            <p className="text-gray-400 font-bold text-lg leading-relaxed mb-6">
              No hidden costs. No compromises. Just pure, unadulterated Kashmir.
            </p>
            <div className="h-[2px] w-12 bg-[#F0C060] rounded-full" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {highlights.map((item, index) => (
            <div 
              key={index}
              className="group bg-white p-12 rounded-[50px] border border-gray-100/50 flex flex-col items-start transition-all duration-700 hover:shadow-[0_60px_100px_-20px_rgba(0,0,0,0.08)] hover:-translate-y-4 relative overflow-hidden"
            >
              {/* Micro-detail: Subtle Card Glow */}
              <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-[#F0C060]/10 to-transparent rounded-full translate-x-10 -translate-y-10 blur-2xl group-hover:scale-150 transition-transform duration-1000" />
              
              <div className="relative w-16 h-16 bg-gray-50 border border-gray-100 rounded-3xl flex items-center justify-center text-[#1A1A2E] mb-12 group-hover:bg-[#1A1A2E] group-hover:text-white group-hover:rotate-[10deg] transition-all duration-500 shadow-sm">
                {React.cloneElement(item.icon as React.ReactElement, { className: "w-7 h-7 stroke-[1.5]" })}
              </div>
              
              <div className="mb-4">
                <span className="text-[#D4860A] text-[9px] font-black uppercase tracking-[0.2em] mb-2 block">{item.info}</span>
                <h3 className="text-3xl font-black text-[#1A1A2E] tracking-tight group-hover:translate-x-2 transition-transform duration-500">
                  {item.value}
                </h3>
              </div>
              
              <p className="text-gray-400 font-bold text-[11px] uppercase tracking-widest group-hover:translate-x-2 transition-transform duration-500 delay-75">
                {item.label}
              </p>

              {/* Micro-detail: Bottom Accent Bar */}
              <div className="absolute bottom-0 left-0 h-[3px] bg-[#F0C060] transition-all duration-500 w-0 group-hover:w-full" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Highlights;
