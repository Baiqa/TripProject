import type { Metadata } from "next";

// Страница /trips — клиентский компонент и не может экспортировать metadata, поэтому заголовок задаёт layout.
// template повторяется здесь: шаблон корневого layout не наследуется дальше сегмента, задавшего свой title.
export const metadata: Metadata = {
  title: { absolute: "Мои поездки · TripProject", template: "%s · TripProject" },
};

export default function TripsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
