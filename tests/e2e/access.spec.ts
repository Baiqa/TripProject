import { expect, test } from "@playwright/test";
import { ExpenseFormPage } from "./pages/expense-form-page";
import { ExpensesPage } from "./pages/expenses-page";
import { LoginPage } from "./pages/login-page";
import { TripOverviewPage } from "./pages/trip-overview-page";
import { addMember, createTrip, createUser } from "./support/api";

// Сценарий 10.2.6: наблюдатель не может добавить расход.
test("10.2-6 (раздел 3): observer cannot add an expense", async ({ page }) => {
  const organizer = await createUser("Aidos");
  const observer = await createUser("Madina");
  const trip = await createTrip(organizer, { title: "Наблюдатель", startDate: "2027-06-01", endDate: "2027-06-08" });
  await addMember(organizer, trip, observer, "observer");

  await new LoginPage(page).login(observer);
  const expenses = new ExpensesPage(page);
  await expenses.goto(trip.id);
  await expect(expenses.total).toBeVisible();
  await expect(expenses.newExpenseButton).toBeHidden();

  // Даже по прямой ссылке на форму сохранение отклоняется в RPC create_expense.
  const form = new ExpenseFormPage(page);
  await form.gotoNew(trip.id);
  await form.fillBasics({ title: "Попытка", amount: "1000", date: "2027-06-02" });
  await form.submitButton.click();
  await expect(form.submitError).toBeVisible();
  await expect(page).toHaveURL(/\/expenses\/new$/);
});

// Сценарий 10.2.7: посторонний не получает данные поездки по прямой ссылке.
test("10.2-7 (RLS): outsider gets no trip data by direct link", async ({ page }) => {
  const organizer = await createUser("Aidos");
  const outsider = await createUser("Stranger");
  const trip = await createTrip(organizer, { title: "Секретная поездка", startDate: "2027-06-01", endDate: "2027-06-08" });

  await new LoginPage(page).login(outsider);
  const overview = new TripOverviewPage(page);
  await overview.goto(trip.id);
  // TanStack Query повторяет упавший запрос несколько раз — даём время на ретраи.
  await expect(overview.notFound).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Секретная поездка")).toHaveCount(0);

  // Прямой запрос к API от имени постороннего тоже ничего не возвращает.
  const { data } = await outsider.client.from("trips").select("id").eq("id", trip.id);
  expect(data).toEqual([]);
});
