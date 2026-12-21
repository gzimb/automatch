import type { ComponentContract, PropSpec } from '../../vendor/agentplace-a2ui/contract-schema.ts';
import type { A2uiComponentNode } from '../../vendor/agentplace-a2ui/types.ts';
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
  type AutoMatchLanguage,
} from '../../../shared/automatch.ts';

const languageLocales: Record<AutoMatchLanguage, string> = {
  en: 'en-GB',
  sq: 'sq-AL',
  sr: 'sr-Latn-RS',
};
const catalogIds = new Set(AUTO_MATCH_CATALOG.map((car) => car.id));
const actionKeys: Record<string, string[]> = {
  setAnnualKm: ['type', 'km'],
  setFuelPrice: ['type', 'eur'],
  setOwnershipYears: ['type', 'years'],
  replaceCar: ['type', 'slot', 'carId'],
  addCar: ['type', 'carId'],
  removeCar: ['type', 'carId'],
  requestTestDrive: ['type', 'carId'],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function buildNode(props: Record<string, unknown>): A2uiComponentNode {
  return {
    id: 'root',
    component: 'AutoMatch',
    ...(typeof props.headline === 'string' ? { headline: props.headline } : {}),
    ...(typeof props.message === 'string' ? { message: props.message } : {}),
    ...(props.language === 'sq' || props.language === 'en' || props.language === 'sr'
      ? { language: props.language }
      : {}),
    ...(props.mode === 'arrival' || props.mode === 'comparison' ? { mode: props.mode } : {}),
    ...(Array.isArray(props.carIds) ? { carIds: props.carIds } : {}),
    ...(typeof props.annualKm === 'number' ? { annualKm: props.annualKm } : {}),
    ...(typeof props.fuelPriceEur === 'number' ? { fuelPriceEur: props.fuelPriceEur } : {}),
    ...(typeof props.ownershipYears === 'number' ? { ownershipYears: props.ownershipYears } : {}),
    ...(isRecord(props.criteria) ? { criteria: props.criteria } : {}),
    ...(Array.isArray(props.actions) && validateActions(props.actions).length === 0
      ? { actions: props.actions }
      : {}),
  };
}

function validateActions(value: unknown[]): string[] {
  const problems: string[] = [];
  if (value.length > 10) return ['Send no more than ten operations in one update.'];

  value.forEach((action, index) => {
    const prefix = `Action ${index + 1}`;
    if (!isRecord(action) || typeof action.type !== 'string' || !actionKeys[action.type]) {
      problems.push(`${prefix} must use one of the supported operation types.`);
      return;
    }
    const keys = Object.keys(action);
    if (keys.some((key) => !actionKeys[action.type as string].includes(key))) {
      problems.push(`${prefix} contains an unsupported field.`);
      return;
    }

    switch (action.type) {
      case 'setAnnualKm':
        if (
          typeof action.km !== 'number' ||
          !Number.isInteger(action.km) ||
          action.km < 0 ||
          action.km > 100000
        ) {
          problems.push(`${prefix} km must be a whole number from 0 to 100000.`);
        }
        break;
      case 'setFuelPrice':
        if (
          typeof action.eur !== 'number' ||
          !Number.isFinite(action.eur) ||
          action.eur < 0 ||
          action.eur > 20 ||
          Math.abs(action.eur * 100 - Math.round(action.eur * 100)) > 1e-8
        ) {
          problems.push(`${prefix} eur must be from 0 to 20 with at most two decimal places.`);
        }
        break;
      case 'setOwnershipYears':
        if (
          typeof action.years !== 'number' ||
          !Number.isInteger(action.years) ||
          action.years < 1 ||
          action.years > 5
        ) {
          problems.push(`${prefix} years must be a whole number from 1 to 5.`);
        }
        break;
      case 'replaceCar':
        if (
          typeof action.slot !== 'number' ||
          !Number.isInteger(action.slot) ||
          action.slot < 0 ||
          action.slot > 2 ||
          typeof action.carId !== 'string' ||
          !catalogIds.has(action.carId)
        ) {
          problems.push(`${prefix} needs a valid slot and a car from the supplied catalogue.`);
        }
        break;
      case 'addCar':
      case 'removeCar':
      case 'requestTestDrive':
        if (typeof action.carId !== 'string' || !catalogIds.has(action.carId)) {
          problems.push(`${prefix} carId must identify a car from the supplied catalogue.`);
        }
        break;
    }
  });

  return problems;
}

function validateProps(props: Record<string, unknown>): string[] {
  const problems: string[] = [];
  if (typeof props.message !== 'string' || props.message.trim().length === 0) {
    problems.push('AutoMatch needs a readable response message.');
  }
  if (props.language !== 'sq' && props.language !== 'en' && props.language !== 'sr') {
    problems.push('Choose the shopper’s language: sq, en, or sr.');
  }
  if (props.mode !== 'arrival' && props.mode !== 'comparison') {
    problems.push('Choose arrival or comparison mode.');
  }
  if (
    !Array.isArray(props.carIds) ||
    props.carIds.length > 3 ||
    props.carIds.some((id) => typeof id !== 'string' || !catalogIds.has(id)) ||
    new Set(props.carIds).size !== props.carIds.length
  ) {
    problems.push('carIds must contain at most three unique ids from the supplied catalogue.');
  }
  if (
    typeof props.annualKm !== 'number' ||
    !Number.isInteger(props.annualKm) ||
    props.annualKm < 0 ||
    props.annualKm > 100000
  ) {
    problems.push('annualKm must be a whole number from 0 to 100000.');
  }
  if (
    typeof props.fuelPriceEur !== 'number' ||
    !Number.isFinite(props.fuelPriceEur) ||
    props.fuelPriceEur < 0 ||
    props.fuelPriceEur > 20 ||
    Math.abs(props.fuelPriceEur * 100 - Math.round(props.fuelPriceEur * 100)) > 1e-8
  ) {
    problems.push('fuelPriceEur must be from 0 to 20 with at most two decimal places.');
  }
  if (
    typeof props.ownershipYears !== 'number' ||
    !Number.isInteger(props.ownershipYears) ||
    props.ownershipYears < 1 ||
    props.ownershipYears > 5
  ) {
    problems.push('ownershipYears must be a whole number from 1 to 5.');
  }
  if (props.criteria !== undefined && !isRecord(props.criteria)) {
    problems.push('criteria must be an object when supplied.');
  }
  if (isRecord(props.criteria)) {
    if (
      props.criteria.budgetEur !== undefined &&
      (typeof props.criteria.budgetEur !== 'number' ||
        !Number.isFinite(props.criteria.budgetEur) ||
        props.criteria.budgetEur < 0)
    ) {
      problems.push('criteria.budgetEur must be a non-negative number.');
    }
    if (
      props.criteria.minimumYear !== undefined &&
      (typeof props.criteria.minimumYear !== 'number' ||
        !Number.isInteger(props.criteria.minimumYear) ||
        props.criteria.minimumYear < 1900 ||
        props.criteria.minimumYear > 2100)
    ) {
      problems.push('criteria.minimumYear must be a four-digit year.');
    }
    if (
      props.criteria.bodyType !== undefined &&
      typeof props.criteria.bodyType !== 'string'
    ) {
      problems.push('criteria.bodyType must be a string.');
    }
  }
  if (props.actions !== undefined) {
    if (!Array.isArray(props.actions)) problems.push('actions must be an array.');
    else problems.push(...validateActions(props.actions));
  }
  return problems;
}

function isValidCarIds(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 3 &&
    value.every((id) => typeof id === 'string' && catalogIds.has(id)) &&
    new Set(value).size === value.length
  );
}

