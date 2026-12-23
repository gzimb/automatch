import { memo, useEffect, useId, useLayoutEffect, useReducer, useRef, type CSSProperties, type FC, type ReactNode } from 'react';
import { AUTO_MATCH_KM_MAX, AUTO_MATCH_KM_MIN, type AutoMatchBody } from '../../../../../shared/automatch.ts';

/** Car paint on the dark road, by comparison slot. The slider uses the matching chart colours, darker for a light ground. */
export const PAINT = ['#4a76fb', '#dd5242', '#c3ccc2'] as const;

/** One scenery tile is 720 px wide; three of them cover the widest card while it rolls. */
const TILE = 720;
const TILES = [0, TILE, TILE * 2];
/** How far the leader's nose is from the right edge, and pixels of road for each kilometre. */
export const nose = (wide: boolean) => (wide ? 126 : 46);
export const roll = (wide: boolean) => (wide ? 0.03 : 0.012);

const CLOUDS = ['M90 30a8 8 0 0 1 2-16 14 14 0 0 1 25-3 11 11 0 0 1 18 4 8 8 0 0 1 12 5 6 6 0 0 1 5 10z',
  'M410 22a6 6 0 0 1 2-12 10 10 0 0 1 18-2 8 8 0 0 1 13 3 6 6 0 0 1 8 11z',
  'M600 40a5 5 0 0 1 1-10 9 9 0 0 1 16-2 7 7 0 0 1 12 3 5 5 0 0 1 6 9z'];
const FAR_HILLS = 'M0 80L0 34.2 12 33 24 32.2 36 31.9 48 32.1 60 32.7 72 33.8 84 35.2 96 36.8 108 38.5 120 40.2 132 41.7 144 43 156 43.9 168 44.3 180 44.3 192 43.9 204 43 216 41.9 228 40.6 240 39.1 252 37.8 264 36.6 276 35.8 288 35.4 300 35.4 312 36 324 37 336 38.5 348 40.3 360 42.4 372 44.7 384 47 396 49.2 408 51.2 420 53 432 54.4 444 55.5 456 56.3 468 56.7 480 56.9 492 56.8 504 56.5 516 56.1 528 55.6 540 55 552 54.4 564 53.7 576 53 588 52.2 600 51.2 612 50 624 48.7 636 47.1 648 45.4 660 43.5 672 41.5 684 39.5 696 37.6 708 35.8 720 34.2L720 80z';
const NEAR_HILLS = 'M0 80L0 53.3 12 53.6 24 54.4 36 55.5 48 57 60 58.8 72 60.8 84 62.8 96 64.7 108 66.4 120 67.6 132 68.3 144 68.4 156 67.9 168 66.8 180 65.2 192 63.1 204 60.7 216 58.2 228 55.7 240 53.5 252 51.7 264 50.3 276 49.6 288 49.4 300 49.9 312 51 324 52.5 336 54.4 348 56.4 360 58.5 372 60.4 384 62.1 396 63.5 408 64.5 420 65 432 65 444 64.8 456 64.1 468 63.3 480 62.4 492 61.5 504 60.6 516 59.9 528 59.4 540 59 552 58.8 564 58.8 576 58.8 588 58.8 600 58.7 612 58.5 624 58.1 636 57.6 648 56.9 660 56.1 672 55.2 684 54.4 696 53.8 708 53.4 720 53.3L720 80z';
const GROUND = 'M0 80L0 68.6 12 67.7 24 67.4 36 67.6 48 68.2 60 69.1 72 70 84 70.8 96 71.3 108 71.5 120 71.6 132 71.7 144 71.9 156 72.3 168 72.8 180 73.3 192 73.7 204 73.8 216 73.5 228 72.6 240 71.4 252 69.9 264 68.4 276 67.2 288 66.5 300 66.6 312 67.3 324 68.6 336 70.3 348 72 360 73.4 372 74.3 384 74.6 396 74.4 408 73.8 420 72.9 432 72 444 71.2 456 70.7 468 70.5 480 70.4 492 70.3 504 70.1 516 69.7 528 69.2 540 68.7 552 68.3 564 68.2 576 68.5 588 69.4 600 70.6 612 72.1 624 73.6 636 74.8 648 75.5 660 75.4 672 74.7 684 73.4 696 71.7 708 70 720 68.6L720 80z';
const HOUSES = [[196, 45.3], [232, 38.0], [560, 41.8]];
const PLANTS: { dark: boolean; d: string; crown?: number[] }[] = [
  { dark: true, d: 'M59.1 72.1v-13.6h1.8v13.6z', crown: [60, 50.4, 6.1, 15.0] },
  { dark: false, d: 'M73.1 73.2v-10.4h1.8v10.4z', crown: [74, 56.1, 4.7, 11.4] },
  { dark: false, d: 'M136 75.1a7 7 0 0 1 7.7-7 7.7 7.7 0 0 1 13.3 0 7 7 0 0 1 7 7z' },
  { dark: true, d: 'M261.1 71.6v-12.0h1.8v12.0z', crown: [262, 52.2, 5.4, 13.2] },
  { dark: true, d: 'M312 72.4a9 9 0 0 1 9.9-9 9.9 9.9 0 0 1 17.1 0 9 9 0 0 1 9 9z' },
  { dark: false, d: 'M401.1 77.1v-9.6h1.8v9.6z', crown: [402, 61.2, 4.3, 10.6] },
  { dark: true, d: 'M413.1 76.3v-14.4h1.8v14.4z', crown: [414, 53.4, 6.5, 15.8] },
  { dark: false, d: 'M426.1 75.3v-11.2h1.8v11.2z', crown: [427, 57.1, 5.0, 12.3] },
  { dark: true, d: 'M508 72.6a6 6 0 0 1 6.6-6 6.6 6.6 0 0 1 11.4 0 6 6 0 0 1 6 6z' },
  { dark: true, d: 'M609.1 74.9v-12.8h1.8v12.8z', crown: [610, 54.3, 5.8, 14.1] },
  { dark: false, d: 'M652 78.0a8 8 0 0 1 8.8-8 8.8 8.8 0 0 1 15.2 0 8 8 0 0 1 8 8z' },
];

