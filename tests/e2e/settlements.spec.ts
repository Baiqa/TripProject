import { expect, test } from "@playwright/test";
import { formatMoney } from "../../src/lib/money";
import { BalancesPage } from "./pages/balances-page";
import { ExpenseFormPage } from "./pages/expense-form-page";
import { LoginPage } from "./pages/login-page";
import { createTripWithMembers } from "./support/api";

// Сценарий 10.2.5: отметка рекомендованного перевода → балансы обнуляются.
test("10.2-5 (BAL-02, BAL-04): marking the recommended transfer zeroes balances", async ({ browser }) => {
  const { trip, users } = await createTripWithMembers("Переводы", ["Aidos", "Dana"]);
  const [aidos, dana] = users;

  const aidosPage = await (await browser.newContext()).newPage();
  await new LoginPage(aidosPage).login(aidos);
  const form = new ExpenseFormPage(aidosPage);
  await form.gotoNew(trip.id);
  await form.fillBasics({ title: "Такси", amount: "5000", date: "2027-06-01" });
  await form.submit(trip.id);

  // Перевод отмечает должник — сторона перевода (раздел 3 ТЗ).
  const danaPage = await (await browser.newContext()).newPage();
  await new LoginPage(danaPage).login(dana);
  const balances = new BalancesPage(danaPage);
  await balances.goto(trip.id);
  await balances.expectBalance(dana.id, formatMoney(-250000, "KZT"));
  await balances.markRecommendedTransfer(0);

  await expect(balances.noTransfersNeeded).toBeVisible();
  await balances.expectBalance(aidos.id, `+${formatMoney(0, "KZT")}`);
  await balances.expectBalance(dana.id, `+${formatMoney(0, "KZT")}`);
});
