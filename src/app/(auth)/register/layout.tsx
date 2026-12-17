import type { Metadata } from "next";

// Страница — клиентский компонент и не может экспортировать metadata, поэтому заголовок вкладки задаёт layout.
export const metadata: Metadata = { title: "Регистрация" };

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
