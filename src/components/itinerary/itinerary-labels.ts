import type { ItineraryItemType } from "@/lib/validation/itinerary";

export const ITINERARY_TYPE_LABEL: Record<ItineraryItemType, string> = {
  flight: "Перелёт",
  train: "Поезд",
  bus: "Автобус",
  transfer: "Трансфер",
  accommodation: "Проживание",
  activity: "Активность",
  other: "Другое",
};
