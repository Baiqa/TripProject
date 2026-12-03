import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;

export type TripRow = Database["public"]["Tables"]["trips"]["Row"];
export type ExpenseRow = Database["public"]["Tables"]["expenses"]["Row"];
export type ExpenseSplitRow = Database["public"]["Tables"]["expense_splits"]["Row"];
export type SettlementRow = Database["public"]["Tables"]["settlements"]["Row"];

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
