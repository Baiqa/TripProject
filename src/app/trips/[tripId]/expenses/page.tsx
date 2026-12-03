import { ExpensesList } from "@/components/expenses/expenses-list";

export default async function ExpensesPage({ params }: PageProps<"/trips/[tripId]/expenses">) {
  const { tripId } = await params;
  return <ExpensesList tripId={tripId} />;
}
