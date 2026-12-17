import type { Metadata } from "next";
import { TripSettings } from "@/components/trips/trip-settings";

export const metadata: Metadata = { title: "Настройки поездки" };

export default async function TripSettingsPage({ params }: PageProps<"/trips/[tripId]/settings">) {
  const { tripId } = await params;
  return <TripSettings tripId={tripId} />;
}
