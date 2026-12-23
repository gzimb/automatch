import { useEffect, useLayoutEffect, useReducer, useRef, type CSSProperties, type FC, type ReactNode } from 'react';
import {
  AUTO_MATCH_CATALOG,
  AUTO_MATCH_COPY,
  AUTO_MATCH_EXAMPLES,
  AUTO_MATCH_KM_MIN,
  AUTO_MATCH_LOCALE,
  AUTO_MATCH_WELCOME_SIGNS,
  fillAutoMatchCopy,
  matchesAutoMatchCriteria,
  matchingAutoMatchCars,
  pickAutoMatchCars,
  type AutoMatchBody,
  type AutoMatchCar,
  type AutoMatchCostSettings,
  type AutoMatchExample,
} from '../../../../../shared/automatch.ts';
import { Landscape, PAINT, RaceCar, canAnimate, roll } from './RaceWorld.tsx';

/** What the card needs to know while the scene turns into it. */
export interface CardStage {
  /** The scene is still on top; the race starts when it has gone. */
  landing: boolean;
  /** The scene draws the road, so the card's own road is hidden. */
  covered: boolean;
  /** The card came from the scene, so its parts rise into place. */
  rise: boolean;
  /** Pixels of road the scene has travelled. */
  road: number;
}
export function riseIn(stage: CardStage | null, delay: number): CSSProperties | undefined {
  return stage?.rise ? { animation: `am-rise .6s ${delay}s backwards ${SPRING}` } : undefined;
}

type Goal = 'home' | 'look' | 'card';
type Target = { x: number; y: number; w: number; h: number; cars: { x: number; y: number; w: number }[]; lines: number[] };
type Plate = { car: AutoMatchCar; fits: boolean | null };

const copy = AUTO_MATCH_COPY;
const SPRING = 'cubic-bezier(.2,.8,.2,1)';
/** The full drive takes at least this long, then the scene becomes the card: under two seconds with the fade. */
const LOOK_S = 1;
const MORPH_S = 0.72;
const BACK_S = 0.62;
const FADE_S = 0.11;
const SKY = 80;
const SPOT = [50, 83, 17];
const SIGN_AT = [17, 50, 83];
const HOME_CARS: AutoMatchBody[] = ['suv', 'sedan', 'hatchback'];
const PLATES = 6;
const CLOUD = 'M14 34a12 12 0 0 1 2-24 20 20 0 0 1 36-4 16 16 0 0 1 26 6 12 12 0 0 1 18 6 9 9 0 0 1 10 16z';
const KEYFRAMES = `@keyframes am-rise{from{opacity:0;transform:translateY(20px)}}@keyframes am-drivein{from{transform:translateX(-115vw)}}
@media (prefers-reduced-motion:reduce){.am-scene *{animation:none!important;transition:none!important}}`;
const WIDE_PX = 766;
const sizes = (wide: boolean) => wide
  ? { scale: 1.45, lane: 80, near: 30, car: 170, slots: 6, drift: 20, lift: 12, radius: 20, creep: 60, perKey: 2.4, sign: 128, plate: 134, cruise: 90 }
  : { scale: 1.2, lane: 64, near: 24, car: 92, slots: 3, drift: 6, lift: 9, radius: 16, creep: 12, perKey: 0.8, sign: 98, plate: 106, cruise: 45 };
const heroHeight = (wide: boolean) => wide ? 'max(486px, min(560px, calc(100vh - 176px)))' : 'max(536px, min(600px, calc(100vh - 196px)))';
const heroPx = (wide: boolean) => wide ? Math.max(486, Math.min(560, innerHeight - 176)) : Math.max(536, Math.min(600, innerHeight - 196));

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const out3 = (t: number) => 1 - (1 - clamp01(t)) ** 3;
const in2 = (t: number) => clamp01(t) ** 2;
const ease = (t: number) => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
const px = (v: number) => `${v.toFixed(1)}px`;
const eur = (amount: number) => `€${amount.toLocaleString(AUTO_MATCH_LOCALE)}`;
const COUNT = AUTO_MATCH_CATALOG.length;

