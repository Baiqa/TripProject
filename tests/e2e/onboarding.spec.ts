import { expect, test } from "@playwright/test";
import { InvitePage } from "./pages/invite-page";
import { MembersPage } from "./pages/members-page";
import { NewTripPage } from "./pages/new-trip-page";
import { RegisterPage } from "./pages/register-page";
import { TEST_PASSWORD, uniqueEmail } from "./support/api";

// Сценарий 10.2.1: регистрация → создание поездки → приглашение → вступление второго пользователя.
test("10.2-1 (AUTH-01, TRIP-01, MEM-01, MEM-02): organizer invites a guest who registers and joins", async ({
  browser,
}) => {
  const organizerContext = await browser.newContext();
  const organizerPage = await organizerContext.newPage();

  await new RegisterPage(organizerPage).goto();
  await new RegisterPage(organizerPage).register({
    name: "Айдос",
    email: uniqueEmail("aidos"),
    password: TEST_PASSWORD,
  });

  const tripId = await new NewTripPage(organizerPage).create({
    title: "Турция E2E",
    startDate: "2027-06-01",
    endDate: "2027-06-08",
  });

  const members = new MembersPage(organizerPage);
  await members.goto(tripId);
  const inviteUrl = await members.createInviteLink();

  // Второй пользователь — гость: проходит регистрацию и возвращается к приглашению (MEM-02).
  const guestContext = await browser.newContext();
  const guestPage = await guestContext.newPage();
  const invite = new InvitePage(guestPage);
  await invite.goto(inviteUrl);
  await invite.chooseRegister();
  await new RegisterPage(guestPage).register({ name: "Дана", email: uniqueEmail("dana"), password: TEST_PASSWORD });
  await expect(guestPage).toHaveURL(/\/invite\//);
  await invite.join(tripId);

  await members.goto(tripId);
  // Страница участников рендерит мобильный список и таблицу — берём видимый вариант.
  await expect(organizerPage.getByText("Дана", { exact: true }).filter({ visible: true })).toHaveCount(1);

  await organizerContext.close();
  await guestContext.close();
});
