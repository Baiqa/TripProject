export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" }).format(
    new Date(`${isoDate}T00:00:00`),
  );
}
