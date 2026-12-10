import type { Page } from "@playwright/test";

export class ExpensesPage {
  constructor(private readonly page: Page) {}

  async goto(tripId: string) {
    await this.page.goto(`/trips/${tripId}/expenses`);
  }

  get newExpenseButton() {
    return this.page.getByTestId("new-expense-button");
  }

  get total() {
    return this.page.getByTestId("expenses-total");
  }
}
