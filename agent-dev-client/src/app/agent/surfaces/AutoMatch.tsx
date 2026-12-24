import { useContext, useEffect, useLayoutEffect, useRef, useState, type FC, type FormEvent, type KeyboardEvent } from 'react';
import { observer } from 'mobx-react-lite';
import type { A2uiNodeViewProps } from '@/app/lib/a2ui/catalog.tsx';
import { A2uiSurfaceContext } from '@/app/lib/a2ui/surface-context.ts';
import { stageFieldDraft } from '@/app/lib/a2ui/field-draft.ts';
import { str } from '@/app/lib/a2ui/props.ts';
import { SurfaceHeader } from '@/app/lib/a2ui/blocks/SurfaceHeader.tsx';
import { LazyMarkdown } from '@/app/lib/components/LazyMarkdown';
import { useMessagingStore } from '@/app/lib/hooks';
import { WelcomeScene, riseIn, type CardStage } from '../automatch/WelcomeScene.tsx';
import { GhostCar, PAINT, RaceCar, Scenery, canAnimate, nose, roll, useRace } from '../automatch/RaceWorld.tsx';
import {
  AUTO_MATCH_CATALOG,
  AUTO_MATCH_CLOSE_EUR,
  AUTO_MATCH_COPY,
  AUTO_MATCH_KM_MAX,
  AUTO_MATCH_KM_MIN,
  AUTO_MATCH_KM_STEP,
  AUTO_MATCH_LOCALE,
  AUTO_MATCH_RANKS,
  AUTO_MATCH_TEST_DRIVE_NOTICE,
  AUTO_MATCH_YEARS_MAX,
  AUTO_MATCH_YEARS_MIN,
  adviceText,
  advise,
  analyseAutoMatchDistance,
  autoMatchFollowUps,
  autoMatchFooter,
  autoMatchCarName,
  autoMatchLaneName,
  autoMatchModelName,
  canRaceAutoMatch,
  clampAutoMatchKm,
  fillAutoMatchCopy,
  getAutoMatchCar,
  getAutoMatchRaceCar,
  matchesAutoMatchCriteria,
  matchingAutoMatchCars,
  moreAutoMatchCars,
  pickAutoMatchCars,
  closestAutoMatchCar,
  describeAutoMatchCriteria,
  rankAutoMatchCars,
  readAutoMatchCriteria,
  roundAutoMatchKm,
  summariseAutoMatch,
  whyTheseAutoMatchCars,
  withAutoMatchFollowUp,
  type AutoMatchAsked,
  type AutoMatchCar,
  type AutoMatchCriteria,
  type AutoMatchExample,
  type AutoMatchFollowUp,
  type AutoMatchRaceCar,
} from '../../../../../shared/automatch.ts';

type Kind = 'annualKm' | 'fuelPriceEur' | 'ownershipYears';
type Change = { kind: Kind | 'setFilters' | 'replaceCar' | 'addCar' | 'removeCar'; fromIds?: string[]; toIds?: string[]; from?: number; to?: number; carId?: string; fromCarId?: string; toCarId?: string };
type Settings = { carIds: string[]; annualKm: number; fuelPriceEur: number; ownershipYears: number; search?: Search };
/** Follow-up buttons tapped on the card, and the search they narrow. */
type Search = { from: string; criteria: AutoMatchCriteria; asked: AutoMatchAsked };
type Action = Record<string, unknown>;
const copy = AUTO_MATCH_COPY;
const SYNC_DELAY_MS = 400;
/** Key presses on the distance control closer together than this are one undo step. */
const JOIN_MS = 700;
const SEARCH_PATH = '/comparison/search';
const MAX_CARS = 3;
/** True once the shopper has given a distance; until then the race runs at the 15,000 km default. */
const CHOSEN_PATH = '/comparison/distanceChosen';
const YEARS = Array.from({ length: AUTO_MATCH_YEARS_MAX - AUTO_MATCH_YEARS_MIN + 1 }, (_, i) => AUTO_MATCH_YEARS_MIN + i);
const FUEL_PRICES = Array.from({ length: 17 }, (_, i) => (120 + i * 5) / 100);
/** Distance signs along the road. */
const POSTS = [10000, 20000, 30000, 40000, 50000, 60000];
/** From this card width the lanes put the name beside the road, not above it. Same as the @3xl container size. */
const WIDE_PX = 766;
const LABEL_PX = 236;
const LINK = 'min-h-11 min-w-11 border-0 bg-transparent p-0 text-sm text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const KNOWN = new Set(AUTO_MATCH_CATALOG.map((car) => car.id));
/** Cars with a fuel figure. The others are only listed, never compared by cost. */
const RACE = new Set(AUTO_MATCH_CATALOG.filter(canRaceAutoMatch).map((car) => car.id));
const fmtNumber = new Intl.NumberFormat(AUTO_MATCH_LOCALE);
const fmtMoney = new Intl.NumberFormat(AUTO_MATCH_LOCALE, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const fmtFuelPrice = new Intl.NumberFormat(AUTO_MATCH_LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pathFor: Record<Kind, string> = {
  annualKm: '/comparison/annualKm', fuelPriceEur: '/comparison/fuelPriceEur', ownershipYears: '/comparison/ownershipYears',
};
/** Each car's colour on the slider, by comparison slot, so it stays the same while the order changes. */
const TRACK = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))'];

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
function safeIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  for (const id of value) {
    if (typeof id === 'string' && RACE.has(id)) seen.add(id);
    if (seen.size === MAX_CARS) break;
  }
  return [...seen];
}
function carsOf(ids: string[]): AutoMatchRaceCar[] {
  return ids.map(getAutoMatchRaceCar).filter((car): car is AutoMatchRaceCar => Boolean(car));
}

function whenAccepted(root: HTMLElement | null, run: () => void): () => void {
  const owner = root?.closest('[data-surface-preview]');
  if (!owner || !owner.hasAttribute('data-surface-preview')) { run(); return () => {}; }
  const observer = new MutationObserver(() => {
    if (!owner.hasAttribute('data-surface-preview')) { observer.disconnect(); run(); }
  });
  observer.observe(owner, { attributes: true, attributeFilter: ['data-surface-preview'] });
  return () => observer.disconnect();
}
/** Short stable key. It is stored in the UI state the agent reads, which has a size limit. */
function shortHash(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) hash = ((hash << 5) + hash + input.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}
const keyOf = (criteria: AutoMatchCriteria) => shortHash(JSON.stringify(criteria));
/** The tapped follow-ups, while the agent's wishes are still the ones they started from or already include them. */
function readSearch(value: unknown, given: AutoMatchCriteria): Search {
  const search = value && typeof value === 'object' ? value as Partial<Search> : {};
  const criteria = readAutoMatchCriteria(search.criteria);
  const key = keyOf(given);
  return search.from && search.asked && typeof search.asked === 'object' && Object.keys(search.asked).length && (search.from === key || keyOf(criteria) === key)
    ? { from: search.from, criteria, asked: search.asked } : { from: key, criteria: given, asked: {} };
}
function nameOf(carId: string | undefined): string {
  const car = getAutoMatchCar(carId);
  return car ? autoMatchCarName(car) : '';
}
function validAction(action: unknown): action is Action {
  if (!action || typeof action !== 'object' || Array.isArray(action)) return false;
  const a = action as Action;
  const valid = (keys: string[]) => Object.keys(a).every((key) => keys.includes(key));
  switch (a.type) {
    case 'setAnnualKm': return valid(['type', 'km']) && typeof a.km === 'number' && Number.isInteger(a.km) && a.km >= AUTO_MATCH_KM_MIN && a.km <= AUTO_MATCH_KM_MAX;
    case 'setFuelPrice': return valid(['type', 'eur']) && typeof a.eur === 'number' && a.eur >= 0 && a.eur <= 20 && Math.abs(a.eur * 100 - Math.round(a.eur * 100)) < 1e-8;
    case 'setOwnershipYears': return valid(['type', 'years']) && typeof a.years === 'number' && Number.isInteger(a.years) && a.years >= AUTO_MATCH_YEARS_MIN && a.years <= AUTO_MATCH_YEARS_MAX;
    case 'setFilters': return valid(['type']);
    case 'replaceCar': return valid(['type', 'slot', 'carId']) && typeof a.slot === 'number' && Number.isInteger(a.slot) && a.slot >= 0 && a.slot < MAX_CARS && typeof a.carId === 'string' && KNOWN.has(a.carId);
    case 'addCar': case 'removeCar': case 'requestTestDrive': return valid(['type', 'carId']) && typeof a.carId === 'string' && KNOWN.has(a.carId);
    default: return false;
  }
}
/** The comparison as it was before the last recorded change, for crossed-out values and "was 2nd". */
function previousOf(settings: Settings, changes: Change[]): Settings | null {
  if (!changes.length) return null;
  let prev: Settings = { ...settings, carIds: [...settings.carIds] };
  for (const change of [...changes].reverse()) {
    if (change.kind === 'annualKm' || change.kind === 'fuelPriceEur' || change.kind === 'ownershipYears') {
      if (typeof change.from === 'number') prev = { ...prev, [change.kind]: change.from };
    } else if (change.kind === 'setFilters') {
      prev.carIds = safeIds(change.fromIds);
    } else if (change.kind === 'replaceCar' && change.toCarId && change.fromCarId) {
      prev.carIds = prev.carIds.map((id) => id === change.toCarId ? change.fromCarId as string : id);
    } else if (change.kind === 'addCar') {
      prev.carIds = prev.carIds.filter((id) => id !== change.carId);
    } else if (change.kind === 'removeCar' && change.carId && !prev.carIds.includes(change.carId)) {
      prev.carIds = [...prev.carIds, change.carId];
    }
  }
  prev.annualKm = clampAutoMatchKm(prev.annualKm);
  return prev;
}
const yearsText = (years: number) => years === 1 ? copy.oneYear : fillAutoMatchCopy(copy.manyYears, { n: years });
const kmText = (km: number) => fmtNumber.format(km);
const shortName = (carId: string) => getAutoMatchCar(carId)?.shortName ?? '';

