import { TripNav } from "@/components/nav/trip-nav";

export default async function TripLayout({
  children,
  params,
}: LayoutProps<"/trips/[tripId]">) {
  const { tripId } = await params;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <TripNav tripId={tripId} />
      <main className="min-w-0 flex-1 pb-24 md:pb-0">{children}</main>
    </div>
  );
}
