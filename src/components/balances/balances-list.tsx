"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TripHeader } from "@/components/trips/trip-header";
import { MarkTransferDialog } from "@/components/balances/mark-transfer-dialog";
import { createClient } from "@/lib/supabase/client";
import { getTrip } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { formatMoney, simplifyDebts } from "@/lib/money";
import { formatDate } from "@/lib/format-date";
import { useTripBalances } from "@/hooks/use-trip-balances";
import { useCurrentUserId } from "@/hooks/use-current-user";

export function BalancesList({ tripId }: { tripId: string }) {
  const supabase = createClient();
  const queryClient = useQueryClient();
  const currentUserId = useCurrentUserId();
  const { members, balances, settlements } = useTripBalances(tripId);
  const { data: trip } = useQuery({
    queryKey: queryKeys.trip.detail(tripId),
    queryFn: () => getTrip(supabase, tripId),
  });
  const baseCurrency = trip?.base_currency ?? "KZT";

  const memberById = useMemo(() => new Map(members.map((m) => [m.user_id, m])), [members]);
  const recommended = useMemo(() => simplifyDebts(balances), [balances]);

  const myBalance = currentUserId ? balances[currentUserId] ?? 0 : 0;
  const iOwe = recommended.filter((t) => t.fromUserId === currentUserId);
  const owedToMe = recommended.filter((t) => t.toUserId === currentUserId);

  const me = members.find((m) => m.user_id === currentUserId);

  const cancelMutation = useMutation({
    mutationFn: async (settlementId: string) => {
      const { error } = await supabase.from("settlements").delete().eq("id", settlementId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.balances.detail(tripId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.tripMembers.list(tripId) });
    },
  });

  return (
    <>
      <TripHeader title="Балансы" />

      <div className="flex flex-col gap-6 p-4 md:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Вы должны</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {iOwe.length === 0 ? (
                <p className="text-sm text-muted-foreground">Никому не должны</p>
              ) : (
                iOwe.map((t, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span>{memberById.get(t.toUserId)?.display_name ?? "—"}</span>
                    <span className="font-medium text-destructive">{formatMoney(t.amountMinor, baseCurrency)}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Вам должны</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {owedToMe.length === 0 ? (
                <p className="text-sm text-muted-foreground">Вам никто не должен</p>
              ) : (
                owedToMe.map((t, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span>{memberById.get(t.fromUserId)?.display_name ?? "—"}</span>
                    <span className="font-medium text-emerald-600">{formatMoney(t.amountMinor, baseCurrency)}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Балансы участников</h2>
          <div className="flex flex-col divide-y rounded-lg border">
            {members.map((member) => {
              const balance = balances[member.user_id] ?? 0;
              const positive = balance >= 0;
              return (
                <div
                  key={member.user_id}
                  className="flex items-center justify-between gap-3 p-3"
                  data-testid={`balance-row-${member.user_id}`}
                >
                  <div className="flex items-center gap-2">
                    <Avatar className="size-7">
                      <AvatarFallback className="text-xs">{member.display_name.slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm">{member.display_name}</span>
                    {member.user_id === currentUserId && (
                      <span className="text-xs text-muted-foreground">(вы)</span>
                    )}
                  </div>
                  <span
                    className={`text-sm font-medium ${positive ? "text-emerald-600" : "text-destructive"}`}
                    data-testid="balance-amount"
                  >
                    {positive ? "+" : ""}
                    {formatMoney(balance, baseCurrency)}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Сумма балансов всех участников равна нулю (BR-05): {myBalance >= 0 ? "+" : ""}
            {formatMoney(myBalance, baseCurrency)} — ваш текущий баланс.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Рекомендованные переводы</h2>
          {recommended.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-testid="no-transfers-needed">
              Все расчёты сведены — переводов не требуется
            </p>
          ) : (
            <div className="flex flex-col divide-y rounded-lg border">
              {recommended.map((t, i) => (
                <div key={i} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-sm">
                    {memberById.get(t.fromUserId)?.display_name ?? "—"} → {memberById.get(t.toUserId)?.display_name ?? "—"}
                  </span>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="text-sm font-medium">{formatMoney(t.amountMinor, baseCurrency)}</span>
                    <MarkTransferDialog
                      tripId={tripId}
                      fromUserId={t.fromUserId}
                      toUserId={t.toUserId}
                      fromDisplayName={memberById.get(t.fromUserId)?.display_name ?? "—"}
                      toDisplayName={memberById.get(t.toUserId)?.display_name ?? "—"}
                      defaultAmountMinor={t.amountMinor}
                      baseCurrency={baseCurrency}
                      triggerTestId={`mark-settled-${i}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Отмеченные переводы</h2>
          {settlements.length === 0 ? (
            <p className="text-sm text-muted-foreground">Переводов пока нет</p>
          ) : (
            <div className="flex flex-col divide-y rounded-lg border">
              {settlements.map((s) => {
                const canCancel = s.created_by === currentUserId || me?.role === "organizer";
                return (
                  <div key={s.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm">
                      {memberById.get(s.from_user)?.display_name ?? "—"} → {memberById.get(s.to_user)?.display_name ?? "—"}
                      <span className="text-muted-foreground"> · {formatDate(s.settled_on)}</span>
                    </span>
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="text-sm font-medium">{formatMoney(s.amount_minor, baseCurrency)}</span>
                      {canCancel && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={cancelMutation.isPending}
                          onClick={() => cancelMutation.mutate(s.id)}
                          data-testid={`cancel-settlement-${s.id}`}
                        >
                          Отменить
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <Link href={`/trips/${tripId}/expenses`} className="text-sm text-primary hover:underline">
          Смотреть все расходы
        </Link>
      </div>
    </>
  );
}
