// Facts the website repeats from the Sanga Ride apps and platform, kept in one place so every page
// says the same thing as the apps.
//
// Source: the Sanga Ride API (`/config`, `/zones`, `/airports`, `/ride-classes`, `/deliveries/config`,
// `/support/home`, `/safety/center`) and the rider and driver apps, read on 30 November 2026, plus the
// public App Store and Google Play listings checked the same day. The API is the source of truth;
// when it changes, update this file rather than individual pages. Prices are deliberately absent here:
// published rates live in lib/fares.ts (the "How fares work" page), and the apps show the price for a
// route before anyone books.

import type { CountryCode } from "./content";

export const brand = {
  riderApp: "Sanga Ride",
  driverApp: "Sanga Ride – Drive & Deliver",
} as const;

/** Store listings. `null` means the app is not publicly listed in that store yet. */
export const storeLinks: Record<"rider" | "driver", { ios: string | null; android: string | null }> = {
  rider: {
    ios: null, // In TestFlight, not yet on the App Store.
    android: "https://play.google.com/store/apps/details?id=com.sangatechnologies.ride",
  },
  driver: {
    ios: "https://apps.apple.com/app/id6824516679",
    android: "https://play.google.com/store/apps/details?id=com.sangatechnologies.ride.driver",
  },
};

export type City = { name: string; state: string; image: string; airport: string | null };

/**
 * Cities the platform is set up for. Nigeria's come from the service zones; no US city has a zone
 * yet, so the US is shown as launching with no named city rather than an invented one.
 */
export const cities: Record<CountryCode, City[]> = {
  NG: [
    { name: "Lagos", state: "Lagos", image: "/images/city-lagos.webp", airport: "LOS" },
    { name: "Abuja", state: "FCT", image: "/images/city-abuja.webp", airport: "ABV" },
    { name: "Ibadan", state: "Oyo", image: "/images/city-ibadan.webp", airport: "IBA" },
  ],
  US: [],
};

export const cityNames = (market: CountryCode) => cities[market].map((c) => c.name);

/** "Lagos, Abuja and Ibadan" */
export function listNames(names: string[]) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export const availabilityLine = `Launching in ${listNames(cityNames("NG"))}. US cities to be announced.`;

export type Airport = { iata: string; name: string; city: string; terminals: string[] };

/** Airports in the cities above (the platform lists more; these are the ones inside a service area). */
export const airports: Airport[] = [
  { iata: "LOS", name: "Murtala Muhammed International Airport", city: "Lagos", terminals: ["International Terminal (MMIA)", "Domestic Terminal (MMA2)"] },
  { iata: "ABV", name: "Nnamdi Azikiwe International Airport", city: "Abuja", terminals: ["International Terminal", "Domestic Terminal"] },
  { iata: "IBA", name: "Ibadan Airport", city: "Ibadan", terminals: ["Main Terminal"] },
];

export const marketFacts: Record<CountryCode, {
  emergencyNumber: string;
  distanceUnit: "km" | "mi";
  driverMinimumAge: number;
  payoutRail: string;
}> = {
  NG: { emergencyNumber: "112", distanceUnit: "km", driverMinimumAge: 21, payoutRail: "bank transfer to a Nigerian bank account" },
  US: { emergencyNumber: "911", distanceUnit: "mi", driverMinimumAge: 21, payoutRail: "ACH transfer to a US bank account" },
};

/** Documents the driver application asks for (`/config` driverDocuments), in app order. */
export const driverDocuments: Record<CountryCode, string[]> = {
  NG: ["Driver's licence", "Vehicle registration", "Roadworthiness certificate"],
  US: ["Driver's license", "Vehicle registration", "Vehicle inspection, where your state requires one"],
};

/** Steps the driver app's sign up walks through, in order. */
export const driverSignUpSteps = [
  "Sign in with your phone number and a one-time code",
  "Add your personal details and a selfie so we can check it's you",
  "Add your vehicle, its insurance and its documents",
  "Add emergency contacts and your payout account",
  "Submit for review — you'll see the outcome in the app",
];

/** Company contact for business, partnership and press enquiries (the address the legal documents use). */
export const companyEmail = "info@sangatechnologies.com";

export const support = {
  email: "support@sangaride.com",
  hours: "24/7",
  /** Help topics the apps' help centre lists. */
  topics: ["Getting started", "Trips", "Payments & wallet", "Cancellations & fees", "Deliveries", "Safety", "Account"],
};

/** What the trip "Report an issue" list offers, so help copy names the same options. */
export const tripIssueOptions = [
  "Driver not moving",
  "Cannot reach driver",
  "Wrong location",
  "Driver requested extra payment",
  "Unable to complete delivery",
  "Safety concern",
  "Other",
];

export const safetyFacts = {
  maxEmergencyContacts: 5,
  sosGraceSeconds: 5,
};

export const delivery = {
  packageTypes: ["Documents", "Package"],
  sizes: [
    { label: "Small", detail: "Less than 5 kg" },
    { label: "Medium", detail: "5–20 kg" },
    { label: "Large", detail: "More than 20 kg" },
  ],
  /** Speed options (board #382); Fragile care is an add-on, and bikes take small packages only. */
  tiers: [
    { label: "Economy", detail: "Delivered the same day, for less" },
    { label: "Standard", detail: "Delivered in 3–6 hours" },
    { label: "Express", detail: "Delivered in 1–2 hours" },
    { label: "Fragile care", detail: "Add extra care for fragile items" },
  ],
  prohibited: "Weapons, drugs, cash, live animals and hazardous materials cannot be sent.",
};

export const hourly = {
  presets: [
    { label: "2 hours", detail: "Good for short errands" },
    { label: "4 hours", detail: "Ideal for meetings and events" },
    { label: "6 hours", detail: "Suitable for multiple stops" },
    { label: "8 hours", detail: "Full-day flexibility" },
  ],
  customRange: "1 to 12 hours",
  classes: ["Sanga Go", "Sanga Plus", "Sanga XL", "Sanga Lux"],
};

export const intercity = {
  bookAheadDays: 7,
};
