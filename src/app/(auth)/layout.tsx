import type { ReactNode } from "react";
import { MapPinned, Receipt, Users } from "lucide-react";
import { Logo } from "@/components/nav/logo";

const FEATURES = [
  { icon: MapPinned, text: "Маршрут по дням и сегменты с разным составом" },
  { icon: Receipt, text: "Расходы делятся между теми, кто был в сегменте" },
  { icon: Users, text: "Балансы и минимум переводов, чтобы рассчитаться" },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,oklch(1_0_0/0.18),transparent_45%),radial-gradient(circle_at_80%_90%,oklch(0.8_0.12_180/0.35),transparent_50%)]"
        />
        <div className="relative [&_a]:text-primary-foreground [&_a>span:first-child]:bg-white/15">
          <Logo href="/login" />
        </div>
        <div className="relative flex max-w-md flex-col gap-8">
          <h2 className="text-4xl leading-tight font-extrabold">Планируйте поездку вместе. Делите расходы честно.</h2>
          <ul className="flex flex-col gap-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-primary-foreground/90">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="size-4.5" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-primary-foreground/70">Групповые путешествия без таблиц и споров</p>
      </aside>

      <main className="flex flex-col items-center justify-center gap-8 px-4 py-10">
        <div className="lg:hidden">
          <Logo href="/login" />
        </div>
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
