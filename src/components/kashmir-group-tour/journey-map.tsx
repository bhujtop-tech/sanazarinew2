'use client';

import * as React from 'react';
import { Bus, Train, Car, MapPin, CaretRight, House } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { ROUTE } from '@/components/kashmir-winter-tour';
import { STATES, project } from './india-map';
import { NEIGHBOURS } from './neighbour-map';
import { INDIA_OUTLINE } from './india-outline';
import { Snowfall } from './snowfall';

// Scroll-driven "3D map" of the trip: a tilted map plane, a camera that follows the group
// from Bhuj to Kashmir and back, and a place card for the stop you are at.

type Lang = 'en' | 'gu';
type L = { en: string; gu: string };

type Mode = 'bus' | 'train' | 'van' | 'home';
const MODE: Record<Mode, { icon: React.ElementType; label: L }> = {
  bus: { icon: Bus, label: { en: 'AC sleeper bus', gu: 'AC સ્લીપર બસ' } },
  train: { icon: Train, label: { en: 'Train', gu: 'ટ્રેન' } },
  van: { icon: Car, label: { en: 'Private car', gu: 'પ્રાઈવેટ કાર' } },
  home: { icon: House, label: { en: 'Home', gu: 'ઘર' } },
};

type Stop = {
  name: L;
  note: L;
  lon: number;
  lat: number;
  // how you leave this stop
  mode: Mode;
  // camera zoom while at this stop; 0 means "fit all of India in the card"
  zoom: number;
  image?: string;
  label: 'left' | 'right' | 'above' | 'below';
};

const STOPS: Stop[] = [
  { name: { en: 'Bhuj', gu: 'ભુજ' }, note: { en: 'Day 1. The group leaves Bhuj by AC sleeper bus.', gu: 'દિવસ 1. ગ્રુપ AC સ્લીપર બસમાં ભુજથી નીકળે છે.' }, lon: 69.67, lat: 23.25, mode: 'bus', zoom: 0, label: 'below' },
  { name: { en: 'Rajasthan', gu: 'રાજસ્થાન' }, note: { en: 'Day 2. Off the bus and onto the Sleeper / 3AC train north.', gu: 'દિવસ 2. બસમાંથી ઉતરીને ઉત્તર તરફની સ્લીપર / 3AC ટ્રેનમાં.' }, lon: 72.78, lat: 24.48, mode: 'train', zoom: 1.25, label: 'right' },
  { name: { en: 'Chandigarh', gu: 'ચંડીગઢ' }, note: { en: 'The train runs on through Chandigarh towards Jammu.', gu: 'ટ્રેન ચંડીગઢ થઈને જમ્મુ તરફ આગળ વધે છે.' }, lon: 76.78, lat: 30.73, mode: 'train', zoom: 1.7, label: 'right' },
  { name: { en: 'Jammu', gu: 'જમ્મુ' }, note: { en: 'Day 3. Off the train and into a private car up to Srinagar.', gu: 'દિવસ 3. ટ્રેનમાંથી ઉતરીને પ્રાઈવેટ કારમાં શ્રીનગર.' }, lon: 74.86, lat: 32.73, mode: 'van', zoom: 2.6, image: ROUTE[0].image, label: 'left' },
  { name: { en: 'Srinagar', gu: 'શ્રીનગર' }, note: { en: '3 nights in a Srinagar hotel. City tour, an evening by Dal Lake, Hazratbal, Shankaracharya and the Mughal gardens.', gu: 'શ્રીનગરની હોટલમાં 3 રાત. સિટી ટૂર, દાલ લેક કિનારે સાંજ, હઝરતબલ, શંકરાચાર્ય અને મુગલ ગાર્ડન.' }, lon: 74.8, lat: 34.08, mode: 'van', zoom: 9, image: ROUTE[2].image, label: 'above' },
  { name: { en: 'Sonamarg', gu: 'સોનમર્ગ' }, note: { en: 'Day 4. Along the Sindh river at Ganderbal to Sonamarg glacier.', gu: 'દિવસ 4. ગંદરબલની સિંધ નદી કિનારે થઈને સોનમર્ગ ગ્લેશિયર.' }, lon: 75.29, lat: 34.3, mode: 'van', zoom: 9, image: ROUTE[4].image, label: 'right' },
  { name: { en: 'Gulmarg', gu: 'ગુલમર્ગ' }, note: { en: 'Day 5. Snow fields and mountains at Gulmarg hill station.', gu: 'દિવસ 5. ગુલમર્ગ હિલ સ્ટેશન, બરફના મેદાન અને પહાડો.' }, lon: 74.38, lat: 34.05, mode: 'van', zoom: 9, image: ROUTE[3].image, label: 'left' },
  { name: { en: 'Pahalgam', gu: 'પહેલગામ' }, note: { en: 'Day 6. Kesar fields, Apple valley and the bat factory on the way. 1 night, then Aishmuqam.', gu: 'દિવસ 6. રસ્તામાં કેસરના ખેતર, એપલ વેલી અને બેટ ફેક્ટરી. 1 રાત, પછી એશમુકામ.' }, lon: 75.32, lat: 34.01, mode: 'van', zoom: 9, image: ROUTE[7].image, label: 'right' },
  { name: { en: 'Jammu', gu: 'જમ્મુ' }, note: { en: 'Day 7. 1 night in Jammu. Day 8, sleeper train home.', gu: 'દિવસ 7. જમ્મુમાં 1 રાત. દિવસ 8, સ્લીપર ટ્રેનમાં ઘર તરફ.' }, lon: 74.86, lat: 32.73, mode: 'train', zoom: 2.6, image: ROUTE[8].image, label: 'left' },
  { name: { en: 'Bhuj', gu: 'ભુજ' }, note: { en: 'Day 9. Sleeper bus back into Bhuj, home with your group.', gu: 'દિવસ 9. સ્લીપર બસમાં ભુજ આગમન, ગ્રુપ સાથે ઘરે.' }, lon: 69.67, lat: 23.25, mode: 'home', zoom: 0, label: 'below' },
];

