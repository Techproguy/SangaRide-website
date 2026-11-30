"use client";

import { Suspense } from "react";
import { ToastHost, Loading } from "@/components/app-ui/ui";
import { useRider } from "./RiderProvider";
import { Shell } from "./Shell";
import { AccountScreen, Activity, HelpScreen, SafetyScreen, WalletScreen } from "./screens/AccountArea";
import { Book } from "./screens/Book";
import { Deliver } from "./screens/Deliver";
import { Trip } from "./screens/Trip";

function Screen({ path }: { path: string }) {
  const { status } = useRider();
  // Booking pages show their own sign-in gate; account pages need a session first.
  if (path === "" || path === "sign-in") return <Book />;
  if (path === "deliver") return <Deliver />;
  if (status !== "ready") return <Book />;
  switch (path) {
    case "trip": return <Trip />;
    case "activity": return <Activity />;
    case "wallet": return <WalletScreen />;
    case "safety": return <SafetyScreen />;
    case "support": return <HelpScreen />;
    case "account": return <AccountScreen />;
    default: return null;
  }
}

export function RiderWeb({ path }: { path: string }) {
  return (
    <ToastHost>
      <Shell path={path}>
        <Suspense fallback={<Loading />}><Screen path={path} /></Suspense>
      </Shell>
    </ToastHost>
  );
}