function buildPartialNode(partialProps: Record<string, unknown>): A2uiComponentNode | null {
  const hasReadableText =
    (typeof partialProps.headline === 'string' && partialProps.headline.length > 0) ||
    (typeof partialProps.message === 'string' && partialProps.message.length > 0);
  if (!hasReadableText) return null;
  const safeProps = { ...partialProps };
  if (!isValidCarIds(safeProps.carIds)) delete safeProps.carIds;
  if (!Array.isArray(safeProps.actions) || validateActions(safeProps.actions).length > 0) {
    delete safeProps.actions;
  }
  return buildNode(safeProps);
}

function formatEur(amount: number, language: AutoMatchLanguage): string {
  return new Intl.NumberFormat(languageLocales[language], {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function fallbackTemplate(props: Record<string, unknown>): string {
  const language: AutoMatchLanguage =
    props.language === 'sq' || props.language === 'sr' ? props.language : 'en';
  const copy = AUTO_MATCH_COPY[language];
  const lines = [
    AUTO_MATCH_DEMO_LABEL,
    `${AUTO_MATCH_DEALERSHIP_NAME} · ${copy.listingsChecked} ${formatAutoMatchListingDate(language)}`,
    typeof props.headline === 'string' ? `# ${props.headline}` : '',
    typeof props.message === 'string' ? props.message : '',
  ].filter(Boolean);

  if (props.mode === 'comparison' && isValidCarIds(props.carIds)) {
    const annualKm = typeof props.annualKm === 'number' ? props.annualKm : 15000;
    const fuelPriceEur = typeof props.fuelPriceEur === 'number' ? props.fuelPriceEur : 1.5;
    const ownershipYears = typeof props.ownershipYears === 'number' ? props.ownershipYears : 3;
    const cars = props.carIds.flatMap((id) => {
      const car = getAutoMatchCar(id);
      return car ? [{ car, annual: calculateAnnualFuelCost(car, annualKm, fuelPriceEur), total: calculateTotalCost(car, annualKm, fuelPriceEur, ownershipYears) }] : [];
    });
    const lowestAnnual = cars.length ? Math.min(...cars.map((item) => item.annual)) : -1;
    const lowestTotal = cars.length ? Math.min(...cars.map((item) => item.total)) : -1;
    for (const { car, annual, total } of cars) {
      const history = car.serviceHistory === 'unknown' ? copy.unknown : car.serviceHistory === 'full' ? copy.fullHistory : copy.partialHistory;
      const owners = car.owners === 'unknown' ? copy.unknown : String(car.owners);
      lines.push(
        `${car.make} ${car.model} (${car.year}) — ${car.body === 'suv' ? copy.suv : copy.sedan}, ${copy.diesel}; ` +
          `${copy.price}: ${formatEur(car.priceEur, language)}; ${copy.odometer}: ${car.odometerKm.toLocaleString(languageLocales[language])} km; ` +
          `${copy.power}: ${car.powerHp} hp; ${copy.fuelUse}: ${car.fuelLPer100} L/100 km; ` +
          `${copy.serviceHistory}: ${history}; ${copy.owners}: ${owners}; ` +
          `${copy.annualFuelCost}: ${formatEur(annual, language)}${annual === lowestAnnual ? ` (${copy.lowestAnnualFuelCost})` : ''}; ` +
          `${copy.totalCost.replace('{years}', String(ownershipYears))}: ${formatEur(total, language)}${total === lowestTotal ? ` (${copy.lowestTotalCost})` : ''}.`,
      );
    }
    if (props.carIds.length === 0) lines.push(copy.emptyComparison);
    if (Array.isArray(props.actions) && props.actions.some((action) => isRecord(action) && action.type === 'requestTestDrive')) {
      lines.push(AUTO_MATCH_TEST_DRIVE_NOTICE);
    }
    lines.push(copy.sampleData);
  }

  return lines.join('\n\n');
}

const actionItem: Record<string, PropSpec> = {
  type: {
    type: 'string',
    enum: ['setAnnualKm', 'setFuelPrice', 'setOwnershipYears', 'replaceCar', 'addCar', 'removeCar', 'requestTestDrive'],
    description: 'One supported operation name; use only the matching value field.',
  },
  km: { type: 'number', description: 'Annual kilometres for setAnnualKm.' },
  eur: { type: 'number', description: 'Fuel price in euros per litre for setFuelPrice.' },
  years: { type: 'number', description: 'Ownership years (1–5) for setOwnershipYears.' },
  slot: { type: 'number', description: 'Zero-based comparison slot (0–2) for replaceCar. An empty slot adds the car after the current ones.' },
  carId: {
    type: 'string',
    description: 'An exact car id from the six-car catalogue, used by replaceCar, addCar, removeCar, or requestTestDrive.',
  },
};

export const AUTOMATCH: ComponentContract = {
  component: 'AutoMatch',
  purpose:
    'AutoMatch’s single persistent response and comparison card for a fictional Kosovo demo. Use the shopper’s language. The fixed author/dealership disclosure and sample date remain visible on every answer. Use only the supplied six-car catalogue; never invent an availability, listing URL, phone number, contact or confirmed transaction. The card calculates costs in code and validates agent-issued actions before changing its bound state. Reuse surfaceId automatch-main throughout this shopping conversation.',
  props: {
    headline: {
      type: 'string',
      description: 'Optional response-specific heading in the shopper’s language; omit for narrow follow-ups that read better without one.',
      stream: 'grow',
    },
    message: {
      type: 'string',
      required: true,
      description: 'The assistant’s natural-language response in the shopper’s language. On the first arrival, include the exact fixed demo disclosure in this text as well as its banner.',
      stream: 'grow',
    },
    language: {
      type: 'string',
      required: true,
      enum: ['sq', 'en', 'sr'],
      description: 'Shopper language for the UI: sq (Albanian), en (English), or sr (Serbian Latin).',
    },
    mode: {
      type: 'string',
      required: true,
      enum: ['arrival', 'comparison'],
      description: 'Use arrival until shopping criteria and driving details are gathered; use comparison when presenting or updating the single car card.',
    },
    carIds: {
      type: 'array',
      required: true,
      items: { type: 'string', description: 'Exact catalogue car id.' },
      description: 'Current selection of zero to three unique catalogue ids, in comparison-column order. Use [] during intake and when no cars remain. This only sets the first comparison; afterwards change cars with addCar, replaceCar or removeCar actions.',
    },
    annualKm: {
      type: 'number',
      required: true,
      description: 'Current annual kilometres from UI state, or the 15000 default. Must be a whole number from 0 to 100000.',
    },
    fuelPriceEur: {
      type: 'number',
      required: true,
      description: 'Current euros per litre from UI state, or the 1.50 default; range 0–20 with up to two decimals.',
    },
    ownershipYears: {
      type: 'number',
      required: true,
      description: 'Current ownership period from UI state, or the 3-year default; integer 1–5.',
    },
    criteria: {
      type: 'object',
      required: true,
      items: {
        budgetEur: { type: 'number', description: 'Current stated maximum budget in euros, when known.' },
        bodyType: { type: 'string', description: 'Current stated body-style constraint, when known.' },
        minimumYear: { type: 'number', description: 'Current stated minimum model year, when known.' },
        priorities: {
          type: 'array',
          items: { type: 'string', description: 'A shopper priority in their own words.' },
          description: 'Current shopper priorities, when known.',
        },
      },
      description: 'Current stated shopper constraints. Omit unknown facts; the UI uses these to reject added or replacement cars that violate explicit budget, body or minimum-year constraints.',
    },
    actions: {
      type: 'array',
      items: actionItem,
      description:
        'Optional ordered operations for the existing card only. Allowed shapes are setAnnualKm {km}, setFuelPrice {eur}, setOwnershipYears {years}, replaceCar {slot, carId}, addCar {carId}, removeCar {carId}, and requestTestDrive {carId}. Send no other operation or extra fields. The UI validates all values; a requestTestDrive only displays the fixed demo notice and never contacts a calendar.',
    },
  },
  publishes: {
    '/comparison/carIds': { valueType: 'object' },
    '/comparison/annualKm': { valueType: 'number' },
    '/comparison/fuelPriceEur': { valueType: 'number' },
    '/comparison/ownershipYears': { valueType: 'number' },
    '/comparison/actionFingerprint': { valueType: 'string' },
    '/comparison/lastChanges': { valueType: 'object' },
    '/comparison/actionNotice': { valueType: 'string' },
    '/comparison/testDriveResults': { valueType: 'object' },
  },
  actions: {
    request_service_records: {
      context: {
        carId: { type: 'string', description: 'Stable catalogue car id.' },
        carName: { type: 'string', description: 'Displayed make and model.' },
        statedHistory: { type: 'string', description: 'The supplied full, partial, or unknown service-history value.' },
      },
    },
    request_test_drive: {
      context: {
        carId: { type: 'string', description: 'Stable catalogue car id.' },
        carName: { type: 'string', description: 'Displayed make and model.' },
        priceEur: { type: 'number', description: 'Supplied sample price.' },
      },
    },
  },
  compose: (props) => [buildNode(props)],
  composePartial: (partialProps) => {
    const node = buildPartialNode(partialProps);
    return node ? { nodes: [node] } : { nodes: [] };
  },
  validateProps,
  fallbackTemplate,
};
