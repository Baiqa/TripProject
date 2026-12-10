import type { Page } from "@playwright/test";

export class TripOverviewPage {
  constructor(private readonly page: Page) {}

  async goto(tripId: string) {
    await this.page.goto(`/trips/${tripId}`);
  }

  get notFound() {
    return this.page.getByTestId("trip-not-found");
  }

  get totalExpenses() {
    return this.page.getByTestId("trip-total-expenses");
  }
}