/** True while the agent is answering something the visitor said, not its own hidden opening request. */
function useAnswering(): boolean {
  const store = useMessagingStore();
  if (!store.userRequestPending) return false;
  const asked = (store.contents as readonly { role?: string; hidden?: boolean }[]).filter((item) => item.role === 'user').pop();
  return Boolean(asked) && !asked?.hidden;
}

/** True once the visitor has written, tapped or said something. The agent's greeting answers a hidden message. */
function useVisitorActed(): boolean {
  const store = useMessagingStore();
  return Boolean(store.voiceAcceptedResponseId) ||
    (store.contents as readonly { role?: string; hidden?: boolean }[]).some((item) => item.role === 'user' && !item.hidden);
}

/**
 * Brings the top of the card back into view once for each new answer. The stage only does this when it
 * changes page, and every AutoMatch answer updates the same page.
 */
function useShowAnswer(root: { current: HTMLElement | null }, message: string, answering: boolean, live: boolean): void {
  const voiceId = useMessagingStore().voiceAcceptedResponseId;
  const waiting = useRef(false);
  const shown = useRef(message);
  const show = () => {
    waiting.current = false;
    const card = root.current;
    if (!live || !card || card.getBoundingClientRect().top >= 0) return;
    card.scrollIntoView({ block: 'start', behavior: canAnimate() ? 'smooth' : 'auto' });
  };
  useEffect(() => { if (voiceId) waiting.current = true; }, [voiceId]);
  useEffect(() => {
    if (answering) waiting.current = true;
    // The answer can have the same words as the last one.
    else if (waiting.current && !voiceId) show();
  }, [answering]);
  useEffect(() => {
    if (!message || message === shown.current) return;
    shown.current = message;
    if (waiting.current) show();
  }, [message]);
}

