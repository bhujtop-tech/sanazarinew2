
'use client';

import React, { createContext, useContext, useRef, useCallback, useEffect } from 'react';

type SoundContextType = {
  playClickSound: () => void;
};

const SoundContext = createContext<SoundContextType | undefined>(undefined);

export const SoundProvider = ({ children }: { children: React.ReactNode }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio only on the client side
  useEffect(() => {
    if (typeof window !== 'undefined' && !audioRef.current) {
      audioRef.current = new Audio('/universalclick.mp3');
    }
  }, []);

  const playClickSound = useCallback(() => {
    if (audioRef.current && audioRef.current.paused) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(error => {
        // Ignore the harmless "interrupted by a new load request" error.
        if (error.name !== 'AbortError') {
          console.error("Error playing sound:", error);
        }
      });
    }
  }, []);

  return (
    <SoundContext.Provider value={{ playClickSound }}>
      {children}
    </SoundContext.Provider>
  );
};

export const useSound = () => {
  const context = useContext(SoundContext);
  if (context === undefined) {
    // Provide a dummy function if the context is not available
    // This prevents errors if used outside the provider (e.g. during server rendering)
    return { playClickSound: () => {} };
  }
  return context;
};
