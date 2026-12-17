import { BedDouble, CarFront, Receipt, ShoppingBag, Ticket, UtensilsCrossed, type LucideIcon } from "lucide-react";

/** Подписи и иконки категорий расходов — общие для списка расходов и обзора поездки. */
export const CATEGORY_LABEL: Record<string, string> = {
  accommodation: "Проживание",
  transport: "Транспорт",
  food: "Еда",
  activities: "Развлечения",
  shopping: "Покупки",
  other: "Прочее",
};

export const CATEGORY_ICON: Record<string, LucideIcon> = {
  accommodation: BedDouble,
  transport: CarFront,
  food: UtensilsCrossed,
  activities: Ticket,
  shopping: ShoppingBag,
  other: Receipt,
};
