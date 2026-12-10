"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TripHeader } from "@/components/trips/trip-header";
import { createClient } from "@/lib/supabase/client";
import { getItineraryItems, getTrip, getTripExpenses } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { useTripBalances } from "@/hooks/use-trip-balances";
import { useCurrentUserId } from "@/hooks/use-current-user";
import { formatDate, formatDateTime } from "@/lib/format-date";
import { formatMoney } from "@/lib/money";

const ITINERARY_TYPE_LABEL: Record<string, string> = {
  flight: "Перелёт",
  train: "Поезд",
  bus: "Автобус",
  transfer: "Трансфер",
  accommodation: "Проживание",
  activity: "Активность",
  other: "Другое",
};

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
      <p className="p-4 text-sm text-muted-foreground md:p-6" data-testid="trip-not-found">
        Поездка не найдена или у вас нет к ней доступа.
      </p>
    );
  }
  if (!trip) return null;

  const totalExpensesMinor = (expenses ?? []).reduce((sum, e) => sum + e.amount_base_minor, 0);
  const personalBalance = userId ? balances[userId] ?? 0 : 0;
  const upcomingItems = [...(itineraryItems ?? [])]
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .slice(0, 3);

  return (
    <>
      <TripHeader title={trip.title} subtitle={`${formatDate(trip.start_date)} – ${formatDate(trip.end_date)}`} />

      <div className="flex flex-col gap-6 p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-2">
          {members
            .filter((m) => m.status === "active")
            .map((member) => (
              <div key={member.user_id} className="flex items-center gap-2 rounded-full border py-1 pr-3 pl-1">
                <Avatar className="size-6">
                  <AvatarFallback className="text-xs">{member.display_name.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <span className="text-sm">{member.display_name.split(" ")[0]}</span>
              </div>
            ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Общая сумма расходов</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold" data-testid="trip-total-expenses">
              {formatMoney(totalExpensesMinor, trip.base_currency)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Ваш баланс</CardTitle>
            </CardHeader>
            <CardContent
              className={`text-2xl font-semibold ${personalBalance >= 0 ? "text-emerald-600" : "text-destructive"}`}
              data-testid="trip-personal-balance"
            >
              {personalBalance >= 0 ? "+" : ""}
              {formatMoney(personalBalance, trip.base_currency)}
            </CardContent>
          </Card>
        </div>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">Ближайшие элементы маршрута</h2>
            <Link href={`/trips/${tripId}/itinerary`} className="text-sm text-primary hover:underline">
              Весь маршрут
            </Link>
          </div>
          {upcomingItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">Элементов маршрута нет</p>
          ) : (
            <div className="flex flex-col divide-y rounded-lg border">
              {upcomingItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 p-3">
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {ITINERARY_TYPE_LABEL[item.type]}
                      {item.place && ` · ${item.place}`}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(item.starts_at)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
