"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";

export function useCurrentUserId(): string | null {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, []);

  return userId;
}

/** display_name/avatar_url текущего пользователя — для app-header и профиля. */
export function useCurrentUserProfile() {
  const userId = useCurrentUserId();

  const { data } = useQuery({
    queryKey: queryKeys.currentUser.profile(userId ?? ""),
    queryFn: async () => {
      // Client is created inside queryFn, not during render: client pages are
      // also prerendered on the server at build time, where Supabase env vars
      // may be absent (CI). queryFn/effects only run in the browser.
      const supabase = createClient();
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", userId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: userId !== null,
  });

  return { userId, displayName: data?.display_name ?? null, avatarUrl: data?.avatar_url ?? null };
}
