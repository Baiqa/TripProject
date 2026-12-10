"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";

type MemberRole = "member" | "observer";

/**
 * MEM-05/06/07: мутации участников. Все идут через RPC — BR-09 и права
 * проверяет база, UI лишь заранее блокирует заведомо невозможные действия.
 *
 * После успеха инвалидируем всё под ключом поездки (участники, балансы,
 * расходы — статус участника виден везде) и списки поездок (число участников).
 */
export function useMemberMutations(tripId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.trip.detail(tripId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.trips.lists() }),
    ]);
  };

  const changeRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: MemberRole }) => {
      const { error } = await supabase.rpc("change_member_role", {
        p_trip_id: tripId,
        p_user_id: userId,
        p_role: role,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const removeMember = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc("remove_member", { p_trip_id: tripId, p_user_id: userId });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const leaveTrip = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("leave_trip", { p_trip_id: tripId });
      if (error) throw error;
    },
    // После выхода данные поездки недоступны (RLS) — только список поездок.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.trips.lists() }),
  });

  return { changeRole, removeMember, leaveTrip };
}
