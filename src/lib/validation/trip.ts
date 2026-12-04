import { z } from "zod";

// TRIP-01: название 1–100, описание до 1000, конец не раньше начала.
export const createTripSchema = z
  .object({
    title: z.string().min(1, "Введите название").max(100, "Не длиннее 100 символов"),
    description: z.string().max(1000, "Не длиннее 1000 символов").optional(),
    startDate: z.string().min(1, "Введите дату начала"),
    endDate: z.string().min(1, "Введите дату окончания"),
    baseCurrency: z.string().min(1),
  })
  .refine((v) => v.endDate >= v.startDate, {
    message: "Дата окончания не может быть раньше даты начала",
    path: ["endDate"],
  });

export type CreateTripInput = z.infer<typeof createTripSchema>;