const plateName = (car: AutoMatchCar) => car.shortName.split(',')[0].replace(' 4MATIC', '');
const oncePerName = (cars: readonly AutoMatchCar[]) => cars.filter((car, i) => cars.findIndex((other) => plateName(other) === plateName(car)) === i);
/** Six listings for the roadside: matches and near misses for known wishes, or just listings while they are not known. */
function choosePlates(example: AutoMatchExample | null, settings: AutoMatchCostSettings): Plate[] {
  if (!example) return oncePerName(AUTO_MATCH_CATALOG).filter((_, i) => i % 3 === 0).slice(0, PLATES).map((car) => ({ car, fits: null }));
  const { criteria } = example;
  const picked: AutoMatchCar[] = pickAutoMatchCars(criteria, settings);
  const hits = [...picked, ...matchingAutoMatchCars(criteria).filter((car) => !picked.includes(car))].slice(0, 4);
  const budget = criteria.underEur ?? criteria.budgetEur ?? 20000;
  const misses = oncePerName(AUTO_MATCH_CATALOG.filter((car) => !matchesAutoMatchCriteria(car, criteria)).sort((a, b) => Math.abs(a.priceEur - budget) - Math.abs(b.priceEur - budget)));
  const order = [hits[0], misses[0], hits[1], hits[2], misses[1], hits[3], ...misses.slice(2)].filter((car): car is AutoMatchCar => Boolean(car));
  return order.slice(0, PLATES).map((car) => ({ car, fits: hits.includes(car) }));
}

/** The full drive plays once for each page load; later searches change the text and go straight to the card. */
let drivenOnce = false;

interface WelcomeSceneProps {
  /** Where the scene should be: welcoming, searching until the agent's update arrives, or out of the card's way. */
  goal: Goal;
  /** The example being searched for; null for a typed or spoken request, whose wishes only the agent knows. */
  example: AutoMatchExample | null;
  /** The cars in the comparison, for the drive into their lanes. */
  cars: readonly AutoMatchCar[];
  /** The card's distance, fuel price and years, so the cars that drive in are the ones the card will pick. */
  settings: AutoMatchCostSettings;
  /** The agent's reply when it did not change the comparison. */
  answer: string;
  disabled: boolean;
  onExample: (example: AutoMatchExample) => void;
  children: (stage: CardStage) => ReactNode;
}

