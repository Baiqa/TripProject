import { CalendarClock, CalendarCheck2, Plane } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatTripProgress, getTripProgress, localToday } from "@/lib/trips/trip-progress";

const STYLE = {
  upcoming: { icon: CalendarClock, className: "bg-primary/10 text-primary" },
  ongoing: { icon: Plane, className: "bg-emerald-500/12 text-emerald-700" },
  finished: { icon: CalendarCheck2, className: "bg-muted text-muted-foreground" },
} as const;

/** Бейдж «До поездки N дней / Идёт день X из Y / Поездка завершена» на обзоре поездки. */
export function TripProgressBadge({ startDate, endDate }: { startDate: string; endDate: string }) {
  const progress = getTripProgress(startDate, endDate, localToday());
  const { icon: Icon, className } = STYLE[progress.kind];
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", className)}
      data-testid="trip-progress"
    >
      <Icon className="size-3.5" aria-hidden />
      {formatTripProgress(progress)}
    </span>
  );
}