/** One persistent response surface; all live data and arithmetic are code-owned. */
export const AutoMatch: FC<A2uiNodeViewProps> = observer(({ node }) => {
  const api = useContext(A2uiSurfaceContext);
  const rootRef = useRef<HTMLElement | null>(null);
  const incomingIds = safeIds(node.props.carIds);
  const annualProp = clampAutoMatchKm(numberOr(node.props.annualKm, 15000));
  const fuelProp = numberOr(node.props.fuelPriceEur, 1.5);
  const yearsProp = numberOr(node.props.ownershipYears, 3);
  /** The agent's wishes; `criteria` also has the follow-up buttons tapped on the card. */
  const given = readAutoMatchCriteria(node.props.criteria);
  const search = readSearch(api?.getValue(SEARCH_PATH), given);
  const { criteria } = search;
  const actionList = Array.isArray(node.props.actions) ? node.props.actions : [];
  const initialKey = `${incomingIds.join(',')}|${annualProp}|${fuelProp}|${yearsProp}`;
  // Identifies this agent update, not just its actions: the same action can be asked for again later.
  const actionKey = actionList.length
    ? shortHash(JSON.stringify([actionList, given, initialKey, str(node.props.headline), str(node.props.message)]))
    : '';
  // contentId is set only when an earlier turn is being viewed. Its actions must not run on the live comparison.
  const isHistory = Boolean(api?.contentId);
  const storedIds = api?.getValue('/comparison/carIds');
  const active = node.props.mode === 'comparison' || Array.isArray(storedIds);
  const settings: Settings = {
    carIds: Array.isArray(storedIds) ? safeIds(storedIds) : incomingIds,
    annualKm: clampAutoMatchKm(numberOr(api?.getValue(pathFor.annualKm), annualProp)),
    fuelPriceEur: numberOr(api?.getValue(pathFor.fuelPriceEur), fuelProp),
    ownershipYears: numberOr(api?.getValue(pathFor.ownershipYears), yearsProp),
  };
  const vehicles = carsOf(settings.carIds);
  const rawChanges = api?.getValue('/comparison/lastChanges');
  const changes: Change[] = Array.isArray(rawChanges) ? rawChanges.filter((item) => item && typeof item === 'object') as Change[] : [];
  const actionNotice = str(api?.getValue('/comparison/actionNotice'));
  const rawTestDrives = api?.getValue('/comparison/testDriveResults');
  const testDrives = Array.isArray(rawTestDrives) ? rawTestDrives.filter((id): id is string => typeof id === 'string' && KNOWN.has(id)) : [];

  const [undo, setUndo] = useState<Settings[]>([]);
  const [asked, setAsked] = useState<Record<string, boolean>>({});
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);

  // The welcome scene is the card's home until a request has changed the comparison, and again after "Change".
  // Actions the agent sends with its greeting are not a request, so they are never applied.
  const answering = useAnswering();
  const visitorActed = useVisitorActed();
  /** The answer that last wrote this card. The same search asked twice gives equal props, but is a new answer. */
  const surface = useMessagingStore().a2uiSurfaces?.surfaces.get(api?.surfaceId ?? '') as { lastTouchedResponseId?: string; awaitingReplacement?: boolean; previewToolCallId?: string } | undefined;
  const turnRef = useRef('');
  // An answer's id is stamped before its content arrives, so it only counts once the content is in place.
  if (surface && !surface.awaitingReplacement && !surface.previewToolCallId) turnRef.current = surface.lastTouchedResponseId ?? '';
  const turn = turnRef.current;
  const seenTurn = useRef('');
  useShowAnswer(rootRef, str(node.props.message), answering, !isHistory);
  const greetingKey = useRef('');
  const [away, setAway] = useState(false);
  const [example, setExample] = useState<AutoMatchExample | null>(null);
  const raced = useRef(false);
  // Only saved choices count: while a reply streams in, 15,000 km is first read as 1, which is not a choice.
  if (!isHistory && (api?.getValue(CHOSEN_PATH) === true || changes.length > 0 || testDrives.length > 0 ||
    (typeof api?.getValue('/comparison/actionFingerprint') === 'string' && !actionNotice))) raced.current = true;
  const atHome = active && !isHistory && (away || !raced.current);
  const looking = atHome && (answering || example !== null);
  const wasAnswering = useRef(false);
  /** The agent's message when the visitor last asked something, so only a newer one is shown as the answer. */
  const messageBefore = useRef<string | null>(null);
  useEffect(() => {
    if (answering && !wasAnswering.current) messageBefore.current = str(node.props.message);
    if (!answering && wasAnswering.current) {
      setExample(null);
      // The same search again gives the same card: nothing changes, but it is still the answer.
      if (actionList.length && !actionNotice) setAway(false);
    }
    wasAnswering.current = answering;
  }, [answering]);
  useEffect(() => {
    if (!example || answering) return;
    // The message never left, for example because the connection dropped.
    const timer = setTimeout(() => setExample(null), 10000);
    return () => clearTimeout(timer);
  }, [example, answering]);
  const askExample = (picked: AutoMatchExample) => {
    if (!api || looking) return;
    messageBefore.current = str(node.props.message);
    setExample(picked);
    api.sendIntent(picked.label);
  };
  const goHome = () => { messageBefore.current = null; setAway(true); };
  /** The change in progress: one whole drag, or a burst of key presses, is one undo step. */
  const gesture = useRef<{ start: Settings; at: number; pointer: boolean } | null>(null);

  // Visitor edits reach the server shortly after they stop. Sending a message syncs too (SurfaceRenderer).
  const apiRef = useRef(api);
  apiRef.current = api;
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncNow = () => {
    if (syncTimer.current === null) return;
    clearTimeout(syncTimer.current);
    syncTimer.current = null;
    apiRef.current?.commitValue();
  };
  const syncSoon = () => {
    if (syncTimer.current !== null) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(syncNow, SYNC_DELAY_MS);
  };
  useEffect(() => syncNow, []);

  const readSettings = (): Settings => ({
    carIds: safeIds(api?.getValue('/comparison/carIds') ?? incomingIds),
    annualKm: clampAutoMatchKm(numberOr(api?.getValue(pathFor.annualKm), annualProp)),
    fuelPriceEur: numberOr(api?.getValue(pathFor.fuelPriceEur), fuelProp),
    ownershipYears: numberOr(api?.getValue(pathFor.ownershipYears), yearsProp),
    search: readSearch(api?.getValue(SEARCH_PATH), given),
  });
  /** The same ranking and crossovers the card shows, for the agent's replies. */
  const writeSummary = (s: Settings) => {
    const wishes = s.search?.criteria ?? given;
    const near = s.carIds.length ? null : closestAutoMatchCar(wishes);
    api?.setValue('/comparison/summary', {
      ...summariseAutoMatch(carsOf(s.carIds), s.annualKm, s.fuelPriceEur, s.ownershipYears),
      criteria: wishes,
      ...(near ? { closestMatch: { carId: near.car.id, priceEur: near.car.priceEur, overBudgetEur: near.overEur } } : {}),
    });
  };

  useEffect(() => {
    if (!api || !active || isHistory) return;
    return whenAccepted(rootRef.current, () => {
      const initial: [string, unknown][] = [
        ['/comparison/carIds', incomingIds], [pathFor.annualKm, annualProp],
        [pathFor.fuelPriceEur, fuelProp], [pathFor.ownershipYears, yearsProp],
      ];
      const missing = initial.filter(([path]) => api.getValue(path) === undefined);
      for (const [path, value] of missing) api.setValue(path, value);
      if (missing.length) { writeSummary(readSettings()); api.commitValue(); }
    });
  }, [api, active, isHistory, initialKey]);

  useEffect(() => {
    if (!api || !active || isHistory) return;
    if (!visitorActed) { greetingKey.current = actionKey; seenTurn.current = turn; return; }
    if (actionKey && actionKey === greetingKey.current) return;
    return whenAccepted(rootRef.current, () => {
      const previousKey = str(api.getValue('/comparison/actionFingerprint'));
      const newAnswer = seenTurn.current !== '' && turn !== '' && seenTurn.current !== turn;
      seenTurn.current = turn;
      if (!actionList.length) {
        if (previousKey) api.setValue('/comparison/actionFingerprint', '');
        return;
      }
      if (previousKey === actionKey && !newAnswer) return;
      const before = readSettings();
      let next: Settings = { ...before, carIds: [...before.carIds] };
      let notice = '';
      const nextChanges: Change[] = [];
      let settingGiven = false;
      let distanceGiven = false;
      let nextTestDrives = Array.isArray(api.getValue('/comparison/testDriveResults')) ? safeIds(api.getValue('/comparison/testDriveResults')) : [];
      // Distance, fuel price and years first: a search in the same reply picks its cars by the new totals.
      const isSetting = (raw: unknown) => validAction(raw) && ['setAnnualKm', 'setFuelPrice', 'setOwnershipYears'].includes(String(raw.type));
      for (const raw of [...actionList.filter(isSetting), ...actionList.filter((item: unknown) => !isSetting(item))]) {
        if (!validAction(raw)) { notice = 'invalid'; continue; }
        const a = raw;
        if (a.type === 'setAnnualKm' || a.type === 'setFuelPrice' || a.type === 'setOwnershipYears') {
          const field: Kind = a.type === 'setAnnualKm' ? 'annualKm' : a.type === 'setFuelPrice' ? 'fuelPriceEur' : 'ownershipYears';
          const value = Number(a.km ?? a.eur ?? a.years);
          settingGiven = true;
          if (field === 'annualKm') distanceGiven = true;
          if (next[field] !== value) {
            nextChanges.push({ kind: field, from: next[field], to: value });
            next = { ...next, [field]: value };
          }
          notice = '';
          continue;
        }
        // A new search: the card picks the cars for the stated wishes itself, so the two cannot disagree.
        if (a.type === 'setFilters') {
          const picked = pickAutoMatchCars(given, next).map((car) => car.id);
          // Only the price limit is in the way: the card empties and shows the closest car as a ghost.
          if (!matchingAutoMatchCars(given).length && !closestAutoMatchCar(given)) { notice = 'noMatch'; continue; }
          notice = '';
          next = { ...next, search: { from: keyOf(given), criteria: given, asked: {} } };
          if (picked.length === next.carIds.length && picked.every((id) => next.carIds.includes(id))) continue;
          nextChanges.push({ kind: 'setFilters', fromIds: next.carIds, toIds: picked });
          next = { ...next, carIds: picked };
          continue;
        }
        // Replacing an empty slot is the same as adding a car: columns have no gaps.
        if (a.type === 'addCar' || (a.type === 'replaceCar' && Number(a.slot) >= next.carIds.length)) {
          const added = getAutoMatchCar(a.carId);
          if (!added) { notice = 'invalid'; continue; }
          if (!canRaceAutoMatch(added)) { notice = 'noFuel'; continue; }
          if (next.carIds.includes(added.id)) { notice = ''; continue; }
          if (next.carIds.length >= MAX_CARS) { notice = 'full'; continue; }
          if (!matchesAutoMatchCriteria(added, next.search?.criteria ?? given)) { notice = 'noMatch'; continue; }
          next = { ...next, carIds: [...next.carIds, added.id] };
          nextChanges.push({ kind: 'addCar', carId: added.id });
          notice = '';
          continue;
        }
        if (a.type === 'replaceCar') {
          const slot = Number(a.slot);
          const replacement = getAutoMatchCar(a.carId);
          const old = getAutoMatchCar(next.carIds[slot]);
          if (!replacement || !old || next.carIds.includes(replacement.id)) { notice = 'missing'; continue; }
          if (!canRaceAutoMatch(replacement)) { notice = 'noFuel'; continue; }
          if (!matchesAutoMatchCriteria(replacement, next.search?.criteria ?? given)) { notice = 'noMatch'; continue; }
          next = { ...next, carIds: next.carIds.map((id, index) => index === slot ? replacement.id : id) };
          nextChanges.push({ kind: 'replaceCar', fromCarId: old.id, toCarId: replacement.id });
          notice = '';
          continue;
        }
        if (a.type === 'removeCar') {
          const carId = String(a.carId);
          if (!next.carIds.includes(carId)) { notice = 'missing'; continue; }
          nextChanges.push({ kind: 'removeCar', carId });
          next = { ...next, carIds: next.carIds.filter((id) => id !== carId) };
          notice = '';
          continue;
        }
        if (a.type === 'requestTestDrive') {
          const carId = String(a.carId);
          if (!next.carIds.includes(carId)) { notice = 'missing'; continue; }
          nextTestDrives = [...nextTestDrives.filter((id) => id !== carId), carId].slice(-3);
          notice = '';
        }
      }
      api.setValue('/comparison/actionFingerprint', actionKey);
      api.setValue('/comparison/carIds', next.carIds);
      api.setValue(SEARCH_PATH, next.search);
      api.setValue(pathFor.annualKm, next.annualKm);
      api.setValue(pathFor.fuelPriceEur, next.fuelPriceEur);
      api.setValue(pathFor.ownershipYears, next.ownershipYears);
      if (distanceGiven) api.setValue(CHOSEN_PATH, true);
      if (!notice || nextChanges.length || settingGiven) setAway(false);
      if (nextChanges.length) {
        // The opening example is never shown, so the first request has no earlier result to cross out or go back to.
        const first = !raced.current;
        api.setValue('/comparison/lastChanges', (first ? nextChanges.filter((c) => c.carId || c.toCarId || c.toIds).map((c) => c.toIds ? { ...c, fromIds: [] } : c) : nextChanges).slice(-5));
        setUndo((stack) => first ? [] : [...stack, before].slice(-20));
      }
      api.setValue('/comparison/actionNotice', notice);
      api.setValue('/comparison/testDriveResults', nextTestDrives);
      writeSummary(next);
      api.commitValue();
    });
  }, [api, active, isHistory, actionKey, initialKey, visitorActed, turn]);

  /**
   * Applies a visitor edit. A gesture (one whole drag, or key presses on the distance control less than
   * JOIN_MS apart) is one undo step, and its crossed-out values show where it started.
   */
  const applySetting = (kind: Kind, value: number, mode: 'single' | 'keys' | 'drag' = 'single') => {
    if (!api || isHistory) return;
    const before = readSettings();
    if (before[kind] === value) return;
    const now = Date.now();
    const current = gesture.current;
    const continuing = current !== null && (mode === 'drag' ? current.pointer : mode === 'keys' && !current.pointer && now - current.at < JOIN_MS);
    if (!continuing) {
      gesture.current = { start: before, at: now, pointer: mode === 'drag' };
      setUndo((stack) => [...stack, before].slice(-20));
    } else {
      current.at = now;
    }
    const start = gesture.current?.start ?? before;
    if (kind === 'annualKm') api.setValue(CHOSEN_PATH, true);
    api.setValue(pathFor[kind], value);
    api.setValue('/comparison/lastChanges', start[kind] === value ? [] : [{ kind, from: start[kind], to: value }]);
    api.setValue('/comparison/actionNotice', '');
    writeSummary({ ...before, [kind]: value });
    if (mode !== 'drag') stageDraft(kind);
    syncSoon();
  };
  const stageDraft = (kind: Kind) => {
    if (api) stageFieldDraft(api, { id: kind, label: labelFor(kind), instruction: copy.changed, context: { component: 'AutoMatch', field: kind }, fields: [{ id: kind, label: labelFor(kind), path: pathFor[kind], kind: 'number' }] });
  };
  const undoLast = () => {
    const snap = undo[undo.length - 1];
    if (!api || !snap) return;
    const undone = readSettings();
    setUndo((stack) => stack.slice(0, -1));
    gesture.current = null;
    api.setValue('/comparison/carIds', snap.carIds);
    api.setValue(SEARCH_PATH, snap.search);
    api.setValue(pathFor.annualKm, snap.annualKm);
    api.setValue(pathFor.fuelPriceEur, snap.fuelPriceEur);
    api.setValue(pathFor.ownershipYears, snap.ownershipYears);
    api.setValue('/comparison/lastChanges', []);
    api.setValue('/comparison/actionNotice', '');
    writeSummary(snap);
    // The change was attached to the next message, so that note gets the restored value.
    for (const kind of ['annualKm', 'fuelPriceEur', 'ownershipYears'] as const) if (undone[kind] !== snap[kind]) stageDraft(kind);
    if (syncTimer.current !== null) { clearTimeout(syncTimer.current); syncTimer.current = null; }
    api.commitValue();
  };

  const beginDrag = () => {
    if (!api || isHistory) return;
    gesture.current = null;
    draggingRef.current = true;
    setDragging(true);
  };
  const endDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    if (gesture.current?.pointer) stageDraft('annualKm');
    gesture.current = null;
    syncNow();
  };
  /** Puts a matching car in the place of the one that is last, or in a free lane. */
  const swapIn = (carId: string) => {
    const car = getAutoMatchRaceCar(carId);
    if (!api || isHistory || !car) return;
    const before = readSettings();
    if (before.carIds.includes(car.id)) return;
    const out = before.carIds.length < MAX_CARS ? null : lastPlaced;
    const change: Change = out ? { kind: 'replaceCar', fromCarId: out.id, toCarId: car.id } : { kind: 'addCar', carId: car.id };
    const next = { ...before, carIds: out ? before.carIds.map((id) => id === out.id ? car.id : id) : [...before.carIds, car.id] };
    gesture.current = null;
    setUndo((stack) => [...stack, before].slice(-20));
    api.setValue('/comparison/carIds', next.carIds);
    api.setValue('/comparison/lastChanges', [change]);
    api.setValue('/comparison/actionNotice', '');
    writeSummary(next);
    syncSoon();
  };

  /** A follow-up button: narrows this search on the card, or takes that wish back. */
  const narrow = (offer: AutoMatchFollowUp) => {
    if (!api || isHistory) return;
    const before = readSettings();
    const old = before.search ?? { from: keyOf(given), criteria: given, asked: {} };
    const value = offer.on ? undefined : offer.value;
    const wishes = readAutoMatchCriteria(withAutoMatchFollowUp(old.criteria, offer.key, value));
    const { [offer.key]: _, ...others } = old.asked;
    const carIds = pickAutoMatchCars(wishes, before).map((car) => car.id);
    const next: Settings = { ...before, carIds, search: { from: old.from, criteria: wishes, asked: value === undefined ? others : { ...others, [offer.key]: value } } };
    const same = carIds.length === before.carIds.length && carIds.every((id) => before.carIds.includes(id));
    gesture.current = null;
    setUndo((stack) => [...stack, before].slice(-20));
    api.setValue('/comparison/carIds', carIds);
    api.setValue(SEARCH_PATH, next.search);
    api.setValue('/comparison/lastChanges', same ? [] : [{ kind: 'setFilters', fromIds: before.carIds, toIds: carIds }]);
    api.setValue('/comparison/actionNotice', '');
    writeSummary(next);
    syncSoon();
  };

  const records = (car: AutoMatchCar) => {
    setAsked((old) => ({ ...old, [car.id]: true }));
    api?.dispatch('request_service_records', { carId: car.id, carName: autoMatchCarName(car), statedHistory: car.serviceHistory }, `${copy.askServiceRecords}: ${autoMatchCarName(car)}`);
  };
  const testDrive = (car: AutoMatchCar) => {
    api?.dispatch('request_test_drive', { carId: car.id, carName: autoMatchCarName(car), priceEur: car.priceEur }, `${copy.requestTestDrive}: ${autoMatchCarName(car)}`);
  };

  // Everything below is derived from the stored comparison by the shared, generic functions.
  const ranking = rankAutoMatchCars(vehicles, settings.annualKm, settings.fuelPriceEur, settings.ownershipYears);
  /** The car a swap takes out: the one that costs most. */
  const lastPlaced = ranking[ranking.length - 1]?.car;
  const carChange = changes.filter((c) => c.kind === 'setFilters' || c.kind === 'replaceCar' || c.kind === 'addCar' || c.kind === 'removeCar').filter((c) => c.kind !== 'setFilters' || safeIds(c.toIds).length > 0).map((c) =>
    c.kind === 'setFilters' ? fillAutoMatchCopy(copy.nowComparing, { cars: safeIds(c.toIds).map(nameOf).join('; ') })
      : c.kind === 'replaceCar' ? fillAutoMatchCopy(copy.replaced, { to: nameOf(c.toCarId), from: nameOf(c.fromCarId) })
      : fillAutoMatchCopy(c.kind === 'addCar' ? copy.added : copy.removed, { car: nameOf(c.carId) }));
  const noticeText = actionNotice === 'noMatch' ? copy.noMatchingCar : actionNotice === 'noFuel' ? copy.cannotCompare : actionNotice === 'full' ? copy.comparisonFull : actionNotice === 'missing' ? copy.missingCar : actionNotice === 'invalid' ? copy.invalidAction : '';
  const moreCars = moreAutoMatchCars(criteria, settings.carIds);
  /** After a search every match is in view, not only the three in the race. */
  const searchKey = actionList.some((a: unknown) => validAction(a) && a.type === 'setFilters') ? actionKey : '';
  const message = str(node.props.message);
  const headline = str(node.props.headline);
  const closest = active && !vehicles.length ? closestAutoMatchCar(criteria) : null;
  /** Said instead of naming a leader when a search found a single car. */
  const single = vehicles.length === 1 && Object.keys(criteria).length > 0 && matchingAutoMatchCars(criteria).length === 1 && matchesAutoMatchCriteria(vehicles[0], criteria)
    ? criteria.budgetEur !== undefined || criteria.underEur !== undefined || criteria.minimumYear !== undefined ? copy.onlyFitsWiden : copy.onlyFits : '';
  const interactive = Boolean(api) && !isHistory;
  /** After a search the reply is the advice, which already stands under the headline. */
  const adviceShown = active && vehicles.length > 1 && (searchKey !== '' || (message !== '' && 'Comparing your cars.'.startsWith(message)));

  const answer = atHome && !looking && messageBefore.current !== null && message !== messageBefore.current ? message || noticeText : '';
  const card = (stage: CardStage | null) => (
    <div className="space-y-4">
      {message && !adviceShown ? <div className="stage-md relative z-[3] max-w-prose text-[15px] leading-relaxed text-foreground/85" style={riseIn(stage, 0.3)}><LazyMarkdown text={message} /></div> : null}
      {!active || !vehicles.length ? <>
        {headline && !active ? <SurfaceHeader title={headline} /> : null}
        {closest ? <NoMatch car={closest.car} overEur={closest.overEur} wishes={describeAutoMatchCriteria(criteria)} stage={stage} onChange={interactive ? goHome : null} /> : null}
        {active && !moreCars.length && !closest ? <p className="text-base">{copy.emptyComparison}</p> : null}
        {active && moreCars.length ? <section className="overflow-hidden rounded-[18px] border border-border bg-card">
          {moreCars.some(canRaceAutoMatch) ? null : <p className="m-0 px-3.5 py-3 text-[15px] @3xl/automatch:px-[26px]">{copy.onlyListed}</p>}
          <ul data-testid="automatch-more" className="m-0 list-none p-0">
            {moreCars.map((car) => <MoreCar key={car.id} car={car} total={null} leader={0} disabled={!interactive} onSwap={swapIn} />)}
          </ul>
        </section> : null}
        {active && carChange.length ? <p role="status" className="text-sm text-muted-foreground">{carChange.join(' ')}</p> : null}
        {active && noticeText ? <p role="status" aria-live="polite" className="rounded-lg border border-warning/40 bg-warning/5 p-3 text-base">{noticeText}</p> : null}
        {active && undo.length && interactive ? <button type="button" onClick={undoLast} className={LINK}>{copy.undo}</button> : null}
      </> : <>
        <World settings={settings} started={!stage?.landing} vehicles={vehicles} stage={stage} single={single} onChange={goHome} prev={previousOf(settings, changes)} why={whyTheseAutoMatchCars(criteria, vehicles)} followUps={autoMatchFollowUps(criteria, search.asked)} onFollowUp={narrow}
          status={carChange.join(' ')} quiet={changes.some((c) => c.kind === 'setFilters')} notice={noticeText} moreCars={moreCars} searchKey={searchKey} asked={asked} interactive={interactive} hasApi={Boolean(api)} dragging={dragging}
          onKm={(km, mode) => applySetting('annualKm', km, mode === 'keys' && draggingRef.current ? 'drag' : mode)} onSetting={applySetting} onDragStart={beginDrag} onDragEnd={endDrag} onSync={syncNow}
          onUndo={undo.length ? undoLast : null} onSwap={swapIn} onRecords={records} onTestDrive={testDrive} />
        {testDrives.map((carId) => <p key={carId} role="status" className="rounded-[14px] border border-border bg-card p-3 text-base">{AUTO_MATCH_TEST_DRIVE_NOTICE}</p>)}
      </>}
      <p className="m-0 text-[13px] text-muted-foreground" style={riseIn(stage, 0.6)}>{autoMatchFooter()}</p>
    </div>
  );

  return (
    <article ref={rootRef} className={`@container/automatch mx-auto scroll-mt-8 w-full max-w-container-lg space-y-4 pt-2 ${atHome ? 'pb-2' : 'pb-16'} font-source-sans-pro text-[14px] leading-normal text-foreground`}>
      {active ? <WelcomeScene goal={looking ? 'look' : atHome ? 'home' : 'card'} example={example} cars={vehicles} settings={settings} answer={answer} disabled={!interactive} onExample={askExample}>{card}</WelcomeScene>
        : card(null)}
    </article>
  );
});

