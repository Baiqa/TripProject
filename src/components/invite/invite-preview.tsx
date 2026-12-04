"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { useCurrentUserId } from "@/hooks/use-current-user";
import { formatDate } from "@/lib/format-date";

interface InvitePreviewRow {
  trip_id: string;
  trip_title: string;
  start_date: string;
  end_date: string;
  organizer_name: string;
  member_count: number;
}

export function InvitePreview({ token }: { token: string }) {
  const router = useRouter();
  const supabase = createClient();
  const userId = useCurrentUserId();

  const { data: preview, isLoading, error } = useQuery({
    queryKey: ["invite-preview", token],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_invite_preview", { p_token: token });
      if (error) throw error;
      return (data as InvitePreviewRow[])[0] ?? null;
    },
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("join_trip_via_invite", { p_token: token });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (tripId) => {
      router.push(`/trips/${tripId}`);
      router.refresh();
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      </div>
    );
  }

  if (error || !preview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-4 dark:bg-black">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>Ссылка недействительна</CardTitle>
            <CardDescription>Приглашение просрочено, отозвано или не существует.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/trips" className="text-sm text-primary hover:underline">
              Перейти к моим поездкам
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const next = `/invite/${token}`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-4 dark:bg-black">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{preview.trip_title}</CardTitle>
          <CardDescription>
            {formatDate(preview.start_date)} – {formatDate(preview.end_date)}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">Организатор: {preview.organizer_name}</p>
          <p className="text-sm text-muted-foreground">Уже {preview.member_count} участников</p>

          {userId ? (
            <>
              {joinMutation.isError && (
                <p className="text-sm text-destructive" data-testid="join-trip-error">
                  Не удалось присоединиться к поездке.
                </p>
              )}
              <Button
                className="w-full"
                disabled={joinMutation.isPending}
                onClick={() => joinMutation.mutate()}
                data-testid="join-trip-button"
              >
                Присоединиться
              </Button>
            </>
          ) : (
            <>
              <Link href={`/login?next=${encodeURIComponent(next)}`} className="w-full">
                <Button className="w-full" data-testid="invite-login-button">
                  Войти
                </Button>
              </Link>
              <Link href={`/register?next=${encodeURIComponent(next)}`} className="w-full">
                <Button className="w-full" variant="outline" data-testid="invite-register-button">
                  Зарегистрироваться
                </Button>
              </Link>
              <p className="text-center text-xs text-muted-foreground">
                После входа или регистрации вы вернётесь на эту страницу (MEM-02).
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
