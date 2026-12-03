import { TripHeader } from "@/components/trips/trip-header";
import { ExpenseForm } from "@/components/expenses/expense-form";

export default async function NewExpensePage({
  params,
}: PageProps<"/trips/[tripId]/expenses/new">) {
  const { tripId } = await params;

  return (
    <>
      <TripHeader title="Новый расход" />
      <div className="mx-auto max-w-lg p-4 md:p-6">
        <ExpenseForm tripId={tripId} />
      </div>
    </>
  );
}
