export type TripProgress =
  | { kind: "upcoming"; daysUntilStart: number }
  | { kind: "ongoing"; day: number; totalDays: number }
  | { kind: "finished" };

const DAY_MS = 24 * 60 * 60 * 1000;

/** Номер дня по календарной дате YYYY-MM-DD, без часовых поясов (даты поездки — `date`). */
function toDayNumber(isoDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) throw new Error(`Invalid date: ${isoDate}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / DAY_MS;
}

/**
 * Статус поездки относительно сегодняшней даты для обзорной страницы (TRIP-05).
 * Текущая дата передаётся явно, чтобы функция оставалась чистой и тестируемой.
 */
export function getTripProgress(startDate: string, endDate: string, today: string): TripProgress {
  const start = toDayNumber(startDate);
  const end = toDayNumber(endDate);
  const now = toDayNumber(today);
  if (end < start) throw new Error("endDate must not be before startDate");

  if (now < start) return { kind: "upcoming", daysUntilStart: start - now };
  if (now > end) return { kind: "finished" };
  return { kind: "ongoing", day: now - start + 1, totalDays: end - start + 1 };
}

/** Сегодняшняя дата в часовом поясе пользователя в формате YYYY-MM-DD. */
export function localToday(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** Русское склонение слова «день»: 1 день, 2 дня, 5 дней. */
export function daysWord(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "день";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "дня";
  return "дней";
}

/** Текст статуса для бейджа на обзоре поездки. */
export function formatTripProgress(progress: TripProgress): string {
  switch (progress.kind) {
    case "upcoming":
      return progress.daysUntilStart === 1
        ? "Поездка начнётся завтра"
        : `До поездки ${progress.daysUntilStart} ${daysWord(progress.daysUntilStart)}`;
    case "ongoing":
      return `Идёт день ${progress.day} из ${progress.totalDays}`;
    case "finished":
      return "Поездка завершена";
  }
}
