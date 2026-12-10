"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/nav/app-header";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { getUserTripSummaries, type UserTripSummary } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { useCurrentUserId } from "@/hooks/use-current-user";
import { formatDate } from "@/lib/format-date";
import { formatMoney } from "@/lib/money";

type TripStatus = "current" | "upcoming" | "past";

// TRIP-02: текущая — сегодня между датами поездки включительно.
// Локальная календарная дата, не toISOString() — иначе в часовых поясах
// восточнее UTC "сегодня" может съехать на предыдущий день.
function tripStatus(trip: UserTripSummary): TripStatus {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (today < trip.start_date) return "upcoming";
  if (today > trip.end_date) return "past";
  return "current";
}

const GROUPS: { status: TripStatus; title: string }[] = [
  { status: "current", title: "Текущие" },
  { status: "upcoming", title: "Предстоящие" },
  { status: "past", title: "Прошедшие" },
];

function TripCard({ trip }: { trip: UserTripSummary }) {
  const balancePositive = trip.personal_balance_minor >= 0;

  return (
    <Link href={`/trips/${trip.id}`} data-testid={`trip-card-${trip.id}`}>
      <Card className="transition-colors hover:bg-secondary/40">
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2 text-base">{trip.title}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {formatDate(trip.start_date)} – {formatDate(trip.end_date)} · {trip.member_count} участников
          </span>
          {trip.personal_balance_minor !== 0 && (
            <Badge variant={balancePositive ? "default" : "destructive"}>
              {balancePositive ? "+" : ""}
              {formatMoney(trip.personal_balance_minor, trip.base_currency)}
            </Badge>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

export default function TripsPage() {
  const userId = useCurrentUserId();

  const { data: trips, isLoading } = useQuery({
    queryKey: queryKeys.trips.list(userId ?? ""),
    // Create the client lazily (browser only) so build-time prerender works without env vars.
    queryFn: () => getUserTripSummaries(createClient(), userId!),
    enabled: userId !== null,
  });

  return (
    <>
      <AppHeader />
      <div className="mx-auto flex max-w-3xl flex-col gap-8 p-4 md:p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Мои поездки</h1>
          <Link href="/trips/new" data-testid="new-trip-button" className={buttonVariants({})}>
            Новая поездка
          </Link>
        </div>

        {isLoading && <p className="text-sm text-muted-foreground">Загрузка…</p>}

        {trips && trips.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Пока нет поездок. Создайте первую или перейдите по ссылке-приглашению.
          </p>
        )}

        {trips &&
          GROUPS.map((group) => {
            const groupTrips = trips.filter((t) => tripStatus(t) === group.status);
            if (groupTrips.length === 0) return null;

            return (
              <section key={group.status} className="flex flex-col gap-3">
                <h2 className="text-sm font-medium text-muted-foreground">{group.title}</h2>
                <div className="flex flex-col gap-3">
                  {groupTrips.map((trip) => (
                    <TripCard key={trip.id} trip={trip} />
                  ))}
                </div>
              </section>
            );
          })}
      </div>
    </>
  );
}
