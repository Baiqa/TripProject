import { expect, test } from "@playwright/test";
import { ItineraryPage } from "./pages/itinerary-page";
import { LoginPage } from "./pages/login-page";
import { addMember, createTripWithMembers, createUser } from "./support/api";

test.describe("SEG-04, ITEM-02: edit and delete itinerary", () => {
  test("SEG-04: member edits a segment and its members", async ({ page }) => {
    const { trip, users } = await createTripWithMembers("Маршрут", ["Aidos", "Dana", "Erlan"]);
    const [aidos, , erlan] = users;

    await new LoginPage(page).login(aidos);
    const itinerary = new ItineraryPage(page);
    await itinerary.goto(trip.id);
    await itinerary.createSegment({ title: "Стамбул", place: "Стамбул", startDate: "2027-06-01", endDate: "2027-06-04" });
    await expect(itinerary.segmentRow("Стамбул").getByTestId("segment-row-members")).toHaveText("Aidos, Dana, Erlan");

    await itinerary.editSegment("Стамбул");
    await itinerary.fillSegment({ title: "Каппадокия", endDate: "2027-06-05" });
    await itinerary.toggleSegmentMember(erlan.id);
    await itinerary.submitSegment();

    await expect(itinerary.segmentRow("Стамбул")).toHaveCount(0);
    const row = itinerary.segmentRow("Каппадокия");
    await expect(row).toBeVisible();
    await expect(row.getByTestId("segment-row-members")).toHaveText("Aidos, Dana");
  });

  test("SEG-04: deleting a segment warns and keeps its items without the link", async ({ page }) => {
    const { trip, users } = await createTripWithMembers("Удаление сегмента", ["Aidos", "Dana"]);

    await new LoginPage(page).login(users[0]);
    const itinerary = new ItineraryPage(page);
    await itinerary.goto(trip.id);
    await itinerary.createSegment({ title: "Анталья", place: "Анталья", startDate: "2027-06-05", endDate: "2027-06-08" });
    await itinerary.createItem({ title: "Пляж", startsAt: "2027-06-05T10:00", segment: "Анталья" });

    await itinerary.deleteSegment("Анталья");
    await expect(itinerary.confirmDeleteDialog).toContainText("сохранятся, но без сегмента");
    await itinerary.confirmDelete();

    await expect(itinerary.segmentRow("Анталья")).toHaveCount(0);
    await expect(itinerary.itemRow("Пляж")).toBeVisible();
  });

  test("ITEM-02: member edits and deletes an itinerary item", async ({ page }) => {
    const { trip, users } = await createTripWithMembers("Элементы", ["Aidos"]);

    await new LoginPage(page).login(users[0]);
    const itinerary = new ItineraryPage(page);
    await itinerary.goto(trip.id);
    await itinerary.createItem({ title: "Перелёт", startsAt: "2027-06-01T08:00", place: "ALA" });
    await expect(itinerary.day("2027-06-01").getByText("Перелёт")).toBeVisible();

    await itinerary.editItem("Перелёт");
    await itinerary.fillItem({ title: "Перелёт Алматы — Стамбул", startsAt: "2027-06-02T09:30" });
    await itinerary.submitItem();

    await expect(itinerary.day("2027-06-02").getByText("Перелёт Алматы — Стамбул")).toBeVisible();
    await expect(itinerary.day("2027-06-01").getByTestId("itinerary-item")).toHaveCount(0);

    await itinerary.deleteItem("Перелёт Алматы — Стамбул");
    await itinerary.confirmDelete();
    await expect(itinerary.itemRow("Перелёт Алматы — Стамбул")).toHaveCount(0);
  });

  test("ITEM-02: observer sees the itinerary but no edit controls", async ({ page }) => {
    const { trip, users } = await createTripWithMembers("Только чтение", ["Aidos"]);
    const observer = await createUser("Madina");
    await addMember(users[0], trip, observer, "observer");

    await new LoginPage(page).login(observer);
    const itinerary = new ItineraryPage(page);
    await itinerary.goto(trip.id);
    await expect(itinerary.addSegmentButton).toBeHidden();
    await expect(itinerary.addItemButton).toBeHidden();
  });
});
