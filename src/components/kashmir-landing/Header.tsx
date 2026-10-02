'use client';

import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowRight, Circle } from 'lucide-react';

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
      const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
      const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrolled = (winScroll / height) * 100;
      setScrollProgress(scrolled);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Curated Package', href: '#highlights' },
    { name: 'The Itinerary', href: '#itinerary' },
    { name: 'Guest Reviews', href: '#reviews' },
  ];

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-700 ${
        isScrolled 
          ? 'bg-[#1A1A2E]/80 backdrop-blur-2xl border-b border-white/5 py-3' 
          : 'bg-transparent py-8'
      }`}
    >
      {/* Micro-detail: Scroll Progress Bar */}
      <div 
        className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-[#D4860A] via-[#F0C060] to-[#D4860A] transition-all duration-300 z-50"
        style={{ width: `${scrollProgress}%` }}
      />

      <div className="container mx-auto px-6 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-[#D4860A] to-[#F0C060] rounded-xl blur opacity-25 group-hover:opacity-75 transition duration-1000 group-hover:duration-200" />
            <div className="relative w-11 h-11 bg-white/[0.05] border border-white/10 backdrop-blur-md rounded-xl flex items-center justify-center font-serif text-[#F0C060] font-black text-2xl shadow-2xl">
              K
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-xl md:text-2xl font-black tracking-tighter text-white font-serif leading-none">
              KASHMIR <span className="text-[#F0C060]">TRAVELS</span>
            </span>
            <div className="flex items-center space-x-2 mt-1">
               <Circle className="w-1.5 h-1.5 fill-[#25D366] text-[#25D366] animate-pulse" />
               <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/40">Live Inquiries Open</span>
            </div>
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center space-x-12">
          {navLinks.map((link) => (
            <a 
              key={link.name} 
              href={link.href}
              className="group relative text-[11px] font-black tracking-[0.3em] uppercase text-white/50 hover:text-[#F0C060] transition-colors"
            >
              {link.name}
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-[1px] bg-[#F0C060] transition-all group-hover:w-full" />
            </a>
          ))}
          
          <div className="h-8 w-[1px] bg-white/10 mx-2" />

          <a 
            href="https://wa.me/919999999999"
            className="group relative flex items-center space-x-3 bg-white/[0.05] border border-white/10 text-white px-8 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all hover:bg-white hover:text-[#1A1A2E] hover:scale-105 active:scale-95 overflow-hidden shadow-2xl shadow-black/40"
          >
            <div className="absolute inset-0 bg-[#F0C060] translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-500 opacity-20" />
            <span className="relative z-10">Request Brochure</span>
            <ArrowRight className="relative z-10 w-4 h-4 group-hover:translate-x-2 transition-transform" />
          </a>
        </nav>

        {/* Mobile Menu Toggle */}
        <button 
          className="lg:hidden w-11 h-11 bg-white/[0.05] border border-white/10 rounded-xl flex items-center justify-center text-white"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu - Pro Overlay */}
      <div className={`lg:hidden fixed inset-0 bg-[#1A1A2E] z-[-1] transition-all duration-[0.8s] cubic-bezier(0.8, 0, 0.2, 1) ${isMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="absolute inset-0 opacity-10 pointer-events-none">
           <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]" />
        </div>
        <div className="h-full flex flex-col justify-center px-12 space-y-12">
          {navLinks.map((link, i) => (
            <a 
              key={link.name} 
              href={link.href}
              className={`group flex items-center justify-between text-4xl font-serif font-black text-white transform transition-all duration-700 delay-${i * 100} ${isMenuOpen ? 'translate-x-0' : 'translate-x-20'}`}
              onClick={() => setIsMenuOpen(false)}
            >
              <span>{link.name}</span>
              <ArrowRight className="w-8 h-8 opacity-0 group-hover:opacity-100 -translate-x-10 group-hover:translate-x-0 transition-all" />
            </a>
          ))}
          <div className="pt-12">
            <a 
              href="https://wa.me/919999999999"
              className="block bg-gradient-to-r from-[#D4860A] to-[#F0C060] text-[#1A1A2E] text-center py-6 rounded-[30px] font-black text-xl shadow-2xl shadow-[#D4860A]/40"
              onClick={() => setIsMenuOpen(false)}
            >
              BOOK PARADISE NOW
            </a>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
