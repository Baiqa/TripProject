import type { Metadata } from "next";
import { BalancesList } from "@/components/balances/balances-list";

export const metadata: Metadata = { title: "Балансы" };

export default async function BalancesPage({ params }: PageProps<"/trips/[tripId]/balances">) {
  const { tripId } = await params;
  return <BalancesList tripId={tripId} />;
}
