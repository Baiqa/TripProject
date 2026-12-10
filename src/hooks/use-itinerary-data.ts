"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import {
  getItineraryItems,
  getSegmentMembers,
  getTrip,
  getTripMembers,
  getTripSegments,
} from "@/lib/supabase/trip-data";
import { queryKeys } from "@/lib/query-keys";

/** Все данные страницы маршрута + инвалидация после мутаций маршрута. */
export function useItineraryData(tripId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const trip = useQuery({ queryKey: queryKeys.trip.detail(tripId), queryFn: () => getTrip(supabase, tripId) });
  const members = useQuery({
    queryKey: queryKeys.tripMembers.list(tripId),
    queryFn: () => getTripMembers(supabase, tripId),
  });
  const segments = useQuery({
    queryKey: queryKeys.segments.list(tripId),
    queryFn: () => getTripSegments(supabase, tripId),
  });
  const segmentIds = segments.data?.map((s) => s.id) ?? [];
  const segmentMembers = useQuery({
    queryKey: [...queryKeys.segments.members(tripId), segmentIds],
    queryFn: () => getSegmentMembers(supabase, segmentIds),
    enabled: segments.data !== undefined,
  });
  const items = useQuery({
    queryKey: queryKeys.itinerary.list(tripId),
    queryFn: () => getItineraryItems(supabase, tripId),
  });

  // Удаление сегмента снимает привязку у элементов (on delete set null),
  // поэтому после любой мутации маршрута обновляем и сегменты, и элементы.
  function invalidate() {
    queryClient.invalidateQueries({ queryKey: queryKeys.segments.list(tripId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.segments.members(tripId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.itinerary.list(tripId) });
  }

  return {
    trip: trip.data,
    members: members.data,
    segments: segments.data,
    segmentMembers: segmentMembers.data,
    items: items.data,
    invalidate,
  };
}
