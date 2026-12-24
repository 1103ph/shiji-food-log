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

function renderDayPage(dateKey = date) {
  return render(
    <MemoryRouter initialEntries={[`/day/${dateKey}`]}>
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

  it("records and edits weight from the main page", async () => {
    const user = userEvent.setup();
    renderDayPage();

    await user.click(await screen.findByRole("button", { name: "记录体重" }));
    expect(screen.getByRole("dialog", { name: "记录体重" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("体重 kg"), "72.5");
    await user.click(screen.getByRole("button", { name: "保存体重" }));

    await waitFor(async () => {
      expect((await repository.getWeightRecord(date))?.weightKg).toBe(72.5);
    });
    expect(await screen.findByText("72.5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "修改体重" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "修改体重" }));
    expect(screen.getByLabelText("体重 kg")).toHaveValue(72.5);
    await user.clear(screen.getByLabelText("体重 kg"));
    await user.type(screen.getByLabelText("体重 kg"), "71.8");
    await user.click(screen.getByRole("button", { name: "保存体重" }));

    await waitFor(async () => {
      expect((await repository.getWeightRecord(date))?.weightKg).toBe(71.8);
    });
    expect(await screen.findByText("71.8")).toBeInTheDocument();
  });

  it("leaves another day's weight input blank when a previous weight exists", async () => {
    const user = userEvent.setup();
    await repository.saveWeightRecord(addDays(date, -1), 65);
    renderDayPage();

    await user.click(await screen.findByRole("button", { name: "记录体重" }));
    expect(screen.getByLabelText("体重 kg")).toHaveValue(null);
  });

  it("does not offer weight entry for future dates", async () => {
    renderDayPage(addDays(date, 1));

    expect(await screen.findByRole("heading", { name: "明天" })).toBeInTheDocument();
    expect(await screen.findByText("先建立你的食物")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "记录体重" })).not.toBeInTheDocument();
  });
});