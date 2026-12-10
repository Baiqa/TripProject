import { expect, type Page } from "@playwright/test";

export class ItineraryPage {
  constructor(private readonly page: Page) {}

  async goto(tripId: string) {
    await this.page.goto(`/trips/${tripId}/itinerary`);
    await expect(this.page.getByRole("heading", { name: /^День 1/ })).toBeVisible();
  }

  get addSegmentButton() {
    return this.page.getByTestId("add-segment-button");
  }

  get addItemButton() {
    return this.page.getByTestId("add-itinerary-item-button");
  }

  segmentRow(title: string) {
    return this.page.getByTestId("segment-row").filter({ has: this.page.getByTestId("segment-row-title").getByText(title, { exact: true }) });
  }

  itemRow(title: string) {
    return this.page.getByTestId("itinerary-item").filter({ has: this.page.getByTestId("itinerary-item-title").getByText(title, { exact: true }) });
  }

  async fillSegment(values: { title?: string; place?: string; startDate?: string; endDate?: string }) {
    if (values.title !== undefined) await this.page.getByTestId("segment-title").fill(values.title);
    if (values.place !== undefined) await this.page.getByTestId("segment-place").fill(values.place);
    if (values.startDate !== undefined) await this.page.getByTestId("segment-start-date").fill(values.startDate);
    if (values.endDate !== undefined) await this.page.getByTestId("segment-end-date").fill(values.endDate);
  }

  async toggleSegmentMember(userId: string) {
    await this.page.getByTestId(`segment-member-${userId}`).click();
  }

  async submitSegment() {
    await this.page.getByTestId("segment-submit").click();
    await expect(this.page.getByRole("dialog")).toBeHidden();
  }

  async createSegment(values: { title: string; place: string; startDate: string; endDate: string }) {
    await this.addSegmentButton.click();
    await this.fillSegment(values);
    await this.submitSegment();
  }

  async editSegment(title: string) {
    await this.segmentRow(title).getByTestId("edit-segment-button").click();
  }

  async deleteSegment(title: string) {
    await this.segmentRow(title).getByTestId("delete-segment-button").click();
  }

  async fillItem(values: { title?: string; startsAt?: string; place?: string; segment?: string }) {
    if (values.title !== undefined) await this.page.getByTestId("item-title").fill(values.title);
    if (values.startsAt !== undefined) await this.page.getByTestId("item-starts-at").fill(values.startsAt);
    if (values.place !== undefined) await this.page.getByTestId("item-place").fill(values.place);
    if (values.segment !== undefined) {
      await this.page.getByTestId("item-segment").click();
      await this.page.getByRole("option", { name: values.segment }).click();
    }
  }

  async submitItem() {
    await this.page.getByTestId("item-submit").click();
    await expect(this.page.getByRole("dialog")).toBeHidden();
  }

  async createItem(values: { title: string; startsAt: string; place?: string; segment?: string }) {
    await this.addItemButton.click();
    await this.fillItem(values);
    await this.submitItem();
  }

  async editItem(title: string) {
    await this.itemRow(title).getByTestId("edit-item-button").click();
  }

  async deleteItem(title: string) {
    await this.itemRow(title).getByTestId("delete-item-button").click();
  }

  get confirmDeleteDialog() {
    return this.page.getByTestId("confirm-delete-dialog");
  }

  async confirmDelete() {
    await this.page.getByTestId("confirm-delete-button").click();
    await expect(this.confirmDeleteDialog).toBeHidden();
  }

  day(date: string) {
    return this.page.getByTestId(`itinerary-day-${date}`);
  }
}
