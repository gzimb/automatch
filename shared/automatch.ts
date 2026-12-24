import catalogue from './catalogue.json' with { type: 'json' };

export type AutoMatchBody = 'sedan' | 'suv' | 'hatchback' | 'unknown';
export type AutoMatchServiceHistory = 'full' | 'partial' | 'unknown';
export type AutoMatchKnownOrUnknownNumber = number | 'unknown';

export interface AutoMatchCar {
  id: string;
  make: string;
  /** Short name for chart labels and sentences. Same-model cars carry their year, and mileage if the year is the same too. */
  shortName: string;
  model: string;
  year: number;
  body: AutoMatchBody;
  /** "inferred" when the listing gives no body type and it was filled in from the model. */
  bodySource: 'listing' | 'inferred';
  fuel: 'diesel';
  priceEur: number;
  odometerKm: number;
  powerHp: AutoMatchKnownOrUnknownNumber;
  powerSource: 'listing' | 'manufacturer' | 'unknown';
  /** Official combined figure. A car without one cannot be in the cost comparison. */
  fuelLPer100: AutoMatchKnownOrUnknownNumber;
  fuelLPer100Range: [number, number] | 'unknown';
  fuelCycle: 'NEDC' | 'unknown';
  fuelSource: 'listing' | 'manufacturer' | 'unknown';
  fuelSourceUrl: string;
  fuelNote: string;
  serviceHistory: AutoMatchServiceHistory;
  owners: AutoMatchKnownOrUnknownNumber;
  status: 'In Kosovo' | 'In transit';
  listingUrl: string;
  listingTitle: string;
  dateChecked: string;
}

/** A car with a known fuel figure: the only kind that can be ranked by total cost. */
export type AutoMatchRaceCar = AutoMatchCar & { fuelLPer100: number };

/** What a total cost depends on besides the car. */
export interface AutoMatchCostSettings {
  annualKm: number;
  fuelPriceEur: number;
  ownershipYears: number;
}

/** What the shopper asked for. Unknown wishes are left out. */
export interface AutoMatchCriteria {
  makes?: string[];
  models?: string[];
  fuelType?: string;
  bodyType?: string;
  /** The most the shopper will pay: "up to €20,000" includes a car at exactly that price. */
  budgetEur?: number;
  /** "Under €20,000" does not include a car at exactly that price. */
  underEur?: number;
  minimumPriceEur?: number;
  minimumYear?: number;
}

export const AUTO_MATCH_DEALERSHIP_NAME = 'Best Auto Market, Prizren';
export const AUTO_MATCH_DEMO_LABEL =
  'Independent demo by Gzim Berisha. Not affiliated with Best Auto Market. Listings from their public website on 22 December 2026.';
export const AUTO_MATCH_LISTINGS_CHECKED = '2026-12-22';
export const AUTO_MATCH_TEST_DRIVE_NOTICE =
  "Demo: in a live version this request would go to the dealership's calendar. No booking has been made.";

export const AUTO_MATCH_LOCALE = 'en-GB';
/** Annual distances the card and the agent can compare. */
export const AUTO_MATCH_KM_MIN = 5000;
export const AUTO_MATCH_KM_MAX = 60000;
export const AUTO_MATCH_KM_STEP = 1000;
/** Totals closer than this count as "about the same". */
export const AUTO_MATCH_CLOSE_EUR = 100;
export const AUTO_MATCH_YEARS_MIN = 1;
export const AUTO_MATCH_YEARS_MAX = 5;

