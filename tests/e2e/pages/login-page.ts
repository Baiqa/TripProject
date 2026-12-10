import { expect, type Page } from "@playwright/test";
import type { TestUser } from "../support/api";

export class LoginPage {
  constructor(private readonly page: Page) {}

  async goto(next?: string) {
    await this.page.goto(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }

  async login(user: Pick<TestUser, "email" | "password">, next?: string) {
    await this.goto(next);
    await this.page.getByTestId("login-email").fill(user.email);
    await this.page.getByTestId("login-password").fill(user.password);
    await this.page.getByTestId("login-submit").click();
    await expect(this.page).not.toHaveURL(/\/login/);
  }
}
