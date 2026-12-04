export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" }).format(
    new Date(`${isoDate}T00:00:00`),
  );
}

/** BR-12: элементы маршрута хранят timestamp без часового пояса — парсим как есть, без UTC-сдвига. */
export function formatDateTime(timestamp: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp.replace(" ", "T")));
}
