import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { NO_SEGMENT, type ItineraryItemInput, type SegmentInput } from "@/lib/validation/itinerary";

type Client = SupabaseClient<Database>;

// SEG-01/02/04: сегмент и его состав пишутся одной транзакцией через RPC.
export async function createSegment(supabase: Client, tripId: string, values: SegmentInput): Promise<string> {
  const { data, error } = await supabase.rpc("create_segment", {
    p_trip_id: tripId,
    p_title: values.title.trim(),
    p_place: values.place.trim(),
    p_start_date: values.startDate,
    p_end_date: values.endDate,
    p_member_ids: values.memberIds,
  });
  if (error) throw error;
  return data;
}

export async function updateSegment(supabase: Client, segmentId: string, values: SegmentInput): Promise<void> {
  const { error } = await supabase.rpc("update_segment", {
    p_segment_id: segmentId,
    p_title: values.title.trim(),
    p_place: values.place.trim(),
    p_start_date: values.startDate,
    p_end_date: values.endDate,
    p_member_ids: values.memberIds,
  });
  if (error) throw error;
}

// RLS молча отбрасывает запрещённый delete (0 строк, без ошибки), поэтому
// просим вернуть удалённые строки и считаем пустой ответ отказом.
async function deleteById(supabase: Client, table: "segments" | "itinerary_items", id: string): Promise<void> {
  const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("Нет прав на удаление или запись уже удалена");
}

// SEG-04: элементы маршрута сегмента не удаляются — FK on delete set null снимает привязку.
export function deleteSegment(supabase: Client, segmentId: string): Promise<void> {
  return deleteById(supabase, "segments", segmentId);
}

function itemValuesToRow(values: ItineraryItemInput) {
  return {
    type: values.type,
    title: values.title.trim(),
    starts_at: values.startsAt,
    ends_at: values.endsAt || null,
    place: values.place.trim() || null,
    booking_url: values.bookingUrl || null,
    note: values.note.trim() || null,
    segment_id: values.segmentId === NO_SEGMENT ? null : values.segmentId,
  };
}

// ITEM-02
export async function createItineraryItem(
  supabase: Client,
  tripId: string,
  userId: string,
  values: ItineraryItemInput,
): Promise<void> {
  const { error } = await supabase
    .from("itinerary_items")
    .insert({ ...itemValuesToRow(values), trip_id: tripId, created_by: userId });
  if (error) throw error;
}

export async function updateItineraryItem(supabase: Client, itemId: string, values: ItineraryItemInput): Promise<void> {
  const { data, error } = await supabase
    .from("itinerary_items")
    .update(itemValuesToRow(values))
    .eq("id", itemId)
    .select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("Нет прав на изменение или элемент удалён");
}

export function deleteItineraryItem(supabase: Client, itemId: string): Promise<void> {
  return deleteById(supabase, "itinerary_items", itemId);
}
