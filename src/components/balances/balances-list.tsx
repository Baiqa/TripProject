"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CircleCheck } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { MemberAvatar } from "@/components/common/member-avatar";
import { SignedAmount } from "@/components/common/signed-amount";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionTitle, TripHeader, TripPageBody } from "@/components/trips/trip-header";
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

  const totalIOwe = iOwe.reduce((sum, t) => sum + t.amountMinor, 0);
  const totalOwedToMe = owedToMe.reduce((sum, t) => sum + t.amountMinor, 0);
  const nameOf = (id: string) => memberById.get(id)?.display_name ?? "—";

  return (
    <>
      <TripHeader title="Балансы" subtitle="Кто сколько потратил и как рассчитаться" />

      <TripPageBody>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card size="sm">
            <CardHeader className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                <ArrowUpRight className="size-5" aria-hidden />
              </span>
              <div>
                <CardTitle className="text-sm font-medium text-muted-foreground">Вы должны</CardTitle>
                <p className="font-heading text-xl font-bold tabular-nums">{formatMoney(totalIOwe, baseCurrency)}</p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {iOwe.length === 0 ? (
                <p className="text-sm text-muted-foreground">Никому не должны</p>
              ) : (
                iOwe.map((t, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <MemberAvatar name={nameOf(t.toUserId)} seed={t.toUserId} size="xs" />
                      <span className="truncate">{nameOf(t.toUserId)}</span>
                    </span>
                    <span className="font-medium text-destructive tabular-nums">
                      {formatMoney(t.amountMinor, baseCurrency)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
          <Card size="sm">
            <CardHeader className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-success/15 text-success">
                <ArrowDownLeft className="size-5" aria-hidden />
              </span>
              <div>
                <CardTitle className="text-sm font-medium text-muted-foreground">Вам должны</CardTitle>
                <p className="font-heading text-xl font-bold tabular-nums">{formatMoney(totalOwedToMe, baseCurrency)}</p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {owedToMe.length === 0 ? (
                <p className="text-sm text-muted-foreground">Вам никто не должен</p>
              ) : (
                owedToMe.map((t, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <MemberAvatar name={nameOf(t.fromUserId)} seed={t.fromUserId} size="xs" />
                      <span className="truncate">{nameOf(t.fromUserId)}</span>
                    </span>
                    <span className="font-medium text-success tabular-nums">
                      {formatMoney(t.amountMinor, baseCurrency)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <section className="flex flex-col gap-3">
          <SectionTitle>Балансы участников</SectionTitle>
          <div className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
            {members.map((member) => {
              const balance = balances[member.user_id] ?? 0;
              return (
                <div
                  key={member.user_id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                  data-testid={`balance-row-${member.user_id}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MemberAvatar name={member.display_name} seed={member.user_id} size="sm" />
                    <span className="truncate text-sm font-medium">{member.display_name}</span>
                    {member.user_id === currentUserId && (
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">вы</span>
                    )}
                  </div>
                  <SignedAmount
                    amountMinor={balance}
                    currency={baseCurrency}
                    className="shrink-0 text-sm"
                    data-testid="balance-amount"
                  />
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Плюс — вам должны, минус — должны вы. Сумма балансов всех участников всегда равна нулю. Ваш баланс:{" "}
            {myBalance >= 0 ? "+" : ""}
            {formatMoney(myBalance, baseCurrency)}.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle>Рекомендованные переводы</SectionTitle>
          {recommended.length === 0 ? (
            <EmptyState
              compact
              icon={CircleCheck}
              title="Все расчёты сведены"
              description="Переводов не требуется"
              data-testid="no-transfers-needed"
            />
          ) : (
            <div className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
              {recommended.map((t, i) => (
                <div key={i} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <TransferParties fromId={t.fromUserId} toId={t.toUserId} nameOf={nameOf} />
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="font-heading text-base font-bold tabular-nums">
                      {formatMoney(t.amountMinor, baseCurrency)}
                    </span>
                    <MarkTransferDialog
                      tripId={tripId}
                      fromUserId={t.fromUserId}
                      toUserId={t.toUserId}
                      fromDisplayName={nameOf(t.fromUserId)}
                      toDisplayName={nameOf(t.toUserId)}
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
          <SectionTitle>История переводов</SectionTitle>
          {settlements.length === 0 ? (
            <p className="text-sm text-muted-foreground">Отмеченных переводов пока нет</p>
          ) : (
            <div className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
              {settlements.map((s) => {
                const canCancel = s.created_by === currentUserId || me?.role === "organizer";
                return (
                  <div key={s.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-1">
                      <TransferParties fromId={s.from_user} toId={s.to_user} nameOf={nameOf} />
                      <span className="text-xs text-muted-foreground">{formatDate(s.settled_on)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="text-sm font-semibold tabular-nums">{formatMoney(s.amount_minor, baseCurrency)}</span>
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

        <Link
          href={`/trips/${tripId}/expenses`}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          Смотреть все расходы
          <ArrowRight className="size-4" />
        </Link>
      </TripPageBody>
    </>
  );
}

function TransferParties({
  fromId,
  toId,
  nameOf,
}: {
  fromId: string;
  toId: string;
  nameOf: (id: string) => string;
}) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
      <span className="flex items-center gap-1.5">
        <MemberAvatar name={nameOf(fromId)} seed={fromId} size="xs" />
        <span className="font-medium">{nameOf(fromId)}</span>
      </span>
      <ArrowRight className="size-4 text-muted-foreground" aria-label="переводит" />
      <span className="flex items-center gap-1.5">
        <MemberAvatar name={nameOf(toId)} seed={toId} size="xs" />
        <span className="font-medium">{nameOf(toId)}</span>
      </span>
    </span>
  );
}
