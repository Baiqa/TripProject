import { TripOverview } from "@/components/trips/trip-overview";

export default async function TripOverviewPage({ params }: PageProps<"/trips/[tripId]">) {
  const { tripId } = await params;
  return <TripOverview tripId={tripId} />;
}
