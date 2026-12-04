import { TripSettings } from "@/components/trips/trip-settings";

export default async function TripSettingsPage({ params }: PageProps<"/trips/[tripId]/settings">) {
  const { tripId } = await params;
  return <TripSettings tripId={tripId} />;
}
