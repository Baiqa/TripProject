export interface ExpensePayment {
  payerId: string;
  amountBaseMinor: number;
}

export interface ExpenseShare {
  userId: string;
  shareMinor: number;
}

export interface Transfer {
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
}

export interface RecommendedTransfer {
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
}

/**
 * BR-05. Баланс участника: оплачено − доли + отправленные переводы − полученные переводы.
 * memberIds передаётся явно, чтобы в результат попали и участники с нулевым
 * балансом (без оплат/долей/переводов). Сумма всех балансов всегда равна нулю.
 */
export function calculateBalances(
  memberIds: string[],
  payments: ExpensePayment[],
  shares: ExpenseShare[],
  transfers: Transfer[],
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const id of memberIds) {
    balances[id] = 0;
  }

  for (const payment of payments) {
    balances[payment.payerId] = (balances[payment.payerId] ?? 0) + payment.amountBaseMinor;
  }

  for (const share of shares) {
    balances[share.userId] = (balances[share.userId] ?? 0) - share.shareMinor;
  }

  for (const transfer of transfers) {
    balances[transfer.fromUserId] = (balances[transfer.fromUserId] ?? 0) + transfer.amountMinor;
    balances[transfer.toUserId] = (balances[transfer.toUserId] ?? 0) - transfer.amountMinor;
  }

  return balances;
}

function pickExtremeIndex(entries: { userId: string; amount: number }[]): number {
  let best = 0;
  for (let i = 1; i < entries.length; i++) {
    const isLarger = entries[i].amount > entries[best].amount;
    const isTie = entries[i].amount === entries[best].amount && entries[i].userId < entries[best].userId;
    if (isLarger || isTie) {
      best = i;
    }
  }
  return best;
}

/**
 * BR-06. Упрощение долгов: жадно сводит наибольшего кредитора с наибольшим
 * должником, пока остаются ненулевые балансы. Результат — не более n − 1
 * переводов. При равных суммах порядок детерминирован идентификатором
 * участника (а не порядком вступления, в отличие от BR-02/BR-03).
 */
export function simplifyDebts(balances: Record<string, number>): RecommendedTransfer[] {
  const creditors = Object.entries(balances)
    .filter(([, amount]) => amount > 0)
    .map(([userId, amount]) => ({ userId, amount }));
  const debtors = Object.entries(balances)
    .filter(([, amount]) => amount < 0)
    .map(([userId, amount]) => ({ userId, amount: -amount }));

  const result: RecommendedTransfer[] = [];

  while (creditors.length > 0 && debtors.length > 0) {
    const ci = pickExtremeIndex(creditors);
    const di = pickExtremeIndex(debtors);
    const amount = Math.min(creditors[ci].amount, debtors[di].amount);

    result.push({ fromUserId: debtors[di].userId, toUserId: creditors[ci].userId, amountMinor: amount });

    creditors[ci].amount -= amount;
    debtors[di].amount -= amount;
    if (creditors[ci].amount === 0) creditors.splice(ci, 1);
    if (debtors[di].amount === 0) debtors.splice(di, 1);
  }

  return result;
}
