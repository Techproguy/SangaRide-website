// Website copy and configuration in one place so content can later move to a CMS.
// Ride classes, capacities and cities follow the Sanga Ride API and apps (see lib/platform.ts).

export type CountryCode = "NG" | "US";

export const countries: Record<CountryCode, { name: string; currency: string }> = {
  NG: { name: "Nigeria", currency: "NGN" },
  US: { name: "United States", currency: "USD" },
};

export const primaryNav = [
  { label: "Drive", href: "/drive" },
  { label: "Business", href: "/business" },
  { label: "Fleet", href: "/fleet" },
  { label: "Safety", href: "/safety" },
  { label: "Support", href: "/help" },
  { label: "About", href: "/about" },
];

export const rideMenu = {
  services: [
    { label: "Sanga Go", href: "/ride?service=go", note: "Everyday rides" },
    { label: "Sanga Plus", href: "/ride?service=plus", note: "More comfort" },
    { label: "Sanga XL", href: "/ride?service=xl", note: "For groups" },
    { label: "Sanga Lux", href: "/ride?service=lux", note: "Premium experience" },
    { label: "Sanga Moto", href: "/ride?service=moto", note: "Beat traffic" },
    { label: "Sanga Assist", href: "/ride?service=assist", note: "Assistance-focused" },
  ],
  journeys: [
    { label: "Airport", href: "/airport" },
    { label: "Intercity", href: "/intercity" },
    { label: "Hourly", href: "/hourly" },
    { label: "Deliveries", href: "/deliveries" },
    { label: "All ride options", href: "/ride" },
  ],
};

export type Ride = {
  id: string;
  name: string;
  tagline: string;
  seats: string;
  bags: string | null;
  feature: string;
  image: string;
  /** Ride page showroom copy. */
  description: string;
  highlights: string[];
  /** Ride page comparison rows; availability is indicative until zone data is wired in. */
  compare: { bestFor: string; typicalUse: string; groupSize: string; luggage: string; availability: string };
};

const standardHighlights = ["Vehicles checked before they join", "Drivers verified before their first trip", "Launching in Lagos, Abuja and Ibadan; US cities to be announced"];

export const rides: Ride[] = [
  {
    id: "go", name: "Sanga Go", tagline: "Affordable, everyday rides.", seats: "1–4", bags: "2 bags", feature: "A/C", image: "/images/car-go.webp",
    description: "A practical option for everyday journeys around the city.",
    highlights: ["Affordable and reliable", ...standardHighlights],
    compare: { bestFor: "Everyday rides", typicalUse: "City travel", groupSize: "1–4", luggage: "Everyday luggage", availability: "Launch cities" },
  },
  {
    id: "plus", name: "Sanga Plus", tagline: "More comfort for every trip.", seats: "1–4", bags: "2 bags", feature: "A/C", image: "/images/car-plus.webp",
    description: "Newer, roomier cars for when comfort matters a little more.",
    highlights: ["Extra comfort and space", ...standardHighlights],
    compare: { bestFor: "Extra comfort", typicalUse: "City & special trips", groupSize: "1–4", luggage: "More luggage space", availability: "Launch cities" },
  },
  {
    id: "xl", name: "Sanga XL", tagline: "Room for the whole group.", seats: "Up to 6", bags: "4 bags", feature: "A/C", image: "/images/car-xl.webp",
    description: "Larger vehicles for groups, families and extra luggage.",
    highlights: ["Room for groups and luggage", ...standardHighlights],
    compare: { bestFor: "Groups", typicalUse: "Group travel", groupSize: "Up to 6", luggage: "Group luggage", availability: "Launch cities" },
  },
  {
    id: "lux", name: "Sanga Lux", tagline: "A premium experience.", seats: "1–4", bags: "3 bags", feature: "A/C", image: "/images/car-lux.webp",
    description: "High-end vehicles for business travel and special moments.",
    highlights: ["Premium vehicles and service", ...standardHighlights],
    compare: { bestFor: "Premium travel", typicalUse: "Business & special moments", groupSize: "1–4", luggage: "Premium luggage space", availability: "Launch cities" },
  },
  {
    id: "moto", name: "Sanga Moto", tagline: "Beat the traffic.", seats: "1–2", bags: null, feature: "Two wheels", image: "/images/car-moto.webp",
    description: "Fast, affordable motorcycle trips through busy streets, where supported.",
    highlights: ["Quick through busy streets", "Riders verified before their first trip", "Light luggage only", "Available where supported"],
    compare: { bestFor: "Fast, affordable", typicalUse: "City travel", groupSize: "1–2", luggage: "Light luggage", availability: "Where supported" },
  },
  {
    id: "assist", name: "Sanga Assist", tagline: "Extra help, from trained drivers.", seats: "1–4", bags: "2 bags", feature: "Assistance", image: "/images/car-assist-help.webp",
    description: "For older passengers and anyone who needs a little extra help getting in, out and on their way. Not medical transport.",
    highlights: ["Drivers trained and approved by Sanga for Assist", "Vehicles checked for easy entry and space for a folding wheelchair or walker", "Tell us what help you need when you book", "Available where Sanga has switched it on"],
    compare: { bestFor: "Extra help", typicalUse: "Older passengers, reduced mobility", groupSize: "1–4", luggage: "Folding wheelchair or walking aid", availability: "Where switched on" },
  },
];

export const journeys = [
  { title: "Airport", text: "Reliable pickups and drop-offs.", image: "/images/journey-airport.webp", href: "/airport" },
  { title: "City", text: "Move around your city with ease.", image: "/images/journey-city.webp", href: "/ride" },
  { title: "Intercity", text: "Travel between cities with trusted drivers.", image: "/images/journey-intercity.webp", href: "/intercity" },
  { title: "Deliveries", text: "Send documents and packages across town.", image: "/images/phone-hand.webp", href: "/deliveries" },
];

export const footerGroups = [
  {
    title: "Explore",
    links: [
      { label: "Ride", href: "/ride" },
      { label: "Drive", href: "/drive" },
      { label: "Business", href: "/business" },
      { label: "Fleet", href: "/fleet" },
      { label: "Deliveries", href: "/deliveries" },
      { label: "Cities", href: "/cities" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Accessibility", href: "/accessibility" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help Center", href: "/help" },
      { label: "Safety", href: "/safety" },
      { label: "Terms", href: "/legal/terms" },
      { label: "Privacy", href: "/legal/privacy" },
      { label: "Website privacy", href: "/legal/website-privacy" },
      { label: "Cookies", href: "/legal/cookies" },
      { label: "Driver agreement", href: "/legal/driver-agreement" },
      { label: "Community guidelines", href: "/legal/community-guidelines" },
    ],
  },
];
