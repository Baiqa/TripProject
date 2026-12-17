import type { Metadata } from "next";
import { TripOverview } from "@/components/trips/trip-overview";

export const metadata: Metadata = { title: "Обзор поездки" };

export default async function TripOverviewPage({ params }: PageProps<"/trips/[tripId]">) {
  const { tripId } = await params;
  return <TripOverview tripId={tripId} />;
}
