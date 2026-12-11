"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { resetRequestSchema, type ResetRequestInput } from "@/lib/validation/auth";

// useSearchParams() требует Suspense, иначе `next build` падает на пререндере.
export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetRequestForm />
    </Suspense>
  );
}

function ResetRequestForm() {
  const searchParams = useSearchParams();
  const linkError = searchParams.get("error") === "link";
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetRequestInput>({ resolver: zodResolver(resetRequestSchema) });

  async function onSubmit(values: ResetRequestInput) {
    setFormError(null);
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password/update`;
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, { redirectTo });

    // Не сообщаем, существует ли аккаунт: иначе форму можно использовать
    // для перебора зарегистрированных email. Ошибку показываем только
    // при лимите запросов — тут пользователю действительно нужно подождать.
    if (error?.status === 429) {
      setFormError("Слишком много запросов. Попробуйте через минуту");
      return;
    }
    setSent(true);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Восстановление пароля</CardTitle>
        <CardDescription>Отправим ссылку для сброса пароля на почту</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {linkError && !sent && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert" data-testid="reset-link-error">
            Ссылка недействительна или устарела. Запросите новую.
          </p>
        )}
        {sent ? (
          <p className="text-sm" data-testid="reset-sent-message">
            Если аккаунт с таким email существует, мы отправили на него письмо со ссылкой для сброса пароля.
          </p>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                data-testid="reset-email"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-destructive" data-testid="reset-email-error">
                  {errors.email.message}
                </p>
              )}
            </div>
            {formError && (
              <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert" data-testid="reset-form-error">
                {formError}
              </p>
            )}
            <Button size="lg" className="w-full" type="submit" disabled={isSubmitting} data-testid="reset-submit">
              Отправить ссылку
            </Button>
          </form>
        )}
        <p className="text-center text-sm text-muted-foreground">
          Вспомнили пароль?{" "}
          <Link href="/login" className="font-medium text-foreground hover:underline">
            Войти
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
