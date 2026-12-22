import { useContext, useEffect, useRef, useState, type FC, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import type { A2uiNodeViewProps } from '@/app/lib/a2ui/catalog.tsx';
import { A2uiSurfaceContext } from '@/app/lib/a2ui/surface-context.ts';
import { stageFieldDraft } from '@/app/lib/a2ui/field-draft.ts';
import { str } from '@/app/lib/a2ui/props.ts';
import { SurfaceHeader } from '@/app/lib/a2ui/blocks/SurfaceHeader.tsx';
import { LazyMarkdown } from '@/app/lib/components/LazyMarkdown';
import {
  AUTO_MATCH_CATALOG,
  AUTO_MATCH_COPY,
  AUTO_MATCH_DEALERSHIP_NAME,
  AUTO_MATCH_DEMO_LABEL,
  AUTO_MATCH_KM_MAX,
  AUTO_MATCH_KM_MIN,
  AUTO_MATCH_KM_STEP,
  AUTO_MATCH_LOCALE,
  AUTO_MATCH_RANKS,
  AUTO_MATCH_TEST_DRIVE_NOTICE,
  AUTO_MATCH_YEARS_MAX,
  AUTO_MATCH_YEARS_MIN,
  analyseAutoMatchDistance,
  autoMatchCarName,
  canRaceAutoMatch,
  clampAutoMatchKm,
  fillAutoMatchCopy,
  formatAutoMatchListingDate,
  getAutoMatchCar,
  getAutoMatchRaceCar,
  matchesAutoMatchCriteria,
  moreAutoMatchCars,
  rankAutoMatchCars,
  readAutoMatchCriteria,
  roundAutoMatchKm,
  summariseAutoMatch,
  whyTheseAutoMatchCars,
  type AutoMatchCar,
  type AutoMatchRaceCar,
} from '../../../../../shared/automatch.ts';

type Kind = 'annualKm' | 'fuelPriceEur' | 'ownershipYears';
type Change = { kind: Kind | 'replaceCar' | 'addCar' | 'removeCar'; from?: number; to?: number; carId?: string; fromCarId?: string; toCarId?: string };
type Settings = { carIds: string[]; annualKm: number; fuelPriceEur: number; ownershipYears: number };
type Action = Record<string, unknown>;
type Ranked = ReturnType<typeof rankAutoMatchCars>[number];
const copy = AUTO_MATCH_COPY;
const SYNC_DELAY_MS = 400;
/** Key presses on the distance control closer together than this are one undo step. */
const JOIN_MS = 700;
const MAX_CARS = 3;
const FUEL_STEP = 0.05;
const KNOWN = new Set(AUTO_MATCH_CATALOG.map((car) => car.id));
/** Cars with a fuel figure. The others are only listed, never compared by cost. */
const RACE = new Set(AUTO_MATCH_CATALOG.filter(canRaceAutoMatch).map((car) => car.id));
const fmtNumber = new Intl.NumberFormat(AUTO_MATCH_LOCALE);
const fmtMoney = new Intl.NumberFormat(AUTO_MATCH_LOCALE, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const fmtFuelPrice = new Intl.NumberFormat(AUTO_MATCH_LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pathFor: Record<Kind, string> = {
  annualKm: '/comparison/annualKm', fuelPriceEur: '/comparison/fuelPriceEur', ownershipYears: '/comparison/ownershipYears',
};
/** Chart series by comparison slot, so a car keeps its colour while the order changes. */
const SERIES = [
  { stroke: 'stroke-[hsl(var(--chart-1))]', bg: 'bg-[hsl(var(--chart-1))]', text: 'text-[hsl(var(--chart-1))]', border: 'border-[hsl(var(--chart-1))]' },
  { stroke: 'stroke-[hsl(var(--chart-2))]', bg: 'bg-[hsl(var(--chart-2))]', text: 'text-[hsl(var(--chart-2))]', border: 'border-[hsl(var(--chart-2))]' },
  { stroke: 'stroke-[hsl(var(--chart-3))]', bg: 'bg-[hsl(var(--chart-3))]', text: 'text-[hsl(var(--chart-3))]', border: 'border-[hsl(var(--chart-3))]' },
];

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
    case 'replaceCar': return valid(['type', 'slot', 'carId']) && typeof a.slot === 'number' && Number.isInteger(a.slot) && a.slot >= 0 && a.slot < MAX_CARS && typeof a.carId === 'string' && KNOWN.has(a.carId);
    case 'addCar': case 'removeCar': case 'requestTestDrive': return valid(['type', 'carId']) && typeof a.carId === 'string' && KNOWN.has(a.carId);
    default: return false;
  }
}
/** The comparison as it was before the last recorded change, for crossed-out values, "was 2nd" and the dashed line. */
function previousOf(settings: Settings, changes: Change[]): Settings | null {
  if (!changes.length) return null;
  let prev: Settings = { ...settings, carIds: [...settings.carIds] };
  for (const change of [...changes].reverse()) {
    if (change.kind === 'annualKm' || change.kind === 'fuelPriceEur' || change.kind === 'ownershipYears') {
      if (typeof change.from === 'number') prev = { ...prev, [change.kind]: change.from };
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

/** One persistent response surface; all live data and arithmetic are code-owned. */
export const AutoMatch: FC<A2uiNodeViewProps> = ({ node }) => {
  const api = useContext(A2uiSurfaceContext);
  const rootRef = useRef<HTMLElement | null>(null);
  const incomingIds = safeIds(node.props.carIds);
  const annualProp = clampAutoMatchKm(numberOr(node.props.annualKm, 15000));
  const fuelProp = numberOr(node.props.fuelPriceEur, 1.5);
  const yearsProp = numberOr(node.props.ownershipYears, 3);
  const criteria = readAutoMatchCriteria(node.props.criteria);
  const actionList = Array.isArray(node.props.actions) ? node.props.actions : [];
  const initialKey = `${incomingIds.join(',')}|${annualProp}|${fuelProp}|${yearsProp}`;
  // Identifies this agent update, not just its actions: the same action can be asked for again later.
  const actionKey = actionList.length
    ? shortHash(JSON.stringify([actionList, criteria, initialKey, str(node.props.headline), str(node.props.message)]))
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
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [asked, setAsked] = useState<Record<string, boolean>>({});
  const [edit, setEdit] = useState<{ value: string; error: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const draggingRef = useRef(false);
  /** The change in progress: one whole drag, or a burst of key presses, is one undo step. */
  const gesture = useRef<{ start: Settings; at: number; pointer: boolean } | null>(null);
  /** The chart keeps the same baseline car for the whole of a drag, so lines do not jump under the finger. */
  const frozenBaseline = useRef<string | null>(null);
  const editButtonRef = useRef<HTMLButtonElement | null>(null);
  const editInputRef = useRef<HTMLInputElement | null>(null);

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
  });
  /** The same ranking and crossovers the card shows, for the agent's replies. */
  const writeSummary = (s: Settings) => {
    api?.setValue('/comparison/summary', summariseAutoMatch(carsOf(s.carIds), s.annualKm, s.fuelPriceEur, s.ownershipYears));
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
    return whenAccepted(rootRef.current, () => {
      const previousKey = str(api.getValue('/comparison/actionFingerprint'));
      if (!actionList.length) {
        if (previousKey) api.setValue('/comparison/actionFingerprint', '');
        return;
      }
      if (previousKey === actionKey) return;
      const before = readSettings();
      let next: Settings = { ...before, carIds: [...before.carIds] };
      let notice = '';
      const nextChanges: Change[] = [];
      let nextTestDrives = Array.isArray(api.getValue('/comparison/testDriveResults')) ? safeIds(api.getValue('/comparison/testDriveResults')) : [];
      for (const raw of actionList) {
        if (!validAction(raw)) { notice = 'invalid'; continue; }
        const a = raw;
        if (a.type === 'setAnnualKm' || a.type === 'setFuelPrice' || a.type === 'setOwnershipYears') {
          const field: Kind = a.type === 'setAnnualKm' ? 'annualKm' : a.type === 'setFuelPrice' ? 'fuelPriceEur' : 'ownershipYears';
          const value = Number(a.km ?? a.eur ?? a.years);
          if (next[field] !== value) {
            nextChanges.push({ kind: field, from: next[field], to: value });
            next = { ...next, [field]: value };
          }
          notice = '';
          continue;
        }
        // Replacing an empty slot is the same as adding a car: columns have no gaps.
        if (a.type === 'addCar' || (a.type === 'replaceCar' && Number(a.slot) >= next.carIds.length)) {
          const added = getAutoMatchCar(a.carId);
          if (!added) { notice = 'invalid'; continue; }
          if (!canRaceAutoMatch(added)) { notice = 'noFuel'; continue; }
          if (next.carIds.includes(added.id)) { notice = ''; continue; }
          if (next.carIds.length >= MAX_CARS) { notice = 'full'; continue; }
          if (!matchesAutoMatchCriteria(added, criteria)) { notice = 'noMatch'; continue; }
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
          if (!matchesAutoMatchCriteria(replacement, criteria)) { notice = 'noMatch'; continue; }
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
      api.setValue(pathFor.annualKm, next.annualKm);
      api.setValue(pathFor.fuelPriceEur, next.fuelPriceEur);
      api.setValue(pathFor.ownershipYears, next.ownershipYears);
      if (nextChanges.length) {
        api.setValue('/comparison/lastChanges', nextChanges.slice(-5));
        setUndo((stack) => [...stack, before].slice(-20));
      }
      api.setValue('/comparison/actionNotice', notice);
      api.setValue('/comparison/testDriveResults', nextTestDrives);
      writeSummary(next);
      api.commitValue();
    });
  }, [api, active, isHistory, actionKey, initialKey]);

  /**
   * Applies a visitor edit. A gesture (one whole drag, or key presses on the distance control less than
   * JOIN_MS apart) is one undo step, and its crossed-out values and dashed line show where it started.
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
    setUndo((stack) => stack.slice(0, -1));
    gesture.current = null;
    api.setValue('/comparison/carIds', snap.carIds);
    api.setValue(pathFor.annualKm, snap.annualKm);
    api.setValue(pathFor.fuelPriceEur, snap.fuelPriceEur);
    api.setValue(pathFor.ownershipYears, snap.ownershipYears);
    api.setValue('/comparison/lastChanges', []);
    api.setValue('/comparison/actionNotice', '');
    writeSummary(snap);
    if (syncTimer.current !== null) { clearTimeout(syncTimer.current); syncTimer.current = null; }
    api.commitValue();
  };

  // Distance chart: plain SVG, pointer events, and a visually hidden range input for keyboards and screen readers.
  const plotRef = useRef<HTMLDivElement | null>(null);
  const kmAt = (clientX: number): number => {
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return settings.annualKm;
    const share = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return clampAutoMatchKm(Math.round((AUTO_MATCH_KM_MIN + share * (AUTO_MATCH_KM_MAX - AUTO_MATCH_KM_MIN)) / AUTO_MATCH_KM_STEP) * AUTO_MATCH_KM_STEP);
  };
  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!api || isHistory || e.button > 0) return;
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* not every pointer can be captured */ }
    frozenBaseline.current = ranking[0]?.car.id ?? null;
    gesture.current = null;
    draggingRef.current = true;
    setDragging(true);
    applySetting('annualKm', kmAt(e.clientX), 'drag');
  };
  const moveDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) applySetting('annualKm', kmAt(e.clientX), 'drag');
  };
  const endDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    frozenBaseline.current = null;
    if (gesture.current?.pointer) stageDraft('annualKm');
    gesture.current = null;
    syncNow();
  };

  const openEdit = () => setEdit({ value: String(settings.annualKm), error: false });
  const closeEdit = () => { setEdit(null); editButtonRef.current?.focus(); };
  useEffect(() => {
    if (edit && document.activeElement !== editInputRef.current) { editInputRef.current?.focus(); editInputRef.current?.select(); }
  }, [edit !== null]);
  const saveEdit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number((edit?.value ?? '').replace(/[^\d]/g, ''));
    if (!Number.isInteger(value) || value < AUTO_MATCH_KM_MIN || value > AUTO_MATCH_KM_MAX) { setEdit((old) => old && { ...old, error: true }); return; }
    applySetting('annualKm', value);
    syncNow();
    closeEdit();
  };
  const editKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeEdit(); }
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
  const prev = previousOf(settings, changes);
  const prevRanking = prev ? rankAutoMatchCars(carsOf(prev.carIds), prev.annualKm, prev.fuelPriceEur, prev.ownershipYears) : [];
  const settingsMoved = Boolean(prev && (prev.annualKm !== settings.annualKm || prev.fuelPriceEur !== settings.fuelPriceEur || prev.ownershipYears !== settings.ownershipYears));
  const kmMoved = Boolean(prev && prev.annualKm !== settings.annualKm);
  const { crossovers, zones } = analyseAutoMatchDistance(vehicles, settings.fuelPriceEur, settings.ownershipYears);
  const leader = ranking[0]?.car;
  const short = (id: string) => getAutoMatchCar(id)?.shortName ?? '';
  const serie = (id: string) => SERIES[Math.max(0, settings.carIds.indexOf(id)) % SERIES.length];

  let headline = str(node.props.headline);
  let note = '';
  if (active && leader) {
    headline = ranking.length === 1
      ? fillAutoMatchCopy(copy.onlyCar, { car: leader.shortName, km: kmText(settings.annualKm) })
      : fillAutoMatchCopy(copy.costsLeast, { car: leader.shortName, km: kmText(settings.annualKm) });
    if (kmMoved && prev && prevRanking[0] && prevRanking[0].car.id !== leader.id && prev.carIds.join() === settings.carIds.join()) {
      // The zone edge crossed nearest to where the shopper is now names who overtook whom.
      const lo = Math.min(prev.annualKm, settings.annualKm);
      const hi = Math.max(prev.annualKm, settings.annualKm);
      const edges = zones.slice(0, -1).map((z, i) => ({ km: z.toKm, left: z.carId, right: zones[i + 1].carId })).filter((edge) => edge.km > lo && edge.km < hi);
      const edge = edges.sort((x, y) => Math.abs(x.km - settings.annualKm) - Math.abs(y.km - settings.annualKm))[0];
      if (edge) {
        const other = settings.annualKm > edge.km ? edge.left : edge.right;
        headline = fillAutoMatchCopy(copy.overtook, { car: leader.shortName, other: short(other), km: kmText(roundAutoMatchKm(edge.km)) });
      }
    }
    if (ranking[1]) note = fillAutoMatchCopy(copy.lessThan, { amount: fmtMoney.format(ranking[1].total - ranking[0].total), car: ranking[1].car.shortName, years: yearsText(settings.ownershipYears) });
  }
  const carChange = changes.filter((c) => c.kind === 'replaceCar' || c.kind === 'addCar' || c.kind === 'removeCar').map((c) =>
    c.kind === 'replaceCar' ? fillAutoMatchCopy(copy.replaced, { to: nameOf(c.toCarId), from: nameOf(c.fromCarId) })
      : fillAutoMatchCopy(c.kind === 'addCar' ? copy.added : copy.removed, { car: nameOf(c.carId) }));
  const noticeText = actionNotice === 'noMatch' ? copy.noMatchingCar : actionNotice === 'noFuel' ? copy.cannotCompare : actionNotice === 'full' ? copy.comparisonFull : actionNotice === 'missing' ? copy.missingCar : actionNotice === 'invalid' ? copy.invalidAction : '';
  const message = str(node.props.message);

  const view = (r: Ranked, index: number) => {
    const old = prev && settingsMoved ? rankAutoMatchCars([r.car], prev.annualKm, prev.fuelPriceEur, prev.ownershipYears)[0] : null;
    const wasIndex = prevRanking.findIndex((p) => p.car.id === r.car.id);
    const moved = Boolean(prev) && wasIndex >= 0 && wasIndex !== index && prevRanking.length === ranking.length;
    return { ...r, old, was: moved ? fillAutoMatchCopy(copy.was, { rank: AUTO_MATCH_RANKS[wasIndex] ?? '' }) : '' };
  };

  // Chart scale: each car's total minus the baseline car's total, straight lines across the range.
  const baseId = (dragging && frozenBaseline.current && settings.carIds.includes(frozenBaseline.current)) ? frozenBaseline.current : leader?.id ?? '';
  const base = getAutoMatchRaceCar(baseId);
  const perKm = settings.fuelPriceEur * settings.ownershipYears / 100;
  const diff = (car: AutoMatchRaceCar, km: number) => base ? (car.priceEur - base.priceEur) + km * (car.fuelLPer100 - base.fuelLPer100) * perKm : 0;
  const ends = vehicles.flatMap((car) => [diff(car, AUTO_MATCH_KM_MIN), diff(car, AUTO_MATCH_KM_MAX)]);
  // Headroom keeps the highest line's label clear of the "You" label above the plot.
  const top = Math.max(700, ...ends) * 1.3;
  const bottom = Math.min(-Math.max(700, top * 0.35), ...ends.map((v) => v * 1.12));
  const X = (km: number) => (km - AUTO_MATCH_KM_MIN) / (AUTO_MATCH_KM_MAX - AUTO_MATCH_KM_MIN) * 100;
  const Y = (v: number) => (top - v) / (top - bottom) * 100;
  const pct = (v: number) => `${v.toFixed(2)}%`;
  const nowX = X(settings.annualKm);
  // Line names sit at the left end, above their line, or below it when the label above would collide; never overlapping.
  const LABEL_H = 13;
  let labelFloor = -Infinity;
  const labels = vehicles.map((car) => ({ car, y: Y(diff(car, AUTO_MATCH_KM_MIN)) })).sort((a, b) => a.y - b.y).map(({ car, y }) => {
    const top = y - LABEL_H >= labelFloor ? y - LABEL_H : Math.max(y, labelFloor);
    labelFloor = top + LABEL_H;
    return { car, top };
  });
  const edges = zones.slice(0, -1).map((z, i) => crossovers.find((c) => Math.abs(c.km - z.toKm) < 1e-6 && c.overtakerId === zones[i + 1].carId && c.overtakenId === z.carId)
    ?? crossovers.find((c) => Math.abs(c.km - z.toKm) < 1e-6)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  // Label the change of cheapest car nearest the shopper; with none, the nearest crossover, so no dot is unexplained.
  const nearest = (list: typeof crossovers) => [...list].sort((a, b) => Math.abs(a.km - settings.annualKm) - Math.abs(b.km - settings.annualKm))[0];
  const labelled = nearest(edges) ?? nearest(crossovers);
  const summaryLine = note ? `${headline} ${note}` : headline;
  const interactive = Boolean(api) && !isHistory;
  const why = whyTheseAutoMatchCars(criteria, vehicles);
  const moreCars = moreAutoMatchCars(criteria, settings.carIds);

  return (
    <article ref={rootRef} className="@container/automatch mx-auto w-full max-w-container-lg space-y-4 py-2 font-source-sans-pro text-[14px] leading-normal text-foreground">
      <p role="note" translate="no" className="-mx-1 rounded-md bg-[hsl(var(--chart-1))] px-4 py-1.5 text-center text-[12.5px] leading-snug text-white [text-wrap:balance] @3xl/automatch:py-2.5">{AUTO_MATCH_DEMO_LABEL}</p>
      <p className="text-sm text-muted-foreground">{AUTO_MATCH_DEALERSHIP_NAME} · {copy.listingsChecked} {formatAutoMatchListingDate()}</p>
      {message ? <div className="stage-md max-w-prose text-[15px] leading-relaxed text-foreground/85"><LazyMarkdown text={message} /></div> : null}
      {!active || !vehicles.length ? <>
        {headline && !active ? <SurfaceHeader title={headline} /> : null}
        {active ? <p className="text-base">{copy.emptyComparison}</p> : null}
        {active && carChange.length ? <p role="status" className="text-sm text-muted-foreground">{carChange.join(' ')}</p> : null}
        {active && noticeText ? <p role="status" aria-live="polite" className="rounded-lg border border-warning/40 bg-warning/5 p-3 text-base">{noticeText}</p> : null}
      </> : <>
        <section aria-live="polite" className="px-1 pb-0.5">
          <h2 className="m-0 text-[28px] font-normal leading-[1.08] tracking-[-0.035em] [text-wrap:balance] @3xl/automatch:text-[46px]">{headline}</h2>
          {note ? <p className="mt-1.5 text-muted-foreground @3xl/automatch:mt-2 @3xl/automatch:text-base">{note}</p> : null}
          {why ? <p data-testid="automatch-why" className="mt-1 text-sm text-muted-foreground">{why}</p> : null}
          {carChange.length ? <p role="status" className="mt-1 text-sm text-muted-foreground">{carChange.join(' ')}</p> : null}
        </section>
        {noticeText ? <p role="status" aria-live="polite" className="rounded-lg border border-warning/40 bg-warning/5 p-3 text-base">{noticeText}</p> : null}

        <div className="flex flex-wrap gap-2.5 @3xl/automatch:gap-6">
          <Hero r={view(ranking[0], 0)} serieText={serie(ranking[0].car.id).text} years={settings.ownershipYears} asked={Boolean(asked[ranking[0].car.id])} disabled={!api} onRecords={records} onTestDrive={testDrive} />

          <section aria-labelledby="automatch-chart-title" className="order-first min-w-0 flex-[1_1_440px] rounded-[16px] border border-border bg-muted p-3.5 @3xl/automatch:order-none @3xl/automatch:px-7 @3xl/automatch:py-[26px]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="automatch-chart-title" className="m-0 text-[20px] font-normal leading-[1.15] tracking-[-0.02em] @3xl/automatch:text-[26px]">{copy.chartTitle}</h3>
                {base ? <p className="mt-0.5 text-[13px] text-muted-foreground">{fillAutoMatchCopy(copy.chartSubtitle, { car: base.shortName })}</p> : null}
              </div>
              {undo.length && interactive ? <button type="button" onClick={undoLast} className="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full border border-input bg-card py-0 pl-3 pr-4 text-[13px] font-medium text-accent-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5.5 3L2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H6" /></svg>{copy.undo}</button> : null}
            </div>

            <div className="relative mx-3 mt-11">
              <input type="range" className="peer sr-only" aria-label={copy.distanceLabel} aria-valuetext={fillAutoMatchCopy(copy.distanceValue, { km: kmText(settings.annualKm), summary: summaryLine })}
                min={AUTO_MATCH_KM_MIN} max={AUTO_MATCH_KM_MAX} step={AUTO_MATCH_KM_STEP} value={settings.annualKm} disabled={!interactive}
                onChange={(e) => applySetting('annualKm', clampAutoMatchKm(Number(e.target.value)), 'keys')} onBlur={syncNow} />
              <div ref={plotRef} data-testid="automatch-plot" aria-hidden="true"
                className="relative h-[150px] cursor-ew-resize touch-pan-y select-none rounded-[12px] outline-offset-[14px] peer-focus-visible:outline-2 peer-focus-visible:outline-ring @3xl/automatch:h-[190px]"
                onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" fill="none" strokeWidth="2.5">
                  {vehicles.map((car) => <path key={car.id} className={serie(car.id).stroke} vectorEffect="non-scaling-stroke"
                    d={`M0 ${Y(diff(car, AUTO_MATCH_KM_MIN)).toFixed(2)}L100 ${Y(diff(car, AUTO_MATCH_KM_MAX)).toFixed(2)}`} />)}
                </svg>
                {labels.map(({ car, top }) => <span key={car.id} className={`absolute left-0 z-[1] bg-muted pr-1 text-[13px] font-semibold leading-[1.15] ${serie(car.id).text}`} style={{ top: pct(top) }}>{car.shortName}</span>)}
                {kmMoved && prev ? <span className="absolute -top-1.5 bottom-0 -ml-px border-l-2 border-dashed border-muted-foreground/70" style={{ left: pct(X(prev.annualKm)) }} /> : null}
                {kmMoved && prev && Math.abs(nowX - X(prev.annualKm)) > 33 ? <s className="absolute -top-[26px] -translate-x-1/2 whitespace-nowrap text-[13px] leading-[18px] text-muted-foreground" style={{ left: pct(X(prev.annualKm)) }}>{kmText(prev.annualKm)}</s> : null}
                {crossovers.map((c) => <span key={`${c.overtakerId}-${c.overtakenId}`} data-testid="automatch-crossover" className={`absolute -ml-[7px] -mt-[7px] box-border h-3.5 w-3.5 rounded-full border-[3px] bg-card ${serie(c.overtakerId).border}`} style={{ left: pct(X(c.km)), top: pct(Y(diff(getAutoMatchRaceCar(c.overtakerId) as AutoMatchRaceCar, c.km))) }} />)}
                {labelled ? (() => {
                  const x = X(labelled.km);
                  const y = Y(diff(getAutoMatchRaceCar(labelled.overtakerId) as AutoMatchRaceCar, labelled.km));
                  return <span className={`absolute whitespace-nowrap bg-muted px-1 text-[12px] leading-[1.3] @3xl/automatch:text-[13px] ${x > 58 ? '-mt-2 -translate-x-full -translate-y-full text-right' : 'mt-[9px]'}`} style={{ left: pct(x), top: pct(y) }}>
                    <strong className="block font-semibold">{fillAutoMatchCopy(copy.overtakes, { car: short(labelled.overtakerId) })}</strong>~{kmText(roundAutoMatchKm(labelled.km))} km</span>;
                })() : null}
                <span className="absolute -top-1.5 bottom-0 -ml-[1.5px] w-[3px] bg-primary" style={{ left: pct(nowX) }} />
                {vehicles.map((car) => <span key={car.id} className={`absolute -ml-[6.5px] -mt-[6.5px] h-[9px] w-[9px] rounded-full border-2 border-card ${serie(car.id).bg}`} style={{ left: pct(nowX), top: pct(Y(diff(car, settings.annualKm))) }} />)}
                <span className="absolute -bottom-4 -ml-5 box-border grid h-8 w-10 place-items-center rounded-[10px] border-[3px] border-card bg-primary text-primary-foreground shadow-[0_2px_6px_hsl(var(--foreground)/0.3)]" style={{ left: pct(nowX) }}>
                  <svg width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 1.5 1.5 6 6 10.5M16 1.5 20.5 6 16 10.5" /></svg></span>
              </div>
              <button ref={editButtonRef} type="button" aria-label={fillAutoMatchCopy(copy.typeDistance, { km: kmText(settings.annualKm) })} aria-expanded={edit !== null} disabled={!interactive} onClick={() => edit ? closeEdit() : openEdit()}
                className="absolute -top-[41px] h-11 -translate-x-1/2 border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" style={{ left: `clamp(66px, ${pct(nowX)}, calc(100% - 66px))` }}>
                <span className="inline-flex items-center gap-[7px] whitespace-nowrap rounded-[10px] border-2 border-primary bg-card px-[9px] py-[3px] text-[13px] font-semibold leading-5 text-primary shadow-[0_2px_5px_hsl(var(--foreground)/0.22)]">
                  <span>{fillAutoMatchCopy(copy.you, { km: kmText(settings.annualKm) })}</span>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 13.5l.7-3L11 2.7l2.3 2.3-7.8 7.8z" /></svg></span>
              </button>
              {edit ? <form onSubmit={saveEdit} onKeyDown={editKey} noValidate className="absolute top-1.5 z-[2] box-border w-[260px] -translate-x-1/2 rounded-[14px] border border-input bg-card p-3 shadow-[0_10px_28px_hsl(var(--foreground)/0.2)]" style={{ left: `clamp(130px, ${pct(nowX)}, calc(100% - 130px))` }}>
                <label className="block text-[13px] text-muted-foreground">
                  <span className="flex justify-between gap-2"><span>{copy.distanceField}</span>{edit.error ? <strong role="alert" className="font-semibold text-warning">{copy.distanceError}</strong> : <span>{copy.distanceRange}</span>}</span>
                  <span className={`mt-1 box-border flex h-11 items-center gap-1.5 rounded-[10px] border-2 px-3 ${edit.error ? 'border-warning' : 'border-primary'}`}>
                    <input ref={editInputRef} type="text" inputMode="numeric" autoComplete="off" aria-invalid={edit.error} value={edit.value}
                      onChange={(e) => setEdit({ value: e.target.value, error: false })} className="min-w-0 flex-1 border-0 bg-transparent text-[18px] font-semibold text-foreground outline-none" />
                    <span className="text-[15px] text-foreground">km</span></span>
                </label>
                <div className="mt-2 flex gap-2">
                  <button type="submit" className="min-h-11 flex-1 rounded-[10px] border-0 bg-primary text-sm font-medium text-primary-foreground">{copy.update}</button>
                  <button type="button" onClick={closeEdit} className="min-h-11 flex-1 rounded-[10px] border border-input bg-card text-sm font-medium text-accent-foreground">{copy.cancel}</button>
                </div>
              </form> : null}
            </div>

            <div role="group" aria-label={copy.cheapestByDistance} className="relative mx-3 mt-[22px]">
              <div className="flex h-[22px] gap-0.5 overflow-hidden rounded-md">
                {zones.map((z) => {
                  const width = X(z.toKm) - X(z.fromKm);
                  const name = short(z.carId);
                  return <div key={`${z.carId}-${z.fromKm}`} data-testid="automatch-zone" className={`box-border overflow-hidden whitespace-nowrap pl-1.5 text-[12px] font-medium leading-[22px] text-white ${serie(z.carId).bg}`} style={{ width: pct(width) }}
                    title={`${name}: ${kmText(roundAutoMatchKm(z.fromKm))}–${kmText(roundAutoMatchKm(z.toKm))} km`}>
                    <span className="sr-only">{`${fillAutoMatchCopy(copy.zoneCheapest, { car: name })}, ${kmText(roundAutoMatchKm(z.fromKm))} to ${kmText(roundAutoMatchKm(z.toKm))} km`}</span>
                    <span aria-hidden="true">{width > 40 ? fillAutoMatchCopy(copy.zoneCheapest, { car: name }) : width > 14 ? name : ''}</span></div>;
                })}
              </div>
              <span aria-hidden="true" className="absolute -bottom-[3px] -top-[3px] -ml-0.5 w-1 rounded-sm bg-card shadow-[0_0_0_1.5px_hsl(var(--primary))]" style={{ left: pct(nowX) }} />
            </div>
            <div className="mx-3 mt-1 flex justify-between text-[12.5px] text-muted-foreground"><span>{copy.axisStart}</span><span>{copy.axisEnd}</span></div>

            <div className="mt-2.5 flex gap-4 border-t border-input/70 pt-2.5 @3xl/automatch:mt-4 @3xl/automatch:gap-7 @3xl/automatch:pt-4">
              <Stepper label={copy.fuelPrice} value={`€${fmtFuelPrice.format(settings.fuelPriceEur)}`} disabled={!interactive}
                canDown={settings.fuelPriceEur > 0} canUp={settings.fuelPriceEur < 20}
                onDown={() => applySetting('fuelPriceEur', Math.max(0, Math.round((settings.fuelPriceEur - FUEL_STEP) * 100) / 100))}
                onUp={() => applySetting('fuelPriceEur', Math.min(20, Math.round((settings.fuelPriceEur + FUEL_STEP) * 100) / 100))} />
              <Stepper label={copy.ownershipYears} value={String(settings.ownershipYears)} disabled={!interactive}
                canDown={settings.ownershipYears > AUTO_MATCH_YEARS_MIN} canUp={settings.ownershipYears < AUTO_MATCH_YEARS_MAX}
                onDown={() => applySetting('ownershipYears', Math.max(AUTO_MATCH_YEARS_MIN, settings.ownershipYears - 1))}
                onUp={() => applySetting('ownershipYears', Math.min(AUTO_MATCH_YEARS_MAX, settings.ownershipYears + 1))} />
            </div>
          </section>
        </div>

        {ranking.length > 1 ? <section aria-label={copy.otherCars} className="overflow-hidden rounded-[16px] border border-border bg-card">
          {ranking.slice(1).map((r, i) => {
            const v = view(r, i + 1);
            const isOpen = Boolean(open[r.car.id]);
            return <div key={r.car.id} className="-mb-px border-b border-border">
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen((old) => ({ ...old, [r.car.id]: !old[r.car.id] }))}
                className="flex min-h-[60px] w-full items-center gap-2.5 border-0 bg-transparent px-3.5 py-2 text-left text-sm text-foreground @3xl/automatch:min-h-[72px] @3xl/automatch:gap-[18px] @3xl/automatch:px-7">
                <CarShape body={r.car.body} className={`hidden h-[25px] w-[84px] flex-none @3xl/automatch:block ${serie(r.car.id).text}`} />
                <span className="min-w-0 flex-1"><span className="block text-[16px] font-medium leading-[1.25] @3xl/automatch:text-[19px]">{autoMatchCarName(r.car)}</span>
                  {v.was ? <span className="block text-[13px] font-medium text-[hsl(var(--chart-1))]">{v.was}</span> : null}</span>
                <span className="text-right @3xl/automatch:flex @3xl/automatch:items-baseline @3xl/automatch:gap-[18px]">
                  <span className="block text-[18px] font-medium leading-[1.2] tracking-[-0.02em] tabular-nums @3xl/automatch:order-2 @3xl/automatch:text-[24px]">{fmtMoney.format(r.total)}</span>
                  <span className="text-[13px] font-medium text-primary tabular-nums">+{fmtMoney.format(r.total - ranking[0].total)}</span></span>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`flex-none text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`}><path d="M4 7l5 5 5-5" /></svg>
              </button>
              {isOpen ? <div className="px-3.5 pb-4 pt-1 @3xl/automatch:px-7">
                <Facts r={v} />
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                  <button type="button" disabled={!api} onClick={() => records(r.car)} className="min-h-11 border-0 bg-transparent p-0 text-sm text-primary underline underline-offset-[3px] disabled:opacity-50">{asked[r.car.id] ? copy.askedDemo : copy.askServiceRecords}</button>
                  <button type="button" disabled={!api} onClick={() => testDrive(r.car)} className="min-h-11 border-0 bg-transparent p-0 text-sm text-primary underline underline-offset-[3px] disabled:opacity-50">{copy.requestTestDrive}</button>
                  {r.car.listingUrl ? <a href={r.car.listingUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-[3px]">{copy.viewListing}</a> : null}
                </div>
              </div> : null}
            </div>;
          })}
        </section> : null}
        {moreCars.length ? <section className="overflow-hidden rounded-[16px] border border-border bg-card">
          <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((old) => !old)}
            className="flex min-h-12 w-full items-center justify-between gap-2.5 border-0 bg-transparent px-3.5 text-left text-sm font-medium text-foreground @3xl/automatch:px-7">
            <span>{moreCars.length === 1 ? copy.oneMoreMatch : fillAutoMatchCopy(copy.moreMatches, { n: moreCars.length })}</span>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`flex-none text-muted-foreground transition-transform ${moreOpen ? 'rotate-180' : ''}`}><path d="M4 7l5 5 5-5" /></svg>
          </button>
          {moreOpen ? <ul data-testid="automatch-more" className="m-0 list-none p-0">
            {moreCars.map((car) => <li key={car.id} className="flex items-center gap-2.5 border-t border-border px-3.5 py-2.5 @3xl/automatch:px-7">
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium leading-[1.25]">{car.make} {car.model} {car.year}</span>
                <span className="block text-[13px] text-muted-foreground tabular-nums">{kmText(car.odometerKm)} km · {canRaceAutoMatch(car) ? `${car.fuelLPer100.toFixed(1)} L/100 km` : copy.fuelUseUnknown}</span></span>
              <span className="text-right"><span className="block font-medium tabular-nums">{fmtMoney.format(car.priceEur)}</span>
                {car.listingUrl ? <a href={car.listingUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-[13px] text-primary underline underline-offset-[3px]">{copy.viewListing}</a> : null}</span>
            </li>)}
          </ul> : null}
        </section> : null}
        {testDrives.map((carId) => <p key={carId} role="status" className="rounded-[14px] border border-border bg-card p-3 text-base">{AUTO_MATCH_TEST_DRIVE_NOTICE}</p>)}
        <p className="m-0 text-[12.5px] leading-[1.4] text-muted-foreground">{copy.footnote}<br />{copy.officialFigures}</p>
      </>}
    </article>
  );
};

