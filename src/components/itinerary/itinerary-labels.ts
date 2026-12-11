import { createElement } from "react";
import { BedDouble, Bus, CarTaxiFront, MapPin, Plane, Ticket, TrainFront, type LucideIcon } from "lucide-react";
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

export const ITINERARY_TYPE_ICON: Record<ItineraryItemType, LucideIcon> = {
  flight: Plane,
  train: TrainFront,
  bus: Bus,
  transfer: CarTaxiFront,
  accommodation: BedDouble,
  activity: Ticket,
  other: MapPin,
};

/** Иконка типа элемента маршрута; неизвестный тип — булавка на карте. */
export function ItineraryTypeIcon({ type, className }: { type: string; className?: string }) {
  return createElement(ITINERARY_TYPE_ICON[type as ItineraryItemType] ?? MapPin, { className, "aria-hidden": true });
}
