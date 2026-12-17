import type { Metadata } from "next";

// Страница — клиентский компонент и не может экспортировать metadata, поэтому заголовок вкладки задаёт layout.
export const metadata: Metadata = { title: "Восстановление пароля" };

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
