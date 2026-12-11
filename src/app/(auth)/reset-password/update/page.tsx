"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { newPasswordSchema, type NewPasswordInput } from "@/lib/validation/auth";

/**
 * AUTH-03: сюда попадаем из /auth/callback уже с recovery-сессией,
 * поэтому updateUser меняет пароль текущего пользователя без старого пароля.
 */
export default function UpdatePasswordPage() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordInput>({ resolver: zodResolver(newPasswordSchema) });

  async function onSubmit(values: NewPasswordInput) {
    setFormError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: values.password });

    if (error) {
      setFormError(
        error.code === "same_password"
          ? "Новый пароль совпадает со старым"
          : "Не удалось сменить пароль. Запросите ссылку ещё раз",
      );
      return;
    }

    router.push("/trips");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Новый пароль</CardTitle>
        <CardDescription>Придумайте пароль не короче 8 символов</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Новый пароль</Label>
            <Input id="password" type="password" data-testid="new-password" {...register("password")} />
            {errors.password && (
              <p className="text-sm text-destructive" data-testid="new-password-error">
                {errors.password.message}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="confirmPassword">Повторите пароль</Label>
            <Input
              id="confirmPassword"
              type="password"
              data-testid="confirm-password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="text-sm text-destructive" data-testid="confirm-password-error">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
          {formError && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert" data-testid="update-password-form-error">
              {formError}{" "}
              <Link href="/reset-password" className="underline">
                Запросить ссылку
              </Link>
            </p>
          )}
          <Button size="lg" className="w-full" type="submit" disabled={isSubmitting} data-testid="update-password-submit">
            Сохранить пароль
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
