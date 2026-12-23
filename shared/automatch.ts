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
  tookLead: string;
  leadsBelow: string;
  leadsAlways: string;
  askDistance: string;
  pullsAhead: string;
  bothCost: string;
  slightlyLess: string;
  keptFor: string;
  guessed: string;
  pick15: string;
  pick40: string;
  notSure: string;
  yourCars: string;
  yourDriving: string;
  lowest: string;
  level: string;
  moreThan: string;
  lessBy: string;
  about: string;
  each: string;
  youDrive: string;
  kmAYear: string;
  playRace: string;
  stopRace: string;
  show: string;
  hide: string;
  tapToSwap: string;
  tapToAdd: string;
  swapIn: string;
  viewShort: string;
  keptForLabel: string;
  withDieselAt: string;
  aLitre: string;
  askRecordsShort: string;
  lessThan: string;
  onlyCar: string;
  oneYear: string;
  manyYears: string;
  lowestTotalCost: string;
  breakdown: string;
  footnote: string;
  officialFigures: string;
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
  onlyPickDistance: string;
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
  tookLead: 'The {car} took the lead at {km} km.',
  leadsBelow: 'The {car} leads below {km} km.',
  leadsAlways: 'The {car} leads at every distance.',
  askDistance: 'How far do you drive in a year?',
  pullsAhead: 'The car that pulls ahead costs you least.',
  bothCost: 'Both cost {amount} at {km} km a year, kept for {years}.',
  slightlyLess: 'The {car} is {amount} less at {km} km a year, kept for {years}.',
  keptFor: '{amount} at {km} km a year, kept for {years}.',
  guessed: 'We started with 15,000 km. Drag to change it.',
  pick15: '15,000 km',
  pick40: '40,000 km',
  notSure: 'Not sure',
  yourCars: 'Your cars',
  yourDriving: 'Your driving',
  lowest: 'Lowest',
  level: 'Level',
  moreThan: '{amount} more',
  lessBy: '{amount} less',
  about: 'About',
  each: '{amount} each',
  youDrive: 'You drive',
  kmAYear: 'km a year',
  playRace: 'Play the race from 5,000 to 60,000 km',
  stopRace: 'Stop the race',
  show: 'Show',
  hide: 'Hide',
  tapToSwap: 'Tap a car to swap it for the {car}.',
  tapToAdd: 'Tap a car to add it.',
  swapIn: 'Swap in the {car}',
  viewShort: 'View',
  keptForLabel: 'Kept for',
  withDieselAt: 'with diesel at',
  aLitre: 'a litre.',
  askRecordsShort: 'Ask for records',
  lessThan: '{amount} less than the {car} at {km} km a year, kept for {years}.',
  onlyCar: 'The {car} at {km} km a year.',
  oneYear: '1 year',
  manyYears: '{n} years',
  lowestTotalCost: 'Lowest total cost',
  breakdown: '{price} + {fuel} fuel × {years}',
  footnote: 'Total cost is price plus fuel. Servicing, insurance, tax and resale value are not included.',
  officialFigures: 'Official NEDC figures; real use is usually higher.',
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
  onlyPickDistance: 'Choose how far you drive to see its total cost.',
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
  criteria: { makes: ['BMW', 'Mercedes-Benz', 'Audi'], fuelType: 'diesel', budgetEur: 19000 },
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

/** Make and short name, for the race lanes: "BMW X1 2016". */
export function autoMatchLaneName(car: AutoMatchCar): string {
  const make = shortMake(car.make);
  return car.shortName.startsWith(make) ? car.shortName : `${make} ${car.shortName}`;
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
  };
}
