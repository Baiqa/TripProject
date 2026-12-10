import { expect, type Page } from "@playwright/test";

export class ExpenseFormPage {
  constructor(private readonly page: Page) {}

  async gotoNew(tripId: string) {
    await this.page.goto(`/trips/${tripId}/expenses/new`);
    await expect(this.page.getByTestId("expense-title")).toBeVisible();
  }

  async fillBasics(values: { title: string; amount: string; date: string }) {
    await this.page.getByTestId("expense-title").fill(values.title);
    await this.page.getByTestId("expense-amount").fill(values.amount);
    await this.page.getByTestId("expense-date").fill(values.date);
  }

  participant(userId: string) {
    return this.page.getByTestId(`expense-participant-${userId}`);
  }

  async chooseExactSplit() {
    await this.page.getByTestId("split-exact-tab").click();
  }

  async fillExactShare(userId: string, amount: string) {
    await this.page.getByTestId(`expense-exact-share-${userId}`).fill(amount);
  }

  get submitButton() {
    return this.page.getByTestId("expense-submit");
  }

  get submitError() {
    return this.page.getByTestId("expense-submit-error");
  }

  get remainder() {
    return this.page.getByTestId("split-remainder");
  }

  async submit(tripId: string) {
    await this.submitButton.click();
    await expect(this.page).toHaveURL(new RegExp(`/trips/${tripId}/expenses$`));
  }
}
