"use client";

import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import type { ItineraryItemRow as ItemRow, SegmentRow } from "@/lib/supabase/trip-data";
import { ItineraryItemRow } from "./itinerary-item-row";

// Парсим и шагаем в UTC: смешивать локальную полночь (new Date("...T00:00:00"))
// с toISOString() (всегда UTC) сдвигает дату на день в часовых поясах восточнее UTC.
function enumerateDates(start: string, end: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (cursor <= last) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

/** SEG-05: таймлайн по дням. */
export function ItineraryTimeline({
  tripStart,
  tripEnd,
  segments,
  items,
  canEdit,
  onEditItem,
  onDeleteItem,
}: {
  tripStart: string;
  tripEnd: string;
  segments: SegmentRow[];
  items: ItemRow[];
  canEdit: boolean;
  onEditItem: (item: ItemRow) => void;
  onDeleteItem: (item: ItemRow) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">По дням</h2>
      <ol className="relative flex flex-col gap-6 border-l-2 border-border pl-5 md:pl-6">
        {enumerateDates(tripStart, tripEnd).map((day, index) => {
          const activeSegments = segments.filter((s) => day >= s.start_date && day <= s.end_date);
          const dayItems = items.filter((i) => i.starts_at.startsWith(day));

          return (
            <li key={day} className="relative flex flex-col gap-2" data-testid={`itinerary-day-${day}`}>
              <span
                aria-hidden
                className={cn(
                  "absolute top-1 -left-[27px] size-3 rounded-full border-2 border-background md:-left-[31px]",
                  dayItems.length > 0 ? "bg-primary" : "bg-border",
                )}
              />
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold">
                  День {index + 1} · {formatDate(day)}
                </h3>
                {activeSegments.map((segment) => (
                  <Badge key={segment.id} variant="secondary">
                    {segment.title}
                  </Badge>
                ))}
              </div>

              {dayItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">Ничего не запланировано</p>
              ) : (
                <div className="flex flex-col divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
                  {dayItems.map((item) => (
                    <ItineraryItemRow
                      key={item.id}
                      item={item}
                      canEdit={canEdit}
                      onEdit={() => onEditItem(item)}
                      onDelete={() => onDeleteItem(item)}
                    />
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
