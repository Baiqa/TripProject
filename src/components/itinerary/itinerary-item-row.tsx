"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format-date";
import type { ItineraryItemRow as ItemRow } from "@/lib/supabase/trip-data";
import type { ItineraryItemType } from "@/lib/validation/itinerary";
import { ITINERARY_TYPE_LABEL, ItineraryTypeIcon } from "./itinerary-labels";

export function ItineraryItemRow({
  item,
  canEdit,
  onEdit,
  onDelete,
}: {
  item: ItemRow;
  canEdit: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3" data-testid="itinerary-item">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        <ItineraryTypeIcon type={item.type} className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" data-testid="itinerary-item-title">
          {item.title}
        </p>
        <p className="text-xs text-muted-foreground">
          {ITINERARY_TYPE_LABEL[item.type as ItineraryItemType] ?? item.type}
          {item.place && ` · ${item.place}`}
        </p>
        <p className="text-xs text-muted-foreground tabular-nums">
          {formatDateTime(item.starts_at)}
          {item.ends_at && ` – ${formatDateTime(item.ends_at)}`}
        </p>
      </div>
      {canEdit && (
        <div className="flex shrink-0 gap-0.5">
          <Button variant="ghost" size="icon-sm" aria-label="Изменить элемент" onClick={onEdit} data-testid="edit-item-button">
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Удалить элемент"
            onClick={onDelete}
            data-testid="delete-item-button"
          >
            <Trash2 />
          </Button>
        </div>
      )}
    </div>
  );
}
