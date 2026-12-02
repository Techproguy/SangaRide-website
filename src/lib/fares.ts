// Every number on the "How fares work" page (/fares), in one place. Change rates here only.
//
// Source: Sanga Ride pricing policy approved by the owner on 2 December 2026 (discussion board
// #381 rides, #382 fees and deliveries, #383 commission, #384 receipts and fare reviews).
// Texas Occupations Code §2402.103 and Arizona A.R.S. 28-9553 require the fare calculation method
// and rates to be published, so the US section must carry the US cards here before launch.
// The US cards are drafts today and are deliberately not listed.

import { moneyFormatter } from "./format";

/** Shown under the price cards. Update whenever any number below changes. */
export const ratesFrom = "December 2026";

export const naira = (n: number) => moneyFormatter("en-NG", "NGN").format(n);

export type RideClassCode = "go" | "plus" | "xl" | "lux" | "assist";

export const rideClassNames: Record<RideClassCode, string> = {
  go: "Sanga Go",
  plus: "Sanga Plus",
  xl: "Sanga XL",
  lux: "Sanga Lux",
  assist: "Sanga Assist",
};

/** Base fare, per km, per minute and minimum fare, in naira. Assist always uses the Go card. */
export type PriceCard = { base: number; perKm: number; perMinute: number; minimum: number };

export type NgCity = {
  id: "lagos" | "abuja" | "ibadan";
  name: string;
  cards: Record<Exclude<RideClassCode, "assist">, PriceCard>;
  /** Lux minimum when the pickup or drop-off is at the airport. */
  luxAirportMinimum?: number;
};

export const ngCities: NgCity[] = [
  {
    id: "lagos",
    name: "Lagos",
    cards: {
      go: { base: 600, perKm: 220, perMinute: 25, minimum: 1500 },
      plus: { base: 800, perKm: 285, perMinute: 35, minimum: 2000 },
      xl: { base: 900, perKm: 330, perMinute: 35, minimum: 2500 },
      lux: { base: 2000, perKm: 500, perMinute: 75, minimum: 6000 },
    },
    luxAirportMinimum: 25000,
  },
  {
    id: "abuja",
    name: "Abuja",
    cards: {
      go: { base: 600, perKm: 200, perMinute: 20, minimum: 1500 },
      plus: { base: 800, perKm: 260, perMinute: 28, minimum: 2000 },
      xl: { base: 900, perKm: 300, perMinute: 28, minimum: 2500 },
      lux: { base: 2000, perKm: 460, perMinute: 60, minimum: 6000 },
    },
  },
  {
    id: "ibadan",
    name: "Ibadan",
    cards: {
      go: { base: 500, perKm: 180, perMinute: 18, minimum: 1200 },
      plus: { base: 650, perKm: 235, perMinute: 25, minimum: 1600 },
      xl: { base: 750, perKm: 270, perMinute: 25, minimum: 2000 },
      lux: { base: 1600, perKm: 415, perMinute: 55, minimum: 5000 },
    },
  },
];

/** A worked example from the approved policy (Lagos, Sanga Go). */
export const rideExample = { from: "Ikeja", to: "Victoria Island", km: 27, minutes: 65, total: 8200 };

/** Fares are rounded to the nearest ₦50. */
export const roundTo = 50;

export const fuelPulse = {
  /** Pump-price change, held for a week, that moves the per-km rates. */
  triggerPercent: 5,
  /** Reference pump price the cards are set at, ₦ per litre. */
  referencePrice: 1330,
  /** Worked example: Lagos fuel from ₦1,330 to ₦1,400 a litre adds ₦11.20 per km to Go. */
  example: { from: 1330, to: 1400, goPerKmChange: 11.2 },
};

export const pricingOptions = {
  fairFare: { minPercent: 85, maxPercent: 150 },
  boost: 500,
  priority: 1000,
};

