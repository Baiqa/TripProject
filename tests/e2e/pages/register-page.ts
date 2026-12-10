import { expect, type Page } from "@playwright/test";

export class RegisterPage {
  constructor(private readonly page: Page) {}

  async register(values: { name: string; email: string; password: string }) {
    await this.page.getByTestId("register-name").fill(values.name);
    await this.page.getByTestId("register-email").fill(values.email);
    await this.page.getByTestId("register-password").fill(values.password);
    await this.page.getByTestId("register-submit").click();
    await expect(this.page).not.toHaveURL(/\/register/);
  }

  async goto() {
    await this.page.goto("/register");
  }
}
