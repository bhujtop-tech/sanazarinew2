'use client';

import Link from 'next/link';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { logAnalyticsEvent } from '@/lib/analytics';
import { APP_PAGE_URL } from '@/lib/seo';
import { cn } from '@/lib/utils';

const LOOKS = {
  header: { variant: 'ghost', size: 'sm', className: 'inline-flex rounded-2xl bg-emerald-100/60 font-semibold text-emerald-950 backdrop-blur-sm hover:bg-emerald-100/80 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20' },
  footer: { variant: 'outline', size: 'default', className: 'w-full rounded-2xl border-none bg-gradient-to-r from-emerald-500 to-green-600 py-6 text-base font-bold text-white shadow-lg shadow-emerald-500/20 transition-all duration-300 hover:scale-[1.01] hover:from-emerald-600 hover:to-green-700' },
  outline: { variant: 'outline', size: 'lg', className: 'w-full rounded-2xl border-border/80 hover:bg-muted' },
} as const;

/** Opens the "Get the app" options on /app (Play Store tester or APK download). */
export default function InstallButton({ variant = 'header', className }: { variant?: keyof typeof LOOKS; className?: string }) {
  const look = LOOKS[variant];
  return (
    <Button asChild variant={look.variant} size={look.size} className={cn(look.className, className)}>
      <Link href={APP_PAGE_URL} onClick={() => logAnalyticsEvent('install_button_clicked', { from: variant })}>
        <Download className="mr-2 h-4 w-4" />
        Get the app
      </Link>
    </Button>
  );
}
