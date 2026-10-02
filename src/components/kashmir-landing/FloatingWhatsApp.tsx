'use client';

import React from 'react';

const FloatingWhatsApp = () => {
  return (
    <div className="md:hidden fixed bottom-6 right-6 z-50">
      <a 
        href="https://wa.me/919999999999?text=Hi%2C%20I%20want%20to%20enquire%20about%20Kashmir%20tour%20package"
        className="flex items-center justify-center w-16 h-16 bg-[#25D366] rounded-full shadow-2xl animate-bounce-slow"
      >
        <svg viewBox="0 0 24 24" className="w-9 h-9 fill-white" xmlns="http://www.w3.org/2000/svg"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.417-.003 6.557-5.338 11.892-11.893 11.892-1.997-.001-3.951-.5-5.688-1.448l-6.305 1.652zm6.599-3.835c1.516.893 3.004 1.347 4.946 1.348 5.461 0 9.905-4.444 9.908-9.906.002-2.646-1.027-5.133-2.9-7.008-1.871-1.873-4.359-2.907-7.01-2.908-5.462 0-9.905 4.444-9.907 9.906 0 2.128.589 3.73 1.719 5.31l-.953 3.477 3.588-.941zm9.346-6.311c-.131-.218-.48-.349-.959-.589s-2.839-1.399-3.279-1.559c-.439-.16-.759-.239-1.079.239s-1.239 1.559-1.519 1.879-.559.359-1.039.12c-.48-.239-2.028-.747-3.861-2.381-1.425-1.271-2.387-2.842-2.666-3.322-.28-.48-.029-.739.21-.978.216-.215.48-.559.719-.839.239-.28.319-.48.479-.799.16-.319.08-.599-.04-.839s-1.079-2.678-1.479-3.638c-.39-.938-.789-.809-1.079-.824-.279-.015-.599-.015-.919-.015s-.839.12-1.279.599c-.439.48-1.679 1.639-1.679 3.997s1.719 4.636 1.959 4.956c.239.319 3.376 5.155 8.179 7.224 1.142.493 2.033.787 2.729.1.696-.687.919-1.599.919-2.158 0-.559-.199-.959-.359-1.239z"/></svg>
        <span className="absolute -top-1 -right-1 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-white text-[#25D366] text-[8px] font-bold items-center justify-center">1</span>
        </span>
      </a>

      <style jsx>{`
        @keyframes bounce-slow {
          0%, 100% {
            transform: translateY(-5%);
            animation-timing-function: cubic-bezier(0.8, 0, 1, 1);
          }
          50% {
            transform: translateY(0);
            animation-timing-function: cubic-bezier(0, 0, 0.2, 1);
          }
        }
        .animate-bounce-slow {
          animation: bounce-slow 2s infinite;
        }
      `}</style>
    </div>
  );
};

export default FloatingWhatsApp;
