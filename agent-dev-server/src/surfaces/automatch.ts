import type { ComponentContract, PropSpec } from '../../vendor/agentplace-a2ui/contract-schema.ts';
import type { A2uiComponentNode } from '../../vendor/agentplace-a2ui/types.ts';
import {
  AUTO_MATCH_CATALOG,
  AUTO_MATCH_COPY,
  AUTO_MATCH_DEALERSHIP_NAME,
  AUTO_MATCH_DEMO_LABEL,
  AUTO_MATCH_KM_MAX,
  AUTO_MATCH_KM_MIN,
  AUTO_MATCH_LOCALE,
  AUTO_MATCH_TEST_DRIVE_NOTICE,
  analyseAutoMatchDistance,
  fillAutoMatchCopy,
  formatAutoMatchListingDate,
  autoMatchCarName,
  canRaceAutoMatch,
  getAutoMatchCar,
  getAutoMatchRaceCar,
  matchesAutoMatchCriteria,
  moreAutoMatchCars,
  pickAutoMatchCars,
  rankAutoMatchCars,
  roundAutoMatchKm,
  readAutoMatchCriteria,
  whyTheseAutoMatchCars,
  type AutoMatchRaceCar,
} from '../../../shared/automatch.ts';

const catalogIds = new Set(AUTO_MATCH_CATALOG.map((car) => car.id));
/** Cars with an official fuel figure. Only these can be compared by total cost. */
const raceIds = new Set(AUTO_MATCH_CATALOG.filter(canRaceAutoMatch).map((car) => car.id));
const noFuelFigure = 'has no official fuel figure, so it cannot be in the comparison. Mention it as another match instead.';
const actionKeys: Record<string, string[]> = {
  setAnnualKm: ['type', 'km'],
  setFuelPrice: ['type', 'eur'],
  setOwnershipYears: ['type', 'years'],
  setFilters: ['type'],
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
          action.km < AUTO_MATCH_KM_MIN ||
          action.km > AUTO_MATCH_KM_MAX
        ) {
          problems.push(`${prefix} km must be a whole number from ${AUTO_MATCH_KM_MIN} to ${AUTO_MATCH_KM_MAX}. Use the nearest limit and tell the shopper you did.`);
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
        } else if (!raceIds.has(action.carId)) {
          problems.push(`${prefix}: ${action.carId} ${noFuelFigure}`);
        }
        break;
      case 'addCar':
      case 'removeCar':
      case 'requestTestDrive':
        if (typeof action.carId !== 'string' || !catalogIds.has(action.carId)) {
          problems.push(`${prefix} carId must identify a car from the supplied catalogue.`);
        } else if (action.type === 'addCar' && !raceIds.has(action.carId)) {
          problems.push(`${prefix}: ${action.carId} ${noFuelFigure}`);
        }
        break;
    }
  });

  return problems;
}

/** The reply is written before the card is drawn, so the cars it names must be the ones the card will show. */
function searchProblems(props: Record<string, unknown>): string[] {
  const shown = Array.isArray(props.carIds) ? props.carIds : [];
  const types = Array.isArray(props.actions) ? props.actions.map((action) => isRecord(action) ? action.type : '') : [];
  const criteria = readAutoMatchCriteria(props.criteria);
  const picked = pickAutoMatchCars(criteria);
  const ids = picked.map((car) => car.id);
  if (!types.includes('setFilters')) {
    // Swapping single cars keeps the search, and with no match the card keeps the cars it has.
    if (types.some((type) => type === 'replaceCar' || type === 'addCar' || type === 'removeCar' || type === 'requestTestDrive')) return [];
    if (!ids.length || shown.every((id) => { const car = getAutoMatchCar(id); return !car || matchesAutoMatchCriteria(car, criteria); })) return [];
    return [`The cars in carIds do not fit criteria. Add the action {"type":"setFilters"} and send carIds ${JSON.stringify(ids)}.`];
  }
  if (!ids.length) return ['No comparable car fits these criteria. Leave out setFilters, keep the current carIds, say plainly that nothing fits and ask what to relax.'];
  // Actions after setFilters may change the selection on purpose.
  if (types.some((type) => type === 'replaceCar' || type === 'addCar' || type === 'removeCar')) return [];
  if (shown.length === ids.length && ids.every((id) => shown.includes(id))) return [];
  return [`With setFilters the card shows ${picked.map((car) => `${autoMatchCarName(car)} (${car.id}, €${car.priceEur})`).join('; ')}. Send carIds ${JSON.stringify(ids)} and name only these cars in message.`];
}

