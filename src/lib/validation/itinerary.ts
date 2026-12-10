import { z } from "zod";

// SEG-01/02/04: одна схема для создания и правки сегмента.
// Даты поездки приходят параметром — граница SEG-01 зависит от конкретной поездки.
// Та же граница проверяется триггером в БД; здесь — чтобы показать ошибку до отправки.
export function makeSegmentSchema(tripStart: string, tripEnd: string) {
  return z
    .object({
      title: z.string().trim().min(1, "Введите название").max(100, "Не длиннее 100 символов"),
      place: z.string().trim().min(1, "Введите место").max(200, "Не длиннее 200 символов"),
      startDate: z.string().min(1, "Введите дату начала"),
      endDate: z.string().min(1, "Введите дату окончания"),
      memberIds: z.array(z.string()).min(1, "Выберите хотя бы одного участника"),
    })
    .refine((v) => v.endDate >= v.startDate, {
      message: "Дата окончания не может быть раньше даты начала",
      path: ["endDate"],
    })
    .refine((v) => v.startDate >= tripStart && v.endDate <= tripEnd, {
      message: "Сегмент должен укладываться в даты поездки",
      path: ["startDate"],
    });
}

export type SegmentInput = z.infer<ReturnType<typeof makeSegmentSchema>>;

export const ITINERARY_ITEM_TYPES = [
  "flight",
  "train",
  "bus",
  "transfer",
  "accommodation",
  "activity",
  "other",
] as const;

export type ItineraryItemType = (typeof ITINERARY_ITEM_TYPES)[number];

export const NO_SEGMENT = "none";

// ITEM-01/02: одна схема для создания и правки элемента маршрута.
// Время — строка из <input type="datetime-local"> (YYYY-MM-DDTHH:mm), без часового пояса (BR-12),
// поэтому сравнение строк корректно.
export const itineraryItemSchema = z
  .object({
    type: z.enum(ITINERARY_ITEM_TYPES),
    title: z.string().trim().min(1, "Введите название").max(150, "Не длиннее 150 символов"),
    startsAt: z.string().min(1, "Введите дату и время начала"),
    endsAt: z.string(),
    place: z.string().max(200, "Не длиннее 200 символов"),
    bookingUrl: z.union([z.literal(""), z.url("Некорректная ссылка")]),
    note: z.string().max(1000, "Не длиннее 1000 символов"),
    segmentId: z.string(),
  })
  .refine((v) => v.endsAt === "" || v.endsAt >= v.startsAt, {
    message: "Окончание не может быть раньше начала",
    path: ["endsAt"],
  });

export type ItineraryItemInput = z.infer<typeof itineraryItemSchema>;
