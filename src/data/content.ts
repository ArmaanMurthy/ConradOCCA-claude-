// Every number on the site lives here, next to where it came from.
// Source for all of it: the team's Conrad brief draft ("Conrad 2026- OCCA"),
// which cites the original sources listed in `sources` below.
// Do not add a figure here without a source.

export const tests = [
  {
    id: 'test1',
    name: 'Test 1',
    date: '24 September 2026',
    version: 'Version 1',
    duration: '4 hours',
    without: 4.78,
    withOcca: 3.04,
    saving: 36.4,
    baselineEstimated: false,
    baselineNote: 'Measured. The AC ran at a fixed 23\u00a0°C over the same four-hour pattern of people arriving and leaving.',
  },
  {
    id: 'test2',
    name: 'Test 2',
    date: '20 November 2026',
    version: 'Version 2',
    duration: '4.5 hours',
    without: 2.24,
    withOcca: 1.667,
    saving: 25.6,
    baselineEstimated: true,
    baselineNote: 'Estimated, not measured. Only the "with OCCA" run was metered.',
  },
] as const;

export const testSetup = [
  ['Where', "Blue Star's R&D facility"],
  ['AC', 'Blue Star 1.5-ton inverter split AC'],
  ['Meter', 'Calibrated meter with a current transformer (test 1: Masibus EM2140)'],
  ['Readings', 'Every 15 minutes'],
  ['Count check', 'A live camera view confirmed the headcount'],
] as const;

// Test 1, modelled from its 15-minute readings.
export const countingAdds = {
  switchOffOnly: 32,
  occa: 36.4,
  smallGroupSaving: 12, // with 1 or 2 people in the room, vs the fixed setting
};

export const officeYear = {
  // One office AC, 10 h/day, 250 days, Mumbai commercial tariff
  tariff: 8.68, // ₹/kWh, MERC 2025
  low: { kwh: 300, rupees: 2640, paybackOnParts: '16 months', basis: "test 2's figures" },
  high: { rupees: 9300, paybackOnParts: 'under 5 months', basis: "test 1's figures" },
  co2: '220 to 770 kg', // CO₂ per office AC per year, CEA 2023
};

export const partsCost = { v1: 5753, v2: 3514, drop: 39 };

export const sources = [
  { id: 'iea', text: 'International Energy Agency (IEA), 2023. Cooling share of India\'s electricity demand and peak growth to 2030.' },
  { id: 'iecc', text: 'IECC, 2025. Room AC stock in India: about 45 million in 2020, projected 72 million in 2025.' },
  { id: 'icra', text: 'ICRA, 2025. Room AC sales in India: 11 to 13 million a year.' },
  { id: 'merc', text: 'Maharashtra Electricity Regulatory Commission (MERC), 2025. Commercial tariff of ₹8.68 per kWh.' },
  { id: 'cea', text: 'Central Electricity Authority (CEA), 2023. CO₂ baseline for the Indian grid.' },
  { id: 'imac', text: 'Manu et al., 2016. India Model for Adaptive Comfort (IMAC).' },
  { id: 'density', text: 'Density, 2025. Meeting room benchmark across 20 organisations.' },
  { id: 'mitsubishi', text: 'Mitsubishi Electric UK, 2016. 3D i-see Sensor launch on ceiling cassette units.' },
  { id: 'msp', text: 'MySmartPrice, December 2026. Mitsubishi split ACs listed in India.' },
  { id: 'sensibo', text: 'Sensibo website, checked 12 December 2026. Sensibo Air with Room Sensor kit, US$237.' },
  { id: 'shg', text: 'SmartHouseGears, 2026. BroadLink RM4 Mini and Okos prices on Amazon.in.' },
  { id: 'smartprix', text: 'Smartprix, 2026. Haier Desert Rose split AC.' },
] as const;
