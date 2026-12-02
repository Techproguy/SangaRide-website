import type { CountryCode } from "./content";

// Educational copy. Tools named here (Confirm details, Trip PIN, trip sharing, SOS, emergency
// contacts, Report an issue) are the ones the rider and driver apps have; see lib/platform.ts.
export const safetyMarkets: Record<CountryCode, { status: string; sharing: string; privacy: string }> = {
  NG: {
    status: "Nigeria guidance · emergency number 112.",
    sharing: "Share a live link to your trip from the app with anyone you trust, and add up to 5 emergency contacts who are alerted if you use SOS.",
    privacy: "How trip and safety information is used, kept and shared, and how to exercise your rights under Nigerian data protection law, is set out in the privacy policy.",
  },
  US: {
    status: "United States guidance · emergency number 911. Rules may differ by state and city.",
    sharing: "Share a live link to your trip from the app with anyone you trust, and add up to 5 emergency contacts who are alerted if you use SOS.",
    privacy: "How trip and safety information is used, kept and shared, and the rights your state gives you, is set out in the privacy policy.",
  },
};

export const safetyStages = [
  { title: "Before you get in", short: "Check your pickup", heading: "The right car. The right person.", text: "Compare the arriving vehicle and driver with your trip in the app. Tap Confirm details, and only then show your Trip PIN.", image: "/images/safety-hero.webp", alt: "Illustrative scene of a rider checking her phone beside a parked car", action: "Explore the pickup guide", href: "#pickup-guide" },
  { title: "During your ride", short: "Stay connected", heading: "Keep someone in the loop.", text: "Share your trip with someone you trust, straight from the app. A weak connection can delay location updates; an old update is not a live location.", image: "/images/phone-hand.webp", alt: "Illustrative close-up of a phone held inside a car", action: "See sharing guidance", href: "#people" },
  { title: "When something goes wrong", short: "Put safety first", heading: "Know your next step.", text: "Move to safety if you can. For immediate danger, call local emergency services or use SOS in the app, which alerts your emergency contacts. Report the trip when it is safe to do so.", image: "/images/driver.webp", alt: "Illustrative driver standing beside a parked vehicle", action: "Find situation-specific guidance", href: "#situations" },
  { title: "After the trip", short: "Report and follow up", heading: "Your concern deserves a clear path.", text: "Keep relevant trip details and report through supported channels. Review and follow-up depend on the case; no response time or outcome is guaranteed.", image: "/images/experience.webp", alt: "Illustrative passenger looking through a car window", action: "Find safety resources", href: "#safety-resources" },
] as const;

export const pickupSteps = [
  { title: "Check the vehicle", text: "Compare the vehicle's colour, make, model and plate with your trip in the Sanga Ride app.", note: "A familiar car is not enough. Check the actual trip details.", label: "Vehicle details", detail: "Vehicle model + registration plate" },
  { title: "Check the driver", text: "Compare the person at pickup with the assigned driver’s photo in your app.", note: "If the person or vehicle does not match, do not get in.", label: "Driver identity", detail: "Compare the person with the app photo" },
  { title: "Tap Confirm details", text: "When your driver arrives, the app asks you to confirm their details. Only confirm after you have checked both the driver and the vehicle in person.", note: "Someone following your trip remotely can't do this check for you.", label: "Two checks, one match", detail: "Driver and vehicle must both match" },
  { title: "Then, the Trip PIN", text: "Tap Show trip PIN and share it with the driver you just checked. The driver enters it to start the trip.", note: "Only share your PIN with the driver you checked. This guide does not issue a real PIN.", label: "Trip-specific PIN", detail: "Follow the instructions in your app" },
] as const;

export const safetyScenarios = [
  { title: "Wrong driver or vehicle", lead: "Don’t get in.", text: "Move somewhere safe and don’t share your Trip PIN. Check your trip in the app, then cancel or use Report an issue. Do not accept a substitute driver or car outside the app.", urgent: false },
  { title: "Unexpected route or behavior", lead: "Prioritize your safety.", text: "Check the route if it is safe to do so. Use available trip-sharing and safety tools. For threatening behavior or immediate danger, contact local emergency services when you can.", urgent: false },
  { title: "Serious safety incident", lead: "Seek safety and emergency help first.", text: "For a threat, assault or immediate danger, contact local emergency services as soon as you safely can. Report to Sanga through supported channels afterward. This website cannot dispatch help.", urgent: true },
  { title: "Breakdown or roadside hazard", lead: "Stay clear of moving traffic.", text: "Move to a safe place if possible. Follow available in-app breakdown or trip-recovery instructions. For immediate danger, contact local emergency services rather than waiting for a support response.", urgent: false },
  { title: "Payment or trip dispute", lead: "Keep it calm. Keep the records.", text: "Avoid confrontation. Keep your receipt and relevant trip details, then use Review fare or fees on the trip for a charge, or Report an issue for anything else. Do not share payment details in public messages.", urgent: false },
] as const;

export const safetyAudiences = [
  { title: "Riders", image: "/images/journey-city.webp", text: "Check your driver and vehicle, tap Confirm details, then share your Trip PIN. Share your trip, and use SOS or Report an issue when you need them." },
  { title: "Drivers", image: "/images/drive-hero.webp", text: "Start a trip only with the rider’s Trip PIN. Use SOS and Report an issue in the driver app for unsafe pickups, disputes or roadside incidents." },
  { title: "Families", image: "/images/business.webp", text: "In a family group, a parent or guardian can look after the rides of the people in their care. Each rider still checks the actual driver and vehicle; following a trip remotely can’t replace that check." },
  { title: "Seniors & caregivers", image: "/images/experience.webp", text: "Ask for clear pickup instructions and use assistance where supported. Delegated booking and support require consent; caregivers do not automatically receive all trip data." },
] as const;

export const safetyPrivacy = [
  { title: "Trip information", text: "Trip and safety information may support operations, reviews and disputes, as described in the applicable published privacy notice." },
  { title: "Report review", text: "Supported report → triage → authorized review or escalation → an update where applicable. Each case is considered individually." },
  { title: "Access & evidence", text: "Access must follow the applicable permissions and lawful processes. Keep sensitive evidence in supported channels, rather than public posts." },
] as const;
