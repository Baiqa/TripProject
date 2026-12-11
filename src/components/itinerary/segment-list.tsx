"use client";

import { CalendarDays, MapPin, Pencil, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format-date";
import type { SegmentRow, TripMemberWithProfile } from "@/lib/supabase/trip-data";

/** SEG-04: список сегментов с составом и кнопками правки/удаления. */
export function SegmentList({
  segments,
  memberIdsBySegment,
  members,
  canEdit,
  onEdit,
  onDelete,
}: {
  segments: SegmentRow[];
  memberIdsBySegment: Map<string, string[]>;
  members: TripMemberWithProfile[];
  canEdit: boolean;
  onEdit: (segment: SegmentRow) => void;
  onDelete: (segment: SegmentRow) => void;
}) {
  if (segments.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">Сегменты</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {segments.map((segment) => {
          // Порядок как в списке участников поездки (по дате вступления), а не случайный порядок из БД.
          const segmentMemberIds = new Set(memberIdsBySegment.get(segment.id) ?? []);
          const names = members.filter((m) => segmentMemberIds.has(m.user_id)).map((m) => m.display_name);
          return (
            <div
              key={segment.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-l-4 border-l-primary/60 bg-card p-4 shadow-xs"
              data-testid="segment-row"
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <p className="truncate font-heading text-sm font-semibold" data-testid="segment-row-title">
                  {segment.title}
                </p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden />
                    {segment.place}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="size-3.5" aria-hidden />
                    {formatDate(segment.start_date)} – {formatDate(segment.end_date)}
                  </span>
                </p>
                <p className="flex items-start gap-1 text-xs text-muted-foreground">
                  <Users className="mt-px size-3.5 shrink-0" aria-hidden />
                  <span data-testid="segment-row-members">{names.join(", ")}</span>
                </p>
              </div>
              {canEdit && (
                <div className="-mt-1 -mr-1 flex shrink-0 gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Изменить сегмент"
                    onClick={() => onEdit(segment)}
                    data-testid="edit-segment-button"
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Удалить сегмент"
                    onClick={() => onDelete(segment)}
                    data-testid="delete-segment-button"
                  >
                    <Trash2 />
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
