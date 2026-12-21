import { useContext, useEffect, useMemo, useRef, useState, type FC, type ReactNode } from 'react';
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
  AUTO_MATCH_TEST_DRIVE_NOTICE,
  calculateAnnualFuelCost,
  calculateTotalCost,
  formatAutoMatchListingDate,
  getAutoMatchCar,
  type AutoMatchCar,
  type AutoMatchLanguage,
} from '../../../../../shared/automatch.ts';

type Kind = 'annualKm' | 'fuelPriceEur' | 'ownershipYears';
type CostDelta = { carId: string; annualFrom: number; annualTo: number; totalFrom: number; totalTo: number };
type Change = {
  kind: Kind | 'replaceCar' | 'addCar' | 'removeCar'; from?: number; to?: number;
  carId?: string; fromCarId?: string; toCarId?: string; priceFrom?: number; priceTo?: number;
  annualFrom?: number; annualTo?: number; totalFrom?: number; totalTo?: number; costs?: CostDelta[];
};
type Settings = { carIds: string[]; annualKm: number; fuelPriceEur: number; ownershipYears: number };
type Action = Record<string, unknown>;
const SYNC_DELAY_MS = 400;
const MAX_CARS = 3;
const KNOWN = new Set(AUTO_MATCH_CATALOG.map((car) => car.id));
const LOCALES: Record<AutoMatchLanguage, string> = { en: 'en-GB', sq: 'sq-AL', sr: 'sr-Latn-RS' };
const pathFor: Record<Kind, string> = {
  annualKm: '/comparison/annualKm', fuelPriceEur: '/comparison/fuelPriceEur', ownershipYears: '/comparison/ownershipYears',
};

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
function safeIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  for (const id of value) {
    if (typeof id === 'string' && KNOWN.has(id)) seen.add(id);
    if (seen.size === 3) break;
  }
  return [...seen];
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
  return car ? `${car.make} ${car.model}` : '';
}
function criteriaMatch(car: AutoMatchCar, criteria: Record<string, unknown>): boolean {
  const budget = criteria.budgetEur;
  const year = criteria.minimumYear;
  const body = typeof criteria.bodyType === 'string' ? criteria.bodyType.toLowerCase() : '';
  return !(typeof budget === 'number' && car.priceEur > budget) &&
    !(typeof year === 'number' && car.year < year) &&
    (!body || body === 'any' || body === 'unknown' || body === car.body);
}
function validAction(action: unknown): action is Action {
  if (!action || typeof action !== 'object' || Array.isArray(action)) return false;
  const a = action as Action;
  const valid = (keys: string[]) => Object.keys(a).every((key) => keys.includes(key));
  switch (a.type) {
    case 'setAnnualKm': return valid(['type', 'km']) && typeof a.km === 'number' && Number.isInteger(a.km) && a.km >= 0 && a.km <= 100000;
    case 'setFuelPrice': return valid(['type', 'eur']) && typeof a.eur === 'number' && a.eur >= 0 && a.eur <= 20 && Math.abs(a.eur * 100 - Math.round(a.eur * 100)) < 1e-8;
    case 'setOwnershipYears': return valid(['type', 'years']) && typeof a.years === 'number' && Number.isInteger(a.years) && a.years >= 1 && a.years <= 5;
    case 'replaceCar': return valid(['type', 'slot', 'carId']) && typeof a.slot === 'number' && Number.isInteger(a.slot) && a.slot >= 0 && a.slot < MAX_CARS && typeof a.carId === 'string' && KNOWN.has(a.carId);
    case 'addCar': case 'removeCar': case 'requestTestDrive': return valid(['type', 'carId']) && typeof a.carId === 'string' && KNOWN.has(a.carId);
    default: return false;
  }
}
function makeCosts(ids: string[], before: Settings, after: Settings): CostDelta[] {
  return ids.flatMap((id) => {
    const car = getAutoMatchCar(id);
    if (!car) return [];
    return [{ carId: id,
      annualFrom: calculateAnnualFuelCost(car, before.annualKm, before.fuelPriceEur),
      annualTo: calculateAnnualFuelCost(car, after.annualKm, after.fuelPriceEur),
      totalFrom: calculateTotalCost(car, before.annualKm, before.fuelPriceEur, before.ownershipYears),
      totalTo: calculateTotalCost(car, after.annualKm, after.fuelPriceEur, after.ownershipYears) }];
  });
}

