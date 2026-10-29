import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "../app/AppProvider";
import { repository } from "../data/repository";
import { todayKey } from "../domain/date";
import { DayPage } from "./DayPage";

const date = todayKey();

beforeEach(async () => {
  await repository.clearAllData();
});

afterEach(async () => {
  await repository.clearAllData();
});

function renderDayPage() {
  return render(
    <MemoryRouter initialEntries={[`/day/${date}`]}>
      <AppProvider>
        <Routes>
          <Route path="/day/:date" element={<DayPage />} />
          <Route path="/foods" element={<div>食物页面</div>} />
        </Routes>
      </AppProvider>
    </MemoryRouter>,
  );
}

describe("DayPage", () => {
  it("adds one serving, updates quantity and recalculates the summary", async () => {
    const user = userEvent.setup();
    await repository.saveFood({
      name: "鸡胸肉",
      unit: "100g",
      protein: 31,
      carbs: 0,
      fat: 3.6,
      calorieMode: "auto",
      manualCalories: null,
      note: "",
      category: "蛋白质",
      favorite: true,
      archived: false,
    });
    await repository.saveGoalForDate(
      { protein: 150, carbs: 200, fat: 60, calorieMode: "auto", manualCalories: null },
      date,
    );

    renderDayPage();

    await user.click(await screen.findByRole("button", { name: "添加早餐食物" }));
    expect(screen.getByRole("dialog", { name: "添加到早餐" })).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "添加鸡胸肉" }));

    await waitFor(async () => {
      const entries = await repository.getEntriesForDate(date);
      expect(entries).toHaveLength(1);
      expect(entries[0].quantity).toBe(1);
    });

    await user.click(screen.getByRole("button", { name: "关闭" }));
    await user.click(await screen.findByRole("button", { name: "修改鸡胸肉份数" }));
    await user.click(screen.getByRole("button", { name: "0.5 份" }));

    await waitFor(async () => {
      const entries = await repository.getEntriesForDate(date);
      expect(entries[0].quantity).toBe(0.5);
    });
    expect(await screen.findByText("剩余 1862 kcal")).toBeInTheDocument();
  });
});