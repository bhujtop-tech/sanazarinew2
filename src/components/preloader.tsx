
'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';

export default function Preloader() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 1;
      });
    }, 28); // This controls the speed of the loading bar

    return () => clearInterval(interval);
  }, []);
  
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background"
      style={{ animation: 'preloader-fade-out 3s forwards' }}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        
        <div className="relative h-52 w-52">
          <svg className="h-full w-full" viewBox="0 0 200 200">
            <defs>
              <linearGradient id="indiaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style={{ stopColor: '#FF9933' }} /> 
                <stop offset="50%" style={{ stopColor: '#FFFFFF' }} />
                <stop offset="100%" style={{ stopColor: '#138808' }} />
              </linearGradient>
            </defs>
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke="hsl(var(--border))"
              strokeWidth="8"
              fill="transparent"
            />
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke="url(#indiaGradient)"
              strokeWidth="8"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transform -rotate-90 origin-center transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <Image
              src="https://preview--sanzariv2-56.lovable.app/sanzari-logo.png"
              alt="Sanzari Logo"
              width={120}
              height={27}
              className="animate-pulse"
            />
          </div>
        </div>

        <p className="text-5xl font-bold text-primary tabular-nums mt-4">
          {Math.round(progress)}%
        </p>
        <p className="text-lg font-semibold text-muted-foreground tracking-wider">
          Discovering your next adventure...
        </p>
      </div>
    </div>
  );
}
