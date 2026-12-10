import { expect, type Page } from "@playwright/test";

export class InvitePage {
  constructor(private readonly page: Page) {}

  async goto(inviteUrl: string) {
    await this.page.goto(new URL(inviteUrl).pathname);
  }

  async chooseRegister() {
    await this.page.getByTestId("invite-register-button").click();
    await expect(this.page).toHaveURL(/\/register/);
  }

  async join(tripId: string) {
    await this.page.getByTestId("join-trip-button").click();
    await expect(this.page).toHaveURL(new RegExp(`/trips/${tripId}$`));
  }
}
