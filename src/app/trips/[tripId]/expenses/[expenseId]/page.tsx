import { TripHeader } from "@/components/trips/trip-header";
import { ExpenseForm } from "@/components/expenses/expense-form";

export default async function EditExpensePage({
  params,
}: PageProps<"/trips/[tripId]/expenses/[expenseId]">) {
  const { tripId, expenseId } = await params;

  return (
    <>
      <TripHeader title="Изменить расход" />
      <div className="mx-auto max-w-lg p-4 md:p-6">
        <ExpenseForm tripId={tripId} expenseId={expenseId} />
      </div>
    </>
  );
}
