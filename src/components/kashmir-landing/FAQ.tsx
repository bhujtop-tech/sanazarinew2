'use client';

import React, { useState } from 'react';
import { Plus, Minus } from 'lucide-react';

const FAQItem = ({ question, answer, isOpen, onClick }: { question: string, answer: string, isOpen: boolean, onClick: () => void }) => {
  return (
    <div className="border-b border-gray-100 last:border-0">
      <button 
        className="w-full py-6 flex items-center justify-between text-left focus:outline-none group"
        onClick={onClick}
      >
        <span className={`text-lg font-bold pr-8 transition-colors ${isOpen ? 'text-[#D4860A]' : 'text-[#1A1A2E]'}`}>
          {question}
        </span>
        <div className={`flex-shrink-0 w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center transition-all ${isOpen ? 'bg-[#D4860A] border-[#D4860A] text-white rotate-180' : 'text-gray-400 group-hover:border-gray-400'}`}>
          {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </div>
      </button>
      <div 
        className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-96 opacity-100 pb-6' : 'max-h-0 opacity-0'}`}
      >
        <p className="text-[#2C2C2A]/80 leading-relaxed text-sm md:text-base">
          {answer}
        </p>
      </div>
    </div>
  );
};

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      question: "Is Kashmir safe for families and first-timers?",
      answer: "Kashmir is very safe for tourists. We have taken 100+ trips including families with kids and senior citizens. We customize the itinerary based on your comfort."
    },
    {
      question: "Is ₹13,499 the final price?",
      answer: "The price is approximate and may vary by season, hotel choice, and group size. Peak season (May-June, Oct-Nov) prices are slightly higher. Contact us for exact quote with your dates."
    },
    {
      question: "What is the minimum group size?",
      answer: "Minimum 4 persons for this package. For couples, we have special couple packages — ask us for details."
    },
    {
      question: "Are flight or train tickets included?",
      answer: "No, flight/train is not included. We handle everything from Srinagar airport/station to drop back. We can help you find good flight options on request."
    },
    {
      question: "What if I want to customize the itinerary?",
      answer: "100% customizable. We can add/remove days, upgrade hotels, add adventure activities, or create a special honeymoon or senior-friendly plan."
    },
    {
      question: "What is the best time to visit Kashmir?",
      answer: "Snow: Dec-Feb. Tulips & spring: March-May. Greenery: July-Sept. Autumn colors: Oct-Nov. Each season is beautiful — we'll help you choose."
    }
  ];

  return (
    <section className="py-20 bg-[#FAFAF8]">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="text-center mb-16">
          <span className="text-[#D4860A] font-bold tracking-widest text-xs uppercase mb-3 block">
            COMMON QUESTIONS
          </span>
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#1A1A2E]">
            Frequently asked questions
          </h2>
        </div>

        <div className="bg-white rounded-3xl p-6 md:p-10 shadow-sm border border-gray-100">
          {faqs.map((faq, index) => (
            <FAQItem 
              key={index}
              question={faq.question}
              answer={faq.answer}
              isOpen={openIndex === index}
              onClick={() => setOpenIndex(openIndex === index ? null : index)}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FAQ;