function validateProps(props: Record<string, unknown>): string[] {
  const problems: string[] = [];
  if (typeof props.message !== 'string' || props.message.trim().length === 0) {
    problems.push('AutoMatch needs a readable response message.');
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
  } else {
    for (const id of props.carIds) if (!raceIds.has(id)) problems.push(`${id} ${noFuelFigure}`);
  }
  if (
    typeof props.annualKm !== 'number' ||
    !Number.isInteger(props.annualKm) ||
    props.annualKm < AUTO_MATCH_KM_MIN ||
    props.annualKm > AUTO_MATCH_KM_MAX
  ) {
    problems.push(`annualKm must be a whole number from ${AUTO_MATCH_KM_MIN} to ${AUTO_MATCH_KM_MAX}. Use the nearest limit and tell the shopper you did.`);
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
      props.criteria.minimumPriceEur !== undefined &&
      (typeof props.criteria.minimumPriceEur !== 'number' ||
        !Number.isFinite(props.criteria.minimumPriceEur) ||
        props.criteria.minimumPriceEur < 0)
    ) {
      problems.push('criteria.minimumPriceEur must be a non-negative number.');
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
    if (props.criteria.fuelType !== undefined && typeof props.criteria.fuelType !== 'string') {
      problems.push('criteria.fuelType must be a string.');
    }
    if (props.criteria.makes !== undefined && (!Array.isArray(props.criteria.makes) || props.criteria.makes.some((make) => typeof make !== 'string'))) {
      problems.push('criteria.makes must be a list of brand names.');
    }
  }
  if (props.actions !== undefined) {
    if (!Array.isArray(props.actions)) problems.push('actions must be an array.');
    else problems.push(...validateActions(props.actions));
  }
  if (problems.length === 0) problems.push(...searchProblems(props));
  return problems;
}

