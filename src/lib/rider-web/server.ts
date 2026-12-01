// Server-only. The API routes rider web booking may call through /api/rider/proxy, by method.
// Riders act on their own account only; driver, admin and group-admin routes are not reachable here.
import { idPattern } from "@/lib/web-session/server";

const id = idPattern;
const ride = (rest: string) => new RegExp(`^/rides/${id}${rest}$`);

export const riderAllow: Record<string, RegExp[]> = {
  GET: [
    /^\/auth\/me$/, /^\/config$/, /^\/me\/state$/,
    /^\/ride-classes$/, /^\/rides\/booking-rules$/, /^\/rides\/intercity-cities$/, /^\/airports$/, /^\/airlines$/,
    /^\/deliveries\/config$/,
    /^\/rides$/, /^\/rides\/active$/, /^\/rides\/series$/,
    ride(""), ride("/offers"), ride("/pin"), ride("/payment"), ride("/timeline"), ride("/receipt"), ride("/proof-of-delivery"), ride("/cancellation-preview"), ride("/contact"), ride("/messages"), ride("/flight"),
    new RegExp(`^/rides/series/${id}$`),
    /^\/ratings\/tags$/,
    /^\/wallet$/, /^\/wallet\/transactions$/, /^\/wallet\/topups$/, new RegExp(`^/wallet/topups/${id}$`),
    /^\/places$/, /^\/places\/recent$/,
    /^\/safety\/center$/, /^\/safety\/emergency-contacts$/, /^\/safety\/sos\/active$/, new RegExp(`^/safety/sos/${id}$`),
    /^\/issues$/, /^\/issues\/categories$/, new RegExp(`^/issues/${id}$`),
    /^\/support\/home$/, /^\/support\/contact$/,
    /^\/notifications$/, /^\/notifications\/unread-count$/,
    /^\/rides\/favorite-drivers$/, /^\/rides\/scheduled$/,
  ],
  POST: [
    /^\/rides\/estimate$/, /^\/rides$/, /^\/deliveries\/estimate$/, /^\/deliveries\/package\/check$/,
    /^\/rides\/passengers$/, new RegExp(`^/rides/passengers/${id}/otp/(verify|resend)$`),
    new RegExp(`^/rides/${id}/offers/${id}/(accept|confirm|ignore)$`),
    ride("/cancel"), ride("/retry"), ride("/report"), ride("/match-check"), ride("/pin"), ride("/pin/regenerate"),
    ride("/payment"), ride("/payment/cancel"), ride("/share"), ride("/rating"), ride("/receipt/share"), ride("/messages"),
    new RegExp(`^/rides/${id}/issues$`), new RegExp(`^/rides/${id}/lost-item$`),
    /^\/wallet\/topup$/,
    /^\/places$/,
    /^\/safety\/emergency-contacts$/, new RegExp(`^/safety/emergency-contacts/${id}/(verify|resend-code)$`),
    /^\/safety\/sos$/, new RegExp(`^/safety/sos/${id}/(cancel|end|location)$`), /^\/safety\/reports$/,
    /^\/issues$/,
    /^\/rides\/favorite-drivers$/,
  ],
  PATCH: [/^\/me$/, new RegExp(`^/places/${id}$`), new RegExp(`^/safety/emergency-contacts/${id}$`), new RegExp(`^/rides/series/${id}$`)],
  DELETE: [new RegExp(`^/rides/favorite-drivers/${id}$`), ride("/share"), ride("/offers/selected"), new RegExp(`^/places/${id}$`), new RegExp(`^/safety/emergency-contacts/${id}$`), new RegExp(`^/rides/series/${id}$`)],
};
