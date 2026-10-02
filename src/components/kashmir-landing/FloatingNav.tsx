'use client';

import React from 'react';
import { Home, Map, MessageSquare, Star, User } from 'lucide-react';

const FloatingNav = () => {
  const navItems = [
    { icon: <Home className="w-5 h-5" />, label: "Home", href: "#" },
    { icon: <Map className="w-5 h-5" />, label: "Plan", href: "#itinerary" },
    { icon: <MessageSquare className="w-5 h-5" />, label: "Chat", href: "https://wa.me/919999999999", highlight: true },
    { icon: <Star className="w-5 h-5" />, label: "Reviews", href: "#reviews" },
    { icon: <User className="w-5 h-5" />, label: "Contact", href: "#contact" },
  ];

  return (
    <div className="md:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] w-[90%] max-w-[400px]">
      <nav className="bg-[#1A1A2E]/60 backdrop-blur-3xl border border-white/10 rounded-[30px] p-2 flex items-center justify-between shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
        {navItems.map((item, index) => (
          <a 
            key={index} 
            href={item.href}
            className={`flex flex-col items-center justify-center p-3 rounded-2xl transition-all relative ${
              item.highlight 
                ? 'bg-[#25D366] text-white -translate-y-4 scale-125 shadow-lg shadow-green-500/40' 
                : 'text-white/60 hover:text-white'
            }`}
          >
            {item.icon}
            {!item.highlight && <span className="text-[10px] font-bold mt-1 uppercase tracking-tighter">{item.label}</span>}
            
            {item.highlight && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
              </span>
            )}
          </a>
        ))}
      </nav>
    </div>
  );
};

export default FloatingNav;
