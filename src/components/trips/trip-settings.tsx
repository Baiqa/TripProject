"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ListSkeleton } from "@/components/common/loading-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TripHeader, TripPageBody } from "@/components/trips/trip-header";
import { createClient } from "@/lib/supabase/client";
import { getTrip, getTripExpenses, type TripRow } from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { useCurrentUserId } from "@/hooks/use-current-user";

/**
 * Загружает поездку и расходы, затем монтирует форму только когда trip
 * готов — initialValues приходят через props, без useEffect (как в
 * ExpenseForm/ExpenseFormFields).
 */
export function TripSettings({ tripId }: { tripId: string }) {
  const supabase = createClient();

  const { data: trip } = useQuery({ queryKey: queryKeys.trip.detail(tripId), queryFn: () => getTrip(supabase, tripId) });
  const { data: expenses } = useQuery({
    queryKey: queryKeys.expenses.list(tripId),
    queryFn: () => getTripExpenses(supabase, tripId),
  });

  if (!trip) {
    return (
      <>
        <TripHeader title="Настройки" subtitle="Параметры поездки и управление ею" />
        <TripPageBody>
          <ListSkeleton rows={2} />
        </TripPageBody>
      </>
    );
  }

  return <TripSettingsForm tripId={tripId} trip={trip} hasExpenses={(expenses ?? []).length > 0} />;
}

function TripSettingsForm({ tripId, trip, hasExpenses }: { tripId: string; trip: TripRow; hasExpenses: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const supabase = createClient();
  const userId = useCurrentUserId();

  const [title, setTitle] = useState(trip.title);
  const [description, setDescription] = useState(trip.description ?? "");
  const [startDate, setStartDate] = useState(trip.start_date);
  const [endDate, setEndDate] = useState(trip.end_date);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("trips")
        .update({ title, description: description || null, start_date: startDate, end_date: endDate })
        .eq("id", tripId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.trip.detail(tripId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.trips.list(userId ?? "") });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("trips").delete().eq("id", tripId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.trips.list(userId ?? "") });
      router.push("/trips");
    },
  });

  return (
    <>
      <TripHeader title="Настройки" subtitle="Параметры поездки и управление ею" />

      <TripPageBody>
        <div className="flex max-w-2xl flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Параметры</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-title">Название</Label>
              <Input
                id="settings-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                data-testid="settings-title"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-description">Описание</Label>
              <Textarea
                id="settings-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                data-testid="settings-description"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="settings-start">Дата начала</Label>
                <Input
                  id="settings-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  data-testid="settings-start-date"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="settings-end">Дата окончания</Label>
                <Input
                  id="settings-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  data-testid="settings-end-date"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-currency">Базовая валюта</Label>
              <Input id="settings-currency" value={trip.base_currency} disabled />
              <p className="text-xs text-muted-foreground">
                {hasExpenses
                  ? "Нельзя изменить — по поездке уже есть расходы"
                  : "Можно изменить, пока нет расходов"}
              </p>
            </div>
            {saveMutation.isError && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert" data-testid="settings-error">
                Не удалось сохранить изменения.
              </p>
            )}
            <div className="flex justify-end border-t pt-4">
              <Button
                disabled={saveMutation.isPending || title.trim() === "" || endDate < startDate}
                onClick={() => saveMutation.mutate()}
                data-testid="save-settings"
              >
                Сохранить
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="ring-destructive/30">
          <CardHeader>
            <CardTitle className="text-base text-destructive">Опасная зона</CardTitle>
            <CardDescription>Удаление поездки нельзя отменить.</CardDescription>
          </CardHeader>
          <CardContent>
            <Dialog>
              <DialogTrigger render={<Button variant="destructive" data-testid="delete-trip-button" />}>
                Удалить поездку
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Удалить поездку «{trip.title}»?</DialogTitle>
                  <DialogDescription>
                    Удалятся все связанные данные: маршрут, расходы, переводы и приглашения.
                    Отменить это действие будет нельзя.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="destructive"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate()}
                    data-testid="confirm-delete-trip"
                  >
                    Удалить безвозвратно
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
        </div>
      </TripPageBody>
    </>
  );
}
