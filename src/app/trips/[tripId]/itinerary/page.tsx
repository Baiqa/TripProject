import type { Metadata } from "next";
import { ItineraryView } from "@/components/itinerary/itinerary-view";

export const metadata: Metadata = { title: "Маршрут" };

export default async function ItineraryPage({ params }: PageProps<"/trips/[tripId]/itinerary">) {
  const { tripId } = await params;
  return <ItineraryView tripId={tripId} />;
}
