import { expect, type Page } from "@playwright/test";

export class NewTripPage {
  constructor(private readonly page: Page) {}

  async create(values: { title: string; startDate: string; endDate: string }): Promise<string> {
    await this.page.goto("/trips");
    await this.page.getByTestId("new-trip-button").click();
    await this.page.getByTestId("trip-title").fill(values.title);
    await this.page.getByTestId("trip-start-date").fill(values.startDate);
    await this.page.getByTestId("trip-end-date").fill(values.endDate);
    await this.page.getByTestId("create-trip-submit").click();
    await expect(this.page).toHaveURL(/\/trips\/[0-9a-f-]{36}$/);
    return this.page.url().split("/").pop()!;
  }
}