export function formatAutoMatchListingDate(): string {
  const date = new Date(`${AUTO_MATCH_LISTINGS_CHECKED}T00:00:00.000Z`);
  return new Intl.DateTimeFormat(AUTO_MATCH_LOCALE, {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(date);
}

/** Real listings, checked on AUTO_MATCH_LISTINGS_CHECKED. Values the listing does not give are "unknown". */
export const AUTO_MATCH_CATALOG = catalogue as unknown as readonly AutoMatchCar[];

export interface AutoMatchCopy {
  listingsChecked: string;
  emptyComparison: string;
  costsLeast: string;
  aboutTheSame: string;
  twinsTheSame: string;
  tookLead: string;
  leadsBelow: string;
  leadsAlways: string;
  keptFor: string;
  yourCars: string;
  yourDriving: string;
  lowest: string;
  level: string;
  moreThan: string;
  moreThanLeader: string;
  lessThanLeader: string;
  about: string;
  each: string;
  youDrive: string;
  kmAYear: string;
  playRace: string;
  stopRace: string;
  show: string;
  hide: string;
  tapToAdd: string;
  swapIn: string;
  viewShort: string;
  footer: string;
  leavesCars: string;
  tapToRemove: string;
  forYears: string;
  withDieselAt: string;
  askRecordsShort: string;
  onlyCar: string;
  oneYear: string;
  manyYears: string;
  lowestTotalCost: string;
  breakdown: string;
  footnote: string;
  whyTheseCars: string;
  germanPremium: string;
  upTo: string;
  atLeast: string;
  priceRange: string;
  nowComparing: string;
  fromYear: string;
  oneMoreMatch: string;
  moreMatches: string;
  fuelUseUnknown: string;
  cannotCompare: string;
  onlyListed: string;
  distanceValue: string;
  distanceField: string;
  distanceError: string;
  overtakes: string;
  cheapestByDistance: string;
  fuelPrice: string;
  ownershipYears: string;
  price: string;
  odometer: string;
  power: string;
  fuelUse: string;
  annualFuelCost: string;
  totalCost: string;
  serviceHistory: string;
  owners: string;
  unknown: string;
  fullHistory: string;
  partialHistory: string;
  sedan: string;
  suv: string;
  hatchback: string;
  diesel: string;
  requestTestDrive: string;
  testDriveShort: string;
  askServiceRecords: string;
  askedDemo: string;
  was: string;
  undo: string;
  changed: string;
  viewListing: string;
  invalidAction: string;
  noMatchingCar: string;
  missingCar: string;
  comparisonFull: string;
  added: string;
  removed: string;
  replaced: string;
  change: string;
  under: string;
  onlyFits: string;
  onlyFitsWiden: string;
  noMatchYet: string;
  comesClosest: string;
  youAskedFor: string;
  overBudget: string;
  atLimit: string;
  welcomeName: string;
  welcomeTitle: string;
  welcomeText: string;
  welcomeStep1: string;
  welcomeStep2: string;
  welcomeStep3: string;
  lookingFor: string;
  lookingForYours: string;
  checkingCars: string;
  carsMatch: string;
  oneCarMatches: string;
}

/** All card and fallback wording, English only. Placeholders in braces are filled by code. */
export const AUTO_MATCH_COPY: AutoMatchCopy = {
  listingsChecked: 'Listings checked',
  emptyComparison: 'No cars are in this comparison yet. Tell me which cars you would like to compare.',
  costsLeast: 'The {car} costs least at {km} km a year.',
  aboutTheSame: 'The {car} and the {other} cost about the same.',
  twinsTheSame: 'The two {car}s cost about the same.',
  tookLead: 'The {car} took the lead at {km} km.',
  leadsBelow: 'The {car} leads below {km} km.',
  leadsAlways: 'The {car} leads at every distance.',
  keptFor: '{amount} at {km} km a year, kept for {years}.',
  yourCars: 'Your cars',
  yourDriving: 'Your driving',
  lowest: 'Lowest',
  level: 'Level',
  moreThan: '{amount} more',
  moreThanLeader: '+{amount}',
  lessThanLeader: '−{amount}',
  about: 'About',
  each: '{amount} each',
  youDrive: 'You drive',
  kmAYear: 'km a year,',
  playRace: 'Play the race from 5,000 to 60,000 km',
  stopRace: 'Stop the race',
  show: 'Show',
  hide: 'Hide',
  tapToAdd: 'Tap a car to add it.',
  swapIn: 'Swap in the {car}',
  viewShort: 'View',
  footer: '{n} cars from {dealer}, checked {date}. Unofficial demo, not affiliated with the dealer.',
  leavesCars: '{wish}, {n} cars',
  tapToRemove: '{wish}, tap to remove',
  forYears: 'for',
  withDieselAt: 'with diesel at',
  askRecordsShort: 'Ask for records',
  onlyCar: 'The {car} at {km} km a year.',
  oneYear: '1 year',
  manyYears: '{n} years',
  lowestTotalCost: 'Lowest total cost',
  breakdown: '{price} + {fuel} fuel × {years}',
  footnote: 'Total = price + fuel. Service, insurance and tax are not included. Real fuel use is usually higher.',
  whyTheseCars: 'Why these cars: {criteria}.',
  germanPremium: 'German premium ({makes})',
  upTo: 'up to {amount}',
  atLeast: '{amount} or more',
  priceRange: '{from} to {to}',
  nowComparing: 'Now comparing: {cars}.',
  fromYear: 'from {year}',
  oneMoreMatch: '1 more car matches',
  moreMatches: '{n} more cars match',
  fuelUseUnknown: 'Fuel use unknown',
  onlyListed: 'These cars have no official fuel figure, so their total cost cannot be compared.',
  cannotCompare: 'That car has no official fuel figure, so its total cost cannot be compared.',
  distanceValue: '{km} km a year. {summary}',
  distanceField: 'Distance a year',
  distanceError: 'Use 5,000 to 60,000 km.',
  overtakes: '{car} overtakes',
  cheapestByDistance: 'Cheapest car by distance',
  fuelPrice: 'Diesel, a litre',
  ownershipYears: 'Years you keep it',
  price: 'Price',
  odometer: 'Mileage',
  power: 'Power',
  fuelUse: 'Fuel use',
  annualFuelCost: 'Fuel per year',
  totalCost: 'Total cost ({years})',
  serviceHistory: 'Service history',
  owners: 'Owners',
  unknown: 'Unknown',
  fullHistory: 'Full',
  partialHistory: 'Partial',
  sedan: 'Sedan',
  suv: 'SUV',
  hatchback: 'Hatchback',
  diesel: 'Diesel',
  requestTestDrive: 'Request a test drive',
  testDriveShort: 'Test drive',
  askServiceRecords: 'Ask for service records',
  askedDemo: 'Asked, demo only',
  was: 'was {rank}',
  undo: 'Undo',
  changed: 'Updated value',
  viewListing: 'View listing',
  invalidAction: 'That update is invalid. The comparison was left unchanged.',
  noMatchingCar: 'No car fits the current constraints. The comparison is unchanged; which constraint would you like to relax?',
  missingCar: 'That car is not in the current comparison.',
  comparisonFull: 'The comparison already has three cars. Which one would you like to swap or remove?',
  added: '{car} added to the comparison.',
  removed: '{car} removed from the comparison.',
  replaced: '{to} replaced the {from}.',
  change: 'Change',
  under: 'under {amount}',
  onlyFits: 'Only this car fits.',
  onlyFitsWiden: 'Only this car fits. Widen budget or year?',
  noMatchYet: 'No cars match yet.',
  comesClosest: 'Nothing fits those wishes. The {car} comes closest.',
  youAskedFor: 'You asked for: {criteria}.',
  overBudget: '{amount} over budget.',
  atLimit: 'Exactly your limit, not under it.',
  welcomeName: 'AutoMatch',
  welcomeTitle: 'Race used cars on what they really cost.',
  welcomeText: '{n} used cars from a dealer in Prizren, compared by price plus fuel.',
  welcomeStep1: 'Say what you want.',
  welcomeStep2: 'I pick up to three.',
  welcomeStep3: 'They race on total cost, at the distance you drive.',
  lookingFor: 'Looking for {wishes}.',
  lookingForYours: 'Looking for your cars.',
  checkingCars: 'Checking {n} cars.',
  carsMatch: '{found} of {n} cars match.',
  oneCarMatches: '1 of {n} cars matches.',
};

/** The two lines on each road sign of the welcome scene. */
export const AUTO_MATCH_WELCOME_SIGNS = [['Say what', 'you want'], ['I pick up', 'to three'], ['They race', 'on cost']] as const;

export interface AutoMatchExample {
  /** The chip's text, sent to the agent as the visitor's message. */
  label: string;
  /** The same wishes in "Looking for ...", and as filters for the count and plates shown while the agent works. */
  wishes: string;
  criteria: AutoMatchCriteria;
}

export const AUTO_MATCH_EXAMPLES: readonly AutoMatchExample[] = [
  { label: 'German premium under €19,000', wishes: 'German premium, under €19,000', criteria: { makes: ['BMW', 'Mercedes-Benz', 'Audi'], underEur: 19000 } },
  { label: 'SUV under €20,000', wishes: 'SUVs, under €20,000', criteria: { bodyType: 'suv', underEur: 20000 } },
  { label: 'Volkswagen', wishes: 'Volkswagen', criteria: { makes: ['Volkswagen'] } },
];

/** Fills `{name}` placeholders in a copy string. */
export function fillAutoMatchCopy(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
}

/** The one line under the card. */
export function autoMatchFooter(): string {
  return fillAutoMatchCopy(AUTO_MATCH_COPY.footer, {
    n: AUTO_MATCH_CATALOG.length, dealer: AUTO_MATCH_DEALERSHIP_NAME.split(',')[0], date: formatAutoMatchListingDate(),
  });
}

export const AUTO_MATCH_RANKS = ['1st', '2nd', '3rd'] as const;

export function getAutoMatchCar(carId: unknown): AutoMatchCar | undefined {
  return typeof carId === 'string' ? AUTO_MATCH_CATALOG.find((car) => car.id === carId) : undefined;
}

export function canRaceAutoMatch(car: AutoMatchCar | undefined): car is AutoMatchRaceCar {
  return typeof car?.fuelLPer100 === 'number';
}

/** A car that can be in the cost comparison, or undefined. */
export function getAutoMatchRaceCar(carId: unknown): AutoMatchRaceCar | undefined {
  const car = getAutoMatchCar(carId);
  return canRaceAutoMatch(car) ? car : undefined;
}

/** Full name with year, plus mileage when another listing is the same model and year. */
export function autoMatchCarName(car: AutoMatchCar): string {
  const twin = AUTO_MATCH_CATALOG.some((other) => other.id !== car.id && other.make === car.make && other.model === car.model && other.year === car.year);
  return `${car.make} ${car.model} ${car.year}${twin ? `, ${car.odometerKm.toLocaleString(AUTO_MATCH_LOCALE)} km` : ''}`;
}

/** The profile the demo opens with, and the comparison it gives. */
export const AUTO_MATCH_DEFAULT_SHOPPER = {
  criteria: { makes: ['BMW', 'Mercedes-Benz', 'Audi'], fuelType: 'diesel', underEur: 19000 },
  carIds: ['bmw-x1-20d-2016', 'mercedes-c220d-2017', 'mercedes-c220d-2018'],
  annualKm: 15000,
  fuelPriceEur: 1.5,
  ownershipYears: 3,
};

/** Letters and digits only, so "T-Roc", "t roc" and "Coupé" compare simply. */
const plainKey = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Keeps only well-formed wishes, so the rest of the code can trust them. */
export function readAutoMatchCriteria(value: unknown): AutoMatchCriteria {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const v = value as Record<string, unknown>;
  const text = (x: unknown) => typeof x === 'string' && x.trim() && !['any', 'unknown'].includes(x.trim().toLowerCase()) ? x.trim().toLowerCase() : undefined;
  const makes = Array.isArray(v.makes) ? v.makes.filter((m): m is string => typeof m === 'string' && m.trim() !== '') : [];
  const models = Array.isArray(v.models) ? v.models.filter((m): m is string => typeof m === 'string' && plainKey(m) !== '') : [];
  return {
    ...(makes.length ? { makes } : {}),
    ...(models.length ? { models } : {}),
    ...(text(v.fuelType) ? { fuelType: text(v.fuelType) } : {}),
    ...(text(v.bodyType) ? { bodyType: text(v.bodyType) } : {}),
    ...(typeof v.budgetEur === 'number' ? { budgetEur: v.budgetEur } : {}),
    ...(typeof v.underEur === 'number' ? { underEur: v.underEur } : {}),
    ...(typeof v.minimumPriceEur === 'number' && v.minimumPriceEur > 0 ? { minimumPriceEur: v.minimumPriceEur } : {}),
    ...(typeof v.minimumYear === 'number' ? { minimumYear: v.minimumYear } : {}),
  };
}

const makeKey = (make: string) => {
  const key = plainKey(make);
  return ['mercedes', 'mercedesbenz', 'merc', 'benz'].includes(key) ? 'mercedes-benz' : key === 'vw' ? 'volkswagen' : key;
};
/** "Tiguan", "VW Tiguan", "C-Class" and "3 Series" all find their cars. */
function matchesModel(car: AutoMatchCar, wanted: string): boolean {
  const key = plainKey(wanted).replace(/^(volkswagen|vw|bmw|audi|volvo|mercedesbenz|mercedes)(?=.)/, '');
  const names = [plainKey(car.model), plainKey(car.shortName)];
  const family = /^([a-z])class$/.exec(key)?.[1] ?? /^(\d)series$/.exec(key)?.[1] ?? /^series(\d)$/.exec(key)?.[1];
  return names.some((name) => family ? name.startsWith(family) && /^.\d{2}/.test(name) : name.startsWith(key));
}
const shortMake = (make: string) => makeKey(make) === 'mercedes-benz' ? 'Mercedes' : make;

/** Make, model and year, for the race lanes: "BMW X1 2016". */
export function autoMatchLaneName(car: AutoMatchCar): string {
  return `${shortMake(car.make)} ${autoMatchModelName(car)} ${car.year}`;
}

/** Model only: "Golf", "C 220 d". */
export function autoMatchModelName(car: AutoMatchCar): string {
  return car.shortName.split(',')[0].replace(' 4MATIC', '').replace(` ${car.year}`, '');
}

/** The shortest name that is still clear in this race: the year is added only when the same model races with another year. */
export function autoMatchRaceName(car: AutoMatchCar, cars: readonly AutoMatchCar[]): string {
  const model = autoMatchModelName(car);
  return cars.some((other) => autoMatchModelName(other) === model && other.year !== car.year) ? `${model} ${car.year}` : model;
}

export function matchesAutoMatchCriteria(car: AutoMatchCar, c: AutoMatchCriteria): boolean {
  return !(c.makes && !c.makes.some((make) => makeKey(make) === makeKey(car.make))) &&
    !(c.models && !c.models.some((model) => matchesModel(car, model))) &&
    !(c.fuelType && c.fuelType !== car.fuel) &&
    !(c.bodyType && c.bodyType !== car.body) &&
    !(c.budgetEur !== undefined && car.priceEur > c.budgetEur) &&
    !(c.underEur !== undefined && car.priceEur >= c.underEur) &&
    !(c.minimumPriceEur !== undefined && car.priceEur < c.minimumPriceEur) &&
    !(c.minimumYear !== undefined && car.year < c.minimumYear);
}

/**
 * The cars a new search puts in the comparison: up to three that fit and can be compared by cost,
 * lowest total cost first, then lowest price, then lowest mileage. The card and the server share this, so they always agree.
 */
export function pickAutoMatchCars(criteria: AutoMatchCriteria, settings: AutoMatchCostSettings = AUTO_MATCH_DEFAULT_SHOPPER): AutoMatchRaceCar[] {
  const total = (car: AutoMatchRaceCar) => calculateTotalCost(car, settings.annualKm, settings.fuelPriceEur, settings.ownershipYears);
  return AUTO_MATCH_CATALOG.filter(canRaceAutoMatch).filter((car) => matchesAutoMatchCriteria(car, criteria))
    .sort((a, b) => total(a) - total(b) || a.priceEur - b.priceEur || a.odometerKm - b.odometerKm).slice(0, 3);
}

/** When nothing fits only because of the price limit: the cheapest car that meets every other wish. */
export function closestAutoMatchCar(criteria: AutoMatchCriteria): { car: AutoMatchCar; overEur: number } | null {
  const { budgetEur, underEur, ...others } = criteria;
  const limit = Math.min(budgetEur ?? Infinity, underEur ?? Infinity);
  if (limit === Infinity || matchingAutoMatchCars(criteria).length) return null;
  const [car] = matchingAutoMatchCars(others).sort((a, b) => a.priceEur - b.priceEur || a.odometerKm - b.odometerKm);
  return car ? { car, overEur: car.priceEur - limit } : null;
}

/** Every catalogue car that fits, also those without a fuel figure. */
export function matchingAutoMatchCars(criteria: AutoMatchCriteria): AutoMatchCar[] {
  return AUTO_MATCH_CATALOG.filter((car) => matchesAutoMatchCriteria(car, criteria));
}

/** Matching cars that are not in the comparison, comparable ones first, then by price. Empty without any wish. */
export function moreAutoMatchCars(criteria: AutoMatchCriteria, shownIds: readonly string[]): AutoMatchCar[] {
  if (!Object.keys(criteria).length) return [];
  return AUTO_MATCH_CATALOG.filter((car) => !shownIds.includes(car.id) && matchesAutoMatchCriteria(car, criteria))
    .sort((a, b) => Number(canRaceAutoMatch(b)) - Number(canRaceAutoMatch(a)) || a.priceEur - b.priceEur);
}

/** The shopper's wishes in words: "SUV, under €20,000". */
export function describeAutoMatchCriteria(criteria: AutoMatchCriteria): string {
  const copy = AUTO_MATCH_COPY;
  const parts: string[] = [];
  if (criteria.makes) {
    const names = criteria.makes.map(shortMake).join(', ');
    const premium = [...new Set(criteria.makes.map(makeKey))].sort().join() === 'audi,bmw,mercedes-benz';
    parts.push(premium ? fillAutoMatchCopy(copy.germanPremium, { makes: names }) : names);
  }
  if (criteria.models) parts.push(criteria.models.join(', '));
  if (criteria.bodyType) parts.push(criteria.bodyType === 'suv' ? copy.suv : criteria.bodyType);
  if (criteria.fuelType) parts.push(criteria.fuelType);
  if (criteria.minimumYear !== undefined) parts.push(fillAutoMatchCopy(copy.fromYear, { year: criteria.minimumYear }));
  const eur = (amount: number) => `€${amount.toLocaleString(AUTO_MATCH_LOCALE)}`;
  const { minimumPriceEur: low, budgetEur: high, underEur: under } = criteria;
  if (low !== undefined && high !== undefined) parts.push(fillAutoMatchCopy(copy.priceRange, { from: eur(low), to: eur(high) }));
  else if (low !== undefined) parts.push(fillAutoMatchCopy(copy.atLeast, { amount: eur(low) }));
  else if (high !== undefined) parts.push(fillAutoMatchCopy(copy.upTo, { amount: eur(high) }));
  if (under !== undefined) parts.push(fillAutoMatchCopy(copy.under, { amount: eur(under) }));
  return parts.join(', ');
}

/** "Why these cars", or nothing when there are no wishes or a shown car does not meet them. */
export function whyTheseAutoMatchCars(criteria: AutoMatchCriteria, cars: readonly AutoMatchCar[]): string {
  if (!Object.keys(criteria).length || !cars.length || !cars.every((car) => matchesAutoMatchCriteria(car, criteria))) return '';
  return fillAutoMatchCopy(AUTO_MATCH_COPY.whyTheseCars, { criteria: describeAutoMatchCriteria(criteria) });
}

/** The follow-up buttons a shopper has tapped, with the value of each. */
export interface AutoMatchAsked { budget?: number; body?: AutoMatchBody; year?: number }
export type AutoMatchFollowUpKey = keyof AutoMatchAsked;
export interface AutoMatchFollowUp {
  key: AutoMatchFollowUpKey;
  value: number | string;
  label: string;
  /** How many cars it leaves, also those without a fuel figure. */
  count: number;
  /** Tapped already: another tap takes it back. */
  on: boolean;
}
const FOLLOW_UPS: { key: AutoMatchFollowUpKey; values: (number | AutoMatchBody)[] }[] = [
  { key: 'budget', values: [16000, 18000, 20000, 22000, 25000, 30000] },
  { key: 'body', values: ['suv', 'sedan', 'hatchback'] },
  { key: 'year', values: [2021, 2020, 2019, 2018, 2017] },
];

/** The same wishes with one follow-up added, or taken back with no value. */
export function withAutoMatchFollowUp(criteria: AutoMatchCriteria, key: AutoMatchFollowUpKey, value?: number | string): AutoMatchCriteria {
  const { budgetEur, underEur, bodyType, minimumYear, ...rest } = criteria;
  const budget = { ...(budgetEur !== undefined ? { budgetEur } : {}), ...(underEur !== undefined ? { underEur } : {}) };
  const body = bodyType !== undefined ? { bodyType } : {};
  const year = minimumYear !== undefined ? { minimumYear } : {};
  if (key === 'budget') return { ...rest, ...body, ...year, ...(value !== undefined ? { underEur: Number(value) } : {}) };
  if (key === 'body') return { ...rest, ...budget, ...year, ...(value !== undefined ? { bodyType: String(value) } : {}) };
  return { ...rest, ...budget, ...body, ...(value !== undefined ? { minimumYear: Number(value) } : {}) };
}

/**
 * Follow-up questions as buttons: budget, body type and year, when not asked for yet. Each one narrows the
 * search and still leaves at least two cars that can race.
 */
export function autoMatchFollowUps(criteria: AutoMatchCriteria, asked: AutoMatchAsked = {}): AutoMatchFollowUp[] {
  const copy = AUTO_MATCH_COPY;
  const all = matchingAutoMatchCars(criteria).length;
  const given: Record<AutoMatchFollowUpKey, boolean> = {
    budget: criteria.budgetEur !== undefined || criteria.underEur !== undefined || criteria.minimumPriceEur !== undefined,
    body: criteria.bodyType !== undefined,
    year: criteria.minimumYear !== undefined,
  };
  const label = (key: AutoMatchFollowUpKey, value: number | string) => key === 'budget' ? `Under €${Number(value).toLocaleString(AUTO_MATCH_LOCALE)}`
    : key === 'year' ? `${value} or newer` : value === 'suv' ? copy.suv : value === 'sedan' ? copy.sedan : copy.hatchback;
  return FOLLOW_UPS.flatMap(({ key, values }): AutoMatchFollowUp[] => {
    const tapped = asked[key];
    if (tapped !== undefined) return [{ key, value: tapped, label: label(key, tapped), count: all, on: true }];
    if (given[key] || all <= 3) return [];
    const options = values.map((value) => ({ value, left: matchingAutoMatchCars(withAutoMatchFollowUp(criteria, key, value)) }))
      .filter(({ left }) => left.length < all && left.filter(canRaceAutoMatch).length > 1);
    // Budget and year: the step that comes closest to halving the list.
    const off = (n: number) => Math.abs(n - all / 2);
    if (key !== 'body') options.sort((a, b) => off(a.left.length) - off(b.left.length) || b.left.length - a.left.length);
    const [best] = options;
    return best ? [{ key, value: best.value, label: label(key, best.value), count: best.left.length, on: false }] : [];
  });
}

export function calculateAnnualFuelCost(
  car: AutoMatchRaceCar,
  annualKm: number,
  fuelPriceEur: number,
): number {
  return Math.round((annualKm * car.fuelLPer100 * fuelPriceEur) / 100);
}

export function calculateTotalCost(
  car: AutoMatchRaceCar,
  annualKm: number,
  fuelPriceEur: number,
  ownershipYears: number,
): number {
  return car.priceEur + calculateAnnualFuelCost(car, annualKm, fuelPriceEur) * ownershipYears;
}

export function clampAutoMatchKm(km: number): number {
  return Math.min(AUTO_MATCH_KM_MAX, Math.max(AUTO_MATCH_KM_MIN, Math.round(km)));
}

/** A distance where a more fuel-efficient car stops costing more than a cheaper-to-buy one. */
export interface AutoMatchCrossover {
  /** The car that costs less above `km`. */
  overtakerId: string;
  /** The car that costs less below `km`. */
  overtakenId: string;
  /** Exact distance a year at which both totals are equal. */
  km: number;
}

/** A stretch of annual distance where one car has the lowest total cost. */
export interface AutoMatchZone {
  carId: string;
  fromKm: number;
  toKm: number;
}

export interface AutoMatchDistanceAnalysis {
  /** Every pairwise crossover inside the range, by distance. */
  crossovers: AutoMatchCrossover[];
  /** The cheapest car across the range, left to right, with no gaps. */
  zones: AutoMatchZone[];
}

/** Total cost before the annual fuel cost is rounded, so lines stay straight between distances. */
function exactTotal(car: AutoMatchRaceCar, km: number, fuelPriceEur: number, years: number): number {
  return car.priceEur + (km * car.fuelLPer100 * fuelPriceEur / 100) * years;
}

/**
 * Pure and generic: works for any cars, fuel price and ownership period. Used by the card's chart,
 * its cheapest-by-distance strip and headline, by the text fallback and, through the published
 * summary, by the agent's replies.
 */
export function analyseAutoMatchDistance(
  cars: readonly AutoMatchRaceCar[],
  fuelPriceEur: number,
  ownershipYears: number,
  minKm = AUTO_MATCH_KM_MIN,
  maxKm = AUTO_MATCH_KM_MAX,
): AutoMatchDistanceAnalysis {
  const crossovers: AutoMatchCrossover[] = [];
  const perKm = fuelPriceEur * ownershipYears / 100;
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const [a, b] = [cars[i], cars[j]];
      if (a.fuelLPer100 === b.fuelLPer100 || perKm <= 0) continue;
      // The thirstier car must be the cheaper one to buy, or one car is cheaper at every distance.
      const [thirsty, frugal] = a.fuelLPer100 > b.fuelLPer100 ? [a, b] : [b, a];
      if (frugal.priceEur <= thirsty.priceEur) continue;
      const km = (frugal.priceEur - thirsty.priceEur) / ((thirsty.fuelLPer100 - frugal.fuelLPer100) * perKm);
      if (km > minKm && km < maxKm) crossovers.push({ overtakerId: frugal.id, overtakenId: thirsty.id, km });
    }
  }
  crossovers.sort((x, y) => x.km - y.km);

  const zones: AutoMatchZone[] = [];
  if (cars.length) {
    const edges = [minKm, ...crossovers.map((c) => c.km), maxKm];
    const cheapestAt = (km: number) => [...cars].sort((x, y) =>
      exactTotal(x, km, fuelPriceEur, ownershipYears) - exactTotal(y, km, fuelPriceEur, ownershipYears) || x.priceEur - y.priceEur)[0];
    for (let e = 0; e < edges.length - 1; e++) {
      if (edges[e + 1] <= edges[e]) continue;
      const carId = cheapestAt((edges[e] + edges[e + 1]) / 2).id;
      const last = zones[zones.length - 1];
      if (last && last.carId === carId) last.toKm = edges[e + 1];
      else zones.push({ carId, fromKm: edges[e], toKm: edges[e + 1] });
    }
  }
  return { crossovers, zones };
}