/** The welcome, the search and the way into the race, as one moving scene on the card's own road. */
export const WelcomeScene: FC<WelcomeSceneProps> = ({ goal, example, cars, settings, answer, disabled, onExample, children }) => {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const s = useRef({
    phase: (goal === 'card' ? 'card' : 'home') as Goal | 'morph' | 'back', fade: goal === 'card' ? 0 : 1, m: goal === 'card' ? 1 : 0, t: 0, look: 0, trav: 0, road: 0, base: 0, speed: 0, creep: 0, draft: 0,
    full: false, fresh: true, entrance: 0, rise: false, wide: false, W: 0, H: 0, to: null as Target | null,
    example: null as AutoMatchExample | null, plates: [] as Plate[], frame: 0,
  }).current;
  const latest = useRef(goal);
  latest.current = goal;

  const measure = () => {
    const root = rootRef.current;
    const road = root?.querySelector<HTMLElement>('[data-scene-road]');
    if (!root || !road) return null;
    const o = root.getBoundingClientRect(), r = road.getBoundingClientRect(), ground = r.top + SKY;
    return {
      x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height,
      cars: [...road.querySelectorAll<HTMLElement>('[data-scene-car]')].map((el) => { const b = el.getBoundingClientRect(); return { x: b.left - r.left, y: b.bottom - ground, w: Number(el.dataset.sceneCar) }; }),
      lines: [...road.querySelectorAll('[data-scene-line]')].map((el) => el.getBoundingClientRect().top - ground),
    };
  };
  const size = () => {
    const root = rootRef.current;
    if (!root) return;
    s.W = root.clientWidth;
    s.H = root.clientHeight;
    s.wide = s.W >= WIDE_PX;
  };
  const home = () => { Object.assign(s, { phase: 'home', m: 0, fade: 1, trav: 0, look: 0, creep: 0, speed: 0, rise: false, to: null }); };
  const settle = () => { Object.assign(s, { phase: 'card', m: 1, fade: 0, rise: false }); };

  /** Moves on to the wanted phase. A change of shape that has begun always finishes first. */
  const follow = () => {
    const want = latest.current;
    if (s.phase === want || s.phase === 'morph' || s.phase === 'back') return;
    const calm = !canAnimate();
    size();
    if (want === 'look') {
      Object.assign(s, { phase: 'look', m: 0, fade: 1, look: 0, trav: 0, fresh: false, full: !drivenOnce && !calm, example, plates: choosePlates(example, settings) });
      drivenOnce = true;
    } else if (want === 'home') {
      const from = s.phase;
      if (from === 'card' && !calm && measure()) {
        Object.assign(s, { phase: 'back', t: 0, m: 1, fade: 1, speed: 0, creep: 0, fresh: false, H: heroPx(s.wide), road: s.base + AUTO_MATCH_KM_MIN * roll(s.wide) });
      } else {
        home();
        s.fresh = true;
        s.entrance += 1;
      }
    } else if (calm) {
      settle();
    } else if (s.phase === 'home' || !s.full || s.look >= LOOK_S) {
      if (s.phase === 'home') Object.assign(s, { full: false, example: null });
      Object.assign(s, { phase: 'morph', t: 0, m: 0, fresh: false, rise: true, to: null });
    }
    redraw();
    if (!calm) start();
  };

  /** One step of the scene; false when it has come to rest. */
  const step = (dt: number): boolean => {
    const z = sizes(s.wide);
    if (s.phase === 'home') {
      // The cars edge forward while the visitor types.
      const wanted = Math.min(z.creep, s.draft * z.perKey);
      const next = Math.abs(wanted - s.creep) < 0.3 ? wanted : s.creep + (wanted - s.creep) * (1 - Math.exp(-dt / 0.12));
      s.road += next - s.creep;
      s.creep = next;
      return next !== wanted;
    }
    if (s.phase === 'look') {
      const travelled = (t: number) => s.full ? (s.W + 60) * out3(t / 0.5) + z.drift * Math.max(0, t - 0.25) : 0;
      const moved = s.full ? travelled(s.look + dt) - travelled(s.look) : z.cruise * dt;
      s.look += dt;
      s.trav = travelled(s.look);
      s.road += moved;
      s.speed = moved / dt;
      if (latest.current !== 'look') follow();
      return true;
    }
    if (s.phase === 'morph' || s.phase === 'back') {
      const back = s.phase === 'back';
      s.t = Math.min(1, s.t + dt / (back ? BACK_S : MORPH_S));
      s.speed = s.speed * Math.exp(-dt / 0.3) + (!back && s.t < 0.5 ? 1500 * dt : 0);
      s.road += s.speed * dt;
      s.m = back ? 1 - ease(s.t) : ease(s.t);
      // Measured each time, because the card's text can still settle while it appears.
      s.to = measure();
      if (s.t < 1) return true;
      if (back) home();
      else Object.assign(s, { phase: 'card', base: s.road - AUTO_MATCH_KM_MIN * roll(s.wide) });
      if (latest.current !== (back ? 'home' : 'card')) follow();
      return !back;
    }
    s.fade = Math.max(0, s.fade - dt / FADE_S);
    return s.fade > 0;
  };
  const latestStep = useRef(step);
  latestStep.current = step;
  const start = () => {
    if (s.frame) return;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 0.016;
      last = now;
      s.frame = latestStep.current(dt) ? requestAnimationFrame(tick) : 0;
      redraw();
    };
    s.frame = requestAnimationFrame(tick);
  };

  useLayoutEffect(() => {
    size();
    redraw();
    const root = rootRef.current;
    if (!root || typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(() => {
      if (s.phase === 'morph' || s.phase === 'back' || root.clientWidth === s.W) return;
      size();
      redraw();
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(follow, [goal]);
  useEffect(() => {
    const typed = (event: Event) => {
      const field = event.target;
      if (s.phase !== 'home' || !canAnimate() || !(field instanceof HTMLTextAreaElement)) return;
      s.draft = field.value.length;
      start();
    };
    document.addEventListener('input', typed);
    return () => { document.removeEventListener('input', typed); if (s.frame) cancelAnimationFrame(s.frame); s.frame = 0; };
  }, []);

  const { phase, m, W, to, wide } = s;
  const z = sizes(wide);
  const atHome = phase === 'home', look = phase === 'look', back = phase === 'back', morph = phase === 'morph';
  const shaping = morph || back || phase === 'card';
  const h = 1 - m;
  const known = s.full && s.example !== null;
  const landingCar = (goalCar: Target['cars'][number] | null, width: number) => lerp(z.lane - z.lift, goalCar ? goalCar.y : z.lane - 12, m) - width * 0.3;

  // The welcome cars drive off to the right while the cars that match drive in from the left.
  const drawn: { key: string; body: AutoMatchBody; paint: number; width: number; left: string; top: number }[] = [];
  const left = (percent: number, plus: number) => `calc(${percent.toFixed(3)}% + ${px(plus)})`;
  const leave = atHome ? 0 : look ? (known ? in2(s.look / 0.42) : 0) : back ? in2(m) : morph && !known ? in2(m * 1.7) : 1;
  if (leave < 1) HOME_CARS.forEach((body, i) => drawn.push({
    key: `home${i}`, body, paint: i, width: z.car, top: z.lane - z.lift - z.car * 0.3,
    left: left(SPOT[i], s.creep * [1, 0.8, 0.6][i] - z.car / 2 + (back ? -1 : 1) * leave * W * 1.25),
  }));
  const crew = look ? (known && s.example ? pickAutoMatchCars(s.example.criteria, settings) : []) : shaping ? cars : [];
  crew.forEach((car, i) => {
    const lane = shaping && to ? to.cars[i] ?? null : null;
    const width = lerp(z.car, lane ? lane.w : z.car, m);
    const from = look ? -(1 - out3((s.look - 0.3) / 0.5)) * W * 1.1 : back ? W * 1.15 * h : known ? 0 : -W * 0.5 * h;
    drawn.push({
      key: `car${i}`, body: car.body, paint: i % PAINT.length, width, top: landingCar(lane, width),
      left: left((SPOT[i] ?? 50) * h, h * -z.car / 2 + m * (lane ? lane.x : W * 1.3) + from),
    });
  });

  const roadHeight = to && shaping ? lerp(z.lane + z.near, to.h - SKY, m) : z.lane + z.near;
  const lineTop = (i: number) => lerp(z.lane, to && shaping ? to.lines[i] ?? z.lane : z.lane, m);
  const lineOpacity = to && shaping && !to.lines.length ? h : 1;
  const pace = Math.min(1, s.speed / 1500);
  const signsOpacity = look && !s.full ? 0 : back ? clamp01(h * 2 - 1) : morph ? (s.full ? 0 : clamp01(1 - m * 3)) : phase === 'card' ? 0 : 1;
  const slot = W / z.slots;
  // While the agent is still working the road keeps rolling, and a sign that has passed comes round again.
  const plateLeft = (i: number) => {
    const at = (i + 0.5) * slot + W + 60 + z.drift * 0.42 - s.trav;
    const loop = W + slot;
    return at >= -slot / 2 || !loop ? at : ((at + slot / 2) % loop + loop) % loop - slot / 2;
  };
  const showPlates = s.full && (look || morph);
  const found = s.example ? matchingAutoMatchCars(s.example.criteria).length : 0;
  const lookingText = s.example ? fillAutoMatchCopy(copy.lookingFor, { wishes: s.example.wishes }) : copy.lookingForYours;
  const foundText = found === 1 ? fillAutoMatchCopy(copy.oneCarMatches, { n: COUNT }) : fillAutoMatchCopy(copy.carsMatch, { found, n: COUNT });
  const checkingText = fillAutoMatchCopy(copy.checkingCars, { n: COUNT });
  const checked = s.example !== null && (s.look > 0.5 || morph || !canAnimate());
  const enter = (delay: number): CSSProperties | undefined => s.fresh ? { animation: `am-rise .7s ${delay}s backwards ${SPRING}` } : undefined;
  const words = (shown: boolean, hiddenY: number): CSSProperties => ({
    opacity: shown ? 1 : 0, transform: shown ? 'none' : `translateY(${hiddenY}px)`, visibility: shown ? 'visible' : 'hidden', bottom: wide ? 172 : 150,
    transition: `opacity .24s ease, transform .4s ${SPRING}, visibility .24s`,
  });
  const wordsClass = `absolute inset-x-0 top-0 z-[3] flex flex-col items-center justify-center text-center text-white ${wide ? 'px-6' : 'px-3'}`;
  const dashes: CSSProperties = { backgroundPosition: `${(-s.road).toFixed(1)}px 0`, opacity: lineOpacity };
  const dashClass = 'absolute inset-x-0 h-[3px] bg-[linear-gradient(90deg,rgba(255,255,255,0.75)_50%,transparent_50%)] bg-[length:52px_3px]';

  return (
    <div ref={rootRef} data-testid="automatch-stage" data-phase={phase} className="am-scene relative" style={{ minHeight: atHome || look || back ? heroHeight(wide) : undefined }}>
      <style>{KEYFRAMES}</style>
      {shaping ? <div className={back ? 'pointer-events-none opacity-0 transition-opacity duration-200' : undefined}>
        {children({ landing: morph || s.fade > 0, covered: morph || back, rise: s.rise, road: s.base })}
      </div> : null}
      {s.fade > 0 ? <div aria-hidden="true" className="pointer-events-none absolute z-[2] overflow-hidden bg-[#38453b]" style={{
        left: to ? to.x * m : 0, top: to ? to.y * m : 0, width: shaping && W ? lerp(W, to ? to.w : W, m) : '100%', height: shaping && s.H ? lerp(s.H, to ? to.h : s.H, m) : '100%', opacity: s.fade,
        borderRadius: `${px(z.radius - m)} ${px(z.radius - m)} ${px(h * z.radius)} ${px(h * z.radius)}`,
      }}>
        <div className="absolute inset-x-0 top-0 overflow-hidden bg-[linear-gradient(#aecbf4,#eef2e4_78%)]" style={{ bottom: roadHeight }}>
          <div className="absolute inset-0" style={{ opacity: h }}>
            <div className={`absolute inset-0 ${wide ? 'bg-[linear-gradient(#1f4adc_0,#2350de_60%,#6391ef_84%,#cfe2f2_100%)]' : 'bg-[linear-gradient(#1f4adc_0,#2350de_58%,#6391ef_84%,#cfe2f2_100%)]'}`} />
            <svg viewBox="0 0 120 34" width={wide ? 104 : 66} className="absolute overflow-visible" style={wide ? { left: '3.5%', top: '40%', opacity: 0.85 } : { left: -16, top: '9%', opacity: 0.4 }}><path fill="#ffffff" d={CLOUD} /></svg>
            <svg viewBox="0 0 120 34" width={wide ? 88 : 58} className="absolute overflow-visible" style={wide ? { right: '4%', top: '17%', opacity: 0.8 } : { right: -14, top: '5%', opacity: 0.4 }}><path fill="#ffffff" d={CLOUD} /></svg>
            <div className={`absolute h-[900px] rounded-[50%] ${wide ? 'bg-[linear-gradient(#b5dd84_0,#9ccb73_78px,#86b266_148px)]' : 'bg-[linear-gradient(#b5dd84_0,#9ccb73_76px,#86b266_146px)]'}`} style={{ left: wide ? '-20%' : '-50%', right: wide ? '-20%' : '-50%', bottom: wide ? -772 : -774, transform: `translateY(${px(m * 130)})` }} />
          </div>
          <div className="absolute bottom-0 left-0 h-20 w-full" style={{ transform: `scale(${lerp(z.scale, 1, m).toFixed(4)})`, transformOrigin: '0 100%' }}><Landscape road={s.road} clouds={m} /></div>
          {AUTO_MATCH_WELCOME_SIGNS.map((lines, i) => <div key={`${lines[0]}${s.entrance}`} className="absolute bottom-0 transition-opacity duration-200" style={{ left: `calc(${SIGN_AT[i]}% - ${px(s.trav)})`, opacity: signsOpacity }}>
            <div className="absolute bottom-0 flex flex-col items-center" style={{ left: -z.sign / 2, width: z.sign, ...enter(0.55) }}>
              <span className={`box-border flex w-full items-center whitespace-nowrap bg-[#1f4adc] text-left font-medium text-white shadow-[0_0_0_2px_#ffffff] ${wide ? 'gap-[9px] rounded-lg px-[11px] pb-2 pt-[7px] text-[14px] leading-[17px]' : 'gap-[7px] rounded-[7px] px-2 pb-1.5 pt-[5px] text-[12.5px] leading-4'}`}>
                <b className={`font-medium leading-none ${wide ? 'text-[26px]' : 'text-[22px]'}`}>{i + 1}</b><span>{lines[0]}<br />{lines[1]}</span></span>
              <span className={`w-1 bg-white ${wide ? 'h-[18px]' : 'h-3.5'}`} /></div></div>)}
          {showPlates ? Array.from({ length: z.slots }, (_, k) => <div key={k} className="absolute bottom-0" style={{ left: plateLeft(k), opacity: clamp01(1 - m * 2.6) }}>
            <div className="absolute bottom-0 flex flex-col items-center gap-1" style={{ left: -z.plate / 2, width: z.plate }}>
              {s.plates.map((plate, i) => ({ ...plate, i })).filter(({ i }) => i % z.slots === k).map(({ car, fits, i }) => {
                const marked = fits !== null && (morph || s.look > 0.48 + i * 0.06);
                return <span key={car.id} className={`relative box-border w-full whitespace-nowrap rounded-[7px] bg-white text-left font-medium tracking-[-0.01em] ${marked && !fits ? 'text-[#6b746c]' : 'text-[#2a332d]'} ${wide ? 'px-[11px] pb-2 pt-[7px] text-[14px] leading-[18px]' : 'px-2 pb-1.5 pt-[5px] text-[12.5px] leading-4'}`}>
                  <span className={`block overflow-hidden text-ellipsis ${wide ? 'pr-4' : ''}`}>{plateName(car)}</span><b className={`block font-semibold ${wide ? 'text-[17px] leading-5' : 'text-[15px] leading-[18px]'}`}>{eur(car.priceEur)}</b>
                  {marked ? <svg width={wide ? 18 : 16} height={wide ? 18 : 16} viewBox="0 0 24 24" fill="none" stroke={fits ? '#3f7a34' : '#a8371f'} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className={`absolute right-[7px] ${wide ? 'top-1/2 -translate-y-1/2' : 'bottom-[7px]'}`}><path d={fits ? 'M5 13l5 5L19 7' : 'M7 7l10 10M17 7L7 17'} /></svg> : null}
                </span>;
              })}
              <span className={`-mt-1 w-1 bg-white ${wide ? 'h-[18px]' : 'h-3.5'}`} /></div></div>) : null}
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-[#38453b]" style={{ height: roadHeight }}>
          <div className="absolute inset-x-0 top-0 h-[3px] bg-white opacity-85" />
          <div className={dashClass} style={{ ...dashes, top: lineTop(0) }} />
          <div className={dashClass} style={{ ...dashes, top: lineTop(1) }} />
          {drawn.map((car) => <RaceCar key={`${car.key}-${s.entrance}`} body={car.body} width={car.width} wheel={s.road / roll(wide) / 40} rush={pace * 0.85} lean={-1.5 * pace} className="absolute"
            style={{ left: car.left, top: car.top, color: PAINT[car.paint], animation: s.fresh ? 'am-drivein 1.2s cubic-bezier(.12,.8,.24,1)' : undefined }} />)}
        </div>
      </div> : null}
      {phase === 'card' ? null : <>
        <div className={wordsClass} style={words(atHome, -18)}>
          <p className={`m-0 font-semibold leading-[1.2] tracking-[-0.02em] ${wide ? 'text-[21px]' : 'text-[19px]'}`} style={enter(0.02)}>{copy.welcomeName}</p>
          <h2 className={`mb-0 font-medium leading-[1.04] tracking-[-0.04em] [text-wrap:balance] ${wide ? 'mt-2.5 max-w-[720px] text-[52px]' : 'mt-2 max-w-[312px] text-[35px] [@media(max-height:690px)]:text-[33px]'}`} style={enter(0.08)}>{copy.welcomeTitle}</h2>
          <div className={`flex items-center justify-center leading-normal [text-wrap:balance] ${wide ? 'mt-3 min-h-10 max-w-[640px] text-[17.5px]' : 'mt-2.5 min-h-12 max-w-[290px] text-[16px]'}`} style={enter(0.16)}>
            {answer ? <p role="status" className="m-0 rounded-[10px] bg-white px-3.5 py-[9px] text-[15px] leading-[1.4] text-foreground">{answer}</p>
              : <p className="m-0">{fillAutoMatchCopy(copy.welcomeText, { n: COUNT })}</p>}
          </div>
          <div className="mt-3.5 flex flex-wrap justify-center gap-2" style={enter(0.24)}>
            {AUTO_MATCH_EXAMPLES.map((item) => <button key={item.label} type="button" disabled={disabled} onClick={() => onExample(item)}
              className={`min-h-11 whitespace-nowrap rounded-full border-0 bg-white text-[15px] font-medium text-foreground hover:bg-accent focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white ${wide ? 'px-[18px]' : 'px-[15px]'}`}>{item.label}</button>)}
          </div>
          <ol className="sr-only"><li>{copy.welcomeStep1}</li><li>{copy.welcomeStep2}</li><li>{copy.welcomeStep3}</li></ol>
        </div>
        <div className={wordsClass} style={words(look, atHome || back ? 18 : -18)}>
          <h2 className={`m-0 font-medium leading-[1.08] tracking-[-0.04em] [text-wrap:balance] ${wide ? 'max-w-[760px] text-[44px]' : 'max-w-[312px] text-[30px]'}`}>{lookingText}</h2>
          <p className={`mb-0 font-medium leading-normal tabular-nums ${wide ? 'mt-3 text-[19px]' : 'mt-2.5 text-[17px]'}`}>{checked ? foundText : checkingText}</p>
        </div>
      </>}
      <p role="status" className="sr-only">{look ? `${lookingText} ${s.example ? foundText : checkingText}` : ''}</p>
    </div>
  );
};
