'use client';

import React from 'react';
import { Instagram, Facebook, Twitter } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-white py-16 border-t border-gray-50">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-center md:items-start space-y-12 md:space-y-0">
          {/* Logo & Tagline */}
          <div className="text-center md:text-left max-w-xs">
            <span className="text-2xl font-bold text-[#1A1A2E] font-serif block mb-4">
              Kashmir Travels
            </span>
            <p className="text-[#2C2C2A]/60 text-sm leading-relaxed">
              Turning your Kashmir dream into reality with private, premium and personalized tour experiences.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-col items-center md:items-start space-y-4">
            <h4 className="font-bold text-[#1A1A2E] mb-2 uppercase tracking-widest text-xs">Navigation</h4>
            <a href="#highlights" className="text-sm text-[#2C2C2A]/70 hover:text-[#D4860A] transition-colors">Package</a>
            <a href="#itinerary" className="text-sm text-[#2C2C2A]/70 hover:text-[#D4860A] transition-colors">Itinerary</a>
            <a href="#reviews" className="text-sm text-[#2C2C2A]/70 hover:text-[#D4860A] transition-colors">Reviews</a>
            <a href="#contact" className="text-sm text-[#2C2C2A]/70 hover:text-[#D4860A] transition-colors">Contact</a>
          </div>

          {/* Socials */}
          <div className="flex flex-col items-center md:items-end space-y-6">
            <h4 className="font-bold text-[#1A1A2E] mb-2 uppercase tracking-widest text-xs">Connect</h4>
            <div className="flex space-x-4">
              <a href="#" className="w-10 h-10 rounded-full bg-[#FAFAF8] flex items-center justify-center text-[#1A1A2E] hover:bg-[#D4860A] hover:text-white transition-all">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full bg-[#FAFAF8] flex items-center justify-center text-[#1A1A2E] hover:bg-[#D4860A] hover:text-white transition-all">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="w-10 h-10 rounded-full bg-[#FAFAF8] flex items-center justify-center text-[#1A1A2E] hover:bg-[#D4860A] hover:text-white transition-all">
                <Twitter className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-16 pt-8 border-t border-gray-100 text-center">
          <p className="text-[#2C2C2A]/40 text-xs">
            © {new Date().getFullYear()} Kashmir Travels. All rights reserved. Managed by Sanazari Tourism.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
