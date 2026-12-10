import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().min(1, "Введите email").email("Некорректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export type LoginInput = z.infer<typeof loginSchema>;

// AUTH-01/04: пароль не короче 8 символов, отображаемое имя обязательно.
export const registerSchema = z.object({
  displayName: z.string().min(1, "Введите имя").max(100, "Не длиннее 100 символов"),
  email: z.string().min(1, "Введите email").email("Некорректный email"),
  password: z.string().min(8, "Минимум 8 символов"),
});

export type RegisterInput = z.infer<typeof registerSchema>;

// AUTH-03: запрос ссылки для сброса пароля.
export const resetRequestSchema = z.object({
  email: z.string().min(1, "Введите email").email("Некорректный email"),
});

export type ResetRequestInput = z.infer<typeof resetRequestSchema>;

// AUTH-03: новый пароль — те же правила, что при регистрации (AUTH-01).
export const newPasswordSchema = z
  .object({
    password: z.string().min(8, "Минимум 8 символов"),
    confirmPassword: z.string().min(1, "Повторите пароль"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Пароли не совпадают",
    path: ["confirmPassword"],
  });

export type NewPasswordInput = z.infer<typeof newPasswordSchema>;
