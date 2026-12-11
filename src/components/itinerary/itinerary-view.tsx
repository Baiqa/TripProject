"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Layers, Plus } from "lucide-react";
import { ListSkeleton } from "@/components/common/loading-state";
import { TripHeader, TripPageBody } from "@/components/trips/trip-header";
import { useCurrentUserId } from "@/hooks/use-current-user";
import { useItineraryData } from "@/hooks/use-itinerary-data";
import { createClient } from "@/lib/supabase/client";
import { deleteItineraryItem, deleteSegment } from "@/lib/supabase/itinerary-mutations";
import type { ItineraryItemRow, SegmentRow } from "@/lib/supabase/trip-data";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";
import { ItemFormDialog } from "./item-form-dialog";
import { ItineraryTimeline } from "./itinerary-timeline";
import { SegmentFormDialog } from "./segment-form-dialog";
import { SegmentList } from "./segment-list";

// key растёт на каждое открытие формы: диалог монтируется заново и берёт свежие defaultValues.
type FormState<T> = { key: number; entity?: T } | null;
type PendingDelete = { kind: "segment"; segment: SegmentRow } | { kind: "item"; item: ItineraryItemRow } | null;

let formKey = 0;

export function ItineraryView({ tripId }: { tripId: string }) {
  const userId = useCurrentUserId();
  const { trip, members, segments, segmentMembers, items, invalidate } = useItineraryData(tripId);

  const [segmentForm, setSegmentForm] = useState<FormState<SegmentRow>>(null);
  const [itemForm, setItemForm] = useState<FormState<ItineraryItemRow>>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete>(null);

  const deleteMutation = useMutation({
    mutationFn: (target: NonNullable<PendingDelete>) => {
      const supabase = createClient();
      return target.kind === "segment"
        ? deleteSegment(supabase, target.segment.id)
        : deleteItineraryItem(supabase, target.item.id);
    },
    onSuccess: () => {
      invalidate();
      setPendingDelete(null);
    },
  });

  if (!trip || !members || !segments || !segmentMembers || !items) {
    return (
      <>
        <TripHeader title="Маршрут" subtitle="План поездки по дням" />
        <TripPageBody>
          <ListSkeleton rows={4} />
        </TripPageBody>
      </>
    );
  }

  // Роли: маршрут меняют организатор и участник, наблюдатель только смотрит (раздел 3 ТЗ).
  const me = members.find((m) => m.user_id === userId && m.status === "active");
  const canEdit = me?.role === "organizer" || me?.role === "member";

  const memberIdsBySegment = new Map<string, string[]>();
  for (const sm of segmentMembers) {
    memberIdsBySegment.set(sm.segment_id, [...(memberIdsBySegment.get(sm.segment_id) ?? []), sm.user_id]);
  }

  function openDelete(target: NonNullable<PendingDelete>) {
    deleteMutation.reset();
    setPendingDelete(target);
  }

  const linkedItemsCount =
    pendingDelete?.kind === "segment" ? items.filter((i) => i.segment_id === pendingDelete.segment.id).length : 0;

  return (
    <>
      <TripHeader
        title="Маршрут"
        subtitle="План поездки по дням"
        actions={
          canEdit && (
            <>
              <Button
                variant="outline"
                onClick={() => setSegmentForm({ key: ++formKey })}
                data-testid="add-segment-button"
              >
                <Layers />
                Сегмент
              </Button>
              <Button onClick={() => setItemForm({ key: ++formKey })} data-testid="add-itinerary-item-button">
                <Plus />
                Элемент маршрута
              </Button>
            </>
          )
        }
      />

      <TripPageBody>

        <SegmentList
          segments={segments}
          memberIdsBySegment={memberIdsBySegment}
          members={members}
          canEdit={canEdit}
          onEdit={(segment) => setSegmentForm({ key: ++formKey, entity: segment })}
          onDelete={(segment) => openDelete({ kind: "segment", segment })}
        />

        <ItineraryTimeline
          tripStart={trip.start_date}
          tripEnd={trip.end_date}
          segments={segments}
          items={items}
          canEdit={canEdit}
          onEditItem={(item) => setItemForm({ key: ++formKey, entity: item })}
          onDeleteItem={(item) => openDelete({ kind: "item", item })}
        />
      </TripPageBody>

      {segmentForm && (
        <SegmentFormDialog
          key={segmentForm.key}
          open
          onOpenChange={(open) => !open && setSegmentForm(null)}
          tripId={tripId}
          tripStart={trip.start_date}
          tripEnd={trip.end_date}
          members={members}
          segment={segmentForm.entity}
          segmentMemberIds={segmentForm.entity ? (memberIdsBySegment.get(segmentForm.entity.id) ?? []) : []}
          onSaved={invalidate}
        />
      )}

      {itemForm && (
        <ItemFormDialog
          key={itemForm.key}
          open
          onOpenChange={(open) => !open && setItemForm(null)}
          tripId={tripId}
          userId={userId}
          segments={segments}
          item={itemForm.entity}
          onSaved={invalidate}
        />
      )}

      <ConfirmDeleteDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={pendingDelete?.kind === "segment" ? "Удалить сегмент?" : "Удалить элемент маршрута?"}
        description={
          pendingDelete?.kind === "segment"
            ? `Сегмент «${pendingDelete.segment.title}» будет удалён. ` +
              (linkedItemsCount > 0
                ? `Привязанные к нему элементы маршрута (${linkedItemsCount}) сохранятся, но без сегмента.`
                : "Привязанных элементов маршрута нет.")
            : `Элемент «${pendingDelete?.kind === "item" ? pendingDelete.item.title : ""}» будет удалён без возможности восстановления.`
        }
        onConfirm={() => pendingDelete && deleteMutation.mutate(pendingDelete)}
        isPending={deleteMutation.isPending}
        errorMessage={deleteMutation.error ? `Не удалось удалить: ${deleteMutation.error.message}` : undefined}
      />
    </>
  );
}
