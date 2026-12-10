import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../src/types/database";

/**
 * Подготовка данных для E2E через публичный API Supabase с anon-ключом —
 * ровно те же запросы, что делает браузер, под RLS. service_role не нужен.
 * Сам проверяемый сценарий всегда проходит через UI; API — только для «дано».
 */

type Client = SupabaseClient<Database>;

export interface TestUser {
  id: string;
  email: string;
  password: string;
  name: string;
  client: Client;
}

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set — run \`npx supabase status -o env\` and export it`);
  return value;
}

function newClient(): Client {
  return createClient<Database>(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@e2e.test`;
}

export const TEST_PASSWORD = "e2e-Passw0rd!";

export async function createUser(name: string): Promise<TestUser> {
  const client = newClient();
  const email = uniqueEmail(name.toLowerCase());
  const { data, error } = await client.auth.signUp({
    email,
    password: TEST_PASSWORD,
    options: { data: { display_name: name } },
  });
  if (error || !data.user) throw error ?? new Error("signUp returned no user");
  return { id: data.user.id, email, password: TEST_PASSWORD, name, client };
}

export interface TestTrip {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
}

export async function createTrip(
  organizer: TestUser,
  trip: { title: string; startDate: string; endDate: string },
): Promise<TestTrip> {
  const { data, error } = await organizer.client
    .from("trips")
    .insert({
      title: trip.title,
      start_date: trip.startDate,
      end_date: trip.endDate,
      base_currency: "KZT",
      created_by: organizer.id,
    })
    .select()
    .single();
  if (error) throw error;

  const { error: memberError } = await organizer.client
    .from("trip_members")
    .insert({ trip_id: data.id, user_id: organizer.id, role: "organizer" });
  if (memberError) throw memberError;

  return { id: data.id, ...trip };
}

/** Добавляет пользователя в поездку через приглашение (MEM-01/02), при необходимости меняет роль. */
export async function addMember(
  organizer: TestUser,
  trip: TestTrip,
  user: TestUser,
  role: "member" | "observer" = "member",
): Promise<void> {
  const { data: invite, error } = await organizer.client
    .from("trip_invites")
    .insert({ trip_id: trip.id, created_by: organizer.id })
    .select("token")
    .single();
  if (error) throw error;

  const { error: joinError } = await user.client.rpc("join_trip_via_invite", { p_token: invite.token });
  if (joinError) throw joinError;

  if (role !== "member") {
    // MEM-05: роль меняется только через RPC — прямой UPDATE trip_members закрыт.
    const { error: roleError } = await organizer.client.rpc("change_member_role", {
      p_trip_id: trip.id,
      p_user_id: user.id,
      p_role: role,
    });
    if (roleError) throw roleError;
  }
}

export async function createTripWithMembers(
  title: string,
  names: string[],
  dates = { startDate: "2027-06-01", endDate: "2027-06-08" },
): Promise<{ trip: TestTrip; users: TestUser[] }> {
  const users = await Promise.all(names.map((name) => createUser(name)));
  const [organizer, ...rest] = users;
  const trip = await createTrip(organizer, { title, ...dates });
  for (const user of rest) await addMember(organizer, trip, user);
  return { trip, users };
}