function labelFor(kind: Kind): string {
  return kind === 'annualKm' ? copy.distanceField : kind === 'fuelPriceEur' ? copy.fuelPrice : copy.ownershipYears;
}

interface WorldProps {
  settings: Settings;
  /** False while the welcome scene is still on top: the cars wait at the start line. */
  started: boolean;
  vehicles: AutoMatchRaceCar[];
  /** Set while the welcome scene turns into this card, and after it. */
  stage: CardStage | null;
  /** The headline when only one car fits the search, or empty. */
  single: string;
  onChange: () => void;
  prev: Settings | null;
  why: string;
  followUps: AutoMatchFollowUp[];
  onFollowUp: (offer: AutoMatchFollowUp) => void;
  status: string;
  /** A search is announced to screen readers only: the lanes already show its cars. */
  quiet: boolean;
  notice: string;
  moreCars: AutoMatchCar[];
  searchKey: string;
  asked: Record<string, boolean>;
  interactive: boolean;
  hasApi: boolean;
  dragging: boolean;
  onKm: (km: number, mode: 'single' | 'keys') => void;
  onSetting: (kind: Kind, value: number) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onSync: () => void;
  onUndo: (() => void) | null;
  onSwap: (carId: string) => void;
  onRecords: (car: AutoMatchCar) => void;
  onTestDrive: (car: AutoMatchCar) => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const share = (km: number) => clamp01((km - AUTO_MATCH_KM_MIN) / (AUTO_MATCH_KM_MAX - AUTO_MATCH_KM_MIN));
/** Where a distance sits on the slider, whose thumb is 28 px wide. */
const onTrack = (km: number) => `calc(14px + (100% - 28px) * ${share(km).toFixed(4)})`;
const approx = (km: number) => `~${kmText(roundAutoMatchKm(km))}`;

/** The race: whoever is in front costs least at the distance shown. */
const World: FC<WorldProps> = (p) => {
  const { settings, started, vehicles, interactive, onUndo } = p;
  const { fuelPriceEur, ownershipYears } = settings;
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(p.searchKey !== '');
  useEffect(() => { if (p.searchKey) setMoreOpen(true); }, [p.searchKey]);
  const [typed, setTyped] = useState<{ value: string; error: boolean } | null>(null);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    setWidth(box.clientWidth);
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(() => setWidth(box.clientWidth));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const wide = width >= WIDE_PX;

  const zones = analyseAutoMatchDistance(vehicles, fuelPriceEur, ownershipYears).zones;
  /** Every distance where another car becomes the cheapest. */
  const turns = zones.slice(1).map((z) => ({ km: z.fromKm, carId: z.carId }));
  const race = useRace(settings.annualKm, started, settings.carIds, turns.map((t) => t.km), p.dragging);
  const view = started ? race.view : AUTO_MATCH_KM_MIN;
  const moving = race.playing || p.dragging || view !== settings.annualKm || (race.launch < 1 && race.enter === null);
  const paint = (id: string) => Math.max(0, settings.carIds.indexOf(id)) % PAINT.length;

  const now = rankAutoMatchCars(vehicles, view, fuelPriceEur, ownershipYears);
  const [top, next] = now;
  // Words follow the race while it plays; otherwise they state the chosen distance at once.
  const said = race.playing ? now : rankAutoMatchCars(vehicles, settings.annualKm, fuelPriceEur, ownershipYears);
  const saidKm = race.playing ? view : settings.annualKm;
  const [lead, second] = said;
  const gap = second ? second.total - lead.total : 0;
  const close = Boolean(second) && gap < AUTO_MATCH_CLOSE_EUR;
  const passed = turns.filter((t) => t.km <= saidKm).pop();
  const ahead = turns.find((t) => t.km > saidKm);
  const mark = passed ?? ahead;

  const leadName = autoMatchModelName(lead.car);
  /** Year and mileage are added only when a sentence has to tell two of the same model apart. */
  const sameModel = second !== undefined && autoMatchModelName(second.car) === leadName;
  const nameList = second ? [lead.car, second.car].sort((a, b) => settings.carIds.indexOf(a.id) - settings.carIds.indexOf(b.id)).map((c) => sameModel ? c.shortName : autoMatchModelName(c)) : [];
  const place = { km: kmText(race.playing ? roundAutoMatchKm(saidKm) : saidKm), years: yearsText(ownershipYears) };
  const headline = p.single ? p.single
    : !second ? fillAutoMatchCopy(copy.onlyCar, { car: leadName, km: place.km })
      : close && sameModel && /^[A-Z][a-z]+$/.test(leadName) ? fillAutoMatchCopy(copy.twinsTheSame, { car: leadName })
      : close ? fillAutoMatchCopy(copy.aboutTheSame, { car: nameList[0], other: nameList[1] })
        : passed ? fillAutoMatchCopy(copy.tookLead, { car: leadName, km: approx(passed.km) })
          : fillAutoMatchCopy(ahead ? copy.leadsBelow : copy.leadsAlways, { car: leadName, km: ahead ? approx(ahead.km) : '' });
  const advice = advise(said);
  const note = second ? adviceText(said) : fillAutoMatchCopy(copy.keptFor, { amount: fmtMoney.format(lead.total), ...place });

  // Lanes: how far behind the leader a car is, as a share of the largest gap anywhere in the range.
  const spread = (km: number) => { const r = rankAutoMatchCars(vehicles, km, fuelPriceEur, ownershipYears); return r[r.length - 1].total - r[0].total; };
  const span = Math.max(1200, 1.1 * Math.max(spread(AUTO_MATCH_KM_MIN), spread(AUTO_MATCH_KM_MAX)));
  const carWidth = wide ? 168 : 104;
  const run = carWidth + (wide ? 100 : 32);
  const travel = Math.max(0, (width || 1000) - (wide ? 52 + LABEL_PX : 28) - run);
  const drive = 1 - (1 - race.launch) ** 3;
  const { prev } = p;
  const prevRanking = prev ? rankAutoMatchCars(carsOf(prev.carIds), prev.annualKm, prev.fuelPriceEur, prev.ownershipYears) : [];
  const settingsMoved = Boolean(prev && (prev.annualKm !== settings.annualKm || prev.fuelPriceEur !== fuelPriceEur || prev.ownershipYears !== ownershipYears));
  const lanes = vehicles.map((car) => {
    const place = now.findIndex((r) => r.car.id === car.id);
    const behind = now[place].total - top.total;
    const old = !race.playing && prev && settingsMoved ? rankAutoMatchCars([car], prev.annualKm, prev.fuelPriceEur, prev.ownershipYears)[0].total : null;
    const was = race.playing || prevRanking.length !== now.length ? -1 : prevRanking.findIndex((r) => r.car.id === car.id);
    const own = race.enter === null || race.enter === car.id ? drive : 1;
    // The gap is written on the road when there is room for it, and next to the total when there is not.
    const onRoad = started && place > 0 && travel * behind / span > 88 && own > 0.8;
    return {
      car, place, onRoad, r: now[place],
      x: started ? (1 - behind / span) * own : 0,
      glide: moving || race.enter === car.id ? 'none' : 'left .6s cubic-bezier(.3,.7,.2,1)',
      more: behind < 1 ? copy.level : fillAutoMatchCopy(copy.moreThan, { amount: fmtMoney.format(behind) }),
      near: place > 0 && !onRoad,
      old: old !== null && old !== now[place].total && (place === 0 || onRoad) ? old : null,
      was: was >= 0 && was !== place && !moving ? fillAutoMatchCopy(copy.was, { rank: AUTO_MATCH_RANKS[was] ?? '' }) : '',
    };
  });

  // Signs stand at real distances on the road and pass by as it rolls.
  const ROLL = roll(wide);
  const NOSE = nose(wide);
  const near = (km: number, w: number) => Math.exp(-(((view - km) / w) ** 2));
  const roadAt = (km: number, inset = 0) => `100% - ${(NOSE - inset + (view - km) * ROLL).toFixed(1)}px`;
  const signs = turns.map((t) => {
    const text = fillAutoMatchCopy(copy.overtakes, { car: shortName(t.carId) });
    const w = Math.max(116, Math.round(text.length * 6.4 + 18));
    const at = roadAt(t.km);
    return {
      ...t, text, w, done: t.km <= view, left: `calc(${at})`, inner: `calc(${roadAt(t.km, 14)})`,
      plate: `max(${at} - ${w - 8}px, min(${at} - 8px, max(8px, ${at} - ${w / 2}px), 100% - ${w + 10}px))`,
      line: clamp01(1 - (view - t.km - 1200) / 3500), pop: 1 + (wide ? 0.16 : 0.1) * near(t.km, 1500),
    };
  });
  const posts = POSTS.filter((km) => !signs.some((s) => Math.abs(km - s.km) * ROLL < s.w / 2 + 34));
  const nearest = [...turns].sort((a, b) => near(b.km, 950) - near(a.km, 950))[0];
  const level = wide && started && nearest && !open ? near(nearest.km, 950) : 0;
  const levelLanes = level > 0.01 ? now.slice(0, 2).map((r) => settings.carIds.indexOf(r.car.id)) : [];
  /** Road already travelled: the scenery goes on from where the welcome scene left it. */
  const road = view * ROLL + (p.stage?.road ?? 0);
  const dash = `${(-road - (started ? drive * 90 : 0)).toFixed(1)}px 0`;

  const split = zones.map((z, i) => {
    const from = i ? `calc(${(share(z.fromKm) * 100).toFixed(2)}% + 2px)` : '0%';
    const to = i < zones.length - 1 ? `calc(${(share(z.toKm) * 100).toFixed(2)}% - 2px)` : '100%';
    return `${i ? `transparent ${from}, ` : ''}${TRACK[paint(z.carId)]} ${from} ${to}${i < zones.length - 1 ? `, transparent ${to}` : ''}`;
  }).join(', ');
  const markShare = mark ? share(mark.km) : 0.5;

  const commit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!typed) return;
    const value = Number(typed.value.replace(/[^\d]/g, ''));
    if (value < AUTO_MATCH_KM_MIN || value > AUTO_MATCH_KM_MAX) return setTyped({ ...typed, error: true });
    setTyped(null);
    race.stop();
    p.onKm(value, 'single');
    p.onSync();
  };
  const typeKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setTyped(null); }
  };

  const undoButton = onUndo && interactive ? <button type="button" onClick={() => { race.stop(); onUndo(); }} className={`${LINK} flex-none`}>{copy.undo}</button> : null;
  const actions = <div className={`flex flex-none gap-2 ${wide ? '' : 'relative z-[3]'}`} style={wide ? undefined : riseIn(p.stage, 0.5)}>
    <button type="button" disabled={!p.hasApi} onClick={() => p.onRecords(lead.car)} aria-label={`${copy.askServiceRecords}: ${autoMatchCarName(lead.car)}`} className="min-h-12 flex-1 whitespace-nowrap rounded-[12px] border-0 bg-primary px-3 text-[15px] font-medium text-primary-foreground disabled:opacity-50">
      {p.asked[lead.car.id] ? copy.askedDemo : wide ? copy.askServiceRecords : copy.askRecordsShort}</button>
    <button type="button" disabled={!p.hasApi} onClick={() => p.onTestDrive(lead.car)} aria-label={`${copy.requestTestDrive}: ${autoMatchCarName(lead.car)}`} className="min-h-12 flex-1 whitespace-nowrap rounded-[12px] border border-input bg-card px-3 text-[15px] font-medium text-accent-foreground disabled:opacity-50">
      {wide ? copy.requestTestDrive : copy.testDriveShort}</button>
  </div>;
  const flag = (s: (typeof signs)[number], left: string, className: string) => <div key={s.km} aria-hidden="true" className={`pointer-events-none absolute w-3 -translate-x-1 ${className}`}
    style={{ left, opacity: s.line.toFixed(2), background: 'repeating-conic-gradient(#ffffff 0 25%, rgba(255,255,255,0.12) 0 50%) 0 0 / 12px 12px' }} />;
  const form = <form onSubmit={commit} noValidate className={`flex items-baseline gap-1.5 whitespace-nowrap ${wide ? 'text-[20px]' : 'text-[16.5px]'}`}>
    <label className="flex items-baseline gap-1.5">{copy.youDrive}
      <input type="text" inputMode="numeric" autoComplete="off" aria-label={copy.distanceField} aria-invalid={typed?.error ?? false} disabled={!interactive} value={typed ? typed.value : kmText(race.playing ? roundAutoMatchKm(view) : settings.annualKm)}
        onFocus={() => race.stop()} onChange={(e) => setTyped({ value: e.target.value, error: false })} onBlur={() => commit()} onKeyDown={typeKey}
        className={`box-border h-10 rounded-none border-0 border-b-2 bg-transparent p-0 text-center font-medium leading-none tracking-[-0.02em] text-foreground tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${typed?.error ? 'border-warning' : 'border-primary'} ${wide ? 'w-[104px] text-[28px]' : 'w-[78px] text-[23px]'}`} /></label>
    {copy.kmAYear}
  </form>;
  const fuelPrices = [...new Set([...FUEL_PRICES, fuelPriceEur])].sort((a, b) => a - b);
  const settingsRest = <div className={`flex min-h-10 items-baseline whitespace-nowrap ${wide ? 'gap-1.5 text-[20px]' : 'gap-[5px] text-[16.5px]'}`}>
    {copy.forYears}<span><Picker label={copy.ownershipYears} value={ownershipYears} disabled={!interactive} options={YEARS.map((n) => [n, yearsText(n)])} onPick={(v) => { race.stop(); p.onSetting('ownershipYears', v); }} />,</span>
    {copy.withDieselAt}<span><Picker label={copy.fuelPrice} value={fuelPriceEur} disabled={!interactive} options={fuelPrices.map((n) => [n, `€${fmtFuelPrice.format(n)}`])} onPick={(v) => { race.stop(); p.onSetting('fuelPriceEur', v); }} />.</span>
  </div>;
  const footnote = <p data-testid="automatch-footnote" className="mb-0 mt-0.5 text-[13px] leading-[19px] text-muted-foreground [text-wrap:pretty]">{copy.footnote}</p>;
  const formError = typed?.error ? <p role="alert" className="mb-0 mt-0.5 text-[13px] font-medium text-warning">{copy.distanceError}</p> : null;
  const playButton = turns.length || vehicles.length > 1 ? <button type="button" onClick={race.play} aria-label={race.playing ? copy.stopRace : copy.playRace}
    className="grid h-11 w-11 flex-none place-items-center rounded-full border border-input bg-card p-0 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d={race.playing ? 'M7.5 6h9A1.5 1.5 0 0 1 18 7.500v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 16.500v-9A1.5 1.5 0 0 1 7.5 6z' : 'M8 5.200v13.600a1 1 0 0 0 1.5.9l11-6.800a1 1 0 0 0 0-1.700l-11-6.800A1 1 0 0 0 8 5.200z'} /></svg>
  </button> : null;
  const slider = <div className="relative h-[70px] min-w-0 flex-1 select-none">
    <div data-testid="automatch-track" aria-hidden="true" className="absolute left-3.5 right-3.5 top-[19px] h-1.5 rounded-[3px]" style={{ background: `linear-gradient(90deg, ${split})` }} />
    {mark ? <div aria-hidden="true" className="pointer-events-none absolute top-[27px] flex -translate-x-1/2 flex-col items-center whitespace-nowrap text-[13px] font-semibold leading-5" style={{ left: onTrack(mark.km) }}><span className="mb-[3px] h-4 w-0.5 bg-foreground" />{approx(mark.km)}</div> : null}
    <input type="range" className="peer absolute inset-x-0 top-0 m-0 h-11 w-full cursor-grab touch-pan-y opacity-0 active:cursor-grabbing" aria-label={copy.distanceField}
      aria-valuetext={fillAutoMatchCopy(copy.distanceValue, { km: kmText(settings.annualKm), summary: `${headline} ${note}` })}
      min={AUTO_MATCH_KM_MIN} max={AUTO_MATCH_KM_MAX} step={AUTO_MATCH_KM_STEP} value={race.playing ? roundAutoMatchKm(view) : settings.annualKm} disabled={!interactive}
      onPointerDown={() => { race.stop(); p.onDragStart(); }} onPointerUp={p.onDragEnd} onPointerCancel={p.onDragEnd}
      onChange={(e) => p.onKm(clampAutoMatchKm(Number(e.target.value)), 'keys')} onBlur={() => { p.onDragEnd(); p.onSync(); }} />
    <div aria-hidden="true" className="pointer-events-none absolute top-2 box-border h-7 w-7 -translate-x-1/2 rounded-full border-[7px] border-primary bg-card shadow-[0_2px_6px_hsl(var(--foreground)/0.3)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[3px] peer-focus-visible:outline-ring" style={{ left: onTrack(view) }} />
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[46px] flex justify-between text-[13px] leading-5 text-muted-foreground">
      <span className={markShare < 0.2 ? 'opacity-0' : ''}>{kmText(AUTO_MATCH_KM_MIN)}</span><span className={markShare > 0.8 ? 'opacity-0' : ''}>{kmText(AUTO_MATCH_KM_MAX)}</span></div>
  </div>;
  const chips = interactive && p.followUps.length ? <div className={`relative z-[3] flex flex-wrap ${wide ? 'gap-2' : 'gap-[5px]'}`} style={riseIn(p.stage, 0.42)}>
    {p.followUps.map((offer) => <button key={offer.key} type="button" aria-pressed={offer.on} aria-label={fillAutoMatchCopy(offer.on ? copy.tapToRemove : copy.leavesCars, { wish: offer.label, n: offer.count })}
      onClick={() => { race.stop(); setOpen(null); p.onFollowUp(offer); }}
      className={`relative flex min-h-9 items-center whitespace-nowrap rounded-full border font-medium text-foreground after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${offer.on ? 'border-primary bg-[#dfe7cf]' : 'border-input bg-card'} ${wide ? 'gap-[5px] px-3.5 text-sm' : 'gap-1 px-[9px] text-[13px]'}`}>
      {offer.label}{offer.on ? <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-primary"><path d="M6 6l12 12M18 6L6 18" /></svg>
        : <span className="font-normal text-muted-foreground">{wide ? '· ' : ''}{offer.count}</span>}</button>)}
  </div> : null;

  return <>
    <header className="relative z-[3]" style={riseIn(p.stage, 0.3)}>
      <h2 aria-live={race.playing || p.dragging ? 'off' : 'polite'} className="m-0 text-[31px] font-normal leading-[1.08] tracking-[-0.035em] [text-wrap:balance] @3xl/automatch:text-[39px]">{headline}</h2>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-x-7 gap-y-2 @3xl/automatch:mt-2.5 @3xl/automatch:min-h-12 @3xl/automatch:flex-nowrap">
        <p data-testid="automatch-note" aria-live={race.playing || p.dragging ? 'off' : 'polite'} className="m-0 min-h-12 min-w-0 flex-1 text-[16.5px] leading-6 tracking-[-0.006em] text-foreground [text-wrap:pretty] @3xl/automatch:text-[18px] @3xl/automatch:leading-[26px]">
          {second ? advice.map((part, i) => part.bold ? <strong key={i} className="font-semibold">{part.text}</strong> : <span key={i}>{part.text}</span>) : note}</p>
        {wide ? actions : null}
      </div>
    </header>
    {p.notice ? <p role="status" aria-live="polite" className="rounded-lg border border-warning/40 bg-warning/5 p-3 text-base">{p.notice}</p> : null}
    <div>
      {p.why ? <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2"><p className="relative z-[3] m-0 text-sm font-medium text-muted-foreground" style={riseIn(p.stage, 0.38)}><span data-testid="automatch-why">{p.why}</span>{' '}
        {interactive ? <button type="button" onClick={() => { race.stop(); p.onChange(); }} className="-my-3 min-h-11 border-0 bg-transparent px-0.5 text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">{copy.change}</button> : null}</p>{chips}</div> : null}
      <div ref={boxRef} className="overflow-hidden rounded-[16px] border border-border bg-muted @3xl/automatch:rounded-[20px]">
        <section aria-label={copy.yourCars} data-scene-road className={`relative overflow-hidden bg-[#38453b] text-white ${p.stage?.covered ? 'invisible' : ''}`}>
          <Scenery road={road}>
            {posts.map((km) => <span key={km} className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `calc(${roadAt(km)})` }}>
              <span className="whitespace-nowrap rounded bg-white px-1.5 py-px text-[11.5px] font-medium leading-4 text-foreground">{kmText(km)}</span><span className="h-2 w-[3px] bg-white" /></span>)}
            {signs.map((s) => <span key={s.km} data-testid="automatch-sign">
              <span className="absolute bottom-0 h-5 w-1 -translate-x-1/2 bg-white" style={{ left: s.left }} />
              <span className={`absolute bottom-4 box-border whitespace-nowrap rounded-md border-2 border-[hsl(var(--chart-1))] pb-1 pt-[3px] text-center text-[12px] font-medium leading-[15px] shadow-[0_0_0_1.5px_#ffffff] ${s.done ? 'bg-[hsl(var(--chart-1))] text-white' : 'bg-white text-[hsl(var(--chart-1))]'}`}
                style={{ left: s.plate, width: s.w, transform: `scale(${s.pop.toFixed(3)})`, transformOrigin: '50% 100%' }}><b className="block text-[14px] font-semibold leading-4">{approx(s.km)} km</b>{s.text}</span></span>)}
          </Scenery>
          <div aria-hidden="true" className="relative z-[1] h-[3px] bg-white opacity-85" />
          <div className="relative overflow-hidden">
            {wide ? signs.map((s) => flag(s, s.left, 'inset-y-0')) : null}
            {lanes.map(({ car, r, ...lane }, i) => {
              const isOpen = open === car.id;
              const gapText = lane.onRoad ? <span className="absolute border-b-[1.5px] border-dashed border-white/65 pb-0.5 text-center text-[13px] leading-[18px] whitespace-nowrap" style={{ bottom: wide ? 18 : 11, right: wide ? 100 : 32, left: `calc((100% - ${run}px) * ${lane.x.toFixed(4)} + ${carWidth + 8}px)`, transition: lane.glide }}>{lane.more}</span> : null;
              const vehicle = <RaceCar body={car.body} width={carWidth} wheel={(started ? view / 40 : 0) + drive * 200} lean={-1.5 * race.pace} rush={race.pace * 0.85} className="absolute bottom-0"
                style={{ left: `calc((100% - ${run}px) * ${lane.x.toFixed(4)})`, transition: lane.glide, color: PAINT[paint(car.id)] }} />;
              const total = <span className={`font-medium leading-[1.2] tracking-[-0.02em] tabular-nums ${wide ? 'text-[23px]' : 'text-[18px]'}`}>{fmtMoney.format(r.total)}</span>;
              const lowest = lane.place === 0 && vehicles.length > 1 ? <span className="whitespace-nowrap rounded-full bg-white px-[9px] py-px text-[12.5px] font-medium leading-5 text-foreground">{copy.lowest}</span> : null;
              const extra = <>{lane.near ? <span className="whitespace-nowrap text-[13px] leading-[18px] text-[#d3dbd0]">{lane.more}</span> : null}
                {lane.old !== null ? <s className="text-[13px] leading-[18px] text-[#d3dbd0] tabular-nums">{fmtMoney.format(lane.old)}</s> : null}</>;
              const mileage = <span className="whitespace-nowrap text-[13px] leading-[18px] text-[#d3dbd0] tabular-nums">{Math.round(car.odometerKm / 1000)}k km</span>;
              const was = lane.was ? <span className="whitespace-nowrap text-[13px] leading-5 text-[#d3dbd0]">{lane.was}</span> : null;
              const chevron = <Chevron open={isOpen} className="text-[#d3dbd0]" />;
              const toggle = { type: 'button' as const, 'aria-expanded': isOpen, onClick: () => setOpen(isOpen ? null : car.id) };
              const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
              return <div key={car.id} data-testid="automatch-lane" data-place={lane.place + 1}>
                <div className={`relative ${wide ? 'px-[26px]' : 'px-3.5 pb-2.5 pt-[5px]'}`}>
                  {wide ? <div className="flex min-h-[80px] items-center">
                    <button {...toggle} style={{ width: LABEL_PX }} className={`min-h-14 flex-none border-0 bg-transparent p-0 text-left text-white ${focus}`}>
                      <span className="flex items-center gap-2 pr-2 text-[15.5px] font-medium leading-[21px]"><span className="truncate">{autoMatchLaneName(car)}</span>{chevron}</span>
                      <span className="block text-[13px] leading-[17px]">{mileage}</span>
                      <span className="flex items-center gap-2">{total}{extra}{lowest}{was}</span></button>
                    <div data-scene-car={carWidth} className="relative h-[52px] flex-1">{gapText}{vehicle}</div>
                  </div> : <>
                    <button {...toggle} className={`flex min-h-12 w-full items-center gap-[7px] border-0 bg-transparent p-0 text-left text-white ${focus}`}>
                      <span className="min-w-0"><span className="flex items-center gap-[7px] text-[15.5px] font-medium leading-[1.25]"><span className="truncate">{autoMatchLaneName(car)}</span>{chevron}</span>
                        <span className="mt-0.5 flex items-center gap-[7px]">{mileage}{lowest}{was}</span></span>
                      <span className="ml-auto flex flex-none flex-col items-end">{total}{extra}</span></button>
                    <div data-scene-car={carWidth} className="relative h-8">{signs.map((s) => flag(s, s.inner, '-top-0.5 h-11'))}{gapText}{vehicle}</div>
                  </>}
                  {isOpen ? <Details car={car} annualFuel={r.annualFuel} asked={Boolean(p.asked[car.id])} disabled={!p.hasApi} onRecords={p.onRecords} onTestDrive={p.onTestDrive} /> : null}
                </div>
                {i < lanes.length - 1 ? <div aria-hidden="true" data-scene-line className="h-[3px] bg-[linear-gradient(90deg,rgba(255,255,255,0.75)_50%,transparent_50%)] bg-[length:52px_3px]" style={{ backgroundPosition: dash }} /> : null}
              </div>;
            })}
            {levelLanes.length === 2 ? <div aria-hidden="true" className="pointer-events-none absolute right-[7px] -translate-y-1/2 whitespace-nowrap rounded-lg bg-white px-[9px] py-[5px] text-center text-[12.5px] font-medium leading-[15px] text-foreground" style={{ top: (levelLanes[0] + levelLanes[1] + 1) / 2 * 83, opacity: level.toFixed(3) }}>
              {copy.about}<b className="block text-[13.5px] font-semibold leading-[17px]">{fillAutoMatchCopy(copy.each, { amount: fmtMoney.format(Math.round(top.total / 50) * 50) })}</b></div> : null}
          </div>
        </section>
        <section aria-label={copy.yourDriving} className={`border-t border-border ${wide ? 'px-[26px] pb-[13px] pt-[9px]' : 'px-3.5 pb-3 pt-1.5'}`}>
          {wide ? <><div className="flex items-start gap-3.5"><div className="mr-5 flex-none">{form}{settingsRest}{formError}</div>{playButton}{slider}</div>
            <div className="mt-1 flex min-h-5 items-center justify-between gap-5">{footnote}{undoButton ? <div className="-my-3 flex-none">{undoButton}</div> : null}</div></>
            : <><div className="flex min-h-11 items-center justify-between gap-2">{form}{undoButton}</div>{settingsRest}{formError}<div className="mt-1 flex gap-2">{playButton}{slider}</div>{footnote}</>}
        </section>
        {p.moreCars.length ? <section className="border-t border-border">
          <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((old) => !old)} className="flex min-h-12 w-full items-center gap-1.5 border-0 bg-transparent px-3.5 text-left text-[15px] text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring @3xl/automatch:px-[26px]">
            <span>{p.moreCars.length === 1 ? copy.oneMoreMatch : fillAutoMatchCopy(copy.moreMatches, { n: p.moreCars.length })}</span><span aria-hidden="true">·</span>
            <span className="font-semibold underline underline-offset-4">{moreOpen ? copy.hide : copy.show}</span><Chevron open={moreOpen} className="text-muted-foreground" />
          </button>
          {moreOpen ? <>
            {interactive && vehicles.length < MAX_CARS && p.moreCars.some(canRaceAutoMatch) ? <p className="m-0 px-3.5 pb-2.5 text-sm text-muted-foreground @3xl/automatch:px-[26px]">{copy.tapToAdd}</p> : null}
            <ul data-testid="automatch-more" className="m-0 list-none p-0">
              {p.moreCars.map((car) => <MoreCar key={car.id} car={car} total={canRaceAutoMatch(car) ? rankAutoMatchCars([car], saidKm, fuelPriceEur, ownershipYears)[0].total : null}
                leader={lead.total} disabled={!interactive} onSwap={(id) => { race.stop(); setOpen(null); p.onSwap(id); }} />)}
            </ul></> : null}
        </section> : null}
      </div>
      {p.status ? <p role="status" className={p.quiet ? 'sr-only' : 'mb-0 mt-2 text-sm text-muted-foreground'}>{p.status}</p> : null}
    </div>
    {wide ? null : actions}
  </>;
};

