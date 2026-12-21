export type AutoMatchBody = 'sedan' | 'suv';
export type AutoMatchServiceHistory = 'full' | 'partial' | 'unknown';
export type AutoMatchKnownOrUnknownNumber = number | 'unknown';

export interface AutoMatchCar {
  id: string;
  make: string;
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
    model: 'A6 40 TDI',
    year: 2020,
    body: 'sedan',
    fuel: 'diesel',
    priceEur: 24900,
    odometerKm: 112000,
    powerHp: 204,
    fuelLPer100: 5.6,
    serviceHistory: 'full',
    owners: 2,
    listingUrl: '',
  },
  {
    id: 'mercedes-e220d-2020',
    make: 'Mercedes-Benz',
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
  sampleData: string;
  comparisonTitle: string;
  settingsTitle: string;
  emptyComparison: string;
  annualKm: string;
  annualKmUnit: string;
  annualKmHelp: string;
  fuelPrice: string;
  fuelPriceUnit: string;
  fuelPriceHelp: string;
  ownershipYears: string;
  ownershipYearsUnit: string;
  ownershipYearsHelp: string;
  price: string;
  year: string;
  odometer: string;
  power: string;
  fuelUse: string;
  serviceHistory: string;
  owners: string;
  annualFuelCost: string;
  totalCost: string;
  lowestAnnualFuelCost: string;
  lowestTotalCost: string;
  askServiceRecords: string;
  askTestDrive: string;
  viewListing: string;
  unknown: string;
  fullHistory: string;
  partialHistory: string;
  sedan: string;
  suv: string;
  diesel: string;
  annualKmError: string;
  fuelPriceError: string;
  ownershipYearsError: string;
  invalidAction: string;
  noMatchingCar: string;
  missingCar: string;
  comparisonFull: string;
  added: string;
  removed: string;
  replaced: string;
  changed: string;
}

export const AUTO_MATCH_COPY: AutoMatchCopy = {
  listingsChecked: 'Sample listings checked',
  sampleData: 'Sample data only; not a live offer.',
  comparisonTitle: 'Your comparison',
  settingsTitle: 'Adjust the estimate',
  emptyComparison: 'No cars are in this comparison yet. Tell me which cars you would like to compare.',
  annualKm: 'Annual distance',
  annualKmUnit: 'km/year',
  annualKmHelp: '0–100,000 km per year',
  fuelPrice: 'Fuel price',
  fuelPriceUnit: '€/L',
  fuelPriceHelp: '€0–€20.00 per litre',
  ownershipYears: 'Ownership period',
  ownershipYearsUnit: 'years',
  ownershipYearsHelp: '1–5 years',
  price: 'Price',
  year: 'Year',
  odometer: 'Odometer',
  power: 'Power',
  fuelUse: 'Fuel use',
  serviceHistory: 'Service history',
  owners: 'Owners',
  annualFuelCost: 'Annual fuel cost',
  totalCost: 'Total cost ({years} years)',
  lowestAnnualFuelCost: 'Lowest annual fuel cost',
  lowestTotalCost: 'Lowest total cost',
  askServiceRecords: 'Ask for service records',
  askTestDrive: 'Ask about a test drive',
  viewListing: 'View listing',
  unknown: 'Unknown',
  fullHistory: 'Full',
  partialHistory: 'Partial',
  sedan: 'Sedan',
  suv: 'SUV',
  diesel: 'Diesel',
  annualKmError: 'Enter a whole number from 0 to 100,000.',
  fuelPriceError: 'Enter a fuel price from €0 to €20.00 per litre.',
  ownershipYearsError: 'Enter a whole number from 1 to 5 years.',
  invalidAction: 'That update is invalid. The comparison was left unchanged.',
  noMatchingCar: 'No car fits the current constraints. The comparison is unchanged; which constraint would you like to relax?',
  missingCar: 'That car is not in the current comparison.',
  comparisonFull: 'The comparison already has three cars. Which one would you like to swap or remove?',
  added: 'Added to the comparison',
  removed: 'Removed from the comparison',
  replaced: 'Changed car',
  changed: 'Updated value',
};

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