function isValidCarIds(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 3 &&
    value.every((id) => typeof id === 'string' && raceIds.has(id)) &&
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

function formatEur(amount: number): string {
  return new Intl.NumberFormat(AUTO_MATCH_LOCALE, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function fallbackTemplate(props: Record<string, unknown>): string {
  const copy = AUTO_MATCH_COPY;
  const lines = [
    AUTO_MATCH_DEMO_LABEL,
    `${AUTO_MATCH_DEALERSHIP_NAME} · ${copy.listingsChecked} ${formatAutoMatchListingDate()}`,
    typeof props.headline === 'string' ? `# ${props.headline}` : '',
    typeof props.message === 'string' ? props.message : '',
  ].filter(Boolean);

  if (props.mode === 'comparison' && isValidCarIds(props.carIds)) {
    const annualKm = typeof props.annualKm === 'number' ? props.annualKm : 15000;
    const fuelPriceEur = typeof props.fuelPriceEur === 'number' ? props.fuelPriceEur : 1.5;
    const ownershipYears = typeof props.ownershipYears === 'number' ? props.ownershipYears : 3;
    const years = ownershipYears === 1 ? copy.oneYear : fillAutoMatchCopy(copy.manyYears, { n: ownershipYears });
    const cars = props.carIds.map(getAutoMatchRaceCar).filter((car): car is AutoMatchRaceCar => Boolean(car));
    const criteria = readAutoMatchCriteria(props.criteria);
    const why = whyTheseAutoMatchCars(criteria, cars);
    if (why) lines.push(why);
    const ranking = rankAutoMatchCars(cars, annualKm, fuelPriceEur, ownershipYears);
    const km = annualKm.toLocaleString(AUTO_MATCH_LOCALE);
    if (ranking.length) lines.push(fillAutoMatchCopy(copy.costsLeast, { car: ranking[0].car.shortName, km }));
    ranking.forEach(({ car, annualFuel, total }, index) => {
      const history = car.serviceHistory === 'unknown' ? copy.unknown : car.serviceHistory === 'full' ? copy.fullHistory : copy.partialHistory;
      lines.push(
        `${index === 0 ? `${copy.lowestTotalCost}: ` : ''}${autoMatchCarName(car)}: ${formatEur(total)} = ` +
          `${fillAutoMatchCopy(copy.breakdown, { price: formatEur(car.priceEur), fuel: formatEur(annualFuel), years })}` +
          `${index > 0 ? ` (+${formatEur(total - ranking[0].total)})` : ''}. ` +
          `${copy.odometer}: ${car.odometerKm.toLocaleString(AUTO_MATCH_LOCALE)} km; ` +
          `${car.powerHp === 'unknown' ? '' : `${copy.power}: ${car.powerHp} hp; `}` +
          `${copy.fuelUse}: ${car.fuelLPer100} L/100 km; ${copy.serviceHistory}: ${history}.`,
      );
    });
    const { crossovers, zones } = analyseAutoMatchDistance(cars, fuelPriceEur, ownershipYears);
    const short = (id: string) => getAutoMatchCar(id)?.shortName ?? id;
    for (const c of crossovers) {
      lines.push(`${fillAutoMatchCopy(copy.overtakes, { car: short(c.overtakerId) })} the ${short(c.overtakenId)} at ~${roundAutoMatchKm(c.km).toLocaleString(AUTO_MATCH_LOCALE)} km a year.`);
    }
    if (zones.length > 1) {
      lines.push(`${copy.cheapestByDistance}: ` + zones.map((z) =>
        `${short(z.carId)} ${roundAutoMatchKm(z.fromKm).toLocaleString(AUTO_MATCH_LOCALE)}–${roundAutoMatchKm(z.toKm).toLocaleString(AUTO_MATCH_LOCALE)} km`).join('; ') + '.');
    }
    if (props.carIds.length === 0) lines.push(copy.emptyComparison);
    else {
      const more = moreAutoMatchCars(criteria, props.carIds);
      if (more.length) {
        lines.push(`${more.length === 1 ? copy.oneMoreMatch : fillAutoMatchCopy(copy.moreMatches, { n: more.length })}: ` + more.map((car) =>
          `${autoMatchCarName(car)}, ${formatEur(car.priceEur)}, ${canRaceAutoMatch(car) ? `${car.fuelLPer100} L/100 km` : copy.fuelUseUnknown}`).join('; ') + '.');
      }
      lines.push(copy.footnote, copy.officialFigures);
    }
    if (Array.isArray(props.actions) && props.actions.some((action) => isRecord(action) && action.type === 'requestTestDrive')) {
      lines.push(AUTO_MATCH_TEST_DRIVE_NOTICE);
    }
  }

  return lines.join('\n\n');
}

const actionItem: Record<string, PropSpec> = {
  type: {
    type: 'string',
    enum: ['setAnnualKm', 'setFuelPrice', 'setOwnershipYears', 'setFilters', 'replaceCar', 'addCar', 'removeCar', 'requestTestDrive'],
    description: 'One supported operation name; use only the matching value field.',
  },
  km: { type: 'number', description: 'Annual kilometres for setAnnualKm: a whole number from 5000 to 60000.' },
  eur: { type: 'number', description: 'Fuel price in euros per litre for setFuelPrice.' },
  years: { type: 'number', description: 'Ownership years (1–5) for setOwnershipYears.' },
  slot: { type: 'number', description: 'Zero-based comparison slot (0–2) for replaceCar. An empty slot adds the car after the current ones.' },
  carId: {
    type: 'string',
    description: 'An exact car id from the catalogue, used by replaceCar, addCar, removeCar, or requestTestDrive. A car whose fuel use is unknown cannot be added.',
  },
};

export const AUTOMATCH: ComponentContract = {
  component: 'AutoMatch',
  purpose:
    'AutoMatch’s single persistent response and comparison card for an independent Kosovo demo that uses real public listings from Best Auto Market, with which it is not affiliated. Always write in English. The fixed author/dealership disclosure and listing-check date remain visible on every answer. Use only the supplied catalogue; never invent an availability, listing URL, phone number, contact or confirmed transaction. The card calculates costs in code, publishes them with every crossover distance and the cheapest car by distance in /comparison/summary, and validates agent-issued actions before changing its bound state. Quote that summary instead of doing arithmetic. Until /comparison/distanceChosen is true the card itself asks “How far do you drive in a year?” and shows prices only; a setAnnualKm action answers it. Reuse surfaceId automatch-main throughout this shopping conversation.',
  props: {
    headline: {
      type: 'string',
      description: 'Optional response-specific heading in English; omit for narrow follow-ups that read better without one.',
      stream: 'grow',
    },
    message: {
      type: 'string',
      required: true,
      description: 'The assistant’s natural-language response, always in English. Do not repeat the demo disclaimer here; the card’s banner already shows it.',
      stream: 'grow',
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
      description: 'Current selection of zero to three unique catalogue ids with a known fuel figure, in comparison-column order. Use [] during intake and when no cars remain. With setFilters, send the cars it will show: the up to three lowest-priced catalogue cars with a known fuel figure that fit criteria. Without an action, a new list alone changes nothing.',
    },
    annualKm: {
      type: 'number',
      required: true,
      description: 'Current annual kilometres from UI state, or the 15000 default. A whole number from 5000 to 60000; if the shopper names a distance outside it, use the nearest limit and say so.',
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
        minimumPriceEur: { type: 'number', description: 'Lowest price in euros, only when the shopper gives a price range.' },
        makes: { type: 'array', items: { type: 'string', description: 'A brand exactly as in the catalogue, e.g. Mercedes-Benz.' }, description: 'Brands the shopper wants, when known.' },
        fuelType: { type: 'string', description: 'Fuel the shopper wants, when known. Every catalogue car is diesel.' },
        bodyType: { type: 'string', description: 'Current stated body style, when known: sedan, suv or hatchback.' },
        minimumYear: { type: 'number', description: 'Current stated minimum model year, when known.' },
        priorities: {
          type: 'array',
          items: { type: 'string', description: 'A shopper priority in their own words.' },
          description: 'Current shopper priorities, when known.',
        },
      },
      description: 'Current stated shopper constraints. Omit unknown facts; the UI uses these to write the “why these cars” line, list the other matching cars, and reject added or replacement cars that violate an explicit constraint.',
    },
    actions: {
      type: 'array',
      items: actionItem,
      description:
        'Optional ordered operations for the existing card only. Allowed shapes are setAnnualKm {km} (5000–60000), setFuelPrice {eur}, setOwnershipYears {years}, setFilters (no fields: shows the cars that fit criteria; send it whenever brand, budget, body type, fuel or year changes), replaceCar {slot, carId}, addCar {carId}, removeCar {carId}, and requestTestDrive {carId}. Send no other operation or extra fields. The UI validates all values; a requestTestDrive only displays the fixed demo notice and never contacts a calendar.',
    },
  },
  publishes: {
    '/comparison/carIds': { valueType: 'object' },
    '/comparison/annualKm': { valueType: 'number' },
    '/comparison/distanceChosen': { valueType: 'boolean' },
    '/comparison/fuelPriceEur': { valueType: 'number' },
    '/comparison/ownershipYears': { valueType: 'number' },
    '/comparison/actionFingerprint': { valueType: 'string' },
    '/comparison/lastChanges': { valueType: 'object' },
    '/comparison/actionNotice': { valueType: 'string' },
    '/comparison/testDriveResults': { valueType: 'object' },
    '/comparison/summary': { valueType: 'object' },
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
        priceEur: { type: 'number', description: 'Listed price.' },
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