/** Nothing fits the price limit: the closest car stands on the road as a ghost. */
const NoMatch: FC<{ car: AutoMatchCar; overEur: number; wishes: string; stage: CardStage | null; onChange: (() => void) | null }> = ({ car, overEur, wishes, stage, onChange }) => {
  const boxRef = useRef<HTMLElement | null>(null);
  const [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const read = () => setWide(box.clientWidth >= WIDE_PX);
    read();
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(read);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const road = AUTO_MATCH_KM_MIN * roll(wide) + (stage?.road ?? 0);
  return <div className="space-y-4">
    <header className="relative z-[3]" style={riseIn(stage, 0.3)}>
      <h2 className="m-0 text-[31px] font-normal leading-[1.08] tracking-[-0.035em] [text-wrap:balance] @3xl/automatch:text-[39px]">{copy.noMatchYet}</h2>
      <p role="status" className="mb-0 mt-2 text-[15px] leading-normal text-muted-foreground @3xl/automatch:text-[16px]">{fillAutoMatchCopy(copy.comesClosest, { car: car.shortName })}</p>
    </header>
    <div>
      <p className="relative z-[3] mb-2 mt-0 text-sm font-medium text-muted-foreground" style={riseIn(stage, 0.38)}>{fillAutoMatchCopy(copy.youAskedFor, { criteria: wishes })}{' '}
        {onChange ? <button type="button" onClick={onChange} className="-my-3 min-h-11 border-0 bg-transparent px-0.5 text-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">{copy.change}</button> : null}</p>
      <section ref={boxRef} data-scene-road data-testid="automatch-no-match" className={`overflow-hidden rounded-[16px] bg-[#38453b] text-white @3xl/automatch:rounded-[20px] ${stage?.covered ? 'invisible' : ''}`}>
        <Scenery road={road} />
        <div aria-hidden="true" className="h-[3px] bg-white opacity-85" />
        <div className={`flex justify-between gap-3 ${wide ? 'items-center py-5 pl-[26px] pr-[90px]' : 'items-end px-3.5 pb-[18px] pt-4'}`}>
          <div>
            <p className="m-0 text-[16px] font-medium leading-[1.4]">{autoMatchLaneName(car)}</p>
            <p className="m-0 text-[13px] text-[#d3dbd0]">{kmText(car.odometerKm)} km</p>
            <p className="mb-0 mt-1 flex flex-wrap items-baseline gap-x-[9px]"><span className={`font-medium leading-[1.3] tracking-[-0.02em] tabular-nums ${wide ? 'text-[24px]' : 'text-[22px]'}`}>{fmtMoney.format(car.priceEur)}</span>
              <span className="text-[14px]">{overEur > 0 ? fillAutoMatchCopy(copy.overBudget, { amount: fmtMoney.format(overEur) }) : copy.atLimit}</span></p>
          </div>
          <GhostCar body={car.body} wide={wide} />
        </div>
        <div aria-hidden="true" data-scene-line className="h-[3px] bg-[linear-gradient(90deg,rgba(255,255,255,0.75)_50%,transparent_50%)] bg-[length:52px_3px]" style={{ backgroundPosition: `${(-road).toFixed(1)}px 0` }} />
        <div aria-hidden="true" className="h-[38px]" />
      </section>
    </div>
  </div>;
};

const Chevron: FC<{ open: boolean; className: string }> = ({ open, className }) => (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`flex-none ${open ? 'rotate-180' : ''} ${className}`}><path d="M4 7l5 5 5-5" /></svg>
);

