/**
 * Единственный источник ключей TanStack Query в проекте.
 * Компоненты и хуки импортируют ключи отсюда, а не собирают их вручную —
 * это гарантирует согласованную инвалидацию после мутаций.
 *
 * Заполняется по мере появления сущностей (Этап 1: trips, trip members, ...).
 */
export const queryKeys = {
  trip: {
    detail: (tripId: string) => ["trips", tripId] as const,
  },
  tripMembers: {
    list: (tripId: string) => ["trips", tripId, "members"] as const,
  },
  expenses: {
    list: (tripId: string) => ["trips", tripId, "expenses"] as const,
    detail: (tripId: string, expenseId: string) => ["trips", tripId, "expenses", expenseId] as const,
  },
  balances: {
    detail: (tripId: string) => ["trips", tripId, "balances"] as const,
  },
} as const;
