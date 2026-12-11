"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AppHeader } from "@/components/nav/app-header";
import { Check } from "lucide-react";
import { MemberAvatar } from "@/components/common/member-avatar";
import { ListSkeleton } from "@/components/common/loading-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { useCurrentUserProfile } from "@/hooks/use-current-user";
import { queryKeys } from "@/lib/query-keys";

export default function ProfilePage() {
  const { userId, displayName } = useCurrentUserProfile();
  const [email, setEmail] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  if (!userId || displayName === null) {
    return (
      <>
        <AppHeader />
        <div className="mx-auto w-full max-w-2xl px-4 py-8 md:px-8 md:py-10">
          <ListSkeleton rows={1} />
        </div>
      </>
    );
  }

  return <ProfileForm userId={userId} initialDisplayName={displayName} email={email} />;
}

function ProfileForm({
  userId,
  initialDisplayName,
  email,
}: {
  userId: string;
  initialDisplayName: string;
  email: string;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(initialDisplayName);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const supabase = createClient();
      const { error } = await supabase.from("profiles").update({ display_name: name }).eq("id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.currentUser.profile(userId) });
    },
  });

  return (
    <>
      <AppHeader />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 md:px-8 md:py-10">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Профиль</h1>
          <p className="mt-1 text-sm text-muted-foreground">Так вас видят другие участники поездок</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Аккаунт</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <MemberAvatar name={name} seed={userId} size="lg" />
              <Button variant="outline" size="sm" disabled data-testid="upload-avatar">
                Загрузить аватар
              </Button>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="profile-name">Отображаемое имя</Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                data-testid="profile-name"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="profile-email">Email</Label>
              <Input id="profile-email" value={email} disabled data-testid="profile-email" />
            </div>

            {saveMutation.isError && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert" data-testid="profile-error">
                Не удалось сохранить профиль.
              </p>
            )}

            <div className="flex items-center justify-end gap-3 border-t pt-4">
              {saveMutation.isSuccess && !saveMutation.isPending && (
                <span className="inline-flex items-center gap-1 text-sm text-success">
                  <Check className="size-4" />
                  Сохранено
                </span>
              )}
              <Button
                disabled={saveMutation.isPending || name.trim() === ""}
                onClick={() => saveMutation.mutate()}
                data-testid="save-profile"
              >
                Сохранить
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