/** The cheapest car at a distance, by the same rounded totals the card shows. */
export function rankAutoMatchCars(
  cars: readonly AutoMatchRaceCar[],
  annualKm: number,
  fuelPriceEur: number,
  ownershipYears: number,
): { car: AutoMatchRaceCar; annualFuel: number; total: number }[] {
  return cars
    .map((car) => ({ car, annualFuel: calculateAnnualFuelCost(car, annualKm, fuelPriceEur), total: calculateTotalCost(car, annualKm, fuelPriceEur, ownershipYears) }))
    .sort((x, y) => x.total - y.total || x.car.priceEur - y.car.priceEur);
}

/** A piece of the advice sentence. The key facts are bold. */
export interface AutoMatchAdvicePart { text: string; bold: boolean }

/** Up to this much more in total is a small price for a clearly less used car. */
const ADVICE_DEAL_EUR = 1000;
const ADVICE_FEWER_KM = 20000;
const ADVICE_TIE_KM = 10000;
const ADVICE_WORN_KM = 150000;

/**
 * One sentence of advice about a race, only when the numbers prove it. Takes the ranking from
 * `rankAutoMatchCars`. The card shows it under the headline and the agent's reply to a search is the same sentence.
 */
export function advise(ranking: readonly { car: AutoMatchRaceCar; total: number }[]): AutoMatchAdvicePart[] {
  const [top, next] = ranking;
  if (!top || !next) return [];
  const cars = ranking.map((r) => r.car);
  const text = (value: string): AutoMatchAdvicePart => ({ text: value, bold: false });
  const bold = (value: string): AutoMatchAdvicePart => ({ text: value, bold: true });
  const eur = (amount: number) => `€${Math.round(amount).toLocaleString(AUTO_MATCH_LOCALE)}`;
  const km = (distance: number) => `${roundAutoMatchKm(distance).toLocaleString(AUTO_MATCH_LOCALE)} km`;
  const name = (car: AutoMatchCar) => autoMatchRaceName(car, cars);
  const call = (car: AutoMatchCar) => name(car) === name(top.car) ? `the other ${name(car)}`
    : cars.filter((other) => name(other) === name(car)).length > 1 ? 'the next car' : `the ${name(car)}`;
  const gap = next.total - top.total;

  // The same money: which one is less used?
  if (gap < AUTO_MATCH_CLOSE_EUR) {
    const [less, more] = top.car.odometerKm <= next.car.odometerKm ? [top.car, next.car] : [next.car, top.car];
    const fewer = more.odometerKm - less.odometerKm;
    if (fewer < ADVICE_TIE_KM) return [text('Choose the one with the better service records.')];
    return [text(`${name(less) === name(more) ? 'One of them' : `The ${name(less)}`} has `), bold(`${km(fewer)} less`), text(less.year > more.year ? ' on it and is newer.' : ' on it.')];
  }
  // A little more money for a clearly less used car: the most distance saved for each euro.
  const [deal] = ranking.slice(1)
    .map((r) => ({ car: r.car, extra: r.total - top.total, fewer: top.car.odometerKm - r.car.odometerKm, newer: r.car.year - top.car.year }))
    .filter((d) => d.extra <= ADVICE_DEAL_EUR && d.fewer >= ADVICE_FEWER_KM)
    .sort((a, b) => b.fewer / b.extra - a.fewer / a.extra);
  if (deal) {
    const years = deal.newer === 1 ? '1 year' : `${deal.newer} years`;
    return [text('For '), bold(`${eur(deal.extra)} more`), text(`, ${call(deal.car)}${deal.newer > 0 ? ` is ${years} newer, with ` : ' has '}`), bold(`${km(deal.fewer)} less`), text(' on it.')];
  }
  const fewer = next.car.odometerKm - top.car.odometerKm;
  if (fewer >= ADVICE_FEWER_KM) return [bold(`${eur(gap)} less`), text(` than ${call(next.car)}, with `), bold(`${km(fewer)} less`), text(' on it.')];
  if (top.car.odometerKm >= ADVICE_WORN_KM) return [text('It has '), bold(km(top.car.odometerKm)), text(' on it, so ask for the service records first.')];
  return [bold(`${eur(gap)} less`), text(` than ${call(next.car)}.`)];
}

