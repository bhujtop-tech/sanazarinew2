'use client';

// iPhone only: "Add to Home Screen" guide, and My Trip notifications once it is opened from that icon
// (Apple allows website notifications only there, iOS 16.4+). Android customers use the app.
import * as React from 'react';
import { Bell, BellRing, Loader2, Share, SquarePlus } from 'lucide-react';
import { EN, GU, useI18n } from './i18n';

const GREEN = '#0B7A3E';
const SAFFRON = '#EF7B10';
const MUTED = '#6B7280';
const LS_SYNC = 'mytrip_push_sync';
const API = '/api/push/';

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = () => (navigator as { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches;
/** Instagram, Facebook etc. open links in their own browser, which has no Add to Home Screen. */
const inOtherApp = () => /Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat/i.test(navigator.userAgent);

export function HomeScreenGuide() {
  const { t } = useI18n();
  const [show, setShow] = React.useState<'' | 'guide' | 'safari'>('');
  React.useEffect(() => {
    if (isIos() && !isInstalled()) setShow(inOtherApp() ? 'safari' : 'guide');
    // Android and computers: no "install this site" offer, the real app is on /app
    const stop = (e: Event) => e.preventDefault();
    if (!isIos()) window.addEventListener('beforeinstallprompt', stop);
    return () => window.removeEventListener('beforeinstallprompt', stop);
  }, []);
  if (!show) return null;

  const step = (n: number, icon: React.ReactNode, text: string) => (
    <li className="flex items-center gap-3 py-2 text-[14px] font-medium">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: '#E8F3EC', color: GREEN }}>{icon}</span>
      <span><b>{n}.</b> {t(text)}</span>
    </li>
  );
  return (
    <section className="mx-3.5 mt-3 rounded-2xl bg-white p-4">
      <h2 className="text-[16px] font-bold">{t('iPhone me app jaisa rakho')}</h2>
      <p className="mt-0.5 text-[13px]" style={{ color: MUTED }}>{t('My Trip ka icon Home Screen par aayega, aur trip ke notification bhi milenge.')}</p>
      {show === 'safari' ? (
        <p className="mt-3 text-[14px] font-medium">{t('Pehle ye page Safari me kholo: upar ya niche menu me "Open in Safari" / "Open in browser" dabao.')}</p>
      ) : (
        <ol className="mt-2 divide-y divide-[#F0F1EC]">
          {step(1, <Share size={18} />, 'Share button dabao (naye iPhone me pehle ••• dabao)')}
          {step(2, <SquarePlus size={18} />, '"Add to Home Screen" chuno, phir "Add"')}
          {step(3, <Bell size={18} />, 'Naye icon se kholo, mobile number daalo aur notification chalu karo')}
        </ol>
      )}
    </section>
  );
}

const keyBytes = (k: string) => {
  const s = atob(k.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (k.length % 4)) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};
const post = (body: object) => fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

type State = 'hidden' | 'off' | 'busy' | 'on' | 'blocked';

export function TripNotifications({ phone }: { phone: string }) {
  const { t, lang } = useI18n();
  const [state, setState] = React.useState<State>('hidden');
  const [err, setErr] = React.useState('');
  const key = React.useRef('');
  const code = lang === EN ? 'en' : lang === GU ? 'gu' : 'hi';

  const register = () => navigator.serviceWorker.register('/mytrip-sw.js', { scope: '/MyTrip/' });
  const send = React.useCallback(async (sub: PushSubscription) => {
    const r = await post({ action: 'subscribe', phone, lang: code, subscription: sub.toJSON() });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    localStorage.setItem(LS_SYNC, `${phone}|${code}|${new Date().toDateString()}`);
  }, [phone, code]);

  React.useEffect(() => {
    let live = true;
    (async () => {
      if (!isIos() || !isInstalled() || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
      const r = await fetch(API);
      key.current = r.ok ? (await r.json()).key || '' : '';
      if (!key.current) return;
      const reg = await navigator.serviceWorker.getRegistration('/MyTrip/');
      const sub = await reg?.pushManager?.getSubscription();
      if (!live) return;
      if (Notification.permission === 'denied') return setState('blocked');
      if (!sub) return setState('off');
      setState('on');
      // once a day, and when the number or language changes, keep the office side up to date
      if (localStorage.getItem(LS_SYNC) !== `${phone}|${code}|${new Date().toDateString()}`) await send(sub);
    })().catch(() => { /* offline: try again next time */ });
    return () => { live = false; };
  }, [phone, code, send]);

  async function turnOn() {
    setErr('');
    // ask first: the iPhone shows its question only straight after a tap
    const allowed = await Notification.requestPermission();
    if (allowed !== 'granted') { setState(allowed === 'denied' ? 'blocked' : 'off'); return; }
    setState('busy');
    try {
      await register();
      const reg = await ready();
      await send(await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key.current) }));
      setState('on');
    } catch {
      setErr(t('Notification chalu nahi hua. Internet check karke dobara try karo.'));
      setState('off');
    }
  }

  async function turnOff() {
    setState('busy');
    try {
      const sub = await (await navigator.serviceWorker.getRegistration('/MyTrip/'))?.pushManager.getSubscription();
      if (sub) { await post({ action: 'unsubscribe', endpoint: sub.endpoint }).catch(() => null); await sub.unsubscribe(); }
    } catch { /* already off */ }
    localStorage.removeItem(LS_SYNC);
    setState('off');
  }

  if (state === 'hidden') return null;
  const on = state === 'on';
  return (
    <section className="mx-3.5 mt-3 rounded-2xl bg-white p-3">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={on ? { background: '#E8F3EC', color: GREEN } : { background: '#FFF4E8', color: SAFFRON }}>
          {on ? <BellRing size={19} /> : <Bell size={19} />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[14.5px] font-bold">{t(on ? 'Trip notification chalu hai' : 'Trip notification')}</h2>
          <p className="text-[12.5px] leading-snug" style={{ color: MUTED }}>
            {t(state === 'blocked' ? 'iPhone Settings > Notifications > My Trip me jaakar Allow karo.' : 'Ticket, seat, time change aur roz ka plan phone par.')}
          </p>
        </div>
        {state !== 'blocked' && (
          <button onClick={on ? turnOff : turnOn} disabled={state === 'busy'} className="grid min-h-[40px] min-w-[64px] place-items-center rounded-full px-3.5 text-[13px] font-bold"
            style={on ? { color: MUTED } : { background: GREEN, color: '#fff' }}>
            {state === 'busy' ? <Loader2 size={16} className="animate-spin" /> : t(on ? 'Band karo' : 'Chalu karo')}
          </button>
        )}
      </div>
      {err && <p role="alert" className="mt-2 text-[12.5px] font-medium text-red-600">{err}</p>}
    </section>
  );
}

/** The registration once its worker is active (subscribing before that fails). */
async function ready(): Promise<ServiceWorkerRegistration> {
  for (let i = 0; i < 50; i++) {
    const reg = await navigator.serviceWorker.getRegistration('/MyTrip/');
    if (reg?.active) return reg;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('service worker not ready');
}
