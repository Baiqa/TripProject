import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { calculateBalances } from "@/lib/money";

type Client = SupabaseClient<Database>;

export type TripRow = Database["public"]["Tables"]["trips"]["Row"];
export type ExpenseRow = Database["public"]["Tables"]["expenses"]["Row"];
export type ExpenseSplitRow = Database["public"]["Tables"]["expense_splits"]["Row"];
export type SettlementRow = Database["public"]["Tables"]["settlements"]["Row"];
export type SegmentRow = Database["public"]["Tables"]["segments"]["Row"];
export type SegmentMemberRow = Database["public"]["Tables"]["segment_members"]["Row"];
export type ItineraryItemRow = Database["public"]["Tables"]["itinerary_items"]["Row"];

export interface TripMemberWithProfile {
  user_id: string;
  role: Database["public"]["Tables"]["trip_members"]["Row"]["role"];
  status: Database["public"]["Tables"]["trip_members"]["Row"]["status"];
  joined_at: string;
  display_name: string;
  avatar_url: string | null;
}

/** Данные одной поездки — нужны почти всем страницам trips/[tripId]/*. */
export async function getTrip(supabase: Client, tripId: string): Promise<TripRow> {
  const { data, error } = await supabase.from("trips").select("*").eq("id", tripId).single();
  if (error) throw error;
  return data;
}

/**
 * Участники поездки с профилем (display_name, avatar_url), включая покинувших
 * (BR-10) — вызывающая сторона сама фильтрует по status, если нужны только
 * активные (например, для выбора плательщика в форме расхода).
 */
export async function getTripMembers(supabase: Client, tripId: string): Promise<TripMemberWithProfile[]> {
  const { data, error } = await supabase
    .from("trip_members")
    .select("user_id, role, status, joined_at, profiles(display_name, avatar_url)")
    .eq("trip_id", tripId)
    .order("joined_at", { ascending: true });
  if (error) throw error;

  return data.map((row) => ({
    user_id: row.user_id,
    role: row.role,
    status: row.status,
    joined_at: row.joined_at,
    display_name: row.profiles?.display_name ?? "—",
    avatar_url: row.profiles?.avatar_url ?? null,
  }));
}

export async function getTripExpenses(supabase: Client, tripId: string): Promise<ExpenseRow[]> {
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("trip_id", tripId)
    .order("expense_date", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getExpenseSplits(supabase: Client, expenseIds: string[]): Promise<ExpenseSplitRow[]> {
  if (expenseIds.length === 0) return [];
  const { data, error } = await supabase.from("expense_splits").select("*").in("expense_id", expenseIds);
  if (error) throw error;
  return data;
}

export async function getTripSettlements(supabase: Client, tripId: string): Promise<SettlementRow[]> {
  const { data, error } = await supabase
    .from("settlements")
    .select("*")
    .eq("trip_id", tripId)
    .order("settled_on", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getTripSegments(supabase: Client, tripId: string): Promise<SegmentRow[]> {
  const { data, error } = await supabase
    .from("segments")
    .select("*")
    .eq("trip_id", tripId)
    .order("start_date", { ascending: true });
  if (error) throw error;
  return data;
}

export async function getSegmentMembers(supabase: Client, segmentIds: string[]): Promise<SegmentMemberRow[]> {
  if (segmentIds.length === 0) return [];
  const { data, error } = await supabase.from("segment_members").select("*").in("segment_id", segmentIds);
  if (error) throw error;
  return data;
}

export async function getItineraryItems(supabase: Client, tripId: string): Promise<ItineraryItemRow[]> {
  const { data, error } = await supabase
    .from("itinerary_items")
    .select("*")
    .eq("trip_id", tripId)
    .order("starts_at", { ascending: true });
  if (error) throw error;
  return data;
}

export interface UserTripSummary {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  base_currency: string;
  member_count: number;
  personal_balance_minor: number;
}

/** TRIP-02: список поездок пользователя с числом участников и личным балансом (BR-05). */
export async function getUserTripSummaries(supabase: Client, userId: string): Promise<UserTripSummary[]> {
  const { data: memberships, error } = await supabase
    .from("trip_members")
    .select("trips(id, title, start_date, end_date, base_currency)")
    .eq("user_id", userId)
    .eq("status", "active");
  if (error) throw error;

  const trips = memberships.map((m) => m.trips).filter((t): t is TripRow => t !== null);

  return Promise.all(
    trips.map(async (trip) => {
      const [members, expenses, settlements] = await Promise.all([
        getTripMembers(supabase, trip.id),
        getTripExpenses(supabase, trip.id),
        getTripSettlements(supabase, trip.id),
      ]);
      const splits = await getExpenseSplits(supabase, expenses.map((e) => e.id));
      const activeMemberIds = members.filter((m) => m.status === "active").map((m) => m.user_id);

      const balances = calculateBalances(
        activeMemberIds,
        expenses.map((e) => ({ payerId: e.payer_id, amountBaseMinor: e.amount_base_minor })),
        splits.map((s) => ({ userId: s.user_id, shareMinor: s.share_minor })),
        settlements.map((s) => ({ fromUserId: s.from_user, toUserId: s.to_user, amountMinor: s.amount_minor })),
      );

      return {
        id: trip.id,
        title: trip.title,
        start_date: trip.start_date,
        end_date: trip.end_date,
        base_currency: trip.base_currency,
        member_count: activeMemberIds.length,
        personal_balance_minor: balances[userId] ?? 0,
      };
    }),
  );
}