/** Rider fees, Nigeria. */
export const ngFees = {
  cancellation: { go: 500, plus: 800, xl: 800, assist: 800, lux: 1200 } satisfies Record<RideClassCode, number>,
  /** Free if the rider cancels within this many seconds of the driver accepting. */
  freeCancelSeconds: 120,
  /** Free if the driver's ETA grows by more than this many minutes. */
  driverLateMinutes: 5,
  /** Free if, this many minutes after accepting, the driver is less than `notMovingMetres` closer. */
  notMovingAfterMinutes: 3,
  notMovingMetres: 200,
  /** Driver must be this close to tap "Arrived". */
  arrivedRadiusMetres: 100,
  noShowWaitMinutes: { standard: 5, scheduled: 10, assistBoarding: 10 },
  airportFreeWaitAfterLandingMinutes: 45,
  freeWaitingMinutes: 3,
  waitingPerMinute: { go: 30, plus: 40, xl: 40, lux: 90 },
  maxPaidWaitingMinutes: 15,
  perStop: 300,
  cleaningMax: 5000,
  cleaningClaimHours: 24,
  tipPresets: [200, 500, 1000],
  tipMax: 20000,
  tipDays: 7,
  /** Lagos State per-trip levy, paid by Sanga, never added to the fare. */
  lagosLevy: 20,
};

export const ngDelivery = {
  car: {
    base: 1200,
    perKmFirst30: 120,
    perKmAfter30: 60,
    bandKm: 30,
    minimum: 1500,
  },
  sizes: [
    { label: "Small", detail: "Under 5 kg", multiplier: 1.0 },
    { label: "Medium", detail: "5–20 kg", multiplier: 1.3 },
    { label: "Large", detail: "Over 20 kg", multiplier: 1.8 },
  ],
  speeds: [
    { label: "Economy", detail: "Same day", multiplier: 0.85 },
    { label: "Standard", detail: "In 3–6 hours", multiplier: 1.0 },
    { label: "Express", detail: "In 1–2 hours", multiplier: 1.4 },
  ],
  fragileCare: 1000,
  /** Bike deliveries: small packages only, same formula as rides, no speed option. */
  bike: [
    { city: "Lagos", card: { base: 300, perKm: 110, perMinute: 8, minimum: 800 } },
    { city: "Abuja", card: { base: 300, perKm: 100, perMinute: 6, minimum: 800 } },
    { city: "Ibadan", card: { base: 250, perKm: 90, perMinute: 5, minimum: 600 } },
  ] satisfies { city: string; card: PriceCard }[],
  returnPercent: 50,
  examples: [
    { label: "Car, Standard, small package, 5 km in Lagos", price: 1800 },
    { label: "Car, Standard, small package, 20 km in Lagos", price: 3600 },
    { label: "Car, Standard, small package, Lagos to Ibadan (141 km)", price: 11450 },
    { label: "Bike, small package, 5 km and 15 minutes in Lagos", price: 950 },
  ],
};

export const fareReview = {
  days: 30,
  replyHours: 24,
  cardRefundWorkingDays: "5–10",
};

/** Sanga's fee on what drivers earn, Nigeria. */
export const ngCommission = {
  rides: 12,
  cng: 10,
  assistLaunchYear: 0,
  deliveries: 15,
  noticeDays: 30,
  /** Worked example (Lagos Go, not in a fleet): fare + Boost, Sanga's fee, what the driver keeps. */
  example: { fare: 8200, boost: 500, fee: 984, driverKeeps: 7716 },
};

/**
 * CNG programme, Nigeria (board #383 §7; driver-app flow #386 item 8). Rides only: deliveries stay at
 * `ngCommission.deliveries`, Assist stays at `ngCommission.assistLaunchYear`. The rate itself is
 * `ngCommission.cng`; the standard rate it replaces is `ngCommission.rides`.
 */
export const ngCng = {
  /** Fuel types that can apply, as labelled in the driver app's fuel type picker. */
  fuelTypes: ["CNG only", "Petrol + CNG (converted)"],
  /** Target time for staff to check a submission. */
  verifyHours: 48,
  /** Reminders before the cylinder test expiry date. */
  reminderDays: [30, 7, 1],
  /** Worked example: the same trip fare at the standard rate and at the CNG rate (#383 §9). */
  exampleFare: 8200,
};

/** Sanga's fee on a fare at a whole-percent rate, rounded to the kobo. */
export const feeAt = (fare: number, ratePercent: number) => Math.round(fare * ratePercent) / 100;

export const usCities = ["Houston", "Phoenix"];
