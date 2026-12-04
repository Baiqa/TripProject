"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TripHeader } from "@/components/trips/trip-header";
import { createClient } from "@/lib/supabase/client";
import {
  getItineraryItems,
  getTrip,
  getTripMembers,
  getTripSegments,
  type ItineraryItemRow,
} from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";
import { formatDate, formatDateTime } from "@/lib/format-date";
import { useCurrentUserId } from "@/hooks/use-current-user";

const ITINERARY_TYPE_LABEL: Record<string, string> = {
  flight: "Перелёт",
  train: "Поезд",
  bus: "Автобус",
  transfer: "Трансфер",
  accommodation: "Проживание",
  activity: "Активность",
  other: "Другое",
};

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

export function ItineraryView({ tripId }: { tripId: string }) {
  const supabase = createClient();
  const userId = useCurrentUserId();
  const queryClient = useQueryClient();

  const { data: trip } = useQuery({ queryKey: queryKeys.trip.detail(tripId), queryFn: () => getTrip(supabase, tripId) });
  const { data: members } = useQuery({
    queryKey: queryKeys.tripMembers.list(tripId),
    queryFn: () => getTripMembers(supabase, tripId),
  });
  const { data: segments } = useQuery({
    queryKey: queryKeys.segments.list(tripId),
    queryFn: () => getTripSegments(supabase, tripId),
  });
  const { data: items } = useQuery({
    queryKey: queryKeys.itinerary.list(tripId),
    queryFn: () => getItineraryItems(supabase, tripId),
  });

  const [segmentDialogOpen, setSegmentDialogOpen] = useState(false);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);

  if (!trip || !members || !segments || !items) {
    return (
      <>
        <TripHeader title="Маршрут" subtitle="Таймлайн по дням" />
        <p className="p-4 text-sm text-muted-foreground md:p-6">Загрузка…</p>
      </>
    );
  }

  const activeMembers = members.filter((m) => m.status === "active");
  const days = enumerateDates(trip.start_date, trip.end_date);

  function invalidateItinerary() {
    queryClient.invalidateQueries({ queryKey: queryKeys.segments.list(tripId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.itinerary.list(tripId) });
  }

  return (
    <>
      <TripHeader title="Маршрут" subtitle="Таймлайн по дням" />

      <div className="flex flex-col gap-6 p-4 md:p-6">
        <div className="flex flex-wrap justify-end gap-2">
          <AddSegmentDialog
            open={segmentDialogOpen}
            onOpenChange={setSegmentDialogOpen}
            tripId={tripId}
            tripStart={trip.start_date}
            tripEnd={trip.end_date}
            members={activeMembers}
            userId={userId}
            onCreated={invalidateItinerary}
          />
          <AddItemDialog
            open={itemDialogOpen}
            onOpenChange={setItemDialogOpen}
            tripId={tripId}
            segments={segments}
            userId={userId}
            onCreated={invalidateItinerary}
          />
        </div>

        {days.map((day, index) => {
          const activeSegments = segments.filter((s) => day >= s.start_date && day <= s.end_date);
          const dayItems = items.filter((i) => i.starts_at.startsWith(day));

          return (
            <section key={day} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold">
                  День {index + 1} · {formatDate(day)}
                </h2>
                {activeSegments.map((segment) => (
                  <Badge key={segment.id} variant="secondary">
                    {segment.title}
                  </Badge>
                ))}
              </div>

              {dayItems.length === 0 ? (
                <p className="pl-1 text-sm text-muted-foreground">Элементов маршрута нет</p>
              ) : (
                <div className="flex flex-col divide-y rounded-lg border">
                  {dayItems.map((item) => (
                    <ItineraryItemRow key={item.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function ItineraryItemRow({ item }: { item: ItineraryItemRow }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3">
      <div>
        <p className="text-sm font-medium">{item.title}</p>
        <p className="text-xs text-muted-foreground">
          {ITINERARY_TYPE_LABEL[item.type]}
          {item.place && ` · ${item.place}`}
        </p>
      </div>
      <span className="shrink-0 text-xs text-muted-foreground">
        {formatDateTime(item.starts_at)}
        {item.ends_at && ` – ${formatDateTime(item.ends_at)}`}
      </span>
    </div>
  );
}

interface MemberOption {
  user_id: string;
  display_name: string;
}

function AddSegmentDialog({
  open,
  onOpenChange,
  tripId,
  tripStart,
  tripEnd,
  members,
  userId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  tripStart: string;
  tripEnd: string;
  members: MemberOption[];
  userId: string | null;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [place, setPlace] = useState("");
  const [startDate, setStartDate] = useState(tripStart);
  const [endDate, setEndDate] = useState(tripEnd);
  const [memberIds, setMemberIds] = useState<string[]>(members.map((m) => m.user_id));

  function toggleMember(id: string) {
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  }

  const mutation = useMutation({
    mutationFn: async () => {
      const supabase = createClient();
      const { data: segment, error } = await supabase
        .from("segments")
        .insert({ trip_id: tripId, title, place, start_date: startDate, end_date: endDate, created_by: userId! })
        .select()
        .single();
      if (error) throw error;

      if (memberIds.length > 0) {
        const { error: membersError } = await supabase
          .from("segment_members")
          .insert(memberIds.map((user_id) => ({ segment_id: segment.id, user_id })));
        if (membersError) throw membersError;
      }
    },
    onSuccess: () => {
      onCreated();
      onOpenChange(false);
      setTitle("");
      setPlace("");
      setStartDate(tripStart);
      setEndDate(tripEnd);
      setMemberIds(members.map((m) => m.user_id));
    },
  });

  const canSave = title.trim() !== "" && place.trim() !== "" && startDate !== "" && endDate !== "" && endDate >= startDate;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button variant="outline" data-testid="add-segment-button" />}>
        Добавить сегмент
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Новый сегмент</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="segment-title">Название</Label>
            <Input id="segment-title" value={title} onChange={(e) => setTitle(e.target.value)} data-testid="segment-title" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="segment-place">Место</Label>
            <Input id="segment-place" value={place} onChange={(e) => setPlace(e.target.value)} data-testid="segment-place" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="segment-start">Дата начала</Label>
              <Input
                id="segment-start"
                type="date"
                min={tripStart}
                max={tripEnd}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                data-testid="segment-start-date"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="segment-end">Дата окончания</Label>
              <Input
                id="segment-end"
                type="date"
                min={tripStart}
                max={tripEnd}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                data-testid="segment-end-date"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label>Участники сегмента</Label>
            <div className="flex flex-col gap-2 rounded-md border p-3">
              {members.map((m) => (
                <label key={m.user_id} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={memberIds.includes(m.user_id)} onCheckedChange={() => toggleMember(m.user_id)} />
                  {m.display_name}
                </label>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button disabled={!canSave || mutation.isPending} onClick={() => mutation.mutate()} data-testid="segment-submit">
            Создать сегмент
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddItemDialog({
  open,
  onOpenChange,
  tripId,
  segments,
  userId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  segments: { id: string; title: string }[];
  userId: string | null;
  onCreated: () => void;
}) {
  const [type, setType] = useState("other");
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [place, setPlace] = useState("");
  const [segmentId, setSegmentId] = useState<string>("none");

  const mutation = useMutation({
    mutationFn: async () => {
      const supabase = createClient();
      const { error } = await supabase.from("itinerary_items").insert({
        trip_id: tripId,
        segment_id: segmentId === "none" ? null : segmentId,
        type,
        title,
        starts_at: startsAt,
        ends_at: endsAt || null,
        place: place || null,
        created_by: userId!,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      onCreated();
      onOpenChange(false);
      setType("other");
      setTitle("");
      setStartsAt("");
      setEndsAt("");
      setPlace("");
      setSegmentId("none");
    },
  });

  const canSave = title.trim() !== "" && startsAt !== "" && (endsAt === "" || endsAt >= startsAt);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger render={<Button data-testid="add-itinerary-item-button" />}>Добавить элемент маршрута</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Новый элемент маршрута</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="item-title">Название</Label>
            <Input id="item-title" value={title} onChange={(e) => setTitle(e.target.value)} data-testid="item-title" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="item-type">Тип</Label>
              <Select value={type} onValueChange={(v) => setType(v ?? "other")}>
                <SelectTrigger id="item-type" data-testid="item-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ITINERARY_TYPE_LABEL).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="item-segment">Сегмент</Label>
              <Select value={segmentId} onValueChange={(v) => setSegmentId(v ?? "none")}>
                <SelectTrigger id="item-segment" data-testid="item-segment">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Без сегмента</SelectItem>
                  {segments.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="item-starts">Начало</Label>
              <Input
                id="item-starts"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                data-testid="item-starts-at"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="item-ends">Окончание (необязательно)</Label>
              <Input
                id="item-ends"
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                data-testid="item-ends-at"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="item-place">Место</Label>
            <Input id="item-place" value={place} onChange={(e) => setPlace(e.target.value)} data-testid="item-place" />
          </div>
        </div>
        <DialogFooter>
          <Button disabled={!canSave || mutation.isPending} onClick={() => mutation.mutate()} data-testid="item-submit">
            Добавить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
