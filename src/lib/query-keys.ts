/**
 * Единственный источник ключей TanStack Query в проекте.
 * Компоненты и хуки импортируют ключи отсюда, а не собирают их вручную —
 * это гарантирует согласованную инвалидацию после мутаций.
 *
 * Заполняется по мере появления сущностей (Этап 1: trips, trip members, ...).
 */
export const queryKeys = {
  trips: {
    // Префикс всех списков поездок (любого пользователя) — для инвалидации.
    lists: () => ["trips", "list"] as const,
    list: (userId: string) => ["trips", "list", userId] as const,
  },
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
  segments: {
    list: (tripId: string) => ["trips", tripId, "segments"] as const,
    members: (tripId: string) => ["trips", tripId, "segments", "members"] as const,
  },
  itinerary: {
    list: (tripId: string) => ["trips", tripId, "itinerary"] as const,
  },
  currentUser: {
    profile: (userId: string) => ["current-user", userId, "profile"] as const,
  },
} as const;
