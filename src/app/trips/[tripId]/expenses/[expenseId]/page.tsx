import type { Metadata } from "next";
import { TripHeader } from "@/components/trips/trip-header";
import { ExpenseForm } from "@/components/expenses/expense-form";

export const metadata: Metadata = { title: "Редактирование расхода" };

export default async function EditExpensePage({
  params,
}: PageProps<"/trips/[tripId]/expenses/[expenseId]">) {
  const { tripId, expenseId } = await params;

  return (
    <>
      <TripHeader title="Изменить расход" backHref={`/trips/${tripId}/expenses`} backLabel="К расходам" />
      <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-8">
        <div className="max-w-2xl">
          <ExpenseForm tripId={tripId} expenseId={expenseId} />
        </div>
      </div>
    </>
  );
}
