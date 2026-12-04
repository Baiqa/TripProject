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
