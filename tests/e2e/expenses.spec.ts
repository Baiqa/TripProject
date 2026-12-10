import { expect, test } from "@playwright/test";
import { formatMoney } from "../../src/lib/money";
import { BalancesPage } from "./pages/balances-page";
import { ExpenseFormPage } from "./pages/expense-form-page";
import { LoginPage } from "./pages/login-page";
import { createTripWithMembers } from "./support/api";

function signed(amountMinor: number): string {
  return `${amountMinor >= 0 ? "+" : ""}${formatMoney(amountMinor, "KZT")}`;
}

// Сценарий 10.2.2: расход поровну на троих → балансы соответствуют ожидаемым.
test("10.2-2 (EXP-03, BAL-01): equal split among three updates balances", async ({ page }) => {
  const { trip, users } = await createTripWithMembers("Поровну", ["Aidos", "Dana", "Erlan"]);
  const [aidos, dana, erlan] = users;

  await new LoginPage(page).login(aidos);
  const form = new ExpenseFormPage(page);
  await form.gotoNew(trip.id);
  await form.fillBasics({ title: "Ужин", amount: "9000", date: "2027-06-02" });
  await form.submit(trip.id);

  const balances = new BalancesPage(page);
  await balances.goto(trip.id);
  // Айдос заплатил 9000, его доля 3000 → +6000; остальные должны по 3000.
  await balances.expectBalance(aidos.id, signed(600000));
  await balances.expectBalance(dana.id, signed(-300000));
  await balances.expectBalance(erlan.id, signed(-300000));
});

// Сценарий 10.2.3: точные суммы не сходятся с суммой расхода → сохранение заблокировано.
test("10.2-3 (EXP-04): rejects exact split when shares do not sum to total", async ({ page }) => {
  const { trip, users } = await createTripWithMembers("Точные суммы", ["Aidos", "Dana"]);
  const [aidos, dana] = users;

  await new LoginPage(page).login(aidos);
  const form = new ExpenseFormPage(page);
  await form.gotoNew(trip.id);
  await form.fillBasics({ title: "Ужин", amount: "1000", date: "2027-06-02" });
  await form.chooseExactSplit();
  await form.fillExactShare(aidos.id, "600");
  await form.fillExactShare(dana.id, "300");

  await expect(form.remainder).toBeVisible();
  await expect(form.submitButton).toBeDisabled();

  await form.fillExactShare(dana.id, "400");
  await expect(form.submitButton).toBeEnabled();
});

// Сценарий 10.2.4 требует привязки расхода к сегменту (EXP-01/02), её пока нет.
test.fixme("10.2-4 (EXP-02): expense in a segment preselects only segment members", async () => {});
