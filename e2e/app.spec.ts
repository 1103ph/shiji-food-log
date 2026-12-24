import { expect, test } from "@playwright/test";

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

test("records a meal with a chosen quantity, persists it and shows history", async ({ page }) => {
  page.on("pageerror", (error) => console.log("PAGE_ERROR:", error.message));
  page.on("console", (message) => {
    if (message.type() === "error") console.log("CONSOLE_ERROR:", message.text());
  });
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "先建立你的饮食档案" })).toBeVisible();
  await page.getByLabel("昵称").fill("小庞");
  await page.getByRole("button", { name: "下一步：设置目标" }).click();
  await expect(page.getByRole("heading", { name: "设置每日宏量目标" })).toBeVisible();
  await page.getByLabel("蛋白质 g").fill("150");
  await page.getByLabel("碳水 g").fill("200");
  await page.getByLabel("脂肪 g").fill("60");
  await page.getByRole("button", { name: "开始记录" }).click();

  await expect(page.getByRole("heading", { name: "今天", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "记录体重" }).click();
  await expect(page.getByRole("dialog", { name: "记录体重" })).toBeVisible();
  await page.getByLabel("体重 kg").fill("72.5");
  await page.getByRole("button", { name: "保存体重" }).click();
  await expect(page.getByRole("region", { name: "体重记录" })).toContainText("72.5");
  await page.getByRole("link", { name: "食物" }).click();
  await expect(page.getByRole("heading", { name: "食物", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "新建食物", exact: true }).first().click();
  await page.getByLabel("食物名称").fill("鸡胸肉");
  await page.getByLabel("份量单位").fill("100g");
  await page.getByLabel("蛋白质 g").fill("31");
  await page.getByLabel("脂肪 g").fill("3.6");
  await page.getByRole("button", { name: "保存食物" }).click();
  await expect(page.getByRole("heading", { name: "鸡胸肉" })).toBeVisible();

  await page.getByRole("link", { name: "我的" }).click();
  await page.getByRole("button", { name: "添加坚持事件" }).click();
  await page.getByLabel("事件名称").fill("健身");
  const start = new Date();
  start.setDate(start.getDate() - 29);
  await page.getByLabel("开始日期").fill(localDateKey(start));
  await page.getByRole("button", { name: "保存事件" }).click();

  await page.getByRole("link", { name: "今日" }).click();
  await expect(page.getByRole("button", { name: "编辑坚持事件健身" })).toContainText("30");

  await page.getByRole("button", { name: "添加早餐食物" }).click();
  await page.getByLabel("设置鸡胸肉份数").fill("0.5");
  await page.getByRole("checkbox", { name: "添加鸡胸肉" }).click();
  await page.getByRole("button", { name: "关闭" }).click();

  await expect(page.getByText("剩余 1862 kcal")).toBeVisible();
  await page.getByRole("button", { name: "修改鸡胸肉份数" }).click();
  await page.getByRole("button", { name: "1.5 份" }).click();
  await expect(page.getByText("剩余 1705 kcal")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "今天", exact: true })).toBeVisible();
  await expect(page.getByText("鸡胸肉")).toBeVisible();
  await expect(page.getByRole("button", { name: "修改鸡胸肉份数" })).toHaveText(/1\.5/);
  await expect(page.getByRole("region", { name: "体重记录" })).toContainText("72.5");

  await page.screenshot({ path: "test-results/today-page.png", fullPage: true });

  await page.getByRole("link", { name: "历史" }).click();
  await expect(page.getByRole("heading", { name: "历史", exact: true })).toBeVisible();
  await expect(page.getByText("营养趋势")).toBeVisible();
  await expect(page.getByText("1 天")).toBeVisible();
  await expect(page.getByRole("heading", { name: "体重变化" })).toBeVisible();
  await expect(page.getByText("体重趋势 · 近 7 天")).toBeVisible();
  await page.screenshot({ path: "test-results/history-page.png", fullPage: true });
});