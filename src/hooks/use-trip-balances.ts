"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { getExpenseSplits, getTripExpenses, getTripMembers, getTripSettlements } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { calculateBalances } from "@/lib/money";

/**
 * BAL-01: баланс каждого участника (BR-05), посчитанный из реальных
 * расходов/долей/переводов. Общий хук для members и balances страниц,
 * чтобы не делать одинаковый расчёт дважды.
 */
export function useTripBalances(tripId: string) {
  const supabase = createClient();

  const membersQuery = useQuery({
    queryKey: queryKeys.tripMembers.list(tripId),
    queryFn: () => getTripMembers(supabase, tripId),
  });

  const dataQuery = useQuery({
    queryKey: queryKeys.balances.detail(tripId),
    queryFn: async () => {
      const expenses = await getTripExpenses(supabase, tripId);
      const splits = await getExpenseSplits(supabase, expenses.map((e) => e.id));
      const settlements = await getTripSettlements(supabase, tripId);
      return { expenses, splits, settlements };
    },
  });

  const members = membersQuery.data ?? [];
  const activeMemberIds = members.filter((m) => m.status === "active").map((m) => m.user_id);

  const balances = dataQuery.data
    ? calculateBalances(
        activeMemberIds,
        dataQuery.data.expenses.map((e) => ({ payerId: e.payer_id, amountBaseMinor: e.amount_base_minor })),
        dataQuery.data.splits.map((s) => ({ userId: s.user_id, shareMinor: s.share_minor })),
        dataQuery.data.settlements.map((s) => ({
          fromUserId: s.from_user,
          toUserId: s.to_user,
          amountMinor: s.amount_minor,
        })),
      )
    : {};

  return {
    members,
    balances,
    settlements: dataQuery.data?.settlements ?? [],
    isLoading: membersQuery.isLoading || dataQuery.isLoading,
  };
}
