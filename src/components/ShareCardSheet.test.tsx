import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { addDays, todayKey } from "../domain/date";
import { repository } from "../data/repository";
import { ShareCardSheet } from "./ShareCardSheet";
import { downloadShareCardPng } from "./exportShareCard";

vi.mock("./exportShareCard", () => ({
  downloadShareCardPng: vi.fn(() => Promise.resolve()),
}));

const mockedDownload = vi.mocked(downloadShareCardPng);

beforeEach(async () => {
  mockedDownload.mockReset();
  mockedDownload.mockResolvedValue(undefined);
  await repository.clearAllData();
  const today = todayKey();
  const food = await repository.saveFood({
    name: "私密食物名不应上卡片",
    unit: "份",
    protein: 150,
    carbs: 200,
    fat: 60,
    calorieMode: "auto",
    manualCalories: null,
    note: "",
    category: "测试",
    favorite: false,
    archived: false,
  });
  await repository.addFoodToMeal(today, "lunch", food.id);
  await repository.saveWeightRecord(addDays(today, -1), 73.1);
  await repository.saveWeightRecord(today, 72.5);
});

afterEach(async () => {
  await repository.clearAllData();
});

function previewSvgText(): string {
  return screen.getByLabelText("分享卡片预览").textContent ?? "";
}

describe("ShareCardSheet", () => {
  it("renders preview, toggles modules independently and disables save when both unchecked", async () => {
    const user = userEvent.setup();
    render(<ShareCardSheet onClose={vi.fn()} />);

    await waitFor(() => expect(previewSvgText()).toContain("72.5"));
    const dietCheckbox = screen.getByRole("checkbox", { name: "饮食" });
    const weightCheckbox = screen.getByRole("checkbox", { name: "体重" });
    const saveButton = screen.getByRole("button", { name: "保存图片" });

    expect(dietCheckbox).toBeChecked();
    expect(weightCheckbox).toBeChecked();
    expect(saveButton).toBeEnabled();
    expect(previewSvgText()).not.toContain("私密食物名不应上卡片");

    // 仅饮食
    await user.click(weightCheckbox);
    expect(weightCheckbox).not.toBeChecked();
    expect(previewSvgText()).toContain("日均摄入");
    expect(previewSvgText()).not.toContain("当前体重");
    expect(saveButton).toBeEnabled();

    // 两个都不选 -> 禁用
    await user.click(dietCheckbox);
    expect(saveButton).toBeDisabled();
    await user.click(saveButton);
    expect(mockedDownload).not.toHaveBeenCalled();

    // 仅体重并导出
    await user.click(weightCheckbox);
    expect(saveButton).toBeEnabled();
    expect(previewSvgText()).toContain("当前体重");
    expect(previewSvgText()).not.toContain("日均摄入");

    await user.click(saveButton);
    await waitFor(() => expect(mockedDownload).toHaveBeenCalledTimes(1));
    const exportedSvg = mockedDownload.mock.calls[0][0];
    expect(exportedSvg).toContain("当前体重");
    expect(exportedSvg).not.toContain("日均摄入");
    expect(await screen.findByText("已生成 1080 × 1350 PNG 图片")).toBeInTheDocument();

    // 时间范围切换
    await user.click(screen.getByRole("button", { name: "近 14 天" }));
    expect(screen.getByRole("button", { name: "近 14 天" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "近 7 天" })).toHaveAttribute("aria-pressed", "false");
  });

  it("shows an error message when PNG export fails", async () => {
    mockedDownload.mockRejectedValueOnce(new Error("encode failed"));
    const user = userEvent.setup();
    render(<ShareCardSheet onClose={vi.fn()} />);

    await waitFor(() => expect(previewSvgText()).toContain("当前体重"));
    await user.click(screen.getByRole("button", { name: "保存图片" }));
    expect(await screen.findByText("图片生成失败，请重试")).toBeInTheDocument();
  });
});
