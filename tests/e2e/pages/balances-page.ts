import { expect, type Page } from "@playwright/test";

export class BalancesPage {
  constructor(private readonly page: Page) {}

  async goto(tripId: string) {
    await this.page.goto(`/trips/${tripId}/balances`);
  }

  balanceOf(userId: string) {
    return this.page.getByTestId(`balance-row-${userId}`).getByTestId("balance-amount");
  }

  /** BAL-04: отметить рекомендованный перевод с суммой по умолчанию. */
  async markRecommendedTransfer(index = 0) {
    await this.page.getByTestId(`mark-settled-${index}`).click();
    await this.page.getByTestId("transfer-confirm").click();
  }

  get noTransfersNeeded() {
    return this.page.getByTestId("no-transfers-needed");
  }

  async expectBalance(userId: string, text: string) {
    await expect(this.balanceOf(userId)).toHaveText(text);
  }
}
