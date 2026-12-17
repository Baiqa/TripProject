import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

// Geist не содержит кириллицы — интерфейс на русском рендерился системным шрифтом.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
});

// Manrope — вариативный шрифт: без явного списка весов загружается один файл на подмножество.
// Список weight: ["600", "700", "800"] ломал сборку Turbopack на Vercel (ошибка next/font/google import map).
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: {
    default: "TripProject",
    template: "%s · TripProject",
  },
  description: "Совместное планирование поездок и разделение бюджета",
};

export const viewport: Viewport = {
  themeColor: "#f7f9fb",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${inter.variable} ${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
