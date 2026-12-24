'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import Preloader from '@/components/preloader';
import { SoundProvider } from '@/context/SoundProvider';
import { SiteContentProvider } from '@/lib/site-content';

// Landing pages designed for light mode only.
const LIGHT_ONLY = ['/kashmirgrouptour', '/MyTrip', '/MyTrip/'];
// App-like and reading pages that open straight away, without the 2 second preloader.
const NO_PRELOADER = ['/MyTrip', '/MyTrip/'];
const isBlog = (p: string | null) => !!p && p.startsWith('/blog');

export default function ClientShell({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  const light = LIGHT_ONLY.includes(pathname) || isBlog(pathname);
  return (
    <SoundProvider>
      {loading && !NO_PRELOADER.includes(pathname) && !isBlog(pathname) && <Preloader />}
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem={true}
        disableTransitionOnChange
        forcedTheme={light ? 'light' : undefined}
      >
        <SiteContentProvider>{children}</SiteContentProvider>
        <Toaster />
      </ThemeProvider>
    </SoundProvider>
  );
}
