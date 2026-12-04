"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AppHeader } from "@/components/nav/app-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
        <p className="p-4 text-sm text-muted-foreground md:p-6">Загрузка…</p>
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

  const initials = name ? name.slice(0, 2).toUpperCase() : "—";

  return (
    <>
      <AppHeader />
      <div className="mx-auto flex max-w-md flex-col gap-6 p-4 md:p-6">
        <h1 className="text-2xl font-semibold">Профиль</h1>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Аккаунт</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Avatar className="size-14">
                <AvatarFallback className="text-lg">{initials}</AvatarFallback>
              </Avatar>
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
              <p className="text-sm text-destructive" data-testid="profile-error">
                Не удалось сохранить профиль.
              </p>
            )}

            <div className="flex justify-end">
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
