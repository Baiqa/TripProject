import { PieChart, Receipt } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/common/empty-state";
import { CATEGORY_ICON, CATEGORY_LABEL } from "@/components/expenses/expense-categories";
import { formatMoney, type CategoryTotal } from "@/lib/money";

/** Цвет полосы для категории — фиксированный, чтобы на всех поездках одна категория выглядела одинаково. */
const CATEGORY_BAR: Record<string, string> = {
  accommodation: "bg-sky-500",
  transport: "bg-indigo-500",
  food: "bg-amber-500",
  activities: "bg-emerald-500",
  shopping: "bg-pink-500",
  other: "bg-slate-400",
};

export function CategoryBreakdown({ totals, currency }: { totals: CategoryTotal[]; currency: string }) {
  return (
    <Card data-testid="category-breakdown">
      <CardHeader>
        <CardTitle>Расходы по категориям</CardTitle>
      </CardHeader>
      <CardContent>
        {totals.length === 0 ? (
          <EmptyState
            compact
            icon={PieChart}
            title="Расходов пока нет"
            description="Когда появятся расходы, здесь будет видно, на что уходят деньги."
          />
        ) : (
          <div className="flex flex-col gap-4">
            {/* Общая полоса: доли всех категорий на одной шкале. */}
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
              {totals.map((row) => (
                <div
                  key={row.category}
                  className={CATEGORY_BAR[row.category] ?? CATEGORY_BAR.other}
                  style={{ width: `${row.percent}%` }}
                />
              ))}
            </div>
            <ul className="flex flex-col gap-3">
              {totals.map((row) => {
                const Icon = CATEGORY_ICON[row.category] ?? Receipt;
                return (
                  <li key={row.category} className="flex flex-col gap-1.5" data-testid={`category-row-${row.category}`}>
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {CATEGORY_LABEL[row.category] ?? row.category}
                      </span>
                      <span className="shrink-0 text-right text-sm font-semibold tabular-nums sm:w-32">
                        {formatMoney(row.totalMinor, currency)}
                      </span>
                    </div>
                    <div className="ml-11 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                        <div
                          className={`h-full rounded-full ${CATEGORY_BAR[row.category] ?? CATEGORY_BAR.other}`}
                          style={{ width: `${row.percent}%` }}
                        />
                      </div>
                      <span className="w-10 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                        {row.percent} %
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
