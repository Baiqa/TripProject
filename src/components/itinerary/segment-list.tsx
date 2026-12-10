"use client";

import { Pencil, Trash2 } from "lucide-react";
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

  const nameById = new Map(members.map((m) => [m.user_id, m.display_name]));

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold">Сегменты</h2>
      <div className="flex flex-col divide-y rounded-lg border">
        {segments.map((segment) => {
          const names = (memberIdsBySegment.get(segment.id) ?? []).map((id) => nameById.get(id) ?? "—");
          return (
            <div key={segment.id} className="flex items-center justify-between gap-3 p-3" data-testid="segment-row">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" data-testid="segment-row-title">
                  {segment.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {segment.place} · {formatDate(segment.start_date)} – {formatDate(segment.end_date)}
                </p>
                <p className="text-xs text-muted-foreground" data-testid="segment-row-members">
                  {names.join(", ")}
                </p>
              </div>
              {canEdit && (
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Изменить сегмент"
                    onClick={() => onEdit(segment)}
                    data-testid="edit-segment-button"
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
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
