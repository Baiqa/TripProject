export interface CategoryExpense {
  category: string;
  amountBaseMinor: number;
}

export interface CategoryTotal {
  category: string;
  totalMinor: number;
  /** Доля категории в целых процентах; сумма по всем категориям ровно 100 (или 0, если расходов нет). */
  percent: number;
}

/**
 * Итоги расходов по категориям в базовой валюте (обзор поездки, TRIP-05).
 * Проценты округляются методом наибольшего остатка, чтобы в сумме давать ровно 100;
 * при равных остатках лишний процент получает категория с большей суммой, затем — по имени.
 * Деление идёт в BigInt: totalMinor * 100 может выйти за Number.MAX_SAFE_INTEGER.
 */
export function summarizeByCategory(expenses: CategoryExpense[]): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const { category, amountBaseMinor } of expenses) {
    if (!Number.isInteger(amountBaseMinor) || amountBaseMinor < 0) {
      throw new Error("amountBaseMinor must be a non-negative integer");
    }
    totals.set(category, (totals.get(category) ?? 0) + amountBaseMinor);
  }

  const rows = [...totals.entries()]
    .filter(([, totalMinor]) => totalMinor > 0)
    .map(([category, totalMinor]) => ({ category, totalMinor }))
    .sort((a, b) => b.totalMinor - a.totalMinor || a.category.localeCompare(b.category));

  const grand = BigInt(rows.reduce((sum, row) => sum + row.totalMinor, 0));
  if (grand === BigInt(0)) return [];

  const withShares = rows.map((row, index) => {
    const scaled = BigInt(row.totalMinor) * BigInt(100);
    return { ...row, index, percent: Number(scaled / grand), remainder: scaled % grand };
  });

  let left = 100 - withShares.reduce((sum, row) => sum + row.percent, 0);
  const byRemainder = [...withShares].sort((a, b) =>
    a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1,
  );
  for (const row of byRemainder) {
    if (left === 0) break;
    row.percent += 1;
    left -= 1;
  }

  return withShares.map(({ category, totalMinor, percent }) => ({ category, totalMinor, percent }));
}