/** One persistent response surface; all live data and arithmetic are code-owned. */
export const AutoMatch: FC<A2uiNodeViewProps> = ({ node }) => {
  const api = useContext(A2uiSurfaceContext);
  const rootRef = useRef<HTMLElement | null>(null);
  const lang: AutoMatchLanguage = node.props.language === 'sq' || node.props.language === 'sr' ? node.props.language : 'en';
  const copy = AUTO_MATCH_COPY[lang];
  const locale = LOCALES[lang];
  const fmtNumber = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const fmtMoney = useMemo(() => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }), [locale]);
  const fmtFuelPrice = useMemo(() => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 }), [locale]);
  const incomingIds = safeIds(node.props.carIds);
  const annualProp = numberOr(node.props.annualKm, 15000);
  const fuelProp = numberOr(node.props.fuelPriceEur, 1.5);
  const yearsProp = numberOr(node.props.ownershipYears, 3);
  const criteria = node.props.criteria && typeof node.props.criteria === 'object' && !Array.isArray(node.props.criteria)
    ? node.props.criteria as Record<string, unknown> : {};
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
    annualKm: numberOr(api?.getValue('/comparison/annualKm'), annualProp),
    fuelPriceEur: numberOr(api?.getValue('/comparison/fuelPriceEur'), fuelProp),
    ownershipYears: numberOr(api?.getValue('/comparison/ownershipYears'), yearsProp),
  };
  const vehicles = settings.carIds.map(getAutoMatchCar).filter((car): car is AutoMatchCar => Boolean(car));
  const rawChanges = api?.getValue('/comparison/lastChanges');
  const changes: Change[] = Array.isArray(rawChanges) ? rawChanges.filter((item) => item && typeof item === 'object') as Change[] : [];
  const actionNotice = str(api?.getValue('/comparison/actionNotice'));
  const rawTestDrives = api?.getValue('/comparison/testDriveResults');
  const testDrives = Array.isArray(rawTestDrives) ? rawTestDrives.filter((id): id is string => typeof id === 'string' && KNOWN.has(id)) : [];
  // Text of the number box being edited. Every other box, and this one after focus leaves, shows the stored value.
  const [draft, setDraft] = useState<{ kind: Kind; raw: string; error: string } | null>(null);
  const fieldText = (kind: Kind): string => draft?.kind === kind ? draft.raw : String(settings[kind]);
  const errorFor = (kind: Kind): string => draft?.kind === kind ? draft.error : '';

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

  useEffect(() => {
    if (!api || !active || isHistory) return;
    return whenAccepted(rootRef.current, () => {
      const initial: [string, unknown][] = [
        ['/comparison/carIds', incomingIds], [pathFor.annualKm, annualProp],
        [pathFor.fuelPriceEur, fuelProp], [pathFor.ownershipYears, yearsProp],
      ];
      const missing = initial.filter(([path]) => api.getValue(path) === undefined);
      for (const [path, value] of missing) api.setValue(path, value);
      if (missing.length) api.commitValue();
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
      let next: Settings = {
        carIds: safeIds(api.getValue('/comparison/carIds') ?? incomingIds),
        annualKm: numberOr(api.getValue('/comparison/annualKm'), annualProp),
        fuelPriceEur: numberOr(api.getValue('/comparison/fuelPriceEur'), fuelProp),
        ownershipYears: numberOr(api.getValue('/comparison/ownershipYears'), yearsProp),
      };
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
            const before = { ...next, carIds: [...next.carIds] };
            next = { ...next, [field]: value };
            nextChanges.push({ kind: field, from: before[field], to: value, costs: makeCosts(before.carIds, before, next) });
          }
          notice = '';
          continue;
        }
        // Replacing an empty slot is the same as adding a car: columns have no gaps.
        if (a.type === 'addCar' || (a.type === 'replaceCar' && Number(a.slot) >= next.carIds.length)) {
          const added = getAutoMatchCar(a.carId);
          if (!added) { notice = 'invalid'; continue; }
          if (next.carIds.includes(added.id)) { notice = ''; continue; }
          if (next.carIds.length >= MAX_CARS) { notice = 'full'; continue; }
          if (!criteriaMatch(added, criteria)) { notice = 'noMatch'; continue; }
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
          if (!criteriaMatch(replacement, criteria)) { notice = 'noMatch'; continue; }
          const fromSettings = { ...next };
          const annualFrom = calculateAnnualFuelCost(old, next.annualKm, next.fuelPriceEur);
          const annualTo = calculateAnnualFuelCost(replacement, next.annualKm, next.fuelPriceEur);
          const totalFrom = calculateTotalCost(old, next.annualKm, next.fuelPriceEur, next.ownershipYears);
          const totalTo = calculateTotalCost(replacement, next.annualKm, next.fuelPriceEur, next.ownershipYears);
          next = { ...next, carIds: next.carIds.map((id, index) => index === slot ? replacement.id : id) };
          nextChanges.push({ kind: 'replaceCar', fromCarId: old.id, toCarId: replacement.id, priceFrom: old.priceEur, priceTo: replacement.priceEur,
            annualFrom, annualTo, totalFrom, totalTo, costs: makeCosts([replacement.id], fromSettings, next) });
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
      api.setValue('/comparison/annualKm', next.annualKm);
      api.setValue('/comparison/fuelPriceEur', next.fuelPriceEur);
      api.setValue('/comparison/ownershipYears', next.ownershipYears);
      if (nextChanges.length) api.setValue('/comparison/lastChanges', nextChanges.slice(-5));
      api.setValue('/comparison/actionNotice', notice);
      api.setValue('/comparison/testDriveResults', nextTestDrives);
      api.commitValue();
    });
  }, [api, active, isHistory, actionKey, initialKey]);

  /** Stores a valid value and returns ''. Leaves the stored value alone and returns the problem otherwise. */
  const updateSetting = (kind: Kind, raw: string): string => {
    const value = raw === '' ? Number.NaN : Number(raw);
    const valid = Number.isFinite(value) && (kind === 'annualKm' ? Number.isInteger(value) && value >= 0 && value <= 100000
      : kind === 'fuelPriceEur' ? value >= 0 && value <= 20 && Math.abs(value * 100 - Math.round(value * 100)) < 1e-8
      : Number.isInteger(value) && value >= 1 && value <= 5);
    if (!valid) {
      return kind === 'annualKm' ? copy.annualKmError : kind === 'fuelPriceEur' ? copy.fuelPriceError : copy.ownershipYearsError;
    }
    if (!api) return '';
    const before: Settings = { carIds: safeIds(api.getValue('/comparison/carIds') ?? incomingIds),
      annualKm: numberOr(api.getValue('/comparison/annualKm'), annualProp), fuelPriceEur: numberOr(api.getValue('/comparison/fuelPriceEur'), fuelProp),
      ownershipYears: numberOr(api.getValue('/comparison/ownershipYears'), yearsProp) };
    if (before[kind] !== value) {
      const after = { ...before, [kind]: value };
      api.setValue(pathFor[kind], value);
      api.setValue('/comparison/lastChanges', [{ kind, from: before[kind], to: value, costs: makeCosts(before.carIds, before, after) }]);
      api.setValue('/comparison/actionNotice', '');
      syncSoon();
    }
    stageFieldDraft(api, { id: kind, label: labelFor(kind, copy), instruction: copy.changed, context: { component: 'AutoMatch', field: kind }, fields: [{ id: kind, label: labelFor(kind, copy), path: pathFor[kind], kind: 'number' }] });
    return '';
  };
  const editNumber = (kind: Kind, input: HTMLInputElement) => {
    const error = updateSetting(kind, input.value);
    setDraft(document.activeElement === input ? { kind, raw: input.value, error } : null);
  };
  const endEdit = () => {
    setDraft(null);
    syncNow();
  };

  const formatSetting = (kind: Kind, value: number) => kind === 'annualKm' ? `${fmtNumber.format(value)} ${copy.annualKmUnit}`
    : kind === 'fuelPriceEur' ? `${fmtFuelPrice.format(value)}/L` : `${value} ${copy.ownershipYearsUnit}`;
  const signedNumber = (n: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmtNumber.format(Math.abs(n))} ${unit}`;
  const signedMoney = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmtMoney.format(Math.abs(n))}`;
  const signedFuel = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmtFuelPrice.format(Math.abs(n))}/L`;
  const renderSettingDelta = (kind: Kind, oldValue: number, newValue: number) => <span className="inline-flex flex-wrap items-baseline gap-1"><del className="text-muted-foreground">{formatSetting(kind, oldValue)}</del><span aria-hidden="true">→</span><strong>{formatSetting(kind, newValue)}</strong><span>({kind === 'fuelPriceEur' ? signedFuel(newValue - oldValue) : signedNumber(newValue - oldValue, kind === 'annualKm' ? copy.annualKmUnit : copy.ownershipYearsUnit)})</span></span>;
  const renderDelta = (oldValue: number, newValue: number) => <span className="inline-flex flex-wrap items-baseline gap-1"><del className="text-muted-foreground">{fmtMoney.format(oldValue)}</del><span aria-hidden="true">→</span><strong>{fmtMoney.format(newValue)}</strong><span>({signedMoney(newValue - oldValue)})</span></span>;
  const serviceText = (car: AutoMatchCar) => car.serviceHistory === 'unknown' ? copy.unknown : car.serviceHistory === 'full' ? copy.fullHistory : copy.partialHistory;
  const ownerText = (car: AutoMatchCar) => car.owners === 'unknown' ? copy.unknown : fmtNumber.format(car.owners);
  const costFor = (car: AutoMatchCar) => calculateAnnualFuelCost(car, settings.annualKm, settings.fuelPriceEur);
  const totalFor = (car: AutoMatchCar) => calculateTotalCost(car, settings.annualKm, settings.fuelPriceEur, settings.ownershipYears);
  const lowestAnnual = vehicles.length ? Math.min(...vehicles.map(costFor)) : -1;
  const lowestTotal = vehicles.length ? Math.min(...vehicles.map(totalFor)) : -1;
  const noticeText = actionNotice === 'noMatch' ? copy.noMatchingCar : actionNotice === 'full' ? copy.comparisonFull : actionNotice === 'missing' ? copy.missingCar : actionNotice === 'invalid' ? copy.invalidAction : '';
  const headline = str(node.props.headline);
  const message = str(node.props.message);

  return (
    <article ref={rootRef} className="@container/automatch mx-auto w-full max-w-container-content space-y-5 py-2 font-source-sans-pro text-foreground">
      <aside role="note" className="rounded-lg border border-border bg-muted/60 px-4 py-3"><p className="break-words text-base leading-snug" translate="no">{AUTO_MATCH_DEMO_LABEL}</p></aside>
      <header className="space-y-2"><p className="text-base font-semibold">AutoMatch</p>
        <p className="text-sm text-muted-foreground">{AUTO_MATCH_DEALERSHIP_NAME} · {copy.listingsChecked} {formatAutoMatchListingDate(lang)} · {copy.sampleData}</p>
        {headline ? <SurfaceHeader title={headline} /> : null}
      </header>
      {message ? <div className="stage-md max-w-prose text-base leading-relaxed"><LazyMarkdown text={message} /></div> : null}
      {active ? <section aria-labelledby="automatch-comparison-title" className="space-y-4 rounded-xl border border-border bg-card p-4 @md/automatch:p-6">
        <h2 id="automatch-comparison-title" className="text-xl font-semibold">{copy.comparisonTitle}</h2>
        {!vehicles.length ? <p className="text-base">{copy.emptyComparison}</p> : <>
          <h3 className="text-base font-semibold">{copy.settingsTitle}</h3>
          <div className="grid grid-cols-1 gap-4 @md/automatch:grid-cols-3">
            <div className="flex flex-col gap-2 text-base font-medium"><label htmlFor="automatch-km-range">{copy.annualKm}</label>
              <input id="automatch-km-range" name="annualKmRange" type="range" min="0" max="100000" step="500" value={settings.annualKm} aria-describedby="automatch-km-help" disabled={!api}
                onChange={(e) => updateSetting('annualKm', e.target.value)} onBlur={syncNow} className="accent-primary" />
              <label htmlFor="automatch-km-number" className="sr-only">{copy.annualKm} ({copy.annualKmUnit})</label>
              <input id="automatch-km-number" name="annualKm" type="number" min="0" max="100000" step="1" value={fieldText('annualKm')} aria-invalid={Boolean(errorFor('annualKm'))} aria-describedby="automatch-km-help automatch-km-error" disabled={!api}
                onChange={(e) => editNumber('annualKm', e.target)} onBlur={endEdit} className="w-full rounded-md border border-input bg-background px-3 py-2 text-base" />
              <span id="automatch-km-help" className="text-sm text-muted-foreground">{copy.annualKmHelp}</span><span id="automatch-km-error" aria-live="polite" className="text-sm text-destructive">{errorFor('annualKm')}</span>
            </div>
            <div className="flex flex-col gap-2 text-base font-medium"><label htmlFor="automatch-fuel-price">{copy.fuelPrice}</label>
              <input id="automatch-fuel-price" name="fuelPriceEur" type="number" min="0" max="20" step="0.01" value={fieldText('fuelPriceEur')} aria-label={`${copy.fuelPrice} (${copy.fuelPriceUnit})`} aria-invalid={Boolean(errorFor('fuelPriceEur'))} aria-describedby="automatch-fuel-help automatch-fuel-error" disabled={!api}
                onChange={(e) => editNumber('fuelPriceEur', e.target)} onBlur={endEdit} className="w-full rounded-md border border-input bg-background px-3 py-2 text-base" />
              <span id="automatch-fuel-help" className="text-sm text-muted-foreground">{copy.fuelPriceHelp}</span><span id="automatch-fuel-error" aria-live="polite" className="text-sm text-destructive">{errorFor('fuelPriceEur')}</span>
            </div>
            <div className="flex flex-col gap-2 text-base font-medium"><label htmlFor="automatch-ownership-years">{copy.ownershipYears}</label>
              <input id="automatch-ownership-years" name="ownershipYears" type="number" min="1" max="5" step="1" value={fieldText('ownershipYears')} aria-label={`${copy.ownershipYears} (${copy.ownershipYearsUnit})`} aria-invalid={Boolean(errorFor('ownershipYears'))} aria-describedby="automatch-years-help automatch-years-error" disabled={!api}
                onChange={(e) => editNumber('ownershipYears', e.target)} onBlur={endEdit} className="w-full rounded-md border border-input bg-background px-3 py-2 text-base" />
              <span id="automatch-years-help" className="text-sm text-muted-foreground">{copy.ownershipYearsHelp}</span><span id="automatch-years-error" aria-live="polite" className="text-sm text-destructive">{errorFor('ownershipYears')}</span>
            </div>
          </div>
        </>}
        {changes.length ? <aside role="status" aria-live="polite" className="space-y-2 rounded-lg border border-border bg-muted/40 p-3 text-base">
          {changes.map((change, i) => <div key={`${change.kind}-${i}`} className="space-y-1">
            {change.kind === 'replaceCar' ? <><p>{copy.replaced}: <del>{nameOf(change.fromCarId)} · {fmtMoney.format(change.priceFrom ?? 0)}</del> → <strong>{nameOf(change.toCarId)} · {fmtMoney.format(change.priceTo ?? 0)}</strong> ({signedMoney((change.priceTo ?? 0) - (change.priceFrom ?? 0))})</p>
              <p>{copy.annualFuelCost}: {renderDelta(change.annualFrom ?? 0, change.annualTo ?? 0)} · {copy.totalCost.replace('{years}', String(settings.ownershipYears))}: {renderDelta(change.totalFrom ?? 0, change.totalTo ?? 0)}</p></>
              : change.kind === 'addCar' ? <p><strong>{nameOf(change.carId)}</strong> → {copy.added}</p>
              : change.kind === 'removeCar' ? <p><del>{nameOf(change.carId)}</del> → {copy.removed}</p>
              : <><p>{copy.changed} · {labelFor(change.kind, copy)}: {renderSettingDelta(change.kind, change.from ?? 0, change.to ?? 0)}</p>
                {(change.costs ?? []).map((d) => <p key={d.carId} className="text-sm">{nameOf(d.carId)} · {copy.annualFuelCost}: {renderDelta(d.annualFrom, d.annualTo)} · {copy.totalCost.replace('{years}', String(settings.ownershipYears))}: {renderDelta(d.totalFrom, d.totalTo)}</p>)}</>}
          </div>)}
        </aside> : null}
        {noticeText ? <p role="status" aria-live="polite" className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-base">{noticeText}</p> : null}
        {vehicles.length ? <div className="max-w-full overflow-x-auto overscroll-x-contain rounded-lg border border-border">
          <table className="w-full border-collapse text-start" aria-label={copy.comparisonTitle}>
            <thead><tr><th className="min-w-32 border-b border-border p-3" aria-hidden="true"></th>
              {vehicles.map((car) => <th key={car.id} scope="col" className="min-w-44 border-b border-border p-3 text-start align-top">
                <h3 className="text-base font-semibold">{car.make} {car.model}</h3><p className="text-sm text-muted-foreground">{car.year} · {car.body === 'suv' ? copy.suv : copy.sedan} · {copy.diesel}</p>
                <div className="mt-3 flex flex-wrap gap-2">{car.listingUrl ? <a href={car.listingUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">{copy.viewListing}</a> : null}
                  <button type="button" disabled={!api} onClick={() => api?.dispatch('request_service_records', { carId: car.id, carName: `${car.make} ${car.model}`, statedHistory: car.serviceHistory }, copy.askServiceRecords)} className="rounded-full border border-border bg-background px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50">{copy.askServiceRecords}</button>
                  <button type="button" disabled={!api} onClick={() => api?.dispatch('request_test_drive', { carId: car.id, carName: `${car.make} ${car.model}`, priceEur: car.priceEur }, copy.askTestDrive)} className="rounded-full border border-border bg-background px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50">{copy.askTestDrive}</button>
                </div>
              </th>)}</tr></thead>
            <tbody>
              {vehicles.length ? <>
                <Row label={copy.price}>{vehicles.map((c) => <td key={c.id} className="border-b border-border p-3">{fmtMoney.format(c.priceEur)}</td>)}</Row>
                <Row label={copy.year}>{vehicles.map((c) => <td key={c.id} className="border-b border-border p-3">{c.year}</td>)}</Row>
                <Row label={copy.odometer}>{vehicles.map((c) => <td key={c.id} className="border-b border-border p-3">{fmtNumber.format(c.odometerKm)} km</td>)}</Row>
                <Row label={copy.power}>{vehicles.map((c) => <td key={c.id} className="border-b border-border p-3">{c.powerHp} hp</td>)}</Row>
                <Row label={copy.fuelUse}>{vehicles.map((c) => <td key={c.id} className="border-b border-border p-3">{c.fuelLPer100.toFixed(1)} L/100 km</td>)}</Row>
                <Row label={copy.serviceHistory}>{vehicles.map((c) => <td key={c.id} className="border-b border-border p-3">{serviceText(c)}</td>)}</Row>
                <Row label={copy.owners}>{vehicles.map((c) => <td key={c.id} className="border-b border-border p-3">{ownerText(c)}</td>)}</Row>
                <Row label={copy.annualFuelCost}>{vehicles.map((c) => <td key={c.id} className="border-b border-border p-3 tabular-nums">{fmtMoney.format(costFor(c))}{costFor(c) === lowestAnnual ? <span className="mt-1 block text-sm font-semibold">{copy.lowestAnnualFuelCost}</span> : null}</td>)}</Row>
                <Row label={copy.totalCost.replace('{years}', String(settings.ownershipYears))}>{vehicles.map((c) => <td key={c.id} className="p-3 tabular-nums">{fmtMoney.format(totalFor(c))}{totalFor(c) === lowestTotal ? <span className="mt-1 block text-sm font-semibold">{copy.lowestTotalCost}</span> : null}</td>)}</Row>
              </> : null}
            </tbody>
          </table>
        </div> : null}
        {testDrives.map((carId) => <p key={carId} role="status" className="rounded-lg border border-border bg-muted/40 p-3 text-base">{AUTO_MATCH_TEST_DRIVE_NOTICE}</p>)}
      </section> : null}
    </article>
  );
};

function labelFor(kind: Kind, copy: (typeof AUTO_MATCH_COPY)[AutoMatchLanguage]): string {
  return kind === 'annualKm' ? copy.annualKm : kind === 'fuelPriceEur' ? copy.fuelPrice : copy.ownershipYears;
}

const Row: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
  <tr><th scope="row" className="min-w-32 border-b border-border p-3 text-start font-medium">{label}</th>{children}</tr>
);
