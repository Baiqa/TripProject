"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AppHeader } from "@/components/nav/app-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { useCurrentUserId } from "@/hooks/use-current-user";
import { queryKeys } from "@/lib/query-keys";
import { createTripSchema, type CreateTripInput } from "@/lib/validation/trip";

const CURRENCIES = ["KZT", "USD", "EUR", "RUB", "TRY", "GEL", "UZS", "KGS", "CNY", "AED"];

export default function NewTripPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useCurrentUserId();

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateTripInput>({
    resolver: zodResolver(createTripSchema),
    defaultValues: { title: "", description: "", startDate: "", endDate: "", baseCurrency: "KZT" },
  });

  const mutation = useMutation({
    mutationFn: async (values: CreateTripInput) => {
      const supabase = createClient();
      const { data: trip, error: tripError } = await supabase
        .from("trips")
        .insert({
          title: values.title,
          description: values.description || null,
          start_date: values.startDate,
          end_date: values.endDate,
          base_currency: values.baseCurrency,
          created_by: userId!,
        })
        .select()
        .single();
      if (tripError) throw tripError;

      // TRIP-01: создатель становится организатором — вставка разрешена
      // bootstrap-правилом в trip_members_insert_organizer_or_bootstrap.
      const { error: memberError } = await supabase
        .from("trip_members")
        .insert({ trip_id: trip.id, user_id: userId!, role: "organizer" });
      if (memberError) throw memberError;

      return trip;
    },
    onSuccess: (trip) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.trips.list(userId!) });
      router.push(`/trips/${trip.id}`);
    },
  });

  function onSubmit(values: CreateTripInput) {
    mutation.mutate(values);
  }

  return (
    <>
      <AppHeader />
      <div className="mx-auto flex max-w-lg flex-col gap-6 p-4 md:p-6">
        <h1 className="text-2xl font-semibold">Новая поездка</h1>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Основные параметры</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="title">Название</Label>
                <Input id="title" maxLength={100} data-testid="trip-title" {...register("title")} />
                {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="description">Описание</Label>
                <Textarea
                  id="description"
                  placeholder="Необязательно, до 1000 символов"
                  maxLength={1000}
                  data-testid="trip-description"
                  {...register("description")}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="startDate">Дата начала</Label>
                  <Input id="startDate" type="date" data-testid="trip-start-date" {...register("startDate")} />
                  {errors.startDate && <p className="text-sm text-destructive">{errors.startDate.message}</p>}
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="endDate">Дата окончания</Label>
                  <Input id="endDate" type="date" data-testid="trip-end-date" {...register("endDate")} />
                  {errors.endDate && <p className="text-sm text-destructive">{errors.endDate.message}</p>}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="currency">Базовая валюта</Label>
                <Controller
                  control={control}
                  name="baseCurrency"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={(value) => field.onChange(value ?? "KZT")}>
                      <SelectTrigger id="currency" data-testid="trip-currency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  Нельзя изменить после добавления первого расхода (BR-08)
                </p>
              </div>

              {mutation.isError && (
                <p className="text-sm text-destructive" data-testid="trip-submit-error">
                  Не удалось создать поездку. Проверьте данные и попробуйте снова.
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Link href="/trips" className={buttonVariants({ variant: "outline" })}>
                  Отмена
                </Link>
                <Button type="submit" disabled={mutation.isPending || !userId} data-testid="create-trip-submit">
                  Создать поездку
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </>
  );
}
