export type AutoMatchBody = 'sedan' | 'suv';
export type AutoMatchServiceHistory = 'full' | 'partial' | 'unknown';
export type AutoMatchKnownOrUnknownNumber = number | 'unknown';

export interface AutoMatchCar {
  id: string;
  make: string;
  /** Short name for chart labels and sentences, e.g. "Mercedes". */
  shortName: string;
  model: string;
  year: number;
  body: AutoMatchBody;
  fuel: 'diesel';
  priceEur: number;
  odometerKm: number;
  powerHp: number;
  fuelLPer100: number;
  serviceHistory: AutoMatchServiceHistory;
  owners: AutoMatchKnownOrUnknownNumber;
  listingUrl: string;
}

export const AUTO_MATCH_DEALERSHIP_NAME = 'Demo Auto Prishtina';
export const AUTO_MATCH_DEMO_LABEL =
  'Independent demo by Gzim Berisha. Sample listings for demonstration only. Not a real dealership.';
export const AUTO_MATCH_LISTINGS_CHECKED = '2026-12-21';
export const AUTO_MATCH_TEST_DRIVE_NOTICE =
  "Demo: in a live version this request would go to the dealership's calendar. No booking has been made.";

export const AUTO_MATCH_LOCALE = 'en-GB';
/** Annual distances the card and the agent can compare. */
export const AUTO_MATCH_KM_MIN = 5000;
export const AUTO_MATCH_KM_MAX = 60000;
export const AUTO_MATCH_KM_STEP = 1000;
export const AUTO_MATCH_YEARS_MIN = 1;
export const AUTO_MATCH_YEARS_MAX = 5;

