"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  BedDouble,
  CarFront,
  Plus,
  Receipt,
  ShoppingBag,
  Ticket,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/common/empty-state";
import { ListSkeleton } from "@/components/common/loading-state";
import { TripHeader, TripPageBody } from "@/components/trips/trip-header";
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

const CATEGORY_ICON: Record<string, LucideIcon> = {
  accommodation: BedDouble,
  transport: CarFront,
  food: UtensilsCrossed,
  activities: Ticket,
  shopping: ShoppingBag,
  other: Receipt,
};

function expensesWord(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "расход";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "расхода";
  return "расходов";
}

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

  const hasExpenses = (expenses ?? []).length > 0;
  const addButton = canAddExpense && (
    <Link href={`/trips/${tripId}/expenses/new`} className={buttonVariants({})} data-testid="new-expense-button">
      <Plus />
      Добавить расход
    </Link>
  );

  return (
    <>
      <TripHeader title="Расходы" subtitle={`${filtered.length} ${expensesWord(filtered.length)}`} actions={addButton} />

      <TripPageBody>
        {hasExpenses && (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Select value={category} items={categoryItems} onValueChange={(v) => setCategory(v ?? "all")}>
              <SelectTrigger className="w-full sm:w-48" data-testid="filter-category">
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
              <SelectTrigger className="w-full sm:w-48" data-testid="filter-payer">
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
        )}

        {!expenses ? (
          <ListSkeleton rows={4} />
        ) : !hasExpenses ? (
          <EmptyState
            icon={Receipt}
            title="Расходов пока нет"
            description="Добавьте первый расход — он разделится между участниками, а балансы пересчитаются автоматически."
            action={
              canAddExpense && (
                <Link href={`/trips/${tripId}/expenses/new`} className={buttonVariants({ variant: "outline" })}>
                  <Plus />
                  Добавить первый расход
                </Link>
              )
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState compact icon={Receipt} title="Ничего не найдено" description="Измените фильтры, чтобы увидеть расходы." />
        ) : (
          <div className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
            {filtered.map((expense) => {
              const payerMember = memberById.get(expense.payer_id);
              const Icon = CATEGORY_ICON[expense.category] ?? Receipt;

              return (
                <Link
                  key={expense.id}
                  href={`/trips/${tripId}/expenses/${expense.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60"
                  data-testid={`expense-row-${expense.id}`}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{expense.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {payerMember?.display_name ?? "—"} · {formatDate(expense.expense_date)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <span className="text-sm font-semibold tabular-nums">
                      {formatMoney(expense.amount_base_minor, baseCurrency)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {CATEGORY_LABEL[expense.category] ?? expense.category}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {expenses && (
          <div className="flex items-center justify-between rounded-xl bg-muted/70 px-4 py-3 text-sm">
            <span className="text-muted-foreground">{category === "all" && payer === "all" ? "Итого" : "Итого по фильтру"}</span>
            <span className="font-heading text-base font-bold tabular-nums" data-testid="expenses-total">
              {formatMoney(total, baseCurrency)}
            </span>
          </div>
        )}
      </TripPageBody>
    </>
  );
}
