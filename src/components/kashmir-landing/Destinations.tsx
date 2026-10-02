'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';

const Destinations = () => {
  const packages = [
    { name: "Kashmir", icon: "🏔️", duration: "5N/6D", price: "₹13,499", active: true, img: "https://images.unsplash.com/photo-1598324789736-4861f89564a0?w=800&auto=format&fit=crop" },
    { name: "Ladakh", icon: "🐪", duration: "Manali to Leh", price: "Enquire", active: false, img: "https://images.unsplash.com/photo-1581791538302-03537b9c97bf?w=800&auto=format&fit=crop" },
    { name: "Himachal", icon: "🌲", duration: "The High Peaks", price: "Enquire", active: false, img: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop" },
    { name: "Rajasthan", icon: "🏰", duration: "Royal Heritage", price: "Enquire", active: false, img: "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&auto=format&fit=crop" },
    { name: "Goa", icon: "🏖️", duration: "Tropical Escapes", price: "Enquire", active: false, img: "https://images.unsplash.com/photo-1512789170642-4b9ef4478168?w=800&auto=format&fit=crop" },
  ];

  return (
    <section className="py-40 bg-white">
      <div className="container mx-auto px-6">
        <div className="flex flex-col lg:flex-row items-end justify-between mb-24 gap-10">
          <div className="max-w-2xl">
             <span className="text-[#D4860A] font-black tracking-[0.4em] text-[10px] uppercase mb-6 block">
              OUR PORTFOLIO
            </span>
            <h2 className="text-4xl md:text-7xl font-serif font-black text-[#1A1A2E] leading-tight">
              Beyond the <span className="italic text-gray-400">valley</span>
            </h2>
          </div>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-[0.3em] max-w-[200px]">
            We provide luxury experiences across the Indian subcontinent.
          </p>
        </div>

        <div className="flex overflow-x-auto hide-scrollbar -mx-6 px-6 space-x-10 pb-10">
          {packages.map((pkg, index) => (
            <div 
              key={index} 
              className={`flex-shrink-0 w-[400px] group cursor-pointer relative overflow-hidden rounded-[60px] aspect-[4/5] ${pkg.active ? 'opacity-100' : 'opacity-60 hover:opacity-100 transition-opacity'}`}
            >
              {/* Image */}
              <img 
                src={pkg.img} 
                alt={pkg.name} 
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-[2s] group-hover:scale-110"
              />
              
              {/* Premium Gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A2E] via-transparent to-transparent opacity-80" />
              
              {/* Content */}
              <div className="absolute bottom-0 left-0 right-0 p-12 translate-y-4 group-hover:translate-y-0 transition-transform duration-700">
                <div className="flex items-center justify-between mb-6">
                   <span className="text-white/40 font-black text-xs uppercase tracking-widest">{pkg.duration}</span>
                   <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center text-white backdrop-blur-md group-hover:bg-[#F0C060] group-hover:border-[#F0C060] group-hover:text-[#1A1A2E] transition-all">
                      <ArrowUpRight className="w-5 h-5" />
                   </div>
                </div>
                <h3 className="text-5xl font-serif font-black text-white mb-2">{pkg.name}</h3>
                <p className="text-[#F0C060] font-black text-lg tracking-widest">{pkg.price}</p>
                
                {pkg.active && (
                  <div className="absolute top-12 right-12 bg-[#F0C060] text-[#1A1A2E] text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest">
                    ACTIVE NOW
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
          -webkit-overflow-scrolling: touch;
        }
      `}</style>
    </section>
  );
};

export default Destinations;
