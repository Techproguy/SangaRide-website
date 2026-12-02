// Drive page copy and configuration. Sanga's fee (12% on Nigerian rides) is approved policy (board
// #383, 2 Dec 2026; published on /fares). Fares and running costs in the calculator are examples.

import type { CountryCode } from "./content";

/** Driver applications happen in the driver app; /drive/apply points to the store listings. */
export const driverApplyPath = "/drive/apply";

export type CalculatorExample = {
  locale: string;
  currency: string;
  fare: number;
  /** Sanga's fee, whole percent (12 = Sanga's fee on Nigerian rides, lib/fares.ts). */
  feeRate: number;
  fuel: number;
  other: number;
  /** Slider ranges; the paired number inputs accept values beyond the slider max. */
  max: { fare: number; feeRate: number; fuel: number; other: number };
  step: number;
};

/**
 * Example fares and costs. A market without an approved example shows an unavailable state —
 * never convert the Nigerian figures into another currency.
 */
export const calculatorExamples: Record<CountryCode, CalculatorExample | null> = {
  NG: {
    locale: "en-NG",
    currency: "NGN",
    fare: 6000,
    feeRate: 12,
    fuel: 1800,
    other: 500,
    max: { fare: 30000, feeRate: 40, fuel: 15000, other: 10000 },
    step: 100,
  },
  US: null,
};

export type GettingStartedStep = { title: string; text: string };

export const gettingStartedSteps: GettingStartedStep[] = [
  { title: "Choose your location", text: "Pick your country and city to see whether applications are open there." },
  { title: "Get the driver app", text: "Download Sanga Ride – Drive & Deliver and sign in with your phone number and a one-time code." },
  { title: "Submit your details", text: "Add your personal details, selfie, vehicle, documents, emergency contacts and payout account." },
  { title: "Verification", text: "We review your documents and any vehicle inspection your location needs." },
  { title: "Get your status", text: "You'll see the outcome and next steps. Approval isn't automatic." },
];

/** What the driver application asks for (`/config` driverDocuments plus the sign-up steps in the driver app). */
export const requirementsByMarket: Record<CountryCode, { summary: string; items: string[] }> = {
  NG: {
    summary: "What the driver app asks for in Nigeria. You must be at least 21.",
    items: ["A selfie so we can check it's you", "Valid driver's licence", "Vehicle registration", "Roadworthiness certificate", "Insurance for your vehicle"],
  },
  US: {
    summary: "What the driver app asks for in the United States. You must be at least 21, and your state or city may add its own checks.",
    items: ["A selfie so we can check it's you", "Valid driver's license for your state", "Vehicle registration", "Vehicle inspection, where your state requires one", "Insurance that meets your state's rules"],
  },
};

export const driveFaqs: { q: string; a: string; link?: { label: string; href: string } }[] = [
  {
    q: "What documents do I need?",
    a: "It depends on your country, state and city. You'll see the exact list for your location when you start an application, and the requirements section above shows what's usually involved.",
  },
  {
    q: "Can I drive with a fleet vehicle?",
    a: "Fleet-affiliated drivers may need an authorised relationship with the fleet and a vehicle assignment. Fleet owners and their drivers can start from the Fleet page.",
  },
  {
    q: "How are fees and payouts calculated?",
    a: "In Nigeria, Sanga's fee is 12% of the fare on rides (10% for verified CNG cars, 0% on Assist in the launch year) and 15% on deliveries. There's no fee on Boost, Priority, tips, tolls or cancellation fees. Every trip in the driver app shows the full breakdown and your payout status, and we give at least 30 days' notice before raising any fee.",
    link: { label: "See how fares and fees work", href: "/fares#drivers" },
  },
  {
    q: "How do I see trip details before accepting?",
    a: "Trip requests show the details available for that offer, such as pickup area and estimated fare information, before you accept or decline.",
  },
  {
    q: "What if fuel prices rise?",
    a: "In Nigeria, Fuel Pulse moves the per-km rates a little when pump prices in your city change by 5% or more for a week, so fares follow fuel costs. If your car runs on CNG and Sanga verifies it, Sanga's fee on your rides is 10% instead of 12%. Other running costs are yours to manage; use the calculator to try different fuel costs.",
    link: { label: "About the CNG programme", href: "/drive/cng" },
  },
  {
    q: "How do I report an incident?",
    a: "Use the safety and support tools in the driver app during or after a trip. The Safety page explains how reports are handled.",
  },
  {
    q: "Where is driver onboarding available?",
    a: "Sanga Ride is launching in Lagos, Abuja and Ibadan, with US cities to be announced. The driver app shows whether applications are open where you are.",
  },
  {
    q: "How long does review take?",
    a: "It varies with your location and the checks involved. You'll see your application status and any next steps in your account.",
  },
];
