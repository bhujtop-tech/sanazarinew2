'use client';

import React from 'react';
import { Star, ShieldCheck, Truck, CreditCard, MessageCircle, Heart } from 'lucide-react';

const TrustBar = () => {
  const trusts = [
    { icon: <ShieldCheck className="w-5 h-5 text-[#2D5016]" />, text: "100+ Trips Done", sub: "Verified Operator" },
    { icon: <Star className="w-5 h-5 text-[#D4860A]" />, text: "4.9/5 Rating", sub: "Guest Excellence" },
    { icon: <Truck className="w-5 h-5 text-blue-600" />, text: "Private Cab Included", sub: "Personal Driver" },
    { icon: <CreditCard className="w-5 h-5 text-amber-600" />, text: "No Hidden Costs", sub: "Transparent Pricing" },
    { icon: <MessageCircle className="w-5 h-5 text-green-600" />, text: "Gujarati & Hindi", sub: "Language Support" },
  ];

  return (
    <div className="bg-[#FAFAF8] py-12 relative overflow-hidden border-y border-gray-100">
      <div className="container mx-auto px-6">
        <div className="flex overflow-x-auto hide-scrollbar -mx-6 px-6 space-x-6 md:justify-center md:space-x-12">
          {trusts.map((item, index) => (
            <div 
              key={index}
              className="group flex items-center space-x-5 bg-white border border-gray-100 rounded-[30px] p-4 pr-10 shadow-sm flex-shrink-0 transition-all hover:shadow-xl hover:-translate-y-1"
            >
              <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center transition-colors group-hover:bg-[#1A1A2E] group-hover:text-white">
                {item.icon}
              </div>
              <div className="flex flex-col">
                <span className="text-[#1A1A2E] text-sm font-black whitespace-nowrap tracking-tight">
                  {item.text}
                </span>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest whitespace-nowrap">
                  {item.sub}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <style jsx>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
      `}</style>
    </div>
  );
};

export default TrustBar;
