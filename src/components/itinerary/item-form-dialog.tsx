"use client";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { createItineraryItem, updateItineraryItem } from "@/lib/supabase/itinerary-mutations";
import type { ItineraryItemRow, SegmentRow } from "@/lib/supabase/trip-data";
import {
  ITINERARY_ITEM_TYPES,
  NO_SEGMENT,
  itineraryItemSchema,
  type ItineraryItemInput,
  type ItineraryItemType,
} from "@/lib/validation/itinerary";
import { ITINERARY_TYPE_LABEL } from "./itinerary-labels";

// БД отдаёт timestamp как "YYYY-MM-DDTHH:mm:ss", а datetime-local ждёт "YYYY-MM-DDTHH:mm" (BR-12, без пересчёта зоны).
function toInputDateTime(value: string | null): string {
  return value ? value.replace(" ", "T").slice(0, 16) : "";
}

function itemToDefaults(item?: ItineraryItemRow): ItineraryItemInput {
  if (!item) {
    return {
      type: "other",
      title: "",
      startsAt: "",
      endsAt: "",
      place: "",
      bookingUrl: "",
      note: "",
      segmentId: NO_SEGMENT,
    };
  }
  return {
    type: item.type as ItineraryItemType,
    title: item.title,
    startsAt: toInputDateTime(item.starts_at),
    endsAt: toInputDateTime(item.ends_at),
    place: item.place ?? "",
    bookingUrl: item.booking_url ?? "",
    note: item.note ?? "",
    segmentId: item.segment_id ?? NO_SEGMENT,
  };
}

/** ITEM-01/02: создание (item не передан) и правка элемента маршрута. */
export function ItemFormDialog({
  open,
  onOpenChange,
  tripId,
  userId,
  segments,
  item,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  userId: string | null;
  segments: SegmentRow[];
  item?: ItineraryItemRow;
  onSaved: () => void;
}) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ItineraryItemInput>({
    resolver: zodResolver(itineraryItemSchema),
    defaultValues: itemToDefaults(item),
  });

  const mutation = useMutation({
    mutationFn: (values: ItineraryItemInput) => {
      const supabase = createClient();
      return item
        ? updateItineraryItem(supabase, item.id, values)
        : createItineraryItem(supabase, tripId, userId!, values);
    },
    onSuccess: () => {
      onSaved();
      onOpenChange(false);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item ? "Изменить элемент маршрута" : "Новый элемент маршрута"}</DialogTitle>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit((values) => mutation.mutate(values))}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="item-title">Название</Label>
            <Input id="item-title" maxLength={150} data-testid="item-title" {...register("title")} />
            {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="item-type">Тип</Label>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => field.onChange(v ?? "other")}>
                    <SelectTrigger id="item-type" className="w-full" data-testid="item-type">
                      <SelectValue>{(v: ItineraryItemType) => ITINERARY_TYPE_LABEL[v]}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {ITINERARY_ITEM_TYPES.map((value) => (
                        <SelectItem key={value} value={value}>
                          {ITINERARY_TYPE_LABEL[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="item-segment">Сегмент</Label>
              <Controller
                control={control}
                name="segmentId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => field.onChange(v ?? NO_SEGMENT)}>
                    <SelectTrigger id="item-segment" className="w-full" data-testid="item-segment">
                      <SelectValue>
                        {(v: string) => segments.find((s) => s.id === v)?.title ?? "Без сегмента"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_SEGMENT}>Без сегмента</SelectItem>
                      {segments.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="item-starts">Начало</Label>
              <Input id="item-starts" type="datetime-local" data-testid="item-starts-at" {...register("startsAt")} />
              {errors.startsAt && <p className="text-sm text-destructive">{errors.startsAt.message}</p>}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="item-ends">Окончание (необязательно)</Label>
              <Input id="item-ends" type="datetime-local" data-testid="item-ends-at" {...register("endsAt")} />
              {errors.endsAt && <p className="text-sm text-destructive">{errors.endsAt.message}</p>}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="item-place">Место</Label>
            <Input id="item-place" maxLength={200} data-testid="item-place" {...register("place")} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="item-booking-url">Ссылка на бронь</Label>
            <Input id="item-booking-url" type="url" data-testid="item-booking-url" {...register("bookingUrl")} />
            {errors.bookingUrl && <p className="text-sm text-destructive">{errors.bookingUrl.message}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="item-note">Заметка</Label>
            <Textarea id="item-note" maxLength={1000} data-testid="item-note" {...register("note")} />
          </div>
          {mutation.error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              Не удалось сохранить: {mutation.error.message}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending} data-testid="item-submit">
              {item ? "Сохранить" : "Добавить"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
