"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPinned, Plus, Receipt, Scale, Users, Wallet } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/common/empty-state";
import { MemberAvatar } from "@/components/common/member-avatar";
import { SignedAmount } from "@/components/common/signed-amount";
import { ListSkeleton } from "@/components/common/loading-state";
import { ITINERARY_TYPE_LABEL, ItineraryTypeIcon } from "@/components/itinerary/itinerary-labels";
import { TripHeader, TripPageBody } from "@/components/trips/trip-header";
import { CategoryBreakdown } from "@/components/trips/category-breakdown";
import { TripProgressBadge } from "@/components/trips/trip-progress-badge";
import { createClient } from "@/lib/supabase/client";
import { getItineraryItems, getTrip, getTripExpenses } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { useTripBalances } from "@/hooks/use-trip-balances";
import { useCurrentUserId } from "@/hooks/use-current-user";
import { formatDate, formatDateTime } from "@/lib/format-date";
import { formatMoney, summarizeByCategory } from "@/lib/money";
import type { ItineraryItemType } from "@/lib/validation/itinerary";

function StatCard({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Wallet;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Card size="sm" className="gap-2">
      <CardContent className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          {children}
        </div>
      </CardContent>
    </Card>
  );
}

export function TripOverview({ tripId }: { tripId: string }) {
  const supabase = createClient();
  const userId = useCurrentUserId();
  const { members, balances } = useTripBalances(tripId);

  const { data: trip, isError: tripError } = useQuery({
    queryKey: queryKeys.trip.detail(tripId),
    queryFn: () => getTrip(supabase, tripId),
  });

  const { data: expenses } = useQuery({
    queryKey: queryKeys.expenses.list(tripId),
    queryFn: () => getTripExpenses(supabase, tripId),
  });

  const { data: itineraryItems } = useQuery({
    queryKey: queryKeys.itinerary.list(tripId),
    queryFn: () => getItineraryItems(supabase, tripId),
  });

  // RLS не отдаёт поездку постороннему — .single() падает, показываем понятное сообщение.
  if (tripError) {
    return (
      <TripPageBody>
        <EmptyState
          icon={MapPinned}
          title="Поездка не найдена"
          description="Возможно, её удалили или у вас нет к ней доступа."
          action={
            <Link href="/trips" className={buttonVariants({ variant: "outline" })}>
              К моим поездкам
            </Link>
          }
          data-testid="trip-not-found"
        />
      </TripPageBody>
    );
  }
  if (!trip) {
    return (
      <TripPageBody>
        <ListSkeleton rows={3} />
      </TripPageBody>
    );
  }

  const activeMembers = members.filter((m) => m.status === "active");
  const myRole = activeMembers.find((m) => m.user_id === userId)?.role;
  const canAddExpense = myRole === "organizer" || myRole === "member";
  const totalExpensesMinor = (expenses ?? []).reduce((sum, e) => sum + e.amount_base_minor, 0);
  const categoryTotals = summarizeByCategory(
    (expenses ?? []).map((e) => ({ category: e.category, amountBaseMinor: e.amount_base_minor })),
  );
  const personalBalance = userId ? balances[userId] ?? 0 : 0;
  const upcomingItems = [...(itineraryItems ?? [])]
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .slice(0, 3);

  return (
    <>
      <TripHeader
        title={trip.title}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span>
              {formatDate(trip.start_date)} – {formatDate(trip.end_date)} · базовая валюта {trip.base_currency}
            </span>
            <TripProgressBadge startDate={trip.start_date} endDate={trip.end_date} />
          </span>
        }
        actions={
          canAddExpense && (
            <Link href={`/trips/${tripId}/expenses/new`} className={buttonVariants({})}>
              <Plus />
              Добавить расход
            </Link>
          )
        }
      />

      <TripPageBody>
        {trip.description && (
          <p className="max-w-2xl text-sm whitespace-pre-line text-muted-foreground">{trip.description}</p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard icon={Wallet} label="Общие расходы">
            <p className="font-heading text-xl font-bold tabular-nums" data-testid="trip-total-expenses">
              {formatMoney(totalExpensesMinor, trip.base_currency)}
            </p>
          </StatCard>
          <StatCard icon={Scale} label="Ваш баланс">
            <SignedAmount
              amountMinor={personalBalance}
              currency={trip.base_currency}
              className="font-heading text-xl font-bold"
              data-testid="trip-personal-balance"
            />
          </StatCard>
          <StatCard icon={Users} label="Участники">
            <p className="font-heading text-xl font-bold">{activeMembers.length}</p>
          </StatCard>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Ближайшее в маршруте</CardTitle>
              <Link
                href={`/trips/${tripId}/itinerary`}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Весь маршрут
                <ArrowRight className="size-4" />
              </Link>
            </CardHeader>
            <CardContent>
              {upcomingItems.length === 0 ? (
                <EmptyState
                  compact
                  icon={MapPinned}
                  title="Маршрут пока пуст"
                  description="Добавьте перелёты, жильё и активности — они появятся здесь."
                />
              ) : (
                <ul className="flex flex-col gap-1">
                  {upcomingItems.map((item) => {
                    return (
                      <li key={item.id} className="flex items-center gap-3 rounded-lg py-2">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <ItineraryTypeIcon type={item.type} className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{item.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {ITINERARY_TYPE_LABEL[item.type as ItineraryItemType] ?? item.type}
                            {item.place && ` · ${item.place}`}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(item.starts_at)}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Участники</CardTitle>
              <Link
                href={`/trips/${tripId}/members`}
                className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Все
                <ArrowRight className="size-4" />
              </Link>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-2.5">
                {activeMembers.map((member) => (
                  <li key={member.user_id} className="flex items-center gap-3">
                    <MemberAvatar name={member.display_name} seed={member.user_id} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {member.display_name}
                      {member.user_id === userId && <span className="font-normal text-muted-foreground"> (вы)</span>}
                    </span>
                    <SignedAmount
                      amountMinor={balances[member.user_id] ?? 0}
                      currency={trip.base_currency}
                      className="text-sm"
                    />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <CategoryBreakdown totals={categoryTotals} currency={trip.base_currency} />

        <Link
          href={`/trips/${tripId}/balances`}
          className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-xs transition-colors hover:bg-muted/60"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Receipt className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Кто кому должен</p>
            <p className="text-xs text-muted-foreground">Рекомендованные переводы, чтобы закрыть все долги</p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground" />
        </Link>
      </TripPageBody>
    </>
  );
}
