
'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Progress } from '@/components/ui/progress';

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

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background"
      style={{ animation: 'preloader-fade-out 3s forwards' }}
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <Image
          src="https://preview--sanzariv2-56.lovable.app/sanzari-logo.png"
          alt="Sanzari Logo"
          width={200}
          height={45}
          className="animate-pulse"
        />
        <p className="text-lg font-semibold text-muted-foreground tracking-wider">
          Discovering your next adventure...
        </p>
        <p className="text-5xl font-bold text-primary tabular-nums">
          {Math.round(progress)}%
        </p>
      </div>
      <div className="absolute bottom-0 left-0 w-full">
        <Progress value={progress} className="h-2 rounded-none" />
      </div>
    </div>
  );
}
