'use client';

import * as React from 'react';
import { AndroidLogo, AppleLogo, ArrowUpRight, CaretDown, DownloadSimple, GooglePlayLogo } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { logAnalyticsEvent } from '@/lib/analytics';
import { APP_ANDROID_URL, APP_PLAY_URL, APP_TESTER_GROUP_URL, APP_TESTER_JOIN_URL } from '@/lib/seo';

// The Android app is in Play Store testing: a visitor can join as a tester, or download the APK from this site.
// When the app is public on Play, replace option 1 with a plain Play Store link.

type Option = 'play' | 'apk';

const link = 'tap inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline';
const main = 'tap mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground';

function Steps({ children }: { children: React.ReactNode }) {
  return (
    <ol className="space-y-3">
      {React.Children.map(children, (step, i) => (
        <li className="flex gap-3 text-sm leading-relaxed">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
          <div className="min-w-0 flex-1">{step}</div>
        </li>
      ))}
    </ol>
  );
}

export default function GetApp() {
  const [phone, setPhone] = React.useState<'android' | 'iphone'>('android');
  const [open, setOpen] = React.useState<Option | null>(null);
  const [oldShortcut, setOldShortcut] = React.useState(false);

  React.useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) setPhone('iphone');
    // opened from the old web app icon on the phone
    setOldShortcut(window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);
  }, []);

  const track = (action: string) => logAnalyticsEvent('app_download_click', { from: 'app_page', action });

  const option = (id: Option, icon: React.ReactNode, title: string, sub: string, body: React.ReactNode) => (
    <div className={cn('rounded-2xl ring-1', open === id ? 'bg-background ring-primary/30' : 'bg-background/60 ring-border')}>
      <button
        type="button"
        aria-expanded={open === id}
        onClick={() => setOpen(open === id ? null : id)}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">{title}</span>
          <span className="block text-xs text-muted-foreground">{sub}</span>
        </span>
        <CaretDown weight="bold" className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', open === id && 'rotate-180')} />
      </button>
      {open === id && <div className="px-4 pb-4">{body}</div>}
    </div>
  );

  return (
    <section id="get-app" aria-labelledby="get-app-title" className="scroll-mt-20 rounded-2xl bg-card p-4 shadow-sm md:p-6">
      <h2 id="get-app-title" className="text-lg font-bold">Get the new Sanzari app</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {oldShortcut
          ? 'This icon is our old web app. Install the new app, then remove this old icon from your phone.'
          : 'Your train tickets, day by day plan and tour updates on your phone.'}
      </p>

      <div role="group" aria-label="Your phone" className="mt-4 flex rounded-full bg-muted p-1">
        {([['android', 'Android', AndroidLogo], ['iphone', 'iPhone', AppleLogo]] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            aria-pressed={phone === id}
            onClick={() => setPhone(id)}
            className={cn('flex h-10 flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold', phone === id ? 'bg-background shadow-sm' : 'text-muted-foreground')}
          >
            <Icon weight="fill" className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {phone === 'android' ? (
        <div className="mt-3 grid gap-3 md:grid-cols-2 md:items-start">
          {option('apk', <DownloadSimple weight="bold" className="h-5 w-5" />, 'Download directly', 'Latest version, from this website', (
            <>
              <Steps>
                <p>Tap <b>Download app</b> below.</p>
                <p>Open the downloaded file. If your phone asks, allow your browser to install apps.</p>
                <p>Tap <b>Install</b>, then open the app and enter your booking mobile number.</p>
              </Steps>
              <a href={APP_ANDROID_URL} download onClick={() => track('apk')} className={main}>
                <DownloadSimple weight="bold" className="h-5 w-5" /> Download app
              </a>
            </>
          ))}
          {option('play', <GooglePlayLogo weight="fill" className="h-5 w-5" />, 'From Play Store, as a tester', 'Updates come from Play Store', (
            <>
              <p className="mb-3 text-sm text-muted-foreground">The app is in testing on Play Store, so join as a tester first. Use the same Google account in all steps.</p>
              <Steps>
                <p>
                  Join our tester group: tap <b>Join group</b>.<br />
                  <a href={APP_TESTER_GROUP_URL} target="_blank" rel="noopener noreferrer" onClick={() => track('tester_group')} className={link}>Open the group <ArrowUpRight weight="bold" className="h-3.5 w-3.5" /></a>
                </p>
                <p>
                  Tap <b>Become a tester</b> on the Google Play page.<br />
                  <a href={APP_TESTER_JOIN_URL} target="_blank" rel="noopener noreferrer" onClick={() => track('tester_join')} className={link}>Become a tester <ArrowUpRight weight="bold" className="h-3.5 w-3.5" /></a>
                </p>
                <p>Install from Play Store. It can take a few minutes to show after you join.</p>
              </Steps>
              <a href={APP_PLAY_URL} target="_blank" rel="noopener noreferrer" onClick={() => track('play_store')} className={main}>
                <GooglePlayLogo weight="fill" className="h-5 w-5" /> Open in Play Store
              </a>
            </>
          ))}
          <p className="text-xs text-muted-foreground md:col-span-2">Use only one of the two. To switch later, uninstall the first one.</p>
        </div>
      ) : (
        <div className="mt-3 rounded-2xl bg-background p-4 ring-1 ring-border">
          <p className="text-sm leading-relaxed">On iPhone, use <b>My Trip</b>. Enter your booking mobile number to see your tickets, plan and updates, and add it to your Home Screen like an app.</p>
          <a href="/MyTrip/" onClick={() => track('iphone')} className={main}>
            <AppleLogo weight="fill" className="h-5 w-5" /> Open My Trip
          </a>
        </div>
      )}
    </section>
  );
}
