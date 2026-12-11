"use client";

import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { createSegment, updateSegment } from "@/lib/supabase/itinerary-mutations";
import type { SegmentRow, TripMemberWithProfile } from "@/lib/supabase/trip-data";
import { makeSegmentSchema, type SegmentInput } from "@/lib/validation/itinerary";

/**
 * SEG-01/02/04: создание (segment не передан) и правка сегмента.
 * Монтируется заново на каждое открытие (key у родителя) — так defaultValues
 * всегда соответствуют редактируемому сегменту.
 */
export function SegmentFormDialog({
  open,
  onOpenChange,
  tripId,
  tripStart,
  tripEnd,
  members,
  segment,
  segmentMemberIds,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  tripStart: string;
  tripEnd: string;
  members: TripMemberWithProfile[];
  segment?: SegmentRow;
  segmentMemberIds: string[];
  onSaved: () => void;
}) {
  const schema = useMemo(() => makeSegmentSchema(tripStart, tripEnd), [tripStart, tripEnd]);
  const activeIds = members.filter((m) => m.status === "active").map((m) => m.user_id);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SegmentInput>({
    resolver: zodResolver(schema),
    defaultValues: segment
      ? {
          title: segment.title,
          place: segment.place,
          startDate: segment.start_date,
          endDate: segment.end_date,
          memberIds: segmentMemberIds,
        }
      : { title: "", place: "", startDate: tripStart, endDate: tripEnd, memberIds: activeIds },
  });

  // BR-10: покинувший участник не выбирается заново, но остаётся видимым в сегменте, где уже состоит.
  const options = members.filter((m) => m.status === "active" || segmentMemberIds.includes(m.user_id));

  const mutation = useMutation({
    mutationFn: async (values: SegmentInput) => {
      const supabase = createClient();
      if (segment) await updateSegment(supabase, segment.id, values);
      else await createSegment(supabase, tripId, values);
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
          <DialogTitle>{segment ? "Изменить сегмент" : "Новый сегмент"}</DialogTitle>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit((values) => mutation.mutate(values))}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="segment-title">Название</Label>
            <Input id="segment-title" maxLength={100} data-testid="segment-title" {...register("title")} />
            {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="segment-place">Место</Label>
            <Input id="segment-place" maxLength={200} data-testid="segment-place" {...register("place")} />
            {errors.place && <p className="text-sm text-destructive">{errors.place.message}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="segment-start">Дата начала</Label>
              <Input
                id="segment-start"
                type="date"
                min={tripStart}
                max={tripEnd}
                data-testid="segment-start-date"
                {...register("startDate")}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="segment-end">Дата окончания</Label>
              <Input
                id="segment-end"
                type="date"
                min={tripStart}
                max={tripEnd}
                data-testid="segment-end-date"
                {...register("endDate")}
              />
            </div>
          </div>
          {errors.startDate && <p className="text-sm text-destructive">{errors.startDate.message}</p>}
          {errors.endDate && <p className="text-sm text-destructive">{errors.endDate.message}</p>}
          <div className="flex flex-col gap-2">
            <Label>Участники сегмента</Label>
            <Controller
              control={control}
              name="memberIds"
              render={({ field }) => (
                <div className="flex flex-col gap-2 rounded-md border p-3">
                  {options.map((m) => (
                    <label key={m.user_id} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={field.value.includes(m.user_id)}
                        disabled={m.status !== "active" && !field.value.includes(m.user_id)}
                        onCheckedChange={(checked) =>
                          field.onChange(
                            checked ? [...field.value, m.user_id] : field.value.filter((id) => id !== m.user_id),
                          )
                        }
                        data-testid={`segment-member-${m.user_id}`}
                      />
                      {m.display_name}
                      {m.status !== "active" && <span className="text-muted-foreground">(покинул)</span>}
                    </label>
                  ))}
                </div>
              )}
            />
            {errors.memberIds && <p className="text-sm text-destructive">{errors.memberIds.message}</p>}
          </div>
          {mutation.error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              Не удалось сохранить: {mutation.error.message}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending} data-testid="segment-submit">
              {segment ? "Сохранить" : "Создать сегмент"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
