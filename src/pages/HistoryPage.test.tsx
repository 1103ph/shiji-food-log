import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "../app/AppProvider";
import { repository } from "../data/repository";
import { todayKey } from "../domain/date";
import { HistoryPage } from "./HistoryPage";

beforeEach(async () => {
  await repository.clearAllData();
});

afterEach(async () => {
  await repository.clearAllData();
});

describe("HistoryPage", () => {
  it("shows recorded days and links to the day detail", async () => {
    const user = userEvent.setup();
    const food = await repository.saveFood({
      name: "米饭",
      unit: "碗",
      protein: 4,
      carbs: 55,
      fat: 1,
      calorieMode: "auto",
      manualCalories: null,
      note: "",
      category: "主食",
      favorite: false,
      archived: false,
    });
    await repository.addFoodToMeal(todayKey(), "lunch", food.id);

    render(
      <MemoryRouter initialEntries={["/history"]}>
        <AppProvider>
          <Routes>
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/day/:date" element={<div>日期详情</div>} />
          </Routes>
        </AppProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: "历史" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "近 7 天" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "碳水" })).toBeInTheDocument();
    const link = await screen.findByRole("link", { name: /查看.*记录/ });
    expect(screen.getByText("1 天")).toBeInTheDocument();

    await user.click(link);
    expect(screen.getByText("日期详情")).toBeInTheDocument();
  });
});