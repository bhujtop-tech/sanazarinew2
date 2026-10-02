'use client';

import React from 'react';
import { PhoneCall, ArrowRight, MessageSquare } from 'lucide-react';

const FinalCTA = () => {
  return (
    <section id="contact" className="py-40 bg-[#1A1A2E] relative overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-[#F0C060] rounded-full blur-[200px] opacity-[0.03] translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-[#D4860A] rounded-full blur-[150px] opacity-[0.03] -translate-x-1/2 translate-y-1/2" />

      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-4xl mx-auto bg-white/[0.02] backdrop-blur-3xl border border-white/5 rounded-[60px] p-8 md:p-20 text-center">
          <span className="text-[#F0C060] font-black tracking-[0.5em] text-[10px] uppercase mb-10 block">
            LIMITED AVAILABILITY
          </span>
          
          <h2 className="text-4xl md:text-7xl font-serif font-black text-white mb-10 leading-[1.1]">
            Ready to write your <br />
            <span className="italic text-gray-500">Kashmir Story?</span>
          </h2>
          
          <p className="text-white/50 text-xl max-w-2xl mx-auto mb-16 leading-relaxed font-medium">
            Join us for a private, personalized journey. Our travel experts are ready to customize every detail for you.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <a 
              href="https://wa.me/919999999999"
              className="group relative w-full sm:w-auto bg-[#25D366] text-white px-12 py-6 rounded-2xl font-black text-xl flex items-center justify-center space-x-4 overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-green-900/40"
            >
              <div className="absolute inset-0 bg-white translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-500 opacity-20" />
              <MessageSquare className="w-6 h-6 fill-current" />
              <span>Chat on WhatsApp</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
            </a>
            
            <a 
              href="tel:+919999999999"
              className="w-full sm:w-auto bg-transparent border border-white/10 hover:border-white/30 text-white px-12 py-6 rounded-2xl font-black text-xl flex items-center justify-center space-x-4 transition-all hover:bg-white/5"
            >
              <PhoneCall className="w-6 h-6" />
              <span>Direct Call</span>
            </a>
          </div>

          <div className="mt-20 flex flex-wrap justify-center gap-10">
             <div className="flex flex-col items-center">
                <span className="text-white font-black text-3xl mb-1">24/7</span>
                <span className="text-white/30 text-[10px] uppercase font-black tracking-widest">Support</span>
             </div>
             <div className="w-[1px] h-12 bg-white/10" />
             <div className="flex flex-col items-center">
                <span className="text-white font-black text-3xl mb-1">100%</span>
                <span className="text-white/30 text-[10px] uppercase font-black tracking-widest">Private</span>
             </div>
             <div className="w-[1px] h-12 bg-white/10" />
             <div className="flex flex-col items-center">
                <span className="text-white font-black text-3xl mb-1">0%</span>
                <span className="text-white/30 text-[10px] uppercase font-black tracking-widest">Advance to Enquire</span>
             </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
