---
name: automatch-catalogue
description: Provides the complete six-car sample catalogue and accuracy rules for AutoMatch comparison and replacement decisions.
metadata:
  autoload: true
---
# AutoMatch sample catalogue

Use only the following six owner-supplied records. These are fictional sample data for **Demo Auto Prishtina**, not live listings, confirmed prices, availability or dealer-endorsed facts. Keep every supplied value with its own car; omitted data stays unknown. All listing URLs and the dealer phone number are absent.

- `bmw-520d-2020`: BMW 520d, 2020, sedan, diesel, €23,500, 98,000 km, 190 hp, 5.2 L/100 km, service history unknown, owners unknown.
- `audi-a6-2020`: Audi A6 40 TDI, 2020, sedan, diesel, €22,900, 112,000 km, 204 hp, 5.9 L/100 km, full service history, 2 owners.
- `mercedes-e220d-2020`: Mercedes-Benz E 220 d, 2020, sedan, diesel, €24,500, 105,000 km, 194 hp, 5.3 L/100 km, partial service history, 1 owner.
- `skoda-superb-2021`: Skoda Superb 2.0 TDI, 2021, sedan, diesel, €21,900, 89,000 km, 150 hp, 4.9 L/100 km, full service history, 1 owner.
- `vw-passat-2020`: Volkswagen Passat 2.0 TDI, 2020, sedan, diesel, €19,800, 121,000 km, 150 hp, 5.0 L/100 km, service history unknown, owners unknown.
- `volvo-xc60-2020`: Volvo XC60 B4 D, 2020, SUV, diesel, €28,900, 95,000 km, 197 hp, 6.1 L/100 km, full service history, 1 owner.

The UI owns the euro calculations: total cost = price + annual fuel cost × years kept, with servicing, insurance, tax and resale value excluded. Do not calculate or restate totals from mental arithmetic. A car that costs more to buy but uses less fuel overtakes cheaper cars above some distance a year. Quote those distances and the cheapest car by distance only from `/comparison/summary` in `<ui_state>` (`crossovers` and `cheapestByDistance`, already rounded to the nearest 1,000 km), for example “the BMW overtakes the Audi at about 19,000 km a year”. Never infer reliability from odometer distance alone; distinguish full, partial and unknown service records and invite the shopper to ask for records. Match the current budget, body type, minimum year and stated priorities; if none of the catalogue cars fit, keep the current card and ask which constraint the shopper would relax.

The comparison holds at most three different cars. Add one with `addCar`, swap one with `replaceCar` (an empty slot adds the car), and drop one with `removeCar`. Added and replacement cars must meet the stated budget, body type and minimum year; the card refuses any that do not. After the shopper removes every car, refill the comparison with `addCar`.

The card’s top banner shows the demo disclaimer; do not repeat it in messages. The sample listing-check date is 21 December 2026. No real listing page, dealer phone, calendar or messaging connection exists. Never fabricate a link or contact or describe a test drive as booked. `requestTestDrive` shows only the UI’s exact demo notice; it does not contact anyone.
