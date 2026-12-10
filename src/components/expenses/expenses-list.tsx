"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TripHeader } from "@/components/trips/trip-header";
import { createClient } from "@/lib/supabase/client";
import { getTrip, getTripExpenses, getTripMembers } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/format-date";
import { useCurrentUserId } from "@/hooks/use-current-user";

const CATEGORY_LABEL: Record<string, string> = {
  accommodation: "Проживание",
  transport: "Транспорт",
  food: "Еда",
  activities: "Развлечения",
  shopping: "Покупки",
  other: "Прочее",
};

export function ExpensesList({ tripId }: { tripId: string }) {
  const supabase = createClient();
  const currentUserId = useCurrentUserId();
  const [category, setCategory] = useState("all");
  const [payer, setPayer] = useState("all");

  const { data: trip } = useQuery({
    queryKey: queryKeys.trip.detail(tripId),
    queryFn: () => getTrip(supabase, tripId),
  });
  const { data: members } = useQuery({
    queryKey: queryKeys.tripMembers.list(tripId),
    queryFn: () => getTripMembers(supabase, tripId),
  });
  const { data: expenses } = useQuery({
    queryKey: queryKeys.expenses.list(tripId),
    queryFn: () => getTripExpenses(supabase, tripId),
  });

  const memberById = useMemo(() => new Map((members ?? []).map((m) => [m.user_id, m])), [members]);
  // Раздел 3 ТЗ: наблюдатель не добавляет расходы (RPC create_expense тоже отказывает).
  const myRole = currentUserId ? memberById.get(currentUserId)?.role : undefined;
  const canAddExpense = myRole === "organizer" || myRole === "member";
  const payerIds = useMemo(() => [...new Set((expenses ?? []).map((e) => e.payer_id))], [expenses]);

  const filtered = (expenses ?? []).filter(
    (e) => (category === "all" || e.category === category) && (payer === "all" || e.payer_id === payer),
  );
  const total = filtered.reduce((sum, e) => sum + e.amount_base_minor, 0);
  const baseCurrency = trip?.base_currency ?? "KZT";

  const categoryItems = { all: "Все категории", ...CATEGORY_LABEL };
  const payerItems = {
    all: "Все плательщики",
    ...Object.fromEntries(payerIds.map((id) => [id, memberById.get(id)?.display_name ?? "—"])),
  };

  return (
    <>
      <TripHeader title="Расходы" subtitle={`${filtered.length} расходов`} />

      <div className="flex flex-col gap-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Select value={category} items={categoryItems} onValueChange={(v) => setCategory(v ?? "all")}>
              <SelectTrigger className="w-40" data-testid="filter-category">
                <SelectValue placeholder="Категория" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все категории</SelectItem>
                {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={payer} items={payerItems} onValueChange={(v) => setPayer(v ?? "all")}>
              <SelectTrigger className="w-40" data-testid="filter-payer">
                <SelectValue placeholder="Плательщик" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все плательщики</SelectItem>
                {payerIds.map((payerId) => (
                  <SelectItem key={payerId} value={payerId}>
                    {memberById.get(payerId)?.display_name ?? "—"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {canAddExpense && (
            <Link
              href={`/trips/${tripId}/expenses/new`}
              className={buttonVariants({})}
              data-testid="new-expense-button"
            >
              Добавить расход
            </Link>
          )}
        </div>

        <div className="flex flex-col divide-y rounded-lg border">
          {filtered.map((expense) => {
            const payerMember = memberById.get(expense.payer_id);

            return (
              <Link
                key={expense.id}
                href={`/trips/${tripId}/expenses/${expense.id}`}
                className="flex items-center justify-between gap-3 p-3 hover:bg-secondary/40"
                data-testid={`expense-row-${expense.id}`}
              >
                <div className="flex items-center gap-3">
                  <Avatar className="size-8">
                    <AvatarFallback className="text-xs">{payerMember?.display_name.slice(0, 2) ?? "—"}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">{expense.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {payerMember?.display_name ?? "—"} · {formatDate(expense.expense_date)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-sm font-medium">{formatMoney(expense.amount_base_minor, baseCurrency)}</span>
                  <Badge variant="outline">{CATEGORY_LABEL[expense.category] ?? expense.category}</Badge>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 border-t pt-3 text-sm">
          <span className="text-muted-foreground">Итого:</span>
          <span className="font-semibold" data-testid="expenses-total">
            {formatMoney(total, baseCurrency)}
          </span>
        </div>
      </div>
    </>
  );
}
