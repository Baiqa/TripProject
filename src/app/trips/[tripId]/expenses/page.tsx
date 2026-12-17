import type { Metadata } from "next";
import { ExpensesList } from "@/components/expenses/expenses-list";

export const metadata: Metadata = { title: "Расходы" };

export default async function ExpensesPage({ params }: PageProps<"/trips/[tripId]/expenses">) {
  const { tripId } = await params;
  return <ExpensesList tripId={tripId} />;
}
