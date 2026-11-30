import { brand, storeLinks } from "@/lib/platform";
import { AppleIcon, GooglePlayIcon } from "./icons";

const badge = "flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 sm:gap-2 sm:px-3.5";

/**
 * App Store and Google Play buttons for the rider or driver app. A store the app isn't listed in
 * yet shows a muted "Coming soon" badge instead of a link to nowhere.
 */
export function StoreBadges({ app = "rider", tone = "dark", className = "" }: { app?: "rider" | "driver"; tone?: "dark" | "light"; className?: string }) {
  const links = storeLinks[app];
  const name = app === "rider" ? brand.riderApp : brand.driverApp;
  const live = tone === "dark" ? "bg-ink text-white hover:bg-black" : "bg-white text-ink hover:bg-brand-50";
  const soon = tone === "dark" ? "border border-slate-300 text-muted" : "border border-white/25 text-white/70";

  const stores = [
    { key: "ios", href: links.ios, Icon: AppleIcon, pre: "Download on the", label: "App Store", iconSize: "h-4 w-4 sm:h-6 sm:w-6" },
    { key: "android", href: links.android, Icon: GooglePlayIcon, pre: "Get it on", label: "Google Play", iconSize: "h-4 w-4 sm:h-5 sm:w-5" },
  ] as const;

  return (
    <div className={`grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3 ${className}`}>
      {stores.map(({ key, href, Icon, pre, label, iconSize }) =>
        href ? (
          <a key={key} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${name}: ${pre} ${label}`} className={`${badge} ${live} transition`}>
            <Icon className={`${iconSize} shrink-0`} />
            <span className="leading-none">
              <span className={`block text-[0.55rem] ${key === "android" ? "uppercase" : ""}`}>{pre}</span>
              <span className="block text-xs font-semibold sm:text-[0.95rem]">{label}</span>
            </span>
          </a>
        ) : (
          <span key={key} aria-label={`${name} is coming soon to the ${label}`} className={`${badge} ${soon}`}>
            <Icon className={`${iconSize} shrink-0 opacity-60`} />
            <span className="leading-none">
              <span className="block text-[0.55rem] uppercase">Coming soon</span>
              <span className="block text-xs font-semibold sm:text-[0.95rem]">{label}</span>
            </span>
          </span>
        ),
      )}
    </div>
  );
}