export function formatAutoMatchListingDate(): string {
  const date = new Date(`${AUTO_MATCH_LISTINGS_CHECKED}T00:00:00.000Z`);
  return new Intl.DateTimeFormat(AUTO_MATCH_LOCALE, {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(date);
}

export const AUTO_MATCH_CATALOG: readonly AutoMatchCar[] = [
  {
    id: 'bmw-520d-2020',
    make: 'BMW',
    shortName: 'BMW',
    model: '520d',
    year: 2020,
    body: 'sedan',
    fuel: 'diesel',
    priceEur: 23500,
    odometerKm: 98000,
    powerHp: 190,
    fuelLPer100: 5.2,
    serviceHistory: 'unknown',
    owners: 'unknown',
    listingUrl: '',
  },
  {
    id: 'audi-a6-2020',
    make: 'Audi',
    shortName: 'Audi',
    model: 'A6 40 TDI',
    year: 2020,
    body: 'sedan',
    fuel: 'diesel',
    priceEur: 22900,
    odometerKm: 112000,
    powerHp: 204,
    fuelLPer100: 5.9,
    serviceHistory: 'full',
    owners: 2,
    listingUrl: '',
  },
  {
    id: 'mercedes-e220d-2020',
    make: 'Mercedes-Benz',
    shortName: 'Mercedes',
    model: 'E 220 d',
    year: 2020,
    body: 'sedan',
    fuel: 'diesel',
    priceEur: 24500,
    odometerKm: 105000,
    powerHp: 194,
    fuelLPer100: 5.3,
    serviceHistory: 'partial',
    owners: 1,
    listingUrl: '',
  },
  {
    id: 'skoda-superb-2021',
    make: 'Skoda',
    shortName: 'Skoda',
    model: 'Superb 2.0 TDI',
    year: 2021,
    body: 'sedan',
    fuel: 'diesel',
    priceEur: 21900,
    odometerKm: 89000,
    powerHp: 150,
    fuelLPer100: 4.9,
    serviceHistory: 'full',
    owners: 1,
    listingUrl: '',
  },
  {
    id: 'vw-passat-2020',
    make: 'Volkswagen',
    shortName: 'Passat',
    model: 'Passat 2.0 TDI',
    year: 2020,
    body: 'sedan',
    fuel: 'diesel',
    priceEur: 19800,
    odometerKm: 121000,
    powerHp: 150,
    fuelLPer100: 5.0,
    serviceHistory: 'unknown',
    owners: 'unknown',
    listingUrl: '',
  },
  {
    id: 'volvo-xc60-2020',
    make: 'Volvo',
    shortName: 'Volvo',
    model: 'XC60 B4 D',
    year: 2020,
    body: 'suv',
    fuel: 'diesel',
    priceEur: 28900,
    odometerKm: 95000,
    powerHp: 197,
    fuelLPer100: 6.1,
    serviceHistory: 'full',
    owners: 1,
    listingUrl: '',
  },
];

export interface AutoMatchCopy {
  listingsChecked: string;
  emptyComparison: string;
  costsLeast: string;
  overtook: string;
  lessThan: string;
  onlyCar: string;
  oneYear: string;
  manyYears: string;
  lowestTotalCost: string;
  breakdown: string;
  footnote: string;
  chartTitle: string;
  chartSubtitle: string;
  distanceLabel: string;
  distanceValue: string;
  you: string;
  typeDistance: string;
  distanceField: string;
  distanceRange: string;
  distanceError: string;
  update: string;
  cancel: string;
  overtakes: string;
  cheapestByDistance: string;
  zoneCheapest: string;
  axisStart: string;
  axisEnd: string;
  fuelPrice: string;
  ownershipYears: string;
  less: string;
  more: string;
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
  diesel: string;
  requestTestDrive: string;
  testDriveShort: string;
  askServiceRecords: string;
  serviceRecordsShort: string;
  askedDemo: string;
  was: string;
  otherCars: string;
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
}

/** All card and fallback wording, English only. Placeholders in braces are filled by code. */
export const AUTO_MATCH_COPY: AutoMatchCopy = {
  listingsChecked: 'Sample listings checked',
  emptyComparison: 'No cars are in this comparison yet. Tell me which cars you would like to compare.',
  costsLeast: 'The {car} costs least at {km} km a year.',
  overtook: 'The {car} overtook the {other} at ~{km} km.',
  lessThan: '{amount} less than the {car} over {years}.',
  onlyCar: 'The {car} at {km} km a year.',
  oneYear: '1 year',
  manyYears: '{n} years',
  lowestTotalCost: 'Lowest total cost',
  breakdown: '{price} + {fuel} fuel × {years}',
  footnote: 'Total cost is price plus fuel. Servicing, insurance, tax and resale value are not included.',
  chartTitle: 'Drag to change your distance',
  chartSubtitle: 'Total cost compared with the {car}',
  distanceLabel: 'Distance a year. Drag along the chart',
  distanceValue: '{km} km a year. {summary}',
  you: 'You, {km}',
  typeDistance: 'You drive {km} km a year. Type a distance',
  distanceField: 'Distance a year',
  distanceRange: '5,000 to 60,000',
  distanceError: 'Use 5,000 to 60,000',
  update: 'Update',
  cancel: 'Cancel',
  overtakes: '{car} overtakes',
  cheapestByDistance: 'Cheapest car by distance',
  zoneCheapest: '{car} cheapest',
  axisStart: '5,000',
  axisEnd: '60,000 km a year',
  fuelPrice: 'Diesel, a litre',
  ownershipYears: 'Years you keep it',
  less: 'Less: {what}',
  more: 'More: {what}',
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
  diesel: 'Diesel',
  requestTestDrive: 'Request a test drive',
  testDriveShort: 'Test drive',
  askServiceRecords: 'Ask for service records',
  serviceRecordsShort: 'Service records',
  askedDemo: 'Asked, demo only',
  was: 'was {rank}',
  otherCars: 'Other cars',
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
};

/** Fills `{name}` placeholders in a copy string. */
export function fillAutoMatchCopy(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
}

export const AUTO_MATCH_RANKS = ['1st', '2nd', '3rd'] as const;

export function getAutoMatchCar(carId: unknown): AutoMatchCar | undefined {
  return typeof carId === 'string' ? AUTO_MATCH_CATALOG.find((car) => car.id === carId) : undefined;
}

export function calculateAnnualFuelCost(
  car: AutoMatchCar,
  annualKm: number,
  fuelPriceEur: number,
): number {
  return Math.round((annualKm * car.fuelLPer100 * fuelPriceEur) / 100);
}

export function calculateTotalCost(
  car: AutoMatchCar,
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
function exactTotal(car: AutoMatchCar, km: number, fuelPriceEur: number, years: number): number {
  return car.priceEur + (km * car.fuelLPer100 * fuelPriceEur / 100) * years;
}

/**
 * Pure and generic: works for any cars, fuel price and ownership period. Used by the card's chart,
 * its cheapest-by-distance strip and headline, by the text fallback and, through the published
 * summary, by the agent's replies.
 */
export function analyseAutoMatchDistance(
  cars: readonly AutoMatchCar[],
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
  cars: readonly AutoMatchCar[],
  annualKm: number,
  fuelPriceEur: number,
  ownershipYears: number,
): { car: AutoMatchCar; annualFuel: number; total: number }[] {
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
}

export function summariseAutoMatch(
  cars: readonly AutoMatchCar[],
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
