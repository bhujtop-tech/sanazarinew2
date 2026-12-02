'use client';

import * as React from 'react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import registry from '../../public/site-texts.json';

/**
 * Website texts and photos that the owner changes from the Android app's admin panel.
 * Defaults live in public/site-texts.json (built by scripts/site-texts.mjs); changes are saved
 * in Firestore siteConfig/texts as one JSON string { key: { en, gu } } and arrive here live.
 * Photos may be links or "fs:<id>" (an appImages document holding a base64 JPEG).
 */
type Val = { en?: string; gu?: string };
type Item = { k: string; en?: string; gu?: string };

const DEFAULTS: Record<string, Val> = {};
(registry as { sections: { items: Item[] }[] }).sections.forEach((s) =>
  s.items.forEach((i) => {
    DEFAULTS[i.k] = { en: i.en, gu: i.gu };
  })
);

const Ctx = React.createContext<Record<string, Val>>({});

export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const [overrides, setOverrides] = React.useState<Record<string, Val>>({});
  React.useEffect(() => {
    try {
      return onSnapshot(
        doc(db, 'siteConfig', 'texts'),
        (snap) => {
          try {
            const j = JSON.parse((snap.exists() && snap.get('json')) || '{}');
            setOverrides(j && typeof j === 'object' ? j : {});
          } catch {
            setOverrides({});
          }
        },
        () => {}
      );
    } catch {
      return undefined;
    }
  }, []);
  return <Ctx.Provider value={overrides}>{children}</Ctx.Provider>;
}

const pick = (v: Val | undefined, lang: 'en' | 'gu') => {
  const s = v?.[lang];
  return typeof s === 'string' && s.trim() ? s : '';
};

/** st('home.hero.sub') gives the owner's text, else the default from the registry. */
export function useSiteText() {
  const ov = React.useContext(Ctx);
  return React.useCallback(
    (key: string, lang: 'en' | 'gu' = 'en') => pick(ov[key], lang) || pick(DEFAULTS[key], lang) || pick(DEFAULTS[key], 'en'),
    [ov]
  );
}

/** For the Kashmir page's { en, gu } pairs: an owner's change is saved under "kgt:<english text>". */
export function useSiteL() {
  const ov = React.useContext(Ctx);
  return React.useCallback((l: { en: string; gu: string }, lang: 'en' | 'gu') => pick(ov['kgt:' + l.en], lang) || l[lang], [ov]);
}

const imageCache = new Map<string, string>();

/** Turns "fs:<id>" into a data URL (fetched once per page load); other links pass through. */
export function useImageSrc(src: string) {
  const [resolved, setResolved] = React.useState(() => (src.startsWith('fs:') ? imageCache.get(src) || '' : src));
  React.useEffect(() => {
    if (!src.startsWith('fs:')) {
      setResolved(src);
      return;
    }
    const hit = imageCache.get(src);
    if (hit) {
      setResolved(hit);
      return;
    }
    let live = true;
    getDoc(doc(db, 'appImages', src.slice(3)))
      .then((d) => {
        const data = String(d.get('data') || '').replace(/\s/g, '');
        if (!data) return;
        const url = `data:image/jpeg;base64,${data}`;
        imageCache.set(src, url);
        if (live) setResolved(url);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [src]);
  return resolved;
}

/** A photo from the registry by key, ready for <img src>. Falls back to the default while an upload loads. */
export function useSiteImage(key: string) {
  const st = useSiteText();
  const src = st(key);
  const resolved = useImageSrc(src);
  return resolved || pick(DEFAULTS[key], 'en');
}
