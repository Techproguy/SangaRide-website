// Help Center copy (Help Center spec v1.0). Articles here stand in for the CMS: search only ever
// returns these published entries, and no support channel, hour or case is invented.

export type HelpArea = "riders" | "drivers" | "business" | "fleet";

export const helpAreas: { id: HelpArea; title: string; text: string; tone: string; iconTone: string }[] = [
  {
    id: "riders",
    title: "Rider support",
    text: "Bookings, fares, payments, cancellations, lost items, accessibility and more.",
    tone: "bg-brand-50",
    iconTone: "bg-brand-100 text-brand-700",
  },
  {
    id: "drivers",
    title: "Driver support",
    text: "Verification, trip offers, earnings, payouts, vehicle requirements and more.",
    tone: "bg-emerald-50",
    iconTone: "bg-emerald-100 text-emerald-700",
  },
  {
    id: "business",
    title: "Business support",
    text: "Employee access, approvals, billing, organization settings and more.",
    tone: "bg-violet-50",
    iconTone: "bg-violet-100 text-violet-700",
  },
  {
    id: "fleet",
    title: "Fleet support",
    text: "Partner verification, driver and vehicle management, settlements and more.",
    tone: "bg-amber-50",
    iconTone: "bg-amber-100 text-amber-800",
  },
];

export type HelpArticle = {
  slug: string;
  title: string;
  summary: string;
  area: HelpArea;
  /** Extra search terms and synonyms. */
  keywords: string[];
  popular?: boolean;
  /** Article body: short sections, each with paragraphs and/or numbered steps. */
  body: { heading: string; text?: string[]; steps?: string[] }[];
};

