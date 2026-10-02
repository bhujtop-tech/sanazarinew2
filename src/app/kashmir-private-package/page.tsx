import React from 'react';
import { Metadata } from 'next';
import Header from '@/components/kashmir-landing/Header';
import Hero from '@/components/kashmir-landing/Hero';
import TrustBar from '@/components/kashmir-landing/TrustBar';
import Highlights from '@/components/kashmir-landing/Highlights';
import Itinerary from '@/components/kashmir-landing/Itinerary';
import InclusionsExclusions from '@/components/kashmir-landing/InclusionsExclusions';
import Destinations from '@/components/kashmir-landing/Destinations';
import Testimonials from '@/components/kashmir-landing/Testimonials';
import FAQ from '@/components/kashmir-landing/FAQ';
import FinalCTA from '@/components/kashmir-landing/FinalCTA';
import Footer from '@/components/kashmir-landing/Footer';
import FloatingNav from '@/components/kashmir-landing/FloatingNav';

export const metadata: Metadata = {
  title: "Kashmir Private Package — Paradise on Earth | Kashmir Travels",
  description: "5 Nights / 6 Days Private Kashmir tour package starting at ₹13,499. Includes Srinagar, Sonmarg, Gulmarg, Pahalgam. Private cab and hotels included.",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0",
};

const KashmirLandingPage = () => {
  return (
    <main className="min-h-screen bg-[#FAFAF8] selection:bg-[#F0C060] selection:text-[#1A1A2E]">
      {/* Google Fonts Preconnect & Styles */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap" rel="stylesheet" />
      
      <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --font-playfair: 'Playfair Display', serif;
          --font-dm-sans: 'DM Sans', sans-serif;
        }
        h1, h2, h3, .font-serif {
          font-family: var(--font-playfair);
        }
        body, p, span, div, .font-sans {
          font-family: var(--font-dm-sans);
        }
        html {
          scroll-behavior: smooth;
        }
        
        /* Micro-detail: Custom Scrollbar */
        ::-webkit-scrollbar {
          width: 8px;
        }
        ::-webkit-scrollbar-track {
          background: #FAFAF8;
        }
        ::-webkit-scrollbar-thumb {
          background: #1A1A2E;
          border-radius: 10px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #D4860A;
        }
        
        /* Micro-detail: Image smoothness */
        img {
          image-rendering: -webkit-optimize-contrast;
        }
        
        /* Smooth Fade In */
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .reveal {
          animation: fadeIn 0.8s ease-out forwards;
        }
      `}} />

      <Header />
      <Hero />
      <TrustBar />
      <Highlights />
      <Itinerary />
      <InclusionsExclusions />
      <Destinations />
      <Testimonials />
      <FAQ />
      <FinalCTA />
      <Footer />
      
      {/* Pro Mobile Bottom Navigation */}
      <FloatingNav />
    </main>
  );
};

export default KashmirLandingPage;