const Picker: FC<{ label: string; value: number; options: [number, string][]; disabled: boolean; onPick: (value: number) => void }> = ({ label, value, options, disabled, onPick }) => (
  <span className="relative inline-block">
    <select aria-label={label} value={String(value)} disabled={disabled} onChange={(e) => onPick(Number(e.target.value))}
      className="h-8 cursor-pointer appearance-none rounded-none border-0 border-b-2 border-primary bg-transparent py-0 pl-px pr-[15px] font-medium text-foreground [field-sizing:content] [font-size:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      {options.map(([n, text]) => <option key={n} value={String(n)}>{text}</option>)}
    </select>
    <svg aria-hidden="true" width="11" height="11" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-0 top-1/2 -mt-1 text-primary"><path d="M4 7l5 5 5-5" /></svg>
  </span>
);

/** The facts of one car, on the road under its lane. */
const Details: FC<{ car: AutoMatchRaceCar; annualFuel: number; asked: boolean; disabled: boolean; onRecords: (car: AutoMatchCar) => void; onTestDrive: (car: AutoMatchCar) => void }> = ({ car, annualFuel, asked, disabled, onRecords, onTestDrive }) => {
  const history = car.serviceHistory === 'unknown' ? copy.unknown : car.serviceHistory === 'full' ? copy.fullHistory : copy.partialHistory;
  const item = (label: string, value: string) => <div><dt className="text-[12.5px] text-[#d3dbd0]">{label}</dt><dd className="m-0 text-[14px] tabular-nums">{value}</dd></div>;
  const link = 'inline-flex min-h-11 items-center border-0 bg-transparent p-0 text-sm text-white underline underline-offset-4 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-white';
  return <div data-testid="automatch-details" className="pb-2 pt-3 @3xl/automatch:pt-0.5">
    <p className="mb-2 mt-0 text-[13px] text-[#d3dbd0]">{autoMatchCarName(car)}</p>
    <dl className="m-0 grid grid-cols-3 gap-x-3.5 gap-y-2.5 @3xl/automatch:grid-cols-6">
      {item(copy.price, fmtMoney.format(car.priceEur))}
      {item(copy.annualFuelCost, fmtMoney.format(annualFuel))}
      {item(copy.fuelUse, `${car.fuelLPer100.toFixed(1)} L/100 km`)}
      {item(copy.odometer, `${kmText(car.odometerKm)} km`)}
      {car.powerHp === 'unknown' ? null : item(copy.power, `${car.powerHp} hp`)}
      {item(copy.serviceHistory, history)}
    </dl>
    <div className="flex flex-wrap gap-x-5">
      {car.listingUrl ? <a href={car.listingUrl} target="_blank" rel="noreferrer" className={link}>{copy.viewListing}</a> : null}
      <button type="button" disabled={disabled} onClick={() => onRecords(car)} className={link}>{asked ? copy.askedDemo : copy.askServiceRecords}</button>
      <button type="button" disabled={disabled} onClick={() => onTestDrive(car)} className={link}>{copy.requestTestDrive}</button>
    </div>
  </div>;
};

