import { expect, type Page } from "@playwright/test";

export class MembersPage {
  constructor(private readonly page: Page) {}

  async goto(tripId: string) {
    await this.page.goto(`/trips/${tripId}/members`);
  }

  /** MEM-01: организатор создаёт ссылку-приглашение и получает её адрес. */
  async createInviteLink(): Promise<string> {
    await this.page.getByTestId("create-invite-button").click();
    const input = this.page.getByTestId("invite-link-input");
    await expect(input).toHaveValue(/\/invite\//);
    return input.inputValue();
  }

  memberRow(userId: string) {
    return this.page.getByTestId(`member-row-${userId}`);
  }
}
