"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CalendarDays, UserRound, Users } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Logo } from "@/components/nav/logo";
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

  const {
    data: preview,
    isLoading,
    error,
  } = useQuery({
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
      <InviteShell>
        <Card>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </InviteShell>
    );
  }

  if (error || !preview) {
    return (
      <InviteShell>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Ссылка недействительна</CardTitle>
            <CardDescription>
              Приглашение просрочено, отозвано или не существует. Попросите организатора прислать новое.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/trips" className={buttonVariants({ variant: "outline", className: "w-full" })}>
              Перейти к моим поездкам
            </Link>
          </CardContent>
        </Card>
      </InviteShell>
    );
  }

  const next = `/invite/${token}`;

  return (
    <InviteShell>
      <Card className="gap-0 py-0">
        <div className="bg-gradient-to-br from-primary to-sky-500 px-5 py-6 text-primary-foreground">
          <p className="text-xs font-medium tracking-wide uppercase opacity-80">Вас приглашают в поездку</p>
          <h1 className="mt-1 text-2xl font-bold">{preview.trip_title}</h1>
        </div>
        <CardContent className="flex flex-col gap-4 py-5">
          <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CalendarDays className="size-4" aria-hidden />
              {formatDate(preview.start_date)} – {formatDate(preview.end_date)}
            </li>
            <li className="flex items-center gap-2">
              <UserRound className="size-4" aria-hidden />
              Организатор: {preview.organizer_name}
            </li>
            <li className="flex items-center gap-2">
              <Users className="size-4" aria-hidden />
              Уже в поездке: {preview.member_count}
            </li>
          </ul>

          {userId ? (
            <>
              {joinMutation.isError && (
                <p
                  className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  role="alert"
                  data-testid="join-trip-error"
                >
                  Не удалось присоединиться к поездке.
                </p>
              )}
              <Button
                size="lg"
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
              <Link
                href={`/login?next=${encodeURIComponent(next)}`}
                className={buttonVariants({ size: "lg", className: "w-full" })}
                data-testid="invite-login-button"
              >
                Войти
              </Link>
              <Link
                href={`/register?next=${encodeURIComponent(next)}`}
                className={buttonVariants({ size: "lg", variant: "outline", className: "w-full" })}
                data-testid="invite-register-button"
              >
                Зарегистрироваться
              </Link>
              <p className="text-center text-xs text-muted-foreground">
                После входа или регистрации вы вернётесь на эту страницу.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </InviteShell>
  );
}

function InviteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-gradient-to-b from-accent/60 to-background px-4 py-10">
      <Logo href="/trips" />
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
