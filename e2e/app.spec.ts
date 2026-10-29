import { expect, test } from "@playwright/test";

test("records a meal, persists it and shows it in history", async ({ page }) => {
  page.on("pageerror", (error) => console.log("PAGE_ERROR:", error.message));
  page.on("console", (message) => { if (message.type() === "error") console.log("CONSOLE_ERROR:", message.text()); });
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
  await page.getByRole("link", { name: "食物" }).click();
  await expect(page.getByRole("heading", { name: "食物", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "新建食物", exact: true }).first().click();
  await page.getByLabel("食物名称").fill("鸡胸肉");
  await page.getByLabel("份量单位").fill("100g");
  await page.getByLabel("蛋白质 g").fill("31");
  await page.getByLabel("脂肪 g").fill("3.6");
  await page.getByRole("button", { name: "保存食物" }).click();
  await expect(page.getByRole("heading", { name: "鸡胸肉" })).toBeVisible();

  await page.getByRole("link", { name: "今日" }).click();
  await page.getByRole("button", { name: "添加早餐食物" }).click();
  await page.getByRole("checkbox", { name: "添加鸡胸肉" }).click();
  await page.getByRole("button", { name: "关闭" }).click();
  await page.getByRole("button", { name: "修改鸡胸肉份数" }).click();
  await page.getByRole("button", { name: "0.5 份" }).click();

  await expect(page.getByText("剩余 1862 kcal")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "今天", exact: true })).toBeVisible();
  await expect(page.getByText("鸡胸肉")).toBeVisible();
  await expect(page.getByRole("button", { name: "修改鸡胸肉份数" })).toHaveText(/0\.5/);

  await page.screenshot({ path: "test-results/today-page.png", fullPage: true });

  await page.getByRole("link", { name: "历史" }).click();
  await expect(page.getByRole("heading", { name: "历史", exact: true })).toBeVisible();
  await expect(page.getByText("营养趋势")).toBeVisible();
  await expect(page.getByText("1 天")).toBeVisible();
  await page.screenshot({ path: "test-results/history-page.png", fullPage: true });
});