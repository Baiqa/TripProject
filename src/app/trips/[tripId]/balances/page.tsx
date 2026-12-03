import { BalancesList } from "@/components/balances/balances-list";

export default async function BalancesPage({ params }: PageProps<"/trips/[tripId]/balances">) {
  const { tripId } = await params;
  return <BalancesList tripId={tripId} />;
}
