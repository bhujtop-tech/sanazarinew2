'use client';

import React from 'react';
import { MapPin, Camera, Coffee, Sparkles, Navigation2, Clock } from 'lucide-react';

const Itinerary = () => {
  const days = [
    {
      day: 1,
      title: "Srinagar Arrival",
      time: "10:00 AM",
      stops: ["Airport Transfer", "Houseboat Check-in", "Sunset Shikara"],
      image: "https://images.unsplash.com/photo-1598324789736-4861f89564a0?w=800&auto=format&fit=crop",
      desc: "Touch down in paradise. Your private concierge awaits at the airport for a seamless transition to the floating marvels of Dal Lake."
    },
    {
      day: 2,
      title: "The Mughal Legacy",
      time: "09:30 AM",
      stops: ["Nishat Bagh", "Old City Heritage", "Shankaracharya"],
      image: "https://images.unsplash.com/photo-1591383329064-32598348b4e7?w=800&auto=format&fit=crop",
      desc: "Walk through history in the terraced Mughal Gardens, where architecture meets the serene horizon of Zabarwan mountains."
    },
    {
      day: 3,
      title: "Meadows of Gold",
      time: "08:00 AM",
      stops: ["Sonmarg Valley", "Thajiwas Glacier", "River Rafting"],
      image: "https://images.unsplash.com/photo-1581791538302-03537b9c97bf?w=800&auto=format&fit=crop",
      desc: "Drive through the scenic Sindh Valley to Sonmarg. Feel the crisp mountain air as you explore the Thajiwas Glacier."
    },
    {
      day: 4,
      title: "Alpine Grandeur",
      time: "08:30 AM",
      stops: ["Gulmarg Gondola", "Apharwat Peak", "St. Mary's Church"],
      image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop",
      desc: "Rise above 13,000 ft on the world's highest cable car. Gulmarg offers a winter wonderland like no other."
    },
    {
      day: 5,
      title: "Pastoral Serenity",
      time: "08:30 AM",
      stops: ["Pahalgam Valley", "Aru Valley", "Lidder River Walk"],
      image: "https://images.unsplash.com/photo-1512789170642-4b9ef4478168?w=800&auto=format&fit=crop",
      desc: "The Valley of Shepherds. Find peace along the Lidder River and trek through the untouched pine forests of Aru."
    },
    {
      day: 6,
      title: "Morning Farewell",
      time: "09:00 AM",
      stops: ["Souvenir Shopping", "Kashmiri Kahwa", "Airport Drop"],
      image: "https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=800&auto=format&fit=crop",
      desc: "A final cup of Kahwa before we escort you back. Take home the soul of Kashmir in your memories."
    }
  ];

  return (
    <section id="itinerary" className="py-40 bg-white relative overflow-hidden">
      {/* Micro-detail: Vertical Animated Line on side */}
      <div className="absolute left-0 top-0 bottom-0 w-[1px] bg-gradient-to-b from-transparent via-[#F0C060]/20 to-transparent" />

      <div className="container mx-auto px-6">
        <div className="flex flex-col items-center text-center mb-32">
          <div className="flex items-center space-x-3 mb-6 bg-gray-50 px-5 py-2 rounded-full border border-gray-100">
            <Navigation2 className="w-4 h-4 text-[#D4860A] fill-current" />
            <span className="text-[#D4860A] font-black tracking-[0.4em] text-[9px] uppercase">
              THE JOURNEY MAP
            </span>
          </div>
          <h2 className="text-5xl md:text-8xl font-serif font-black text-[#1A1A2E] mb-10 leading-none tracking-tighter">
            Six days of <br />
            <span className="italic text-gray-300">pure discovery.</span>
          </h2>
          <div className="flex items-center space-x-4">
             <div className="w-16 h-[1px] bg-gray-200" />
             <div className="w-3 h-3 rounded-full border-2 border-[#F0C060]" />
             <div className="w-16 h-[1px] bg-gray-200" />
          </div>
        </div>

        <div className="space-y-40">
          {days.map((day, index) => (
            <div 
              key={index} 
              className={`flex flex-col lg:flex-row items-center gap-16 lg:gap-32 ${index % 2 !== 0 ? 'lg:flex-row-reverse' : ''}`}
            >
              {/* Image Side - Micro-detailing on frame */}
              <div className="w-full lg:w-1/2 relative group">
                <div className="absolute -inset-4 border border-gray-100 rounded-[50px] pointer-events-none group-hover:inset-0 transition-all duration-700" />
                <div className="relative overflow-hidden rounded-[40px] shadow-2xl">
                  <img 
                    src={day.image} 
                    alt={day.title}
                    className="w-full h-[500px] object-cover transition-transform duration-[1.5s] group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A2E]/80 via-transparent to-transparent opacity-60" />
                  
                  {/* Floating Day Badge */}
                  <div className="absolute top-10 left-10 flex flex-col items-center bg-white/10 backdrop-blur-xl border border-white/20 p-4 rounded-3xl text-white">
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60">DAY</span>
                    <span className="text-4xl font-serif font-black">{day.day}</span>
                  </div>
                </div>
              </div>

              {/* Content Side */}
              <div className="w-full lg:w-1/2">
                 <div className="flex items-center space-x-6 mb-8">
                   <div className="bg-[#1A1A2E] text-white px-5 py-2 rounded-2xl flex items-center space-x-3 shadow-xl">
                      <Clock className="w-4 h-4 text-[#F0C060]" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{day.time}</span>
                   </div>
                   <div className="h-[1px] flex-grow bg-gray-100" />
                 </div>
                 
                 <h3 className="text-4xl md:text-6xl font-serif font-black text-[#1A1A2E] mb-8 leading-tight tracking-tighter">
                   {day.title}
                 </h3>
                 
                 <p className="text-gray-500 text-xl mb-12 leading-relaxed font-medium">
                   {day.desc}
                 </p>

                 <div className="flex flex-wrap gap-4">
                   {day.stops.map((stop, i) => (
                     <div key={i} className="flex items-center space-x-3 bg-gray-50/50 hover:bg-white px-6 py-4 rounded-2xl border border-gray-100 transition-all duration-300 group hover:shadow-lg hover:-translate-y-1">
                       <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#D4860A] shadow-sm">
                          <Sparkles className="w-4 h-4" />
                       </div>
                       <span className="text-xs font-black text-[#1A1A2E] uppercase tracking-wider">{stop}</span>
                     </div>
                   ))}
                 </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Itinerary;