function labelFor(kind: Kind): string {
  return kind === 'annualKm' ? copy.distanceField : kind === 'fuelPriceEur' ? copy.fuelPrice : copy.ownershipYears;
}

type View = Ranked & { old: Ranked | null; was: string };

const CarShape: FC<{ className: string; body: AutoMatchCar['body'] }> = ({ className, body }) => (
  <svg aria-hidden="true" viewBox="0 0 240 72" className={className}>
    {body === 'suv' ? <>
      <path fill="currentColor" d="M9 50c-2-9 0-17 8-20 13-4 27-5 41-6C70 11 82 3 98 3h74c14 0 23 8 30 21l22 5c7 3 8 12 7 22l-4 3H13z" />
      <path className="fill-muted" d="M70 25c9-10 17-15 29-15h13v15zM119 10h32v15h-32zM158 10h13c9 0 15 6 20 15h-33z" />
    </> : <>
      <path fill="currentColor" d="M9 51c-3-6-1-13 7-16 14-5 31-7 47-8 17-12 34-18 58-18 27 0 43 7 62 19l36 4c10 2 13 8 12 19l-4 3H13z" />
      <path className="fill-muted" d="M74 27c13-9 26-13 43-13v14zM123 14c21 0 34 5 47 14l-47 0z" />
    </>}
    <g className="fill-foreground"><circle cx="54" cy="53" r="14" /><circle cx="187" cy="53" r="14" /></g>
    <g className="fill-border"><circle cx="54" cy="53" r="7" /><circle cx="187" cy="53" r="7" /></g>
  </svg>
);

