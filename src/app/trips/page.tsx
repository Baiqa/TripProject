"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/nav/app-header";
import { buttonVariants } from "@/components/ui/button";
import { CalendarDays, Luggage, Plus, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/empty-state";
import { SignedAmount } from "@/components/common/signed-amount";
import { createClient } from "@/lib/supabase/client";
import { getUserTripSummaries, type UserTripSummary } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { useCurrentUserId } from "@/hooks/use-current-user";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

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
  { status: "current", title: "Сейчас в пути" },
  { status: "upcoming", title: "Предстоящие" },
  { status: "past", title: "Прошедшие" },
];

const STATUS_STYLE: Record<TripStatus, { label: string; className: string; band: string }> = {
  current: {
    label: "Идёт сейчас",
    className: "bg-success/15 text-success",
    band: "from-emerald-400/80 to-teal-500/80",
  },
  upcoming: {
    label: "Скоро",
    className: "bg-primary/10 text-primary",
    band: "from-sky-400/80 to-indigo-500/70",
  },
  past: {
    label: "Завершена",
    className: "bg-muted text-muted-foreground",
    band: "from-slate-300 to-slate-400/80",
  },
};

function membersLabel(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} участник`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} участника`;
  return `${count} участников`;
}

function TripCard({ trip }: { trip: UserTripSummary }) {
  const status = tripStatus(trip);
  const style = STATUS_STYLE[status];

  return (
    <Link
      href={`/trips/${trip.id}`}
      data-testid={`trip-card-${trip.id}`}
      className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Card className="h-full gap-0 py-0 transition-all group-hover:-translate-y-0.5 group-hover:shadow-md">
        <div className={cn("h-1.5 bg-gradient-to-r", style.band)} />
        <div className="flex flex-1 flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-lg font-bold">{trip.title}</h3>
            <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium", style.className)}>
              {style.label}
            </span>
          </div>
          <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <CalendarDays className="size-4" aria-hidden />
              {formatDate(trip.start_date)} – {formatDate(trip.end_date)}
            </span>
            <span className="flex items-center gap-2">
              <Users className="size-4" aria-hidden />
              {membersLabel(trip.member_count)}
            </span>
          </div>
          <div className="mt-auto flex items-center justify-between border-t pt-3 text-sm">
            <span className="text-muted-foreground">Ваш баланс</span>
            <SignedAmount amountMinor={trip.personal_balance_minor} currency={trip.base_currency} />
          </div>
        </div>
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
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 md:px-8 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold md:text-3xl">Мои поездки</h1>
            <p className="mt-1 text-sm text-muted-foreground">Маршруты, расходы и балансы ваших путешествий</p>
          </div>
          <Link href="/trips/new" data-testid="new-trip-button" className={buttonVariants({})}>
            <Plus />
            Новая поездка
          </Link>
        </div>

        {(isLoading || userId === null) && !trips && (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="flex flex-col gap-4 rounded-xl border bg-card p-5">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        )}

        {trips && trips.length === 0 && (
          <EmptyState
            icon={Luggage}
            title="Пока нет поездок"
            description="Создайте первую поездку и пригласите друзей или откройте ссылку-приглашение от организатора."
            action={
              <Link href="/trips/new" className={buttonVariants({})}>
                <Plus />
                Создать поездку
              </Link>
            }
          />
        )}

        {trips &&
          GROUPS.map((group) => {
            const groupTrips = trips.filter((t) => tripStatus(t) === group.status);
            if (groupTrips.length === 0) return null;

            return (
              <section key={group.status} className="flex flex-col gap-4">
                <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  {group.title} <span className="font-normal">· {groupTrips.length}</span>
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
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