export const helpArticles: HelpArticle[] = [
  {
    slug: "charged-incorrectly",
    title: "I was charged incorrectly",
    summary: "Check your receipt, understand the charges and ask us to review a fare.",
    area: "riders",
    keywords: ["refund", "fare", "receipt", "overcharged", "payment", "charge", "wrong price"],
    popular: true,
    body: [
      { heading: "Check your receipt first", text: ["Every trip and delivery has a receipt in the app, with the fare broken into lines such as the base fare, distance, time, waiting and any fees. Open Rides, choose the trip, then View receipt."] },
      { heading: "Why a fare can change", text: ["The price you see is set before you confirm. It can change if the trip changes, for example if you add a stop, the route gets longer, or the driver waits for you. A cancellation fee can also apply if you cancel after a driver has accepted."] },
      { heading: "Ask us to review it", steps: ["Open the trip in Rides.", "Tap Report an issue and choose the closest reason, or Other.", "Tell us what you expected to pay and what you were charged.", "Follow the report in Support, under My reports."] },
      { heading: "If a driver asked you for extra money", text: ["Don't pay more than the app shows. Report it on the trip with Driver requested extra payment."] },
    ],
  },
  {
    slug: "cancel-a-ride",
    title: "I need to cancel a ride",
    summary: "How to cancel, and when a cancellation fee applies.",
    area: "riders",
    keywords: ["cancel", "cancellation", "fee", "refund"],
    popular: true,
    body: [
      { heading: "How to cancel", steps: ["Open your ride in the app.", "Tap Cancel and choose a reason.", "Check the notice that shows whether a fee applies, then confirm."] },
      { heading: "When a fee applies", text: ["You can cancel for free before a driver accepts. If you cancel after a driver has accepted or arrived, a cancellation fee may apply. The app shows the exact fee before you confirm, so there are no surprises."] },
      { heading: "Scheduled rides", text: ["You can cancel a scheduled ride from Rides before it starts. The app shows whether a fee applies at that point."] },
      { heading: "Think the fee was unfair?", text: ["Report it on the trip with Report an issue, and we'll take a look."] },
    ],
  },
  {
    slug: "lost-item",
    title: "I left something in a vehicle",
    summary: "Report a lost item so we can help you get it back.",
    area: "riders",
    keywords: ["lost", "item", "forgot", "left", "phone", "bag"],
    popular: true,
    body: [
      { heading: "Report it in the app", steps: ["Open Support in the app.", "Choose Lost item and pick the trip.", "Describe the item and how to reach you.", "We'll contact the driver and keep you updated under My reports."] },
      { heading: "Lost your phone?", text: [`Sign in to the app on another phone, or email ${"support@sangaride.com"} from another device with the trip date, time and pickup address.`] },
      { heading: "Good to know", text: ["Drivers are independent, so returning an item depends on their availability. We'll help arrange the safest way to get it back to you."] },
    ],
  },
  {
    slug: "payment-methods",
    title: "Paying for rides: wallet and cash",
    summary: "How your wallet works, how to top it up and when you pay in cash.",
    area: "riders",
    keywords: ["payment", "wallet", "pay", "cash", "top up", "bank transfer", "card"],
    body: [
      { heading: "Your wallet", text: ["Your Sanga Ride wallet holds money for rides and deliveries. When it covers the fare, the trip is paid from it automatically. Refunds and credits go back to it."] },
      { heading: "Top up by bank transfer", steps: ["Open Wallet and tap Top up wallet.", "Enter the amount and send it by bank transfer to the account the app shows.", "Tap I've sent it. Your balance updates as soon as the money lands; banks can take a few minutes."] },
      { heading: "Paying in cash", text: ["If your wallet doesn't cover the fare, you can pay the driver in cash. Pay exactly what the app shows."] },
      { heading: "Cards", text: ["Paying by card isn't available yet. We'll update this article when it is."] },
    ],
  },
  {
    slug: "send-a-package",
    title: "Sending a package",
    summary: "What you can send, the delivery options and how handover works.",
    area: "riders",
    keywords: ["delivery", "package", "send", "parcel", "courier", "documents"],
    body: [
      { heading: "Send a package", steps: ["Choose Delivery in the app.", "Add the pickup and drop-off, what you're sending and its size.", "Add the recipient's name and phone number.", "Pick Standard, Express, Priority or Premium Care and confirm the price."] },
      { heading: "What you can't send", text: ["Weapons, drugs, cash, live animals and hazardous materials cannot be sent. For valuable or fragile items, choose Premium Care."] },
      { heading: "Handover", text: ["The driver checks the package at pickup and can photograph the handover. You can follow the delivery on the map until it's handed over."] },
    ],
  },
  {
    slug: "account-verification",
    title: "My driver application is under review",
    summary: "What happens after you apply, and what to do if more information is needed.",
    area: "drivers",
    keywords: ["verification", "account", "documents", "identity", "review", "application", "approved", "rejected"],
    popular: true,
    body: [
      { heading: "After you submit", text: ["We review your selfie, documents and vehicle. You can see your application status in the driver app at any time, and we notify you when it changes."] },
      { heading: "If we need more information", text: ["Your status changes to Action required, with the reason. Open the item, fix or re-upload what's asked for, and submit again."] },
      { heading: "If your application isn't approved", text: ["The app tells you why. Some outcomes can be fixed and resubmitted; others are final, and the app says which."] },
      { heading: "Documents we ask for", text: ["In Nigeria: driver's licence, vehicle registration, roadworthiness certificate and vehicle insurance. In the United States: driver's license, vehicle registration, inspection where your state requires one, and insurance. You must be at least 21."] },
    ],
  },
  {
    slug: "driver-earnings-issue",
    title: "I have an earnings or withdrawal issue",
    summary: "Check your earnings, understand deductions and report missing money.",
    area: "drivers",
    keywords: ["earnings", "payout", "missing", "driver", "withdraw", "withdrawal", "pay", "commission", "service fee"],
    popular: true,
    body: [
      { heading: "See what you earned", text: ["Earnings in the driver app shows each trip's fare, Sanga's service fee, tips and incentives, and your take-home. Cash trips show the cash you collected."] },
      { heading: "Withdraw your earnings", steps: ["Open Earnings and tap Withdraw.", "Enter the amount, up to what's available.", "Confirm with your withdrawal PIN. The money is sent to your payout account."] },
      { heading: "Money missing?", text: ["Withdrawals can take a little while to reach your bank. If it hasn't arrived, or a trip's earnings look wrong, open Support in the driver app and report it with the trip or withdrawal."] },
    ],
  },
  {
    slug: "join-a-business",
    title: "Joining or setting up a business account",
    summary: "Ride on your company's account, invite your team and use a shared wallet.",
    area: "business",
    keywords: ["business", "employee", "invite", "team", "company", "organization", "wallet"],
    popular: true,
    body: [
      { heading: "Join your company's account", steps: ["Accept the invitation from your company's admin in the Sanga Ride app.", "When you book, choose your business profile so the ride is paid from the business wallet."] },
      { heading: "Set one up", text: ["In the app, open Family and business and tap Create business. As the admin you can invite people, set limits and top up the business wallet."] },
      { heading: "Leaving", text: ["You can leave a business from its page in the app. Your personal account and rides stay with you."] },
    ],
  },
  {
    slug: "vehicle-documents",
    title: "Vehicle documents and eligibility",
    summary: "What a vehicle needs before it can take trips.",
    area: "fleet",
    keywords: ["vehicle", "documents", "eligibility", "inspection", "fleet", "insurance", "roadworthiness"],
    body: [
      { heading: "What every vehicle needs", text: ["In Nigeria: vehicle registration, a roadworthiness certificate and insurance. In the United States: registration, insurance and an inspection where the state requires one. Documents must be valid; the app tracks expiry dates."] },
      { heading: "Which services a vehicle can offer", text: ["Each service (such as Go, Plus, XL, Lux, Moto, Assist, deliveries and intercity) has its own vehicle checks. The driver app shows which services a driver and vehicle are eligible for."] },
      { heading: "Fleet drivers", text: ["Fleet owners invite drivers from the fleet portal, and drivers accept in the driver app. Vehicles are added and assigned in the fleet portal once Sanga has verified the fleet."] },
    ],
  },
  {
    slug: "settlement-disputes",
    title: "Fleet earnings and splits",
    summary: "How fleet drivers see the split of each trip's earnings.",
    area: "fleet",
    keywords: ["settlement", "dispute", "fleet", "payout", "earnings", "split"],
    body: [
      { heading: "How earnings are split", text: ["Sanga's service fee comes off each fare first. What's left is shared between the fleet and the driver under their agreement, and fleet drivers see the split in the driver app."] },
      { heading: "Something looks wrong", text: ["Drivers can report an earnings issue from Support in the driver app. Fleet owners see every trip's fare, commission and split under Earnings in the fleet portal, and can email support@sangaride.com with the trips involved."] },
    ],
  },
];

export const popularSearches = ["Refund", "Lost item", "Driver earnings", "Account verification", "Cancel a ride"];

export const articlePath = (slug: string) => `/help/articles/${slug}`;
export const helpAreaPath = (area: HelpArea) => `/help/${area}`;
export const helpContactPath = "/help/contact";
export const helpSafetyPath = "/help/safety";
export const helpRequestsPath = "/help/requests";

/** Case-insensitive match on title, summary and keywords; every query word must match somewhere. */
export function searchArticles(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return helpArticles.filter((a) => {
    const haystack = [a.title, a.summary, ...a.keywords].join(" ").toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

/** Guided-help preview for the reference flow; the full guide lives on the article. */
export const guidedSteps = ["Open the trip receipt", "Check each fare line", "Compare it with the price you confirmed", "Report an issue on the trip if it's still wrong"];
