'use client';

import React from 'react';
import { Star, Quote } from 'lucide-react';

const Testimonials = () => {
  const reviews = [
    {
      text: "The shikara ride at sunset was surreal. Everything was arranged so perfectly that we didn't have to worry about a single thing. Truly paradise!",
      name: "Rahul Shah",
      city: "Ahmedabad",
      type: "Family Voyage",
      rating: 5
    },
    {
      text: "Coming from Surat, we were worried about the food, but the team arranged amazing meals. The Gulmarg Gondola was the highlight of our honeymoon.",
      name: "Priya & Amit",
      city: "Surat",
      type: "Honeymoon",
      rating: 5
    },
    {
      text: "We were a group of 12 people. Managing such a large group in the mountains is hard, but Sanazari made it look easy. Professional and warm.",
      name: "Neeraj Patel",
      city: "Baroda",
      type: "Group Expedition",
      rating: 5
    }
  ];

  return (
    <section id="reviews" className="py-40 bg-[#FAFAF8] overflow-hidden">
      <div className="container mx-auto px-6">
        <div className="flex flex-col lg:flex-row items-end justify-between mb-24 gap-10">
          <div className="max-w-2xl">
            <span className="text-[#D4860A] font-black tracking-[0.4em] text-[10px] uppercase mb-6 block">
              GUEST STORIES
            </span>
            <h2 className="text-4xl md:text-7xl font-serif font-black text-[#1A1A2E] leading-tight">
              Shared <span className="italic text-gray-400">memories</span> from the valley
            </h2>
          </div>
          <div className="flex items-center space-x-4">
             <div className="flex -space-x-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="w-16 h-16 rounded-full border-4 border-[#FAFAF8] bg-gray-200" />
                ))}
             </div>
             <div>
                <p className="font-black text-[#1A1A2E] text-lg">4.9/5 Rating</p>
                <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Based on 500+ trips</p>
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {reviews.map((review, index) => (
            <div 
              key={index} 
              className="bg-white p-12 rounded-[50px] shadow-[0_20px_50px_rgba(0,0,0,0.03)] border border-gray-100 flex flex-col justify-between transition-all duration-500 hover:shadow-[0_40px_80px_rgba(0,0,0,0.06)] group"
            >
              <div>
                <Quote className="w-12 h-12 text-[#F0C060] mb-8 opacity-20 group-hover:opacity-100 transition-opacity" />
                <div className="flex mb-6">
                  {[...Array(review.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-[#D4860A] text-[#D4860A]" />
                  ))}
                </div>
                <p className="text-[#1A1A2E] text-xl font-medium italic leading-relaxed mb-10">
                  "{review.text}"
                </p>
              </div>
              
              <div className="flex items-center space-x-4 pt-8 border-t border-gray-50">
                <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center font-serif font-black text-[#1A1A2E] text-xl">
                  {review.name[0]}
                </div>
                <div>
                  <h4 className="font-black text-[#1A1A2E]">{review.name}</h4>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{review.city} · {review.type}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
