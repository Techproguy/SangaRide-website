"use client";

import { Suspense } from "react";
import { Button, ErrorNote, Loading, ToastHost } from "@/components/app-ui/ui";
import { useFleetPortal } from "./FleetProvider";
import { Shell } from "./Shell";
import { Apply, SignIn } from "./screens/Access";
import { Assignments, Earnings, Issues, Reports, Settings, Settlement, Team, Trips } from "./screens/Operations";
import { Overview } from "./screens/Overview";
import { Drivers, Vehicles } from "./screens/Supply";

function Screen({ path }: { path: string }) {
  switch (path) {
    case "": return <Overview />;
    case "drivers": return <Drivers />;
    case "vehicles": return <Vehicles />;
    case "assignments": return <Assignments />;
    case "trips": return <Trips />;
    case "earnings": return <Earnings />;
    case "settlement": return <Settlement />;
    case "issues": return <Issues />;
    case "team": return <Team />;
    case "reports": return <Reports />;
    case "settings": return <Settings view="details" />;
    case "settings/audit": return <Settings view="audit" />;
    default: return null;
  }
}

export function FleetPortal({ path }: { path: string }) {
  const { status, error, refresh, signOut } = useFleetPortal();
  let content;
  if (status === "loading") content = <div className="flex min-h-dvh items-center justify-center bg-surface"><Loading label="Opening the fleet portal" /></div>;
  else if (status === "signed_out" || path === "sign-in" && status !== "ready") content = <SignIn />;
  else if (status === "no_fleet") content = <Apply />;
  else if (status === "error") content = <main className="mx-auto max-w-lg px-4 py-20"><ErrorNote error={error ?? "Something went wrong."} /><div className="mt-4 flex gap-2"><Button onClick={() => void refresh()}>Try again</Button><Button variant="secondary" onClick={() => void signOut()}>Sign out</Button></div></main>;
  else content = <Shell path={path === "sign-in" ? "" : path}><Suspense fallback={<Loading />}><Screen path={path === "sign-in" ? "" : path} /></Suspense></Shell>;
  return <ToastHost>{content}</ToastHost>;
}
