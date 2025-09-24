
'use client';

import { useState, useEffect } from 'react';
import { logAnalyticsEvent } from '@/lib/analytics';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export const usePwaInstall = () => {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallAosdPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Track app installation status
    const handleAppInstalled = () => {
      logAnalyticsEvent('pwa_installed');
    };
    window.addEventListener('appinstalled', handleAppInstalled);


    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    logAnalyticsEvent('install_button_clicked', { prompt_available: !!installPrompt });

    if (installPrompt) {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      logAnalyticsEvent('install_prompt_result', { outcome });
      if (outcome === 'accepted') {
        console.log('User accepted the install prompt');
      } else {
        console.log('User dismissed the install prompt');
      }
      // The prompt can only be used once.
      setInstallPrompt(null);
    } else {
      // Fallback for browsers that don't support `beforeinstallprompt` or if it hasn't fired yet.
      // This is also useful for iOS Safari.
      alert(
        'To install the app, please tap the "Share" button and then "Add to Home Screen".'
      );
    }
  };

  // The button is always available.
  const canInstall = true;

  return { canInstall, handleInstall };
};