/** The advice as plain text, for the agent's reply. */
export function adviceText(ranking: readonly { car: AutoMatchRaceCar; total: number }[]): string {
  return advise(ranking).map((part) => part.text).join('');
}

/** Crossover distances are quoted to the nearest 1,000 km, as "~19,000 km". */
export function roundAutoMatchKm(km: number): number {
  return Math.round(km / 1000) * 1000;
}

/** Compact facts the card publishes for the agent, so its replies use the same numbers as the UI. */
export interface AutoMatchSummary {
  cheapestCarId: string;
  ranking: { carId: string; annualFuelEur: number; totalEur: number }[];
  crossovers: { overtakerId: string; overtakenId: string; approxKm: number }[];
  cheapestByDistance: { carId: string; fromKm: number; toKm: number }[];
  /** The sentence under the headline, or empty with fewer than two cars. */
  advice: string;
  /** The wishes the card shows now, with any follow-up buttons the shopper tapped. */
  criteria?: AutoMatchCriteria;
  /** Only when no car fits: the car the card shows as a ghost, which is over the price limit. */
  closestMatch?: { carId: string; priceEur: number; overBudgetEur: number };
}

export function summariseAutoMatch(
  cars: readonly AutoMatchRaceCar[],
  annualKm: number,
  fuelPriceEur: number,
  ownershipYears: number,
): AutoMatchSummary {
  const ranking = rankAutoMatchCars(cars, annualKm, fuelPriceEur, ownershipYears);
  const { crossovers, zones } = analyseAutoMatchDistance(cars, fuelPriceEur, ownershipYears);
  return {
    cheapestCarId: ranking[0]?.car.id ?? '',
    ranking: ranking.map((r) => ({ carId: r.car.id, annualFuelEur: r.annualFuel, totalEur: r.total })),
    crossovers: crossovers.map((c) => ({ overtakerId: c.overtakerId, overtakenId: c.overtakenId, approxKm: roundAutoMatchKm(c.km) })),
    cheapestByDistance: zones.map((z) => ({ carId: z.carId, fromKm: roundAutoMatchKm(z.fromKm), toKm: roundAutoMatchKm(z.toKm) })),
    advice: adviceText(ranking),
  };
}
