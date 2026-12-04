import { ItineraryView } from "@/components/itinerary/itinerary-view";

export default async function ItineraryPage({ params }: PageProps<"/trips/[tripId]/itinerary">) {
  const { tripId } = await params;
  return <ItineraryView tripId={tripId} />;
}
