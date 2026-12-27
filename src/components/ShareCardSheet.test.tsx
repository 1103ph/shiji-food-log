import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { addDays, todayKey } from "../domain/date";
import { repository } from "../data/repository";
import { ShareCardSheet } from "./ShareCardSheet";
import {
  blobToDataUrl,
  buildShareCardFilename,
  downloadShareCardPng,
  sharePngBlob,
  svgToPngBlob,
} from "./exportShareCard";

vi.mock("./exportShareCard", () => ({
  blobToDataUrl: vi.fn(() => Promise.resolve("data:image/png;base64,MANUAL")),
  buildShareCardFilename: vi.fn(() => "食记-分享卡片.png"),
  downloadShareCardPng: vi.fn(() => Promise.resolve()),
  sharePngBlob: vi.fn(() => Promise.resolve("shared")),
  svgToPngBlob: vi.fn(() => Promise.resolve(new Blob(["fake-png"], { type: "image/png" }))),
}));

const mockedDownload = vi.mocked(downloadShareCardPng);
const mockedSharePngBlob = vi.mocked(sharePngBlob);
const mockedSvgToPngBlob = vi.mocked(svgToPngBlob);
const mockedBlobToDataUrl = vi.mocked(blobToDataUrl);
const mockedFilename = vi.mocked(buildShareCardFilename);

beforeEach(async () => {
  mockedDownload.mockReset();
  mockedDownload.mockResolvedValue(undefined);
  mockedSvgToPngBlob.mockReset();
  mockedSvgToPngBlob.mockResolvedValue(new Blob(["fake-png"], { type: "image/png" }));
  mockedSharePngBlob.mockReset();
  mockedSharePngBlob.mockResolvedValue("shared");
  mockedBlobToDataUrl.mockReset();
  mockedBlobToDataUrl.mockResolvedValue("data:image/png;base64,MANUAL");
  mockedFilename.mockReset();
  mockedFilename.mockReturnValue("食记-分享卡片.png");
  URL.createObjectURL = vi.fn(() => "blob:mock-url");
  URL.revokeObjectURL = vi.fn();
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
  it("renders brand footer, toggles modules independently and disables actions when both unchecked", async () => {
    const user = userEvent.setup();
    render(<ShareCardSheet onClose={vi.fn()} />);

    await waitFor(() => expect(previewSvgText()).toContain("72.5"));
    const previewHtml = screen.getByLabelText("分享卡片预览").innerHTML;
    // 左下角矢量品牌图标（含珊瑚色小圆点）与「食记」字标
    expect(previewHtml).toContain("#DA7A5B");
    expect(previewSvgText()).toContain("食记");
    expect(previewSvgText()).not.toContain("私密食物名不应上卡片");

    const dietCheckbox = screen.getByRole("checkbox", { name: "饮食" });
    const weightCheckbox = screen.getByRole("checkbox", { name: "体重" });
    const shareButton = screen.getByRole("button", { name: "分享图片" });
    const saveLink = screen.getByRole("button", { name: "仅保存到设备" });

    expect(dietCheckbox).toBeChecked();
    expect(weightCheckbox).toBeChecked();
    expect(shareButton).toBeEnabled();

    // 仅饮食
    await user.click(weightCheckbox);
    expect(previewSvgText()).toContain("日均摄入");
    expect(previewSvgText()).not.toContain("当前体重");
    expect(shareButton).toBeEnabled();

    // 两个都不选 -> 两个按钮都禁用
    await user.click(dietCheckbox);
    expect(shareButton).toBeDisabled();
    expect(saveLink).toBeDisabled();
    await user.click(shareButton);
    expect(mockedSharePngBlob).not.toHaveBeenCalled();

    // 仅体重并直接分享（系统分享面板路径）
    await user.click(weightCheckbox);
    expect(previewSvgText()).toContain("当前体重");
    expect(previewSvgText()).not.toContain("日均摄入");

    await user.click(shareButton);
    await waitFor(() => expect(mockedSharePngBlob).toHaveBeenCalledTimes(1));
    expect(mockedDownload).not.toHaveBeenCalled();
    expect(mockedSvgToPngBlob.mock.calls[0][0]).toContain("当前体重");
    expect(await screen.findByText("已唤起系统分享，可直接选择微信等应用发送")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "近 14 天" }));
    expect(screen.getByRole("button", { name: "近 14 天" })).toHaveAttribute("aria-pressed", "true");
  });

  it("shows clipboard guidance with open-wechat action on desktop copy outcome and supports explicit save", async () => {
    mockedSharePngBlob.mockResolvedValueOnce("copied");
    const user = userEvent.setup();
    render(<ShareCardSheet onClose={vi.fn()} />);

    await waitFor(() => expect(previewSvgText()).toContain("当前体重"));
    await user.click(screen.getByRole("button", { name: "分享图片" }));
    expect(
      await screen.findByText("图片已复制，去微信聊天框按 Ctrl+V 粘贴即可发送"),
    ).toBeInTheDocument();
    const openWechat = screen.getByRole("link", { name: /打开微信/ });
    expect(openWechat).toHaveAttribute("href", "weixin://");
    expect(screen.getByRole("button", { name: "重新复制图片" })).toBeEnabled();

    // 更改范围后，上一次的分享结果提示应被清除
    await user.click(screen.getByRole("button", { name: "近 14 天" }));
    expect(screen.queryByRole("link", { name: /打开微信/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "分享图片" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "仅保存到设备" }));
    await waitFor(() => expect(mockedDownload).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("已保存 1080 × 1350 PNG 图片")).toBeInTheDocument();
  });

  it("offers a right-click copy fallback image when clipboard is unavailable", async () => {
    mockedSharePngBlob.mockResolvedValueOnce("manual");
    const user = userEvent.setup();
    render(<ShareCardSheet onClose={vi.fn()} />);

    await waitFor(() => expect(previewSvgText()).toContain("当前体重"));
    await user.click(screen.getByRole("button", { name: "分享图片" }));

    expect(
      await screen.findByText("自动复制未成功：请在下方图片上右键选择「复制图片」，再到微信按 Ctrl+V 发送"),
    ).toBeInTheDocument();
    const fallbackImage = screen.getByRole("img", { name: "分享卡片图片，可右键复制" });
    expect(fallbackImage).toHaveAttribute("src", "data:image/png;base64,MANUAL");
    expect(mockedBlobToDataUrl).toHaveBeenCalledTimes(1);
    expect(mockedDownload).not.toHaveBeenCalled();
  });

  it("shows an error message when share fails unexpectedly", async () => {
    mockedSvgToPngBlob.mockRejectedValueOnce(new Error("encode failed"));
    const user = userEvent.setup();
    render(<ShareCardSheet onClose={vi.fn()} />);

    await waitFor(() => expect(previewSvgText()).toContain("当前体重"));
    await user.click(screen.getByRole("button", { name: "分享图片" }));
    expect(await screen.findByText("图片生成失败，请重试")).toBeInTheDocument();
  });
});