const Facts: FC<{ r: View }> = ({ r }) => {
  const car = r.car;
  const history = car.serviceHistory === 'unknown' ? copy.unknown : car.serviceHistory === 'full' ? copy.fullHistory : copy.partialHistory;
  const item = (label: string, value: ReactNode, className = '') => <div><dt className="text-[12.5px] text-muted-foreground">{label}</dt><dd className={`m-0 tabular-nums ${className}`}>{value}</dd></div>;
  return <dl className="m-0 grid grid-cols-3 gap-x-3 gap-y-2.5 @3xl/automatch:gap-4">
    {item(copy.price, fmtMoney.format(car.priceEur))}
    {item(copy.odometer, `${fmtNumber.format(car.odometerKm)} km`)}
    {car.powerHp === 'unknown' ? null : item(copy.power, `${car.powerHp} hp`)}
    {item(copy.fuelUse, `${car.fuelLPer100.toFixed(1)} L/100 km`)}
    {item(copy.annualFuelCost, <><span className="mr-1.5 font-semibold">{fmtMoney.format(r.annualFuel)}</span>{r.old && r.old.annualFuel !== r.annualFuel ? <s className="text-[13px] font-normal text-muted-foreground">{fmtMoney.format(r.old.annualFuel)}</s> : null}</>)}
    {item(copy.serviceHistory, history, `font-medium ${car.serviceHistory === 'full' ? '' : 'text-warning'}`)}
  </dl>;
};