// Places drawn on the map (Jammu and Bhuj appear twice in the trip).
const PLACES = STOPS.slice(0, 8);

const pt = (s: { lon: number; lat: number }) => project(s.lon, s.lat);

// A gently bent curve from a to b, like a road or rail line on a map.
function curve(a: { x: number; y: number }, b: { x: number; y: number }, bend: number) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return `Q ${(mx - dy * bend).toFixed(1)} ${(my + dx * bend).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

const BENDS = [0.12, -0.08, 0.1, 0.12, 0.25, 0.35, 0.3, 0.15];
const P = STOPS.map(pt);
// Outbound legs Bhuj → ... → Jammu (stops 0..8), then the way home retraces the rail and road.
const LEGS: string[] = [];
for (let i = 0; i < 8; i++) LEGS.push(`M ${P[i].x} ${P[i].y} ${curve(P[i], P[i + 1], BENDS[i])}`);
// Jammu → Chandigarh → Rajasthan → Bhuj, the same lines in reverse.
const HOME = `M ${P[3].x} ${P[3].y} ${curve(P[3], P[2], -BENDS[2])} ${curve(P[2], P[1], -BENDS[1])} ${curve(P[1], P[0], -BENDS[0])}`;
LEGS.push(HOME);
const FULL = LEGS.map((d, i) => (i === 0 ? d : d.replace(/^M [\d.]+ [\d.]+ /, ''))).join(' ');
const OUTBOUND = LEGS.slice(0, 3).join(' ');

const STATE_LABELS: { name: L; lon: number; lat: number }[] = [
  { name: { en: 'GUJARAT', gu: 'ગુજરાત' }, lon: 71.6, lat: 22.6 },
  { name: { en: 'RAJASTHAN', gu: 'રાજસ્થાન' }, lon: 72.2, lat: 27.3 },
  { name: { en: 'PUNJAB', gu: 'પંજાબ' }, lon: 75.3, lat: 30.9 },
  { name: { en: 'JAMMU AND KASHMIR', gu: 'જમ્મુ અને કાશ્મીર' }, lon: 76.7, lat: 33.2 },
];

const SNOWY = new Set(['Jammu and Kashmir', 'Himachal Pradesh', 'Uttaranchal']);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Size and middle of mainland India in map units (Kashmir at the top to Kanyakumari),
// with a little room around it, and the zoom below which the camera frames all of it.
const INDIA = { w: 1000, h: 1150, cx: 528, cy: 545 };
const OVERVIEW_UNTIL = 1.25;

export default function JourneyMap({ lang }: { lang: Lang }) {
  const t = (l: L) => l[lang];
  const sectionRef = React.useRef<HTMLElement>(null);
  const viewRef = React.useRef<HTMLDivElement>(null);
  const planeRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const worldRef = React.useRef<SVGGElement>(null);
  const fullRef = React.useRef<SVGPathElement>(null);
  const doneRef = React.useRef<SVGPathElement>(null);
  const travellerRef = React.useRef<SVGGElement>(null);
  const legRefs = React.useRef<(SVGPathElement | null)[]>([]);
  const [current, setCurrent] = React.useState(0);
  const [moving, setMoving] = React.useState(false);
  const currentRef = React.useRef(0);
  const movingRef = React.useRef(false);

  React.useEffect(() => {
    const section = sectionRef.current;
    const plane = planeRef.current;
    const view = viewRef.current;
    const full = fullRef.current;
    const done = doneRef.current;
    const traveller = travellerRef.current;
    const svg = svgRef.current;
    const world = worldRef.current;
    if (!section || !plane || !view || !full || !done || !traveller || !svg || !world) return;

    const total = full.getTotalLength();
    const stopsAt = [0];
    legRefs.current.forEach((p, i) => stopsAt.push(stopsAt[i] + (p?.getTotalLength() ?? 0)));
    done.style.strokeDasharray = `${total} ${total}`;

    const cam = { x: INDIA.cx, y: INDIA.cy, z: 1 };
    let frame = 0;
    let visible = false;
    let first = true;

    const step = () => {
      const rect = section.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const raw = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
      // Hold a moment at Bhuj before leaving and after arriving home.
      const p = Math.min(1, Math.max(0, (raw - 0.04) / 0.92));
      const along = p * total;
      const at = full.getPointAtLength(along);

      let leg = 0;
      for (let i = 0; i < stopsAt.length - 1; i++) if (along >= stopsAt[i]) leg = i;
      leg = Math.min(leg, STOPS.length - 2);
      const legLen = stopsAt[leg + 1] - stopsAt[leg] || 1;
      const f = Math.min(1, Math.max(0, (along - stopsAt[leg]) / legLen));
      // zoom eases between the stops at each end of the leg
      const eased = f * f * (3 - 2 * f);
      // Zoom that shows the whole of India in the card, used at Bhuj (start and end).
      const fit = Math.min(view.offsetWidth / INDIA.w, view.offsetHeight / INDIA.h);
      const zoomOf = (z: number) => (z === 0 ? fit : z);
      const targetZ = lerp(zoomOf(STOPS[leg].zoom), zoomOf(STOPS[leg + 1].zoom), eased);
      // Zoomed out, the camera looks at the middle of India; zoomed in, it follows the group.
      const wide = Math.min(1, Math.max(0, (OVERVIEW_UNTIL - targetZ) / (OVERVIEW_UNTIL - fit)));
      const tx = lerp(at.x, INDIA.cx, wide);
      const ty = lerp(at.y, INDIA.cy, wide);

      const k = first ? 1 : 0.14;
      first = false;
      cam.x = lerp(cam.x, tx, k);
      cam.y = lerp(cam.y, ty, k);
      cam.z = lerp(cam.z, targetZ, k);
      const tilt = Math.min(45, Math.max(8, 20 + (cam.z - 1) * 4));

      // Zoom happens inside the SVG so lines and text stay sharp; CSS only tilts the plane.
      const cx = plane.offsetWidth * 0.5;
      // On phones the place card covers the bottom of the map, so keep the group higher up.
      const cy = plane.offsetHeight * (view.offsetWidth < 768 ? 0.5 : 0.55);
      plane.style.transform = `rotateX(${tilt.toFixed(2)}deg)`;
      world.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${cam.z.toFixed(4)}) translate(${(-cam.x).toFixed(2)} ${(-cam.y).toFixed(2)})`);
      svg.style.setProperty('--z', cam.z.toFixed(4));
      svg.classList.toggle('kgt-near', cam.z > 4);
      done.style.strokeDashoffset = `${total - along}`;
      traveller.setAttribute('transform', `translate(${at.x.toFixed(2)} ${at.y.toFixed(2)})`);

      // Which stop we are at: the nearest end of the leg once close enough.
      const near = f < 0.5 ? leg : leg + 1;
      const distance = Math.min(along - stopsAt[leg], stopsAt[leg + 1] - along);
      const isMoving = distance > 6 / cam.z && p > 0 && p < 1;
      if (near !== currentRef.current) {
        currentRef.current = near;
        setCurrent(near);
      }
      if (isMoving !== movingRef.current) {
        movingRef.current = isMoving;
        setMoving(isMoving);
      }

      const settled = Math.abs(cam.x - tx) < 0.05 && Math.abs(cam.y - ty) < 0.05 && Math.abs(cam.z - targetZ) < 0.002;
      frame = visible && !settled ? requestAnimationFrame(step) : 0;
    };

    const kick = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(section);
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    step();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
    };
  }, []);

  const stop = STOPS[current];
  const leaving = MODE[stop.mode];
  const inKashmir = current >= 4 && current <= 7;
  const ModeIcon = moving ? leaving.icon : MapPin;
  const TravellerIcon = leaving.icon;

  return (
    <section ref={sectionRef} id="journey" className="relative h-[460vh] md:h-[300vh]" aria-labelledby="journey-title">
      <div className="sticky top-0 flex h-[100svh] flex-col px-2 pb-2 pt-20 md:px-0 md:pb-4 md:pt-24">
        <div className="mx-auto flex w-full max-w-[1400px] md:max-w-[clamp(1088px,145svh,1400px)] items-end justify-between gap-4 px-2 pb-3 md:px-0 md:pb-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-primary">{t({ en: 'The journey', gu: 'સફર' })}</p>
            <h2 id="journey-title" className="mt-1 text-2xl font-bold tracking-tight md:text-4xl">
              {t({ en: 'Bhuj to Kashmir, stop by stop', gu: 'ભુજથી કાશ્મીર, એક એક સ્ટોપ' })}
            </h2>
          </div>
          <p className="hidden shrink-0 text-sm text-black/50 md:block">{t({ en: 'Keep scrolling to travel', gu: 'સફર માટે સ્ક્રોલ કરો' })}</p>
        </div>

        {/* The 3D map card */}
        <div
          ref={viewRef}
          className="relative mx-auto min-h-[300px] w-full max-w-[1400px] md:max-w-[clamp(1088px,145svh,1400px)] flex-1 overflow-hidden rounded-3xl bg-[#dfe7ea] shadow-xl shadow-black/10 ring-1 ring-black/[0.06] [perspective:1100px]"
        >
          <div ref={planeRef} className="absolute -bottom-[15%] -left-1/4 -right-1/4 -top-[45%] [transform-origin:50%_55%]">
            <svg ref={svgRef} className="block h-full w-full" style={{ ['--z' as string]: 1 } as React.CSSProperties} role="img" aria-label={t({ en: 'Map of India showing the route from Bhuj to Kashmir', gu: 'ભુજથી કાશ્મીર સુધીનો રૂટ બતાવતો ભારતનો નકશો' })}>
              <g ref={worldRef}>
              {/* neighbouring countries, so the map is never empty past the border */}
              {/* a fat same-colour edge first closes the small gaps where the two data sets meet */}
              {NEIGHBOURS.map((s) => (
                <path key={`${s.name}-edge`} d={s.d} fill="#ecebe6" stroke="#ecebe6" strokeWidth="8" strokeLinejoin="round" />
              ))}
              {NEIGHBOURS.map((s) => (
                <path key={s.name} d={s.d} fill="#ecebe6" stroke="#dcd8cf" strokeLinejoin="round" style={{ strokeWidth: 'calc(1px / var(--z))' }} />
              ))}
              {/* India's official outline (all of Jammu & Kashmir and Ladakh) under the states, snowy in the far north */}
              <defs>
                <clipPath id="kgt-north">
                  <rect x="-100" y="-100" width="2000" height="285" />
                </clipPath>
              </defs>
              <path d={INDIA_OUTLINE} fill="#f7f5f0" stroke="#cfc8bb" strokeLinejoin="round" style={{ strokeWidth: 'calc(1.5px / var(--z))' }} />
              <path d={INDIA_OUTLINE} fill="#f4f8fb" clipPath="url(#kgt-north)" />
              {/* states */}
              {STATES.map((s) => (
                <path
                  key={s.name}
                  d={s.d}
                  fill={SNOWY.has(s.name) ? '#f4f8fb' : '#f7f5f0'}
                  // This data set stops Jammu & Kashmir at the Line of Control; its edge must not read as a border.
                  stroke={s.name === 'Jammu and Kashmir' ? 'none' : '#d9d4ca'}
                  strokeLinejoin="round"
                  style={{ strokeWidth: 'calc(1px / var(--z))' }}
                />
              ))}
              {STATE_LABELS.map((s) => {
                const p = project(s.lon, s.lat);
                return (
                  <text
                    key={s.name.en}
                    x={p.x}
                    y={p.y}
                    textAnchor="middle"
                    fill="#000"
                    fillOpacity="0.22"
                    style={{ fontSize: 'calc(11px / var(--z))', fontWeight: 600, letterSpacing: lang === 'en' ? '0.12em' : 0 }}
                  >
                    {t(s.name)}
                  </text>
                );
              })}

              {/* route: measuring copies, a white casing, the grey road, then the travelled part in green */}
              {LEGS.map((d, i) => (
                <path key={i} ref={(el) => { legRefs.current[i] = el; }} d={d} fill="none" stroke="none" />
              ))}
              <path d={FULL} fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" style={{ strokeWidth: 'calc(7px / var(--z))' }} />
              <path ref={fullRef} d={FULL} fill="none" stroke="#9aa5a9" strokeLinecap="round" strokeLinejoin="round" style={{ strokeWidth: 'calc(3px / var(--z))' }} />
              <path d={OUTBOUND} fill="none" stroke="#fff" strokeOpacity="0.9" strokeLinecap="round" style={{ strokeWidth: 'calc(1px / var(--z))', strokeDasharray: 'calc(4px / var(--z)) calc(6px / var(--z))' }} />
              <path ref={doneRef} d={FULL} fill="none" stroke="hsl(var(--primary))" strokeLinecap="round" strokeLinejoin="round" style={{ strokeWidth: 'calc(4px / var(--z))' }} />

              {/* places */}
              {PLACES.map((s, i) => {
                const p = pt(s);
                const reached = current >= i || (i === 3 && current >= 8);
                const isHere = STOPS[current].name.en === s.name.en;
                const side = s.label;
                const lx = side === 'left' ? -12 : side === 'right' ? 12 : 0;
                const ly = side === 'above' ? -14 : side === 'below' ? 22 : 5;
                return (
                  <g key={i} transform={`translate(${p.x} ${p.y})`}>
                    <g style={{ transform: 'scale(calc(1 / var(--z)))' }}>
                      <circle r={isHere ? 7 : 5} fill={reached ? 'hsl(var(--primary))' : '#fff'} stroke={reached ? '#fff' : '#9aa5a9'} strokeWidth="2" style={{ transition: 'fill 300ms cubic-bezier(0.22,1,0.36,1)' }} />
                      <text
                        x={lx}
                        y={ly}
                        textAnchor={side === 'left' ? 'end' : side === 'right' ? 'start' : 'middle'}
                        className={i >= 4 ? 'kgt-far-label' : undefined}
                        fill="#0f2a20"
                        stroke="#fff"
                        strokeWidth="3"
                        paintOrder="stroke"
                        style={{ fontSize: 13, fontWeight: isHere ? 700 : 600, opacity: reached ? 1 : 0.55, transition: 'opacity 300ms cubic-bezier(0.22,1,0.36,1)' }}
                      >
                        {t(s.name)}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* the group */}
              <g ref={travellerRef} transform={`translate(${P[0].x} ${P[0].y})`}>
                <g style={{ transform: 'scale(calc(1 / var(--z)))' }}>
                  <circle r="22" fill="hsl(var(--primary))" fillOpacity="0.15" className="route-pulse" />
                  <circle r="15" fill="#fff" stroke="hsl(var(--primary))" strokeWidth="2.5" />
                  <TravellerIcon x={-9} y={-9} width={18} height={18} weight="fill" color="hsl(162 94% 19%)" />
                </g>
              </g>
              </g>
            </svg>
          </div>

          {/* snow starts once the group reaches Kashmir */}
          <Snowfall active={inKashmir} density={0.7} outline className="z-10" />

          {/* place card, like a maps location card */}
          <div className="absolute inset-x-2 bottom-2 z-20 md:inset-x-auto md:bottom-6 md:left-6 md:w-[400px]">
            <div aria-live="polite" className="flex items-center gap-3 rounded-2xl bg-white/95 p-2 pr-4 shadow-lg shadow-black/10 ring-1 ring-black/[0.06] backdrop-blur">
              <div className="relative h-14 w-14 shrink-0 md:h-20 md:w-20 overflow-hidden rounded-xl bg-primary/10">
                {stop.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={stop.image} src={stop.image} alt="" className="h-full w-full object-cover duration-500 animate-in fade-in" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-primary">
                    <TravellerIcon className="h-8 w-8" weight="duotone" />
                  </span>
                )}
              </div>
              <div key={`${current}-${lang}`} className="min-w-0 flex-1 duration-500 animate-in fade-in slide-in-from-bottom-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-black/50">
                  <span>
                    {t({ en: 'Stop', gu: 'સ્ટોપ' })} {current + 1}/{STOPS.length}
                  </span>
                  <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-primary">
                    <ModeIcon className="h-3 w-3" weight="bold" />
                    {moving ? t(leaving.label) : t({ en: 'Here now', gu: 'અહીં છો' })}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-base font-bold md:mt-1 md:text-lg">{t(stop.name)}</p>
                <p className="line-clamp-1 text-xs md:line-clamp-2 text-black/60 md:text-sm">{t(stop.note)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* stops strip */}
        <ol className="no-scrollbar mx-auto mt-2 flex w-full max-w-[1400px] md:max-w-[clamp(1088px,145svh,1400px)] items-center gap-1 overflow-x-auto md:mt-4" aria-label={t({ en: 'Stops', gu: 'સ્ટોપ' })}>
          {STOPS.map((s, i) => (
            <li key={i} className="flex shrink-0 items-center gap-1">
              <span
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition-colors duration-300',
                  i === current ? 'bg-primary text-primary-foreground' : i < current ? 'bg-primary/10 text-primary' : 'bg-white text-black/40 ring-1 ring-black/[0.06]'
                )}
              >
                {t(s.name)}
              </span>
              {i < STOPS.length - 1 && <CaretRight className="h-3 w-3 text-black/20" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
