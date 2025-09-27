
'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';

export default function Preloader() {
  const [progress, setProgress] = useState(0);
  const circleRef = useRef<SVGCircleElement>(null);
  const radius = 90;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    let animationFrameId: number;
    let startTimestamp: number | null = null;
    const duration = 2000; // 2 seconds, same as layout.tsx timer

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsedTime = timestamp - startTimestamp;
      const progressValue = Math.min((elapsedTime / duration) * 100, 100);
      setProgress(progressValue);

      if (elapsedTime < duration) {
        animationFrameId = requestAnimationFrame(step);
      }
    };

    animationFrameId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  useEffect(() => {
    const offset = circumference - (progress / 100) * circumference;
    if (circleRef.current) {
      circleRef.current.style.strokeDashoffset = `${offset}`;
    }
  }, [progress, circumference]);

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background"
      style={{ animation: 'preloader-fade-out 3s forwards' }}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative h-48 w-48">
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
              ref={circleRef}
              cx="100"
              cy="100"
              r={radius}
              stroke="url(#indiaGradient)"
              strokeWidth="8"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={circumference}
              strokeLinecap="round"
              className="transform -rotate-90 origin-center transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <Image
              src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgDC1nNIzU_aozAf6mY3wTyUHYyMKIgty65qsr4ctQjOdtHjbNmqp9UejazDqgChsD9_tYEybLuVx14pSjh7X-DCThfmXYolDFcdNnp4Thbf2-3l0svUkvN0IQjKWUSRYjqv5FCQzzhwi_g1pft-XYwL3-w_l7p7CQMJ5kj-Aq9BK1Xj9pemt-l_Vt1vNc/s565/1000294289.png"
              alt="Sanzari Logo"
              width={110}
              height={25}
              className="animate-pulse"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