/** Another matching car. Tapping it swaps it in; a car without a fuel figure can only be opened on the dealer's site. */
const MoreCar: FC<{ car: AutoMatchCar; total: number | null; leader: number; disabled: boolean; onSwap: (carId: string) => void }> = ({ car, total, leader, disabled, onSwap }) => {
  const races = canRaceAutoMatch(car);
  const diff = total === null ? 0 : total - leader;
  const body = <>
    <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium leading-[1.25]">{car.make} {car.model} {car.year}</span>
      <span className="block text-[13px] text-muted-foreground tabular-nums">{total === null ? '' : `${fmtMoney.format(car.priceEur)} · `}{kmText(car.odometerKm)} km · {races ? `${car.fuelLPer100.toFixed(1)} L/100 km` : copy.fuelUseUnknown}</span></span>
    <span className="flex-none text-right"><span className="block text-[16px] font-medium tabular-nums">{fmtMoney.format(total ?? car.priceEur)}</span>
      {total === null ? null : <span className="block text-[13px] text-muted-foreground tabular-nums">{fillAutoMatchCopy(diff < 0 ? copy.lessThanLeader : copy.moreThanLeader, { amount: fmtMoney.format(Math.abs(diff)) })}</span>}</span></>;
  const row = 'flex min-h-[60px] min-w-0 flex-1 items-center gap-2.5 py-2 text-left text-foreground';
  return <li className="flex items-center gap-3 border-t border-border px-3.5 @3xl/automatch:gap-5 @3xl/automatch:px-[26px]">
    {races ? <button type="button" disabled={disabled} onClick={() => onSwap(car.id)} aria-label={fillAutoMatchCopy(copy.swapIn, { car: autoMatchCarName(car) })} className={`${row} border-0 bg-transparent px-0 hover:text-primary focus-visible:outline-2 focus-visible:outline-ring`}>{body}
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="flex-none text-primary"><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" /></svg></button>
      : <div className={row}>{body}<span className="w-5 flex-none" /></div>}
    {car.listingUrl ? <a href={car.listingUrl} target="_blank" rel="noreferrer" aria-label={`${copy.viewListing}: ${autoMatchCarName(car)}`} className="inline-flex min-h-11 flex-none items-center text-[13px] text-primary underline underline-offset-[3px]"><span className="@3xl/automatch:hidden">{copy.viewShort}</span><span className="hidden @3xl/automatch:inline">{copy.viewListing}</span></a> : null}
  </li>;
};
