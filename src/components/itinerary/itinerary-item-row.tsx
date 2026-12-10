"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format-date";
import type { ItineraryItemRow as ItemRow } from "@/lib/supabase/trip-data";
import type { ItineraryItemType } from "@/lib/validation/itinerary";
import { ITINERARY_TYPE_LABEL } from "./itinerary-labels";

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
    <div className="flex items-center justify-between gap-3 p-3" data-testid="itinerary-item">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium" data-testid="itinerary-item-title">
          {item.title}
        </p>
        <p className="text-xs text-muted-foreground">
          {ITINERARY_TYPE_LABEL[item.type as ItineraryItemType] ?? item.type}
          {item.place && ` · ${item.place}`}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatDateTime(item.starts_at)}
          {item.ends_at && ` – ${formatDateTime(item.ends_at)}`}
        </p>
      </div>
      {canEdit && (
        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" size="icon" aria-label="Изменить элемент" onClick={onEdit} data-testid="edit-item-button">
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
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