const Layer: FC<{ shift: number; children: ReactNode }> = ({ shift, children }) => (
  <div className="absolute bottom-0 left-0" style={{ transform: `translateX(${(-(shift % TILE)).toFixed(1)}px)` }}>{children}</div>
);
const Tiles: FC<{ children: ReactNode }> = ({ children }) => (
  <svg width={TILE * 3} height="80" viewBox={`0 0 ${TILE * 3} 80`} className="block max-w-none">{TILES.map((x) => <g key={x} transform={`translate(${x} 0)`}>{children}</g>)}</svg>
);
const Clouds = memo(() => <Tiles><g fill="#ffffff" opacity="0.85">{CLOUDS.map((d) => <path key={d} d={d} />)}</g></Tiles>);
const FarHills = memo(() => <Tiles><path fill="#c9d9b6" d={FAR_HILLS} /></Tiles>);
const NearHills = memo(() => <Tiles><path fill="#abc793" d={NEAR_HILLS} />
  {HOUSES.map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`}>
    <path fill="#f3efe0" d="M2 20V9h20v11zM22 20v-8h13v8z" /><path fill="#b9654c" d="M0 10L12 1l12 9zM21 13l7.5-6 8.5 6z" /><path fill="#6b7a5c" d="M6 12h4v4H6zM14 12h4v8h-4zM26 14h4v3h-4z" />
  </g>)}</Tiles>);
const Trees = memo(() => <Tiles><path fill="#8fb277" d={GROUND} />
  {PLANTS.map((p) => <g key={p.d} fill={p.dark ? '#6f9159' : '#7fa267'}><path d={p.d} />{p.crown ? <ellipse cx={p.crown[0]} cy={p.crown[1]} rx={p.crown[2]} ry={p.crown[3]} /> : null}</g>)}</Tiles>);

/** Hills, houses and trees. Each layer passes at its own speed, tied to the distance. */
export const Landscape: FC<{ road: number; clouds?: number }> = ({ road, clouds = 1 }) => <>
  {clouds > 0 ? <div style={{ opacity: clouds }}><Layer shift={road * 0.04}><Clouds /></Layer></div> : null}
  <Layer shift={road * 0.1}><FarHills /></Layer>
  <Layer shift={road * 0.24}><NearHills /></Layer>
  <Layer shift={road * 0.5}><Trees /></Layer>
</>;

export const Scenery: FC<{ road: number; children?: ReactNode }> = ({ road, children }) => (
  <div aria-hidden="true" className="relative h-20 overflow-hidden bg-[linear-gradient(#aecbf4,#eef2e4_78%)]">
    <Landscape road={road} />
    {children}
  </div>
);

const SHAPES: Record<'sedan' | 'suv' | 'hatchback', { body: string; glass: string; shine: string; seams: string }> = {
  sedan: {
    body: 'M12 72C7 67 5 58 7 50c1-7 5-12 12-14l41-5C80 18 104 9 140 8c34-1 56 7 80 25 32 2 63 6 81 14 10 4 14 10 14 17 0 6-3 8-8 9l-29 1a26 26 0 0 0-52 0H92a26 26 0 0 0-52 0z',
    glass: 'M84 32c14-10 30-16 54-17l2 17zM148 32l-2-17c24 0 40 6 59 17z',
    shine: 'M112 32l14-16 8-1-14 17zM170 32l8-13 7 3-7 10z',
    seams: 'M144 33l1 38M88 34c-2 8 0 14 5 20M214 34c4 12 3 24-2 37',
  },
  suv: {
    body: 'M12 72C6 67 4 53 6 41c1-9 4-15 9-20L31-1C36-7 45-9 58-9h88c22 0 37 6 51 18l23 21c33 1 62 5 79 11 12 4 16 12 16 21 0 6-3 8-8 9l-29 1a26 26 0 0 0-52 0H92a26 26 0 0 0-52 0z',
    glass: 'M29 27L42 6c3-5 8-7 16-7h23v28zM88-1h52l2 28H88zM147-1c19 0 32 5 43 15l15 13h-56z',
    shine: 'M106 27l15-28h9l-15 28zM166 27l10-23 8 5-7 18z',
    seams: 'M144.5 29l1 42M85 29c-1 12 1 19 8 25M214 32c4 12 3 25-2 39M46-9h104',
  },
  hatchback: {
    body: 'M12 72C6 67 5 56 7 47c2-8 6-14 15-18L48 13C62 6 86 4 118 4c40 0 70 10 98 28 34 2 66 7 84 15 11 4 15 10 15 17 0 6-3 8-8 9l-29 1a26 26 0 0 0-52 0H92a26 26 0 0 0-52 0z',
    glass: 'M42 31l18-13c8-5 18-7 30-7v20zM97 11h38l3 20H97zM143 11c25 1 41 7 60 20h-57z',
    shine: 'M108 31l13-20h8l-12 20zM170 31l7-14 8 4-6 10z',
    seams: 'M142 33l1 38M88 33c-2 9 0 16 5 21M212 34c4 12 3 24-2 37',
  },
};

/** A car seen from the side, facing right. `currentColor` is the paint. */
export const RaceCar: FC<{ body: AutoMatchBody; width: number; wheel?: number; lean?: number; rush?: number; className?: string; style?: CSSProperties }> = ({ body, width, wheel = 0, lean = 0, rush = 0, className = '', style }) => {
  const id = useId().replace(/[^\w-]/g, '');
  const shape = SHAPES[body === 'unknown' ? 'sedan' : body];
  return <svg aria-hidden="true" data-body={body} viewBox="0 0 320 96" width={width} height={Math.round(width * 0.3)} className={`overflow-visible ${className}`} style={style}>
    <defs>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity="0.26" /><stop offset="0.45" stopColor="#ffffff" stopOpacity="0" /><stop offset="1" stopColor="#0d1210" stopOpacity="0.42" /></linearGradient>
      <linearGradient id={`${id}r`}><stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset="1" stopColor="#ffffff" stopOpacity="0.9" /></linearGradient>
    </defs>
    {rush > 0.01 ? <path fill={`url(#${id}r)`} opacity={rush.toFixed(2)} d="M-150 34H4v2H-150zM-110 52H0v2.4H-110zM-170 70H20v2H-170z" /> : null}
    <ellipse cx="160" cy="92" rx="156" ry="5" fill="#0d1210" opacity="0.5" />
    <g style={{ transformOrigin: '60px 80px', transform: `rotate(${lean.toFixed(2)}deg)` }}>
      <path fill="currentColor" d={shape.body} /><path fill={`url(#${id}s)`} d={shape.body} />
      <path fill="#0d1210" d="M40 73a26 26 0 0 1 52 0zM226 73a26 26 0 0 1 52 0z" />
      <path fill="#131b18" d={shape.glass} /><path fill="#ffffff" opacity="0.2" d={shape.shine} />
      <path fill="none" stroke="#0d1210" strokeOpacity="0.28" strokeWidth="1.4" d={shape.seams} />
      <path fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" d="M22 43c80-5 190-5 272 8" />
      <path fill="#0d1210" fillOpacity="0.35" d="M122 44h13v2.6h-13zM190 45h13v2.6h-13z" />
      <path fill="#fff7dc" d="M296 49c8 2 13 5 15 9l-13-1c-3-2-4-5-2-8z" /><path fill="#ff6a55" d="M8 45l13-3v6l-14 3z" />
    </g>
    {[66, 252].map((x) => <g key={x} style={{ transformOrigin: `${x}px 73px`, transform: `rotate(${wheel.toFixed(1)}deg)` }}>
      <circle cx={x} cy="73" r="20" fill="#0d1210" /><circle cx={x} cy="73" r="13.5" fill="#d9dfd8" />
      <path stroke="#6d776e" strokeWidth="2.4" strokeLinecap="round" d={`M${x} 73V61.5M${x} 73l10.9-3.6M${x} 73l6.8 9.3M${x} 73l-6.8 9.3M${x} 73l-10.9-3.6`} /><circle cx={x} cy="73" r="3" fill="#3a453d" />
    </g>)}
  </svg>;
};

/** A dashed outline on the road, for a car that does not fit the wishes. */
export const GhostCar: FC<{ body: AutoMatchBody; wide: boolean }> = ({ body, wide }) => (
  <svg data-testid="automatch-ghost" data-body={body} aria-hidden="true" viewBox="0 0 320 96" width={wide ? 176 : 120} height={wide ? 53 : 36} className="flex-none overflow-visible">
    <g fill="none" stroke="#d3dbd0" strokeWidth={wide ? 2.8 : 3.6} strokeDasharray={wide ? '7 6' : '9 7'} strokeLinecap="round">
      <path d={SHAPES[body === 'unknown' ? 'sedan' : body].body} /><circle cx="66" cy="73" r="19" /><circle cx="252" cy="73" r="19" /></g>
  </svg>
);

export interface Race {
  /** The distance being shown now. It catches up with the chosen distance, and runs ahead of it while playing. */
  view: number;
  /** 0 to 1 while cars drive in from the left. */
  launch: number;
  /** The one car driving in after a swap; null when all of them do. */
  enter: string | null;
  /** 0 to 1, how fast the road is passing. */
  pace: number;
  playing: boolean;
  play: () => void;
  stop: () => void;
}

export const canAnimate = () => typeof requestAnimationFrame === 'function' &&
  !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

/**
 * One loop moves the cars, the slider and the numbers together. It only changes what is shown;
 * the shopper's chosen distance is never written from here. Without animation (reduced motion)
 * values change at once and "play" steps through the overtakes.
 */
export function useRace(km: number, started: boolean, carIds: readonly string[], turns: readonly number[], held: boolean): Race {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const s = useRef({ view: km, launch: 1, enter: null as string | null, pace: 0, playing: false, mode: 'jump', start: km, hold: 0, frame: 0, timer: undefined as ReturnType<typeof setTimeout> | undefined }).current;
  const latest = useRef({ km, turns });
  latest.current = { km, turns };
  const before = useRef<{ km: number; started: boolean; carIds: readonly string[] } | null>(null);

  const settle = () => { s.view = latest.current.km; s.launch = 1; s.enter = null; s.pace = 0; s.playing = false; redraw(); };
  const run = (mode: 'play' | 'first' | 'follow' | 'jump') => {
    s.mode = mode;
    clearTimeout(s.timer);
    if (!canAnimate()) {
      if (s.frame) cancelAnimationFrame(s.frame);
      s.frame = 0;
      if (mode !== 'play') return settle();
      const stops = [AUTO_MATCH_KM_MIN, ...latest.current.turns, AUTO_MATCH_KM_MAX];
      const step = () => {
        const next = stops.shift();
        if (next === undefined) return settle();
        s.view = next; s.launch = 1; redraw();
        s.timer = setTimeout(step, 1100);
      };
      return step();
    }
    redraw();
    if (s.frame) return;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const goal = s.playing ? AUTO_MATCH_KM_MAX : latest.current.km;
      const left = goal - s.view;
      let v = s.view;
      if (s.mode === 'follow') v += left * (1 - Math.exp(-dt / 0.05));
      else {
        // The race slows down around each overtake, and at both ends.
        const race = s.mode === 'play' || s.mode === 'first';
        const near = race ? Math.max(0, ...latest.current.turns.map((t) => Math.exp(-(((v - t) / 3200) ** 2)))) : 0;
        const ends = Math.min(1, 0.16 + Math.abs(v - s.start) / 6000, 0.1 + Math.abs(left) / 9000);
        v += Math.sign(left) * Math.min(Math.abs(left), (race ? 18000 : 62000) * (1 - 0.84 * near) * ends * dt);
      }
      if (Math.abs(goal - v) < 60) v = goal;
      const pace = Math.min(1, Math.abs(v - s.view) / dt / 18000);
      s.pace += (pace - s.pace) * Math.min(1, dt * 9);
      s.view = v;
      // At the end of the range the race waits a moment, then returns to the chosen distance.
      if (s.playing && v === AUTO_MATCH_KM_MAX) {
        if (!s.hold) s.hold = now + 900;
        else if (now >= s.hold) { s.playing = false; s.hold = 0; s.mode = 'jump'; s.start = v; }
      }
      s.launch = Math.min(1, s.launch + dt / 0.9);
      if (s.launch === 1) s.enter = null;
      const done = !s.playing && v === latest.current.km && s.launch === 1 && s.pace < 0.02;
      if (done) s.pace = 0;
      s.frame = done ? 0 : requestAnimationFrame(tick);
      redraw();
    };
    s.frame = requestAnimationFrame(tick);
  };

  useLayoutEffect(() => {
    const old = before.current;
    before.current = { km, started, carIds };
    if (!old) return;
    if (started && !old.started) {
      Object.assign(s, { view: AUTO_MATCH_KM_MIN, start: AUTO_MATCH_KM_MIN, launch: 0, enter: null, playing: false, hold: 0 });
      return run('first');
    }
    const added = carIds.filter((id) => !old.carIds.includes(id));
    if (!added.length && km === old.km) return;
    if (added.length && started) { s.launch = 0; s.enter = added.length === 1 ? added[0] : null; }
    Object.assign(s, { playing: false, hold: 0, start: s.view });
    run(held && !added.length ? 'follow' : 'jump');
  }, [km, started, carIds.join()]);
  useEffect(() => () => { if (s.frame) cancelAnimationFrame(s.frame); s.frame = 0; clearTimeout(s.timer); }, []);

  const stop = () => { if (!s.playing) return; Object.assign(s, { playing: false, hold: 0, start: s.view }); run('jump'); };
  const play = () => {
    if (s.playing) return stop();
    Object.assign(s, { view: AUTO_MATCH_KM_MIN, start: AUTO_MATCH_KM_MIN, launch: 0, enter: null, playing: true, hold: 0 });
    run('play');
  };
  return { view: s.view, launch: s.launch, enter: s.enter, pace: s.pace, playing: s.playing, play, stop };
}