const Hero: FC<{ r: View; serieText: string; years: number; asked: boolean; disabled: boolean; onRecords: (car: AutoMatchCar) => void; onTestDrive: (car: AutoMatchCar) => void }> = ({ r, serieText, years, asked, disabled, onRecords, onTestDrive }) => (
  <section aria-label={copy.lowestTotalCost} className="flex min-w-0 flex-[1_1_440px] flex-col justify-between gap-3 rounded-[16px] border border-border bg-card p-3.5 @3xl/automatch:gap-[22px] @3xl/automatch:px-7 @3xl/automatch:py-[26px]">
    <div className="flex items-start justify-between gap-3">
      <div>
        <span className="inline-block rounded-full bg-primary px-[11px] py-[3px] text-[12.5px] font-medium text-primary-foreground">{copy.lowestTotalCost}</span>
        {r.was ? <span className="ml-2.5 whitespace-nowrap text-[13px] font-medium text-[hsl(var(--chart-1))]">{r.was}</span> : null}
        <h3 className="mb-0 mt-2 text-[24px] font-normal leading-[1.1] tracking-[-0.03em] @3xl/automatch:mt-3.5 @3xl/automatch:text-[32px]">{autoMatchCarName(r.car)}</h3>
      </div>
      <CarShape body={r.car.body} className={`h-[31px] w-[104px] flex-none @3xl/automatch:h-[66px] @3xl/automatch:w-[220px] ${serieText}`} />
    </div>
    <div>
      <div className="flex items-baseline gap-2.5">
        <span data-testid="automatch-hero-total" className="text-[34px] font-medium leading-[1.1] tracking-[-0.03em] text-primary tabular-nums @3xl/automatch:text-[44px]">{fmtMoney.format(r.total)}</span>
        {r.old && r.old.total !== r.total ? <s className="text-[15px] font-normal text-muted-foreground tabular-nums">{fmtMoney.format(r.old.total)}</s> : null}
      </div>
      <p data-testid="automatch-breakdown" className="mt-1 text-muted-foreground">{fillAutoMatchCopy(copy.breakdown, { price: fmtMoney.format(r.car.priceEur), fuel: fmtMoney.format(r.annualFuel), years: yearsText(years) })}</p>
    </div>
    <Facts r={r} />
    <div className="flex gap-2">
      <button type="button" disabled={disabled} onClick={() => onTestDrive(r.car)} className="min-h-12 flex-1 rounded-[12px] border-0 bg-primary px-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
        <span className="@3xl/automatch:hidden">{copy.testDriveShort}</span><span className="hidden @3xl/automatch:inline">{copy.requestTestDrive}</span></button>
      <button type="button" disabled={disabled} onClick={() => onRecords(r.car)} className="min-h-12 flex-1 rounded-[12px] border border-input bg-card px-2 text-sm font-medium text-accent-foreground disabled:opacity-50">
        {asked ? copy.askedDemo : <><span className="@3xl/automatch:hidden">{copy.serviceRecordsShort}</span><span className="hidden @3xl/automatch:inline">{copy.askServiceRecords}</span></>}</button>
    </div>
    {r.car.listingUrl ? <a href={r.car.listingUrl} target="_blank" rel="noreferrer" className="-my-2 inline-flex min-h-11 items-center self-start text-sm text-primary underline underline-offset-[3px]">{copy.viewListing}</a> : null}
  </section>
);

const Stepper: FC<{ label: string; value: string; disabled: boolean; canDown: boolean; canUp: boolean; onDown: () => void; onUp: () => void }> = ({ label, value, disabled, canDown, canUp, onDown, onUp }) => {
  const btn = 'grid h-11 w-11 flex-none place-items-center rounded-[10px] border-0 bg-card text-accent-foreground disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
  return <div className="min-w-0 flex-1">
    <p className="mb-1 mt-0 text-[13px] text-muted-foreground">{label}</p>
    <div className="flex items-center justify-between">
      <button type="button" aria-label={fillAutoMatchCopy(copy.less, { what: label.toLowerCase() })} disabled={disabled || !canDown} onClick={onDown} className={btn}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 8h10" /></svg></button>
      <span aria-live="polite" className="whitespace-nowrap font-semibold tabular-nums">{value}</span>
      <button type="button" aria-label={fillAutoMatchCopy(copy.more, { what: label.toLowerCase() })} disabled={disabled || !canUp} onClick={onUp} className={btn}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 8h10M8 3v10" /></svg></button>
    </div>
  </div>;
};
