"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  LayoutDashboard,
  Map,
  Receipt,
  Scale,
  Settings,
  Users,
} from "lucide-react";
import { MemberAvatar } from "@/components/common/member-avatar";
import { Logo } from "@/components/nav/logo";
import { useCurrentUserProfile } from "@/hooks/use-current-user";
import { formatDate } from "@/lib/format-date";
import { queryKeys } from "@/lib/query-keys";
import { createClient } from "@/lib/supabase/client";
import { getTrip } from "@/lib/supabase/trip-data";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "", label: "Обзор", icon: LayoutDashboard },
  { href: "/itinerary", label: "Маршрут", icon: Map },
  { href: "/expenses", label: "Расходы", icon: Receipt },
  { href: "/balances", label: "Балансы", icon: Scale },
  { href: "/members", label: "Участники", icon: Users },
  { href: "/settings", label: "Настройки", icon: Settings },
] as const;

function isActive(pathname: string, tripBase: string, href: string) {
  const target = `${tripBase}${href}`;
  return href === "" ? pathname === target : pathname.startsWith(target);
}

export function TripNav({ tripId }: { tripId: string }) {
  const pathname = usePathname();
  const tripBase = `/trips/${tripId}`;
  const { userId, displayName } = useCurrentUserProfile();
  // Тот же ключ, что и у страниц поездки, — запрос не дублируется.
  const { data: trip } = useQuery({
    queryKey: queryKeys.trip.detail(tripId),
    queryFn: () => getTrip(createClient(), tripId),
  });

  return (
    <>
      {/* Десктоп — боковое меню */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-sidebar md:flex">
        <div className="flex h-16 items-center px-5">
          <Logo />
        </div>

        <div className="flex flex-col gap-4 px-3 pt-2">
          <Link
            href="/trips"
            className="inline-flex items-center gap-2 px-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Все поездки
          </Link>

          <div className="rounded-xl bg-accent/60 px-3 py-3">
            <p className="line-clamp-2 font-heading text-sm font-semibold">{trip?.title ?? "…"}</p>
            {trip && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" />
                {formatDate(trip.start_date)} – {formatDate(trip.end_date)}
              </p>
            )}
          </div>

          <nav className="flex flex-col gap-0.5">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, tripBase, item.href);
              return (
                <Link
                  key={item.href}
                  href={`${tripBase}${item.href}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <Link
          href="/profile"
          className="mx-3 mt-auto mb-4 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted"
        >
          <MemberAvatar name={displayName} seed={userId ?? undefined} size="sm" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{displayName ?? "Профиль"}</span>
        </Link>
      </aside>

      {/* Мобильные — верхняя панель с названием поездки */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/85 px-2 backdrop-blur md:hidden">
        <Link
          href="/trips"
          aria-label="Все поездки"
          className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <p className="min-w-0 flex-1 truncate font-heading text-base font-semibold">{trip?.title ?? ""}</p>
        <Link href="/profile" aria-label="Профиль" className="rounded-full p-1">
          <MemberAvatar name={displayName} seed={userId ?? undefined} size="sm" />
        </Link>
      </header>

      {/* Мобильные — нижняя панель со всеми разделами */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 backdrop-blur md:hidden">
        <div className="flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, tripBase, item.href);
            return (
              <Link
                key={item.href}
                href={`${tripBase}${item.href}`}
                aria-current={active ? "page" : undefined}
                data-testid={`nav-${item.href === "" ? "overview" : item.href.slice(1)}`}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center gap-1 pt-2 pb-1.5 text-[10px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                    active && "bg-primary/10",
                  )}
                >
                  <item.icon className="size-5" />
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
