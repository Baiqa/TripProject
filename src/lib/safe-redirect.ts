/**
 * Возвращает путь для редиректа только если это относительный путь внутри
 * приложения. Иначе — fallback. Защищает от open redirect: без проверки
 * ссылка вида /auth/callback?next=https://evil.example увела бы пользователя
 * на чужой сайт сразу после входа.
 */
export function safeRedirectPath(next: string | null | undefined, fallback = "/trips"): string {
  if (!next) return fallback;
  // "//evil.example" и "/\evil.example" браузер трактует как адрес другого хоста.
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
