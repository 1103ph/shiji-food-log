import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "../app/AppProvider";
import { repository } from "../data/repository";
import { addDays, todayKey } from "../domain/date";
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
          <Route path="/profile" element={<div>个人页面</div>} />
        </Routes>
      </AppProvider>
    </MemoryRouter>,
  );
}

describe("DayPage", () => {
  it("shows the streak square and supports choosing quantity before checking a food", async () => {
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
    await repository.saveStreakEvent("健身", addDays(date, -29));

    renderDayPage();

    const streakCard = await screen.findByRole("button", { name: "编辑坚持事件健身" });
    expect(within(streakCard).getByText("30")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "添加早餐食物" }));
    expect(screen.getByRole("dialog", { name: "添加到早餐" })).toBeInTheDocument();
    const pickerQuantity = screen.getByLabelText("设置鸡胸肉份数");
    await user.clear(pickerQuantity);
    await user.type(pickerQuantity, "0.75");
    await user.click(screen.getByRole("checkbox", { name: "添加鸡胸肉" }));

    await waitFor(async () => {
      const entries = await repository.getEntriesForDate(date);
      expect(entries).toHaveLength(1);
      expect(entries[0].quantity).toBe(0.75);
    });

    await user.click(screen.getByRole("button", { name: "关闭" }));
    await user.click(await screen.findByRole("button", { name: "修改鸡胸肉份数" }));
    await user.click(screen.getByRole("button", { name: "1.5 份" }));

    await waitFor(async () => {
      const entries = await repository.getEntriesForDate(date);
      expect(entries[0].quantity).toBe(1.5);
    });
    expect(await screen.findByText("剩余 1705 kcal")).toBeInTheDocument();
  });
});