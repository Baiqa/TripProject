/**
 * Переводит ошибки RPC change_member_role / remove_member / leave_trip
 * (см. миграцию member_management) в текст для пользователя.
 * Сопоставление по подстроке: Postgres отдаёт текст `raise exception`
 * в поле message ошибки PostgREST.
 */
const MESSAGES: Array<[string, string]> = [
  ["balance not zero", "Баланс участника должен быть нулевым: сначала рассчитайтесь (BR-09)"],
  ["organizer cannot leave", "Организатор не может покинуть поездку"],
  ["only organizer", "Управлять участниками может только организатор"],
  ["member not found", "Участник не найден или уже покинул поездку"],
  ["invalid role", "Недопустимая роль"],
];

export function memberActionErrorMessage(error: unknown): string {
  const message =
    typeof error === "object" && error !== null && "message" in error && typeof error.message === "string"
      ? error.message
      : "";
  for (const [needle, text] of MESSAGES) {
    if (message.includes(needle)) return text;
  }
  return "Не удалось выполнить действие. Попробуйте ещё раз";
}
