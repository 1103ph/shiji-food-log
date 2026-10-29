import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { repository } from "./data/repository";
import { todayKey } from "./domain/date";

beforeEach(async () => {
  window.history.pushState({}, "", "/");
  await repository.clearAllData();
});

afterEach(async () => {
  await repository.clearAllData();
});

describe("App onboarding", () => {
  it("creates a profile and goal before entering the app", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole("heading", { name: "先建立你的饮食档案" })).toBeInTheDocument();

    await user.type(screen.getByLabelText("昵称"), "小庞");
    await user.click(screen.getByRole("button", { name: "下一步：设置目标" }));

    expect(screen.getByRole("heading", { name: "设置每日宏量目标" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("蛋白质 g"), "150");
    await user.type(screen.getByLabelText("碳水 g"), "200");
    await user.type(screen.getByLabelText("脂肪 g"), "60");
    await user.click(screen.getByRole("button", { name: "开始记录" }));

    await waitFor(async () => {
      expect(await repository.getProfile()).toMatchObject({ nickname: "小庞" });
      expect((await repository.getGoalForDate(todayKey()))?.protein).toBe(150);
    });
    expect(await screen.findByRole("heading", { name: "今天" })).toBeInTheDocument();
  });
});