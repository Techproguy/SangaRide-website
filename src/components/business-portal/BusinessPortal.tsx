"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { usePortal } from "./PortalProvider";
import { Shell } from "./Shell";
import { CreateBusiness, SignIn } from "./screens/Access";
import { Policies, Reports, Settings, Support } from "./screens/Admin";
import { Approvals } from "./screens/Approvals";
import { BookRide } from "./screens/Book";
import { Money } from "./screens/Money";
import { Overview } from "./screens/Overview";
import { People } from "./screens/People";
import { Rides } from "./screens/Rides";
import { Button, ErrorNote, Loading, portalHref } from "./ui";

function Screen({ path }: { path: string }) {
  switch (path) {
    case "": return <Overview />;
    case "rides": return <Rides />;
    case "rides/book": return <BookRide />;
    case "rides/scheduled": return <Rides scheduledOnly />;
    case "approvals": return <Approvals />;
    case "people": return <People />;
    case "policies": return <Policies />;
    case "money": return <Money view="wallet" />;
    case "money/top-up": return <Money view="top-up" />;
    case "money/statements": return <Money view="statements" />;
    case "reports": return <Reports />;
    case "support": return <Support />;
    case "settings": return <Settings view="profile" />;
    case "settings/verification": return <Settings view="verification" />;
    case "settings/notifications": return <Settings view="notifications" />;
    case "settings/audit": return <Settings view="audit" />;
    default: return null;
  }
}

export function BusinessPortal({ path }: { path: string }) {
  const router = useRouter();
  const { status, error, refresh, signOut } = usePortal();

  useEffect(() => {
    if (status === "signed_out" && path !== "sign-in") router.replace(portalHref("sign-in"));
    if (status === "ready" && path === "sign-in") router.replace(portalHref());
  }, [status, path, router]);

  if (path === "sign-in" || status === "signed_out") return status === "loading" ? <FullLoading /> : <SignIn />;
  if (status === "loading") return <FullLoading />;
  if (status === "no_business") return <CreateBusiness />;
  if (status === "error") {
    return (
      <main className="mx-auto max-w-lg px-4 py-20">
        <ErrorNote error={error ?? "Something went wrong."} />
        <div className="mt-4 flex gap-2"><Button onClick={() => void refresh()}>Try again</Button><Button variant="secondary" onClick={() => void signOut()}>Sign out</Button></div>
      </main>
    );
  }
  return (
    <Shell path={path}>
      {/* Screens read ?ride= / ?member= query parameters. */}
      <Suspense fallback={<Loading />}><Screen path={path} /></Suspense>
    </Shell>
  );
}

function FullLoading() {
  return <div className="flex min-h-dvh items-center justify-center bg-surface"><Loading label="Opening Sanga for Business" /></div>;
}
