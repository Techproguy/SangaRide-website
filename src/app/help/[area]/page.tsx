import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HelpAreaPage } from "@/components/help/HelpPages";
import { helpAreas, type HelpArea } from "@/lib/help";

// Unknown areas are answered with a 404 by src/proxy.ts before rendering.
export function generateStaticParams() {
  return helpAreas.map((a) => ({ area: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ area: string }> }): Promise<Metadata> {
  const { area } = await params;
  const info = helpAreas.find((a) => a.id === area);
  return info ? { title: info.title, description: info.text } : {};
}

export default async function HelpAreaRoute({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  if (!helpAreas.some((a) => a.id === area)) notFound();
  return <HelpAreaPage area={area as HelpArea} />;
}
